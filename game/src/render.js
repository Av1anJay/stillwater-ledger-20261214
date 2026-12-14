// Stillwater Ledger renderer: painterly canvas scene (layered ridges, mist,
// sun glitter, reeds, dock, angler) plus HUD, title, catch card and the
// end-of-day ledger/shop/logbook. All vector, no image assets.
import { SPECIES, LAKES, GEAR, GEAR_EFFECT, PALETTES, W, H, HORIZON } from './config.js';
import { clamp, lerp, mixHex } from './random.js';
import { predictedLanding, dayWorth, dayWeight } from './world.js';

const INK = '#f7ecd2', DIM = 'rgba(247,236,210,0.72)';
function paletteAt(hour) {
  const P = PALETTES;
  if (hour <= P[0].h) return P[0];
  for (let i = 1; i < P.length; i++) {
    if (hour <= P[i].h) {
      const t = (hour - P[i - 1].h) / (P[i].h - P[i - 1].h), out = { h: hour };
      for (const k of Object.keys(P[i])) if (k !== 'h') out[k] = mixHex(P[i - 1][k], P[i][k], t);
      return out;
    }
  }
  return P[P.length - 1];
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = `rgba(24,28,44,${alpha})`; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(247,220,170,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 11);
  ctx.strokeStyle = 'rgba(247,220,170,0.20)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = '', font = 'Georgia,serif') {
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---- fish -----------------------------------------------------------------
export function drawFish(ctx, x, y, len, angle, sp, { flip = 1, alpha = 1, silhouette = false, wiggle = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;
  const hgt = len * (sp?.long ? 0.20 : 0.34), tail = len * 0.26;
  const body = silhouette ? 'rgba(18,30,48,0.5)' : sp.body;
  const belly = silhouette ? body : sp.belly, accent = silhouette ? body : sp.accent;
  const sway = Math.sin(wiggle) * len * 0.05;
  // tail fin
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 4, 0);
  ctx.quadraticCurveTo(-len / 2 - tail, -hgt * 0.85 + sway, -len / 2 - tail * 0.92, sway * 1.4);
  ctx.quadraticCurveTo(-len / 2 - tail, hgt * 0.85 + sway, -len / 2 + 4, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.quadraticCurveTo(-len * 0.12, -hgt, len * 0.30, -hgt * 0.62);
  ctx.quadraticCurveTo(len / 2, -hgt * 0.18, len / 2, 0);
  ctx.quadraticCurveTo(len / 2, hgt * 0.30, len * 0.26, hgt * 0.66);
  ctx.quadraticCurveTo(-len * 0.14, hgt, -len / 2, 0);
  ctx.fill();
  if (!silhouette) {
    ctx.save(); ctx.clip();
    ctx.fillStyle = accent; ctx.globalAlpha = alpha * 0.55;
    if (sp.pattern === 'bands') for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.32 + i * len * 0.19, -hgt, len * 0.075, hgt * 2);
    if (sp.pattern === 'stripe') ctx.fillRect(-len / 2, -hgt * 0.16, len, hgt * 0.3);
    if (sp.pattern === 'spots' || sp.pattern === 'stars') {
      for (let i = 0; i < 26; i++) {
        const px = -len * 0.42 + ((i * 37) % 100) / 100 * len * 0.82;
        const py = -hgt * 0.7 + ((i * 53) % 100) / 100 * hgt * 1.15;
        ctx.beginPath(); ctx.arc(px, py, sp.pattern === 'stars' ? 2.4 : 3.2, 0, 7); ctx.fill();
      }
    }
    if (sp.pattern === 'patches') for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.ellipse(-len * 0.3 + i * len * 0.16, (i % 2 ? -1 : 1) * hgt * 0.34, len * 0.09, hgt * 0.4, 0.5, 0, 7); ctx.fill();
    }
    if (sp.pattern === 'scales') {
      ctx.strokeStyle = accent; ctx.lineWidth = 1.4;
      for (let rI = 0; rI < 3; rI++) for (let i = 0; i < 7; i++) {
        ctx.beginPath(); ctx.arc(-len * 0.34 + i * len * 0.12, -hgt * 0.4 + rI * hgt * 0.42, len * 0.07, 0.2, Math.PI - 0.2); ctx.stroke();
      }
    }
    ctx.restore(); ctx.globalAlpha = alpha;
    // dorsal + pectoral fins
    ctx.fillStyle = accent; ctx.globalAlpha = alpha * 0.85;
    ctx.beginPath(); ctx.moveTo(-len * 0.16, -hgt * 0.82);
    ctx.quadraticCurveTo(len * 0.02, -hgt * 1.45, len * 0.20, -hgt * 0.6);
    ctx.quadraticCurveTo(0, -hgt * 0.72, -len * 0.16, -hgt * 0.82); ctx.fill();
    ctx.beginPath(); ctx.moveTo(len * 0.14, hgt * 0.34);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.95, -len * 0.10, hgt * 0.72);
    ctx.quadraticCurveTo(len * 0.04, hgt * 0.4, len * 0.14, hgt * 0.34); ctx.fill();
    ctx.globalAlpha = alpha;
    // gill + eye + mouth (+ catfish whiskers)
    ctx.strokeStyle = 'rgba(20,26,38,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(len * 0.27, 0, hgt * 0.58, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#17202e'; ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.24, Math.max(2.4, len * 0.028), 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.39, -hgt * 0.30, Math.max(1, len * 0.011), 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,26,38,0.6)';
    ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.08, len * 0.045, 0.4, 2.4); ctx.stroke();
    if (sp.whiskers) {
      ctx.lineWidth = 1.8; ctx.strokeStyle = accent;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(len * 0.48, s * hgt * 0.12); ctx.quadraticCurveTo(len * 0.66, s * hgt * 0.5, len * 0.78, s * hgt * 0.34); ctx.stroke(); }
    }
  }
  ctx.restore();
}

