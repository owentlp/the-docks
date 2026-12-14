/* ==========================================================================
   Events - "This Month" Silk Wave Section (Final Production Script)
   - Scoped strictly to <section class="events"> (no global leaks or side effects)
   - Silk Wave scroll @ 45% stickiness
   - Liquid Cushion tap @ 10% intensity, 800ms duration, 15% tap placement
   - 02 Soft Blip tap sound @ 25% volume (Web Audio API, zero audio files)
   - Page-held scroll: .events-track is taller than the window and the section is
     sticky inside it, so ordinary page scrolling (wheel, trackpad, keys, touch)
     steps through the events. The hold itself is shared/scroll-hold.js.
   - Hover or keyboard focus lifts a bubble
   - In windows too short to hold the section, swipe and buttons work as before
   ========================================================================== */

(() => {
  "use strict";

  // Locked motion & sound defaults
  const STICKINESS = 45;
  const CUSHION_INTENSITY = 10;
  const CUSHION_DURATION_MS = 800;
  const TAP_PLACEMENT = 15;
  const SOUND_VOLUME = 0.25;

  const SILK_ANIM = {
    bloomStiff: 58,
    bloomDamp: 14.8,
    tiltScale: -8.5,
    neighborScale: 0.95,
    angleStep: 0.6,
  };

  // Page-held scroll. One event takes STEP_VH of window height to scroll through.
  // Keep STEP_VH near 0.8: Page Down moves 0.875 of a window, so it lands on the next event.
  const HOLD_QUERY =
    "(min-width: 769px) and (min-height: 620px), (max-width: 768px) and (min-height: 640px)";
  const STEP_VH = 0.8;
  const LEAD = 0.1; // rest before the first event moves, in events
  const TAIL = 0.15; // rest after the last event arrives, in events

  // Hover lift
  const LIFT = { rise: 18, cardRise: 10, grow: 0.08, stiff: 190, damp: 24 };

  const YEAR = 2026;
  const MONTH = 5; // June, counted from 0
  const STORE = "docks-events"; // sign-ups are kept on this device only, nothing is sent

  // June events (Figma node 126:159) - all relative asset paths
  const EVENTS = [
    {
      id: "salsa",
      date: "1-3",
      days: [1, 2, 3],
      monthDay: "June 1–3 · Free Workshop",
      title: "Salsa in the Park",
      titleHtml: "Salsa in<br>the Park",
      desc: "Learn Salsa from world champion salsa dancer Ricardo di Santa in this free public workshop",
      rsvp: "Click to RSVP",
      rsvpHref: "#rsvp-salsa",
      color: "#ff562c",
      img: "events/assets/salsa.jpg",
      imgPos: "18% 20%",
    },
    {
      id: "tall-ships",
      date: "8",
      days: [8],
      monthDay: "June 8 · Waterfront Parade",
      title: "Tall Ships",
      titleHtml: "Tall<br>Ships",
      desc: "Come experience the beauty of maritime vessels with the passing of the Tall Ships",
      rsvp: null,
      rsvpHref: null,
      color: "#3830b2",
      img: "events/assets/tall-ships.jpg",
      imgPos: "50% 62%",
    },
    {
      id: "jazz-fest",
      date: "16-17",
      days: [16, 17],
      monthDay: "June 16–17 · Live Music",
      title: "Jazz Fest",
      titleHtml: "Jazz<br>Fest",
      desc: "Feel the music with Toronto’s annual Jazz Fest. Join us for 3 days of rotating musical acts",
      rsvp: null,
      rsvpHref: null,
      color: "#ffc541",
      img: "events/assets/jazz-fest.jpg",
      imgPos: "50% 48%",
    },
    {
      id: "weaving",
      date: "30",
      days: [30],
      monthDay: "June 30 · Community Craft",
      title: "Weaving Workshop",
      titleHtml: "Weaving<br>Workshop",
      desc: "Learn traditional weaving practices from community elders and put your skills to work by launching floating vessels",
      rsvp: null,
      rsvpHref: null,
      color: "#097a09",
      img: "events/assets/weaving.jpg",
      imgPos: "50% 66%",
    },
  ];

  // Math helpers
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };
  const easeOutQuint = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 5);
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  function computeScrollPhysics(stickinessValue, maxFreeTravel) {
    const s = clamp(Math.round(stickinessValue), 0, 100) / 100;
    const lowT = clamp(s / 0.5, 0, 1);
    const highT = clamp((s - 0.5) / 0.5, 0, 1);

    return {
      wellSticky: s <= 0.5 ? lerp(1.0, 0.3, lowT) : lerp(0.3, 0.06, highT),
      wellRadius: s <= 0.5 ? lerp(0.16, 0.34, lowT) : lerp(0.34, 0.48, highT),
      commitThreshold: s <= 0.5 ? lerp(0.1, 0.32, lowT) : lerp(0.32, 0.47, highT),
      sensitivity: s <= 0.5 ? lerp(0.0023, 0.0016, lowT) : lerp(0.0016, 0.00095, highT),
      settleDelay: s <= 0.5 ? lerp(240, 175, lowT) : lerp(175, 115, highT),
      governorStrength: s <= 0.5 ? smoothstep(lowT) : 1.0,
      brakeStart: s <= 0.5 ? lerp(0.85, 0.58, lowT) : lerp(0.58, 0.42, highT),
      brakePower: s <= 0.5 ? lerp(0.6, 1.55, lowT) : lerp(1.55, 2.35, highT),
      maxSingleGestureTravel:
        s <= 0.5
          ? lerp(Math.max(maxFreeTravel, 4), 1.04, Math.pow(lowT, 0.7))
          : lerp(1.04, 0.98, highT),
      wheelStiff: s <= 0.5 ? lerp(72, 84, lowT) : lerp(84, 102, highT),
      wheelDamp: s <= 0.5 ? lerp(16.8, 18.0, lowT) : lerp(18.0, 20.2, highT),
    };
  }

  // Shared 02 · Soft Blip synthesizer @ 25% volume (lazily unlocked on first tap)
  const playSoftBlip = (() => {
    let ctx = null;
    let masterGain = null;
    let reverbNode = null;

    function createAiryHollowImpulse(audioCtx, durationSec) {
      const length = Math.floor(audioCtx.sampleRate * durationSec);
      const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
          const t = i / length;
          const env = Math.pow(1 - t, 2.8) * Math.min(1, i / 140);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.84 + white * 0.16;
          data[i] = lp * env * 0.8;
        }
      }
      return buffer;
    }

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();

        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -12;
        compressor.knee.value = 18;
        compressor.ratio.value = 3.5;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.12;

        masterGain = ctx.createGain();
        masterGain.gain.value = SOUND_VOLUME;

        reverbNode = ctx.createConvolver();
        reverbNode.buffer = createAiryHollowImpulse(ctx, 0.36);

        const reverbFilter = ctx.createBiquadFilter();
        reverbFilter.type = "lowpass";
        reverbFilter.frequency.value = 1150;
        reverbFilter.Q.value = 0.8;

        const reverbReturn = ctx.createGain();
        reverbReturn.gain.value = 0.45;

        reverbNode.connect(reverbFilter);
        reverbFilter.connect(reverbReturn);
        reverbReturn.connect(masterGain);

        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      }

      if (ctx.state === "suspended") {
        ctx.resume();
      }
      return ctx;
    }

    return function play(panNorm) {
      // Browsers refuse sound before the first real tap or key
      const activation = navigator.userActivation;
      if (!ctx && activation && !activation.hasBeenActive) return;
      const audioCtx = ensureContext();
      if (!audioCtx || !masterGain || !reverbNode) return;

      const t = audioCtx.currentTime + 0.003;
      const drift = 1 + (Math.random() - 0.5) * 0.04;

      const input = audioCtx.createGain();
      const panner =
        typeof audioCtx.createStereoPanner === "function"
          ? audioCtx.createStereoPanner()
          : audioCtx.createGain();
      if ("pan" in panner) {
        panner.pan.setValueAtTime(clamp((panNorm || 0) * 0.22, -0.35, 0.35), t);
      }

      const dry = audioCtx.createGain();
      dry.gain.value = 1.0;

      const send = audioCtx.createGain();
      send.gain.value = 0.26;

      input.connect(panner);
      panner.connect(dry);
      dry.connect(masterGain);
      panner.connect(send);
      send.connect(reverbNode);

      const core = audioCtx.createOscillator();
      core.type = "sine";
      core.frequency.setValueAtTime(268 * drift, t);
      core.frequency.exponentialRampToValueAtTime(368 * drift, t + 0.038);
      core.frequency.exponentialRampToValueAtTime(348 * drift, t + 0.11);

      const coreGain = audioCtx.createGain();
      coreGain.gain.setValueAtTime(0.0001, t);
      coreGain.gain.linearRampToValueAtTime(0.44, t + 0.005);
      coreGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.125);

      const over = audioCtx.createOscillator();
      over.type = "triangle";
      over.frequency.setValueAtTime(536 * drift, t);
      over.frequency.exponentialRampToValueAtTime(736 * drift, t + 0.036);

      const lp = audioCtx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(920, t);
      lp.Q.value = 1.4;

      const overGain = audioCtx.createGain();
      overGain.gain.setValueAtTime(0.0001, t);
      overGain.gain.linearRampToValueAtTime(0.14, t + 0.004);
      overGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);

      core.connect(coreGain);
      coreGain.connect(input);
      over.connect(lp);
      lp.connect(overGain);
      overGain.connect(input);

      core.start(t);
      over.start(t);
      core.stop(t + 0.15);
      over.stop(t + 0.09);
    };
  })();

  // Dotted calendar with the RSVP and newsletter sign-ups under it
  function initCalendar(section, { pick, current }) {
    const $ = (name) => section.querySelector(`[data-events-${name}]`);
    const box = $("cal");
    if (!box) return { show() {}, open() {} };
    const title = $("cal-title");
    const grid = $("cal-days");
    const note = $("note");
    const cancel = $("cancel");
    const buttons = $("buttons");
    const form = $("form");
    const field = form.querySelector("input");
    const [rsvpBtn, newsBtn] = buttons.children;

    let month = new Date(YEAR, MONTH, 1);
    let openFor = null; // { kind, idx } while the email field is showing

    let saved = { rsvp: {}, news: null };
    try {
      saved = { ...saved, ...JSON.parse(localStorage.getItem(STORE)) };
    } catch {}
    const save = () => {
      try {
        localStorage.setItem(STORE, JSON.stringify(saved));
      } catch {}
    };

    const isJune = () => month.getFullYear() === YEAR && month.getMonth() === MONTH;
    const listed = (ev) => `You’re on the list for ${ev.title}.`;
    const say = (text) => (note.textContent = text);

    function draw() {
      const label = month.toLocaleString("en-CA", { month: "long" });
      title.textContent = `${label} ${month.getFullYear()}`;
      const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      const days = [];
      for (let d = 1; d <= count; d++) {
        const i = isJune() ? EVENTS.findIndex((ev) => ev.days.includes(d)) : -1;
        const el = document.createElement(i < 0 ? "span" : "button");
        el.className = "events-cal-day";
        if (d === 1) el.style.gridColumnStart = month.getDay() + 1;
        if (i >= 0) {
          el.type = "button";
          el.style.setProperty("--events-color", EVENTS[i].color);
          el.setAttribute("aria-label", `${label} ${d}, ${EVENTS[i].title}`);
          el.dataset.event = i;
          el.addEventListener("click", () => pick(i));
        }
        days.push(el);
      }
      grid.replaceChildren(...days);
    }

    function update() {
      const ev = EVENTS[current()];
      grid.querySelectorAll("[data-event]").forEach((el) => {
        if (+el.dataset.event === current()) el.setAttribute("aria-current", "true");
        else el.removeAttribute("aria-current");
      });
      rsvpBtn.textContent = saved.rsvp[ev.id] ? "RSVP’d" : "RSVP";
      newsBtn.textContent = saved.news ? "Subscribed" : "Subscribe";
      section.querySelectorAll("[data-events-rsvp]").forEach((el) => {
        const own = EVENTS.find((e) => e.id === el.dataset.eventsRsvp);
        el.textContent = saved.rsvp[own.id] ? "You’re on the list" : own.rsvp;
      });
      // the line above the buttons: where things stand, or what the open field is for
      if (openFor) return;
      if (!isJune()) say("Nothing listed yet");
      else say(saved.rsvp[ev.id] ? listed(ev) : "");
    }

    function open(kind, idx = current()) {
      const ev = EVENTS[idx];
      if (kind === "rsvp" && saved.rsvp[ev.id]) return say(listed(ev));
      if (kind === "news" && saved.news) return say("You’re subscribed.");
      openFor = { kind, idx };
      const text = kind === "rsvp" ? `Email me about ${ev.title}` : "Email me the newsletter";
      say(text);
      field.setAttribute("aria-label", text);
      field.removeAttribute("aria-invalid");
      field.value = saved.news || Object.values(saved.rsvp)[0] || "";
      buttons.hidden = true;
      form.hidden = cancel.hidden = false;
      field.focus();
    }

    function close(text) {
      const { kind } = openFor;
      openFor = null;
      buttons.hidden = false;
      form.hidden = cancel.hidden = true;
      update();
      if (text) say(text);
      (kind === "rsvp" ? rsvpBtn : newsBtn).focus({ preventScroll: true });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = field.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        field.setAttribute("aria-invalid", "true");
        say("Enter an email like name@example.com");
        field.focus();
        return;
      }
      const { kind, idx } = openFor;
      if (kind === "rsvp") saved.rsvp[EVENTS[idx].id] = email;
      else saved.news = email;
      save();
      close(kind === "rsvp" ? listed(EVENTS[idx]) : "You’re subscribed.");
    });
    form.addEventListener("keydown", (e) => e.key === "Escape" && close());
    // typing clears the correction and puts the label back
    field.addEventListener("input", () => {
      field.removeAttribute("aria-invalid");
      say(field.getAttribute("aria-label"));
    });
    cancel.addEventListener("click", () => close());
    buttons.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-events-open]");
      if (btn) open(btn.dataset.eventsOpen);
    });
    box.querySelectorAll("[data-events-month]").forEach((btn) =>
      btn.addEventListener("click", () => {
        month = new Date(month.getFullYear(), month.getMonth() + +btn.dataset.eventsMonth, 1);
        draw();
        update();
      })
    );
    draw();

    return {
      open,
      // another card has opened: back to its month, with a ring on its dots
      show() {
        if (!isJune()) {
          month = new Date(YEAR, MONTH, 1);
          draw();
        }
        update();
      },
    };
  }

  function initEventsSection(section) {
    if (!section || section.dataset.eventsInitialized === "true") return;
    section.dataset.eventsInitialized = "true";

    const rightZone = section.querySelector("[data-events-right]");
    const stage = section.querySelector("[data-events-stage]");
    const guide = section.querySelector("[data-events-guide]");
    const track = section.closest("[data-events-track]");
    const counterEl = section.querySelector("[data-events-counter]");
    if (!rightZone || !stage || !guide) return;

    const scrollPhysics = computeScrollPhysics(STICKINESS, EVENTS.length);

    // Locked Liquid Cushion spring constants (10% intensity, 800ms duration, 15% placement)
    const intensityGain = CUSHION_INTENSITY / 50;
    const durationScale = CUSHION_DURATION_MS / 400;
    const placementGain = TAP_PLACEMENT / 50;
    const invT = 1 / durationScale;
    const invT2 = invT * invT;
    const pressStiff = 300 * invT2;
    const pressDamp = 15.5 * invT;
    const tiltStiff = 260 * invT2;
    const tiltDamp = 14.2 * invT;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = reducedMotionQuery.matches;
    reducedMotionQuery.addEventListener("change", (e) => {
      prefersReducedMotion = e.matches;
    });

    let isHovered = false;
    rightZone.addEventListener("pointerenter", () => {
      isHovered = true;
    });
    rightZone.addEventListener("pointerleave", () => {
      isHovered = false;
    });

    // State
    let targetPos = 0;
    let currentPos = 0;
    let wheelVel = 0;
    let gestureAnchor = 0;
    let lastWheelTime = 0;
    let prevAbsDelta = 0;
    let prevSign = 0;
    let settleTimer = null;
    let lastActiveIdx = -1;
    let suppressNextClick = false;

    const last = EVENTS.length - 1;
    const holdQuery = window.matchMedia(HOLD_QUERY);
    const hold =
      track &&
      window.ScrollHold.create({
        track,
        section,
        last,
        lead: LEAD,
        tail: TAIL,
        fits: () => holdQuery.matches,
        onToggle: (on, travel) => {
          track.style.setProperty("--events-travel", (travel * STEP_VH * 100).toFixed(1));
          track.classList.toggle("events-track--held", on);
          if (!on) targetPos = gestureAnchor = Math.round(clamp(targetPos, 0, last));
          setSwipe(!holdQuery.matches);
        },
      });
    const isHeld = () => !!hold && hold.held;

    // Each event has a soft well, so it lingers before it moves on
    function heldPos() {
      const p = hold.pos();
      const base = Math.floor(p);
      return base + lerp(p - base, smoothstep(p - base), 0.7);
    }

    function currentIdx() {
      return isHeld() && hold.gliding !== null ? hold.gliding : Math.round(clamp(targetPos, 0, last));
    }

    const calendar = initCalendar(section, {
      pick(i) {
        playSoftBlip(0);
        goTo(i);
        // on a phone the cards are above the calendar: bring them back if they have gone
        if (!isHeld() && rightZone.getBoundingClientRect().bottom < window.innerHeight * 0.35) {
          section.scrollIntoView({ behavior: prefersReducedMotion ? "instant" : "smooth" });
        }
      },
      current: () => Math.max(0, lastActiveIdx),
    });

    function goTo(idx) {
      if (isHeld()) {
        hold.glideTo(clamp(idx, 0, last));
        return;
      }
      clearTimeout(settleTimer);
      const dest = clamp(idx, 0, EVENTS.length - 1);
      targetPos = dest;
      gestureAnchor = dest;
    }

    function updateCounter(idx) {
      if (idx === lastActiveIdx) return;
      lastActiveIdx = idx;
      const ev = EVENTS[idx];
      if (counterEl) {
        counterEl.textContent = `${idx + 1} / ${EVENTS.length} · June ${ev.date}`;
      }
      calendar.show();
    }

    // Build event items inside the stage
    const nodes = EVENTS.map((ev, i) => {
      const el = document.createElement("div");
      el.className = "events-item";
      el.style.setProperty("--events-color", ev.color);
      el.innerHTML = `
        <div class="events-collapsed">
          <div class="events-collapsed-title">${ev.title}</div>
          <div class="events-collapsed-meta">${ev.monthDay}</div>
        </div>
        <div class="events-card-shell">
          <div class="events-card-reactive">
            <div class="events-card">
              <div class="events-photo-wrap">
                <img class="events-photo" src="${ev.img}" alt="${ev.title}" style="object-position:${ev.imgPos}" draggable="false" />
              </div>
              <div class="events-card-body">
                <div class="events-card-title">${ev.titleHtml}</div>
                <div class="events-card-copy">
                  <p class="events-card-desc">${ev.desc}</p>
                  ${ev.rsvp ? `<button class="events-card-rsvp" type="button" data-events-rsvp="${ev.id}">${ev.rsvp}</button>` : ""}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="events-bubble-wrap">
          <div class="events-bubble" role="button" tabindex="0" aria-label="${ev.title}, June ${ev.date}">${ev.date}</div>
        </div>
      `;

      const node = {
        el,
        label: el.querySelector(".events-collapsed"),
        shell: el.querySelector(".events-card-shell"),
        reactive: el.querySelector(".events-card-reactive"),
        photo: el.querySelector(".events-photo"),
        body: el.querySelector(".events-card-body"),
        bubble: el.querySelector(".events-bubble-wrap"),
        bubbleEl: el.querySelector(".events-bubble"),
        bloom: i === 0 ? 1 : 0,
        bloomVel: 0,
        bubbleLagY: 0,
        bubbleLagVel: 0,
        isPressed: false,
        tapNx: 0,
        tapNy: 0,
        press: 0,
        pressVel: 0,
        tiltX: 0,
        tiltXVel: 0,
        tiltY: 0,
        tiltYVel: 0,
        isLifted: false,
        lift: 0,
        liftVel: 0,
      };

      // Hover or keyboard focus pulls the bubble up
      let pointerOver = false;
      const syncLift = () => {
        node.isLifted = pointerOver || node.bubbleEl.matches(":focus-visible");
        el.classList.toggle("events-item--lifted", node.isLifted);
      };
      el.addEventListener("pointerenter", (e) => {
        pointerOver = e.pointerType !== "touch";
        syncLift();
      });
      el.addEventListener("pointerleave", () => {
        pointerOver = false;
        syncLift();
      });
      node.bubbleEl.addEventListener("focus", () => {
        syncLift();
        // Tabbing to a date that has faded out brings it round
        if (node.isLifted && Math.abs(i - currentPos) > 1.5) goTo(i);
      });
      node.bubbleEl.addEventListener("blur", syncLift);
      node.bubbleEl.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        playSoftBlip(0);
        goTo(i);
      });

      const rsvpBtn = el.querySelector("[data-events-rsvp]");
      if (rsvpBtn) {
        rsvpBtn.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          playSoftBlip(0);
        });
        rsvpBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          calendar.open("rsvp", i);
        });
      }

      function updateTapCoords(clientX, clientY) {
        const targetRect =
          node.bloom > 0.45
            ? node.reactive.getBoundingClientRect()
            : node.bubbleEl.getBoundingClientRect();

        if (targetRect.width > 10 && targetRect.height > 10) {
          node.tapNx = clamp(((clientX - targetRect.left) / targetRect.width) * 2 - 1, -1, 1);
          node.tapNy = clamp(((clientY - targetRect.top) / targetRect.height) * 2 - 1, -1, 1);
        } else {
          node.tapNx = 0;
          node.tapNy = 0;
        }
      }

      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        node.isPressed = true;
        el.classList.add("events-item--pressed");
        updateTapCoords(e.clientX, e.clientY);
        playSoftBlip(node.tapNx);

        if (prefersReducedMotion) return;

        node.pressVel -= 0.24 * intensityGain * invT;
        node.tiltYVel += node.tapNx * 34 * placementGain * invT;
        node.tiltXVel -= node.tapNy * 46 * placementGain * invT;
      });

      el.addEventListener("pointermove", (e) => {
        if (!node.isPressed) return;
        updateTapCoords(e.clientX, e.clientY);
      });

      function releaseTap(withRebound) {
        if (!node.isPressed) return;
        node.isPressed = false;
        el.classList.remove("events-item--pressed");

        if (!withRebound || prefersReducedMotion) return;

        node.pressVel += 0.48 * intensityGain * invT;
        node.bubbleLagVel -= 38 * intensityGain;
        node.tiltYVel -= node.tapNx * 28 * placementGain * invT;
        node.tiltXVel += node.tapNy * 38 * placementGain * invT;
      }

      node.cancelPress = () => releaseTap(false);

      el.addEventListener("pointerup", () => releaseTap(true));
      el.addEventListener("pointercancel", () => releaseTap(false));
      el.addEventListener("pointerleave", () => releaseTap(false));

      el.addEventListener("click", () => {
        if (suppressNextClick) {
          suppressNextClick = false;
          return;
        }
        if (currentIdx() !== i) {
          goTo(i);
        }
      });

      stage.appendChild(el);
      return node;
    });

    // Responsive arc geometry (desktop, tablet, and phone)
    let geometry = {
      W: 860,
      H: 860,
      R: 410,
      cx: 1162,
      cy: 464,
      cardW: 557,
      cardH: 289,
      cardHalfH: 144.5,
      overhang: 28,
      rightMargin: 36,
      edgeY: 82,
      farRoom: 1,
      farRoomAbove: 1,
      aboveShift: 0,
    };

    function measureGeometry() {
      const rect = rightZone.getBoundingClientRect();
      const W = rect.width || 860;
      const H = rect.height || 860;
      const isPhone = W <= 500;
      const isCompact = W < 620;

      const sampleShell = nodes[0] && nodes[0].shell;
      const cardW =
        (sampleShell && sampleShell.offsetWidth) ||
        (isPhone ? Math.min(312, W - 56) : isCompact ? Math.min(460, W * 0.84) : Math.min(557, W * 0.72));
      const cardH =
        (sampleShell && sampleShell.offsetHeight) ||
        (isPhone ? 256 : isCompact ? 264 : 289);

      const overhang = isPhone ? 18 : 28;
      const bubbleR = ((nodes[0] && nodes[0].bubbleEl.offsetWidth) || 100) / 2;

      // Every bubble stays whole, lift included: closest its centre may come to the top or bottom
      const edge = bubbleR * (1 + LIFT.grow) + 10;
      const edgeY = edge + LIFT.rise;
      const sinStep = Math.sin(SILK_ANIM.angleStep);

      // Neighbours clear the open card; beyond that the arc grows with the height
      const minR = (cardH * 0.5 + bubbleR + 12) / sinStep;
      const R = clamp((H * 0.5 - edgeY) / Math.sin(SILK_ANIM.angleStep * 2), minR, Math.max(minR, 460));

      // The next bubble touches the very edge of the window, the open card is just inside it
      const rightMargin = bubbleR;
      const apexX = Math.max(
        W - bubbleR - R * (1 - Math.cos(SILK_ANIM.angleStep)),
        Math.min(cardW - overhang + 24, W - bubbleR)
      );
      // Short windows: the faded third bubble goes when it would crowd the second
      const room = H * 0.5 - edgeY;
      const farRoom = smoothstep((room - R * sinStep - bubbleR * 1.3) / (bubbleR * 0.7));

      // The open card carries its bubble on its top corner, so bubbles above it move up to clear it
      const above = Math.max(R * sinStep, cardH * 0.5 + bubbleR * 2 + 18);
      const aboveShift = above - R * sinStep;
      const farRoomAbove = smoothstep((room - above - bubbleR * 1.3) / (bubbleR * 0.7));

      geometry = {
        W,
        H,
        R,
        cx: apexX + R,
        cy: H * 0.5,
        edgeY,
        farRoom,
        farRoomAbove,
        aboveShift,
        cardW,
        cardH,
        cardHalfH: cardH * 0.5,
        overhang,
        rightMargin,
      };
    }

    measureGeometry();
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(measureGeometry).observe(rightZone);
    } else {
      window.addEventListener("resize", measureGeometry, { passive: true });
    }

    function settleToDetent() {
      const travel = targetPos - gestureAnchor;
      let dest = gestureAnchor;
      if (travel >= scrollPhysics.commitThreshold) {
        dest = Math.max(gestureAnchor + 1, Math.round(targetPos));
      } else if (travel <= -scrollPhysics.commitThreshold) {
        dest = Math.min(gestureAnchor - 1, Math.round(targetPos));
      }
      dest = clamp(dest, 0, EVENTS.length - 1);
      targetPos = dest;
      gestureAnchor = dest;
    }

    function applyScrollDelta(deltaY) {
      const now = performance.now();
      const absD = Math.abs(deltaY);
      const sign = Math.sign(deltaY);
      const elapsed = now - lastWheelTime;

      const isFreshGesture =
        elapsed > 170 ||
        (sign !== 0 && prevSign !== 0 && sign !== prevSign) ||
        (absD > 14 && prevAbsDelta > 0 && absD > prevAbsDelta * 2.35);

      if (isFreshGesture) {
        gestureAnchor = clamp(Math.round(currentPos), 0, EVENTS.length - 1);
      }

      lastWheelTime = now;
      prevAbsDelta = absD;
      if (sign !== 0) prevSign = sign;

      const clampedDelta = clamp(deltaY, -130, 130);

      const distFromNearest = Math.abs(targetPos - Math.round(targetPos));
      const wellFactor = lerp(
        scrollPhysics.wellSticky,
        1.0,
        smoothstep(distFromNearest / scrollPhysics.wellRadius)
      );

      const travelFromAnchor = targetPos - gestureAnchor;
      const pushingFurther = sign !== 0 && Math.sign(travelFromAnchor) === sign;
      let flickBrake = 1.0;
      if (pushingFurther && scrollPhysics.governorStrength > 0.001) {
        const absTravel = Math.abs(travelFromAnchor);
        const brakeSpan = Math.max(
          0.18,
          scrollPhysics.maxSingleGestureTravel - scrollPhysics.brakeStart
        );
        if (absTravel > scrollPhysics.brakeStart) {
          const remaining =
            clamp(scrollPhysics.maxSingleGestureTravel - absTravel, 0, brakeSpan) /
            brakeSpan;
          flickBrake = lerp(
            1.0,
            Math.pow(remaining, scrollPhysics.brakePower),
            scrollPhysics.governorStrength
          );
        }
      }

      let next = targetPos + clampedDelta * scrollPhysics.sensitivity * wellFactor * flickBrake;
      if (next < 0) next = next * 0.42;
      if (next > EVENTS.length - 1) {
        next = EVENTS.length - 1 + (next - (EVENTS.length - 1)) * 0.42;
      }

      next = clamp(
        next,
        gestureAnchor - scrollPhysics.maxSingleGestureTravel,
        gestureAnchor + scrollPhysics.maxSingleGestureTravel
      );
      targetPos = clamp(next, -0.26, EVENTS.length - 1 + 0.26);

      clearTimeout(settleTimer);
      settleTimer = setTimeout(settleToDetent, scrollPhysics.settleDelay);
    }

    // Swipe support for windows too short to hold the section (releases cleanly to page scroll at top/bottom bounds)
    let touchLastY = null;
    let touchStartX = null;
    let touchStartY = null;
    let touchTotalMove = 0;
    let touchIdx = 0; // event the swipe started on
    let touchMovedEvents = false;

    const swipe = [];
    function setSwipe(on) {
      swipe.forEach(([type, fn, opts]) =>
        rightZone[on ? "addEventListener" : "removeEventListener"](type, fn, opts)
      );
    }

    swipe.push([
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchLastY = touchStartY;
        touchTotalMove = 0;
        touchIdx = Math.round(clamp(targetPos, 0, last));
        touchMovedEvents = false;
      },
      { passive: true },
    ]);

    swipe.push([
      "touchmove",
      (e) => {
        if (touchLastY === null || e.touches.length !== 1) return;
        const x = e.touches[0].clientX;
        const y = e.touches[0].clientY;
        const dx = Math.abs(x - touchStartX);
        const dyRaw = touchLastY - y;
        const totalDy = Math.abs(y - touchStartY);
        touchTotalMove = Math.max(touchTotalMove, totalDy);

        // Ignore horizontal swipes
        if (dx > totalDy && totalDy < 12) return;

        // Release to native page scroll when swiping past the first or last event
        const atStartSwipingUpPage = currentPos <= 0.06 && dyRaw < 0;
        const atEndSwipingDownPage = currentPos >= EVENTS.length - 1.06 && dyRaw > 0;
        if (atStartSwipingUpPage || atEndSwipingDownPage) {
          touchLastY = y;
          return;
        }

        if (touchTotalMove > 8) {
          suppressNextClick = true;
          nodes.forEach((n) => n.cancelPress());
        }

        touchLastY = y;
        e.preventDefault();
        touchMovedEvents = true;
        applyScrollDelta(dyRaw * 1.45);
      },
      { passive: false },
    ]);

    swipe.push([
      "touchend",
      () => {
        // Every real swipe moves one event on, so it can never bounce back and hold the person
        const moved = touchLastY === null ? 0 : touchStartY - touchLastY;
        if (touchMovedEvents && Math.abs(moved) > 24) goTo(touchIdx + Math.sign(moved));
        touchLastY = null;
        touchStartX = null;
        touchStartY = null;
        if (touchTotalMove > 8) {
          setTimeout(() => {
            suppressNextClick = false;
          }, 80);
        }
      },
      { passive: true },
    ]);

    swipe.push([
      "touchcancel",
      () => {
        touchLastY = null;
        touchStartX = null;
        touchStartY = null;
        suppressNextClick = false;
      },
      { passive: true },
    ]);

    if (hold) hold.start();
    else setSwipe(!holdQuery.matches);

    // Scoped keyboard navigation (only when hovering right zone or focus is inside this section)
    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const focusInside = section.contains(document.activeElement);
      if (!isHovered && !focusInside) return;
      if (e.target.closest && e.target.closest("input")) return;

      // Up and down are always the browser's own scrolling
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      const dest = currentIdx() + dir;
      if (!dir || dest < 0 || dest > last) return; // at the ends the key goes back to the page
      e.preventDefault();
      goTo(dest);
    });

    let lastTime = performance.now();

    function render(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;

      if (isHeld()) targetPos = heldPos();

      if (prefersReducedMotion) {
        currentPos = clamp(Math.round(targetPos), 0, EVENTS.length - 1);
        wheelVel = 0;
      } else {
        const force = (targetPos - currentPos) * scrollPhysics.wheelStiff;
        wheelVel += (force - wheelVel * scrollPhysics.wheelDamp) * dt;
        currentPos += wheelVel * dt;
      }

      updateCounter(clamp(Math.round(currentPos), 0, EVENTS.length - 1));

      const g = geometry;
      guide.style.width = `${g.R * 2}px`;
      guide.style.height = `${g.R * 2}px`;
      guide.style.left = `${g.cx - g.R}px`;
      guide.style.top = `${g.cy - g.R}px`;

      const maxR = Math.hypot(g.cardW, g.cardH) + 28;
      const scrollSkewY = clamp(wheelVel * -1.45, -2.4, 2.4);
      const photoDriftY = clamp(wheelVel * -4, -10, 10);
      const lagTarget = clamp(wheelVel * 5.2, -12, 12);

      nodes.forEach((n, i) => {
        const offset = i - currentPos;
        const absOff = Math.abs(offset);
        const theta = offset * SILK_ANIM.angleStep;

        const x = g.cx - g.R * Math.cos(theta);
        const y = g.cy + g.R * Math.sin(theta) - g.aboveShift * smoothstep(-offset);

        const targetBloom = clamp(1 - absOff / 0.66, 0, 1);

        if (prefersReducedMotion) {
          n.bloom = targetBloom;
          n.bloomVel = 0;
          n.bubbleLagY = 0;
          n.bubbleLagVel = 0;
          n.press = 0;
          n.pressVel = 0;
          n.tiltX = 0;
          n.tiltXVel = 0;
          n.tiltY = 0;
          n.tiltYVel = 0;
          n.lift = n.isLifted ? 1 : 0;
          n.liftVel = 0;
        } else {
          const closing = targetBloom < n.bloom;
          const bStiff = closing ? SILK_ANIM.bloomStiff * 1.45 : SILK_ANIM.bloomStiff;
          const bDamp = closing ? SILK_ANIM.bloomDamp * 1.32 : SILK_ANIM.bloomDamp;
          n.bloomVel += ((targetBloom - n.bloom) * bStiff - n.bloomVel * bDamp) * dt;
          n.bloom = clamp(n.bloom + n.bloomVel * dt, 0, 1.08);

          n.bubbleLagVel += ((lagTarget - n.bubbleLagY) * 140 - n.bubbleLagVel * 14) * dt;
          n.bubbleLagY += n.bubbleLagVel * dt;

          const pressTarget = n.isPressed ? -0.022 * intensityGain : 0;
          const tiltYTarget = n.isPressed ? n.tapNx * 3.8 * placementGain : 0;
          const tiltXTarget = n.isPressed ? -n.tapNy * 5.6 * placementGain : 0;

          n.pressVel += ((pressTarget - n.press) * pressStiff - n.pressVel * pressDamp) * dt;
          n.press = clamp(n.press + n.pressVel * dt, -0.08, 0.06);

          n.tiltXVel += ((tiltXTarget - n.tiltX) * tiltStiff - n.tiltXVel * tiltDamp) * dt;
          n.tiltX = clamp(n.tiltX + n.tiltXVel * dt, -16, 16);

          n.tiltYVel += ((tiltYTarget - n.tiltY) * tiltStiff - n.tiltYVel * tiltDamp) * dt;
          n.tiltY = clamp(n.tiltY + n.tiltYVel * dt, -12, 12);

          // The lift gives way while the wave is moving
          const liftTarget = n.isLifted ? 1 - smoothstep(Math.abs(wheelVel) / 1.4) : 0;
          n.liftVel += ((liftTarget - n.lift) * LIFT.stiff - n.liftVel * LIFT.damp) * dt;
          n.lift = clamp(n.lift + n.liftVel * dt, 0, 1.1);
        }

        const b01 = clamp(n.bloom, 0, 1);
        const eCubic = easeOutCubic(b01);
        const eQuint = easeOutQuint(b01);

        // growing on hover pushes the bubble in, never out past the window
        const clampedX = Math.min(
          x,
          g.W - g.rightMargin * (1 + n.lift * LIFT.grow * (1 - eCubic))
        );
        const liftY = n.lift * lerp(LIFT.rise, LIFT.cardRise, eCubic);
        const anchorY = clamp(y, g.edgeY, g.H - g.edgeY) - eCubic * g.cardHalfH - liftY;
        const itemOpacity =
          absOff > 2.2
            ? 0
            : clamp(1 - Math.max(0, absOff - 1.15) * 0.9, 0, 1) *
              lerp(1, offset < 0 ? g.farRoomAbove : g.farRoom, clamp(absOff - 1, 0, 1));

        n.el.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${anchorY.toFixed(2)}px, 0)`;
        n.el.style.opacity = itemOpacity.toFixed(3);
        n.el.style.zIndex = String(Math.round(20 - absOff * 5) + (n.lift > 0.02 ? 20 : 0));
        n.el.style.pointerEvents = itemOpacity < 0.05 ? "none" : "";
        n.el.classList.toggle("events-item--active", b01 > 0.52);

        const shellAlpha = smoothstep((b01 - 0.04) / 0.28);
        const radius = lerp(30, maxR, eCubic);
        const bloomScale = lerp(0.91, 1, eCubic);
        n.shell.style.opacity = shellAlpha.toFixed(3);
        n.shell.style.visibility = shellAlpha < 0.01 ? "hidden" : "";
        n.shell.style.transform = `translate3d(${lerp(6, 0, eCubic).toFixed(2)}px, ${lerp(-2, 0, eCubic).toFixed(2)}px, 0) skewY(${scrollSkewY.toFixed(2)}deg) scale(${bloomScale.toFixed(4)})`;
        n.shell.style.clipPath = `circle(${radius.toFixed(1)}px at calc(100% - ${g.overhang}px) 0px)`;

        const cardScale = 1 + n.press;
        const hasTilt = Math.abs(n.tiltX) > 0.01 || Math.abs(n.tiltY) > 0.01;
        const tiltPart = hasTilt
          ? `perspective(900px) rotateX(${n.tiltX.toFixed(2)}deg) rotateY(${n.tiltY.toFixed(2)}deg) `
          : "";
        n.reactive.style.transform = `${tiltPart}scale(${cardScale.toFixed(4)})`;

        const photoScale = lerp(1.09, 1, eQuint) * (1 - n.press * 0.55);
        const photoShiftX = clamp(-n.tiltY * 0.65, -8, 8);
        const photoShiftY = photoDriftY + clamp(n.tiltX * 0.55, -8, 8);
        n.photo.style.transform = `translate3d(${photoShiftX.toFixed(2)}px, ${photoShiftY.toFixed(2)}px, 0) scale(${photoScale.toFixed(4)})`;

        const copyT = smoothstep((b01 - 0.32) / 0.68);
        n.body.style.opacity = copyT.toFixed(3);
        n.body.style.transform = `translateY(${lerp(9, 0, copyT).toFixed(2)}px)`;

        const scrollPulse = 1 + Math.sin(b01 * Math.PI) * 0.065;
        const bScale = scrollPulse * (1 + n.press * 1.45) * (1 + n.lift * LIFT.grow * (1 - eCubic));
        const bTiltPart = hasTilt
          ? `perspective(600px) rotateX(${(n.tiltX * 0.9).toFixed(2)}deg) rotateY(${(n.tiltY * 0.9).toFixed(2)}deg) `
          : "";
        n.bubble.style.transform = `${bTiltPart}translate3d(0, ${n.bubbleLagY.toFixed(2)}px, 0) scale(${bScale.toFixed(4)})`;

        const labelVis = smoothstep(1 - b01 * 2.1);
        const tiltDeg = clamp(offset * SILK_ANIM.tiltScale * (1 - b01), -11, 11);
        const labelScale =
          lerp(SILK_ANIM.neighborScale, 1, 1 - clamp(absOff - 0.5, 0, 1) * 0.4) *
          (1 + n.press * 0.8);
        n.label.style.opacity = labelVis.toFixed(3);
        n.label.style.transform = `translate3d(${lerp(-18, 0, labelVis).toFixed(2)}px, -50%, 0) rotate(${tiltDeg.toFixed(2)}deg) scale(${labelScale.toFixed(4)})`;
      });

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  function boot() {
    document.querySelectorAll(".events").forEach(initEventsSection);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
