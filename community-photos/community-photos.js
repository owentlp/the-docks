/* Shuffle with edge discs. Positions are Figma pixels (node 51:200). */
(() => {
  const INTENSITY = 0.2;  // how far the two trading photos part and tilt
  const TIMING = 600;     // ms for one shuffle
  const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

  // Slots: centre (cx, cy), box the photo fits inside (w, h), angle, opacity, depth
  const SLOTS = [
    { cx: 520.5,  cy: 388.5,  w: 681, h: 457, r: 0,     o: 1,    z: 4 }, // front
    { cx: 840.34, cy: 392.99, w: 302, h: 331, r: 10.38, o: 1,    z: 3 }, // right
    { cx: 317.43, cy: 379.53, w: 550, h: 313, r: -5.37, o: 0.18, z: 2 }, // left
    { cx: 520.5,  cy: 388.5,  w: 600, h: 400, r: 0,     o: 0,    z: 1 }, // tucked behind
  ];
  // each photo's size when in front, in the order the cards appear in the HTML
  const SIZES = [[681, 457], [417, 457], [681, 388], [681, 442]];

  // Page-held scroll (shared/scroll-hold.js): the first time through, the page stays here until this many photos have been in front
  const HOLD_PHOTOS = 3;
  const STEP_VH = 0.8;   // window heights of scrolling per photo
  const LEAD = 0.1;      // rest before the first photo moves, in photos
  const CYCLE = [0, 1, 3, 2]; // the order photos come to the front going forward

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const lerp = (a, b, t) => a + (b - a) * t;
  const css = ({ x, y, r, s }) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
  const slotValues = (i, slot, u) => ({
    x: (slot.cx - 520.5) * u,
    y: (slot.cy - 388.5) * u,
    r: slot.r,
    s: Math.min(slot.w / SIZES[i][0], slot.h / SIZES[i][1]),
  });

  document.querySelectorAll("section.community-photos").forEach(setup);

  function setup(section) {
    const stack = section.querySelector(".community-photos-stack");
    const cards = [...stack.querySelectorAll(".community-photos-card")];
    let order = [0, 1, 2, 3]; // order[slot] = photo

    // resting position, written in Figma pixels so it follows the section width
    function place() {
      order.forEach((i, n) => {
        const slot = SLOTS[n], v = slotValues(i, slot, 1);
        const unit = "var(--community-photos-u)";
        cards[i].style.transform = `translate(calc(${v.x} * ${unit}), calc(${v.y} * ${unit})) rotate(${v.r}deg) scale(${v.s})`;
        cards[i].style.opacity = slot.o;
        cards[i].style.zIndex = slot.z;
        cards[i].setAttribute("aria-hidden", n !== 0);
      });
    }

    // dir: 1 forward, -1 back
    function go(dir, instant = false, steps = 1) {
      // the stack is 1062 Figma pixels wide in both layouts
      const u = stack.clientWidth / 1062;
      const from = cards.map((el) => {
        const cs = getComputedStyle(el);
        const m = new DOMMatrix(cs.transform);
        return { x: m.e, y: m.f, r: Math.atan2(m.b, m.a) * 180 / Math.PI, s: Math.hypot(m.a, m.b), o: +cs.opacity };
      });
      cards.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
      // an interrupted shuffle's stand-in fades away quickly
      stack.querySelectorAll(".community-photos-ghost").forEach((g) => {
        g.animate({ opacity: [getComputedStyle(g).opacity, 0] }, { duration: 100, fill: "forwards" }).onfinish = () => g.remove();
      });

      const leaving = order[0];
      for (let n = 0; n < steps; n++) {
        const [f, r, l, b] = order;
        order = dir > 0 ? [r, b, f, l] : [l, f, b, r];
      }
      const arriving = order[0];
      place();
      if (instant || still.matches) return;

      const options = { duration: TIMING, easing: EASE };
      cards.forEach((el, i) => {
        const slot = SLOTS[order.indexOf(i)];
        const to = slotValues(i, slot, u);
        const a = from[i];
        const frames = [{ transform: css(a), opacity: a.o }];

        if (i === leaving || i === arriving) {
          // forward: the front photo leaves to the left. Back: to the right.
          const side = (i === leaving ? -1 : 1) * dir;
          const small = Math.min(500 / SIZES[i][0], 340 / SIZES[i][1]);
          const mid = {
            x: lerp((a.x + to.x) / 2, side * 275 * u, INTENSITY),
            y: lerp((a.y + to.y) / 2, (i === leaving ? 14 : -14) * u, INTENSITY),
            r: lerp((a.r + to.r) / 2, side * 5, INTENSITY),
            s: lerp((a.s + to.s) / 2, small, INTENSITY),
          };
          frames.push({ transform: css(mid), opacity: 1 });
        }
        frames.push({ transform: el.style.transform, opacity: slot.o });
        el.animate(frames, options);

        if (i === leaving) {
          // A stand-in stays on top and fades, so the change of depth never pops
          // while the two photos still overlap.
          const ghost = el.cloneNode(true);
          ghost.classList.add("community-photos-ghost");
          ghost.setAttribute("aria-hidden", "true");
          ghost.style.zIndex = 9;
          ghost.style.opacity = 0;
          stack.append(ghost);
          ghost.animate(frames.map((frame) => ({ transform: frame.transform })), options);
          ghost.animate(
            [{ opacity: a.o }, { opacity: 1, offset: 0.35 }, { opacity: 0, offset: 0.7 }, { opacity: 0 }],
            { duration: TIMING, easing: "linear" }
          ).onfinish = () => ghost.remove();
        }
      });
    }

    // The hold freezes everything above the footer (the pin) with the gallery at the bottom of the
    // window, exactly as it looks when it scrolls by. A spacer after it is the scrolling it takes.
    const last = HOLD_PHOTOS - 1;
    const track = section.closest("[data-community-photos-track]");
    const pin = track && track.querySelector("[data-community-photos-pin]");
    const spacer = document.createElement("div");
    let held = 0; // the photo the page position asks for
    const hold = pin && window.ScrollHold.create({
      track, section: pin, last, lead: LEAD,
      fits() {
        const win = document.documentElement.clientHeight, own = section.offsetHeight;
        const stacked = section.clientWidth <= 700;
        // side by side there is white above the photos, so a little may run off the window
        return win >= 480 && win >= own * (stacked ? 1 : 0.87);
      },
      onToggle: size,
      onScroll: follow,
    });

    function size() {
      const on = hold.held;
      const win = document.documentElement.clientHeight;
      pin.style.position = on ? "sticky" : "";
      pin.style.top = on ? `${win - pin.offsetHeight}px` : "";
      spacer.style.height = on ? `${Math.round((last + LEAD) * STEP_VH * win)}px` : "0";
    }

    function follow() {
      const want = hold.gliding ?? Math.round(hold.pos());
      if (want === held) return;
      const dir = want > held ? 1 : -1;
      held = want;
      const at = CYCLE.indexOf(order[0]);
      const steps = ((want - at) * dir + 4) % 4;
      if (steps) go(dir, false, steps);
    }

    // arrows, clicks and keys: change the photo now and bring the page to the matching place
    function step(dir, instant) {
      go(dir, instant);
      const at = CYCLE.indexOf(order[0]);
      if (!hold || !hold.held || at > last || Math.abs(at - held) > 1) return;
      held = at;
      hold.glideTo(at);
    }

    stack.addEventListener("click", (e) => {
      const arrow = e.target.closest(".community-photos-arrow");
      // detail is 0 when a button is pressed from the keyboard: no animation then
      if (arrow) return step(arrow.classList.contains("community-photos-arrow-prev") ? -1 : 1, e.detail === 0);
      if (e.target.closest(".community-photos-card")) step(1);
    });
    stack.addEventListener("keydown", (e) => {
      const onStack = e.target === stack;
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : onStack && (e.key === "Enter" || e.key === " ") ? 1 : 0;
      if (!dir) return;
      e.preventDefault();
      step(dir, true);
    });

    place();
    if (hold) {
      track.append(spacer);
      hold.start();
      new ResizeObserver(() => { hold.refresh(); size(); }).observe(pin);
      addEventListener("resize", size);
      // a page reopened part way down starts on the matching photo, without a shuffle
      held = hold.held ? Math.round(hold.pos()) : 0;
      if (held) go(1, true, held);
    }
  }
})();
