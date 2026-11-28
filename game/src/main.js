// Boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. Screens:
// title, play, paused and over (escaped or caught).
//
// ?seed=N fixes the layout. ?shot=title|play-farmyard|play-kitchen|escaped
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CORN, EVENT_ESCAPED, EVENT_GATE, EVENT_HIT, EVENT_OVER, EVENT_OVEN, EVENT_RUSTLE, EVENT_SPOTTED, EVENT_STEP } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { hitButton } from './screens.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset(seed);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Sneak past Farmer Bram. 3 hearts.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(world.state.status === 'escaped'
      ? `Escaped! Score ${world.state.score}. Best ${best}.`
      : `Caught. Score ${world.state.score}. Best ${best}.`);
  }

  // A pointer click in CSS pixels -> logical playfield coordinates.
  function toLogical(click) {
    const view = renderer.view();
    const ratio = canvas.width / window.innerWidth;
    return {
      x: (click.x * ratio - view.x) / view.scale,
      y: (click.y * ratio - view.y) / view.scale,
    };
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    const p = toLogical(click);
    if (screen === SCREEN_TITLE && hitButton('title', p.x, p.y)) startGame();
    else if (screen === SCREEN_OVER && hitButton('over', p.x, p.y)) startGame();
    else if (screen === SCREEN_TITLE) startGame();
    else if (screen === SCREEN_OVER) startGame();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) startGame();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0, y: 0 }, false, true);
      return;
    }
    const events = world.step(STEP, input.vector(), input.sprinting(), false);
    if (events & EVENT_STEP) audio.step();
    if (events & EVENT_RUSTLE) audio.rustle();
    if (events & EVENT_CORN) audio.gobble();
    if (events & EVENT_GATE) audio.gate();
    if (events & EVENT_OVEN) audio.oven();
    if (events & EVENT_SPOTTED) audio.chase();
    if (events & EVENT_HIT) audio.hurt();
    if (events & EVENT_ESCAPED) { audio.win(); endGame(); }
    else if (events & EVENT_OVER) { audio.lose(); endGame(); }
    else if (events & EVENT_HIT) announce(world.state.hearts === 1 ? 'Caught! 1 heart left.' : `Caught! ${world.state.hearts} hearts left.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClick();
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // Test and debug handle: the play-test drives the real game through this.
  window.__haystack = {
    state: world.state,
    screen: () => screen,
    start: startGame,
    step: (vec, sprint) => world.step(STEP, vec, sprint, false),
    world,
  };

  announce('Haystack Hideout. Press Space or click to sneak.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// The loop drops stalls instead of replaying them: a hidden tab pauses
// the game rather than fast-forwarding the farmer.