// ---- scene ----------------------------------------------------------------
function ridge(ctx, base, amp, seedOff, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-20, HORIZON + 4);
  for (let x = -20; x <= W + 20; x += 32) {
    const y = base - Math.abs(Math.sin(x * 0.0042 + seedOff)) * amp
      - Math.abs(Math.sin(x * 0.011 + seedOff * 2.7)) * amp * 0.42
      - Math.sin(x * 0.027 + seedOff) * 7;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 20, HORIZON + 4); ctx.closePath(); ctx.fill();
}
function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, y - 8 * s, 3.2 * s, 9 * s);
  for (let i = 0; i < 3; i++) {
    const wdt = (15 - i * 3.6) * s, top = y - (16 + i * 11) * s;
    ctx.beginPath(); ctx.moveTo(x - wdt / 2, top + 15 * s); ctx.lineTo(x, top); ctx.lineTo(x + wdt / 2, top + 15 * s); ctx.closePath(); ctx.fill();
  }
}
function reeds(ctx, g, x0, n, color, tall = 1) {
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i * 47) % 130), hgt = (58 + ((i * 31) % 62)) * tall;
    const sway = Math.sin(g.t * 1.1 + i * 1.7) * (3 + g.weather.wind * 7);
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(x, H + 6);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt); ctx.stroke();
    if (i % 3 === 0) { // cattail head
      ctx.fillStyle = '#5a4030';
      ctx.beginPath(); ctx.ellipse(x + sway, H - hgt - 8, 4.5, 13, sway * 0.02, 0, 7); ctx.fill();
    }
  }
}

