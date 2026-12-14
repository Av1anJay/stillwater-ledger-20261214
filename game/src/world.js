// Stillwater Ledger simulation: the cast → wait → bite → reel → catch loop,
// the dawn-to-dusk day clock, species rolls, weather, shop and logbook.
// Pure state + update; rendering and input live elsewhere.
import { SPECIES, LAKES, WEATHERS, GEAR, DAY_START, DAY_END } from './config.js';
import { mulberry32, clamp, lerp } from './random.js';
import { sfx } from './audio.js';

export function createGame(seed, lakeIndex = 0) {
  const rng = mulberry32(seed);
  const g = {
    seed, rng, lakeIndex, lake: LAKES[lakeIndex],
    state: 'title',           // title|aim|casting|wait|bite|reel|catch|ledger
    t: 0, day: 1, hour: DAY_START + 0.15,
    weather: WEATHERS[1], coins: 25, totalCatches: 0,
    gear: { bait: 0, rod: 0, line: 0 },
    today: [],                // catch records for the ledger
    logbook: {},              // species id -> {count, best}
    lastCatch: null, banner: '', bannerUntil: 0,
    aimY: 520, power: 0, charging: false, chargeDir: 1,
    bobber: { x: 470, y: 470, visible: false, dip: 0 },
    castFrom: null, castTo: null, castT: 0,
    waitT: 0, biteAt: 0, nibbles: [], biteWindow: 0,
    hooked: null,             // {species, weight, value, stamina, maxStamina, dist, tension, danger, surgeT, leapT, x, y, laneY}
    shadows: [], ripples: [], particles: [], spots: [],
    reelHeld: false, steer: 0, clickT: 0, newSpecies: false,
    paused: false, showLog: false, missed: 0, snapped: 0, casts: 0,
  };
  rollWeather(g, true);
  seedShadows(g); seedSpots(g);
  return g;
}

function rollWeather(g, first = false) {
  // Day 1 opens in morning mist (prettiest light); later days roll honestly.
  g.weather = first ? WEATHERS[1] : WEATHERS[Math.floor(g.rng() * WEATHERS.length)];
}
function seedShadows(g) {
  g.shadows = Array.from({ length: 6 }, () => ({
    x: 480 + g.rng() * 720, y: 410 + g.rng() * 240,
    dir: g.rng() < 0.5 ? -1 : 1, speed: 14 + g.rng() * 26,
    len: 46 + g.rng() * 70, phase: g.rng() * 9, curious: false,
  }));
}
function seedSpots(g) {
  // Feeding rings: land the bobber inside one and bites come fast & rare.
  g.spots = Array.from({ length: 3 }, () => ({
    x: 600 + g.rng() * 520, y: 430 + g.rng() * 210, r: 44 + g.rng() * 26, phase: g.rng() * 9,
  }));
}
export function banner(g, text, secs = 2.6) { g.banner = text; g.bannerUntil = g.t + secs; }
export function dayPhase(hour) { return hour < 9.5 ? 0 : hour < 16.5 ? 1 : 2; } // dawn/day/dusk

export function startDay(g) {
  g.hour = DAY_START + 0.15; g.today = []; g.state = 'aim';
  g.bobber.visible = false; g.hooked = null; g.power = 0; g.charging = false;
  seedShadows(g); seedSpots(g);
  banner(g, `Day ${g.day} on ${g.lake.name} — ${g.weather.name.toLowerCase()}, first light`, 3.2);
}

export function beginCharge(g) {
  if (g.state !== 'aim') return;
  g.charging = true; g.power = 0.04; g.chargeDir = 1;
}
export function releaseCast(g) {
  if (g.state !== 'aim' || !g.charging) return;
  g.charging = false; g.casts++;
  const dist = 0.12 + g.power * 0.88;                       // 0 near … 1 far shore
  const tx = 500 + dist * 650, ty = clamp(g.aimY, 405, 665);
  g.castFrom = { x: 498, y: 352 }; g.castTo = { x: tx, y: ty }; g.castT = 0;
  g.castDepth = dist; g.state = 'casting'; g.bobber.visible = true;
  sfx('cast');
}
export function predictedLanding(g) {
  const dist = 0.12 + (g.charging ? g.power : 0.45) * 0.88;
  return { x: 500 + dist * 650, y: clamp(g.aimY, 405, 665), dist };
}

