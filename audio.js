/* SFX: every sound is SYNTHESISED with the Web Audio API — no audio files needed. Muted by default. */
const SFX = (() => {
  let ctx, master, nbuf, on = false, beat = null;
  const init = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // ambient drone: two detuned saws -> slowly moving low-pass filter
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240;
    const g = ctx.createGain(); g.gain.value = .07; f.connect(g); g.connect(master);
    [55, 55.5, 110].forEach((hz, i) => { const o = ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'sine'; o.frequency.value = hz; o.connect(f); o.start(); });
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .09; lg.gain.value = 110; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  };
  const env = (g, t, a, peak, dur) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.001, t + dur); };
  const noise = (type, f0, f1, t, dur, peak, a = .01) => {
    const s = ctx.createBufferSource(); s.buffer = nbuf; const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, a, peak, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur);
  };
  const osc = (type, f0, f1, t, dur, peak, a = .02) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, a, peak, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur);
  };
  const lib = {
    charge: t => { osc('sawtooth', 90, 700, t, .7, .22, .5); noise('bandpass', 200, 2500, t, .7, .15, .5); },
    clash:  t => { noise('lowpass', 5000, 150, t, 1.3, .7); osc('sine', 130, 32, t, 1, .8, .005); },
    zap:    t => { for (let i = 0; i < 4; i++) noise('highpass', 2500, 3500, t + i * .07, .05, .35, .002); },
    whoosh: t => noise('bandpass', 300, 3200, t, .8, .35, .3),
    select: t => { osc('triangle', 440, 880, t, .18, .25); osc('sine', 880, 1320, t + .05, .25, .15); },
    transform: t => { osc('sawtooth', 60, 500, t, 1.2, .25, .9); noise('highpass', 800, 5000, t, 1.2, .2, .9); }
  };
  return {
    get on() { return on; },
    toggle() {
      if (!ctx) init(); ctx.resume(); on = !on;
      master.gain.cancelScheduledValues(ctx.currentTime); master.gain.linearRampToValueAtTime(on ? .8 : 0, ctx.currentTime + .4);
      clearInterval(beat);
      if (on) { beat = setInterval(() => osc('sine', 75, 38, ctx.currentTime, .35, .5, .005), 2400); this.play('select'); }
      return on;
    },
    play(name) { if (on && lib[name]) lib[name](ctx.currentTime); }
  };
})();
