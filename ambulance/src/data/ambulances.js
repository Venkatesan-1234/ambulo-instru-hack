// Generates ambulances with slightly randomized positions around Chennai
const BASE_LAT = 13.0827;
const BASE_LNG = 80.2707;

function randomOffset(range) {
  return (Math.random() - 0.5) * range;
}

function randomSpeed() {
  return Math.floor(Math.random() * 41) + 40; // 40–80 km/h
}

export function generateAmbulances() {
  const configs = [
    { id: "AMB-001", available: true,  status: "Available",    dlat: 0.04,  dlng: 0.05  },
    { id: "AMB-002", available: true,  status: "Available",    dlat: -0.03, dlng: 0.07  },
    { id: "AMB-003", available: false, status: "On Duty",      dlat: 0.06,  dlng: -0.04 },
    { id: "AMB-004", available: true,  status: "Available",    dlat: -0.05, dlng: -0.06 },
    { id: "AMB-005", available: true,  status: "Available",    dlat: 0.08,  dlng: 0.02  },
    { id: "AMB-006", available: false, status: "Maintenance",  dlat: -0.07, dlng: 0.08  },
    { id: "AMB-007", available: true,  status: "Available",    dlat: 0.02,  dlng: -0.09 },
    { id: "AMB-008", available: true,  status: "Available",    dlat: -0.09, dlng: -0.02 },
  ];

  return configs.map((c) => ({
    id: c.id,
    lat: BASE_LAT + c.dlat + randomOffset(0.01),
    lng: BASE_LNG + c.dlng + randomOffset(0.01),
    speed: randomSpeed(),
    available: c.available,
    status: c.status,
  }));
}
