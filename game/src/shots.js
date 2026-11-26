// Merapi Ridge Run: screenshot modes driven by the page query string.
// ?shot=title shows the title screen, ?shot=ring mid-flight by a ring,
// ?shot=hud a low pass with the instruments lit, ?shot=landing the landing screen.
function applyShotMode(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'title') {
    game.state = 'title';
    return true;
  }
  if (shot === 'ring') {
    game.state = 'flying';
    game.plane.z = 460;
    game.plane.x = game.world.rings[0].x;
    game.plane.y = game.world.rings[0].y;
    game.plane.heading = 0;
    game.score = 100;
    game.ringsHit = 1;
    game.world.rings[0].passed = true;
    return true;
  }
  if (shot === 'hud') {
    game.state = 'flying';
    game.plane.z = 2100;
    game.plane.x = 30;
    game.plane.y = 42;
    game.plane.heading = 0.12;
    game.score = 500;
    game.ringsHit = 5;
    for (let i = 0; i < 5; i++) game.world.rings[i].passed = true;
    return true;
  }
  if (shot === 'landing') {
    game.state = 'landed';
    game.plane.z = FLIGHT_CONFIG.runwayZ - 40;
    game.plane.x = 0;
    game.plane.y = 2;
    game.score = 1200;
    game.ringsHit = FLIGHT_CONFIG.ringCount;
    game.elapsed = 172;
    return true;
  }
  return false;
}
