// Merapi Ridge Run: the valley itself, river, road, village, rings, runway.
class ValleyWorld {
  constructor(seed) {
    const rng = makeSeededRandom(seed);
    this.seed = seed;
    this.rings = [];
    this.fields = [];
    this.trees = [];
    this.houses = [];
    this.clouds = [];
    this.birds = [];
    this.riverPoints = [];
    this.roadPoints = [];

    // Twelve rings snake down the valley centre, rising and falling.
    for (let i = 0; i < FLIGHT_CONFIG.ringCount; i++) {
      const z = 500 + i * 420;
      this.rings.push({
        index: i,
        x: Math.sin(i * 0.9) * 90 + rng.range(-25, 25),
        y: 70 + Math.sin(i * 0.7) * 55 + rng.range(0, 30),
        z,
        radius: FLIGHT_CONFIG.ringRadius,
        passed: false,
      });
    }

    // Patchwork fields across the valley floor.
    const fieldGreens = ['#5d8a3c', '#6d9a44', '#4e7a35', '#7fae4e', '#8a9a3e'];
    for (let i = 0; i < 90; i++) {
      const z = rng.range(150, FLIGHT_CONFIG.worldLength - 200);
      this.fields.push({
        x: rng.range(-200, 200),
        z,
        width: rng.range(40, 110),
        depth: rng.range(60, 160),
        color: rng.pick(fieldGreens),
      });
    }

    // Trees cluster near the valley edges and the river.
    for (let i = 0; i < 260; i++) {
      const z = rng.range(120, FLIGHT_CONFIG.worldLength - 100);
      const side = rng.next() < 0.5 ? -1 : 1;
      this.trees.push({
        x: side * rng.range(120, 210),
        z,
        size: rng.range(6, 14),
      });
    }

    // One small village with red rooftops beside the road.
    for (let i = 0; i < 26; i++) {
      this.houses.push({
        x: 60 + rng.range(-45, 45),
        z: 1950 + rng.range(-120, 120),
        width: rng.range(10, 18),
        depth: rng.range(8, 14),
        roof: rng.pick(['#b0402f', '#8f3527', '#a84a35']),
      });
    }

    // Clouds drift high over the valley.
    for (let i = 0; i < 26; i++) {
      this.clouds.push({
        x: rng.range(-500, 500),
        y: rng.range(240, 420),
        z: rng.range(0, FLIGHT_CONFIG.worldLength),
        size: rng.range(40, 110),
        speed: rng.range(2, 6),
      });
    }

    // Birds cross the sky in small flocks.
    for (let i = 0; i < 14; i++) {
      this.birds.push({
        x: rng.range(-150, 150),
        y: rng.range(120, 220),
        z: rng.range(200, 4000),
        phase: rng.range(0, Math.PI * 2),
      });
    }

    // The river winds down the valley floor.
    for (let z = 0; z <= FLIGHT_CONFIG.worldLength; z += 120) {
      this.riverPoints.push({ x: -80 + Math.sin(z * 0.0011) * 70, z });
    }

    // The road runs beside the river to the runway.
    for (let z = 0; z <= FLIGHT_CONFIG.worldLength; z += 120) {
      this.roadPoints.push({ x: 40 + Math.sin(z * 0.0009 + 1.2) * 45, z });
    }
  }

  // Ground height at a point: gentle floor, steep forested ridges at the sides.
  terrainHeightAt(x, z) {
    const floor = 6 * Math.sin(z * 0.004) + 4 * Math.sin(z * 0.0013 + 2);
    const side = Math.max(0, Math.abs(x) - FLIGHT_CONFIG.valleyHalfWidth);
    const ridge = side * side * 0.012;
    return floor + ridge;
  }

  riverXAt(z) {
    return -80 + Math.sin(z * 0.0011) * 70;
  }

  roadXAt(z) {
    return 40 + Math.sin(z * 0.0009 + 1.2) * 45;
  }

  nextRing() {
    return this.rings.find((ring) => !ring.passed) || null;
  }

  ringsPassed() {
    return this.rings.filter((ring) => ring.passed).length;
  }

  isOverRunway(x, z) {
    return (
      Math.abs(x) < FLIGHT_CONFIG.runwayHalfWidth &&
      z > FLIGHT_CONFIG.runwayZ - FLIGHT_CONFIG.runwayLength &&
      z < FLIGHT_CONFIG.runwayZ + 60
    );
  }
}
