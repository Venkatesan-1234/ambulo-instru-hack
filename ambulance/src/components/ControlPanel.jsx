import { useState } from "react";
import Dashboard from "./Dashboard";
import { EMERGENCY_TYPES } from "../data/hospitals";

export default function ControlPanel({
  ambulances,
  patientPos,
  selectedAmb,
  isDispatched,
  isScoring,
  arrived,
  etaSeconds,
  allScoredAmbs,
  dispatchHistory,
  stats,
  emergencyType,
  onSetEmergencyType,
  onGetLocation,
  onRequestAmbulance,
  onReset,
  loadingLocation,
}) {
  const [activeTab, setActiveTab] = useState("dispatch");

  const statusText = arrived ? "✅ Arrived" : isDispatched ? "🚑 En Route" : "⏳ Standby";
  const statusColor = arrived ? "text-green-400" : isDispatched ? "text-yellow-400" : "text-gray-500";

  const fmtEta = (s) =>
    s === null ? "—" : `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col h-full bg-gray-950 text-white overflow-hidden">

      {/* ── HEADER ── */}
      <div className="relative overflow-hidden px-5 py-4 shrink-0"
        style={{ background: "linear-gradient(135deg,#7f1d1d 0%,#991b1b 50%,#b91c1c 100%)" }}>
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "repeating-linear-gradient(45deg,transparent,transparent 10px,rgba(255,255,255,.05) 10px,rgba(255,255,255,.05) 20px)" }} />
        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 bg-white/10 rounded-xl flex items-center justify-center text-2xl border border-white/20 backdrop-blur-sm">
            🚑
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight">Smart Ambulance</h1>
            <p className="text-[11px] text-red-200 font-semibold">Dispatch System v2.0</p>
          </div>
          <div className="ml-auto flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-[10px] text-red-200">ONLINE</span>
            </div>
            <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/20 ${statusColor}`}>
              {statusText}
            </div>
          </div>
        </div>

        {/* Session stats bar */}
        <div className="relative mt-3 grid grid-cols-3 gap-2 text-center">
          <StatPill label="Dispatches" value={stats.totalDispatches} />
          <StatPill label="Avg ETA" value={stats.avgEta ? `${stats.avgEta}m` : "—"} />
          <StatPill label="Success" value={stats.success} />
        </div>
      </div>

      {/* ── TABS ── */}
      <div className="flex border-b border-gray-800 shrink-0 bg-gray-900">
        <TabBtn active={activeTab === "dispatch"}  onClick={() => setActiveTab("dispatch")}  icon="🆘" label="Dispatch"  />
        <TabBtn active={activeTab === "dashboard"} onClick={() => setActiveTab("dashboard")} icon="📊" label="Dashboard" />
      </div>

      {/* ── CONTENT ── */}
      <div className="flex-1 overflow-y-auto">

        {/* ════ DISPATCH TAB ════ */}
        {activeTab === "dispatch" && (
          <div className="p-4 space-y-4 animate-fade-in">

            {/* Emergency Type Selector */}
            <div>
              <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">
                Emergency Type
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {EMERGENCY_TYPES.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => !isDispatched && onSetEmergencyType(type)}
                    disabled={isDispatched}
                    style={emergencyType.id === type.id
                      ? { borderColor: type.color, background: type.color + "22" }
                      : {}}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed
                      ${emergencyType.id === type.id
                        ? "border-current shadow-lg"
                        : "border-gray-700 bg-gray-800/50 hover:border-gray-500 hover:bg-gray-800"
                      }`}
                  >
                    <span className="text-lg">{type.icon}</span>
                    <span className="text-[9px] font-semibold leading-tight text-gray-300">{type.label}</span>
                    {emergencyType.id === type.id && (
                      <span className="text-[8px] font-bold" style={{ color: type.color }}>
                        ×{type.multiplier}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {emergencyType && (
                <p className="text-[10px] text-gray-500 mt-1.5 text-center italic">{emergencyType.description}</p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2">
              <button
                onClick={onGetLocation}
                disabled={loadingLocation || isDispatched}
                className="w-full flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-4 rounded-xl transition-all active:scale-95 text-sm"
              >
                {loadingLocation ? <><Spinner /> Locating...</> : <>📍 Use My Location</>}
              </button>

              <button
                onClick={onRequestAmbulance}
                disabled={!patientPos || isDispatched || isScoring}
                style={(!patientPos || isDispatched || isScoring) ? {} : { background: emergencyType.color }}
                className="w-full flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:brightness-110 bg-red-600 text-white font-bold py-3 px-4 rounded-xl transition-all active:scale-95 text-sm shadow-lg"
              >
                {isScoring ? <><Spinner /> OSRM Routing...</> : <>🆘 Request {emergencyType.label}</>}
              </button>

              <button
                onClick={onReset}
                className="w-full flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold py-2.5 px-4 rounded-xl transition-all active:scale-95 text-sm border border-gray-700"
              >
                🔄 Reset Simulation
              </button>
            </div>

            {/* OSRM loading */}
            {isScoring && (
              <div className="bg-blue-950/60 border border-blue-500/30 rounded-xl p-3 animate-fade-in">
                <div className="flex items-center gap-2 mb-2">
                  <Spinner className="text-blue-400" />
                  <span className="text-xs text-blue-300 font-semibold">Scoring all available units via OSRM...</span>
                </div>
                <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full animate-pulse" style={{ width: "70%" }} />
                </div>
              </div>
            )}

            {/* Patient Location */}
            <InfoCard title="Patient Location">
              {patientPos ? (
                <div className="text-xs space-y-1">
                  <Row label="Latitude"  value={patientPos.lat.toFixed(5)} mono />
                  <Row label="Longitude" value={patientPos.lng.toFixed(5)} mono />
                </div>
              ) : (
                <p className="text-gray-600 text-xs italic">Click the map to set emergency location.</p>
              )}
            </InfoCard>

            {/* Live ETA Countdown (in panel) */}
            {isDispatched && !arrived && etaSeconds !== null && (
              <div className="animate-fade-in bg-yellow-950/50 border border-yellow-500/30 rounded-xl p-4 text-center">
                <div className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">Live ETA</div>
                <div className="text-4xl font-black text-yellow-400 font-mono tracking-tighter">
                  {fmtEta(etaSeconds)}
                </div>
                <div className="text-[10px] text-gray-500 mt-1">counting down in real-time</div>
              </div>
            )}

            {/* Dispatch Info Card */}
            {isDispatched && selectedAmb && (
              <div className="animate-fade-in bg-gray-900 rounded-xl p-4 border border-yellow-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Selected Unit</h3>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/30 ${statusColor}`}>
                    {statusText}
                  </span>
                </div>

                <div className="flex items-center gap-3 rounded-lg p-3"
                  style={{ background: emergencyType.color + "18", border: `1px solid ${emergencyType.color}55` }}>
                  <span className="text-2xl">{emergencyType.icon}</span>
                  <div>
                    <div className="font-black text-lg text-yellow-400">{selectedAmb.id}</div>
                    <div className="text-[10px] text-gray-400">{selectedAmb.speed} km/h • {emergencyType.label}</div>
                  </div>
                  {selectedAmb.source === "osrm" && (
                    <span className="ml-auto text-[9px] px-2 py-1 bg-blue-500/20 text-blue-400 rounded border border-blue-500/30 font-bold">OSRM</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MetricCard label="Road Distance" value={`${selectedAmb.distance} km`}   icon="📏" color="blue"   />
                  <MetricCard label="OSRM ETA"      value={`${selectedAmb.etaMinutes} min`} icon="⏱"  color="green"  />
                  <MetricCard label="Traffic ×"     value={`${selectedAmb.traffic}`}         icon="🚦" color="orange" />
                  <MetricCard label="Score"         value={selectedAmb.score}                icon="📊" color="purple" />
                </div>

                <div className="bg-gray-800/60 rounded-lg p-2.5 text-[10px] text-gray-400 leading-relaxed">
                  <span className="text-gray-300 font-bold">Score = </span>
                  (0.5×ETA + 0.3×Dist + 0.2×Traffic) × <span style={{ color: emergencyType.color }}>{emergencyType.multiplier}</span>
                </div>
              </div>
            )}

            {/* Legend */}
            <InfoCard title="Map Legend">
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <LegendItem color="#3b82f6" label="Available" />
                <LegendItem color="#f59e0b" label="En Route" />
                <LegendItem color="#6b7280" label="Unavailable" />
                <LegendItem color="#ef4444" label="Patient" />
                <LegendItem color="#047857" label="Hospital" />
                <LegendItem color="#f59e0b" label="OSRM Route" />
              </div>
            </InfoCard>
          </div>
        )}

        {/* ════ DASHBOARD TAB ════ */}
        {activeTab === "dashboard" && (
          <div className="p-4 animate-fade-in">
            <Dashboard
              ambulances={ambulances}
              allScoredAmbs={allScoredAmbs}
              dispatchHistory={dispatchHistory}
              stats={stats}
            />
          </div>
        )}
      </div>

      {/* ── FOOTER ── */}
      <div className="px-4 py-2 border-t border-gray-800 text-center text-[10px] text-gray-700 shrink-0">
        Smart Ambulance Dispatch • OSRM + Web Audio • Chennai Grid
      </div>
    </div>
  );
}

