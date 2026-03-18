import { useState, useEffect, useRef, useCallback } from "react";
import MapView from "./components/MapView";
import ControlPanel from "./components/ControlPanel";
import { generateAmbulances } from "./data/ambulances";
import { EMERGENCY_TYPES } from "./data/hospitals";
import { selectBestAmbulance } from "./utils/scoring";
import { startSiren, stopSiren } from "./utils/siren";

const ANIMATION_INTERVAL_MS = 800;

export default function App() {
  /* ── Core state ── */
  const [ambulances, setAmbulances]           = useState(() => generateAmbulances());
  const [patientPos, setPatientPos]           = useState(null);
  const [selectedAmb, setSelectedAmb]         = useState(null);
  const [animatedPos, setAnimatedPos]         = useState(null);
  const [routeCoords, setRouteCoords]         = useState(null);      // full OSRM path
  const [travelledCoords, setTravelledCoords] = useState([]);        // completed portion
  const [routeIndex, setRouteIndex]           = useState(0);         // current node on path

  /* ── Status flags ── */
  const [isDispatched, setIsDispatched]       = useState(false);
  const [isScoring, setIsScoring]             = useState(false);
  const [arrived, setArrived]                 = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);

  /* ── UX ── */
  const [toast, setToast]                     = useState(null);
  const [sirenOn, setSirenOn]                 = useState(false);
  const [showHospitals, setShowHospitals]     = useState(true);
  const [emergencyType, setEmergencyType]     = useState(EMERGENCY_TYPES[5]); // default: General

  /* ── ETA countdown ── */
  const [etaSeconds, setEtaSeconds]           = useState(null);

  /* ── Dashboard data ── */
  const [allScoredAmbs, setAllScoredAmbs]     = useState([]);
  const [dispatchHistory, setDispatchHistory] = useState([]);
  const [stats, setStats]                     = useState({ totalDispatches: 0, avgEta: 0, success: 0 });

  const animIntervalRef  = useRef(null);
  const etaIntervalRef   = useRef(null);

  /* ── Toast ── */
  const showToast = useCallback((msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const nowStr = () =>
    new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  /* ── Siren toggle ── */
  const toggleSiren = useCallback(() => {
    if (sirenOn) { stopSiren(); setSirenOn(false); }
    else         { startSiren(); setSirenOn(true); }
  }, [sirenOn]);

  /* ── Auto stop siren on arrival ── */
  useEffect(() => {
    if (arrived && sirenOn) { stopSiren(); setSirenOn(false); }
  }, [arrived, sirenOn]);

  /* ── Geolocation ── */
  const handleGetLocation = useCallback(() => {
    if (!navigator.geolocation) { showToast("Geolocation not supported.", "error"); return; }
    setLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPatientPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLoadingLocation(false);
        showToast("📍 Location acquired!", "success");
      },
      () => {
        setPatientPos({ lat: 13.0827, lng: 80.2707 });
        setLoadingLocation(false);
        showToast("Location denied – using Chennai default.", "warning");
      }
    );
  }, [showToast]);

  /* ── Map click ── */
  const handleMapClick = useCallback((e) => {
    if (isDispatched) return;
    setPatientPos({ lat: e.latlng.lat, lng: e.latlng.lng });
  }, [isDispatched]);

  /* ── ASYNC Dispatch ── */
  const handleRequestAmbulance = useCallback(async () => {
    if (!patientPos) { showToast("Set a patient location first.", "error"); return; }
    setIsScoring(true);
    showToast("🛰 Fetching OSRM routes for all units...", "info");
    try {
      const { best, allScored } = await selectBestAmbulance(
        ambulances,
        patientPos.lat,
        patientPos.lng,
        emergencyType.multiplier
      );
      if (!best) { showToast("No available ambulances.", "error"); setIsScoring(false); return; }

      /* Mark ambulance En Route in fleet */
      setAmbulances((prev) =>
        prev.map((a) => a.id === best.id ? { ...a, status: "En Route", available: false } : a)
      );

      setSelectedAmb(best);
      setAnimatedPos({ lat: best.lat, lng: best.lng });
      setRouteCoords(best.routeCoords || null);
      setTravelledCoords([[best.lat, best.lng]]);
      setRouteIndex(0);
      setAllScoredAmbs(allScored);
      setIsDispatched(true);
      setArrived(false);
      setEtaSeconds(Math.round(best.etaMinutes * 60));

      /* Dashboard stats */
      const newEntry = {
        ambId: best.id, time: nowStr(),
        distance: best.distance, eta: best.etaMinutes,
        score: best.score, source: best.source,
        emergencyType: emergencyType.label,
      };
      setDispatchHistory((prev) => [...prev, newEntry]);
      setStats((prev) => {
        const total = prev.totalDispatches + 1;
        return {
          totalDispatches: total,
          avgEta: +((prev.avgEta * prev.totalDispatches + best.etaMinutes) / total).toFixed(1),
          success: prev.success,
        };
      });

      showToast(
        `✅ ${best.id} dispatched [${emergencyType.label}] via ${best.source === "osrm" ? "OSRM" : "fallback"} — ETA ${best.etaMinutes} min`,
        "success"
      );
    } catch (err) {
      showToast("Dispatch failed. Try again.", "error");
      console.error(err);
    } finally {
      setIsScoring(false);
    }
  }, [ambulances, patientPos, emergencyType, showToast]);

  /* ── Road-following animation ── */
  useEffect(() => {
    if (!isDispatched || !routeCoords || routeCoords.length < 2 || arrived) return;

    const path = routeCoords; // array of [lat, lng]
    let idx = routeIndex;

    animIntervalRef.current = setInterval(() => {
      idx += 1;
      if (idx >= path.length - 1) {
        clearInterval(animIntervalRef.current);
        setAnimatedPos({ lat: path[path.length - 1][0], lng: path[path.length - 1][1] });
        setTravelledCoords(path);
        setArrived(true);
        stopSiren(); setSirenOn(false);
        setStats((p) => ({ ...p, success: p.success + 1 }));
        showToast("🎉 Ambulance has arrived!", "success");
        return;
      }
      const [lat, lng] = path[idx];
      setAnimatedPos({ lat, lng });
      setRouteIndex(idx);
      setTravelledCoords(path.slice(0, idx + 1));
    }, ANIMATION_INTERVAL_MS);

    return () => clearInterval(animIntervalRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDispatched, routeCoords, arrived]);

  /* ── ETA countdown ── */
  useEffect(() => {
    if (!isDispatched || arrived || etaSeconds === null) return;
    etaIntervalRef.current = setInterval(() => {
      setEtaSeconds((s) => (s <= 1 ? null : s - 1));
    }, 1000);
    return () => clearInterval(etaIntervalRef.current);
  }, [isDispatched, arrived, etaSeconds]);

  /* ── Reset ── */
  const handleReset = useCallback(() => {
    clearInterval(animIntervalRef.current);
    clearInterval(etaIntervalRef.current);
    stopSiren(); setSirenOn(false);
    setAmbulances(generateAmbulances());
    setPatientPos(null);
    setSelectedAmb(null);
    setAnimatedPos(null);
    setRouteCoords(null);
    setTravelledCoords([]);
    setRouteIndex(0);
    setIsDispatched(false);
    setIsScoring(false);
    setArrived(false);
    setEtaSeconds(null);
    setAllScoredAmbs([]);
    showToast("🔄 Simulation reset. New fleet deployed.", "info");
  }, [showToast]);

  const emergencyColor = emergencyType?.color || "#ef4444";

  return (
    <div className="flex h-screen w-screen overflow-hidden font-sans" style={{ background: "#0d0d1a" }}>
      {/* ── Map ── */}
      <div className="relative flex-1">
        <MapView
          ambulances={ambulances}
          patientPos={patientPos}
          selectedAmb={selectedAmb}
          animatedPos={animatedPos}
          routeCoords={routeCoords}
          travelledCoords={travelledCoords}
          onMapClick={handleMapClick}
          isDispatched={isDispatched}
          showHospitals={showHospitals}
          emergencyColor={emergencyColor}
        />

        {/* Map hint */}
        {!patientPos && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[500] bg-gray-900/90 text-white text-sm px-5 py-2.5 rounded-full shadow-xl border border-gray-700 backdrop-blur-sm pointer-events-none flex items-center gap-2">
            <span>🗺️</span>
            <span>Click the map to place the emergency location</span>
          </div>
        )}

        {/* OSRM scoring overlay */}
        {isScoring && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-blue-950/95 border border-blue-500/60 text-white text-sm px-6 py-3 rounded-2xl shadow-2xl backdrop-blur-sm flex items-center gap-3">
            <svg className="animate-spin h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            <span className="font-semibold">Calculating optimal routes via OSRM...</span>
          </div>
        )}

        {/* ETA countdown overlay on map */}
        {isDispatched && !arrived && etaSeconds !== null && (
          <div className="absolute top-4 left-4 z-[500] bg-gray-900/90 border border-yellow-500/40 rounded-2xl px-4 py-3 backdrop-blur-sm">
            <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-widest">Estimated Arrival</div>
            <div className="text-3xl font-black text-yellow-400 font-mono">
              {String(Math.floor(etaSeconds / 60)).padStart(2, "0")}:{String(etaSeconds % 60).padStart(2, "0")}
            </div>
            <div className="text-[10px] text-gray-500 mt-0.5">{selectedAmb?.id} en route</div>
          </div>
        )}

        {/* Arrived badge */}
        {arrived && (
          <div className="absolute top-4 left-4 z-[500] bg-green-900/90 border border-green-500/50 rounded-2xl px-4 py-3 backdrop-blur-sm">
            <div className="text-green-300 font-bold flex items-center gap-2">
              <span className="text-xl">✅</span>
              <div>
                <div className="text-sm">Ambulance Arrived</div>
                <div className="text-[10px] text-green-500">{selectedAmb?.id}</div>
              </div>
            </div>
          </div>
        )}

        {/* Map controls — hospitals toggle + siren */}
        <div className="absolute bottom-6 right-6 z-[500] flex flex-col gap-2">
          <MapToggleBtn
            active={showHospitals}
            onClick={() => setShowHospitals((v) => !v)}
            label="Hospitals"
            icon="🏨"
          />
          <MapToggleBtn
            active={sirenOn}
            onClick={toggleSiren}
            label={sirenOn ? "Mute" : "Siren"}
            icon={sirenOn ? "🔇" : "🚨"}
            activeColor="bg-red-600 border-red-400"
          />
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="w-[380px] min-w-[340px] shadow-2xl border-l border-gray-800 flex flex-col">
        <ControlPanel
          ambulances={ambulances}
          patientPos={patientPos}
          selectedAmb={selectedAmb}
          isDispatched={isDispatched}
          isScoring={isScoring}
          arrived={arrived}
          etaSeconds={etaSeconds}
          allScoredAmbs={allScoredAmbs}
          dispatchHistory={dispatchHistory}
          stats={stats}
          emergencyType={emergencyType}
          onSetEmergencyType={setEmergencyType}
          onGetLocation={handleGetLocation}
          onRequestAmbulance={handleRequestAmbulance}
          onReset={handleReset}
          loadingLocation={loadingLocation}
        />
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-5 py-3 rounded-xl shadow-xl text-white text-sm font-medium animate-fade-in flex items-center gap-2 border backdrop-blur-sm ${
          toast.type === "success" ? "bg-green-800/95 border-green-500/40"
          : toast.type === "error" ? "bg-red-800/95 border-red-500/40"
          : toast.type === "warning" ? "bg-yellow-800/95 border-yellow-500/40"
          : "bg-blue-900/95 border-blue-500/40"
        }`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function MapToggleBtn({ active, onClick, label, icon, activeColor = "bg-blue-700 border-blue-400" }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 backdrop-blur-sm shadow-lg ${
        active
          ? `${activeColor} text-white`
          : "bg-gray-900/80 border-gray-700 text-gray-400 hover:text-white hover:border-gray-500"
      }`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}
