import { useEffect, useRef, useCallback } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
  Circle,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { HOSPITALS } from "../data/hospitals";

/* ── Fix default Leaflet icon paths broken by Vite ── */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* ───────────────────────────────────────────────
   Ambulance card divIcon
─────────────────────────────────────────────── */
function ambulanceIcon(amb, isSelected = false) {
  const available  = amb.available;
  const ringColor  = isSelected ? "#f59e0b" : available ? "#3b82f6" : "#6b7280";
  const bgColor    = isSelected ? "#451a03" : available ? "#172554" : "#1f2937";
  const pillColor  = isSelected ? "#f59e0b" : available ? "#22c55e" : "#9ca3af";
  const pillText   = isSelected ? "En Route"  : amb.status;
  const glowColor  = isSelected
    ? "rgba(245,158,11,0.6)"
    : available
    ? "rgba(59,130,246,0.35)"
    : "rgba(0,0,0,0)";

  const sirenAnim = isSelected
    ? `<style>
        @keyframes siren-r{0%,100%{opacity:1}50%{opacity:0.2}}
        @keyframes siren-b{0%,100%{opacity:0.2}50%{opacity:1}}
        .sr{animation:siren-r 0.6s infinite}
        .sb{animation:siren-b 0.6s infinite}
        @keyframes icon-pulse{0%,100%{box-shadow:0 0 0 0 rgba(245,158,11,0.5)}50%{box-shadow:0 0 0 8px rgba(245,158,11,0)}}
        .ip{animation:icon-pulse 1.2s ease-in-out infinite}
      </style>`
    : "";

  const vehicleSvg = `
    <svg width="34" height="22" viewBox="0 0 60 38" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="13" width="52" height="21" rx="4" fill="white"/>
      <rect x="34" y="5" width="18" height="18" rx="3" fill="white"/>
      <rect x="1" y="18" width="52" height="5" fill="#ef4444"/>
      <rect x="12" y="16" width="12" height="3" fill="#ef4444" rx="1"/>
      <rect x="16" y="12" width="4" height="11" fill="#ef4444" rx="1"/>
      <rect x="37" y="8" width="12" height="9" rx="2" fill="#bfdbfe" opacity="0.9"/>
      <circle cx="13" cy="35" r="5" fill="#374151"/>
      <circle cx="13" cy="35" r="2.5" fill="#6b7280"/>
      <circle cx="43" cy="35" r="5" fill="#374151"/>
      <circle cx="43" cy="35" r="2.5" fill="#6b7280"/>
      ${isSelected
        ? `<rect class="sr" x="35" y="3" width="5" height="3" rx="1" fill="#ef4444"/>
           <rect class="sb" x="42" y="3" width="5" height="3" rx="1" fill="#3b82f6"/>`
        : `<rect x="35" y="3" width="5" height="3" rx="1" fill="#3b82f6"/>
           <rect x="42" y="3" width="5" height="3" rx="1" fill="#ef4444"/>`}
    </svg>`;

  const html = `
    ${sirenAnim}
    <div style="
      position:relative;width:76px;
      display:flex;flex-direction:column;align-items:center;
      filter:drop-shadow(0 4px 14px ${glowColor});
    ">
      <div class="${isSelected ? "ip" : ""}" style="
        width:68px;height:56px;
        background:${bgColor};
        border:2.5px solid ${ringColor};
        border-radius:12px;
        display:flex;flex-direction:column;align-items:center;justify-content:center;
        gap:2px;position:relative;overflow:hidden;
      ">
        <div style="position:absolute;top:0;left:0;right:0;height:1px;
          background:linear-gradient(90deg,transparent,${ringColor},transparent);opacity:0.7;"></div>
        ${vehicleSvg}
        <div style="font-size:8px;font-weight:700;color:${ringColor};
          letter-spacing:0.5px;font-family:monospace;">${amb.id.replace("AMB-", "#")}</div>
      </div>
      <div style="
        margin-top:3px;background:${pillColor};color:#000;
        font-size:8px;font-weight:700;padding:1px 7px;border-radius:999px;
        white-space:nowrap;font-family:Arial,sans-serif;
        box-shadow:0 1px 4px rgba(0,0,0,0.5);">
        ${pillText}
      </div>
      <div style="width:0;height:0;
        border-left:6px solid transparent;border-right:6px solid transparent;
        border-top:6px solid ${ringColor};margin-top:1px;"></div>
    </div>`;

  return L.divIcon({ html, className: "", iconSize: [76, 84], iconAnchor: [38, 84], popupAnchor: [0, -86] });
}

