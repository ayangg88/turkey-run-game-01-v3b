// Bram the farmer: patrol / suspicious / chase / search.
// He walks waypoints with a visible vision cone. Seeing Pip raises his
// suspicion; a full meter means a chase. Lose him, and he searches the
// last place he saw Pip — including peeking into the nearest haystack.
import { FARMER } from './config.js';
import { moveBox, pointInRect } from './player.js';

export const STATE_PATROL = 'patrol';
export const STATE_SUSPICIOUS = 'suspicious';
export const STATE_CHASE = 'chase';
export const STATE_SEARCH = 'search';

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// True when the segment (x1,y1)-(x2,y2) crosses no solid rectangle.
export function losClear(x1, y1, x2, y2, solids) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 18));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = x1 + dx * t;
    const y = y1 + dy * t;
    for (const s of solids) {
      if (pointInRect(x, y, s)) return false;
    }
  }
  return true;
}

export function createFarmer(waypoints, x, y) {
  return {
    x, y, width: FARMER.width, height: FARMER.height,
    facing: Math.PI / 2,
    state: STATE_PATROL,
    suspicion: 0,
    waypoints,
    wpIndex: 0,
    lastSeenX: x, lastSeenY: y,
    loseTimer: 0,
    searchTimer: 0,
    searchTarget: null,
    pauseTimer: 0,
    speed: FARMER.patrol,
  };
}

// Can Bram see Pip right now? Hidden Pip is invisible; rustling Pip
// is heard, not seen, and handled by the caller.
export function canSee(f, player, solids) {
  if (player.hidden) return false;
  const fx = f.x + f.width / 2;
  const fy = f.y + f.height / 2;
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  const dist = Math.hypot(px - fx, py - fy);
  if (dist > FARMER.visionRange) return false;
  const ang = Math.atan2(py - fy, px - fx);
  if (Math.abs(angleDiff(ang, f.facing)) > FARMER.visionHalfAngle) return false;
  return losClear(fx, fy, px, py, solids);
}

function moveToward(f, tx, ty, speed, dt, solids) {
  const cx = f.x + f.width / 2;
  const cy = f.y + f.height / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;
  const step = Math.min(dist, speed * dt);
  f.facing = Math.atan2(dy, dx);
  moveBox(f, (dx / dist) * step, (dy / dist) * step, solids);
  return dist - step < 6;
}

export function updateFarmer(f, player, dt, solids, covers) {
  let spotted = false; // suspicion just hit full: chase begins
  const seen = canSee(f, player, solids);
  const fx = f.x + f.width / 2;
  const fy = f.y + f.height / 2;
  const px = player.x + player.width / 2;
  const py = player.y + player.height / 2;
  const dist = Math.hypot(px - fx, py - fy);

  if (seen) {
    f.lastSeenX = px;
    f.lastSeenY = py;
    f.loseTimer = 0;
    const gain = dist < 140 ? FARMER.suspicionGainClose : FARMER.suspicionGainFar;
    const before = f.suspicion;
    f.suspicion = Math.min(100, f.suspicion + gain * dt);
    if (before < 100 && f.suspicion >= 100) {
      f.state = STATE_CHASE;
      spotted = true;
    } else if (f.suspicion >= 55 && f.state === STATE_PATROL) {
      f.state = STATE_SUSPICIOUS;
    }
  } else {
    // Rustling nearby gives Pip away by ear, slowly.
    if (player.rustling && dist < 320) {
      f.suspicion = Math.min(100, f.suspicion + 26 * dt);
      f.lastSeenX = px;
      f.lastSeenY = py;
      if (f.suspicion >= 55 && f.state === STATE_PATROL) f.state = STATE_SUSPICIOUS;
    } else {
      f.suspicion = Math.max(0, f.suspicion - FARMER.suspicionDecay * dt);
    }
  }

  if (f.state === STATE_CHASE) {
    f.speed = FARMER.chase;
    if (seen) f.loseTimer = 0;
    else {
      f.loseTimer += dt;
      if (f.loseTimer > FARMER.chaseMemory) {
        f.state = STATE_SEARCH;
        f.searchTimer = 0;
        f.searchTarget = null;
      }
    }
    moveToward(f, f.lastSeenX, f.lastSeenY, f.speed, dt, solids);
  } else if (f.state === STATE_SUSPICIOUS) {
    f.speed = FARMER.suspicious;
    const arrived = moveToward(f, f.lastSeenX, f.lastSeenY, f.speed, dt, solids);
    if (arrived) {
      f.pauseTimer += dt;
      f.facing += dt * 1.4;
      if (f.pauseTimer > 1.2) {
        f.pauseTimer = 0;
        f.state = f.suspicion >= 30 ? STATE_SEARCH : STATE_PATROL;
        f.searchTimer = 0;
        f.searchTarget = null;
      }
    }
  } else if (f.state === STATE_SEARCH) {
    f.speed = FARMER.search;
    f.searchTimer += dt;
    if (!f.searchTarget) {
      // Peek into the nearest cover to the last-seen spot.
      let best = null;
      let bestD = Infinity;
      for (const c of covers) {
        const ccx = c.x + c.width / 2;
        const ccy = c.y + c.height / 2;
        const d = Math.hypot(ccx - f.lastSeenX, ccy - f.lastSeenY);
        if (d < bestD) { bestD = d; best = { x: ccx, y: ccy }; }
      }
      f.searchTarget = best || { x: f.lastSeenX, y: f.lastSeenY };
    }
    const arrived = moveToward(f, f.searchTarget.x, f.searchTarget.y, f.speed, dt, solids);
    if (arrived) f.facing += dt * 2.2;
    if (f.searchTimer > 3.2 || f.suspicion <= 0) {
      f.state = STATE_PATROL;
      f.suspicion = Math.min(f.suspicion, 30);
      f.searchTarget = null;
    }
  } else {
    // Patrol: walk the waypoints, pausing and looking around at each one.
    f.speed = FARMER.patrol;
    if (f.pauseTimer > 0) {
      f.pauseTimer -= dt;
      f.facing += dt * 0.9;
    } else {
      const wp = f.waypoints[f.wpIndex % f.waypoints.length];
      const arrived = moveToward(f, wp.x, wp.y, f.speed, dt, solids);
      if (arrived) {
        f.wpIndex = (f.wpIndex + 1) % f.waypoints.length;
        f.pauseTimer = 0.7;
      }
    }
  }
  return spotted;
}

// The search is the fair part: Bram checks the haystack nearest to where
// he last saw Pip, so hiding in the obvious pile after a chase is a risk.
