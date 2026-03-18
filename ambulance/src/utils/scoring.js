import { haversineDistance } from "./distance";

const OSRM_BASE = "https://router.project-osrm.org/route/v1/driving";

/**
 * Fetches real road distance, duration, and geometry from OSRM for one ambulance.
 * Falls back to Haversine straight-line if the API call fails.
 */
async function fetchOSRMRoute(amb, patientLat, patientLng) {
  const url = `${OSRM_BASE}/${amb.lng},${amb.lat};${patientLng},${patientLat}?overview=full&geometries=geojson`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error("OSRM non-200");
    const data = await res.json();
    if (data.code !== "Ok" || !data.routes?.length) throw new Error("No route");

    const route = data.routes[0];
    const distanceKm = +(route.distance / 1000).toFixed(2);          // metres → km
    const etaMinutes = +(route.duration / 60).toFixed(1);             // seconds → min
    // Convert GeoJSON [lng, lat] → Leaflet [lat, lng]
    const routeCoords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

    return { distanceKm, etaMinutes, routeCoords, source: "osrm" };
  } catch {
    // Graceful fallback to Haversine
    const distanceKm = +haversineDistance(amb.lat, amb.lng, patientLat, patientLng).toFixed(2);
    const etaMinutes = +((distanceKm / amb.speed) * 60).toFixed(1);
    // Simple straight-line fallback coords
    const routeCoords = [
      [amb.lat, amb.lng],
      [patientLat, patientLng],
    ];
    return { distanceKm, etaMinutes, routeCoords, source: "haversine" };
  }
}

/**
 * Scores ALL available ambulances via real OSRM road routing (in parallel),
 * then returns the full ranked list and the best pick.
 *
 * Score = ((0.5 × etaMinutes) + (0.3 × distanceKm) + (0.2 × trafficFactor)) × emergencyMultiplier
 * Lower is better. emergencyMultiplier < 1.0 for high-priority emergencies.
 */
export async function selectBestAmbulance(ambulances, patientLat, patientLng, emergencyMultiplier = 1.0) {
  const available = ambulances.filter((a) => a.available);
  if (available.length === 0) return { best: null, allScored: [] };

  // Fetch OSRM data for all available ambulances in parallel
  const routeResults = await Promise.all(
    available.map((amb) => fetchOSRMRoute(amb, patientLat, patientLng))
  );

  const scored = available.map((amb, i) => {
    const { distanceKm, etaMinutes, routeCoords, source } = routeResults[i];
    const trafficFactor = +(Math.random() * 0.5 + 1.0).toFixed(2); // 1.0–1.5
    const rawScore = 0.5 * etaMinutes + 0.3 * distanceKm + 0.2 * trafficFactor;
    const score = +(rawScore * emergencyMultiplier).toFixed(3);

    return {
      ...amb,
      distance: distanceKm,
      etaMinutes,
      traffic: trafficFactor,
      score,
      routeCoords,
      source,
    };
  });

  // Sort ascending by score — lowest wins
  scored.sort((a, b) => a.score - b.score);

  return { best: scored[0], allScored: scored };
}