function drawScene(ctx, g) {
  const pal = paletteAt(g.hour);
  const dayK = clamp((g.hour - 6) / 13, 0, 1);
  const sunX = lerp(700, 1090, dayK), sunY = HORIZON - 26 - Math.sin(dayK * Math.PI) * 205;
  // sky + sun glow
  let grad = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  grad.addColorStop(0, pal.skyTop); grad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, HORIZON + 30);
  if (g.lake.tint) { ctx.globalAlpha = 0.10; ctx.fillStyle = g.lake.tint; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 300);
  glow.addColorStop(0, pal.glow); glow.addColorStop(0.16, pal.glow + ''); glow.addColorStop(1, 'rgba(255,200,140,0)');
  ctx.globalAlpha = 0.75; ctx.fillStyle = glow; ctx.fillRect(sunX - 310, sunY - 310, 620, 620); ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  // clouds drifting
  ctx.fillStyle = 'rgba(255,248,236,0.85)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.t * (4 + g.weather.wind * 9)) % 1500) - 110, cy = 52 + (i * 37) % 130, s = 0.7 + (i % 3) * 0.35;
    ctx.globalAlpha = 0.13 + (i % 3) * 0.05;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * 1.7 * s, r * 0.55 * s, 0, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // birds
  ctx.strokeStyle = 'rgba(30,38,58,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 211 + g.t * 22) % 1450) - 80, by = 92 + (i * 29) % 90 + Math.sin(g.t * 1.4 + i) * 6;
    const flap = Math.sin(g.t * 7 + i * 2.1) * 5;
    ctx.beginPath(); ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 3, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by + 3, bx + 11, by - flap); ctx.stroke();
  }
  // ridges + snow + pine shore
  ridge(ctx, HORIZON - 66, 138, 1.3, pal.far);
  ridge(ctx, HORIZON - 18, 88, 4.1, pal.near);
  for (let i = 0; i < 46; i++) {
    const x = (i * 29) % 1300 - 10, y = HORIZON + 2 - Math.abs(Math.sin(x * 0.011 + 11)) * 26;
    pine(ctx, x, y, 0.55 + ((i * 13) % 10) / 16, pal.pine);
  }
  // mist bands
  for (let i = 0; i < 3; i++) {
    const my = HORIZON - 26 + i * 30 + Math.sin(g.t * 0.16 + i * 2) * 5;
    const mg = ctx.createLinearGradient(0, my - 20, 0, my + 20);
    mg.addColorStop(0, 'rgba(255,248,235,0)');
    mg.addColorStop(0.5, `rgba(255,248,235,${0.34 * g.weather.mist})`);
    mg.addColorStop(1, 'rgba(255,248,235,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, my - 20, W, 40);
  }
  // water
  grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, pal.waterTop); grad.addColorStop(1, pal.waterBot);
  ctx.fillStyle = grad; ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // reflected ridges (soft dark shapes under horizon)
  ctx.globalAlpha = 0.16; ctx.fillStyle = pal.near;
  ctx.beginPath(); ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, HORIZON + 44 + Math.abs(Math.sin(x * 0.006 + 2)) * 66);
  ctx.lineTo(W, HORIZON); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  // sun glitter path
  for (let i = 0; i < 130; i++) {
    const fy = HORIZON + 8 + ((i * 53) % 330);
    const spread = 26 + (fy - HORIZON) * 0.42;
    const fx = sunX + Math.sin(i * 12.9898) * spread + Math.sin(g.t * 2.2 + i * 1.7) * 7;
    const wdt = 8 + ((i * 29) % 34) * (0.4 + (fy - HORIZON) / 330);
    ctx.globalAlpha = 0.10 + 0.30 * Math.abs(Math.sin(g.t * 1.8 + i * 2.39));
    ctx.fillStyle = pal.glow;
    rr(ctx, fx - wdt / 2, fy, wdt, 2.6, 1.3); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // ambient ripple strokes
  ctx.strokeStyle = 'rgba(255,250,238,0.20)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 42; i++) {
    const x = (i * 173 + Math.sin(g.t * 0.5 + i) * 16) % 1280, y = HORIZON + 18 + (i * 67) % 340;
    const wdt = 22 + (i * 31) % 54;
    ctx.globalAlpha = 0.10 + 0.13 * Math.abs(Math.sin(g.t * 0.9 + i * 1.3));
    ctx.beginPath(); ctx.moveTo(x - wdt / 2, y); ctx.lineTo(x + wdt / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // feeding rings
  if (g.state === 'aim' || g.state === 'casting') {
    for (const s of g.spots) {
      const pulse = 1 + Math.sin(g.t * 2.4 + s.phase) * 0.10;
      ctx.strokeStyle = 'rgba(255,232,170,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * pulse, s.r * 0.34 * pulse, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,232,170,0.35)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * 0.62 * pulse, s.r * 0.21 * pulse, 0, 0, 7); ctx.stroke();
      text(ctx, '✦', s.x, s.y - 4, 15, 'rgba(255,236,180,0.9)', 'center');
    }
  }
  // fish shadows
  for (const s of g.shadows) {
    drawFish(ctx, s.x, s.y, s.len, 0, null, { flip: s.dir, alpha: s.curious ? 0.82 : 0.6, silhouette: true, wiggle: g.t * 5 + s.phase });
  }
  // ripples + spray
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,250,238,${r.alpha})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.9)';
  for (const p of g.particles) { ctx.globalAlpha = clamp(p.life * 1.6, 0, 1); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  drawDockAndAngler(ctx, g, pal);
  drawLineAndBobber(ctx, g);
  // foreground reeds + rocks
  reeds(ctx, g, -30, 15, pal.pine, 1.05);
  reeds(ctx, g, 1160, 14, pal.pine, 0.95);
  ctx.fillStyle = pal.near;
  for (const [x, y, rx, ry] of [[1216, 706, 92, 30], [1128, 716, 60, 22], [66, 716, 80, 24]]) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, 7); ctx.fill();
  }
  if (g.weather.rain) {
    ctx.strokeStyle = 'rgba(220,238,255,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = (i * 149 + g.t * 260) % 1340 - 30, y = (i * 97 + g.t * 640) % 760 - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
  }
  // vignette
  const vg = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vg.addColorStop(0, 'rgba(10,12,26,0)'); vg.addColorStop(1, 'rgba(10,12,26,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function rodTip(g) {
  if (g.state === 'reel' && g.hooked) {
    const bend = g.hooked.tension / 100;
    return { x: 512 - bend * 26, y: 338 + bend * 58 };
  }
  if (g.charging) return { x: 498 - g.power * 74, y: 352 - g.power * 66 };
  return { x: 498, y: 352 };
}
function drawLineAndBobber(ctx, g) {
  const tip = rodTip(g);
  let target = null, taut = false;
  if (g.state === 'reel' && g.hooked) { target = { x: g.hooked.x, y: g.hooked.y }; taut = true; }
  else if (g.bobber.visible) target = { x: g.bobber.x, y: g.bobber.y - g.bobber.dip * 3 };
  if (g.state === 'aim') {
    const p = predictedLanding(g);
    const pulse = 1 + Math.sin(g.t * 4) * 0.12;
    ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 26 * pulse, 9 * pulse, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill();
    if (g.charging) { // dashed cast arc preview
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([3, 8]); ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const k = i / 24;
        const x = lerp(tip.x, p.x, k), y = lerp(tip.y, p.y, k) - Math.sin(k * Math.PI) * 150;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  if (target) {
    ctx.strokeStyle = 'rgba(250,250,245,0.92)'; ctx.lineWidth = taut ? 2.2 : 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    const sag = taut ? 6 : Math.max(18, (target.x - tip.x) * 0.16);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) + sag + 30, target.x, target.y);
    ctx.stroke();
  }
  if (g.state === 'reel' && g.hooked) {
    const h = g.hooked, leaping = h.leap > 0;
    const len = 74 + Math.cbrt(h.weight) * 34;
    const ang = leaping ? -0.55 + (0.85 - h.leap) * 1.15 : Math.sin(g.t * 6) * 0.10;
    drawFish(ctx, h.x, h.y + (leaping ? 0 : 8), len, ang, h.species,
      { flip: -1, alpha: leaping ? 1 : 0.82, wiggle: g.t * 11 });
    if (!leaping) { // wake V behind the fish
      ctx.strokeStyle = 'rgba(255,250,238,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(h.x + len * 0.4, h.laneY); ctx.lineTo(h.x + len * 0.95, h.laneY - 13);
      ctx.moveTo(h.x + len * 0.4, h.laneY); ctx.lineTo(h.x + len * 0.95, h.laneY + 13); ctx.stroke();
    }
  }
  if (g.bobber.visible && g.state !== 'reel') {
    const dip = g.bobber.dip, bx = g.bobber.x, by = g.bobber.y + dip * 4 + Math.sin(g.t * 2.6) * 2;
    ctx.strokeStyle = 'rgba(255,250,238,0.6)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(bx, g.bobber.y + 5, 17 + dip * 7, 5.5 + dip * 2, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#d63c30'; ctx.beginPath(); ctx.arc(bx, by, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fdf6e8'; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(30,30,40,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#d63c30'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx, by - 9); ctx.lineTo(bx, by - 21); ctx.stroke();
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(bx, by - 23, 4.4, 0, 7); ctx.fill();
    if (g.state === 'bite') {
      const s = 1 + Math.sin(g.t * 16) * 0.16;
      text(ctx, '!', bx, by - 66, 54 * s, '#ffd94d', 'center', 'bold');
      text(ctx, 'STRIKE!', bx, by - 104, 27, '#fff3cf', 'center', 'bold');
    }
  }
}

