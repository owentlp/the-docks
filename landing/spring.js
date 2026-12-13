/* Lightweight physics spring solver & SVG drafting engine
   for Queens Quay East landing interaction variants. */

(function () {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isPreview = () => new URLSearchParams(window.location.search).get('preview') === '1';

  /* ---------- Frame-rate-independent Spring solver ---------- */
  class Spring {
    constructor(opts = {}) {
      this.stiffness = opts.stiffness ?? 240;
      this.damping = opts.damping ?? 28;
      this.mass = opts.mass ?? 1;
      this.precision = opts.precision ?? 0.0005;
      this.value = opts.initial ?? 0;
      this.target = this.value;
      this.velocity = 0;
      this._raf = null;
      this._last = 0;
      this._listeners = new Set();
    }

    onUpdate(fn) {
      this._listeners.add(fn);
      return () => this._listeners.delete(fn);
    }

    _emit() {
      for (const fn of this._listeners) fn(this.value, this.velocity);
    }

    snap(val) {
      this.stop();
      this.value = val;
      this.target = val;
      this.velocity = 0;
      this._emit();
    }

    setTarget(next, opts = {}) {
      if (opts.stiffness !== undefined) this.stiffness = opts.stiffness;
      if (opts.damping !== undefined) this.damping = opts.damping;
      if (opts.mass !== undefined) this.mass = opts.mass;
      if (opts.impulse !== undefined) this.velocity += opts.impulse;

      this.target = next;
      if (prefersReducedMotion()) {
        this.snap(next);
        return;
      }
      if (!this._raf) {
        this._last = performance.now();
        this._raf = requestAnimationFrame(this._tick);
      }
    }

    stop() {
      if (this._raf) {
        cancelAnimationFrame(this._raf);
        this._raf = null;
      }
    }

    _tick = (now) => {
      // Cap dt at 40ms to prevent explosions after tab switches
      let dt = Math.min((now - this._last) / 1000, 0.04);
      this._last = now;

      // Sub-step at <= 1/240s for rock-solid numerical stability at any stiffness/refresh rate
      const maxStep = 1 / 240;
      while (dt > 0) {
        const h = Math.min(dt, maxStep);
        const force = -this.stiffness * (this.value - this.target);
        const damper = -this.damping * this.velocity;
        const accel = (force + damper) / this.mass;
        this.velocity += accel * h;
        this.value += this.velocity * h;
        dt -= h;
      }

      const settled =
        Math.abs(this.value - this.target) < this.precision &&
        Math.abs(this.velocity) < this.precision * 4;

      if (settled) {
        this.value = this.target;
        this.velocity = 0;
        this._raf = null;
        this._emit();
        return;
      }

      this._emit();
      this._raf = requestAnimationFrame(this._tick);
    };
  }

  /* ---------- Easing curves ---------- */
  const ease = {
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    outQuint: (t) => 1 - Math.pow(1 - t, 5),
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    outQuart: (t) => 1 - Math.pow(1 - t, 4),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    clamp: (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    remap: (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a))),
  };

  /* ---------- Prepare SVG strokes for line-draw animation ---------- */
  function measureLength(el) {
    if (typeof el.getTotalLength === 'function') {
      try {
        const len = el.getTotalLength();
        if (Number.isFinite(len) && len > 0) return len;
      } catch (_) {}
    }
    const tag = el.tagName.toLowerCase();
    if (tag === 'line') {
      const x1 = parseFloat(el.getAttribute('x1') || 0);
      const y1 = parseFloat(el.getAttribute('y1') || 0);
      const x2 = parseFloat(el.getAttribute('x2') || 0);
      const y2 = parseFloat(el.getAttribute('y2') || 0);
      return Math.hypot(x2 - x1, y2 - y1);
    }
    if (tag === 'rect') {
      const w = parseFloat(el.getAttribute('width') || 0);
      const h = parseFloat(el.getAttribute('height') || 0);
      return 2 * (w + h);
    }
    return 100;
  }

  function measureCenter(el) {
    try {
      const b = el.getBBox();
      return { cx: b.x + b.width / 2, cy: b.y + b.height / 2, x: b.x, y: b.y, w: b.width, h: b.height };
    } catch (_) {
      return { cx: 864, cy: 400, x: 0, y: 0, w: 0, h: 0 };
    }
  }

  function prepareStrokes(svg) {
    const items = [];
    const groups = svg.querySelectorAll('g[data-layer]');
    let index = 0;

    groups.forEach((group) => {
      const layer = group.getAttribute('data-layer');
      const children = group.querySelectorAll('path, line, rect');
      children.forEach((el, layerIndex) => {
        const isDatum = el.classList.contains('lw-datum');
        const len = measureLength(el);
        const box = measureCenter(el);
        const item = {
          el,
          layer,
          layerIndex,
          layerCount: children.length,
          index: index++,
          len,
          isDatum,
          weight: el.classList.contains('lw-heavy')
            ? 'heavy'
            : el.classList.contains('lw-mid')
            ? 'mid'
            : 'fine',
          ...box,
        };
        items.push(item);
      });
    });

    resetStrokes(items, false);
    return items;
  }

  function resetStrokes(items, showAll = false) {
    for (const s of items) {
      if (s.isDatum) {
        s.el.style.opacity = showAll ? '1' : '0';
      } else {
        const pad = s.len + 2;
        s.el.style.strokeDasharray = `${pad}`;
        s.el.style.strokeDashoffset = showAll ? '0' : `${pad}`;
        s.el.style.opacity = showAll ? '1' : '0';
      }
    }
  }

  /* ---------- Measure natural total duration of a sketch schedule ---------- */
  function measureSketchDuration(items, scheduleFn) {
    let maxEnd = 1;
    for (const s of items) {
      const cfg = scheduleFn(s) || { delay: 0, duration: 300 };
      const end = Math.max(0, cfg.delay || 0) + Math.max(40, cfg.duration || 260);
      if (end > maxEnd) maxEnd = end;
    }
    return Math.round(maxEnd);
  }

  /* ---------- Run stroke choreography ----------
     scheduleFn(stroke) returns { delay (ms), duration (ms), ease?, direction? (1 or -1) }
     callbacks: { targetDurationMs?, onProgress, onComplete, onFrame }
     Returns a cancel() function. */
  function runSketch(items, scheduleFn, callbacks = {}) {
    const { targetDurationMs, onProgress, onComplete, onFrame } = callbacks;
    if (prefersReducedMotion()) {
      resetStrokes(items, true);
      if (onProgress) onProgress(1, 0);
      if (onComplete) onComplete();
      return () => {};
    }

    const rawPlan = items.map((s) => {
      const cfg = scheduleFn(s) || { delay: 0, duration: 300 };
      return {
        s,
        delay: Math.max(0, cfg.delay || 0),
        duration: Math.max(40, cfg.duration || 260),
        easeFn: cfg.ease || ease.outCubic,
        dir: cfg.direction ?? 1,
        spark: !!cfg.spark,
      };
    });

    const baseTotalMs = rawPlan.reduce((m, p) => Math.max(m, p.delay + p.duration), 1);
    const scale = targetDurationMs && targetDurationMs > 0 ? targetDurationMs / baseTotalMs : 1;
    const plan = rawPlan.map((p) => ({
      ...p,
      delay: p.delay * scale,
      duration: Math.max(30, p.duration * scale),
    }));
    const totalMs = baseTotalMs * scale;
    resetStrokes(items, false);

    let rafId = null;
    let start = null;
    let cancelled = false;

    function frame(now) {
      if (cancelled) return;
      if (start === null) start = now;
      const elapsed = now - start;
      const activeSparks = [];

      for (const p of plan) {
        const s = p.s;
        if (elapsed < p.delay) continue;
        const raw = Math.min(1, (elapsed - p.delay) / p.duration);
        const t = p.easeFn(raw);

        if (s.isDatum) {
          s.el.style.opacity = `${t}`;
        } else {
          const pad = s.len + 2;
          const offset = p.dir < 0 ? -(pad * (1 - t)) : pad * (1 - t);
          s.el.style.opacity = raw > 0 ? '1' : '0';
          s.el.style.strokeDashoffset = `${offset}`;
          if (p.spark && raw > 0.02 && raw < 0.98 && typeof s.el.getPointAtLength === 'function') {
            try {
              const dist = p.dir < 0 ? s.len * (1 - t) : s.len * t;
              const pt = s.el.getPointAtLength(dist);
              activeSparks.push(pt);
            } catch (_) {}
          }
        }
      }

      const progress = Math.min(1, elapsed / totalMs);
      if (onFrame) onFrame(progress, elapsed, activeSparks);
      if (onProgress) onProgress(progress, elapsed);

      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(frame);
      } else {
        // Ensure crisp completion
        for (const p of plan) {
          if (p.s.isDatum) {
            p.s.el.style.opacity = '1';
          } else {
            p.s.el.style.strokeDashoffset = '0';
            p.s.el.style.opacity = '1';
          }
        }
        if (onFrame) onFrame(1, totalMs, []);
        if (onComplete) onComplete();
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }

  /* ---------- HUD & preview boilerplate ---------- */
  function setupCommon({ onReplay, onToggleSheet, isSheetOpen }) {
    if (isPreview()) {
      document.body.classList.add('is-preview');
    }

    const replayBtn = document.querySelector('[data-action="replay"]');
    const toggleBtn = document.querySelector('[data-action="toggle-sheet"]');

    if (replayBtn && onReplay) {
      replayBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'instant' });
        onReplay();
      });
    }

    if (toggleBtn && onToggleSheet) {
      toggleBtn.addEventListener('click', () => {
        onToggleSheet();
      });
    }

    // Keyboard shortcut: R to replay
    window.addEventListener('keydown', (e) => {
      if (e.key === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        if (onReplay) onReplay();
      }
    });

    return {
      updateToggleLabel(open) {
        if (!toggleBtn) return;
        toggleBtn.textContent = open ? 'Lower sheet' : 'Raise sheet';
      },
    };
  }

  /* ---------- Timing sliders injected cleanly into the HUD ---------- */
  function mountTimingControls({ sketchMinMs, fadeMinMs, sketchDefaultMs, fadeDefaultMs, maxMs = 5000, onApply }) {
    const initialSketchMs = Math.min(maxMs, Math.max(sketchMinMs, sketchDefaultMs ?? sketchMinMs));
    const initialFadeMs = Math.min(maxMs, Math.max(fadeMinMs, fadeDefaultMs ?? fadeMinMs));
    const state = {
      sketchMs: initialSketchMs,
      fadeMs: initialFadeMs,
    };

    if (isPreview()) {
      return state;
    }

    const hud = document.querySelector('.hud');
    if (!hud) return state;

    const minSketchSec = Number((sketchMinMs / 1000).toFixed(2));
    const minFadeSec = Number((fadeMinMs / 1000).toFixed(2));
    const initSketchSec = Number((initialSketchMs / 1000).toFixed(2));
    const initFadeSec = Number((initialFadeMs / 1000).toFixed(2));
    const maxSec = Number((maxMs / 1000).toFixed(2));

    const wrap = document.createElement('div');
    wrap.className = 'hud-timing';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Animation timing controls');
    wrap.innerHTML = `
      <label class="hud-slider-field">
        <span class="hud-slider-label">Draw</span>
        <input class="hud-range" type="range" data-timing="sketch" min="${minSketchSec}" max="${maxSec}" step="0.01" value="${initSketchSec}" aria-label="Line drawing duration in seconds">
        <span class="hud-slider-value" data-value="sketch">${initSketchSec.toFixed(2)}s</span>
      </label>
      <span class="hud-divider" aria-hidden="true"></span>
      <label class="hud-slider-field">
        <span class="hud-slider-label">Fade</span>
        <input class="hud-range" type="range" data-timing="fade" min="${minFadeSec}" max="${maxSec}" step="0.01" value="${initFadeSec}" aria-label="Render fade-in duration in seconds">
        <span class="hud-slider-value" data-value="fade">${initFadeSec.toFixed(2)}s</span>
      </label>
    `;

    // Insert cleanly between the left title pill group and the right action buttons
    const groups = hud.querySelectorAll('.hud-group');
    if (groups.length >= 2) {
      hud.insertBefore(wrap, groups[groups.length - 1]);
    } else {
      hud.appendChild(wrap);
    }

    const sketchInput = wrap.querySelector('[data-timing="sketch"]');
    const fadeInput = wrap.querySelector('[data-timing="fade"]');
    const sketchOut = wrap.querySelector('[data-value="sketch"]');
    const fadeOut = wrap.querySelector('[data-value="fade"]');

    function syncTrackFill(input) {
      const min = parseFloat(input.min);
      const max = parseFloat(input.max);
      const val = parseFloat(input.value);
      const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
      input.style.setProperty('--pct', `${pct.toFixed(2)}%`);
    }

    syncTrackFill(sketchInput);
    syncTrackFill(fadeInput);

    sketchInput.addEventListener('input', () => {
      const sec = parseFloat(sketchInput.value);
      state.sketchMs = Math.round(sec * 1000);
      sketchOut.textContent = `${sec.toFixed(2)}s`;
      syncTrackFill(sketchInput);
    });

    fadeInput.addEventListener('input', () => {
      const sec = parseFloat(fadeInput.value);
      state.fadeMs = Math.round(sec * 1000);
      fadeOut.textContent = `${sec.toFixed(2)}s`;
      syncTrackFill(fadeInput);
    });

    const triggerReplay = () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (onApply) onApply(state);
    };

    sketchInput.addEventListener('change', triggerReplay);
    fadeInput.addEventListener('change', triggerReplay);

    return state;
  }

  window.QQESpring = {
    Spring,
    ease,
    prefersReducedMotion,
    isPreview,
    prepareStrokes,
    resetStrokes,
    measureSketchDuration,
    runSketch,
    setupCommon,
    mountTimingControls,
  };
})();
