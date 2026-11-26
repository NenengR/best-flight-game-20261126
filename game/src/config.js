// Merapi Ridge Run: all tunable numbers in one place.
const FLIGHT_CONFIG = {
  // World: a valley corridor running along +Z, the runway at the far end.
  valleyHalfWidth: 220,
  worldLength: 6200,
  runwayZ: 5800,
  runwayHalfWidth: 22,
  runwayLength: 320,
  // Rings: twelve glowing gates down the valley.
  ringCount: 12,
  ringRadius: 20,
  ringScore: 100,
  // Flight model (arcade, not a simulator).
  baseSpeed: 62,
  minSpeed: 38,
  maxSpeed: 98,
  climbRate: 26,
  turnRate: 0.55,
  rollMax: 0.9,
  pitchMax: 0.45,
  // Fuel: drains slowly, each ring tops it up a little.
  fuelMax: 100,
  fuelDrainPerSecond: 0.55,
  fuelPerRing: 14,
  // Run length target: about three minutes of flying.
  startAltitude: 90,
  startSpeed: 62,
  // Camera and projection.
  cameraDistance: 34,
  cameraHeight: 9,
  focalLength: 520,
  // Rendering.
  viewDistance: 1400,
  groundSlice: 40,
};