/* ───────────────────────────────────────────────
   Patient pulsing marker
─────────────────────────────────────────────── */
function patientIcon(emergencyColor = "#ef4444") {
  const html = `
    <div style="position:relative;width:60px;height:60px;display:flex;align-items:center;justify-content:center;">
      <div style="position:absolute;width:60px;height:60px;border-radius:50%;
        background:${emergencyColor}33;animation:pulse-ring 1.5s ease-out infinite;"></div>
      <div style="position:absolute;width:40px;height:40px;border-radius:50%;
        background:${emergencyColor}55;animation:pulse-ring 1.5s ease-out 0.5s infinite;"></div>
      <div style="
        position:relative;width:30px;height:30px;border-radius:50%;
        background:linear-gradient(135deg,${emergencyColor},${emergencyColor}cc);
        border:3px solid white;
        display:flex;align-items:center;justify-content:center;
        font-size:14px;box-shadow:0 2px 10px ${emergencyColor}88;">🏥</div>
    </div>`;
  return L.divIcon({ html, className: "", iconSize: [60, 60], iconAnchor: [30, 30], popupAnchor: [0, -34] });
}

/* ───────────────────────────────────────────────
   Hospital marker
─────────────────────────────────────────────── */
function hospitalIcon() {
  const html = `
    <div style="
      width:36px;height:36px;border-radius:50%;
      background:linear-gradient(135deg,#065f46,#047857);
      border:2px solid #34d399;
      display:flex;align-items:center;justify-content:center;
      font-size:16px;
      box-shadow:0 2px 8px rgba(4,120,87,0.5);">
      🏨
    </div>`;
  return L.divIcon({ html, className: "", iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -20] });
}

/* ───────────────────────────────────────────────
   Auto-fit map bounds to show full route
─────────────────────────────────────────────── */
function FitBounds({ routeCoords, patientPos, ambPos }) {
  const map = useMap();
  useEffect(() => {
    if (!routeCoords || routeCoords.length < 2) return;
    try {
      const bounds = L.latLngBounds(routeCoords);
      if (patientPos) bounds.extend([patientPos.lat, patientPos.lng]);
      if (ambPos)     bounds.extend([ambPos.lat, ambPos.lng]);
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15, animate: true });
    } catch {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeCoords]);
  return null;
}

/* ───────────────────────────────────────────────
   Fly-to helper (for location set)
─────────────────────────────────────────────── */
function FlyTo({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) map.flyTo([lat, lng], 13, { duration: 1.2 });
  }, [lat, lng, map]);
  return null;
}

/* ───────────────────────────────────────────────
   Animated selected ambulance marker
   Now walks along routeCoords path
─────────────────────────────────────────────── */
function AnimatedAmbulanceMarker({ position, ambData }) {
  const markerRef = useRef(null);
  useEffect(() => {
    if (markerRef.current) markerRef.current.setLatLng(position);
  }, [position]);
  return (
    <Marker position={position} icon={ambulanceIcon(ambData, true)} ref={markerRef}>
      <Popup>
        <strong>{ambData.id} — En Route</strong><br />
        ETA: {ambData.etaMinutes} min
      </Popup>
    </Marker>
  );
}

/* ───────────────────────────────────────────────
   Map click handler
─────────────────────────────────────────────── */
function MapClickHandler({ onClick, enabled }) {
  const map = useMap();
  const stableClick = useCallback((e) => onClick(e), [onClick]);
  useEffect(() => {
    if (!enabled) return;
    map.on("click", stableClick);
    return () => map.off("click", stableClick);
  }, [map, stableClick, enabled]);
  return null;
}

