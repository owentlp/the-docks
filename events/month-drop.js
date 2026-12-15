/* Events heading, subtitle and dot calendar placed as in the reference picture (heading top left,
   calendar below it), with a ribbon of months that drops in between them. Only the left column is rebuilt; the cards and their animation come from final/. */
(() => {
  "use strict";

  const section = document.querySelector(".events");
  if (!section) return;

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const el = (tag, cls, html = "") => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.innerHTML = html;
    return n;
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- months. Only June has events (the four cards). ---------- */
  const YEAR = 2026;
  const MONTHS = ["June", "July", "August", "September", "October", "November", "December"];
  const EVENTS = [
    { days: [1, 2, 3], color: "#ff562c", title: "Salsa in the Park" },
    { days: [8], color: "#3830b2", title: "Tall Ships" },
    { days: [16, 17], color: "#ffc541", title: "Jazz Fest" },
    { days: [30], color: "#097a09", title: "Weaving Workshop" },
  ];
  const daysIn = (m) => new Date(YEAR, 6 + m, 0).getDate();
  const firstDay = (m) => new Date(YEAR, 5 + m, 1).getDay();

  /* ---------- settings. Layout defaults are measured from the reference picture (1728 wide). ---------- */
  const C = (key, label, min, max, step, unit, def) => ({ key, label, min, max, step, unit, def });
  const SLIDERS = {
    motion: [
      C("open", "Open time", 100, 600, 10, " ms", 240),
      C("close", "Close time", 60, 400, 10, " ms", 160),
      C("stagger", "Month stagger", 0, 90, 5, " ms", 30),
      C("slide", "Slide distance", 0, 48, 1, " px", 10),
      C("blur", "Blur while moving", 0, 8, 0.5, " px", 2),
      C("glide", "Underline glide time", 0, 600, 10, " ms", 220),
      C("hold", "Stays open after a pick", 0, 900, 20, " ms", 260),
      C("press", "Press depth", 0, 100, 1, "%", 30),
      C("fade", "Calendar fade while open", 0, 90, 5, "%", 0),
      C("change", "Calendar change time", 100, 900, 10, " ms", 360),
    ],
    ribbon: [
      C("ribsize", "Month size", 14, 40, 1, " px", 24),
      C("ribspace", "Space between months", 8, 56, 1, " px", 26),
      C("ribgap", "Gap under subtitle", 8, 160, 1, " px", 56),
      C("ribx", "Shift sideways", -40, 160, 1, " px", 0),
      C("line", "Underline thickness", 1, 8, 0.5, " px", 2),
      C("grey", "Other months strength", 20, 100, 5, "%", 45),
    ],
    layout: [
      C("left", "Left margin", 16, 120, 1, " px", 54),
      C("top", "Heading from top", 16, 320, 1, " px", 52),
      C("size", "Heading size", 40, 88, 1, " px", 64),
      C("sub", "Subtitle size", 14, 32, 1, " px", 24),
      C("cal", "Calendar from top", 240, 700, 1, " px", 389),
      C("col", "Dot spacing across", 40, 80, 1, " px", 65),
      C("row", "Dot spacing down", 34, 64, 1, " px", 49),
      C("dot", "Event dot size", 14, 34, 1, " px", 23),
      C("small", "Empty dot size", 4, 16, 1, " px", 11),
      C("caret", "Chevron size", 6, 24, 0.5, " px", 9),
    ],
  };
  const ALL = [...SLIDERS.motion, ...SLIDERS.ribbon, ...SLIDERS.layout];
  const CHOICES = { entrance: ["wipe", "drop"] };
  const fresh = () => ({ ...Object.fromEntries(ALL.map((c) => [c.key, c.def])), entrance: "wipe", volume: 20 });

  const s = fresh();

  let audio = null;
  function tick(pitch = 1) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || !s.volume || !navigator.userActivation?.hasBeenActive) return;
    audio ||= new Ctx();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime + 0.002;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(190 * pitch, t + 0.028);
    gain.gain.setValueAtTime(0.5 * s.volume / 100, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  /* ---------- markup ---------- */
  const left = $(".events-left", section);
  $(".events-controls", left).hidden = true; // not in the frame; arrows, keys and scroll still work
  $(".events-intro", left).remove();
  section.classList.add("md-section");

  const board = el("div", "md-board", `
    <div class="md-head">
      <h2 class="md-heading">Events this <span class="md-anchor">
        <button type="button" class="md-month" aria-expanded="false" aria-controls="md-ribbon"><span class="md-word">June</span><img class="md-chev" src="events/assets/month-chevron-round.svg" alt=""></button>
      </span></h2>
      <p class="md-sub">Check out what’s on at The Docks this month!</p>
    </div>
    <div class="md-calendar">
      <div class="md-ribbon" id="md-ribbon" role="listbox" aria-label="Month" aria-orientation="horizontal" inert>
        <div class="md-rib"></div>
        <div class="md-rib md-rib--on" aria-hidden="true"></div>
      </div>
      <div class="md-week" aria-hidden="true">${["S", "M", "T", "W", "T", "F", "S"].map((d) => `<span>${d}</span>`).join("")}</div>
      <div class="md-grid"></div>
      <p class="md-empty" role="status"></p>
    </div>`);
  left.appendChild(board);

  const grid = $(".md-grid", board);
  const ribbon = $(".md-ribbon", board);
  const [base, lit] = $$(".md-rib", board);
  const trigger = $(".md-month", board);
  const chevron = $(".md-chev", board);
  let word = $(".md-word", board);

  const cells = Array.from({ length: 42 }, () => {
    const b = el("button", "md-day", "<i></i>");
    b.type = "button";
    b.addEventListener("click", () => {
      tick(1.1);
      $$(".events-item", section)[+b.dataset.event]?.click(); // the card section's own tap-to-focus
    });
    grid.appendChild(b);
    return b;
  });
  // two copies of the row: grey buttons, and a black underlined copy clipped to the chosen month
  const options = MONTHS.map((name, i) => {
    const b = el("button", "md-item", name.slice(0, 3));
    b.type = "button";
    b.setAttribute("role", "option");
    b.setAttribute("aria-label", name);
    b.style.setProperty("--n", i);
    b.addEventListener("click", (e) => {
      const keyboard = e.detail === 0;
      tick();
      setMonth(i, keyboard);
      section.classList.toggle("md-instant", keyboard);
      mark();
      clearTimeout(holding);
      if (keyboard) { setOpen(false, true); trigger.focus({ preventScroll: true }); }
      else holding = setTimeout(() => setOpen(false), s.hold); // let the underline arrive first
    });
    base.appendChild(b);
    const copy = el("span", "md-item", name.slice(0, 3));
    copy.style.setProperty("--n", i);
    lit.appendChild(copy);
    return b;
  });

  // shrink the row if the column is too narrow for seven months
  function fit() {
    ribbon.style.fontSize = `${s.ribsize}px`;
    const room = left.getBoundingClientRect().right - ribbon.getBoundingClientRect().left - 8;
    if (base.offsetWidth > room) ribbon.style.fontSize = `${s.ribsize * room / base.offsetWidth}px`;
    mark();
  }
  function mark() {
    const b = options[month];
    const pad = parseFloat(getComputedStyle(b).paddingLeft);
    lit.style.clipPath = `inset(-20px ${base.offsetWidth - b.offsetLeft - b.offsetWidth + pad}px -4px ${b.offsetLeft + pad}px)`;
    options.forEach((o, i) => o.setAttribute("aria-selected", i === month));
  }

  let month = 0;
  let activeEvent = 0;
  let isOpen = false;
  let holding = 0;

  function paintActive() {
    cells.forEach((c) => c.classList.toggle("md-day--active", c.dataset.event !== "-1" && +c.dataset.event === activeEvent));
  }
  function paint(direction = 0) {
    const offset = firstDay(month), days = daysIn(month);
    const weeks = Math.ceil((offset + days) / 7);
    cells.forEach((cell, i) => {
      const day = i - offset + 1;
      const inside = day >= 1 && day <= days;
      const event = inside && month === 0 ? EVENTS.findIndex((e) => e.days.includes(day)) : -1;
      cell.hidden = i >= weeks * 7;
      // a wave across the week, running the way you moved through the year
      cell.style.setProperty("--wave", `${direction ? ((direction > 0 ? i % 7 : 6 - (i % 7)) + Math.floor(i / 7)) * 14 : 0}ms`);
      cell.classList.toggle("md-day--out", !inside);
      cell.classList.toggle("md-day--event", event >= 0);
      cell.disabled = event < 0;
      cell.dataset.event = event;
      if (event >= 0) {
        cell.style.setProperty("--event", EVENTS[event].color);
        cell.setAttribute("aria-label", `${EVENTS[event].title}, ${MONTHS[month]} ${day}`);
      } else cell.removeAttribute("aria-label");
    });
    board.style.setProperty("--weeks", weeks);
    $(".md-empty", board).textContent = month === 0 ? "" : `No ${MONTHS[month]} events yet`;
    trigger.setAttribute("aria-label", `${MONTHS[month]}, change month`);
    paintActive();
  }

  // the ring on the calendar follows whichever card the section has in focus
  const counter = $("[data-events-counter]", section);
  new MutationObserver(() => {
    activeEvent = parseInt(counter.textContent, 10) - 1;
    paintActive();
  }).observe(counter, { childList: true, characterData: true, subtree: true });

  function setMonth(next, instant) {
    if (next === month) return;
    const way = Math.sign(next - month);
    month = next;
    $$(".md-word--old", trigger).forEach((n) => n.remove());
    const old = word;
    word = el("span", "md-word", MONTHS[month]);
    old.className = "md-word md-word--old";
    old.after(word);
    paint(instant ? 0 : way);
    if (instant || reduced.matches) { old.remove(); return; }
    const opts = { duration: s.change * 0.6, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };
    const blur = `blur(${s.blur}px)`;
    old.animate([{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: `translateY(${-0.3 * way}em)`, filter: blur }], { ...opts, duration: opts.duration * 0.6, fill: "forwards" })
      .finished.then(() => old.remove(), () => {});
    word.animate([{ opacity: 0, transform: `translateY(${0.3 * way}em)`, filter: blur }, { opacity: 1, transform: "none", filter: "blur(0)" }], opts);
  }

  function setOpen(open, instant) {
    clearTimeout(holding);
    section.classList.toggle("md-instant", !!instant);
    if (open) fit(); // placed while hidden, so the underline does not glide in from the last spot
    isOpen = open;
    section.classList.toggle("md-open", open);
    ribbon.inert = !open;
    trigger.setAttribute("aria-expanded", open);
  }

  trigger.addEventListener("click", (e) => {
    const keyboard = e.detail === 0;
    tick(1.05);
    setOpen(!isOpen, keyboard);
    if (keyboard && isOpen) options[month].focus({ preventScroll: true });
  });
  ribbon.addEventListener("keydown", (e) => {
    const way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    e.stopPropagation(); // the arrows must not also turn the cards
    const at = options.indexOf(document.activeElement);
    options[(at + way + options.length) % options.length].focus({ preventScroll: true });
  });
  document.addEventListener("pointerdown", (e) => {
    if (isOpen && !e.target.closest(".md-anchor, .md-ribbon, .mp-panel")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen) { setOpen(false, true); trigger.focus({ preventScroll: true }); }
  });

  /* ---------- apply and tune ---------- */
  function apply() {
    const style = section.style;
    ["left", "top", "size", "cal", "col", "row", "dot", "caret", "slide", "blur", "ribgap", "ribx", "line"].forEach((k) => style.setProperty(`--md-${k}`, `${s[k]}px`));
    style.setProperty("--md-sub-ratio", s.sub / s.size);
    style.setProperty("--md-small", s.small / s.dot);
    style.setProperty("--md-open", `${s.open}ms`);
    style.setProperty("--md-close", `${s.close}ms`);
    style.setProperty("--md-glide", `${s.glide}ms`);
    style.setProperty("--md-change", `${s.change}ms`);
    style.setProperty("--md-pad", `${s.ribspace / 2 / s.ribsize}em`); // in em, so it shrinks with the type
    style.setProperty("--md-grey", `${s.grey}%`);
    style.setProperty("--md-stagger", `${s.stagger}ms`);
    style.setProperty("--md-dim", 1 - s.fade / 100);
    style.setProperty("--md-press", 1 - s.press / 100 * 0.1);
    section.dataset.entrance = s.entrance;
    fit();
  }

  paint();
  apply();
  new ResizeObserver(fit).observe(left);
  document.fonts.ready.then(fit);
})();