function landBobber(g) {
  g.bobber.x = g.castTo.x; g.bobber.y = g.castTo.y;
  splash(g, g.bobber.x, g.bobber.y, 10); ripple(g, g.bobber.x, g.bobber.y, 46);
  sfx('plop');
  const inSpot = g.spots.some(s => Math.hypot(s.x - g.bobber.x, (s.y - g.bobber.y) * 1.6) < s.r);
  g.inSpot = inSpot;
  const baitSpeed = [1, 1.3, 1.55][g.gear.bait];
  const rate = g.lake.bite * g.weather.bite * baitSpeed * (inSpot ? 1.7 : 1);
  g.biteAt = (2.6 + g.rng() * 4.6) / rate;
  g.waitT = 0;
  g.nibbles = [0.35 + g.rng() * 0.2, 0.68 + g.rng() * 0.18].map(f => f * g.biteAt);
  g.state = 'wait';
  // One shadow turns curious and drifts toward the bobber.
  let best = null, bd = 1e9;
  for (const s of g.shadows) { const d = Math.hypot(s.x - g.bobber.x, s.y - g.bobber.y); if (d < bd) { bd = d; best = s; } }
  g.shadows.forEach(s => s.curious = s === best);
  if (inSpot) banner(g, 'Right in a feeding ring — something is rising…', 2.2);
}

function rollSpecies(g) {
  const phase = dayPhase(g.hour);
  const rareBoost = g.lake.rare * g.weather.rare * (g.inSpot ? 1.6 : 1) * (g.gear.bait === 2 ? 1.5 : 1);
  let total = 0; const weights = SPECIES.map(sp => {
    const rarityW = [32, 17, 5.5, 1.7, 0.42][sp.rarity - 1] * (sp.rarity >= 3 ? rareBoost : 1);
    const depthW = 0.35 + Math.exp(-Math.pow((g.castDepth - sp.depth) * 2.4, 2));
    const w = rarityW * depthW * (0.25 + sp.when[phase]);
    total += w; return w;
  });
  let r = g.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

export function pressAction(g) {
  // Space / click, meaning depends on state. Returns true if consumed.
  if (g.state === 'wait') {
    // Struck too soon: the fish spooks, cast is spent.
    g.missed++; sfx('miss'); splash(g, g.bobber.x, g.bobber.y, 14);
    banner(g, 'Too soon — it spooked. Watch for the dip and the splash!', 2.6);
    endCast(g); return true;
  }
  if (g.state === 'bite') { hookFish(g); return true; }
  if (g.state === 'catch') { afterCatch(g); return true; }
  if (g.state === 'ledger') { nextDay(g); return true; }
  return false;
}

function hookFish(g) {
  const sp = rollSpecies(g);
  const sizeRoll = Math.pow(g.rng(), 1.6);                    // big ones are rare
  const weight = lerp(sp.wMin, sp.wMax, sizeRoll) * (0.75 + g.castDepth * 0.45);
  const value = Math.max(2, Math.round(weight * sp.perKg * g.lake.value * (1 + (sp.rarity - 1) * 0.12)));
  const stamina = (26 + weight * 9) * sp.fight * g.lake.fight;
  g.hooked = {
    species: sp, weight, value, stamina, maxStamina: stamina,
    dist: 34 + g.castDepth * 46, tension: 34, danger: 0,
    surgeT: 1.2 + g.rng() * 1.6, surging: 0, leapT: 1.4 + g.rng() * 2,
    leap: 0, x: g.bobber.x, y: g.bobber.y, laneY: g.bobber.y, dir: 1,
  };
  g.state = 'reel'; g.bobber.visible = false; sfx('hook'); sfx('splash');
  splash(g, g.bobber.x, g.bobber.y, 26); ripple(g, g.bobber.x, g.bobber.y, 80);
  banner(g, `Hooked! Something ${weight > 3 ? 'heavy' : weight > 1.2 ? 'strong' : 'lively'} is on the line`, 2.2);
}

function landCatch(g) {
  const h = g.hooked, sp = h.species;
  const length = Math.round(14 + Math.cbrt(h.weight) * 26 + sp.rarity * 2);
  const rec = { species: sp, weight: h.weight, value: h.value, length, hour: g.hour };
  g.today.push(rec); g.totalCatches++; g.coins += h.value; g.lastCatch = rec;
  const entry = g.logbook[sp.id];
  g.newSpecies = !entry;
  g.logbook[sp.id] = { count: (entry?.count || 0) + 1, best: Math.max(entry?.best || 0, h.weight) };
  g.hooked = null; g.state = 'catch'; sfx('catch'); sfx('coin');
  splash(g, 420, 560, 18);
}
function afterCatch(g) { advanceClock(g); }
function endCast(g) {
  g.bobber.visible = false; g.hooked = null;
  g.shadows.forEach(s => s.curious = false);
  advanceClock(g);
}
function advanceClock(g) {
  g.hour += 0.82 + g.rng() * 0.36;                             // a cast costs ~1 hour of light
  if (g.hour >= DAY_END) {
    g.hour = DAY_END + 0.4; g.state = 'ledger'; sfx('page');
    banner(g, 'Last light. Time to rule the ledger.', 3);
  } else {
    g.state = 'aim'; g.power = 0; seedSpots(g);
  }
}
export function nextDay(g) {
  g.day++; rollWeather(g); startDay(g); sfx('page');
}
export function buyGear(g, trackIndex) {
  if (g.state !== 'ledger') return false;
  const track = GEAR[trackIndex], tier = g.gear[track.id];
  if (tier >= 2) return false;
  const cost = track.tiers[tier + 1].cost;
  if (g.coins < cost) { banner(g, `Not enough coin for the ${track.tiers[tier + 1].name} yet`, 2); return false; }
  g.coins -= cost; g.gear[track.id]++; sfx('coin');
  banner(g, `${track.tiers[tier + 1].name} — packed for tomorrow`, 2.4);
  return true;
}
export const dayWorth = g => g.today.reduce((s, r) => s + r.value, 0);
export const dayWeight = g => g.today.reduce((s, r) => s + r.weight, 0);

export function splash(g, x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (g.rng() - 0.5) * 1.7, sp = 60 + g.rng() * 190;
    g.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55 + g.rng() * 0.4, r: 1.4 + g.rng() * 2.6 });
  }
}
export function ripple(g, x, y, maxR) { g.ripples.push({ x, y, r: 4, maxR, alpha: 0.75 }); }

