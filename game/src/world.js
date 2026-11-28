// The world: three zones (Farmyard -> Barn -> Kitchen), corn to collect,
// the locked gate in each zone, hearts, score, particles and the step
// that ties the turkey, the farmer and the hazards together.
// No drawing and no browser in here: step() returns bit flags so the
// caller can play sounds and change screens without the world knowing.
import { CORN_PER_GATE, CORN_PER_ZONE, FIELD, HEARTS, SCORE, STEP, ZONE_NAMES } from './config.js';
import { createPlayer, hurtPlayer, rectsOverlap, updatePlayer } from './player.js';
import { createFarmer, updateFarmer } from './farmer.js';
import { createHazards, updateHazards } from './hazards.js';

export const EVENT_CORN = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_GATE = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_SPOTTED = 32;
export const EVENT_OVEN = 64;
export const EVENT_STEP = 128;
export const EVENT_RUSTLE = 256;

// Each zone is one walled arena. solids block, covers hide, corn feeds
// the gate, ovens/knives only exist in the kitchen, and the exit is the
// gate (zones 0-1) or the kitchen window (zone 2).
export const ZONES = [
  {
    name: 'Farmyard',
    start: { x: 120, y: 560 },
    farmerStart: { x: 900, y: 180 },
    waypoints: [{ x: 300, y: 300 }, { x: 640, y: 170 }, { x: 980, y: 320 }, { x: 640, y: 520 }, { x: 300, y: 480 }],
    solids: [
      { x: 900, y: 80, width: 190, height: 120 },
      { x: 150, y: 500, width: 150, height: 60 },
      { x: 1050, y: 560, width: 130, height: 70 },
    ],
    covers: [
      { x: 180, y: 130, width: 160, height: 115, kind: 'hay' },
      { x: 560, y: 420, width: 170, height: 115, kind: 'hay' },
      { x: 980, y: 470, width: 160, height: 115, kind: 'hay' },
      { x: 340, y: 120, width: 100, height: 270, kind: 'cornrow' },
      { x: 1080, y: 150, width: 120, height: 85, kind: 'bush' },
    ],
    cornSpots: [[260, 320], [430, 180], [700, 300], [860, 560], [1120, 320], [520, 600], [1020, 90]],
    gate: { x: 600, y: 26, width: 80, height: 30 },
    exit: { x: 600, y: 26, width: 80, height: 30 },
    ovens: [],
    knives: [],
  },
  {
    name: 'Barn',
    start: { x: 120, y: 560 },
    farmerStart: { x: 880, y: 200 },
    waypoints: [{ x: 320, y: 260 }, { x: 640, y: 160 }, { x: 1000, y: 300 }, { x: 700, y: 560 }, { x: 280, y: 560 }],
    solids: [
      { x: 200, y: 140, width: 130, height: 95 },
      { x: 850, y: 120, width: 150, height: 105 },
      { x: 480, y: 470, width: 240, height: 95 },
      { x: 1080, y: 560, width: 120, height: 70 },
    ],
    covers: [
      { x: 120, y: 400, width: 180, height: 120, kind: 'hay' },
      { x: 1000, y: 440, width: 170, height: 115, kind: 'hay' },
      { x: 620, y: 130, width: 160, height: 105, kind: 'hay' },
      { x: 380, y: 300, width: 90, height: 150, kind: 'straw' },
    ],
    cornSpots: [[300, 360], [520, 220], [760, 340], [920, 560], [1140, 420], [640, 620], [180, 250]],
    gate: { x: 1254, y: 320, width: 26, height: 90 },
    exit: { x: 1254, y: 320, width: 26, height: 90 },
    ovens: [],
    knives: [],
  },
  {
    name: 'Kitchen',
    start: { x: 120, y: 580 },
    farmerStart: { x: 900, y: 380 },
    waypoints: [{ x: 300, y: 300 }, { x: 640, y: 220 }, { x: 1000, y: 300 }, { x: 640, y: 520 }, { x: 300, y: 480 }],
    solids: [
      { x: 90, y: 60, width: 320, height: 70 },
      { x: 870, y: 60, width: 320, height: 70 },
      { x: 520, y: 300, width: 240, height: 95 },
      { x: 150, y: 470, width: 190, height: 95 },
    ],
    covers: [
      { x: 1040, y: 470, width: 160, height: 115, kind: 'sack' },
      { x: 380, y: 480, width: 130, height: 100, kind: 'sack' },
      { x: 180, y: 250, width: 120, height: 90, kind: 'bush' },
    ],
    cornSpots: [[300, 360], [640, 180], [900, 300], [1120, 400], [480, 620], [760, 560], [1060, 180]],
    gate: { x: 1150, y: 26, width: 100, height: 30 },
    exit: { x: 1150, y: 26, width: 100, height: 30 },
    ovens: [
      { x: 110, y: 60, width: 130, height: 70, fireX: 110, fireY: 135, fireW: 150, fireH: 90, offset: 0.4 },
      { x: 900, y: 60, width: 130, height: 70, fireX: 890, fireY: 135, fireW: 150, fireH: 90, offset: 2.1 },
    ],
    knives: [
      { px: 430, py: 135, len: 95, speed: 1.5, offset: 0 },
      { px: 850, py: 135, len: 95, speed: 1.9, offset: 2.0 },
    ],
  },
];

