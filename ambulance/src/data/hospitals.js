/**
 * Static mock hospital markers near Chennai.
 * Shown on the map as reference points.
 */
export const HOSPITALS = [
  { id: "HOSP-01", name: "Apollo Hospitals",         lat: 13.0569, lng: 80.2425, beds: 600 },
  { id: "HOSP-02", name: "MIOT International",        lat: 13.0100, lng: 80.2121, beds: 450 },
  { id: "HOSP-03", name: "Fortis Malar Hospital",     lat: 13.0001, lng: 80.2540, beds: 180 },
  { id: "HOSP-04", name: "Sri Ramachandra Hospital",  lat: 13.0356, lng: 80.1569, beds: 750 },
  { id: "HOSP-05", name: "Kauvery Hospital",           lat: 13.0560, lng: 80.2100, beds: 300 },
  { id: "HOSP-06", name: "Stanley Medical College",   lat: 13.1050, lng: 80.2878, beds: 1200 },
];

/**
 * Emergency type definitions with display label, icon, colour, and score multiplier.
 * A higher priority multiplier lowers the final score (favouring faster dispatch).
 */
export const EMERGENCY_TYPES = [
  { id: "cardiac",   label: "Cardiac Arrest",  icon: "❤️",  color: "#ef4444", multiplier: 0.6, description: "Critical – heart failure" },
  { id: "accident",  label: "Road Accident",   icon: "🚗",  color: "#f97316", multiplier: 0.75, description: "High – trauma injury" },
  { id: "fire",      label: "Fire Injury",     icon: "🔥",  color: "#f59e0b", multiplier: 0.8, description: "High – burns / smoke" },
  { id: "stroke",    label: "Stroke",          icon: "🧠",  color: "#a855f7", multiplier: 0.7, description: "Critical – brain event" },
  { id: "maternity", label: "Maternity",       icon: "🤱",  color: "#ec4899", multiplier: 0.85, description: "Urgent – delivery" },
  { id: "general",   label: "General Medical", icon: "🏥",  color: "#3b82f6", multiplier: 1.0, description: "Standard emergency" },
];
