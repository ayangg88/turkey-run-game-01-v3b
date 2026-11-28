// Drawing only: the world's state and the current screen in, pixels
// out. The 1280x720 playfield is scaled to fit the window and centred.
// Top-down autumn art: grass, barn boards, kitchen tiles, haystacks the
// turkey can vanish into, and Bram's vision cone, unmistakable at any size.
import { FIELD, FONT, PALETTE } from './config.js';
import { FARMER } from './config.js';
import { drawHud } from './hud.js';
import { drawEndScreen, drawPausedScreen, drawTitleScreen } from './screens.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function drawFloor(zone) {
    if (zone === 0) {
      context.fillStyle = PALETTE.grass;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      // Mown stripes.
      context.fillStyle = PALETTE.grassDark;
      for (let i = 0; i < 8; i += 2) context.fillRect(0, i * 90, FIELD.width, 90);
      // A winding dirt path from the start up to the gate.
      context.fillStyle = PALETTE.dirt;
      context.beginPath();
      context.moveTo(596, FIELD.height);
      context.quadraticCurveTo(560, 420, 600, FIELD.wall);
      context.lineTo(680, FIELD.wall);
      context.quadraticCurveTo(648, 420, 684, FIELD.height);
      context.closePath();
      context.fill();
    } else if (zone === 1) {
      context.fillStyle = PALETTE.barnFloor;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.fillStyle = PALETTE.barnDark;
      for (let y = 26; y < FIELD.height; y += 56) context.fillRect(0, y, FIELD.width, 4);
      for (let x = 0; x < FIELD.width; x += 140) context.fillRect(x, 0, 3, FIELD.height);
    } else {
      context.fillStyle = PALETTE.tile;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.fillStyle = PALETTE.tileDark;
      for (let y = 26; y < FIELD.height; y += 64) context.fillRect(0, y, FIELD.width, 3);
      for (let x = 0; x < FIELD.width; x += 64) context.fillRect(x, 0, 3, FIELD.height);
      // Rug in the middle of the room.
      context.fillStyle = '#a34d3a';
      context.fillRect(480, 430, 320, 130);
      context.fillStyle = '#c96a4e';
      context.fillRect(496, 446, 288, 98);
    }
  }

  function drawWalls(zone) {
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, FIELD.wall);
    context.fillRect(0, FIELD.height - FIELD.wall, FIELD.width, FIELD.wall);
    context.fillRect(0, 0, FIELD.wall, FIELD.height);
    context.fillRect(FIELD.width - FIELD.wall, 0, FIELD.wall, FIELD.height);
    context.fillStyle = PALETTE.wallTop;
    context.fillRect(0, 0, FIELD.width, 6);
    if (zone === 0) {
      // Fence rails along the walls.
      context.fillStyle = PALETTE.fence;
      context.fillRect(FIELD.wall, 34, FIELD.width - 52, 8);
      context.fillRect(FIELD.wall, FIELD.height - 42, FIELD.width - 52, 8);
    }
  }

  function drawCover(c) {
    const cx = c.x + c.width / 2;
    const cy = c.y + c.height / 2;
    if (c.kind === 'hay' || c.kind === 'straw') {
      context.fillStyle = PALETTE.hayDark;
      context.beginPath(); context.ellipse(cx, cy + 8, c.width / 2 + 6, c.height / 2 + 4, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.hay;
      context.beginPath(); context.ellipse(cx, cy, c.width / 2, c.height / 2, 0, 0, Math.PI * 2); context.fill();
      context.strokeStyle = PALETTE.hayDark;
      context.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        context.beginPath();
        context.moveTo(cx + i * 16, cy - c.height / 2 + 8);
        context.quadraticCurveTo(cx + i * 16 + 8, cy, cx + i * 16, cy + c.height / 2 - 8);
        context.stroke();
      }
    } else if (c.kind === 'cornrow') {
      context.fillStyle = PALETTE.cornRow;
      context.fillRect(c.x, c.y, c.width, c.height);
      context.fillStyle = '#6aa844';
      for (let y = c.y + 8; y < c.y + c.height; y += 26) {
        for (let x = c.x + 10; x < c.x + c.width; x += 24) {
          context.beginPath(); context.ellipse(x, y, 5, 11, 0.4, 0, Math.PI * 2); context.fill();
        }
      }
    } else if (c.kind === 'bush') {
      context.fillStyle = PALETTE.bush;
      context.beginPath(); context.arc(cx - 22, cy, 34, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(cx + 22, cy, 34, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(cx, cy - 14, 38, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#5da244';
      context.beginPath(); context.arc(cx - 8, cy - 8, 20, 0, Math.PI * 2); context.fill();
    } else {
      // Sacks.
      context.fillStyle = '#c9a86a';
      context.beginPath(); context.ellipse(cx - 26, cy + 6, 40, 30, 0, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.ellipse(cx + 26, cy + 6, 40, 30, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#a9884e';
      context.beginPath(); context.ellipse(cx, cy - 14, 42, 28, 0, 0, Math.PI * 2); context.fill();
    }
  }

  function drawCorn(c, time) {
    const bob = Math.sin(time * 3 + c.bob) * 3;
    const cx = c.x;
    const cy = c.y + bob;
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath(); context.ellipse(cx - 8, cy, 7, 16, -0.5, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.ellipse(cx + 8, cy, 7, 16, 0.5, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath(); context.ellipse(cx, cy, 10, 18, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#d9a91e';
    context.fillRect(cx - 6, cy - 10, 12, 3);
    context.fillRect(cx - 6, cy, 12, 3);
  }

  function drawGate(zone, state) {
    const g = zone.gate;
    const open = state.gateOpen;
    if (zone.name === 'Kitchen') {
      // The window: a glowing dawn opening once the corn is in.
      context.fillStyle = open ? '#ffd98a' : '#4a3a28';
      context.fillRect(g.x - 6, g.y - 6, g.width + 12, g.height + 12);
      context.fillStyle = open ? '#fff3c4' : '#2c2115';
      context.fillRect(g.x, g.y, g.width, g.height);
      if (open) {
        context.strokeStyle = '#fff3c4';
        context.lineWidth = 2;
        context.beginPath(); context.moveTo(g.x + g.width / 2, g.y); context.lineTo(g.x + g.width / 2, g.y + g.height); context.stroke();
        text('ESCAPE', g.x + g.width / 2, g.y + g.height + 26, 18, '#ffe9a8', 'center', true);
      } else {
        text('🔒 ' + state.cornGot + '/5 corn', g.x + g.width / 2, g.y + g.height + 26, 16, PALETTE.text, 'center', true);
      }
      return;
    }
    // A wooden gate in the wall.
    context.fillStyle = open ? '#3a2a18' : PALETTE.fence;
    context.fillRect(g.x, g.y, g.width, g.height);
    if (!open) {
      context.fillStyle = '#6b4a26';
      context.fillRect(g.x + 6, g.y + 4, 8, g.height - 8);
      context.fillRect(g.x + g.width - 14, g.y + 4, 8, g.height - 8);
      text('🔒 ' + state.cornGot + '/5', g.x + g.width / 2, g.y + g.height + 24, 16, PALETTE.text, 'center', true);
    } else {
      text('OPEN — GO!', g.x + g.width / 2, g.y + g.height + 24, 18, '#ffe9a8', 'center', true);
    }
  }

  function drawOvens(state) {
    const zone = state.hazards;
    if (!zone) return;
    for (const o of zone.ovens) {
      // Oven body.
      context.fillStyle = PALETTE.oven;
      context.fillRect(o.x, o.y, o.width, o.height);
      context.fillStyle = '#55555e';
      context.fillRect(o.x + 8, o.y + 10, o.width - 16, o.height - 20);
      context.fillStyle = '#222228';
      context.fillRect(o.x + 16, o.y + 18, o.width - 32, o.height - 36);
      // Telegraph: the door rattles and glows before the burst.
      if (o.phase === 'telegraph') {
        const shake = Math.sin(state.elapsed * 40) * 2;
        context.fillStyle = 'rgba(255, 122, 26, 0.55)';
        context.fillRect(o.x + 16 + shake, o.y + 18, o.width - 32, o.height - 36);
        text('!', o.x + o.width / 2, o.y + o.height + 24, 26, PALETTE.ovenGlow, 'center', true);
      }
      if (o.phase === 'burst') {
        const f = o;
        context.fillStyle = PALETTE.fire;
        context.beginPath();
        context.ellipse(f.fireX + f.fireW / 2, f.fireY + f.fireH / 2, f.fireW / 2, f.fireH / 2, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.fireCore;
        context.beginPath();
        context.ellipse(f.fireX + f.fireW / 2, f.fireY + f.fireH / 2, f.fireW / 3, f.fireH / 3, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#ff5030';
        for (let i = 0; i < 5; i += 1) {
          const fx = f.fireX + 20 + i * 26 + Math.sin(state.elapsed * 9 + i * 2) * 6;
          context.beginPath();
          context.moveTo(fx, f.fireY + f.fireH - 6);
          context.lineTo(fx + 8, f.fireY + 12);
          context.lineTo(fx + 16, f.fireY + f.fireH - 6);
          context.closePath();
          context.fill();
        }
      }
    }
    // Swinging knives: a pivot, a cord, and a long blade.
    for (const k of zone.knives) {
      // A long blade on a cord, swinging like a pendulum.
      context.strokeStyle = '#8a6a42';
      context.lineWidth = 4;
      context.beginPath(); context.moveTo(k.px, k.py - 16); context.lineTo(k.px, k.py); context.stroke();
      context.fillStyle = '#7a4a26';
      context.beginPath(); context.arc(k.px, k.py - 16, 5, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#e8ecf2';
      context.lineWidth = 13;
      context.lineCap = 'round';
      context.beginPath(); context.moveTo(k.px, k.py); context.lineTo(k.tipX, k.tipY); context.stroke();
      context.strokeStyle = '#9aa2ae';
      context.lineWidth = 13;
      context.beginPath(); context.moveTo(k.px, k.py); context.lineTo(k.px + (k.tipX - k.px) * 0.45, k.py + (k.tipY - k.py) * 0.45); context.stroke();
      context.lineCap = 'butt';
      // Danger arc hint.
      context.strokeStyle = 'rgba(255, 80, 48, 0.35)';
      context.lineWidth = 3;
      context.beginPath(); context.arc(k.px, k.py, k.len, 0, Math.PI); context.stroke();
    }
  }

  function drawTurkey(p, time) {
    if (p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0) return;
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2;
    const bob = p.moving ? Math.sin(time * 14) * 2 : 0;
    // Tail fan, opposite the facing direction.
    const back = p.facing + Math.PI;
    for (let i = 0; i < 4; i += 1) {
      const a = back + (i - 1.5) * 0.42;
      const tx = cx + Math.cos(a) * 20;
      const ty = cy + Math.sin(a) * 20;
      context.fillStyle = PALETTE.turkeyTail[i];
      context.beginPath(); context.ellipse(tx, ty, 12, 7, a, 0, Math.PI * 2); context.fill();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath(); context.ellipse(cx, cy + bob, 20, 17, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath(); context.ellipse(cx, cy + 4 + bob, 14, 11, 0, 0, Math.PI * 2); context.fill();
    // Head, beak, wattle in the facing direction.
    const hx = cx + Math.cos(p.facing) * 18;
    const hy = cy + Math.sin(p.facing) * 18 + bob;
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath(); context.arc(hx, hy, 9, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(hx + Math.cos(p.facing) * 8, hy + Math.sin(p.facing) * 8);
    context.lineTo(hx + Math.cos(p.facing + 2.6) * 12, hy + Math.sin(p.facing + 2.6) * 12);
    context.lineTo(hx + Math.cos(p.facing - 2.6) * 12, hy + Math.sin(p.facing - 2.6) * 12);
    context.closePath();
    context.fill();
    context.fillStyle = '#222';
    context.beginPath(); context.arc(hx + Math.cos(p.facing + 0.5) * 4, hy + Math.sin(p.facing + 0.5) * 4, 1.8, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath(); context.arc(hx + Math.cos(p.facing + Math.PI / 2) * 7, hy + Math.sin(p.facing + Math.PI / 2) * 7, 3.4, 0, Math.PI * 2); context.fill();
    // Feet.
    context.fillStyle = PALETTE.beak;
    context.fillRect(cx - 10, cy + 16 + bob, 6, 4);
    context.fillRect(cx + 4, cy + 16 + bob, 6, 4);
  }

  function drawFarmer(f) {
    const cx = f.x + f.width / 2;
    const cy = f.y + f.height / 2;
    // Vision cone.
    const range = FARMER.visionRange;
    const hot = f.state === 'chase' || f.state === 'suspicious';
    context.fillStyle = f.state === 'chase' ? PALETTE.coneHot : PALETTE.coneCalm;
    context.beginPath();
    context.moveTo(cx, cy);
    context.arc(cx, cy, range, f.facing - FARMER.visionHalfAngle, f.facing + FARMER.visionHalfAngle);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.coneEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx, cy);
    context.lineTo(cx + Math.cos(f.facing - FARMER.visionHalfAngle) * range, cy + Math.sin(f.facing - FARMER.visionHalfAngle) * range);
    context.moveTo(cx, cy);
    context.lineTo(cx + Math.cos(f.facing + FARMER.visionHalfAngle) * range, cy + Math.sin(f.facing + FARMER.visionHalfAngle) * range);
    context.stroke();
    // "?" / "!" above his head.
    if (f.state === 'chase') text('!', cx, cy - 42, 34, PALETTE.danger, 'center', true);
    else if (f.state === 'suspicious' || f.state === 'search') text('?', cx, cy - 42, 30, PALETTE.suspicion, 'center', true);
    // Body: overalls, shirt, head, hat, net in hand.
    context.fillStyle = PALETTE.farmerShirt;
    context.beginPath(); context.ellipse(cx, cy, 21, 18, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerPants;
    context.fillRect(cx - 14, cy + 8, 28, 14);
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath(); context.arc(cx + Math.cos(f.facing) * 8, cy + Math.sin(f.facing) * 8, 12, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath(); context.arc(cx + Math.cos(f.facing) * 8, cy + Math.sin(f.facing) * 8 - 4, 12, Math.PI, 0); context.fill();
    context.fillRect(cx + Math.cos(f.facing) * 8 - 14, cy + Math.sin(f.facing) * 8 - 6, 28, 5);
    // Net.
    const nx = cx + Math.cos(f.facing + 0.8) * 26;
    const ny = cy + Math.sin(f.facing + 0.8) * 26;
    context.strokeStyle = '#8a6a42';
    context.lineWidth = 3;
    context.beginPath(); context.moveTo(cx, cy); context.lineTo(nx, ny); context.stroke();
    context.strokeStyle = '#d8c9a8';
    context.beginPath(); context.arc(nx, ny, 11, 0, Math.PI * 2); context.stroke();
  }

  function drawField(state) {
    const zone = state.zone;
    drawFloor(zone);
    const z = state.zoneDef;
    for (const s of z.solids) {
      if (state.zone === 2 && (s.y < 140)) {
        // Kitchen counters.
        context.fillStyle = PALETTE.counterTop;
        context.fillRect(s.x, s.y, s.width, s.height);
        context.fillStyle = PALETTE.counter;
        context.fillRect(s.x, s.y + s.height - 14, s.width, 14);
      } else {
        context.fillStyle = state.zone === 1 ? '#7a5a34' : '#8a6a42';
        context.fillRect(s.x, s.y, s.width, s.height);
        context.fillStyle = 'rgba(0,0,0,0.18)';
        context.fillRect(s.x, s.y + s.height - 8, s.width, 8);
      }
    }
    for (const c of z.covers) drawCover(c);
    for (const c of state.corn) if (!c.taken) drawCorn(c, state.elapsed);
    drawGate(z, state);
    drawOvens(state);
    // Noise rings from rustling.
    for (const r of state.rings) {
      context.strokeStyle = `rgba(232, 220, 200, ${Math.max(0, r.life)})`;
      context.lineWidth = 2;
      context.beginPath(); context.arc(r.x, r.y, r.r, 0, Math.PI * 2); context.stroke();
    }
    drawFarmer(state.farmer);
    drawTurkey(state.player, state.elapsed);
    // Particles.
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
    drawWalls(zone);
    // Spotted flash.
    if (state.spottedFlash > 0) {
      context.fillStyle = `rgba(255, 60, 30, ${state.spottedFlash * 0.16})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'alphabetic';
    drawField(state);
    if (screen === SCREEN_TITLE) {
      drawTitleScreen(context, text, best);
      return;
    }
    if (screen !== SCREEN_OVER) drawHud(context, text, state);
    if (screen === SCREEN_PAUSED) drawPausedScreen(context, text);
    else if (screen === SCREEN_OVER) drawEndScreen(context, text, state, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view: () => view };
}

// The cone is drawn before the farmer, so Bram always reads as standing
// at the point of his own gaze — the single most important read in the game.
