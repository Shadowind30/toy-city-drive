// Sound effects, all made on the spot with Web Audio, so there are no sound files.
const SFX = (() => {
  let ctx, out, hiss, engine, drizzle, muted = false;
  try { muted = localStorage.getItem('toycity:mute') === '1'; } catch {}

  // browsers only allow sound once the player has touched or pressed something
  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const osc = ctx.createOscillator(), low = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc.type = 'sawtooth'; low.type = 'lowpass'; low.frequency.value = 320; gain.gain.value = 0;
    osc.connect(low).connect(gain).connect(out); osc.start();
    engine = { osc, gain };
    // the rain: hiss that never stops, turned up when it is needed
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); drizzle = ctx.createGain(); drizzle.gain.value = 0;
    s.buffer = hiss; s.loop = true; f.type = 'highpass'; f.frequency.value = 1500; s.connect(f).connect(drizzle).connect(out); s.start();
  }
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, unlock, true);
  document.addEventListener('visibilitychange', () => { if (ctx) ctx[document.hidden ? 'suspend' : 'resume'](); });

  function tone(freq, secs, { type = 'square', vol = .15, to = freq, when = 0 } = {}) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + secs);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.setValueAtTime(vol, t + secs * .7); g.gain.linearRampToValueAtTime(0, t + secs);
    o.connect(g).connect(out); o.start(t); o.stop(t + secs + .05);
  }
  function noise(secs, freq, vol, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + secs);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + secs);
  }

  return {
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('toycity:mute', muted ? '1' : '0'); } catch {}
      if (out) out.gain.value = muted ? 0 : .5;
    },
    // speed is 0..1; level 0 means no engine is running
    engine(speed, level = 1) {
      if (!engine) return;
      engine.osc.frequency.setTargetAtTime(45 + speed * 130, ctx.currentTime, .08);
      engine.gain.gain.setTargetAtTime(level * (.05 + speed * .09), ctx.currentTime, .12);
    },
    rain(level) { if (drizzle) drizzle.gain.setTargetAtTime(level * .05, ctx.currentTime, .5); },
    bump(force) { noise(.18, 220, .25 + force * .5); tone(90, .15, { type: 'sine', vol: .3, to: 45 }); },
    nitro() { noise(1.1, 1300, .4); noise(.5, 300, .5); tone(90, .9, { type: 'sawtooth', vol: .12, to: 260 }); },
    door() { noise(.09, 900, .35); tone(180, .08, { type: 'sine', vol: .2 }); },
    step() { noise(.05, 1400, .12); },
    rocket(vol) { tone(420, .8, { type: 'sine', vol: .05 * vol, to: 1500 }); },
    firework(vol) { noise(.7, 90, .8 * vol); noise(.35, 420, .35 * vol); for (const when of [.45, .6, .7, .85, 1]) noise(.07, 2600, .1 * vol, when); },
    whoosh(force) { noise(.9, 700, .12 + force * .2); noise(1.3, 1500, .05 + force * .1, .1); },
    canopy() { noise(.12, 500, .5); noise(.5, 1100, .22, .06); tone(150, .22, { type: 'sine', vol: .2, to: 70 }); },
    splash(force) { noise(.45, 900, .15 + force * .3); noise(.7, 2200, .08 + force * .14, .08); },
    paddle() { noise(.22, 800, .1); },
    horn(kind) {
      if (kind === 'sedan') return this.siren();
      if (kind === 'bus' || kind === 'truck') { for (const f of [185, 233]) tone(f, .7, { type: 'sawtooth', vol: .14 }); return; }
      if (kind === 'scooter' || kind === 'bubble') { for (const when of [0, .16]) tone(740, .1, { vol: .1, when }); return; }
      tone(392, .35, { vol: .12 }); tone(494, .35, { vol: .12 });
    },
    ship() { for (const when of [0, .9]) { tone(110, .7, { type: 'sawtooth', vol: .3, when }); tone(138, .7, { type: 'sawtooth', vol: .2, when }); } noise(3, 500, .12, .4); },
    whistle(vol = 1) { for (const f of [587, 698, 880]) tone(f, .8, { type: 'triangle', vol: .09 * vol, to: f * 1.03 }); noise(.8, 3000, .06 * vol); },
    crane() { for (let i = 0; i < 9; i++) tone(70 + (i % 2) * 8, 1.1, { type: 'sawtooth', vol: .1, when: i * 1.15 }); noise(.15, 600, .4, 1.7); },
    siren() { for (let i = 0; i < 6; i++) tone(i % 2 ? 660 : 880, .36, { type: 'triangle', vol: .12, when: i * .38 }); },
    giggle() { [620, 700, 640, 740, 660, 780].forEach((f, i) => tone(f * .5, .09, { type: 'triangle', vol: .16, to: f * .62, when: i * .12 })); },
    sniff() { tone(170, .42, { type: 'sawtooth', vol: .1, to: 260 }); noise(.4, 700, .12); tone(210, .5, { type: 'sawtooth', vol: .12, to: 390, when: .5 }); noise(.5, 1000, .16, .5); },
    achoo() { noise(.9, 420, .9); noise(.5, 1500, .5); tone(420, .7, { type: 'sawtooth', vol: .22, to: 60 }); tone(300, 1.9, { type: 'sine', vol: .12, to: 1100, when: .15 }); },
    moo() { tone(150, 1.1, { type: 'sawtooth', vol: .12, to: 105 }); tone(300, .9, { type: 'triangle', vol: .08, to: 200 }); for (const when of [1.3, 1.5, 1.8]) tone(900, .09, { type: 'triangle', vol: .08, to: 600, when }); },
    chuff(vol) { noise(.12, 700, .18 * vol); },
    rumble(vol) { noise(1.9, 55, .8 * vol); noise(1.3, 110, .35 * vol, .15); },
    scoop(way) { tone(way < 0 ? 95 : 130, .5, { type: 'sawtooth', vol: .07 }); noise(.45, 420, .3, .35); noise(.35, 220, .35, .6); },
    roar(vol) { noise(1.25, 260, .32 * vol); noise(1.25, 900, .07 * vol); },   // the engines of a rocket, for about a second
    crumble() { noise(.35, 420, .55); noise(.5, 160, .5, .06); for (const when of [.1, .2, .33]) noise(.06, 900, .25, when); },
    skid() { noise(.7, 1900, .22); noise(.5, 2600, .12, .1); },
    bell(vol) { tone(1050, .22, { type: 'triangle', vol: .16 * vol, to: 1030 }); },
    beep(go) { tone(go ? 880 : 440, go ? .7 : .22, { vol: .16 }); },
    fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? .6 : .15, { vol: .13, when: i * .14 })); },
    crack(force) { noise(.09, 1900, .7 * force); tone(900, .07, { type: 'triangle', vol: .3 * force, to: 260 }); },
    swish() { noise(.22, 900, .16); },
    cheer() { noise(1.6, 1100, .3); noise(1.2, 700, .25, .1); [523, 659, 784].forEach((f, i) => tone(f, .25, { type: 'square', vol: .06, when: i * .1 })); },
    note(i) { tone([392, 494, 587, 784, 880, 988][i] || 392, .32, { type: 'triangle', vol: .2 }); },
    snap() { noise(.05, 2600, .4); noise(.06, 1700, .35, .09); },
    chime() { [660, 880, 1320].forEach((f, i) => tone(f, .18, { type: 'sine', vol: .2, when: i * .12 })); },
  };
})();
