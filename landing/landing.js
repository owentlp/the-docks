/* Landing intro. All timings are in TIMING, in seconds. */
(() => {
  'use strict';

  const TIMING = {
    draw: 2.75,          // line drawing
    fade: 1.30,          // render fade
    wait: -0.80,         // sheet start, relative to the end of the render fade
    rise: 0.85,          // sheet rise
    titleDelay: 0.50,    // after the rise starts
    titleTime: 1.10,
    textDelay: 0.35,     // after the title starts
    textTime: 1.20,
    headerDelay: 0.60,   // after the sheet arrives
    headerTime: 0.60,
    headerDrop: 24,      // px
  };
  const INTENSITY = 0.15; // how springy the sheet is, 0 to 1

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  // The intro plays once per visit (this browser tab). After that the home page arrives finished.
  const SEEN = 'docks-intro-seen';
  let seen = false;
  try { seen = sessionStorage.getItem(SEEN) === '1'; } catch {}
  let snap = false;   // true while the finished page is being put in place
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const outCubic = (t) => 1 - (1 - t) ** 3;
  const outQuart = (t) => 1 - (1 - t) ** 4;
  const outQuint = (t) => 1 - (1 - t) ** 5;

  function bezier(x1, y1, x2, y2) {
    const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
    return (x) => {
      let lo = 0, hi = 1;
      for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (at(x1, x2, m) < x) lo = m; else hi = m; }
      return at(y1, y2, lo);
    };
  }
  const soft = bezier(0.33, 0, 0.2, 1);
  const spring = bezier(mix(0.5, 0.2, INTENSITY), mix(0, 0.75, INTENSITY), mix(0.3, 0.25, INTENSITY),
                        1 + Math.max(0, INTENSITY - 0.6) * 0.45);

  /* A value that eases to a target from wherever it is, so it can be reversed mid-way */
  function track(apply) {
    let value = 0, raf = 0, timer = 0;
    return (target, seconds, curve, delay = 0) => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      if (still.matches || snap) { value = target; apply(value); return; }
      timer = setTimeout(() => {
        const from = value;
        let start = null;
        raf = requestAnimationFrame(function step(now) {
          start ??= now;
          const p = Math.min(1, (now - start) / (seconds * 1000));
          value = from + (target - from) * (p < 1 ? curve(p) : 1);
          apply(value);
          if (p < 1) raf = requestAnimationFrame(step);
        });
      }, delay * 1000);
    };
  }

  /* Order the lines are drawn in: [delay, duration, easing] before scaling to TIMING.draw */
  function plan(layer, i, box) {
    const cx = box.x + box.width / 2;
    switch (layer) {
      case 'datum': return [0, 180];
      case 'frame': return [35 + i * 18, 340, outQuart];
      case 'castings': return [200 + i * 10, 220];
      case 'awning': return [260 + i * 10, 260, outQuart];
      case 'window': return [370 + i * 18, 240];
      case 'counter': return [460 + i * 24, 240, outQuart];
      case 'interior': return [520 + i * 22, 220];
      case 'corrugation': return [390 + clamp((cx - 105) / 1381) * 490, 230];
      case 'deck': return [690 + (Math.abs(cx - 796) / 760) * 250, 220];
      default: return [200, 240];
    }
  }

  function prepare(svg) {
    const strokes = [];
    svg.querySelectorAll('g[data-layer]').forEach((group) => {
      group.querySelectorAll('path, line, rect').forEach((el, i) => {
        const [delay, duration, ease = outCubic] = plan(group.dataset.layer, i, el.getBBox());
        const datum = el.classList.contains('landing-lw-datum');   // dashed guide: fades rather than draws
        const length = (el.getTotalLength() || 100) + 2;
        if (!datum) el.style.strokeDasharray = el.style.strokeDashoffset = `${length}`;
        el.style.opacity = '0';
        strokes.push({ el, delay, duration, ease, datum, length });
      });
    });
    const total = Math.max(...strokes.map((s) => s.delay + s.duration));
    const scale = (TIMING.draw * 1000) / total;
    for (const s of strokes) { s.delay *= scale; s.duration *= scale; }
    return strokes;
  }

  function init(section) {
    const $ = (name) => section.querySelector(`.landing-${name}`);
    const art = $('art'), sketch = $('sketch'), render = $('render'), photo = $('photo');
    const sheet = $('sheet'), title = $('title'), text = $('more');
    const header = document.querySelector('body > .header');   // the site's own header, over the landing

    sketch.innerHTML = window.LANDING_SKETCH;
    const svg = sketch.querySelector('svg');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    const strokes = prepare(svg);

    const words = (el) => (v) => {
      el.style.opacity = clamp(v);
      el.style.transform = `translate3d(0, ${(1 - v) * (4 + INTENSITY * 16)}px, 0)`;
    };
    const sheetTo = track((v) => {
      sheet.style.transform = `translate3d(0, ${(1 - v) * 102}%, 0)`;
      art.style.transform = `translate3d(0, ${-18 * v}px, 0)`;
    });
    const titleTo = track(words(title)), textTo = track(words(text));
    const headerTo = track((v) => {
      header.style.opacity = v;
      header.style.visibility = v > 0 ? 'visible' : 'hidden';
      header.style.transform = `translate3d(0, ${(v - 1) * TIMING.headerDrop}px, 0)`;
    });

    header.style.opacity = '0';
    header.style.visibility = 'hidden';
    header.classList.remove('landing-pending');

    let open = false, auto = 0;
    function setOpen(next) {
      clearTimeout(auto);
      if (open === next) return;
      open = next;
      if (open) {
        sheetTo(1, TIMING.rise, spring);
        titleTo(1, TIMING.titleTime, soft, TIMING.titleDelay);
        textTo(1, TIMING.textTime, soft, TIMING.titleDelay + TIMING.textDelay);
        headerTo(1, TIMING.headerTime, soft, TIMING.rise + TIMING.headerDelay);
      } else {                                     // leaving is quicker than arriving
        titleTo(0, 0.2, soft);
        textTo(0, 0.2, soft);          // the header stays once it has dropped in
        sheetTo(0, TIMING.rise * 0.55, soft, 0.06);
      }
    }

    function setRender(raw) {
      const t = outQuint(raw);
      render.style.opacity = t;
      render.style.transform = `scale(${mix(1.012, 1, t)})`;
      sketch.style.opacity = 1 - outCubic(clamp((raw - 0.2) / 0.72));
    }

    function play() {
      try { sessionStorage.setItem(SEEN, '1'); } catch {}
      if (still.matches || seen) {
        snap = seen;
        setRender(1);
        for (const s of strokes) { s.el.style.opacity = '1'; s.el.style.strokeDashoffset = '0'; }
        setOpen(true);
        snap = false;     // raising and lowering the sheet by scrolling still animates
        return;
      }
      const drawMs = TIMING.draw * 1000, fadeMs = TIMING.fade * 1000;
      const fadeAt = drawMs * Math.max(0.8, 1 - 240 / drawMs);     // the render starts as the last lines land
      auto = setTimeout(() => setOpen(true), Math.max(0, fadeAt + fadeMs + TIMING.wait * 1000));
      let start = null;
      requestAnimationFrame(function step(now) {
        start ??= now;
        const elapsed = now - start;
        for (const s of strokes) {
          const raw = clamp((elapsed - s.delay) / s.duration);
          if (raw <= 0) continue;
          s.el.style.opacity = s.datum ? s.ease(raw) : '1';
          if (!s.datum) s.el.style.strokeDashoffset = `${s.length * (1 - s.ease(raw))}`;
        }
        if (elapsed >= fadeAt) setRender(clamp((elapsed - fadeAt) / fadeMs));
        if (elapsed < Math.max(drawMs, fadeAt + fadeMs)) requestAnimationFrame(step);
      });
    }

    /* Scroll, swipe or arrow keys raise and lower the sheet, only while the landing is at the top.
       A push that moves the sheet is used up by it, so the page does not also scroll. */
    const atTop = () => section.getBoundingClientRect().top > -2;
    let last = 0, used = false, startedAtTop = false;
    section.addEventListener('wheel', (e) => {
      const fresh = e.timeStamp - last > 200;
      last = e.timeStamp;
      if (fresh) { used = false; startedAtTop = atTop(); }
      if (startedAtTop && atTop() && Math.abs(e.deltaY) > 8) {
        const down = e.deltaY > 0;
        if (down !== open) { setOpen(down); used = true; }
      }
      if (used) e.preventDefault();   // shared/scroll.js then leaves the page where it is
    }, { passive: false });
    let touchY = null;
    section.addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
    section.addEventListener('touchmove', (e) => {
      const d = touchY - e.touches[0].clientY;
      if (atTop() && Math.abs(d) > 30) setOpen(d > 0);
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      const way = e.key === 'ArrowDown' || e.key === 'PageDown' ? true : e.key === 'ArrowUp' || e.key === 'PageUp' ? false : null;
      if (way === null || !atTop() || way === open) return;
      e.preventDefault();
      setOpen(way);
    });
    // left the landing some other way (scrollbar, section marks, a link): the header must be there
    addEventListener('scroll', () => { if (!atTop() && !open) setOpen(true); }, { passive: true });

    // Wait for the render to load, so it never pops in half way through its fade. A finished page is
    // put in place at once, so the page transition never wipes in a blank one.
    if (seen) play();
    else photo.decode().catch(() => {}).then(play);
  }

  document.querySelectorAll('section.landing').forEach(init);
})();
