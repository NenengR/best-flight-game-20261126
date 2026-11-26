// Merapi Ridge Run: the game loop, states, scoring, and wiring.
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new FlightInput();
    this.audio = new FlightAudio();
    this.world = new ValleyWorld(20261126);
    this.plane = new Plane();
    this.state = 'title';
    this.score = 0;
    this.ringsHit = 0;
    this.elapsed = 0;
    this.message = '';
    this.messageUntil = 0;
    this.time = 0;
    this.lastTimestamp = 0;
    this.shotMode = false;
    this.lowFuelWarned = false;

    this.input.onKeyDown = (key) => this.handleKey(key);
    this.input.onClick = () => this.handleClick();
  }

  handleKey(key) {
    if (key === 'enter' && this.state === 'title') {
      this.startFlight();
      return;
    }
    if (key === 'enter' && (this.state === 'crashed' || this.state === 'landed')) {
      this.resetRun();
      this.startFlight();
      return;
    }
    if (key === 'r' && (this.state === 'crashed' || this.state === 'landed')) {
      this.resetRun();
      this.startFlight();
      return;
    }
    if ((key === 'p' || key === 'escape') && this.state === 'flying') {
      this.state = 'paused';
      this.audio.stopEngine();
      return;
    }
    if ((key === 'p' || key === 'escape') && this.state === 'paused') {
      this.state = 'flying';
      return;
    }
    if (key === 'm') {
      this.audio.toggleMute();
    }
  }

  handleClick() {
    if (this.state === 'title') this.startFlight();
  }

  startFlight() {
    this.audio.ensureContext();
    this.state = 'flying';
    this.showMessage('Ring 1 of 12 ahead, good luck');
  }

  resetRun() {
    this.world = new ValleyWorld(20261126);
    this.plane = new Plane();
    this.score = 0;
    this.ringsHit = 0;
    this.elapsed = 0;
    this.lowFuelWarned = false;
    this.state = 'title';
  }

  showMessage(text) {
    this.message = text;
    this.messageUntil = this.time + 3;
  }

  get timerText() {
    const total = Math.floor(this.elapsed);
    const minutes = Math.floor(total / 60);
    const seconds = String(total % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  update(dt) {
    this.time += dt;
    if (this.state !== 'flying') return;
    this.elapsed += dt;
    this.plane.update(this.input, dt);
    this.audio.setEngine(this.plane.speedFraction());

    // Rings: fly through one to score and refuel.
    for (const ring of this.world.rings) {
      if (ring.passed) continue;
      const dz = Math.abs(this.plane.z - ring.z);
      const dx = this.plane.x - ring.x;
      const dy = this.plane.y - ring.y;
      if (dz < 10 && Math.hypot(dx, dy) < ring.radius) {
        ring.passed = true;
        this.ringsHit++;
        this.score += FLIGHT_CONFIG.ringScore;
        this.plane.fuel = Math.min(FLIGHT_CONFIG.fuelMax, this.plane.fuel + FLIGHT_CONFIG.fuelPerRing);
        this.audio.playRingChime();
        const next = this.world.nextRing();
        this.showMessage(next ? `Ring ${next.index + 1} of ${FLIGHT_CONFIG.ringCount}` : 'Final approach, line up with the runway');
      }
    }

    // Low fuel warning, once.
    if (this.plane.fuel < 20 && !this.lowFuelWarned) {
      this.lowFuelWarned = true;
      this.showMessage('Low fuel, reach the next ring');
      this.audio.playWarning();
    }
    if (this.plane.fuel <= 0) {
      this.crash('Out of fuel');
      return;
    }

    // Landing: gentle touchdown on the runway after the last ring.
    const ground = this.world.terrainHeightAt(this.plane.x, this.plane.z);
    const heightAboveGround = this.plane.y - ground;
    if (this.world.isOverRunway(this.plane.x, this.plane.z) && heightAboveGround < 8) {
      if (this.ringsHit >= FLIGHT_CONFIG.ringCount || this.plane.z > FLIGHT_CONFIG.runwayZ - 100) {
        this.land();
        return;
      }
    }

    // Crash: terrain, water, or a ridge.
    if (heightAboveGround <= 1.5) {
      this.crash('You hit the ground');
    }
  }

  crash(reason) {
    this.state = 'crashed';
    this.crashReason = reason;
    this.audio.stopEngine();
    this.audio.playCrashThud();
  }

  land() {
    this.state = 'landed';
    this.audio.stopEngine();
    this.audio.playLandingApplause();
  }

  render() {
    const ctx = this.renderer.ctx;
    const camera = this.plane.cameraPosition();
    const heading = this.plane.heading;
    this.renderer.drawSky(heading, this.time);
    this.renderer.drawClouds(this.world, camera, heading, this.time);
    this.renderer.drawMountainRidges(heading, this.time);
    this.renderer.drawGround(this.world, camera, heading);
    this.renderer.drawRunway(this.world, camera, heading);
    this.renderer.drawRings(this.world, camera, heading, this.time);
    const planeScreenX = this.renderer.width / 2;
    const planeScreenY = this.renderer.height * 0.62;
    this.renderer.drawPlaneShadow(this.plane, planeScreenX, planeScreenY);
    this.renderer.drawBirds(this.world, camera, heading, this.time);

    // The aircraft, centre screen, a little below the middle.
    const planeScale = Math.min(this.renderer.width / 1280, this.renderer.height / 720);
    this.plane.draw(ctx, planeScreenX, planeScreenY, planeScale * 1.1);
    this.renderer.drawCockpitFrame();

    if (this.state === 'flying' || this.state === 'paused') {
      const message = this.time < this.messageUntil ? this.message : '';
      this.renderer.drawHud(this.plane, this.worldView(), message, this.time);
    }
    if (this.state === 'title') this.renderer.drawTitleScreen();
    if (this.state === 'paused') this.renderer.drawPauseScreen();
    if (this.state === 'crashed') {
      this.renderer.drawEndScreen('CRASHED', [
        this.crashReason || 'You hit the ground',
        `Score ${this.score}  |  Rings ${this.ringsHit} of ${FLIGHT_CONFIG.ringCount}`,
        `Time ${this.timerText}`,
      ]);
    }
    if (this.state === 'landed') {
      this.renderer.drawEndScreen('LANDED', [
        'A smooth touchdown on the runway.',
        `Score ${this.score}  |  Rings ${this.ringsHit} of ${FLIGHT_CONFIG.ringCount}`,
        `Time ${this.timerText}`,
      ]);
    }
  }

  // The HUD reads score and timer from the game, rings from the world.
  worldView() {
    return {
      score: this.score,
      timerText: this.timerText,
      ringsPassed: () => this.ringsHit,
      rings: this.world.rings,
    };
  }

  frame(timestamp) {
    const dt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000 || 0.016);
    this.lastTimestamp = timestamp;
    this.update(dt);
    this.render();
    requestAnimationFrame((next) => this.frame(next));
  }

  start() {
    const params = new URLSearchParams(window.location.search);
    this.shotMode = applyShotMode(this, params);
    if (this.shotMode) this.audio.muted = true;
    requestAnimationFrame((timestamp) => this.frame(timestamp));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const game = new Game(canvas);
  window.MERAPI_GAME = game;
  game.start();
});