export function update(g, dt) {
  g.t += dt;
  // Ambient life always moves: shadows, ripples, spray, feeding rings.
  for (const s of g.shadows) {
    if (s.curious && (g.state === 'wait' || g.state === 'bite')) {
      const tx = g.bobber.x + Math.sin(g.t * 0.9 + s.phase) * 34, ty = g.bobber.y + 16;
      s.x += clamp(tx - s.x, -1, 1) * Math.min(Math.abs(tx - s.x), 46 * dt);
      s.y += clamp(ty - s.y, -1, 1) * Math.min(Math.abs(ty - s.y), 30 * dt);
      s.dir = tx >= s.x ? 1 : -1;
    } else {
      s.x += s.dir * s.speed * dt;
      s.y += Math.sin(g.t * 0.6 + s.phase) * 6 * dt;
      if (s.x > 1230) s.dir = -1; if (s.x < 450) s.dir = 1;
      s.y = clamp(s.y, 395, 675);
    }
  }
  g.ripples = g.ripples.filter(r => { r.r += 42 * dt; r.alpha *= Math.pow(0.32, dt); return r.r < r.maxR && r.alpha > 0.02; });
  g.particles = g.particles.filter(p => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; return p.life > 0;
  });
  if (g.rng() < dt * 0.5) ripple(g, 480 + g.rng() * 740, 400 + g.rng() * 260, 30 + g.rng() * 40);

  if (g.state === 'aim' && g.charging) {
    g.power += g.chargeDir * dt * 0.85;
    if (g.power >= 1) { g.power = 1; g.chargeDir = -1; }
    if (g.power <= 0.03) { g.power = 0.03; g.chargeDir = 1; }
  }
  if (g.state === 'casting') {
    g.castT += dt / 0.95;
    const k = Math.min(1, g.castT);
    g.bobber.x = lerp(g.castFrom.x, g.castTo.x, k);
    g.bobber.y = lerp(g.castFrom.y, g.castTo.y, k) - Math.sin(k * Math.PI) * 150;
    if (k >= 1) landBobber(g);
  }
  if (g.state === 'wait') {
    g.waitT += dt;
    g.bobber.dip = Math.max(0, g.bobber.dip - dt * 3);
    while (g.nibbles.length && g.waitT >= g.nibbles[0]) {
      g.nibbles.shift(); g.bobber.dip = 1; sfx('nibble');
      ripple(g, g.bobber.x, g.bobber.y, 34);
    }
    if (g.waitT >= g.biteAt) {
      g.state = 'bite'; g.biteWindow = 1.05; g.bobber.dip = 2.2;
      sfx('bite'); splash(g, g.bobber.x, g.bobber.y, 20); ripple(g, g.bobber.x, g.bobber.y, 70);
    }
  }
  if (g.state === 'bite') {
    g.biteWindow -= dt; g.bobber.dip = 2.2;
    if (g.biteWindow <= 0) {
      g.missed++; sfx('miss');
      banner(g, 'It took the bait and left. Strike on the splash!', 2.6);
      endCast(g);
    }
  }
  if (g.state === 'reel' && g.hooked) updateReel(g, dt);
}

