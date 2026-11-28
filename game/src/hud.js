// The HUD: always visible while playing. Suspicion meter with Bram's
// face, hearts, corn count, zone name, stamina bar, score and time.
import { CORN_PER_GATE, FIELD, HEARTS, PALETTE, ZONE_NAMES, ZONE_SUBS } from './config.js';

export function drawHud(ctx, text, state) {
  const barH = 64;
  ctx.fillStyle = 'rgba(30, 20, 12, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, barH);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, barH, FIELD.width, 3);

  // Hearts, top left.
  for (let i = 0; i < HEARTS; i += 1) {
    const x = 30 + i * 40;
    const y = 34;
    ctx.fillStyle = i < state.hearts ? PALETTE.heart : PALETTE.heartEmpty;
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 14, y - 8, x - 4, y - 18, x, y - 6);
    ctx.bezierCurveTo(x + 4, y - 18, x + 14, y - 8, x, y + 8);
    ctx.fill();
  }
  text('PIP', 30, 58, 14, PALETTE.muted, 'left', true);

  // Suspicion meter, centre-left, with Bram's face at its end.
  const susX = 170;
  const susW = 300;
  text('BRAM', susX, 22, 14, PALETTE.muted, 'left', true);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(susX, 28, susW, 18);
  const susFrac = state.farmer ? state.farmer.suspicion / 100 : 0;
  ctx.fillStyle = susFrac > 0.85 ? PALETTE.danger : susFrac > 0.5 ? PALETTE.suspicion : '#7ec850';
  ctx.fillRect(susX, 28, susW * susFrac, 18);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(susX, 28, susW, 18);
  const susLabel = !state.farmer ? '' : state.farmer.state === 'chase' ? 'CHASE!' :
    state.farmer.state === 'search' ? 'SEARCHING' :
    state.farmer.state === 'suspicious' ? 'SUSPICIOUS' : 'patrolling';
  text(susLabel, susX + susW + 12, 44, 16, susFrac > 0.85 ? PALETTE.danger : PALETTE.text, 'left', true);
  // Bram's little face.
  const fx = susX + susW + 160;
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(fx, 36, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e5d33';
  ctx.fillRect(fx - 16, 20, 32, 7);
  ctx.fillRect(fx - 9, 10, 18, 12);

  // Corn count, top centre-right.
  text('🌽 ' + state.cornGot + '/' + CORN_PER_GATE + '  ·  ' + state.cornTotal + ' total', 700, 44, 22, PALETTE.corn, 'left', true);

  // Zone name, score, time, top right.
  text(ZONE_NAMES[state.zone], FIELD.width - 30, 30, 24, PALETTE.text, 'right', true);
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  text('SCORE ' + state.score + '   ' + mins + ':' + String(secs).padStart(2, '0'), FIELD.width - 30, 54, 16, PALETTE.muted, 'right');

  // Stamina bar, bottom left.
  const stW = 180;
  ctx.fillStyle = 'rgba(30, 20, 12, 0.82)';
  ctx.fillRect(24, FIELD.height - 44, stW + 16, 30);
  text('SPRINT', 32, FIELD.height - 24, 13, PALETTE.muted, 'left', true);
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(96, FIELD.height - 36, stW - 80, 12);
  ctx.fillStyle = PALETTE.stamina;
  ctx.fillRect(96, FIELD.height - 36, (stW - 80) * (state.player ? state.player.stamina / 100 : 1), 12);

  // Hidden / rustle indicator, bottom centre.
  if (state.player && state.player.hidden) {
    text('HIDDEN in the hay — Bram cannot see you', FIELD.width / 2, FIELD.height - 22, 18, '#a8e07a', 'center', true);
  } else if (state.player && state.player.rustling) {
    text('RUSTLING! Slow down or Bram will hear you', FIELD.width / 2, FIELD.height - 22, 18, PALETTE.danger, 'center', true);
  }

  // Toast message under the HUD, clear of the gate's lock label.
  if (state.toastTimer > 0 && state.toast) {
    text(state.toast, FIELD.width / 2, 118, 20, PALETTE.text, 'center', true);
  }
}

// The HUD never hides: suspicion, hearts, corn, zone, stamina and score
// are all on screen at once, so a shrunk screenshot still reads.
