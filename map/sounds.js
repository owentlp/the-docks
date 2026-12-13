/* Map sounds, synthesised in code so there are no audio files.
   The map uses `knock` on hover and `trill` on press:
   HoverSound.play(name, pitch) sounds one. */
(function () {
  const TAU = Math.PI * 2;
  const noise = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 1073741823.5 - 1; };

  /* a sine gliding from f0 to f1, with a short attack and an exponential tail */
  function chirp(out, rate, { at = 0, f0, f1, glide, attack = .002, decay, level = 1, second = 0 }) {
    let phase = 0;
    for (let i = Math.round(at * rate), n = 0; i < out.length; i++, n++) {
      const t = n / rate, f = f0 * Math.pow(f1 / f0, Math.min(t / glide, 1));
      phase += TAU * f / rate;
      const env = Math.min(t / attack, 1) * Math.exp(-t / decay);
      out[i] += (Math.sin(phase) + second * Math.sin(phase * 2)) * env * level;
    }
  }

  /* a run of water-drop notes: [seconds, Hz, tail, loudness], with optional quiet echoes */
  const chime = (notes, echoes = []) => (out, rate, p) =>
    [[0, 1], ...echoes].forEach(([delay, quieter]) => notes.forEach(([at, f, decay, level]) =>
      chirp(out, rate, { at: at + delay, f0: f * (1 - .45 * (delay === 0)) * p, f1: f * p, glide: .028, attack: .004, decay, level: level * quieter })));

  const VOICES = {
    /* a lip pop: low, quick upward flick */
    pop: { length: .08, gain: .32, make(out, rate, p) {
      chirp(out, rate, { f0: 210 * p, f1: 620 * p, glide: .035, decay: .016 });
    } },
    /* a small electronic blip: two flat notes, the second higher */
    blip: { length: .07, gain: .16, make(out, rate, p) {
      chirp(out, rate, { f0: 880 * p, f1: 880 * p, glide: 1, decay: .012, second: .25 });
      chirp(out, rate, { at: .022, f0: 1320 * p, f1: 1320 * p, glide: 1, decay: .010, level: .7, second: .25 });
    } },
    /* a single water drop: a rising "bloop" with a faint echo of itself */
    drop: { length: .16, gain: .24, make(out, rate, p) {
      chirp(out, rate, { f0: 480 * p, f1: 1500 * p, glide: .07, attack: .006, decay: .028 });
      chirp(out, rate, { at: .065, f0: 900 * p, f1: 2000 * p, glide: .04, attack: .004, decay: .012, level: .22 });
    } },
    /* a sploosh: a wash of noise that darkens as it falls, then three bubbles */
    sploosh: { length: .34, gain: .3, make(out, rate, p) {
      const rand = noise();
      let low = 0, lower = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / rate, cut = 3600 * p * Math.pow(.09, Math.min(t / .22, 1));
        const k = 1 - Math.exp(-TAU * cut / rate);
        low += k * (rand() - low);
        lower += .03 * (low - lower);                    // drops the rumble
        out[i] = (low - lower) * Math.min(t / .012, 1) * Math.exp(-t / .07) * 1.8;
      }
      [[.07, 380, .30], [.125, 520, .22], [.18, 450, .14]].forEach(([at, f, level]) =>
        chirp(out, rate, { at, f0: f * p, f1: f * 2.1 * p, glide: .035, attack: .004, decay: .014, level }));
    } },
    /* a wooden knock: dull, dry, closest to the site's switch sounds */
    knock: { length: .06, gain: .42, make(out, rate, p) {
      const rand = noise();
      chirp(out, rate, { f0: 330 * p, f1: 240 * p, glide: .02, attack: .001, decay: .009 });
      chirp(out, rate, { f0: 870 * p, f1: 820 * p, glide: .02, attack: .001, decay: .004, level: .35 });
      for (let i = 0; i < rate * .004; i++) out[i] += rand() * Math.exp(-i / rate / .0008) * .3;
    } },
    /* the press chime: the water drop run quickly up a major chord */
    trill: { length: .36, gain: .24, make(out, rate, p) {
      [[0, 1047, .016, .6], [.045, 1319, .016, .7], [.09, 1568, .018, .8], [.135, 2093, .055, 1]]
        .forEach(([at, f, decay, level]) =>
          chirp(out, rate, { at, f0: f * .55 * p, f1: f * p, glide: .028, attack: .004, decay, level }));
    } },

    /* press chimes to compare with the trill */
    /* two notes a fifth apart, left room to breathe, with a soft echo */
    open: { length: .8, gain: .22, make: chime([[0, 784, .07, .8], [.13, 1175, .12, 1]], [[.19, .2], [.38, .06]]) },
    /* `open` in halves, for pressing down and letting go */
    openDown: { length: .6, gain: .18, make: chime([[0, 784, .07, 1]], [[.19, .2], [.38, .06]]) },
    openUp: { length: .7, gain: .22, make: chime([[0, 1175, .12, 1]], [[.19, .2], [.38, .06]]) },
    /* three bouncing steps up */
    skip: { length: .34, gain: .24, make: chime([[0, 1047, .022, .7], [.075, 1319, .022, .8], [.15, 1568, .06, 1]]) },
    /* a true trill: two neighbours flickering, then landing above */
    flutter: { length: .4, gain: .23, make: chime([[0, 1319, .012, .6], [.038, 1568, .012, .65], [.076, 1319, .012, .7], [.114, 1568, .012, .8], [.152, 2093, .055, 1]]) },
    /* a high, light scatter up a five-note scale */
    sparkle: { length: .5, gain: .18, make: chime([[0, 1568, .014, .6], [.032, 1760, .014, .65], [.064, 2093, .016, .7], [.096, 2349, .018, .8], [.128, 3136, .07, 1]], [[.11, .18]]) },
    /* a wide chord rolled from low to high */
    bloom: { length: .75, gain: .22, make: chime([[0, 523, .09, .9], [.07, 784, .1, .8], [.14, 1319, .14, 1]], [[.22, .12]]) }
  };

  /* samples for one voice, scaled to its own loudness and faded to silence */
  function render(name, rate, pitch = 1) {
    const v = VOICES[name], out = new Float32Array(Math.ceil(rate * v.length));
    v.make(out, rate, pitch);
    const peak = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const fade = Math.round(rate * .008);
    return out.map((x, i) => x / peak * v.gain * Math.min((out.length - 1 - i) / fade, 1));
  }

  let ctx;
  const cache = {};

  /* browsers keep audio off until the page has been clicked, tapped or typed on */
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx ||= new Audio({ latencyHint: 'interactive' });
    if (ctx.state !== 'running') ctx.resume();
  }

  const last = {};

  function play(name, pitch = 1) {
    if (!ctx || ctx.state === 'running' && ctx.currentTime - last[name] < .05) return;
    last[name] = ctx.currentTime;
    const key = name + pitch;
    if (!cache[key]) {
      const data = render(name, ctx.sampleRate, pitch);
      cache[key] = ctx.createBuffer(1, data.length, ctx.sampleRate);
      cache[key].copyToChannel(data, 0);
    }
    const src = ctx.createBufferSource();
    src.buffer = cache[key];
    src.connect(ctx.destination);
    src.start();
  }

  const api = { names: Object.keys(VOICES), render, unlock, play };
  if (typeof module !== 'undefined') module.exports = api;
  else window.HoverSound = api;
})();