function updateReel(g, dt) {
  const h = g.hooked, sp = h.species;
  h.surgeT -= dt;
  if (h.surgeT <= 0) { h.surging = h.surging > 0 ? 0 : 0.9 + g.rng() * 0.9; h.surgeT = h.surging > 0 ? h.surging : 1.4 + g.rng() * 2.2; }
  const tired = 1 - h.stamina / h.maxStamina;                 // 0 fresh … 1 spent
  const surgePower = h.surging > 0 ? (1.25 - tired * 0.75) * sp.fight : 0.32 * sp.fight;
  const reelSpeed = [7.5, 9.4, 11.6][g.gear.rod];
  const lineStrength = [1, 1.4, 1.9][g.gear.line];

  if (g.reelHeld) {
    h.dist -= reelSpeed * (1 - tired * 0.25) * dt;
    h.tension += (30 + surgePower * 46) * dt / lineStrength;
    h.stamina -= (5.5 + Math.abs(g.steer) * 2.5) * dt;
    g.clickT -= dt; if (g.clickT <= 0) { sfx('click'); g.clickT = 0.09; }
  } else {
    h.tension -= 58 * dt;
    h.dist += surgePower * 6.5 * dt;                          // it takes line back
    h.stamina -= 1.1 * dt;
  }
  h.tension = clamp(h.tension, 4, 112);
  h.dist = clamp(h.dist, 0, 105);
  if (h.tension > 92) { h.danger += dt; if (h.danger > 0.75) return snapLine(g); }
  else h.danger = Math.max(0, h.danger - dt * 2);
  if (h.dist >= 104) {
    g.missed++; sfx('miss'); banner(g, 'It ran to the far shore and shook free…', 2.8);
    return endCast(g);
  }
  if (h.dist <= 1.5 || h.stamina <= 0) return landCatch(g);

  // Fish position: distance maps to x, lane wanders, leaps arc clear.
  h.laneY = clamp(h.laneY + Math.sin(g.t * 0.7 + h.weight) * 14 * dt + g.steer * 26 * dt, 405, 660);
  h.x = 430 + h.dist * 7.4;
  h.leapT -= dt;
  if (h.leapT <= 0 && h.leap <= 0) { h.leap = 0.85; h.leapT = 2.2 + g.rng() * 2.6; sfx('splash'); splash(g, h.x, h.laneY, 16); }
  if (h.leap > 0) { h.leap -= dt; if (h.leap <= 0) { splash(g, h.x, h.laneY, 20); ripple(g, h.x, h.laneY, 64); } }
  h.y = h.laneY - (h.leap > 0 ? Math.sin((0.85 - h.leap) / 0.85 * Math.PI) * 92 : 0);
  if (g.rng() < dt * 6) ripple(g, h.x, h.laneY, 44);
}
function snapLine(g) {
  g.snapped++; sfx('snap'); sfx('splash');
  banner(g, 'The line sang — and snapped. Ease off when it surges!', 3);
  endCast(g);
}
