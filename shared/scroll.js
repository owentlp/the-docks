/* The Docks scroll feel, for every page of the site. Guide: SCROLL.md.
   One continuous, slightly heavy page: every scroll moves it, and as a flick weakens the next
   section draws it gently into place. Change the feel here and nowhere else. */
(() => {
  // chosen on 2026-12-14: "Heavy" at weight 20%, settle 0.80 s, intensity 25%
  const WEIGHT = .2;
  const SETTLE = 800;      // ms
  const INTENSITY = .25;   // how far [data-scroll-focus] parts sit back and fade

  const GAIN = .65;        // page movement per swipe, before the weight
  const RELEASE = .7;      // a flick is let go once it falls to this share of its strongest step
  const SLOW = 1.35;       // longer glide

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
  const smooth = t => { const c = clamp(t); return c * c * (3 - 2 * c); };
  const gain = GAIN * lerp(1.25, .6, WEIGHT);
  // Areas with their own motion, which this script stays out of. The events cards (.events-right)
  // are listed here so their animation is never affected, wherever the section is placed.
  const OWN = '[data-scroll-ignore]';
  const PEEK = 56;          // how much of the footer shows under the last screen

  const header = document.querySelector('[data-scroll-header], section.header');
  const footer = document.querySelector('footer.footer');
  const screens = [...document.querySelectorAll('[data-screen]')];
  if (!screens.length) return;
  root.classList.add('docks-scroll');
  header?.setAttribute('data-scroll-header', '');

  // one screen is measured against the smallest window, so a phone's toolbar
  // sliding away does not resize sections or move the page
  const probe = document.body.appendChild(document.createElement('div'));
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  const touchDevice = matchMedia('(pointer: coarse)');
  let room = 1, top = 0, max = 0, wide = innerWidth;
  let rests = [0], zones = [];          // resting points, and stretches that scroll with no pull
  let pos = scrollY, vel = 0, target = scrollY;
  let settling = false, frame = 0, then = 0, written = 0, guiding = 0;
  let idle = 0, anchor = 0, lastTime = 0, lastSign = 0, touching = false;
  let level = 0, peak = 0, since = 0, steady = 0, spent = false;   // the flick being read

  const locked = () => root.classList.contains('scroll-locked');
  const free = y => zones.some(([a, b]) => y > a + 1 && y < b - 1);
  const nearest = y => rests.reduce((best, r, k) => Math.abs(r - y) < Math.abs(rests[best] - y) ? k : best, 0);
  // the resting point behind you, seen from the way you are scrolling: a push never sends you back
  const behind = (y, way) => {
    if (way < 0) { const k = rests.findIndex(r => r >= y - 2); return k < 0 ? rests.length - 1 : k; }
    return Math.max(rests.findLastIndex(r => r <= y + 2), 0);
  };
  // 1 = the page moves exactly with the finger; a little less near a resting point
  const give = y => free(y) ? 1
    : lerp(1 - .3 * WEIGHT, 1, smooth(Math.abs(y - rests[nearest(y)]) / ((.08 + .2 * WEIGHT) * room)));

  /* ---------- movement ---------- */

  function run() {
    if (frame) return;
    then = performance.now();
    frame = requestAnimationFrame(step);
  }
  // critically damped spring: keeps its speed when redirected, never overshoots
  function step(now) {
    const dt = Math.min((now - then) / 1000, 1 / 30);
    then = now;
    // while you scroll, the page trails your fingers a little
    let w = 6.6 / (.24 * SLOW * lerp(.8, 1.4, WEIGHT));
    if (settling) {
      const full = 6.6 / (SETTLE / 1000 * SLOW * lerp(.85, 1.3, WEIGHT));
      const gap = target - pos, toward = gap * vel > 0 && Math.abs(gap) > 1;
      // already moving that way: keep the speed and only slow down; from still: build gently
      w = toward && Math.abs(vel / gap) > full * .45 ? Math.abs(vel / gap)
        : full * lerp(.45, 1, smooth((now - guiding) / 300));
    }
    const d = pos - target, b = vel + w * d, e = Math.exp(-w * dt);
    pos = target + (d + b * dt) * e;
    vel = (vel - w * b * dt) * e;
    const done = Math.abs(pos - target) < .4 && Math.abs(vel) < 6;
    if (done) { pos = target; vel = 0; }
    written = pos;
    scrollTo({ top: pos, behavior: 'instant' });
    draw();
    frame = done ? 0 : requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(idle);
    pos = target = scrollY;
    vel = 0;
  }
  function glideTo(k) {
    clearTimeout(idle);
    anchor = clamp(k, 0, rests.length - 1);
    target = rests[anchor];
    settling = true;
    guiding = performance.now();
    if (reduced.matches) { scrollTo({ top: target, behavior: 'instant' }); pos = target; draw(); }
    else run();
  }
  // the flick is over: carry on to the next resting point, or fall back
  function settle() {
    if (touching || locked() || free(target)) return;
    spent = true;
    const commit = Math.min(.06 * room, 55 * gain);
    const travel = target - rests[anchor];
    let k = nearest(target);
    if (travel > commit) k = Math.max(k, anchor + 1);
    else if (travel < -commit) k = Math.min(k, anchor - 1);
    else k = anchor;
    if (lastSign && Math.sign(travel) !== lastSign) k = anchor;   // still short of it: carry on
    glideTo(k);
  }
  function waitToSettle() {
    clearTimeout(idle);
    // a phone's own momentum can stutter, so wait a little longer on touch
    idle = setTimeout(settle, touchDevice.matches ? 140 : 55);
  }

  /* ---------- input ---------- */

  // leave alone anything that scrolls by itself
  function ownScroll(el, way) {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.matches(OWN)) return true;
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)
        && (way > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
    }
    return false;
  }

  addEventListener('wheel', e => {
    // defaultPrevented: a component (the events carousel, the map) has already used this scroll
    if (e.ctrlKey || e.defaultPrevented) return;
    if (locked()) return e.preventDefault();
    if (reduced.matches) return;
    const raw = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? room : 1);
    const size = Math.abs(raw), sign = Math.sign(raw);
    if (!sign || Math.abs(e.deltaX) > size || ownScroll(e.target, sign)) return;
    e.preventDefault();

    // a new push: after a pause, the other way, or clearly stronger than what the flick faded to
    const fresh = e.timeStamp - lastTime > (spent ? 85 : 170) || sign !== lastSign
      || (size > 14 && size > level * 2.2 && since > 3);
    lastTime = e.timeStamp; lastSign = sign;
    if (fresh) { level = size; peak = size; since = 0; steady = 0; spent = false; anchor = behind(pos, sign); }
    else {
      steady = size >= level * .97 ? steady + 1 : 0;
      level = level * .6 + size * .4;
      if (level >= peak) { peak = level; since = 0; } else since++;
    }
    if (spent) {
      // ignore the rest of a released flick, unless it stops fading: then the fingers are still there
      if (!(steady >= 6 && size >= 8)) return;
      spent = false; peak = level; since = 0; anchor = behind(pos, sign);
    }
    if (settling) { target = pos; settling = false; }
    target = clamp(target + clamp(raw, -room * .35, room * .35) * gain * give(target), 0, max);
    run();
    if (peak >= 10 && since >= 3 && level < peak * RELEASE && !free(target)) { clearTimeout(idle); return settle(); }
    waitToSettle();
  }, { passive: false });

  // scrollbar, find-in-page, focus and touch: follow them, then guide
  addEventListener('scroll', () => {
    draw();
    if (frame && Math.abs(scrollY - written) <= 2) return;
    if (!frame && Math.abs(scrollY - pos) <= 1) return;
    cancelAnimationFrame(frame); frame = 0;
    if (!touching && settling) anchor = nearest(pos);
    lastSign = 0;
    settling = false;
    pos = target = scrollY; vel = 0;
    if (!reduced.matches) waitToSettle();
  }, { passive: true });
  let touchFrom = 0;
  addEventListener('touchstart', () => { touching = true; lastSign = 0; stop(); touchFrom = scrollY; anchor = nearest(scrollY); }, { passive: true });
  // only guide the page if the swipe moved it: swiping the event cards must leave it alone
  const lift = () => { touching = false; pos = target = scrollY; if (Math.abs(scrollY - touchFrom) > 2) waitToSettle(); };
  addEventListener('touchend', lift, { passive: true });
  addEventListener('touchcancel', lift, { passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') stop(); });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || locked()) return;
    if (e.target.closest?.(`input, textarea, select, [contenteditable], ${OWN}`)) return;
    // arrows belong to the event cards while the pointer is on them or focus is in their section
    if (e.key.startsWith('Arrow') && (e.target.closest?.('.events') || document.querySelector('[data-scroll-ignore]:hover'))) return;
    const space = e.key === ' ' && !e.target.closest?.('button, a');
    const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (space && !e.shiftKey);
    const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (space && e.shiftKey);
    const here = settling ? target : scrollY;
    if ((down || up) && free(here)) return;   // inside a tall section: scroll as usual
    let k = null;
    if (down) k = rests.findIndex(r => r > here + 2);
    else if (up) k = rests.findLastIndex(r => r < here - 2);
    else if (e.key === 'Home') k = 0;
    else if (e.key === 'End') k = rests.length - 1;
    if (k === null || k < 0) return;
    e.preventDefault();
    pos = scrollY;
    glideTo(k);
  });

  /* ---------- sections sit back until they reach their place ---------- */

  const parts = screens.map(s => [...s.querySelectorAll('[data-scroll-focus]')]);
  let ticks = null;
  function draw() {
    if (header) {
      // the header fades up and out as the page leaves the top, so it never sits over the content
      const p = smooth(scrollY / (header.offsetHeight || 95));
      header.style.filter = p ? `opacity(${1 - p})` : '';
      header.style.translate = p && !reduced.matches ? `0 ${-24 * p}px` : '';
    }
    let near = 0;
    screens.forEach((s, k) => {
      const box = s.getBoundingClientRect();
      // o: how far out of place, in window heights; 0 while a tall section fills the window
      const o = box.top > top ? (box.top - top) / room : Math.max(0, top + room - box.bottom) / room;
      if (box.top - top < room / 2) near = k;
      const away = reduced.matches ? 0 : smooth(o);
      for (const el of parts[k]) {
        el.style.transform = away ? `scale(${1 - .18 * INTENSITY * away})` : '';
        el.style.opacity = away ? 1 - .9 * INTENSITY * away : '';
      }
    });
    if (!ticks) return;
    [...ticks.children].forEach((t, k) => t.setAttribute('aria-current', k === near));
    ticks.classList.toggle('light', screens[near].dataset.tone === 'dark');
  }

  // optional section marks on the right: <body data-scroll-ticks>
  if (document.body.hasAttribute('data-scroll-ticks')) {
    ticks = document.body.appendChild(document.createElement('nav'));
    ticks.className = 'scroll-ticks';
    ticks.setAttribute('aria-label', 'Sections');
    screens.forEach((s, n) => {
      const t = ticks.appendChild(document.createElement('button'));
      t.type = 'button';
      t.setAttribute('aria-label', s.getAttribute('aria-label') || `Section ${n + 1}`);
      t.addEventListener('click', () => { pos = scrollY; glideTo(nearest(s.getBoundingClientRect().top + scrollY - top)); });
    });
  }

  /* ---------- layout ---------- */

  function layout() {
    top = 0;
    room = probe.offsetHeight || innerHeight;
    root.style.setProperty('--screen', `${room}px`);
    max = Math.max(0, root.scrollHeight - innerHeight);
    const head = header?.offsetHeight ?? 0;
    const points = [], open = [];
    let end = null;
    screens.forEach((s, n) => {
      const at = s.getBoundingClientRect().top + scrollY;
      const from = end === null && at <= head + 2 ? 0 : at;   // the header belongs to the first screen
      const next = at + s.offsetHeight;
      const view = footer && n === screens.length - 1 ? room - PEEK : room;
      // anything between two screens that is not marked scrolls freely
      if (end !== null && from - end > 2) { points.push(end); open.push([end, from]); }
      points.push(from);
      if (next - from > view + 2) { points.push(next - view); open.push([from, next - view]); }
      end = next;
    });
    // past the last resting point the footer scrolls freely
    const last = Math.min(max, Math.max(0, ...points));
    if (max - last > 2) { points.push(max); open.push([last, max]); }
    // a tall last screen: draw the page to where 64px of footer shows, from a little way either side
    if (footer && last > 0) {
      const near = .15 * room;
      for (const zone of open) {
        if (Math.abs(zone[1] - last) < 2) zone[1] = Math.max(zone[0], last - near);
        else if (Math.abs(zone[0] - last) < 2) zone[0] = Math.min(zone[1], last + near);
      }
    }
    rests = [...new Set(points.map(y => Math.round(clamp(y, 0, max))))].sort((a, b) => a - b);
    zones = open;
    draw();
  }

  const hold = e => e.preventDefault();
  // Pages with an opening animation hold the scroll until it has played.
  window.DocksScroll = {
    lock() { stop(); root.classList.add('scroll-locked'); addEventListener('touchmove', hold, { passive: false }); },
    unlock() { root.classList.remove('scroll-locked'); removeEventListener('touchmove', hold); stop(); layout(); },
    // glide, with the site's own motion, to the resting point nearest a page position (used by the recap page)
    glide(y) { if (locked()) return; layout(); pos = scrollY; glideTo(nearest(y)); },
    rests: () => rests.slice(),
  };

  layout();
  addEventListener('load', layout);
  addEventListener('resize', () => {
    // on a phone, a height-only change is the toolbar: leave the page where it is
    if (touchDevice.matches && innerWidth === wide) return layout();
    wide = innerWidth;
    const k = nearest(scrollY);
    stop(); layout();
    scrollTo({ top: rests[Math.min(k, rests.length - 1)], behavior: 'instant' });
    pos = target = scrollY; anchor = k;
  });
  new ResizeObserver(() => layout()).observe(document.body);
})();
