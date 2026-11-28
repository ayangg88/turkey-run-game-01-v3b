// Pip the turkey: movement, stamina, knockback and hiding.
// Movement collides axis by axis against the zone's solid rectangles
// and the outer walls, so Pip slides along fences instead of sticking.
import { FIELD, PLAYER } from './config.js';

export function rectsOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
}

// Move a box by (dx, dy), resolving each axis against the solids and
// the playfield walls. Returns nothing; mutates the box in place.
export function moveBox(box, dx, dy, solids) {
  box.x += dx;
  for (const s of solids) {
    if (!rectsOverlap(box, s)) continue;
    if (dx > 0) box.x = s.x - box.width;
    else if (dx < 0) box.x = s.x + s.width;
  }
  box.x = Math.min(FIELD.width - FIELD.wall - box.width, Math.max(FIELD.wall, box.x));
  box.y += dy;
  for (const s of solids) {
    if (!rectsOverlap(box, s)) continue;
    if (dy > 0) box.y = s.y - box.height;
    else if (dy < 0) box.y = s.y + s.height;
  }
  box.y = Math.min(FIELD.height - FIELD.wall - box.height, Math.max(FIELD.wall, box.y));
}

export function createPlayer(x, y) {
  return {
    x, y, width: PLAYER.width, height: PLAYER.height,
    facing: 0, // radians the turkey looks toward
    stamina: PLAYER.staminaMax,
    invulnerable: 0,
    kx: 0, ky: 0, // knockback velocity, decays each step
    moving: false,
    sprinting: false,
    hidden: false,
    rustling: false,
    stepTimer: 0,
  };
}

// One fixed step. `vec` is the normalised steering vector, `wantSprint`
// the Shift key. `covers` are the hideable rectangles; `solids` block.
// Returns true when a footstep sound is due.
export function updatePlayer(p, vec, wantSprint, dt, solids, covers) {
  const wantMove = vec.x !== 0 || vec.y !== 0;
  const canSprint = wantSprint && p.stamina > 1 && wantMove;
  p.sprinting = canSprint;
  const speed = canSprint ? PLAYER.sprint : PLAYER.walk;
  if (canSprint) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);

  // Knockback first, then steering, both through the same collision.
  if (p.kx !== 0 || p.ky !== 0) {
    moveBox(p, p.kx * dt, p.ky * dt, solids);
    p.kx *= Math.pow(0.0001, dt);
    p.ky *= Math.pow(0.0001, dt);
    if (Math.hypot(p.kx, p.ky) < 8) { p.kx = 0; p.ky = 0; }
  }
  p.moving = wantMove;
  if (wantMove) {
    p.facing = Math.atan2(vec.y, vec.x);
    // Creeping through cover is slower and quieter.
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2;
    const inCover = covers.some((c) => pointInRect(cx, cy, c));
    const coverSlow = inCover && !canSprint ? 0.62 : 1;
    moveBox(p, vec.x * speed * coverSlow * dt, vec.y * speed * coverSlow * dt, solids);
  }
  if (p.invulnerable > 0) p.invulnerable = Math.max(0, p.invulnerable - dt);

  // Hiding: fully inside a cover rectangle and not sprinting.
  const cx = p.x + p.width / 2;
  const cy = p.y + p.height / 2;
  let hidden = false;
  let rustling = false;
  for (const c of covers) {
    const inside = p.x >= c.x - 2 && p.y >= c.y - 2 &&
      p.x + p.width <= c.x + c.width + 2 && p.y + p.height <= c.y + c.height + 2;
    if (!inside) continue;
    if (canSprint) rustling = true;
    else hidden = true;
    break;
  }
  p.hidden = hidden;
  p.rustling = rustling;

  // Footstep pacing: quicker while sprinting.
  let stepped = false;
  if (wantMove) {
    p.stepTimer -= dt * (canSprint ? 1.7 : 1);
    if (p.stepTimer <= 0) {
      p.stepTimer = 0.34;
      stepped = true;
    }
  } else {
    p.stepTimer = 0;
  }
  return stepped;
}

// Hurt the turkey: lose invulnerability window and fling it away from (fx, fy).
export function hurtPlayer(p, fx, fy) {
  if (p.invulnerable > 0) return false;
  p.invulnerable = PLAYER.invulnerable;
  const dx = (p.x + p.width / 2) - fx;
  const dy = (p.y + p.height / 2) - fy;
  const len = Math.hypot(dx, dy) || 1;
  p.kx = (dx / len) * PLAYER.knockback;
  p.ky = (dy / len) * PLAYER.knockback;
  return true;
}

// Hiding is a property of where Pip stands, not a button: step fully
// into cover and stop sprinting, and Bram's cone passes right over you.
