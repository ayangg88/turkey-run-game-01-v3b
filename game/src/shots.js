// The screenshot scenes behind ?shot=title|play-farmyard|play-kitchen|escaped.
// Each one stages the real world — real zones, real farmer, real hazards —
// then steps it forward a little, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function takeCorn(world, n) {
  let got = 0;
  for (const c of world.state.corn) {
    if (got >= n) break;
    c.taken = true;
    got += 1;
  }
  world.state.cornGot = got;
  world.state.cornTotal = got;
  world.state.score = got * 100;
  world.state.gateOpen = got >= 5;
}

export function stageShot(name, world) {
  world.reset(7);
  if (name === 'play-farmyard') {
    // Mid-sneak: Pip tucked inside the farmyard haystack, Bram suspicious
    // and closing in, three corn already pocketed, stamina half spent.
    takeCorn(world, 3);
    const p = world.state.player;
    p.x = 620; p.y = 452;
    p.stamina = 62;
    const f = world.state.farmer;
    f.x = 700; f.y = 280;
    f.facing = Math.atan2(474 - 303, 642 - 723);
    f.suspicion = 62;
    f.state = 'suspicious';
    f.lastSeenX = 642; f.lastSeenY = 474;
    world.state.elapsed = 48;
    world.state.score = 340;
    world.state.toast = 'SUSPICIOUS… stay in the hay!';
    world.state.toastTimer = 3;
    for (let i = 0; i < 12; i += 1) world.step(STEP, { x: 0, y: 0 }, false, false);
    return { screen: SCREEN_PLAY, best: 340 };
  }
  if (name === 'play-kitchen') {
    // The finale: an oven bursting, the other rattling, a knife swinging,
    // Bram searching the room, Pip one corn short of the window.
    world.loadZone(2);
    takeCorn(world, 4);
    world.state.cornTotal = 11;
    const p = world.state.player;
    p.x = 610; p.y = 430;
    p.facing = -Math.PI / 2;
    p.stamina = 45;
    const f = world.state.farmer;
    f.x = 900; f.y = 380;
    f.suspicion = 80;
    f.state = 'search';
    f.searchTimer = 1.4;
    world.state.hazards.ovens[0].phase = 'burst';
    world.state.hazards.ovens[0].timer = 1.2;
    world.state.hazards.ovens[1].phase = 'telegraph';
    world.state.hazards.ovens[1].timer = 0.9;
    world.state.elapsed = 96;
    world.state.score = 1250;
    world.state.toast = 'Oven bursting! The window needs 1 more corn';
    world.state.toastTimer = 3;
    for (let i = 0; i < 8; i += 1) world.step(STEP, { x: 0, y: 0 }, false, false);
    return { screen: SCREEN_PLAY, best: 1250 };
  }
  if (name === 'escaped') {
    world.loadZone(2);
    takeCorn(world, 5);
    world.state.cornTotal = 15;
    world.state.status = 'escaped';
    world.state.elapsed = 132;
    world.state.score = 2450;
    world.state.hearts = 2;
    return { screen: SCREEN_OVER, best: 2450 };
  }
  // Title: the farmyard idling behind the panel, Bram on patrol.
  for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false, true);
  return { screen: SCREEN_TITLE, best: 0 };
}

// Staged scenes never invent pixels: they move the real pieces, step the
// real rules, and let the renderer draw whatever results.
