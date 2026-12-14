// STILLWATER LEDGER entry point: input, the frame loop, title/lake flow,
// and staged ?shot= scenes so screenshots are real renders of this code.
import { SPECIES, WEATHERS } from './config.js';
import { createGame, startDay, beginCharge, releaseCast, pressAction, buyGear, update, banner } from './world.js';
import { draw } from './render.js';
import { ensureAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 900000) + 1000;
const shot = params.get('shot');

const ui = { paused: false, muted: false };
let g = createGame(seed, 0);
const held = { up: false, down: false, left: false, right: false };
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

function startFishing() { ensureAudio(); startDay(g); }
function restart() {
  const lake = g.lakeIndex;
  g = createGame(seed, lake); ui.paused = false; startDay(g);
}

addEventListener('keydown', (e) => {
  ensureAudio();
  if (KEYMAP[e.code]) { held[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (g.state === 'title') {
    if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) g = createGame(seed, Number(e.code.slice(-1)) - 1);
    if (e.code === 'Enter' || e.code === 'Space') startFishing();
    return;
  }
  if (e.code === 'KeyM') ui.muted = toggleMute();
  if (e.code === 'KeyP' || e.code === 'Escape') ui.paused = !ui.paused;
  if (e.code === 'KeyR') { restart(); return; }
  if (e.code === 'KeyL' && g.state !== 'ledger') g.showLog = !g.showLog;
  if (ui.paused || g.showLog) return;
  if (g.state === 'ledger' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
    buyGear(g, Number(e.code.slice(-1)) - 1); return;
  }
  if (e.code === 'Space') {
    if (g.state === 'aim') beginCharge(g);
    else if (g.state === 'reel') g.reelHeld = true;
    else pressAction(g);
  }
  if (e.code === 'Enter' && (g.state === 'catch' || g.state === 'ledger')) pressAction(g);
});
addEventListener('keyup', (e) => {
  if (KEYMAP[e.code]) held[KEYMAP[e.code]] = false;
  if (e.code === 'Space') {
    if (g.state === 'aim') releaseCast(g);
    if (g.state === 'reel') g.reelHeld = false;
  }
});
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height };
}
canvas.addEventListener('pointermove', (e) => { g.aimY = canvasPos(e).y; });
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = canvasPos(e); g.aimY = p.y;
  if (g.state === 'title') { startFishing(); return; }
  if (ui.paused || g.showLog) return;
  if (g.state === 'ledger') {
    // Click a shop row to buy; anywhere else does nothing (Enter = next day).
    for (let i = 0; i < 3; i++) {
      const y = 196 + i * 92;
      if (p.x >= 680 && p.x <= 1196 && p.y >= y - 38 && p.y <= y + 42) buyGear(g, i);
    }
    return;
  }
  if (g.state === 'aim') beginCharge(g);
  else if (g.state === 'reel') g.reelHeld = true;
  else pressAction(g);
});
addEventListener('pointerup', () => {
  if (g.state === 'aim') releaseCast(g);
  if (g.state === 'reel') g.reelHeld = false;
});

