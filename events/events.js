/* ==========================================================================
   Events — "This Month" Silk Wave Section (Final Production Script)
   - Scoped strictly to <section class="events"> (no global leaks or side effects)
   - Silk Wave scroll @ 45% stickiness
   - Liquid Cushion tap @ 10% intensity, 800ms duration, 15% tap placement
   - 02 Soft Blip tap sound @ 25% volume (Web Audio API, zero audio files)
   - RSVP email sign-up: Liquid Stretch unfurl, Roll Up checkmark
   - Full mouse, trackpad, keyboard, and phone touch support
   ========================================================================== */

(() => {
  "use strict";

  // Locked motion & sound defaults
  const STICKINESS = 45;
  const CUSHION_INTENSITY = 10;
  const CUSHION_DURATION_MS = 800;
  const TAP_PLACEMENT = 15;
  const SOUND_VOLUME = 0.25;

  // RSVP email sign-up, study 4D Roll Up (there is no sending pause)
  const SIGNUP = {
    openMs: 640,
    delayMs: 120,
    checkMs: 800,
    intensity: 0.45,
    press: 0.55,
    width: 190, // narrower when the card's text column is
  };

  const SILK_ANIM = {
    bloomStiff: 58,
    bloomDamp: 14.8,
    tiltScale: -8.5,
    neighborScale: 0.95,
    angleStep: 0.6,
  };

  // June events (Figma node 126:159) — all relative asset paths
  const EVENTS = [
    {
      id: "salsa",
      date: "1-3",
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

    return function play(panNorm, pitch = 1) {
      const audioCtx = ensureContext();
      if (!audioCtx || !masterGain || !reverbNode) return;

      const t = audioCtx.currentTime + 0.003;
      const drift = pitch * (1 + (Math.random() - 0.5) * 0.04);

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

  // RSVP link that unfurls into an email sign-up (Figma node 166:283)
  function createSignup(ev, section) {
    const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
    const spring = () => ({ v: 0, vel: 0, to: 0 });
    function stepSpring(s, dt, response, bounce) {
      const k = (2 * Math.PI / response) ** 2;
      const c = 4 * Math.PI * (1 - bounce) / response;
      for (let i = 0, h = dt / 4; i < 4; i++) {
        s.vel += ((s.to - s.v) * k - s.vel * c) * h;
        s.v += s.vel * h;
      }
      if (Math.abs(s.to - s.v) < 0.0005 && Math.abs(s.vel) < 0.005) {
        s.v = s.to;
        s.vel = 0;
        return false;
      }
      return true;
    }

    const el = document.createElement("div");
    el.className = "events-signup";
    el.innerHTML = `
      <button class="events-card-rsvp" type="button" data-events-rsvp="${ev.id}" aria-expanded="false">${ev.rsvp}</button>
      <form class="events-signup-form" novalidate inert>
        <span class="events-signup-shell" aria-hidden="true"></span>
        <span class="events-signup-field">
          <input class="events-signup-input" type="email" name="email" autocomplete="email" placeholder="Email Address" aria-label="Email address for ${ev.title}">
          <span class="events-signup-thanks" role="status"></span>
        </span>
        <button class="events-signup-go" type="submit" aria-label="Sign up">
          <span class="events-signup-disc"></span>
          <svg viewBox="0 0 29 29" width="29" height="29" fill="none" aria-hidden="true">
            <circle class="events-signup-ring" cx="14.5" cy="14.5" r="14" />
            <path class="events-signup-arrow" d="M9 14.5 H21.2 M17.9 11 L21.4 14.5 L17.9 18" />
            <path class="events-signup-check" d="M9.2 14.8 L13 18.6 L20.2 11" />
          </svg>
        </button>
      </form>`;

    const q = (sel) => el.querySelector(sel);
    const link = q(".events-card-rsvp");
    const form = q(".events-signup-form");
    const shell = q(".events-signup-shell");
    const field = q(".events-signup-field");
    const input = q(".events-signup-input");
    const thanks = q(".events-signup-thanks");
    const go = q(".events-signup-go");
    const disc = q(".events-signup-disc");
    const ring = q(".events-signup-ring");
    const arrow = q(".events-signup-arrow");
    const check = q(".events-signup-check");

    const open = spring();
    const content = spring();
    const done = spring();
    const shake = spring();
    const pressLink = spring();
    const pressGo = spring();
    const pressBar = spring();
    const tap = { x: 0, y: 0 };
    let state = "closed";
    let contentIn = 0; // seconds until the field fades in
    let dirty = false;

    function reset() {
      [open, content, done, shake, pressLink, pressGo, pressBar].forEach((s) => {
        s.v = s.vel = s.to = 0;
      });
      state = "closed";
      contentIn = 0;
      input.value = "";
      input.readOnly = false;
      thanks.textContent = "";
      form.inert = true;
      link.inert = false;
      link.setAttribute("aria-expanded", "false");
      el.classList.remove("events-signup--invalid");
      dirty = true;
    }

    function bindPress(target, s) {
      target.addEventListener("pointerdown", (e) => {
        const r = target.getBoundingClientRect();
        tap.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        tap.y = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        s.to = 1;
        s.vel += 9; // so a very quick tap still reads as a press
        dirty = true;
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach((type) =>
        target.addEventListener(type, () => {
          if (!s.to) return;
          s.to = 0;
          dirty = true;
        })
      );
    }

    // The sign-up never presses the card or steps the carousel
    ["pointerdown", "click", "keydown"].forEach((type) =>
      el.addEventListener(type, (e) => e.stopPropagation())
    );
    bindPress(link, pressLink);
    bindPress(go, pressGo);
    bindPress(field, pressBar);
    link.addEventListener("pointerdown", () => playSoftBlip(0));
    go.addEventListener("pointerdown", () => playSoftBlip(0, 1.12));

    link.addEventListener("click", () => {
      section.dispatchEvent(new CustomEvent("events:rsvp", { bubbles: true, detail: ev }));
      state = "open";
      form.inert = false;
      link.inert = true;
      link.setAttribute("aria-expanded", "true");
      open.to = 1;
      contentIn = (SIGNUP.delayMs + SIGNUP.openMs * 0.25) / 1000;
      dirty = true;
      form.style.visibility = "visible"; // a hidden field cannot take focus
      input.focus({ preventScroll: true });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (state !== "open") return;
      const email = input.value.trim();
      dirty = true;
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        el.classList.add("events-signup--invalid");
        shake.vel += 90 + SIGNUP.intensity * 200;
        input.focus({ preventScroll: true });
        return;
      }
      state = "done";
      input.readOnly = true;
      done.to = 1;
      thanks.textContent = "You’re on the list";
      playSoftBlip(0, 1.5);
      section.dispatchEvent(
        new CustomEvent("events:signup", { bubbles: true, detail: { event: ev, email } })
      );
    });

    input.addEventListener("input", () => el.classList.remove("events-signup--invalid"));
    el.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || state !== "open") return;
      reset(); // keyboard actions do not animate
      link.focus({ preventScroll: true });
    });

    function draw() {
      const I = SIGNUP.intensity;
      const W = el.offsetWidth || SIGNUP.width;
      const o = open.v;
      const c = clamp(o, 0, 1);
      const q01 = clamp(content.v, 0, 1);
      const depth = SIGNUP.press * 0.12;

      // the link lifts away
      link.style.transform = `translateY(${(-7 * seg(c, 0, 0.45)).toFixed(2)}px) scale(${(1 - pressLink.v * depth).toFixed(4)})`;
      const linkOpacity = 1 - seg(c, 0, 0.35);
      link.style.opacity = linkOpacity.toFixed(3);
      link.style.visibility = linkOpacity < 0.01 ? "hidden" : "visible";
      link.style.filter = c > 0 && c < 1 ? `blur(${(seg(c, 0, 0.35) * 2).toFixed(2)}px)` : "none";

      // Liquid Stretch: a drop that stretches into the bar with a little squash
      const stretch = seg(o, 0.12, 1) + Math.max(0, o - 1);
      const squash = clamp(Math.abs(open.vel) * I * 0.085, 0, 0.3);
      const shellW = lerp(33, W, stretch);
      const shellH = 33 * (1 - squash);
      shell.style.width = `${shellW.toFixed(2)}px`;
      shell.style.height = `${shellH.toFixed(2)}px`;
      shell.style.transform = `translateY(${((33 - shellH) / 2).toFixed(2)}px)`;

      // the bar leans toward the point you press, like the card's cushion
      const press = pressGo.v + pressBar.v;
      const lean = press * SIGNUP.press;
      form.style.visibility = c > 0.001 ? "visible" : "hidden";
      form.style.opacity = seg(c, 0, 0.15).toFixed(3);
      form.style.transform =
        `translateX(${shake.v.toFixed(2)}px) perspective(500px) ` +
        `rotateY(${(tap.x * lean * 7).toFixed(2)}deg) rotateX(${(-tap.y * lean * 9).toFixed(2)}deg) ` +
        `scale(${(1 - press * depth * 0.35).toFixed(4)})`;

      field.style.opacity = q01.toFixed(3);
      field.style.transform = `translateX(${((1 - q01) * -8).toFixed(2)}px)`;
      field.style.filter = q01 < 0.99 ? `blur(${((1 - q01) * 2).toFixed(2)}px)` : "none";

      // arrow button
      const d = done.v;
      const dc = clamp(d, 0, 1);
      const pop = 1 + Math.sin(dc * Math.PI) * I * 0.22 + Math.max(0, d - 1) * 0.6;
      const goScale = lerp(0.5, 1, seg(c, 0, 0.3)) * (1 - squash * 0.5) * (1 - pressGo.v * depth * 1.3) * pop;
      go.style.opacity = seg(c, 0, 0.2).toFixed(3);
      go.style.transform = `translateX(${(shellW - 32).toFixed(2)}px) scale(${goScale.toFixed(4)})`;

      // Roll Up: the arrow leaves upward, the check arrives from below
      const out = smoothstep(seg(dc, 0, 0.7));
      const into = smoothstep(seg(dc, 0.25, 1)) + Math.max(0, d - 1);
      disc.style.opacity = seg(dc, 0, 0.45).toFixed(3);
      ring.style.opacity = (1 - seg(dc, 0, 0.4)).toFixed(3);
      arrow.setAttribute("transform", `translate(0 ${(-out * 22).toFixed(2)})`);
      check.setAttribute("transform", `translate(0 ${((1 - into) * 20).toFixed(2)})`);
      check.style.opacity = dc > 0.25 ? 1 : 0;

      // confirmation text
      const t = smoothstep(seg(dc, 0.15, 0.85));
      input.style.opacity = (1 - seg(dc, 0, 0.4)).toFixed(3);
      thanks.style.opacity = t.toFixed(3);
      thanks.style.transform = `translateY(${((1 - t) * 7).toFixed(2)}px)`;
      thanks.style.filter = t > 0 && t < 1 ? `blur(${((1 - t) * 2).toFixed(2)}px)` : "none";
    }

    function step(dt, reducedMotion, isCardOpen) {
      // never leave the cursor in a card that has scrolled away
      if (!isCardOpen && document.activeElement === input) input.blur();

      if (contentIn > 0) {
        contentIn -= dt;
        if (contentIn <= 0) content.to = 1;
      }
      let moving = contentIn > 0;
      const bounce = SIGNUP.intensity * 0.42;
      const run = (s, ms, b) => {
        if (reducedMotion) {
          s.v = s.to;
          s.vel = 0;
          return;
        }
        moving = stepSpring(s, dt, ms / 1000, b) || moving;
      };
      run(open, SIGNUP.openMs * 0.85, bounce);
      run(content, SIGNUP.openMs * 0.6, 0);
      run(done, SIGNUP.checkMs * 0.85, bounce);
      run(shake, 220, 0.75);
      [pressLink, pressGo, pressBar].forEach((p) => run(p, 190, p.to ? 0 : bounce));
      if (moving || dirty) draw();
      dirty = moving;
    }

    return { el, step };
  }

  function initEventsSection(section) {
    if (!section || section.dataset.eventsInitialized === "true") return;
    section.dataset.eventsInitialized = "true";

    const rightZone = section.querySelector("[data-events-right]");
    const stage = section.querySelector("[data-events-stage]");
    const guide = section.querySelector("[data-events-guide]");
    const counterEl = section.querySelector("[data-events-counter]");
    const prevBtn = section.querySelector("[data-events-prev]");
    const nextBtn = section.querySelector("[data-events-next]");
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

    function goTo(idx) {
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
      if (prevBtn) prevBtn.disabled = idx <= 0;
      if (nextBtn) nextBtn.disabled = idx >= EVENTS.length - 1;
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
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="events-bubble-wrap">
          <div class="events-bubble">${ev.date}</div>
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
      };

      if (ev.rsvp) {
        node.signup = createSignup(ev, section);
        el.querySelector(".events-card-copy").appendChild(node.signup.el);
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
        if (Math.round(targetPos) !== i) {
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
      const R = isPhone ? clamp(H * 0.46, 250, 340) : clamp(H * 0.48, 340, 460);
      const apexX = W - (isPhone ? 44 : isCompact ? 74 : 108);
      const rightMargin = isPhone ? 24 : 36;

      geometry = {
        W,
        H,
        R,
        cx: apexX + R,
        cy: H * (isPhone ? 0.56 : 0.54),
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

    // The cards only take over the scroll close to them: within 32px of the furthest edge of any
    // card or date on show. Anywhere else the page scrolls.
    const ZONE = 32;
    function nearCards(x, y) {
      const frame = section.getBoundingClientRect();
      let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
      rightZone.querySelectorAll(".events-card-shell, .events-bubble, .events-collapsed").forEach((el) => {
        let seen = 1;
        for (let n = el; n && n !== rightZone; n = n.parentElement) {
          const c = getComputedStyle(n);
          seen *= c.visibility === "hidden" || c.display === "none" ? 0 : +c.opacity;
        }
        const box = el.getBoundingClientRect();
        if (seen < 0.15 || !box.width || box.bottom < frame.top || box.top > frame.bottom) return;
        l = Math.min(l, box.left); r = Math.max(r, box.right);
        t = Math.min(t, Math.max(box.top, frame.top)); b = Math.max(b, Math.min(box.bottom, frame.bottom));
      });
      return x >= l - ZONE && x <= r + ZONE && y >= t - ZONE && y <= b + ZONE;
    }
    // who has a scroll is decided as it starts, so a page scroll is not caught half way
    let wheelAt = -Infinity, cardsHaveIt = false, mouse = null;
    window.addEventListener("wheel", (e) => {
      if (e.timeStamp - wheelAt > 200) cardsHaveIt = nearCards(e.clientX, e.clientY);
      wheelAt = e.timeStamp;
    }, { capture: true, passive: true });
    window.addEventListener("pointermove", (e) => { mouse = [e.clientX, e.clientY]; }, { passive: true });

    section.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || !cardsHaveIt) return;
        e.preventDefault();
        applyScrollDelta(e.deltaY);
      },
      { passive: false }
    );

    // Phone touch swipe support (releases cleanly to page scroll at top/bottom bounds)
    let touchLastY = null;
    let touchStartX = null;
    let touchStartY = null;
    let touchTotalMove = 0;

    rightZone.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1 || !nearCards(e.touches[0].clientX, e.touches[0].clientY)) { touchLastY = null; return; }
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchLastY = touchStartY;
        touchTotalMove = 0;
      },
      { passive: true }
    );

    rightZone.addEventListener(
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
        applyScrollDelta(dyRaw * 1.45);
      },
      { passive: false }
    );

    rightZone.addEventListener(
      "touchend",
      () => {
        touchLastY = null;
        touchStartX = null;
        touchStartY = null;
        if (touchTotalMove > 8) {
          setTimeout(() => {
            suppressNextClick = false;
          }, 80);
        }
      },
      { passive: true }
    );

    rightZone.addEventListener(
      "touchcancel",
      () => {
        touchLastY = null;
        touchStartX = null;
        touchStartY = null;
        suppressNextClick = false;
      },
      { passive: true }
    );

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        playSoftBlip(-0.12);
        goTo(Math.round(targetPos) - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        playSoftBlip(0.12);
        goTo(Math.round(targetPos) + 1);
      });
    }

    // Scoped keyboard navigation (only when hovering right zone or focus is inside this section)
    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const focusInside = section.contains(document.activeElement);
      if (!(mouse && nearCards(...mouse)) && !focusInside) return;

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        goTo(Math.round(targetPos) + 1);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(Math.round(targetPos) - 1);
      }
    }, true); // first in line, so the page does not scroll as well

    let lastTime = performance.now();

    function render(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;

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
        const y = g.cy + g.R * Math.sin(theta);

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
        }

        const b01 = clamp(n.bloom, 0, 1);
        if (n.signup) n.signup.step(dt, prefersReducedMotion, b01 > 0.52);
        const eCubic = easeOutCubic(b01);
        const eQuint = easeOutQuint(b01);

        const clampedX = Math.min(x, g.W - g.rightMargin);
        const anchorY = y - eCubic * g.cardHalfH;
        const itemOpacity =
          absOff > 2.2 ? 0 : clamp(1 - Math.max(0, absOff - 1.15) * 0.9, 0, 1);

        n.el.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${anchorY.toFixed(2)}px, 0)`;
        n.el.style.opacity = itemOpacity.toFixed(3);
        n.el.style.visibility = itemOpacity < 0.001 ? "hidden" : ""; // nothing clips it now, so it must not catch clicks
        n.el.style.zIndex = String(Math.round(20 - absOff * 5));
        n.el.classList.toggle("events-item--active", b01 > 0.52);

        const shellAlpha = smoothstep((b01 - 0.04) / 0.28);
        const radius = lerp(30, maxR, eCubic);
        const bloomScale = lerp(0.91, 1, eCubic);
        n.shell.style.opacity = shellAlpha.toFixed(3);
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
        const bScale = scrollPulse * (1 + n.press * 1.45);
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
