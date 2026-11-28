// Kitchen hazards: ovens that telegraph, then burst fire across the
// floor, and carving knives swinging like pendulums from the counters.
// Both are telegraphed in the open so a careful turkey can always dodge.
import { hurtPlayer, rectsOverlap } from './player.js';

export function createHazards(zoneDef) {
  const ovens = (zoneDef.ovens || []).map((o) => ({
    x: o.x, y: o.y, width: o.width, height: o.height,
    fireX: o.fireX, fireY: o.fireY, fireW: o.fireW, fireH: o.fireH,
    phase: 'idle', timer: o.offset || 0,
  }));
  const knives = (zoneDef.knives || []).map((k) => ({
    px: k.px, py: k.py, len: k.len, speed: k.speed, offset: k.offset || 0,
    angle: 0, tipX: k.px, tipY: k.py + k.len,
  }));
  return { ovens, knives };
}

// One fixed step. Returns true when a hazard hurt the turkey this step.
export function updateHazards(h, player, dt, time, events) {
  let hurt = false;
  for (const o of h.ovens) {
    o.timer -= dt;
    if (o.phase === 'idle' && o.timer <= 0) { o.phase = 'telegraph'; o.timer = 1.25; }
    else if (o.phase === 'telegraph' && o.timer <= 0) { o.phase = 'burst'; o.timer = 1.5; events.oven = true; }
    else if (o.phase === 'burst' && o.timer <= 0) { o.phase = 'cool'; o.timer = 1.1; }
    else if (o.phase === 'cool' && o.timer <= 0) { o.phase = 'idle'; o.timer = 2.4; }
    if (o.phase === 'burst') {
      const fire = { x: o.fireX, y: o.fireY, width: o.fireW, height: o.fireH };
      if (rectsOverlap(player, fire) && hurtPlayer(player, o.fireX + o.fireW / 2, o.fireY + o.fireH / 2)) hurt = true;
    }
  }
  for (const k of h.knives) {
    k.angle = Math.sin(time * k.speed + k.offset) * 0.95;
    k.tipX = k.px + Math.sin(k.angle) * k.len;
    k.tipY = k.py + Math.cos(k.angle) * k.len;
    // The blade is the segment pivot->tip; hurt when Pip is close to it.
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const dx = k.tipX - k.px;
    const dy = k.tipY - k.py;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((px - k.px) * dx + (py - k.py) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const nx = k.px + dx * t;
    const ny = k.py + dy * t;
    if (Math.hypot(px - nx, py - ny) < 30 && hurtPlayer(player, k.px, k.py)) hurt = true;
  }
  return hurt;
}

// Both hazards hurt through the same knockback + invulnerability window
// as Bram's touch, so one mistake never costs two hearts at once.