// --- staged screenshot scenes (real simulation + renderer, pinned poses) ---
function rec(id, weight, value, hour) {
  const species = SPECIES.find(s => s.id === id);
  return { species, weight, value, length: Math.round(14 + Math.cbrt(weight) * 26), hour };
}
function stageShot(name) {
  if (name === 'cover') {
    g.hour = 7.4; g.state = 'title';
    g.today = [rec('perch', 0.8, 15, 6.2)];
    g.bobber = { x: 838, y: 528, visible: true, dip: 0.4 };
    g.shadows[0].x = 780; g.shadows[0].y = 566; g.shadows[0].dir = 1; g.shadows[0].len = 76;
    g.shadows[1].x = 1010; g.shadows[1].y = 468; g.shadows[1].len = 58;
    return;
  }
  startDay(g);
  if (name === 'reel') {
    g.hour = 16.9; g.coins = 132; g.weather = WEATHERS[0]; g.casts = 6; g.totalCatches = 9;
    g.today = [rec('perch', 0.9, 17, 7.1), rec('trout', 1.8, 63, 9.4), rec('carp', 2.4, 39, 13.2), rec('pike', 2.1, 48, 15.6)];
    g.gear = { bait: 1, rod: 0, line: 0 };
    const sp = SPECIES.find(s => s.id === 'salmon');
    g.state = 'reel';
    g.hooked = { species: sp, weight: 3.42, value: 176, stamina: 34, maxStamina: 74, dist: 40,
      tension: 78, danger: 0, surgeT: 9, surging: 1, leapT: 9, leap: 0.42,
      x: 726, y: 428, laneY: 520, dir: 1 };
    banner(g, 'An Ember Salmon — and it is NOT done yet!', 60);
    return;
  }
  if (name === 'ledger') {
    g.hour = 19.4; g.state = 'ledger'; g.coins = 448; g.weather = WEATHERS[0]; g.casts = 11; g.totalCatches = 14;
    g.gear = { bait: 1, rod: 0, line: 1 };
    g.today = [rec('perch', 0.86, 16, 6.8), rec('minnow', 0.24, 4, 7.6), rec('trout', 1.74, 62, 9.3),
      rec('carp', 2.62, 43, 11.2), rec('pike', 2.18, 49, 13.7), rec('koi', 2.35, 196, 16.4),
      rec('catfish', 4.61, 183, 18.6)];
    for (const r of g.today) g.logbook[r.species.id] = { count: 2, best: r.weight };
    g.logbook.salmon = { count: 1, best: 3.42 };
    return;
  }
  if (name === 'dusk') {
    g.hour = 18.65; g.coins = 302; g.weather = WEATHERS[2]; g.casts = 9; g.totalCatches = 11;
    g.today = [rec('perch', 0.9, 17, 7.1), rec('trout', 1.8, 63, 9.4), rec('carp', 2.4, 39, 13.2), rec('koi', 1.9, 158, 16.8)];
    g.state = 'wait'; g.biteAt = 999; g.waitT = 0; g.nibbles = [];
    g.bobber = { x: 884, y: 512, visible: true, dip: 1 };
    g.shadows[0].x = 806; g.shadows[0].y = 548; g.shadows[0].dir = 1; g.shadows[0].len = 94; g.shadows[0].curious = true;
    g.shadows[1].x = 1030; g.shadows[1].y = 592; g.shadows[1].dir = -1; g.shadows[1].len = 70;
    g.shadows[2].x = 668; g.shadows[2].y = 452; g.shadows[2].len = 52;
    banner(g, 'Last light — something big is rising to the bobber…', 60);
  }
}
if (shot) stageShot(shot);

let last = performance.now(), frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!ui.paused) {
    if (held.up) g.aimY -= 260 * dt;
    if (held.down) g.aimY += 260 * dt;
    g.steer = (held.right ? 1 : 0) - (held.left ? 1 : 0);
    update(g, dt);
    // Pin the staged poses so renders are reproducible.
    if (shot === 'reel' && g.hooked) {
      Object.assign(g.hooked, { leap: 0.42, tension: 78, dist: 40, x: 726, laneY: 520, surging: 1 });
      g.hooked.y = 520 - Math.sin((0.85 - 0.42) / 0.85 * Math.PI) * 92;
    }
    if (shot === 'dusk') { g.bobber.dip = 1; g.shadows[0].x = 806; g.shadows[0].y = 548; }
    if (shot === 'cover') { g.bobber.x = 838; g.bobber.y = 528; }
  }
  draw(ctx, g, ui);
  if (++frames === 24) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for headless playtests (state inspection only).
window.__stillwater = { get game() { return g; }, get muted() { return isMuted(); } };