/* ───────────────────────────────────────────────
   MAIN MAPVIEW
─────────────────────────────────────────────── */
export default function MapView({
  ambulances,
  patientPos,
  selectedAmb,
  animatedPos,
  routeCoords,
  travelledCoords,
  onMapClick,
  isDispatched,
  showHospitals,
  emergencyColor,
}) {
  const defaultCenter = [13.0827, 80.2707];

  return (
    <MapContainer
      center={defaultCenter}
      zoom={12}
      className="w-full h-full"
      style={{ minHeight: "100%", background: "#1a1a2e" }}
    >
      {/* ── Dark premium map tiles (CartoDB DarkMatter) ── */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributers &copy; <a href="https://carto.com/">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        subdomains="abcd"
        maxZoom={20}
      />

      <MapClickHandler onClick={onMapClick} enabled={!isDispatched} />

      {/* Auto-fit to route */}
      {routeCoords && (
        <FitBounds routeCoords={routeCoords} patientPos={patientPos} ambPos={animatedPos} />
      )}

      {/* Fly-to on location set */}
      {patientPos && !routeCoords && <FlyTo lat={patientPos.lat} lng={patientPos.lng} />}

      {/* ── Hospital markers ── */}
      {showHospitals && HOSPITALS.map((h) => (
        <Marker key={h.id} position={[h.lat, h.lng]} icon={hospitalIcon()}>
          <Popup>
            <div style={{ minWidth: "150px" }}>
              <strong style={{ color: "#065f46" }}>🏨 {h.name}</strong><br />
              <span style={{ fontSize: "12px" }}>Capacity: {h.beds} beds</span>
            </div>
          </Popup>
        </Marker>
      ))}

      {/* ── Patient marker ── */}
      {patientPos && (
        <Marker position={[patientPos.lat, patientPos.lng]} icon={patientIcon(emergencyColor)}>
          <Popup>
            <strong>🏥 Emergency Location</strong><br />
            {patientPos.lat.toFixed(5)}, {patientPos.lng.toFixed(5)}
          </Popup>
        </Marker>
      )}

      {/* Coverage circle around patient (500m radius) */}
      {patientPos && (
        <Circle
          center={[patientPos.lat, patientPos.lng]}
          radius={500}
          pathOptions={{ color: emergencyColor, fillColor: emergencyColor, fillOpacity: 0.06, weight: 1.5, dashArray: "6 4" }}
        />
      )}

      {/* ── Ambulance markers ── */}
      {ambulances.map((amb) => {
        const isSelected = selectedAmb && selectedAmb.id === amb.id;
        if (isSelected && animatedPos) return null;
        return (
          <Marker key={amb.id} position={[amb.lat, amb.lng]} icon={ambulanceIcon(amb, false)}>
            <Popup>
              <div style={{ minWidth: "150px" }}>
                <strong style={{ fontSize: "13px" }}>{amb.id}</strong><br />
                Status: {amb.status}<br />
                Speed: {amb.speed} km/h<br />
                Available: {amb.available ? "✅" : "❌"}
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* Animated selected ambulance */}
      {selectedAmb && animatedPos && (
        <AnimatedAmbulanceMarker position={[animatedPos.lat, animatedPos.lng]} ambData={selectedAmb} />
      )}

      {/* Remaining route (ahead of ambulance) – amber */}
      {routeCoords && routeCoords.length > 1 && (
        <Polyline
          positions={routeCoords}
          pathOptions={{ color: "#f59e0b", weight: 5, opacity: 0.6, lineCap: "round", lineJoin: "round", dashArray: "1 8" }}
        />
      )}

      {/* Travelled route (behind ambulance) – bright solid */}
      {travelledCoords && travelledCoords.length > 1 && (
        <Polyline
          positions={travelledCoords}
          pathOptions={{ color: "#f59e0b", weight: 5, opacity: 0.95, lineCap: "round", lineJoin: "round" }}
        />
      )}
    </MapContainer>
  );
}
