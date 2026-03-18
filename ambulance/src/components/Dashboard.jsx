export default function Dashboard({ ambulances, allScoredAmbs, dispatchHistory, stats = {} }) {
  const total = ambulances.length;
  const available = ambulances.filter((a) => a.available && a.status === "Available").length;
  const onDuty = ambulances.filter((a) => a.status === "On Duty").length;
  const maintenance = ambulances.filter((a) => a.status === "Maintenance").length;
  const enRoute = ambulances.filter((a) => a.status === "En Route").length;

  return (
    <div className="space-y-4">
      {/* ── Fleet Overview ── */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
          Fleet Overview
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <FleetCard label="Total Units" value={total} color="blue" icon="🚑" />
          <FleetCard label="Available" value={available} color="green" icon="✅" />
          <FleetCard label="On Duty" value={onDuty} color="red" icon="🔴" />
          <FleetCard label="Maintenance" value={maintenance} color="yellow" icon="🔧" />
        </div>
        {enRoute > 0 && (
          <div className="mt-2 flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
            <span className="animate-pulse text-amber-400">🚨</span>
            <span className="text-xs text-amber-300 font-semibold">{enRoute} unit{enRoute > 1 ? "s" : ""} currently en route</span>
          </div>
        )}
      </div>

      {/* ── Ambulance Fleet List ── */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
          Fleet Status
        </h3>
        <div className="space-y-2">
          {ambulances.map((amb) => (
            <AmbulanceRow key={amb.id} amb={amb} />
          ))}
        </div>
      </div>

      {/* ── OSRM Scoreboard ── */}
      {allScoredAmbs.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
            Last Dispatch Scoreboard
          </h3>
          <div className="rounded-xl overflow-hidden border border-gray-700">
            <table className="w-full text-xs">
              <thead className="bg-gray-700/60">
                <tr>
                  <th className="text-left px-3 py-2 text-gray-400 font-semibold">Unit</th>
                  <th className="text-right px-2 py-2 text-gray-400 font-semibold">Dist</th>
                  <th className="text-right px-2 py-2 text-gray-400 font-semibold">ETA</th>
                  <th className="text-right px-3 py-2 text-gray-400 font-semibold">Score</th>
                </tr>
              </thead>
              <tbody>
                {allScoredAmbs.map((amb, idx) => (
                  <tr
                    key={amb.id}
                    className={`border-t border-gray-700/50 ${idx === 0 ? "bg-amber-500/10" : "bg-gray-800/30"}`}
                  >
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        {idx === 0 && <span className="text-amber-400">★</span>}
                        <span className={`font-bold ${idx === 0 ? "text-amber-400" : "text-gray-300"}`}>
                          {amb.id}
                        </span>
                        {amb.source === "osrm" && (
                          <span className="text-[9px] px-1 py-0.5 bg-blue-500/20 text-blue-400 rounded">OSRM</span>
                        )}
                      </div>
                    </td>
                    <td className="text-right px-2 py-2 text-gray-300">{amb.distance} km</td>
                    <td className="text-right px-2 py-2 text-gray-300">{amb.etaMinutes} min</td>
                    <td className="text-right px-3 py-2">
                      <span className={`font-bold ${idx === 0 ? "text-amber-400" : "text-gray-400"}`}>
                        {amb.score}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-gray-600 mt-1 text-center">Score = 0.5×ETA + 0.3×Dist + 0.2×Traffic</p>
        </div>
      )}

      {/* ── Dispatch History ── */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
          Dispatch History
        </h3>
        {dispatchHistory.length === 0 ? (
          <p className="text-gray-600 text-xs text-center py-4 italic">No dispatches yet this session.</p>
        ) : (
          <div className="space-y-2">
            {[...dispatchHistory].reverse().map((entry, i) => (
              <div
                key={i}
                className="bg-gray-800/50 border border-gray-700/50 rounded-lg px-3 py-2 flex items-start justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-lg">🚑</span>
                  <div>
                    <div className="font-semibold text-xs text-gray-200">{entry.ambId}</div>
                    <div className="text-[10px] text-gray-500">{entry.time}</div>
                  </div>
                </div>
                <div className="text-right text-xs text-gray-400 shrink-0">
                  <div>{entry.distance} km</div>
                  <div>{entry.eta} min</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FleetCard({ label, value, color, icon }) {
  const colorMap = {
    blue:   "text-blue-400   bg-blue-500/10   border-blue-500/20",
    green:  "text-green-400  bg-green-500/10  border-green-500/20",
    red:    "text-red-400    bg-red-500/10    border-red-500/20",
    yellow: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  };
  return (
    <div className={`rounded-xl border p-3 flex items-center gap-3 ${colorMap[color]}`}>
      <span className="text-2xl">{icon}</span>
      <div>
        <div className={`text-xl font-bold ${colorMap[color].split(" ")[0]}`}>{value}</div>
        <div className="text-[10px] text-gray-500 leading-tight">{label}</div>
      </div>
    </div>
  );
}

function AmbulanceRow({ amb }) {
  const statusConfig = {
    "Available":   { dot: "bg-green-400",  text: "text-green-400"  },
    "On Duty":     { dot: "bg-red-400",    text: "text-red-400"    },
    "Maintenance": { dot: "bg-yellow-400", text: "text-yellow-400" },
    "En Route":    { dot: "bg-amber-400 animate-pulse", text: "text-amber-400" },
  };
  const cfg = statusConfig[amb.status] || { dot: "bg-gray-400", text: "text-gray-400" };

  return (
    <div className="flex items-center justify-between bg-gray-800/40 rounded-lg px-3 py-2 border border-gray-700/40 hover:border-gray-600 transition-colors">
      <div className="flex items-center gap-2.5">
        {/* Ambulance icon */}
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base ${
          amb.available ? "bg-blue-500/20" : "bg-gray-700/60"
        }`}>
          🚑
        </div>
        <div>
          <div className="font-semibold text-xs text-gray-200">{amb.id}</div>
          <div className="text-[10px] text-gray-500">{amb.speed} km/h</div>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <div className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
        <span className={`text-[10px] font-medium ${cfg.text}`}>{amb.status}</span>
      </div>
    </div>
  );
}