function drawDockAndAngler(ctx, g, pal) {
  // dock platform with planks, posts, crate, bucket, lantern
  ctx.fillStyle = '#4a3626';
  ctx.beginPath(); ctx.moveTo(0, 606); ctx.lineTo(368, 548); ctx.lineTo(404, 592); ctx.lineTo(60, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    ctx.fillStyle = i % 2 ? '#5d4530' : '#6b5138';
    ctx.beginPath();
    ctx.moveTo(lerp(0, 368, k), lerp(606, 548, k));
    ctx.lineTo(lerp(0, 368, k + 1 / 6), lerp(606, 548, k + 1 / 6));
    ctx.lineTo(lerp(60, 404, k + 1 / 6), lerp(720, 592, k + 1 / 6));
    ctx.lineTo(lerp(60, 404, k), lerp(720, 592, k));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,20,12,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#3a2a1c';
  for (const [x, y] of [[356, 566], [392, 600], [150, 650]]) ctx.fillRect(x, y, 15, 86);
  ctx.strokeStyle = 'rgba(255,250,238,0.35)'; ctx.lineWidth = 2;
  for (const [x, y] of [[363, 640], [399, 672]]) { ctx.beginPath(); ctx.ellipse(x, y, 26, 7, 0, 0, 7); ctx.stroke(); }
  // crate + coiled rope + bucket (fish tails when the day is going well)
  ctx.fillStyle = '#77572f'; ctx.fillRect(96, 596, 66, 48);
  ctx.strokeStyle = '#4c3719'; ctx.lineWidth = 3; ctx.strokeRect(96, 596, 66, 48);
  ctx.beginPath(); ctx.moveTo(96, 596); ctx.lineTo(162, 644); ctx.moveTo(162, 596); ctx.lineTo(96, 644); ctx.stroke();
  ctx.strokeStyle = '#c9b083'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(216, 652, 30, 10, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(216, 648, 21, 7, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#5d6d7d';
  ctx.beginPath(); ctx.moveTo(196, 580); ctx.lineTo(244, 580); ctx.lineTo(236, 626); ctx.lineTo(204, 626); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#39485a'; ctx.beginPath(); ctx.ellipse(220, 580, 24, 7, 0, 0, 7); ctx.fill();
  if (g.today.length) {
    const sp = g.today[g.today.length - 1].species;
    drawFish(ctx, 222, 574, 46, -0.85, sp, { wiggle: g.t * 6 });
  }
  // lantern post (glows at the day's edges)
  ctx.fillStyle = '#33261a'; ctx.fillRect(352, 452, 8, 104);
  const lampK = clamp(1 - Math.sin(clamp((g.hour - 6) / 13, 0, 1) * Math.PI) * 1.5, 0, 1);
  if (lampK > 0.05) {
    const lg = ctx.createRadialGradient(356, 438, 4, 356, 438, 92);
    lg.addColorStop(0, `rgba(255,196,110,${0.75 * lampK})`); lg.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = lg; ctx.fillRect(260, 342, 192, 192);
  }
  if (lampK > 0.05) {
    ctx.fillStyle = '#ffcf8a';
    for (let i = 0; i < 16; i++) {
      const fy = 606 + i * 7, fw = 10 + (i * 23) % 30;
      ctx.globalAlpha = 0.30 * lampK * Math.abs(Math.sin(g.t * 2 + i * 1.9));
      rr(ctx, 356 - fw / 2 + Math.sin(g.t * 1.7 + i) * 6, fy, fw, 2.4, 1.2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#2c2118'; rr(ctx, 341, 420, 30, 38, 5); ctx.fill();
  ctx.fillStyle = lampK > 0.05 ? '#ffd98c' : '#8a97a5'; rr(ctx, 346, 426, 20, 26, 3); ctx.fill();
  ctx.fillStyle = '#2c2118'; ctx.beginPath(); ctx.moveTo(337, 422); ctx.lineTo(356, 406); ctx.lineTo(375, 422); ctx.closePath(); ctx.fill();

  // angler: boots, trousers, rust jacket, scarf, hat, arms to the rod
  const ax = 292, feet = 566, bob = Math.sin(g.t * 1.6) * 1.6;
  const hipY = feet - 74 + bob, shY = feet - 128 + bob, headY = feet - 152 + bob;
  ctx.strokeStyle = '#2e3444'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, hipY); ctx.lineTo(ax - 16, feet - 34); ctx.lineTo(ax - 18, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, hipY); ctx.lineTo(ax + 22, feet - 36); ctx.lineTo(ax + 30, feet - 4); ctx.stroke();
  ctx.fillStyle = '#241c14';
  rr(ctx, ax - 34, feet - 12, 32, 12, 4); ctx.fill(); rr(ctx, ax + 16, feet - 12, 34, 12, 4); ctx.fill();
  // jacket torso leaning into the cast/reel
  const lean = g.charging ? -g.power * 10 : g.state === 'reel' ? 9 : 3;
  ctx.fillStyle = '#b3542e';
  ctx.beginPath();
  ctx.moveTo(ax - 22, hipY + 8); ctx.quadraticCurveTo(ax - 27, shY + 18, ax - 13 + lean, shY - 4);
  ctx.lineTo(ax + 21 + lean, shY - 2); ctx.quadraticCurveTo(ax + 27, hipY - 6, ax + 22, hipY + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f3f20'; ctx.fillRect(ax - 22, hipY - 2, 45, 9); // belt
  ctx.fillStyle = '#e8c46b'; ctx.fillRect(ax + 2, hipY - 2, 11, 9);
  // head, hat, scarf
  ctx.fillStyle = '#e0ac82'; ctx.beginPath(); ctx.arc(ax + 4 + lean, headY, 16, 0, 7); ctx.fill();
  ctx.fillStyle = '#3d4a3a';
  ctx.beginPath(); ctx.ellipse(ax + 4 + lean, headY - 11, 30, 7, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(ax - 13 + lean, headY - 12); ctx.quadraticCurveTo(ax + 4 + lean, headY - 36, ax + 21 + lean, headY - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9a441'; ctx.fillRect(ax - 13 + lean, headY - 16, 34, 6);
  ctx.strokeStyle = '#c9b458'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax - 8 + lean, shY + 2); ctx.quadraticCurveTo(ax - 24, shY + 26, ax - 18 + Math.sin(g.t * 2.2) * 4, shY + 48); ctx.stroke();
  // arms + rod (rod bends under load)
  const hand = { x: ax + 44 + lean, y: shY + 34 }, tip = rodTip(g);
  ctx.strokeStyle = '#a34a28'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax + 14 + lean, shY + 10); ctx.quadraticCurveTo(ax + 36, shY + 30, hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#8f3f20'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 6 + lean, shY + 14); ctx.quadraticCurveTo(ax + 26, shY + 44, hand.x - 14, hand.y + 14); ctx.stroke();
  ctx.fillStyle = '#e0ac82'; ctx.beginPath(); ctx.arc(hand.x, hand.y, 8, 0, 7); ctx.fill();
  const bendCtrl = { x: (hand.x + tip.x) / 2, y: (hand.y + tip.y) / 2 - 26 + (g.state === 'reel' ? (g.hooked?.tension || 0) * 0.55 : 0) };
  ctx.strokeStyle = '#4c3421'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(hand.x - 26, hand.y + 20); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.quadraticCurveTo(bendCtrl.x, bendCtrl.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.55) - 12); ctx.lineTo(tip.x, tip.y); ctx.stroke();
  // reel spool
  ctx.fillStyle = '#39485a'; ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 16, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9d4de'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 16, 5.5, 0, 7); ctx.stroke();
}

// ---- HUD & overlays ---------------------------------------------------------
function clockLabel(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
function drawHud(ctx, g, ui) {
  panel(ctx, 18, 16, 470, 58, 0.62);
  text(ctx, `Day ${g.day} · ${g.lake.name}`, 38, 36, 21, INK, 'left', 'bold');
  text(ctx, `${g.weather.icon} ${g.weather.name}   ☀ ${clockLabel(g.hour)} / last light 19:00`, 38, 60, 15.5, DIM);
  // sun arc
  ctx.strokeStyle = 'rgba(247,220,170,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(428, 58, 34, Math.PI, 0); ctx.stroke();
  const k = clamp((g.hour - 6) / 13, 0, 1);
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(428 - Math.cos(k * Math.PI) * 34, 58 - Math.sin(k * Math.PI) * 34, 6, 0, 7); ctx.fill();
  panel(ctx, 856, 16, 406, 58, 0.62);
  text(ctx, `🪙 ${g.coins}`, 884, 36, 22, '#ffd98c', 'left', 'bold');
  text(ctx, `🧺 today ${g.today.length} · total ${g.totalCatches}`, 884, 60, 15.5, DIM);
  text(ctx, `${GEAR.map(t => t.tiers[g.gear[t.id]].name).join(' · ')}${ui.muted ? ' · muted' : ''}`, 1244, 36, 13.5, DIM, 'right');
  if (g.today.length) text(ctx, `day's worth so far: ${dayWorth(g)} coins`, 1244, 60, 15.5, '#ffe9b8', 'right', 'bold');
  if (g.banner && g.t < g.bannerUntil && g.state !== 'title' && g.state !== 'ledger') {
    const wdt = Math.min(860, 60 + g.banner.length * 10.5);
    panel(ctx, 640 - wdt / 2, 88, wdt, 44, 0.66);
    text(ctx, g.banner, 640, 111, 20, '#fff3cf', 'center', 'italic');
  }
  const hints = {
    aim: 'Mouse / ↑↓ aim the lane · HOLD Space or mouse to charge the cast, release to throw · land in a ✦ feeding ring',
    casting: 'Away it goes…',
    wait: 'Watch the bobber — nibbles dip it, the real bite splashes. Strike too soon and it spooks!',
    bite: 'STRIKE! Press Space or click NOW!',
    reel: 'HOLD Space / mouse to reel · release when it SURGES or the line snaps · ←→ steer the rod',
    catch: 'Enter / click to fish on',
    ledger: '1/2/3 buy gear for tomorrow · Enter starts the next day',
    title: '',
  };
  if (hints[g.state]) {
    panel(ctx, 240, 664, 800, 42, 0.58);
    text(ctx, hints[g.state], 640, 686, 16.5, DIM, 'center');
  }
  if (g.state === 'aim' && g.charging) {
    panel(ctx, 440, 596, 400, 54, 0.7);
    text(ctx, 'CAST POWER', 640, 612, 14, DIM, 'center', 'bold');
    const grad = ctx.createLinearGradient(462, 0, 818, 0);
    grad.addColorStop(0, '#7fb069'); grad.addColorStop(0.62, '#ffd94d'); grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, 462, 624, 356, 15, 7); ctx.fill();
    ctx.fillStyle = grad; rr(ctx, 462, 624, 356 * g.power, 15, 7); ctx.fill();
  }
  if (g.state === 'reel' && g.hooked) {
    const h = g.hooked;
    panel(ctx, 390, 574, 500, 82, 0.74);
    text(ctx, h.surging > 0 ? '⚠ IT SURGES — ease off!' : 'Line tension', 640, 592, 17,
      h.surging > 0 ? '#ff9d7a' : DIM, 'center', 'bold');
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, 418, 604, 444, 16, 8); ctx.fill();
    const tg = ctx.createLinearGradient(418, 0, 862, 0);
    tg.addColorStop(0, '#7fb069'); tg.addColorStop(0.65, '#ffd94d'); tg.addColorStop(0.88, '#e4572e'); tg.addColorStop(1, '#ff2e2e');
    ctx.fillStyle = tg; rr(ctx, 418, 604, 444 * clamp(h.tension / 100, 0, 1), 16, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(418 + 444 * 0.92 - 1.5, 601, 3, 22);
    text(ctx, 'snap →', 858, 592, 12.5, '#ff9d7a', 'right');
    text(ctx, `fish stamina`, 418, 638, 13.5, DIM);
    ctx.fillStyle = 'rgba(255,255,255,0.14)'; rr(ctx, 512, 631, 210, 12, 6); ctx.fill();
    ctx.fillStyle = '#6fb7c9'; rr(ctx, 512, 631, 210 * clamp(h.stamina / h.maxStamina, 0, 1), 12, 6); ctx.fill();
    text(ctx, `${Math.max(0, h.dist).toFixed(0)} m out`, 862, 638, 15, INK, 'right', 'bold');
  }
  if (ui.paused) {
    ctx.fillStyle = 'rgba(12,14,28,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, 440, 280, 400, 160, 0.9);
    text(ctx, 'Paused', 640, 330, 40, INK, 'center', 'bold');
    text(ctx, 'P / Esc to resume · R restart day · M mute', 640, 384, 17, DIM, 'center');
  }
  if (g.showLog) drawLogbook(ctx, g, 340, 96, 600, 500, true);
}

function stars(rarity) { return '★'.repeat(rarity) + '☆'.repeat(5 - rarity); }
function drawCatchCard(ctx, g) {
  const rec = g.lastCatch; if (!rec) return;
  const sp = rec.species;
  panel(ctx, 700, 128, 500, 400, 0.88);
  text(ctx, g.newSpecies ? '✦ NEW SPECIES FOR THE LOGBOOK ✦' : 'CAUGHT!', 950, 168, 19, '#ffd98c', 'center', 'bold');
  // water disc behind the fish
  const wg = ctx.createRadialGradient(950, 262, 10, 950, 262, 170);
  wg.addColorStop(0, 'rgba(127,176,196,0.55)'); wg.addColorStop(1, 'rgba(127,176,196,0)');
  ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(950, 262, 205, 92, 0, 0, 7); ctx.fill();
  drawFish(ctx, 950, 268, Math.min(288, 168 + Math.cbrt(rec.weight) * 72), -0.06, sp, { wiggle: g.t * 7 });
  text(ctx, sp.name, 950, 362, 36, INK, 'center', 'bold');
  text(ctx, `${stars(sp.rarity)}  ${['', 'common', 'uncommon', 'rare', 'very rare', 'legendary'][sp.rarity]}`, 950, 394, 17, '#ffd98c', 'center');
  text(ctx, `${rec.weight.toFixed(2)} kg · ${rec.length} cm`, 950, 428, 22, INK, 'center');
  text(ctx, `worth ${rec.value} coins  ·  basket: ${g.today.length} today, ${g.totalCatches} all days`, 950, 462, 17.5, DIM, 'center');
  text(ctx, `day's worth so far ${dayWorth(g)} coins · purse ${g.coins}`, 950, 492, 17.5, '#ffe9b8', 'center', 'bold');
}
function drawLogbook(ctx, g, x, y, w, h, overlay = false) {
  if (overlay) panel(ctx, x, y, w, h, 0.94);
  text(ctx, '📖 Species logbook', x + 22, y + 30, 21, INK, 'left', 'bold');
  const found = SPECIES.filter(s => g.logbook[s.id]).length;
  text(ctx, `${found} / ${SPECIES.length} found`, x + w - 22, y + 30, 16, DIM, 'right');
  const compact = h < 300;
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cx = x + 22 + col * (w / 2), cy = y + (compact ? 62 : 76) + row * ((h - (compact ? 74 : 96)) / 5);
    const entry = g.logbook[sp.id];
    if (compact) {
      drawFish(ctx, cx + 26, cy, 44, 0, sp, entry ? { wiggle: g.t * 4 + i } : { silhouette: true, alpha: 0.5 });
      text(ctx, entry ? `${sp.name} ×${entry.count} · ${entry.best.toFixed(1)}kg` : 'unknown…', cx + 56, cy, 13.5, entry ? INK : DIM, 'left', entry ? 'bold' : 'italic');
      text(ctx, stars(sp.rarity), cx + w / 2 - 34, cy, 12, '#ffd98c', 'right');
      return;
    }
    drawFish(ctx, cx + 42, cy, 74, 0, sp, entry ? { wiggle: g.t * 4 + i } : { silhouette: true, alpha: 0.5 });
    text(ctx, entry ? sp.name : '· · · unknown · · ·', cx + 96, cy - 11, 15.5, entry ? INK : DIM, 'left', entry ? 'bold' : 'italic');
    text(ctx, entry ? `×${entry.count} · best ${entry.best.toFixed(2)} kg · ${stars(sp.rarity)}` : `${stars(sp.rarity)} still out there…`,
      cx + 96, cy + 13, 13.5, DIM);
  });
}
function drawLedger(ctx, g) {
  panel(ctx, 52, 96, 560, 548, 0.9);
  text(ctx, `🧾 Day ${g.day} ledger — ${g.lake.name}`, 84, 138, 30, INK, 'left', 'bold');
  text(ctx, `${g.weather.name} · fished 06:00–19:00 · ${g.casts} casts`, 84, 172, 16.5, DIM);
  ctx.strokeStyle = 'rgba(247,220,170,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(84, 192); ctx.lineTo(580, 192); ctx.stroke();
  const rows = g.today.slice(-9);
  if (!g.today.length) text(ctx, 'An empty basket and a full heart. The lake keeps its secrets.', 84, 240, 18, DIM, 'left', 'italic');
  rows.forEach((rec, i) => {
    const y = 224 + i * 36;
    drawFish(ctx, 122, y, 62, 0, rec.species, { wiggle: g.t * 4 + i });
    text(ctx, rec.species.name, 168, y, 18, INK, 'left', rec.species.rarity >= 4 ? 'bold' : '');
    text(ctx, clockLabel(rec.hour), 392, y, 15, DIM, 'center');
    text(ctx, `${rec.weight.toFixed(2)} kg`, 478, y, 16.5, DIM, 'right');
    text(ctx, `${rec.value} 🪙`, 580, y, 17, '#ffd98c', 'right', 'bold');
  });
  if (g.today.length > 9) text(ctx, `…and ${g.today.length - 9} earlier in the basket`, 84, 224 + 9 * 36, 15, DIM, 'left', 'italic');
  const footY = 556;
  ctx.beginPath(); ctx.moveTo(84, footY - 26); ctx.lineTo(580, footY - 26); ctx.stroke();
  text(ctx, `The day was worth`, 84, footY + 4, 21, INK, 'left', 'bold');
  text(ctx, `${dayWorth(g)} coins`, 580, footY + 4, 30, '#ffd98c', 'right', 'bold');
  text(ctx, `${g.today.length} fish · ${dayWeight(g).toFixed(2)} kg in the basket · purse now ${g.coins} coins`, 84, footY + 38, 16.5, DIM);
  const best = g.today.reduce((b, r) => (!b || r.value > b.value ? r : b), null);
  if (best) text(ctx, `best of the day: ${best.species.name}, ${best.weight.toFixed(2)} kg (${best.value} coins)`, 84, footY + 64, 16.5, '#ffe9b8');

  panel(ctx, 648, 96, 580, 548, 0.9);
  text(ctx, '🛒 Tackle shop — for tomorrow', 680, 138, 27, INK, 'left', 'bold');
  GEAR.forEach((track, i) => {
    const y = 196 + i * 92, tier = g.gear[track.id];
    const next = track.tiers[tier + 1];
    rr(ctx, 680, y - 38, 516, 80, 12);
    ctx.fillStyle = 'rgba(255,246,224,0.07)'; ctx.fill();
    ctx.strokeStyle = 'rgba(247,220,170,0.3)'; ctx.stroke();
    text(ctx, `${i + 1}`, 706, y, 24, '#ffd98c', 'center', 'bold');
    text(ctx, `${track.label}: ${track.tiers[tier].name}`, 736, y - 14, 19.5, INK, 'left', 'bold');
    text(ctx, GEAR_EFFECT[track.id][tier], 736, y + 15, 15, DIM);
    if (next) {
      const afford = g.coins >= next.cost;
      text(ctx, `→ ${next.name}`, 1172, y - 14, 17, afford ? '#ffe9b8' : DIM, 'right', 'bold');
      text(ctx, `${next.cost} coins · press ${i + 1}`, 1172, y + 15, 15, afford ? '#ffd98c' : '#e08a7a', 'right');
    } else text(ctx, 'finest there is ✦', 1172, y, 17, '#ffd98c', 'right', 'bold');
  });
  drawLogbook(ctx, g, 648, 462, 580, 182);
}
function drawTitle(ctx, g) {
  panel(ctx, 56, 84, 560, 552, 0.88);
  text(ctx, 'STILLWATER', 336, 168, 64, '#fff3cf', 'center', 'bold');
  text(ctx, 'L E D G E R', 336, 228, 44, '#ffd98c', 'center', 'bold');
  text(ctx, 'a dawn-to-dusk fishing day on a mountain lake', 336, 272, 18.5, DIM, 'center', 'italic');
  ctx.strokeStyle = 'rgba(247,220,170,0.45)';
  ctx.beginPath(); ctx.moveTo(150, 300); ctx.lineTo(522, 300); ctx.stroke();
  text(ctx, 'Cast into the feeding rings, strike on the splash,', 336, 330, 17.5, INK, 'center');
  text(ctx, 'play the fish without snapping the line — then rule', 336, 356, 17.5, INK, 'center');
  text(ctx, 'the ledger at last light and spend the day\'s worth.', 336, 382, 17.5, INK, 'center');
  LAKES.forEach((lake, i) => {
    const y = 430 + i * 46, sel = g.lakeIndex === i;
    if (sel) { rr(ctx, 128, y - 20, 416, 40, 10); ctx.fillStyle = 'rgba(255,217,140,0.18)'; ctx.fill(); ctx.strokeStyle = '#ffd98c'; ctx.stroke(); }
    text(ctx, `${i + 1}  ${lake.name}`, 152, y, 19, sel ? '#ffe9b8' : INK, 'left', 'bold');
    text(ctx, lake.note, 520, y, 15, DIM, 'right', 'italic');
  });
  text(ctx, 'ENTER / click — first cast at first light', 336, 588, 20, '#ffd98c', 'center', 'bold');
  text(ctx, 'mouse aim · hold & release cast · space strike/reel · L logbook · P pause · M mute', 336, 616, 14.5, DIM, 'center');
}

export function draw(ctx, g, ui) {
  drawScene(ctx, g);
  if (g.state === 'title') { drawTitle(ctx, g); return; }
  drawHud(ctx, g, ui);
  if (g.state === 'catch') drawCatchCard(ctx, g);
  if (g.state === 'ledger') drawLedger(ctx, g);
}
