/* Page-held sections. The track is taller than the window and the section is sticky inside it,
   so ordinary page scrolling (wheel, trackpad, keys, touch) moves through the section's steps and
   then carries on. Nothing cancels the browser's own scrolling, so it cannot trap anyone.
   When scrolling stops between two steps the page glides on to the next one.
   A hold is for the first time through only: once every step has been seen it is taken away,
   without anything moving on screen, and the section scrolls by like the rest of the page
   until the next page load.

   ScrollHold.create({ track, section, last, lead, tail, fits, onToggle, onScroll })
     last       index of the last step (the first is 0)
     lead, tail rest before the first step moves and after the last arrives, in steps
     fits()     can this window hold the section?
     onToggle(held, travel)  called by start(), whenever fits() changes and when the hold ends;
                             travel is in steps. It must set the new layout before it returns.

   The same settling gives every page soft stops at its end: see "Footer stops" below. */
(() => {
  "use strict";

  const SETTLE_IDLE_MS = 140;
  const MIN_TRAVEL_PX = 24;
  const KEYS = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  const settlers = [];
  const holds = [];
  let lastInputAt = -1e9;
  ["wheel", "touchstart", "touchmove", "keydown", "click"].forEach((type) =>
    window.addEventListener(type, () => (lastInputAt = performance.now()), { passive: true, capture: true })
  );

  // Takes away every hold that has been seen right through and is now at rest at either end.
  // The page gets shorter by that hold's travel, so the scroll position moves back by the same amount.
  function endSeenHolds() {
    holds.filter((h) => h.due()).forEach((h) => {
      const { top, bottom } = h.measure();
      const y = window.scrollY;
      const back = clamp(y - top, 0, bottom - top);
      const root = document.documentElement;
      root.style.overflowAnchor = "none"; // this does the adjusting, not the browser
      h.end();
      holds.forEach((other) => other.held && other.relayout());
      window.scrollTo({ top: y - back, behavior: "instant" });
      settlers.forEach((one) => one.shift(-back));
      requestAnimationFrame(() => requestAnimationFrame(() => (root.style.overflowAnchor = "")));
    });
  }

  function create({ track, section, last, lead, tail = 0, fits, onToggle, onScroll }) {
    let seenFirst = false;
    let seenLast = false;
    let ended = false;
    const steps = last + lead + tail;

    // scrollY where the hold begins and ends, and where each step rests
    function measure() {
      const top =
        track.getBoundingClientRect().top +
        window.scrollY -
        (parseFloat(getComputedStyle(section).top) || 0);
      const travel = Math.max(1, track.offsetHeight - section.offsetHeight);
      const step = travel / steps;
      const stops = Array.from({ length: last + 1 }, (_, i) => top + (lead + i) * step);
      return { top, bottom: top + travel, stops };
    }
    const hold = settler({
      measure,
      fits: () => !ended && fits(),
      onToggle: (on) => onToggle(on, steps),
      onScroll(from, to) {
        // scrolling the person did, not the browser putting a reloaded page back where it was
        if (performance.now() - lastInputAt < 2500) {
          const m = measure();
          const a = hold.place(Math.min(from, to), m);
          const b = hold.place(Math.max(from, to), m);
          if (a <= 0.5 && b >= -lead) seenFirst = true;
          if (b >= last - 0.5 && a <= last + 1) seenLast = true;
        }
        if (onScroll) onScroll();
      },
    });
    hold.due = () => {
      if (!hold.held || !seenFirst || !seenLast) return false;
      const p = hold.place(window.scrollY, measure());
      return p <= 0.01 || p >= last - 0.01;
    };
    hold.end = () => {
      ended = true;
      hold.refresh();
    };
    hold.relayout = () => onToggle(true, steps);
    holds.push(hold);
    return hold;
  }

  // Watches page scrolling over a run of stops and glides to the next one when scrolling ends
  function settler({ measure, fits, onToggle, onScroll, pageKeys, catchPx = 0 }) {
    let held = false;
    let glideIdx = null; // the step the page is gliding to, if any
    let glideTries = 0;
    let gesture = null; // { y, idx, outside } at the start of the current scroll
    let input = null; // what is moving the page: "wheel", "key" or "touch"
    let inputAt = 0;
    let touching = false;
    let idleTimer = null;
    let lastScrollY = window.scrollY;

    // Where y falls among the stops: 0 at the first, 1 at the second, 1.5 half way to the third
    function place(y, { stops }) {
      let i = 0;
      while (i < stops.length - 2 && y > stops[i + 1]) i++;
      return i + (y - stops[i]) / (stops[i + 1] - stops[i]);
    }

    function pos() {
      const m = measure();
      return clamp(place(window.scrollY, m), 0, m.stops.length - 1);
    }

    function glideTo(idx) {
      const y = Math.round(measure().stops[idx]);
      gesture = null;
      input = null;
      if (Math.abs(y - window.scrollY) < 2) {
        glideIdx = null;
        return;
      }
      glideTries = idx === glideIdx ? glideTries + 1 : 0;
      glideIdx = idx;
      window.scrollTo({ top: y, behavior: still.matches ? "instant" : "smooth" });
      scheduleIdle();
    }

    // The person always wins: any input drops the glide and carries on from there
    function takeOver(kind) {
      if (!held) return;
      input = kind;
      inputAt = performance.now();
      if (glideIdx !== null) {
        gesture = { y: window.scrollY, idx: glideIdx, outside: false };
        glideIdx = null;
      }
      if (gesture) scheduleIdle();
    }

    function scheduleIdle() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(onScrollIdle, SETTLE_IDLE_MS);
    }

    function onScrollIdle() {
      if (touching) return;
      if (input && performance.now() - inputAt < SETTLE_IDLE_MS) {
        scheduleIdle(); // new input has only just arrived, its scrolling is still to come
        return;
      }
      endSeenHolds();
      const g = gesture;
      const by = input;
      gesture = null;
      input = null;
      if (glideIdx !== null) {
        // Arrived, or the browser dropped the glide part way: ask again, twice at most
        if (held && glideTries < 2) glideTo(glideIdx);
        else glideIdx = null;
        return;
      }
      // Scrollbar drags, links and find-in-page are left exactly where they land
      if (!held || !g || !by || still.matches) return;

      const m = measure();
      const last = m.stops.length - 1;
      const y = window.scrollY;
      const p = place(y, m);
      const moved = y - g.y;
      // scrolling that ends just short of the first stop is carried on to it
      if (g.outside && moved > 0 && y < m.stops[0] - 2 && m.stops[0] - y < catchPx) return glideTo(0);
      if (p <= 0.01 || p >= last - 0.01) return; // resting at an end, or past it: the page is free

      let dest = Math.round(p);
      if (g.outside) {
        // Coming down to the footer always rests above it first. Paging must not jump a step.
        if (moved > 0 && p < 1 && (pageKeys || by === "key")) dest = 0;
        if (by === "key" && moved < 0 && p > last - 1) dest = last;
      } else if (moved >= MIN_TRAVEL_PX) {
        dest = Math.max(g.idx + 1, dest);
      } else if (moved <= -MIN_TRAVEL_PX) {
        dest = Math.min(g.idx - 1, dest);
      }
      glideTo(clamp(dest, 0, last));
    }

    function onPageScroll() {
      const y = window.scrollY;
      if (held) {
        // a wheel turned over an embedded viewer scrolls this page without telling it
        if (glideIdx === null && !input && document.querySelector("iframe:hover")) {
          input = "wheel";
          inputAt = performance.now();
        }
        if (glideIdx === null && !gesture) {
          const m = measure();
          gesture = {
            y: lastScrollY,
            idx: clamp(Math.round(place(lastScrollY, m)), 0, m.stops.length - 1),
            outside: lastScrollY < m.top - 1 || lastScrollY > m.bottom + 1,
          };
        }
        scheduleIdle();
        if (onScroll) onScroll(lastScrollY, y);
      }
      lastScrollY = y;
    }

    function refresh(first) {
      const on = fits();
      if (on === held && first !== true) return;
      held = on;
      glideIdx = null;
      gesture = null;
      if (onToggle) onToggle(held);
    }

    function start() {
      refresh(true);
      window.addEventListener("resize", refresh);
      window.addEventListener("scroll", onPageScroll, { passive: true });
      window.addEventListener("wheel", (e) => !e.ctrlKey && takeOver("wheel"), { passive: true });
      window.addEventListener(
        "touchstart",
        () => {
          touching = true;
          takeOver("touch");
        },
        { passive: true }
      );
      ["touchend", "touchcancel"].forEach((type) =>
        window.addEventListener(
          type,
          (e) => {
            touching = e.touches.length > 0;
            if (!touching && gesture) scheduleIdle();
          },
          { passive: true }
        )
      );
      window.addEventListener("keydown", (e) => {
        if (pageKeys && pageTo(e)) return;
        if (KEYS.includes(e.key)) takeOver("key");
      });
    }

    // Page Down, Page Up and space move most of a window at once, which would jump a stop.
    // Where one would, it goes to that stop instead.
    function pageTo(e) {
      const space = e.key === " ";
      const dir =
        e.key === "PageDown" || (space && !e.shiftKey) ? 1 : e.key === "PageUp" || space ? -1 : 0;
      if (!dir || !held || still.matches || e.defaultPrevented) return false;
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      const on = e.target;
      if (on.closest("input, textarea, select, [contenteditable]")) return false;
      if (space && on.closest("a, button, [role=button], [tabindex]")) return false;

      const { stops } = measure();
      const from = glideIdx !== null ? stops[glideIdx] : window.scrollY;
      const page = window.innerHeight * 0.875;
      const idx =
        dir > 0 ? stops.findIndex((y) => y > from + 2) : stops.findLastIndex((y) => y < from - 2);
      if (idx < 0 || Math.abs(stops[idx] - from) > page) return false;
      e.preventDefault();
      glideTo(idx);
      return true;
    }

    const self = {
      start,
      place,
      // the page was made shorter above this point: keep what was measured before it in step
      shift(by) {
        lastScrollY += by;
        if (gesture) gesture.y += by;
      },
      refresh,
      measure,
      pos,
      glideTo,
      get held() {
        return held;
      },
      get gliding() {
        return glideIdx;
      },
    };
    settlers.push(self);
    return self;
  }

  window.ScrollHold = { create };

  /* ---------- Footer stops ----------
     The page comes to rest at its end: just above the footer, at the footer's mid point, with all of
     the footer's top set of info in view (name and link columns), and at the very bottom. Stops that
     fall close together are merged. On wide windows the info ends just above the mid point, so those
     two are one stop; on phones the info is taller and they are two. */
  const footer = document.querySelector(".footer");
  const info = footer && footer.querySelector(".footer-top");
  if (!info) return;

  const MERGE_PX = 100; // stops closer than this are one stop
  const PEEK_PX = 10; // the give when the page comes to rest above the footer
  const END_PX = 6; // and at the very bottom

  function footerStops() {
    const win = window.innerHeight;
    const max = Math.max(0, document.documentElement.scrollHeight - win);
    const box = footer.getBoundingClientRect();
    const top = box.top + window.scrollY;
    const pad = info.getBoundingClientRect().top - box.top;

    const before = clamp(top - win, 0, max);
    // how much of the footer shows at each stop, never more than a window of it
    const mid = Math.min(win, box.height / 2);
    const whole = Math.min(win, pad + info.offsetHeight + pad);
    const shown = whole - mid > MERGE_PX ? [mid, whole] : [Math.max(mid, whole)];

    const stops = [before];
    shown.forEach((px) => {
      const y = top + px - win;
      if (y - stops.at(-1) > MERGE_PX && max - y > MERGE_PX) stops.push(y);
    });
    if (max - stops.at(-1) > 2) stops.push(max);
    return { top: before, bottom: max, stops };
  }

  settler({
    measure: footerStops,
    // never glide past anything that could not be read from one stop or the other
    fits: () => {
      const { stops } = footerStops();
      return stops.length > 1 && stops.every((y, i) => !i || y - stops[i - 1] <= window.innerHeight);
    },
    pageKeys: true,
    catchPx: 60,
  }).start();

  /* ---------- Bounce ----------
     Coming to rest just above the footer, the page gives a few pixels and settles back.
     It is drawn with transforms and never scrolls, so it cannot get in the way of the person's own
     scrolling. Once per arrival: it is set again only after scrolling well away. */
  // a little give, once, then settled: it starts, turns and ends at rest, so nothing knocks
  const PEEK = [[0, 0], [0.36, 1], [1, 0]];
  let bounces = [];
  let readyTop = false;
  let readyEnd = false;
  let restTimer = null;

  function bounce(px) {
    const shown = [...document.body.children].filter((el) => {
      if (el.matches("script, style")) return false;
      const box = el.getBoundingClientRect();
      return box.bottom > -px && box.top < window.innerHeight + px;
    });
    bounces = shown.map((el) =>
      el.animate(
        PEEK.map(([offset, k]) => ({
          offset,
          transform: `translateY(${(-px * k).toFixed(1)}px)`,
          easing: k ? "cubic-bezier(0.45, 0, 0.4, 1)" : "cubic-bezier(0.3, 0, 0.2, 1)",
        })),
        { duration: 460 }
      )
    );
  }

  function onRest() {
    if (still.matches) return;
    const { stops, bottom } = footerStops();
    const y = window.scrollY;
    if (readyTop && stops[0] > 2 && Math.abs(y - stops[0]) < 4) {
      readyTop = false;
      bounce(PEEK_PX);
    } else if (readyEnd && y >= bottom - 2) {
      readyEnd = false;
      bounce(END_PX);
    }
  }

  function watch() {
    const { stops, bottom } = footerStops();
    const y = window.scrollY;
    if (y < stops[0] - window.innerHeight * 0.25) readyTop = true;
    if (y > stops[0] + window.innerHeight * 0.25) readyTop = false; // has already seen the orange
    if (y < bottom - window.innerHeight * 0.1) readyEnd = true;
    clearTimeout(restTimer);
    restTimer = setTimeout(onRest, 70); // at once, so it reads as part of the stop
  }

  readyTop = window.scrollY < footerStops().stops[0] - 4;
  window.addEventListener("scroll", watch, { passive: true });
  // anyone who scrolls on is not kept waiting for it to finish
  ["wheel", "touchstart", "keydown"].forEach((type) =>
    window.addEventListener(type, () => bounces.forEach((a) => a.updatePlaybackRate(3)), { passive: true })
  );
})();
