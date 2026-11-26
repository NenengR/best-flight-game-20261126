// Merapi Ridge Run: the little red-and-white propeller plane.
class Plane {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0;
    this.y = FLIGHT_CONFIG.startAltitude;
    this.z = 40;
    this.speed = FLIGHT_CONFIG.startSpeed;
    this.heading = 0;
    this.pitch = 0;
    this.roll = 0;
    this.fuel = FLIGHT_CONFIG.fuelMax;
    this.propellerAngle = 0;
  }

  update(input, dt) {
    // Roll follows the stick; heading follows the roll.
    const targetRoll = input.steerLeft() ? -FLIGHT_CONFIG.rollMax : input.steerRight() ? FLIGHT_CONFIG.rollMax : 0;
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 4);
    this.heading += this.roll * FLIGHT_CONFIG.turnRate * dt;

    // Pitch follows the stick, nose up or down.
    const targetPitch = input.pitchUp() ? FLIGHT_CONFIG.pitchMax : input.pitchDown() ? -FLIGHT_CONFIG.pitchMax : 0;
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 4);

    // Throttle: Shift faster, Control slower.
    const targetSpeed = input.throttleUp()
      ? FLIGHT_CONFIG.maxSpeed
      : input.throttleDown()
        ? FLIGHT_CONFIG.minSpeed
        : FLIGHT_CONFIG.baseSpeed;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 1.5);

    // Move forward along the heading, climb or dive with the pitch.
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.z += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.pitch) * FLIGHT_CONFIG.climbRate * dt * (this.speed / FLIGHT_CONFIG.baseSpeed);

    // Stay inside the valley walls; the ridges push back gently.
    const maxX = FLIGHT_CONFIG.valleyHalfWidth + 60;
    if (this.x > maxX) {
      this.x = maxX;
      this.heading = Math.min(this.heading, 0);
    }
    if (this.x < -maxX) {
      this.x = -maxX;
      this.heading = Math.max(this.heading, 0);
    }
    if (this.y < 0.5) this.y = 0.5;

    this.fuel = Math.max(0, this.fuel - FLIGHT_CONFIG.fuelDrainPerSecond * dt);
    this.propellerAngle += dt * (6 + this.speed * 0.25);
  }

  // Where the camera sits: behind and above the plane, looking along its heading.
  cameraPosition() {
    return {
      x: this.x - Math.sin(this.heading) * FLIGHT_CONFIG.cameraDistance,
      y: this.y + FLIGHT_CONFIG.cameraHeight,
      z: this.z - Math.cos(this.heading) * FLIGHT_CONFIG.cameraDistance,
    };
  }

  speedFraction() {
    return (this.speed - FLIGHT_CONFIG.minSpeed) / (FLIGHT_CONFIG.maxSpeed - FLIGHT_CONFIG.minSpeed);
  }

  headingDegrees() {
    let degrees = (-this.heading * 180) / Math.PI;
    degrees = ((degrees % 360) + 360) % 360;
    return degrees;
  }

  altitudeFeet() {
    return Math.max(0, Math.round(this.y * 3.2));
  }

  airspeedKnots() {
    return Math.round(this.speed * 1.6);
  }

  // The plane itself, drawn in the middle of the screen, banked by its roll.
  draw(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.roll * 0.8);
    ctx.scale(scale, scale);

    // Shadow under the tail fin.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 34, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail fin, nearest the viewer at the bottom of the sprite.
    ctx.fillStyle = '#c23b2e';
    ctx.beginPath();
    ctx.moveTo(-6, 52);
    ctx.lineTo(6, 52);
    ctx.lineTo(4, 78);
    ctx.lineTo(-4, 78);
    ctx.closePath();
    ctx.fill();

    // Rear fuselage tapering to the tail.
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath();
    ctx.moveTo(-9, 50);
    ctx.lineTo(9, 50);
    ctx.lineTo(4, 76);
    ctx.lineTo(-4, 76);
    ctx.closePath();
    ctx.fill();

    // Main wings.
    ctx.fillStyle = '#c23b2e';
    ctx.beginPath();
    ctx.moveTo(-72, -18);
    ctx.lineTo(72, -18);
    ctx.lineTo(64, 2);
    ctx.lineTo(-64, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-72, -18, 144, 3);

    // Fuselage body: nose tapering at the top, tail at the bottom.
    const body = ctx.createLinearGradient(0, -62, 0, 58);
    body.addColorStop(0, '#f2ede2');
    body.addColorStop(1, '#c9c2b2');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(-4, -62);
    ctx.quadraticCurveTo(-13, -20, -12, 0);
    ctx.quadraticCurveTo(-11, 30, -8, 58);
    ctx.lineTo(8, 58);
    ctx.quadraticCurveTo(11, 30, 12, 0);
    ctx.quadraticCurveTo(13, -20, 4, -62);
    ctx.closePath();
    ctx.fill();

    // Red cheatline along the fuselage.
    ctx.fillStyle = '#c23b2e';
    ctx.fillRect(-11, -8, 22, 5);

    // Cockpit windows.
    ctx.fillStyle = '#1d3a4d';
    ctx.beginPath();
    ctx.ellipse(0, -44, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-2, -47, 2.5, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Spinning propeller at the nose, far end of the sprite.
    ctx.save();
    ctx.translate(0, -62);
    ctx.rotate(this.propellerAngle);
    ctx.fillStyle = 'rgba(40, 40, 40, 0.75)';
    ctx.beginPath();
    ctx.ellipse(0, -16, 3, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 16, 3, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#c23b2e';
    ctx.beginPath();
    ctx.arc(0, -62, 5, 0, Math.PI * 2);
    ctx.fill();

    // Navigation lights: red left, green right, white tail.
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath();
    ctx.arc(-72, -8, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2eff5e';
    ctx.beginPath();
    ctx.arc(72, -8, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 78, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
