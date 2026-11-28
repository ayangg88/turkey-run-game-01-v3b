// Title, pause and end screens. Each panel returns its button rectangles
// so the main loop can answer mouse clicks; keyboard (Space / R) works too.
import { FIELD, PALETTE } from './config.js';

export const TITLE_BUTTON = { x: 490, y: 520, width: 300, height: 64 };
export const END_BUTTON = { x: 490, y: 540, width: 300, height: 64 };

function panel(ctx, text, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
}

function button(ctx, text, b, label) {
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.width, b.height, 12);
  ctx.fill();
  ctx.fillStyle = '#2b1d12';
  ctx.textAlign = 'center';
  text(label, b.x + b.width / 2, b.y + b.height / 2 + 9, 26, '#2b1d12', 'center', true);
}

// A big Pip for the title panel: tail fan, body, head, beak and wattle,
// drawn large so the hero reads even in a thumbnail.
function drawBigTurkey(ctx, cx, cy, s) {
  const tails = ['#a0522d', '#d2691e', '#e8a33c', '#7a3f1d', '#a0522d'];
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i - 2) * 0.5;
    const tx = cx + Math.cos(a) * 52 * s;
    const ty = cy + Math.sin(a) * 52 * s;
    ctx.fillStyle = tails[i];
    ctx.beginPath();
    ctx.ellipse(tx, ty, 26 * s, 15 * s, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath(); ctx.ellipse(cx, cy + 8 * s, 46 * s, 40 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e4522';
  ctx.beginPath(); ctx.ellipse(cx, cy + 18 * s, 32 * s, 26 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath(); ctx.arc(cx + 34 * s, cy - 26 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a93b';
  ctx.beginPath();
  ctx.moveTo(cx + 50 * s, cy - 30 * s);
  ctx.lineTo(cx + 68 * s, cy - 22 * s);
  ctx.lineTo(cx + 50 * s, cy - 16 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(cx + 38 * s, cy - 32 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5534b';
  ctx.beginPath(); ctx.arc(cx + 40 * s, cy - 8 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2a93b';
  ctx.fillRect(cx - 20 * s, cy + 46 * s, 12 * s, 8 * s);
  ctx.fillRect(cx + 8 * s, cy + 46 * s, 12 * s, 8 * s);
}

export function drawTitleScreen(ctx, text, best) {
  panel(ctx, text, 240, 70, 800, 580);
  drawBigTurkey(ctx, FIELD.width / 2, 150, 1.05);
  text('HAYSTACK HIDEOUT', FIELD.width / 2, 268, 56, PALETTE.text, 'center', true);
  text("A Turkey's Great Escape", FIELD.width / 2, 308, 29, '#e8a33c', 'center', true);
  text('Pip the turkey is on the menu tonight. Sneak through the', FIELD.width / 2, 358, 21, PALETTE.muted, 'center');
  text('farmyard, the barn and the kitchen — past Farmer Bram —', FIELD.width / 2, 388, 21, PALETTE.muted, 'center');
  text('and out of the kitchen window — 5 corn opens each gate.', FIELD.width / 2, 418, 21, PALETTE.muted, 'center');
  text('WASD / arrows — sneak · SHIFT — sprint · P pause · M mute', FIELD.width / 2, 462, 19, PALETTE.text, 'center');
  text('Hide in haystacks, corn rows and bushes. Stay still to vanish.', FIELD.width / 2, 490, 20, PALETTE.text, 'center');
  button(ctx, text, TITLE_BUTTON, '▶  START SNEAKING');
  text('Farmer Bram is already reaching for his net…', FIELD.width / 2, 625, 17, '#e8a33c', 'center');
  if (best > 0) text('Best score: ' + best, FIELD.width / 2, 645, 16, PALETTE.muted, 'center');
}

export function drawPausedScreen(ctx, text) {
  panel(ctx, text, 340, 230, 600, 260);
  text('PAUSED', FIELD.width / 2, 330, 52, PALETTE.text, 'center', true);
  text('The farmer waits. Pip waits. The oven does not.', FIELD.width / 2, 385, 20, PALETTE.muted, 'center');
  text('Press P to keep sneaking', FIELD.width / 2, 440, 22, '#e8a33c', 'center', true);
}

export function drawEndScreen(ctx, text, state, best) {
  const escaped = state.status === 'escaped';
  panel(ctx, text, 240, 110, 800, 500);
  text(escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 210, 64, escaped ? '#a8e07a' : PALETTE.danger, 'center', true);
  if (escaped) {
    text('Pip slips out of the window into the dawn woods,', FIELD.width / 2, 275, 22, PALETTE.text, 'center');
    text('free, fat and very much not dinner.', FIELD.width / 2, 305, 22, PALETTE.text, 'center');
  } else {
    text('Bram holds the platter. Pip was THIS close.', FIELD.width / 2, 275, 22, PALETTE.text, 'center');
    text('The haystacks will hide you better next time.', FIELD.width / 2, 305, 22, PALETTE.text, 'center');
  }
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  text('Corn ' + state.cornTotal + '   ·   Time ' + mins + ':' + String(secs).padStart(2, '0') + '   ·   Score ' + state.score, FIELD.width / 2, 370, 22, PALETTE.corn, 'center', true);
  text('Best score: ' + Math.max(best, state.score), FIELD.width / 2, 405, 18, PALETTE.muted, 'center');
  text(escaped ? 'Thanksgiving is cancelled.' : 'Thanksgiving is back on. Try again?', FIELD.width / 2, 450, 19, PALETTE.muted, 'center');
  button(ctx, text, END_BUTTON, escaped ? '↻  RUN AGAIN' : '↻  TRY AGAIN');
  text('or press R', FIELD.width / 2, 640, 16, PALETTE.muted, 'center');
}

// Which button (if any) a logical point lands on for a screen.
export function hitButton(screen, x, y) {
  const b = screen === 'title' ? TITLE_BUTTON : screen === 'over' ? END_BUTTON : null;
  if (!b) return null;
  if (x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height) return 'confirm';
  return null;
}

// Every screen is a canvas panel with a real button rectangle, so mouse
// and keyboard always agree about what "confirm" means.
