// Haystack Hideout — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, wall: 26 };

export const STEP = 1 / 60;

export const PLAYER = {
  width: 44,
  height: 44,
  walk: 175,
  sprint: 285,
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 22,
  invulnerable: 1.6,
  knockback: 320,
};

export const FARMER = {
  width: 46,
  height: 46,
  patrol: 96,
  suspicious: 150,
  chase: 215,
  search: 120,
  visionRange: 275,
  visionHalfAngle: 0.66,
  suspicionGainClose: 78,
  suspicionGainFar: 38,
  suspicionDecay: 20,
  chaseMemory: 2.6,
  touchRadius: 36,
};

export const CORN_PER_GATE = 5;
export const CORN_PER_ZONE = 7;
export const HEARTS = 3;
export const ZONE_NAMES = ['Farmyard', 'Barn', 'Kitchen'];
export const ZONE_SUBS = ['day — sneak past Bram', 'dusk — mind the hay', 'night — dinner is nearly served'];

export const SCORE = { corn: 100, zone: 500, escape: 1000 };

export const PALETTE = {
  backdrop: '#241a12',
  grass: '#7da24a',
  grassDark: '#6b8f3e',
  dirt: '#b98d54',
  barnFloor: '#a9804e',
  barnDark: '#966f3f',
  tile: '#d8cfc0',
  tileDark: '#c4b8a4',
  wall: '#5d4126',
  wallTop: '#7a5a34',
  fence: '#8a6a42',
  hay: '#e3b93e',
  hayDark: '#c99a26',
  straw: '#f0cd62',
  cornRow: '#4e7d2e',
  bush: '#3f7031',
  counter: '#8f8578',
  counterTop: '#b3a893',
  oven: '#3a3a40',
  ovenGlow: '#ff7a1a',
  fire: '#ff9d2e',
  fireCore: '#ffe066',
  turkeyBody: '#8a5a30',
  turkeyDark: '#6e4522',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3f1d'],
  turkeyHead: '#e8dcc8',
  wattle: '#e5534b',
  beak: '#f2a93b',
  farmerShirt: '#4a6fa5',
  farmerPants: '#3a2f28',
  farmerHat: '#2e5d33',
  farmerSkin: '#e8b98a',
  coneCalm: 'rgba(255, 214, 90, 0.20)',
  coneHot: 'rgba(255, 80, 40, 0.34)',
  coneEdge: 'rgba(255, 214, 90, 0.55)',
  corn: '#f2c94c',
  cornHusk: '#5da244',
  panel: '#2b1d12',
  panelEdge: '#e8a33c',
  text: '#fdf6e3',
  muted: '#d8c9a8',
  heart: '#e5534b',
  heartEmpty: '#5a4632',
  stamina: '#7ec8f2',
  suspicion: '#ffb02e',
  danger: '#ff5030',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'haystack-hideout.best';

// Note: no Date.now() anywhere in gameplay — the seed alone decides the
// layout, and the fixed 1/60 s step decides everything that moves.
