// Synthesised audio only — no files, no network. Water lapping and dawn
// birds run quietly under one-shot cues for cast, plop, nibble, bite,
// reel clicks, splashes and the catch chime. Starts on first gesture.
let ctx = null, master = null, muted = false, ambientOn = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds = 1) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
function startAmbient() {
  if (!ctx || ambientOn) return; ambientOn = true;
  // Lapping water: looped filtered noise breathing on a slow LFO.
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.035;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filt); filt.connect(gain); gain.connect(master);
  src.start(); lfo.start();
  scheduleBird();
}
function scheduleBird() {
  if (!ctx) return;
  setTimeout(() => {
    if (!muted) chirp(2400 + Math.random() * 1400);
    scheduleBird();
  }, 3500 + Math.random() * 7000);
}
function tone(freq, dur, { type = 'sine', vol = 0.15, slide = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noiseHit(dur, freq, vol, delay = 0, q = 0.8) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(1);
  const filt = ctx.createBiquadFilter(); filt.type = 'bandpass';
  filt.frequency.value = freq; filt.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filt); filt.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.05);
}
function chirp(freq) {
  tone(freq, 0.14, { vol: 0.03, slide: freq * 1.35 });
  tone(freq * 1.18, 0.11, { vol: 0.025, slide: freq * 0.9, delay: 0.16 });
}

export function sfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'cast': noiseHit(0.45, 1400, 0.10, 0, 2.5); break;                    // whoosh
    case 'plop': tone(420, 0.18, { vol: 0.16, slide: 90 }); noiseHit(0.12, 700, 0.06); break;
    case 'nibble': tone(880, 0.07, { vol: 0.06, slide: 660 }); break;
    case 'bite': tone(1320, 0.12, { type: 'triangle', vol: 0.18 }); tone(1760, 0.16, { type: 'triangle', vol: 0.18, delay: 0.1 }); noiseHit(0.25, 900, 0.12); break;
    case 'hook': tone(300, 0.2, { type: 'triangle', vol: 0.14, slide: 720 }); break;
    case 'click': noiseHit(0.03, 3200, 0.05, 0, 6); break;                     // reel ratchet
    case 'splash': noiseHit(0.4, 650, 0.16, 0, 0.6); break;
    case 'snap': tone(1900, 0.16, { type: 'square', vol: 0.07, slide: 240 }); break;
    case 'miss': tone(392, 0.22, { vol: 0.08, slide: 262 }); break;
    case 'catch': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, { type: 'triangle', vol: 0.13, delay: i * 0.1 })); break;
    case 'coin': tone(1568, 0.1, { type: 'square', vol: 0.05 }); tone(2093, 0.22, { type: 'square', vol: 0.05, delay: 0.08 }); break;
    case 'page': noiseHit(0.16, 2200, 0.05, 0, 1.2); break;
    case 'thunder': break;
  }
}
