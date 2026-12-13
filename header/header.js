/* Header underline: travels between items and swells under the pointer. */
(() => {
  // the chosen settings
  const INTENSITY = .2;   // line thickness and how far it stretches as it travels
  const SPEED = 275;      // ms to settle; also change --header-fade in header.css
  const BULGE = .05;      // swell under the pointer

  const GRACE = 90;       // ms the underline survives after the pointer leaves the menu
  const LINGER = 600;     // ms it stays after a finger lifts
  const DEPTH = 14;       // px of swell at BULGE 1
  const REACH = 30;       // px the swell spreads to each side of the pointer
  const TAPER = 10;       // px over which the swell dies away at the ends

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const omega = 6.6 / (SPEED / 1000);
  const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);

  /* Critically damped spring: keeps its speed when redirected, no bounce. */
  const spring = () => ({ x: 0, v: 0, t: 0 });
  const snap = (s, t) => { s.x = s.t = t; s.v = 0; };
  function step(s, w, dt) {
    const d = s.x - s.t, b = s.v + w * d, e = Math.exp(-w * dt);
    s.x = s.t + (d + b * dt) * e;
    s.v = (s.v - w * b * dt) * e;
    if (Math.abs(s.x - s.t) < .05 && Math.abs(s.v) < 1) snap(s, s.t);
    return s.v !== 0 || s.x !== s.t;
  }

  function init(section) {
    const nav = section.querySelector(".header-nav");
    const links = [...nav.querySelectorAll(".header-link")];
    const svg = name => document.createElementNS("http://www.w3.org/2000/svg", name);
    const mark = nav.appendChild(svg("svg"));
    mark.setAttribute("class", "header-rule");
    mark.setAttribute("aria-hidden", "true");
    const path = mark.appendChild(svg("path"));

    const left = spring(), right = spring();   // the two ends of the underline
    const at = spring(), swell = spring();     // where the bulge is, and how far out (0 to 1)
    let y = 0, goingRight = true;
    let pointer = null;                        // pointer x within the menu; null for keyboard
    let active = null, timer = 0;

    /* ---------- drawing ---------- */

    function draw() {
      const from = left.x, to = Math.max(from + 4, right.x);
      const thick = 1 + 2 * INTENSITY;
      const depth = DEPTH * BULGE * swell.x;
      const inset = Math.min(TAPER, (to - from) / 2);
      const centre = clamp(at.x, from + inset, to - inset);

      // flat along the top, so it never crowds the word; the underside carries the bulge
      let d = `M${from} ${y}H${to}`;
      for (let x = to; ; x = Math.max(from, x - 2)) {
        const off = Math.abs(x - centre) / REACH;
        const bump = off < 1 ? .5 + .5 * Math.cos(Math.PI * off) : 0;
        const end = clamp(Math.min(x - from, to - x) / TAPER, 0, 1);
        d += `L${x} ${y + thick + depth * bump * end * end * (3 - 2 * end)}`;
        if (x === from) break;
      }
      path.setAttribute("d", d + "Z");
    }

    let running = false, last = 0;
    function frame(now) {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const lead = omega * (1 + .6 * INTENSITY), trail = omega / (1 + 1.1 * INTENSITY);
      running = [
        step(left, goingRight ? trail : lead, dt),
        step(right, goingRight ? lead : trail, dt),
        step(at, omega * 1.7, dt),
        step(swell, omega, dt),
      ].some(Boolean);
      draw();
      if (running) requestAnimationFrame(frame);
    }
    function run() {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    }

    /* ---------- states ---------- */

    function aim(jump) {
      const a = links[active].querySelector(".header-label").getBoundingClientRect();
      const b = nav.getBoundingClientRect();
      const from = a.left - b.left, to = a.right - b.left;
      y = a.bottom - b.top + 4;
      if (pointer === null) swell.t = 0;
      else { at.t = pointer; swell.t = 1; }
      if (jump) {
        snap(left, from); snap(right, to);
        snap(at, pointer ?? (from + to) / 2);
        if (pointer === null || reduced.matches) snap(swell, swell.t);
      } else {
        goingRight = from > left.t;
        left.t = from; right.t = to;
      }
      draw();
      run();
    }

    function show(i, instant) {
      clearTimeout(timer);
      const visible = +getComputedStyle(mark).opacity > .05;
      if (!visible) snap(swell, 0);
      nav.classList.toggle("header-is-instant", instant);
      links[active]?.classList.remove("header-is-active");
      links[i].classList.add("header-is-active");
      active = i;
      aim(instant || reduced.matches || !visible);
      nav.classList.add("header-is-on");
    }

    function hide(delay, instant = false) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        nav.classList.toggle("header-is-instant", instant);
        links[active]?.classList.remove("header-is-active");
        nav.classList.remove("header-is-on");
        active = null;
        swell.t = 0;
        run();
      }, delay);
    }

    /* Point at a link: move to it if it is new, otherwise just slide the bulge. */
    function point(i, clientX) {
      pointer = clientX - nav.getBoundingClientRect().left;
      if (i !== active) return show(i, false);
      clearTimeout(timer);
      at.t = pointer; swell.t = 1;
      if (reduced.matches) { snap(at, at.t); snap(swell, 1); draw(); }
      run();
    }

    /* ---------- mouse, touch, keyboard ---------- */

    let finger = null;   // id of the touch or pen now on the menu
    let slid = false;    // that finger moved on to another link

    links.forEach((link, i) => {
      link.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") point(i, e.clientX); });
      link.addEventListener("pointermove", e => { if (e.pointerType === "mouse") point(i, e.clientX); });
      link.addEventListener("pointerdown", e => {
        if (e.pointerType === "mouse") return;
        finger = e.pointerId;
        slid = false;
        point(i, e.clientX);
      });
      link.addEventListener("click", e => {
        // links without a destination yet stay put; a finger that slid away is only looking
        if (link.getAttribute("href") === "#" || (slid && e.detail !== 0)) e.preventDefault();
        slid = false;
      });
      // keyboard moves are never animated, and have no bulge
      link.addEventListener("focus", () => {
        if (!link.matches(":focus-visible")) return;
        pointer = null;
        snap(swell, 0);
        show(i, true);
      });
      link.addEventListener("blur", () => hide(0, true));
    });

    // a finger can slide along the menu: find the link underneath it
    nav.addEventListener("pointermove", e => {
      if (e.pointerId !== finger) return;
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest(".header-link");
      const i = links.indexOf(under);
      if (i < 0) return;
      if (i !== active) slid = true;
      point(i, e.clientX);
    });
    const lift = e => {
      if (e.pointerId !== finger) return;
      finger = null;
      hide(e.type === "pointercancel" ? 0 : LINGER);
    };
    nav.addEventListener("pointerup", lift);
    nav.addEventListener("pointercancel", lift);   // the finger turned into a scroll
    nav.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") hide(GRACE); });

    section.querySelector(".header-brand").addEventListener("click", e => {
      if (e.currentTarget.getAttribute("href") === "#") e.preventDefault();
    });
    addEventListener("resize", () => { if (active !== null) aim(true); });
  }

  document.querySelectorAll("section.header").forEach(init);
})();