/* ── Sub-components ── */
function TabBtn({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold transition-all duration-200 border-b-2 ${
        active ? "border-red-500 text-red-400 bg-gray-800/60" : "border-transparent text-gray-600 hover:text-gray-300"
      }`}>
      <span>{icon}</span><span>{label}</span>
    </button>
  );
}

function StatPill({ label, value }) {
  return (
    <div className="bg-black/20 rounded-lg px-2 py-1.5 border border-white/10">
      <div className="text-[9px] text-red-300/70 font-semibold uppercase tracking-wider">{label}</div>
      <div className="text-sm font-black text-white">{value || "0"}</div>
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="bg-gray-900 rounded-xl p-3.5 border border-gray-800">
      <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className={`text-emerald-400 ${mono ? "font-mono" : "font-semibold"}`}>{value}</span>
    </div>
  );
}

function MetricCard({ label, value, icon, color }) {
  const colorMap = {
    blue:   "text-blue-400   bg-blue-400/10   border-blue-400/20",
    green:  "text-green-400  bg-green-400/10  border-green-400/20",
    orange: "text-orange-400 bg-orange-400/10 border-orange-400/20",
    purple: "text-purple-400 bg-purple-400/10 border-purple-400/20",
  };
  return (
    <div className={`rounded-lg p-2.5 border ${colorMap[color]} flex flex-col gap-0.5`}>
      <span className="text-base">{icon}</span>
      <div className="text-[9px] text-gray-500">{label}</div>
      <div className={`font-bold text-sm ${colorMap[color].split(" ")[0]}`}>{value}</div>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
      <span className="text-gray-500 text-[10px]">{label}</span>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
    </svg>
  );
}
