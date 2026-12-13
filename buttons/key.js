/* Key: press travel and switch sound for .key elements. Include once per page.
   A button with aria-pressed latches. Anything else springs straight back. */
(() => {
  // [time in seconds, loudness, pitch multiplier]
  const STROKES = {
    down:    [[0, .55, .8]],
    latch:   [[0, 1, 1.15], [.006, .45, .9]],
    release: [[0, .7, 1], [.009, .5, 1.3]],
  };
  const SNAP = { f: 3000, q: .8, tau: .0011 };   // centre Hz, sharpness, decay seconds

  let ctx;
  const cache = {};

  function synth(stroke) {
    const rate = ctx.sampleRate;
    const out = new Float32Array(Math.ceil(rate * .03));
    let seed = 7;
    const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;

    for (const [at, level, pitch] of STROKES[stroke]) {
      const w = 2 * Math.PI * SNAP.f * pitch / rate, alpha = Math.sin(w) / (2 * SNAP.q);
      const b0 = alpha / (1 + alpha), a1 = -2 * Math.cos(w) / (1 + alpha), a2 = (1 - alpha) / (1 + alpha);
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = Math.round(at * rate), n = 0; i < out.length; i++, n++) {
        const x = noise() * Math.exp(-n / rate / SNAP.tau);
        const y = b0 * (x - x2) - a1 * y1 - a2 * y2;   // band-pass
        x2 = x1; x1 = x; y2 = y1; y1 = y;
        out[i] += y * level;
      }
    }
    const loudest = Math.max(...STROKES[stroke].map(h => h[1]));
    const peak = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const buf = ctx.createBuffer(1, out.length, rate);
    buf.copyToChannel(out.map(x => x / peak * loudest * .8), 0);
    return buf;
  }

  function play(stroke) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx ||= new Audio({ latencyHint: "interactive" });
    if (ctx.state !== "running") ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = cache[stroke] ||= synth(stroke);
    src.connect(ctx.destination);
    src.start();
  }

  // Listeners sit on the document, so keys added to the page later work too.
  let held = null;
  const keyFrom = e => {
    const key = e.target.closest?.(".key");
    return key && !key.disabled ? key : null;
  };
  const press = key => {
    if (!key || held) return;
    held = key;
    key.classList.add("is-down");
    play("down");
  };
  const lift = () => {
    held?.classList.remove("is-down");
    held = null;
  };
  // links activate with Enter only; buttons with Enter or Space
  const activates = (e, key) => e.key === "Enter" || (e.key === " " && key.tagName !== "A");

  document.addEventListener("pointerdown", e => { if (e.button === 0) press(keyFrom(e)); });
  document.addEventListener("pointerup", lift);
  document.addEventListener("pointercancel", lift);
  document.addEventListener("pointerout", e => { if (held && !held.contains(e.relatedTarget)) lift(); });
  document.addEventListener("keydown", e => {
    const key = keyFrom(e);
    if (!key || !activates(e, key)) return;
    if (e.repeat) e.preventDefault();   // holding Enter must not flutter the latch
    else press(key);
  });
  document.addEventListener("keyup", lift);
  window.addEventListener("blur", lift);

  // The browser's own click covers mouse, touch, keyboard and assistive tech.
  document.addEventListener("click", e => {
    const key = keyFrom(e);
    if (!key) return;
    if (!key.hasAttribute("aria-pressed")) return play("release");
    const on = key.getAttribute("aria-pressed") !== "true";
    key.setAttribute("aria-pressed", on);
    play(on ? "latch" : "release");
    key.dispatchEvent(new CustomEvent("latch", { bubbles: true, detail: { on } }));
  });
})();
