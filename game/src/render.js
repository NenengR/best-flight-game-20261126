// Merapi Ridge Run: everything the player sees, drawn on one canvas.
class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.width = this.canvas.clientWidth || 1280;
    this.height = this.canvas.clientHeight || 720;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  // Project a world point into screen space from the camera.
  project(point, camera, heading) {
    const dx = point.x - camera.x;
    const dy = point.y - camera.y;
    const dz = point.z - camera.z;
    const forward = dx * Math.sin(heading) + dz * Math.cos(heading);
    const right = dx * Math.cos(heading) - dz * Math.sin(heading);
    if (forward < 4) return null;
    const scale = FLIGHT_CONFIG.focalLength / forward;
    return {
      x: this.width / 2 + right * scale,
      y: this.height * 0.42 - dy * scale,
      scale,
      depth: forward,
    };
  }

  drawSky(heading, time) {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 0, 0, this.height * 0.55);
    sky.addColorStop(0, '#2b4a7a');
    sky.addColorStop(0.45, '#7fa8c9');
    sky.addColorStop(0.8, '#f2b880');
    sky.addColorStop(1, '#f7cf9a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height * 0.55);

    // Low dawn sun, drifting with the heading.
    const sunX = this.width * 0.72 - heading * 220;
    const sunY = this.height * 0.2;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
    glow.addColorStop(0.25, 'rgba(255, 200, 120, 0.55)');
    glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = '#ffedb0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  drawClouds(world, camera, heading, time) {
    const ctx = this.ctx;
    ctx.save();
    for (const cloud of world.clouds) {
      const moved = { ...cloud, x: cloud.x + time * cloud.speed };
      const p = this.project(moved, camera, heading);
      if (!p) continue;
      const size = Math.max(8, cloud.size * p.scale * 0.12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, size, size * 0.36, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x - size * 0.5, p.y + size * 0.08, size * 0.6, size * 0.28, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + size * 0.5, p.y + size * 0.08, size * 0.6, size * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawMountainRidges(heading, time) {
    const ctx = this.ctx;
    const horizonY = this.height * 0.42;
    // Far ridge: the smoking volcano ahead.
    ctx.fillStyle = '#6d7d99';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const volcanoX = this.width * 0.5 - heading * 160;
    ctx.lineTo(volcanoX - 260, horizonY);
    ctx.lineTo(volcanoX - 40, horizonY - 150);
    ctx.lineTo(volcanoX + 40, horizonY - 150);
    ctx.lineTo(volcanoX + 260, horizonY);
    ctx.lineTo(this.width, horizonY);
    ctx.closePath();
    ctx.fill();
    // Snow cap on the volcano.
    ctx.fillStyle = '#e8eef5';
    ctx.beginPath();
    ctx.moveTo(volcanoX - 40, horizonY - 150);
    ctx.lineTo(volcanoX + 40, horizonY - 150);
    ctx.lineTo(volcanoX + 18, horizonY - 108);
    ctx.lineTo(volcanoX - 18, horizonY - 108);
    ctx.closePath();
    ctx.fill();
    // Smoke curling from the crater.
    ctx.fillStyle = 'rgba(230, 230, 230, 0.7)';
    const smokeY = horizonY - 165 - Math.sin(time * 0.8) * 6;
    ctx.beginPath();
    ctx.ellipse(volcanoX + Math.sin(time * 0.5) * 12, smokeY, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(volcanoX + 8, smokeY - 22, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Near forested ridges left and right, parallax with the heading.
    ctx.fillStyle = '#3f5a3a';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= this.width; x += 40) {
      const peak = horizonY - 60 - 50 * Math.abs(Math.sin((x + heading * 300) * 0.006));
      ctx.lineTo(x, peak);
    }
    ctx.lineTo(this.width, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  drawGround(world, camera, heading) {
    const ctx = this.ctx;
    const horizonY = this.height * 0.42;
    // Valley floor: a wide trapezoid from the horizon to the bottom.
    const nearLeft = this.project({ x: camera.x - 400, y: 0, z: camera.z + 20 }, camera, heading);
    const nearRight = this.project({ x: camera.x + 400, y: 0, z: camera.z + 20 }, camera, heading);
    const farLeft = this.project({ x: camera.x - 400, y: 0, z: camera.z + FLIGHT_CONFIG.viewDistance }, camera, heading);
    const farRight = this.project({ x: camera.x + 400, y: 0, z: camera.z + FLIGHT_CONFIG.viewDistance }, camera, heading);
    if (nearLeft && nearRight && farLeft && farRight) {
      ctx.fillStyle = '#5d8a3c';
      ctx.beginPath();
      ctx.moveTo(nearLeft.x, nearLeft.y);
      ctx.lineTo(nearRight.x, nearRight.y);
      ctx.lineTo(farRight.x, farRight.y);
      ctx.lineTo(farLeft.x, farLeft.y);
      ctx.closePath();
      ctx.fill();
    }

    // Patchwork fields.
    for (const field of world.fields) {
      const corners = [
        { x: field.x - field.width / 2, y: 0, z: field.z - field.depth / 2 },
        { x: field.x + field.width / 2, y: 0, z: field.z - field.depth / 2 },
        { x: field.x + field.width / 2, y: 0, z: field.z + field.depth / 2 },
        { x: field.x - field.width / 2, y: 0, z: field.z + field.depth / 2 },
      ].map((p) => this.project(p, camera, heading));
      if (corners.some((p) => !p)) continue;
      ctx.fillStyle = field.color;
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.fill();
    }

    // The river, a blue ribbon winding down the valley.
    this.drawRibbon(world.riverPoints, camera, heading, 14, '#4a90c2');
    // The road beside it, with a dashed centre line.
    this.drawRibbon(world.roadPoints, camera, heading, 9, '#5a5a5a');
    this.drawRibbon(world.roadPoints, camera, heading, 1.5, '#f2e6b8');

    // Village rooftops.
    for (const house of world.houses) {
      const p = this.project({ x: house.x, y: 0, z: house.z }, camera, heading);
      if (!p) continue;
      const w = Math.max(2, house.width * p.scale * 0.9);
      const h = Math.max(2, house.depth * p.scale * 0.7);
      ctx.fillStyle = '#e8e0cc';
      ctx.fillRect(p.x - w / 2, p.y - h, w, h);
      ctx.fillStyle = house.roof;
      ctx.beginPath();
      ctx.moveTo(p.x - w / 2 - 1, p.y - h);
      ctx.lineTo(p.x, p.y - h - h * 0.7);
      ctx.lineTo(p.x + w / 2 + 1, p.y - h);
      ctx.closePath();
      ctx.fill();
    }

    // Trees as small dark triangles.
    ctx.fillStyle = '#2f4d28';
    for (const tree of world.trees) {
      const p = this.project({ x: tree.x, y: 0, z: tree.z }, camera, heading);
      if (!p) continue;
      const size = Math.max(1.5, tree.size * p.scale * 0.9);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - size * 2);
      ctx.lineTo(p.x - size * 0.7, p.y);
      ctx.lineTo(p.x + size * 0.7, p.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawRibbon(points, camera, heading, halfWidth, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const pa1 = this.project({ x: a.x - halfWidth, y: 0.5, z: a.z }, camera, heading);
      const pa2 = this.project({ x: a.x + halfWidth, y: 0.5, z: a.z }, camera, heading);
      const pb1 = this.project({ x: b.x - halfWidth, y: 0.5, z: b.z }, camera, heading);
      const pb2 = this.project({ x: b.x + halfWidth, y: 0.5, z: b.z }, camera, heading);
      if (!pa1 || !pa2 || !pb1 || !pb2) continue;
      ctx.beginPath();
      ctx.moveTo(pa1.x, pa1.y);
      ctx.lineTo(pb1.x, pb1.y);
      ctx.lineTo(pb2.x, pb2.y);
      ctx.lineTo(pa2.x, pa2.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawRings(world, camera, heading, time) {
    const ctx = this.ctx;
    const sorted = [...world.rings].sort((a, b) => b.z - a.z);
    for (const ring of sorted) {
      const p = this.project(ring, camera, heading);
      if (!p) continue;
      const radius = Math.max(3, ring.radius * p.scale * 0.9);
      const pulse = 0.75 + 0.25 * Math.sin(time * 3 + ring.index);
      ctx.save();
      ctx.globalAlpha = ring.passed ? 0.25 : pulse;
      ctx.strokeStyle = ring.passed ? '#9fe8a8' : '#ffd34d';
      ctx.lineWidth = Math.max(2, radius * 0.14);
      ctx.shadowColor = ring.passed ? '#7ed491' : '#ffbf2e';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, radius, radius * 1.05, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (!ring.passed) {
        ctx.fillStyle = '#3a2c00';
        ctx.font = `bold ${Math.max(11, radius * 0.42)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(ring.index + 1), p.x, p.y);
      }
    }
  }

  drawRunway(world, camera, heading) {
    const ctx = this.ctx;
    const z0 = FLIGHT_CONFIG.runwayZ - FLIGHT_CONFIG.runwayLength;
    const z1 = FLIGHT_CONFIG.runwayZ + 60;
    const w = FLIGHT_CONFIG.runwayHalfWidth;
    const corners = [
      { x: -w, y: 0.5, z: z0 },
      { x: w, y: 0.5, z: z0 },
      { x: w, y: 0.5, z: z1 },
      { x: -w, y: 0.5, z: z1 },
    ].map((p) => this.project(p, camera, heading));
    if (corners.some((p) => !p)) return;
    ctx.fillStyle = '#3d3d3d';
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.fill();
    // White centre stripes.
    ctx.fillStyle = '#f5f5f5';
    for (let z = z0 + 20; z < z1 - 10; z += 60) {
      const a = this.project({ x: -2, y: 0.7, z }, camera, heading);
      const b = this.project({ x: 2, y: 0.7, z }, camera, heading);
      const c = this.project({ x: 2, y: 0.7, z: z + 28 }, camera, heading);
      const d = this.project({ x: -2, y: 0.7, z: z + 28 }, camera, heading);
      if (!a || !b || !c || !d) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
    // Edge lights.
    ctx.fillStyle = '#ffd34d';
    for (let z = z0; z <= z1; z += 40) {
      for (const side of [-w, w]) {
        const p = this.project({ x: side, y: 1, z }, camera, heading);
        if (!p) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.5, 3 * p.scale * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Screen-space shadow: a soft ellipse under the plane that shrinks and
  // fades as the plane climbs, so it never balloons at close range.
  drawPlaneShadow(plane, planeScreenX, planeScreenY) {
    const ctx = this.ctx;
    const altitudeFactor = Math.max(0.15, 1 - plane.y / 250);
    const radiusX = Math.max(12, 55 - plane.y * 0.15);
    const offsetY = 46 + plane.y * 0.85;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.3 * altitudeFactor})`;
    ctx.beginPath();
    ctx.ellipse(planeScreenX, planeScreenY + offsetY, radiusX, radiusX * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBirds(world, camera, heading, time) {
    const ctx = this.ctx;
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 2;
    for (const bird of world.birds) {
      const flap = Math.sin(time * 6 + bird.phase) * 4;
      const p = this.project({ x: bird.x + Math.sin(time * 0.2 + bird.phase) * 20, y: bird.y, z: bird.z }, camera, heading);
      if (!p) continue;
      const size = Math.max(3, 9 * p.scale * 0.5);
      ctx.beginPath();
      ctx.moveTo(p.x - size, p.y - flap);
      ctx.quadraticCurveTo(p.x, p.y + 2, p.x + size, p.y - flap);
      ctx.stroke();
    }
  }

  drawCockpitFrame() {
    const ctx = this.ctx;
    // Dark canopy frame at the bottom corners, like looking out of a cockpit.
    ctx.fillStyle = 'rgba(18, 22, 30, 0.92)';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, this.height * 0.86);
    ctx.quadraticCurveTo(this.width * 0.18, this.height * 0.9, this.width * 0.3, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(this.width, this.height);
    ctx.lineTo(this.width, this.height * 0.86);
    ctx.quadraticCurveTo(this.width * 0.82, this.height * 0.9, this.width * 0.7, this.height);
    ctx.closePath();
    ctx.fill();
    // Instrument glareshield along the bottom.
    const shield = ctx.createLinearGradient(0, this.height * 0.9, 0, this.height);
    shield.addColorStop(0, '#232a36');
    shield.addColorStop(1, '#10141c');
    ctx.fillStyle = shield;
    ctx.fillRect(this.width * 0.3, this.height * 0.94, this.width * 0.4, this.height * 0.06);
  }

  drawHud(plane, world, message, time) {
    const ctx = this.ctx;
    const pad = 16;
    ctx.textBaseline = 'alphabetic';

    // Top-left instrument cluster: altitude, speed, heading.
    this.drawInstrumentPanel(16, 16, 250, 118, [
      ['ALT', `${plane.altitudeFeet()} FT`],
      ['SPD', `${plane.airspeedKnots()} KT`],
      ['HDG', `${String(Math.round(plane.headingDegrees())).padStart(3, '0')} DEG`],
    ]);

    // Compass strip under the cluster.
    const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const headingDeg = plane.headingDegrees();
    const compassIndex = Math.round(headingDeg / 45) % 8;
    ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
    ctx.fillRect(16, 142, 250, 30);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`-- ${compass[compassIndex]} ${Math.round(headingDeg)} DEG --`, 141, 162);

    // Top-right: score, rings, timer.
    this.drawInstrumentPanel(this.width - 266, 16, 250, 118, [
      ['SCORE', String(world.score || 0)],
      ['RINGS', `${world.ringsPassed()} / ${FLIGHT_CONFIG.ringCount}`],
      ['TIME', world.timerText || '0:00'],
    ]);

    // Fuel gauge, bottom centre-left.
    const fuelX = this.width / 2 - 130;
    const fuelY = this.height - 52;
    ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
    ctx.fillRect(fuelX - 10, fuelY - 26, 280, 44);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('FUEL', fuelX, fuelY - 8);
    ctx.fillStyle = '#333c48';
    ctx.fillRect(fuelX + 52, fuelY - 20, 200, 14);
    const fuelColor = plane.fuel > 25 ? '#7ed491' : '#ff5a4d';
    ctx.fillStyle = fuelColor;
    ctx.fillRect(fuelX + 52, fuelY - 20, 200 * (plane.fuel / FLIGHT_CONFIG.fuelMax), 14);

    // Artificial horizon, bottom right.
    const ahX = this.width - 90;
    const ahY = this.height - 90;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ahX, ahY, 44, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#7fa8c9';
    ctx.fillRect(ahX - 44, ahY - 44, 88, 88);
    ctx.save();
    ctx.translate(ahX, ahY);
    ctx.rotate(-plane.roll);
    ctx.translate(0, plane.pitch * 90);
    ctx.fillStyle = '#5d8a3c';
    ctx.fillRect(-60, 0, 120, 60);
    ctx.restore();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ahX - 30, ahY);
    ctx.lineTo(ahX + 30, ahY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ahX - 10, ahY);
    ctx.lineTo(ahX, ahY - 8);
    ctx.lineTo(ahX + 10, ahY);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ahX, ahY, 44, 0, Math.PI * 2);
    ctx.stroke();

    // Centre message.
    if (message) {
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 14, 20, 0.65)';
      const textWidth = ctx.measureText(message).width;
      ctx.fillRect(this.width / 2 - textWidth / 2 - 16, this.height * 0.2 - 34, textWidth + 32, 48);
      ctx.fillStyle = '#ffd34d';
      ctx.fillText(message, this.width / 2, this.height * 0.2);
    }

    // Low altitude warning.
    if (plane.y < 25 && time % 1 < 0.6) {
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff5a4d';
      ctx.fillText('TOO LOW, PULL UP', this.width / 2, this.height * 0.3);
    }
  }

  drawInstrumentPanel(x, y, width, height, rows) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10, 14, 20, 0.72)';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(255, 211, 77, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
    rows.forEach((row, index) => {
      const rowY = y + 30 + index * 32;
      ctx.fillStyle = '#8fa8bf';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(row[0], x + 14, rowY);
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'right';
      // Warm glow behind the lit numbers.
      ctx.shadowColor = '#ffb52e';
      ctx.shadowBlur = 8;
      ctx.fillText(row[1], x + width - 14, rowY + 2);
      ctx.shadowBlur = 0;
    });
  }

  drawTitleScreen() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 12, 22, 0.55)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('MERAPI RIDGE RUN', this.width / 2, this.height * 0.3);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Fly the dawn valley, thread all twelve rings, land on the runway.', this.width / 2, this.height * 0.3 + 44);
    ctx.font = '19px sans-serif';
    ctx.fillStyle = '#cfe0ee';
    ctx.fillText('Arrow keys or WASD to steer  |  Shift to speed up  |  Control to slow down', this.width / 2, this.height * 0.3 + 92);
    ctx.fillText('P to pause  |  M to mute  |  Watch your fuel', this.width / 2, this.height * 0.3 + 124);
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Press Enter or click to fly', this.width / 2, this.height * 0.3 + 190);
    ctx.fillStyle = '#8fa8bf';
    ctx.font = '15px sans-serif';
    ctx.fillText('An original flight game for the make.fun best flight game bounty', this.width / 2, this.height - 24);
  }

  drawPauseScreen() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 12, 22, 0.6)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('PAUSED', this.width / 2, this.height * 0.45);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P or Escape to keep flying', this.width / 2, this.height * 0.45 + 44);
  }

  drawEndScreen(title, lines) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 12, 22, 0.62)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(title, this.width / 2, this.height * 0.34);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    lines.forEach((line, index) => {
      ctx.fillText(line, this.width / 2, this.height * 0.34 + 48 + index * 38);
    });
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Press R to fly again', this.width / 2, this.height * 0.34 + 48 + lines.length * 38 + 24);
  }
}
