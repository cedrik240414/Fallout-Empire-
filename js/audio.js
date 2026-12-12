// ===== Synthetische Soundeffekte (WebAudio) =====
'use strict';
const AUDIO = (() => {
  let ctx = null, master = null, noiseBuf = null, engine = null, rain = null, amb = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Wind-Ambiente
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; const gn = ctx.createGain(); gn.gain.value = 0.05; n.connect(f); f.connect(gn); gn.connect(master); n.start(); amb = { f, gn };
  }
  const now = () => ctx.currentTime;
  function noise(dur, freq, q, vol, type = 'bandpass', vol2 = 0.001, pan = 0) {
    if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(vol, now()); g.gain.exponentialRampToValueAtTime(vol2, now() + dur);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.connect(f); f.connect(g); if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(master); } else g.connect(master); s.start(); s.stop(now() + dur + 0.05);
  }
  function tone(f0, f1, dur, vol, type = 'sine', pan = 0) {
    if (!ctx) return; const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, now()); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), now() + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, now()); g.gain.exponentialRampToValueAtTime(0.001, now() + dur); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; o.connect(g); if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(master); } else g.connect(master); o.start(); o.stop(now() + dur + 0.05);
  }
  const S = {
    shot(id) { const big = { shotgun: 1.4, k98: 1.5, g36: 1.1, ak: 1.2, revolver: 1.2 }[id] || 0.9; noise(0.35 * big, 900, 0.6, 0.9 * big, 'lowpass'); noise(0.08, 3000, 1, 0.5); tone(140, 40, 0.25 * big, 0.6); },
    empty() { tone(1800, 1500, 0.04, 0.15, 'square'); },
    reload() { noise(0.06, 2500, 4, 0.3); setTimeout(() => noise(0.08, 1800, 4, 0.35), 350); },
    swing() { noise(0.18, 600, 1.5, 0.25, 'bandpass'); },
    hit() { noise(0.12, 300, 1, 0.6, 'lowpass'); tone(90, 50, 0.12, 0.4); },
    groan(pan = 0, vol = 0.25) { if (!ctx) return; const o = ctx.createOscillator(); o.type = 'sawtooth'; const b = 70 + Math.random() * 60; o.frequency.setValueAtTime(b, now()); o.frequency.linearRampToValueAtTime(b * 0.7, now() + 0.9); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 300; f.Q.value = 3; const g = ctx.createGain(); g.gain.setValueAtTime(0, now()); g.gain.linearRampToValueAtTime(vol, now() + 0.15); g.gain.exponentialRampToValueAtTime(0.001, now() + 1.0); const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; o.connect(f); f.connect(g); if (p) { p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(master); } else g.connect(master); o.start(); o.stop(now() + 1.1); },
    hurt() { tone(300, 120, 0.25, 0.4, 'square'); noise(0.15, 500, 1, 0.3); },
    step() { noise(0.05, 400 + Math.random() * 200, 2, 0.06); },
    pickup() { tone(600, 900, 0.08, 0.2, 'triangle'); },
    eat() { noise(0.1, 1200, 3, 0.2); setTimeout(() => noise(0.1, 1000, 3, 0.2), 150); },
    drink() { tone(300, 500, 0.15, 0.15); setTimeout(() => tone(320, 520, 0.15, 0.15), 180); },
    search() { noise(0.2, 1500, 2, 0.12); },
    door() { noise(0.25, 300, 2, 0.4); tone(110, 80, 0.2, 0.2, 'triangle'); },
    geiger(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => noise(0.012, 4000, 1, 0.35, 'highpass'), Math.random() * 200); },
    horn() { tone(420, 410, 0.6, 0.35, 'sawtooth'); tone(520, 510, 0.6, 0.25, 'sawtooth'); },
    crash() { noise(0.5, 400, 0.5, 0.9, 'lowpass'); noise(0.3, 3500, 1, 0.4); },
    buy() { tone(880, 1320, 0.12, 0.2, 'triangle'); },
    start() { tone(60, 120, 0.6, 0.4, 'sawtooth'); noise(0.6, 200, 1, 0.3, 'lowpass'); },
    splat() { noise(0.15, 250, 2, 0.4, 'lowpass'); },
  };
  function setEngine(on, rpm = 0) {
    if (!ctx) return;
    if (on && !engine) { const o = ctx.createOscillator(); o.type = 'sawtooth'; const o2 = ctx.createOscillator(); o2.type = 'square'; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const g = ctx.createGain(); g.gain.value = 0.08; o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start(); engine = { o, o2, g }; }
    if (!on && engine) { engine.g.gain.setTargetAtTime(0, now(), 0.1); const e = engine; setTimeout(() => { try { e.o.stop(); e.o2.stop(); } catch (x) { } }, 400); engine = null; }
    if (engine) { engine.o.frequency.setTargetAtTime(35 + rpm * 90, now(), 0.05); engine.o2.frequency.setTargetAtTime(17 + rpm * 45, now(), 0.05); engine.g.gain.setTargetAtTime(0.06 + rpm * 0.06, now(), 0.1); }
  }
  function setRain(v) { if (!ctx) return; if (!rain) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); rain = g; } rain.gain.setTargetAtTime(v * 0.12, now(), 0.5); }
  function setWind(v) { if (amb) amb.gn.gain.setTargetAtTime(0.03 + v * 0.06, now(), 0.5); }
  function setVolume(v) { if (master) master.gain.value = v; }
  return { init, S, setEngine, setRain, setWind, setVolume, tone, noise, get ok() { return !!ctx; } };
})();