export function createWorld(random) {
  const state = {
    zone: 0,
    player: null,
    farmer: null,
    hazards: null,
    corn: [],
    cornGot: 0,
    cornTotal: 0,
    hearts: HEARTS,
    score: 0,
    elapsed: 0,
    status: 'play', // play | escaped | caught
    gateOpen: false,
    particles: [],
    rings: [],
    toast: '',
    toastTimer: 0,
    spottedFlash: 0,
    seed: 0,
  };

  function loadZone(index) {
    const z = ZONES[index];
    state.zone = index;
    state.zoneDef = z;
    state.player = createPlayer(z.start.x, z.start.y);
    state.farmer = createFarmer(z.waypoints, z.farmerStart.x, z.farmerStart.y);
    state.hazards = createHazards(z);
    state.corn = z.cornSpots.map(([x, y]) => ({ x, y, taken: false, bob: random() * 6 }));
    state.cornGot = 0;
    state.gateOpen = false;
    state.particles = [];
    state.rings = [];
    state.toast = index === 0 ? 'Sneak past Bram — 5 corn opens the gate' :
      index === 1 ? 'Through the barn — 5 more corn opens the gate' :
      'The kitchen! 5 corn opens the window — mind the ovens';
    state.toastTimer = 3.2;
  }

  function reset(seed) {
    state.score = 0;
    state.hearts = HEARTS;
    state.cornTotal = 0;
    state.elapsed = 0;
    state.status = 'play';
    state.spottedFlash = 0;
    state.seed = seed || 0;
    loadZone(0);
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const s = speed * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + random() * 0.4, maxLife: 0.9, color, size: 3 + random() * 4 });
    }
  }

  function loseHeart(fx, fy) {
  state.hearts -= 1;
  burst(state.player.x + 22, state.player.y + 22, '#e8dcc8', 14, 160);
  if (state.hearts <= 0) {
    state.status = 'caught';
    return EVENT_HIT | EVENT_OVER;
  }
  return EVENT_HIT;
}

function step(dt, vec, wantSprint, harmless) {
  let events = 0;
  if (state.status !== 'play') return 0;
  state.elapsed += dt;
  if (state.toastTimer > 0) state.toastTimer -= dt;
  if (state.spottedFlash > 0) state.spottedFlash -= dt;
  const zone = ZONES[state.zone];

  if (updatePlayer(state.player, vec, wantSprint, dt, zone.solids, zone.covers)) events |= EVENT_STEP;
  if (state.player.rustling && state.player.moving) {
    state.rustleTimer = (state.rustleTimer || 0) - dt;
    if (state.rustleTimer <= 0) {
      state.rustleTimer = 0.35;
      events |= EVENT_RUSTLE;
      state.rings.push({ x: state.player.x + 22, y: state.player.y + 22, r: 8, maxR: 90, life: 0.6 });
      burst(state.player.x + 22, state.player.y + 10, '#e8dcc8', 3, 60);
    }
  }

  if (updateFarmer(state.farmer, state.player, dt, zone.solids, zone.covers)) {
    events |= EVENT_SPOTTED;
    state.spottedFlash = 0.7;
    state.toast = 'SPOTTED! Break line of sight and hide!';
    state.toastTimer = 2.2;
  }

  // Bram catches Pip by touch.
  if (!harmless) {
    const fdx = (state.farmer.x + 23) - (state.player.x + 22);
    const fdy = (state.farmer.y + 23) - (state.player.y + 22);
    if (Math.hypot(fdx, fdy) < 36 && hurtPlayer(state.player, state.farmer.x + 23, state.farmer.y + 23)) {
      events |= loseHeart(state.farmer.x + 23, state.farmer.y + 23);
      state.toast = 'Caught! ' + state.hearts + (state.hearts === 1 ? ' heart' : ' hearts') + ' left — run!';
      state.toastTimer = 2;
      if (state.status !== 'play') return events;
    }
  }

  const hz = { oven: false };
  if (!harmless && updateHazards(state.hazards, state.player, dt, state.elapsed, hz)) {
    events |= loseHeart(state.player.x + 22, state.player.y + 22);
    if (state.status !== 'play') return events;
  }
  if (hz.oven) events |= EVENT_OVEN;

  // Corn pickup.
  if (!harmless) {
    for (const c of state.corn) {
      if (c.taken) continue;
      const dx = c.x - (state.player.x + 22);
      const dy = c.y - (state.player.y + 22);
      if (Math.hypot(dx, dy) < 32) {
        c.taken = true;
        state.cornGot += 1;
        state.cornTotal += 1;
        state.score += SCORE.corn;
        events |= EVENT_CORN;
        burst(c.x, c.y, '#f2c94c', 10, 120);
        if (state.cornGot >= CORN_PER_GATE && !state.gateOpen) {
          state.gateOpen = true;
          events |= EVENT_GATE;
          state.toast = state.zone === 2 ? 'The window is open — GO!' : 'Gate open! Run for it!';
          state.toastTimer = 2.6;
        }
      }
    }
  }

  // The exit: gate in zones 0-1, window in the kitchen.
  if (!harmless && state.gateOpen && rectsOverlap(state.player, zone.exit)) {
    if (state.zone < 2) {
      state.score += SCORE.zone;
      events |= EVENT_GATE;
      loadZone(state.zone + 1);
    } else {
      state.status = 'escaped';
      state.score += SCORE.escape + Math.max(0, Math.round(600 - state.elapsed)) * 2;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  // Particles and noise rings age out.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.rings.length - 1; i >= 0; i -= 1) {
    const r = state.rings[i];
    r.life -= dt;
    r.r += 130 * dt;
    if (r.life <= 0 || r.r > r.maxR) state.rings.splice(i, 1);
  }
  return events;
}

reset(1);
return { state, reset, step, loadZone };
}

// The world never reads the clock: elapsed time comes from the fixed
// steps the loop feeds it, so a replayed seed replays the same game.
