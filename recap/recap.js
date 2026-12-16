/* Behind the Scenes (recap) page: the section list, the arrows, the lines that open, and the blueprint drawing.
   Moving the page is the site's own scroll (shared/scroll.js, DocksScroll.glide); nothing here sets its own scroll feel. */
(() => {
  const root = document.documentElement;
  const screens = [...document.querySelectorAll('.rc-screen')];
  const links = [...document.querySelectorAll('.rc-list a')];
  const steps = [...document.querySelectorAll('.rc-step')];
  const rail = document.querySelector('.rc-rail');
  const footer = document.querySelector('footer.footer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const OPEN = 900, CLOSE = 420;                       // ms
  const inOut = 'cubic-bezier(.65, 0, .35, 1)', out = 'cubic-bezier(.23, 1, .32, 1)';

  const pageTop = el => el.getBoundingClientRect().top + scrollY;
  const room = () => parseFloat(getComputedStyle(root).getPropertyValue('--screen')) || innerHeight;
  const startOf = k => (k <= 0 ? 0 : pageTop(screens[k]));          // the header belongs to the first screen
  const hasMore = k => !!screens[k]?.querySelector('.rc-more');       // some screens open nothing and lead straight on
  const railOf = k => Number(screens[k].dataset.rail);                // two screens can share one name in the list
  const firstOf = i => screens.findIndex(s => Number(s.dataset.rail) === i);
  const glide = y => (window.DocksScroll?.glide ? DocksScroll.glide(y) : scrollTo({ top: y, behavior: reduced.matches ? 'auto' : 'smooth' }));

  /* ---------- where we are ---------- */

  let here = -1;
  function current() {
    const line = scrollY + room() * .45;
    let k = 0;
    screens.forEach((s, i) => { if (startOf(i) <= line) k = i; });
    return k;
  }
  function mark() {
    const k = current();
    if (k !== here) {
      here = k;
      links.forEach((a, i) => {
        a.classList.toggle('is-current', i === railOf(k));
        if (i === railOf(k)) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
      });
      try { history.replaceState(null, '', k ? `#${screens[k].id}` : location.pathname + location.search); } catch {}
    }
    const at = where();
    steps[0].disabled = at.k === 0 && !at.panel;
    steps[1].disabled = at.k === screens.length - 1 && (at.panel || !hasMore(at.k));
    // the column steps aside once the footer comes up
    const foot = footer.getBoundingClientRect().top;
    rail.classList.toggle('is-away', foot < innerHeight * .7);
    rail.style.setProperty('--lift', `${Math.max(0, innerHeight - foot)}px`);   // the arrows stay clear of the footer's top edge
  }
  let queued = 0;
  addEventListener('scroll', () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; mark(); }); }, { passive: true });
  addEventListener('resize', mark);

  const goTo = k => { k = Math.max(0, Math.min(screens.length - 1, k)); aim = { k, panel: false, t: performance.now() }; glide(startOf(k)); };
  links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); goTo(firstOf(i)); }));

  /* ---------- the presentation: each step is a screen, then what its line opens ---------- */

  // where the page rests where an open line's content fills the window
  const panelRest = k => pageTop(screens[k]) + screens[k].offsetHeight - (k === screens.length - 1 ? room() - 56 : room());
  let aim = null;                                       // the last step asked for, while the page is still on its way
  function where() {
    if (aim && performance.now() - aim.t < 1400) return aim;
    const k = current(), s = screens[k];
    const panel = s.classList.contains('is-open') && scrollY > (startOf(k) + panelRest(k)) / 2;
    return { k, panel };
  }
  function show(k, panel) {
    const s = screens[k];
    aim = { k, panel, t: performance.now() };
    if (!panel) { glide(startOf(k)); return; }
    if (s.classList.contains('is-open')) glide(panelRest(k)); else toggle(s);
  }
  function step(way) {
    const { k, panel } = where();
    if (way > 0) {
      if (!panel && hasMore(k)) show(k, true);           // open what the line talks about
      else if (k < screens.length - 1) show(k + 1, false);
    } else if (panel) {
      aim = { k, panel: false, t: performance.now() };
      toggle(screens[k]);                                // fold it back up and return to the screen
    } else if (k > 0) show(k - 1, hasMore(k - 1));
  }
  steps.forEach(b => b.addEventListener('click', () => step(Number(b.dataset.step))));

  // arrow keys, Page Up and Down and the space bar step through the presentation (a clicker sends these);
  // this listens before the site's scroll (scroll.js), which then leaves the key alone; the wheel still just scrolls
  addEventListener('keydown', e => {
    if (view.open) {                                     // a picture is up: Escape puts it back, the page stays still
      if (e.key === 'Escape') { e.preventDefault(); view.close(); }
      else if ([' ', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) e.preventDefault();
      return;
    }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable], [data-scroll-ignore]')) return;
    if (footer.getBoundingClientRect().top < innerHeight * .5) return;   // down at the footer the page scrolls as usual
    const space = e.key === ' ' && !e.target.closest?.('button, a, [data-zoom]');
    const next = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (space && !e.shiftKey);
    const back = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) || (space && e.shiftKey);
    if (next || back) { e.preventDefault(); step(next ? 1 : -1); }
    else if (e.key === 'Escape') { const s = screens[current()]; if (s.classList.contains('is-open')) { e.preventDefault(); aim = null; toggle(s); } }
  }, true);

  /* ---------- pictures: each lifts a little under the pointer, and a click brings it up to the viewer with a small caption ---------- */

  const view = (() => {
    const pageLink = a => a && !/\.(jpe?g|png|webp|gif|svg)$/i.test(a.getAttribute('href') || '');
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    const pics = [...document.querySelectorAll('.rc img')].filter(img =>
      !img.closest('.mo-person') && !pageLink(img.closest('a')));

    // the words under each picture: its alt text, or the label beside it
    function caption(img) {
      if (img.alt) return img.alt;
      const role = img.closest('.rc-role');
      if (role) {
        let who = img.previousElementSibling;
        while (who && !who.classList.contains('rc-role-who')) who = who.previousElementSibling;
        const stepName = (img.getAttribute('src').match(/_([a-z]+)\.\w+$/) || [])[1] || '';
        return `${who ? who.textContent : 'Roleplay'}: ${cap(stepName)}`;
      }
      const li = img.closest('li');
      if (li) {
        const b = li.querySelector('b'), sp = li.querySelector('span');
        return [b?.textContent, sp?.textContent].filter(Boolean).join(': ');
      }
      return '';
    }

    const box = document.createElement('div');
    box.className = 'rc-view'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Picture');
    box.innerHTML = '<div class="rc-view-scrim"></div><figure class="rc-view-fig"><img alt=""><figcaption></figcaption></figure>' +
      '<button class="rc-view-close" type="button" aria-label="Close the picture"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>';
    document.body.append(box);
    const scrim = box.querySelector('.rc-view-scrim'), fig = box.querySelector('.rc-view-fig'),
      big = fig.querySelector('img'), words = fig.querySelector('figcaption'), shut = box.querySelector('.rc-view-close');

    let from = null, anims = [], state = { open: false };
    const frameOf = img => img.closest('.rc-pic') || img;

    function lay(img) {
      // the picture at the largest size the window allows, whole, with room for the caption under it
      const w = img.naturalWidth || 4, h = img.naturalHeight || 3;
      const maxW = Math.min(innerWidth * .9, 1600), maxH = innerHeight - 150;
      const s = Math.min(maxW / w, maxH / h);
      big.style.width = `${Math.round(w * s)}px`; big.style.height = `${Math.round(h * s)}px`;
      words.style.width = `${Math.round(w * s)}px`;
    }
    // where the picture is on the page, in the viewer's own terms: a move, a scale and a crop
    function start(img) {
      const r = frameOf(img).getBoundingClientRect(), b = big.getBoundingClientRect();
      const cover = getComputedStyle(img).objectFit === 'cover';
      const s = cover ? Math.max(r.width / b.width, r.height / b.height) : Math.min(r.width / b.width, r.height / b.height);
      const dx = r.left + r.width / 2 - (b.left + b.width / 2), dy = r.top + r.height / 2 - (b.top + b.height / 2);
      const ix = cover ? Math.max(0, (b.width - r.width / s) / 2) : 0, iy = cover ? Math.max(0, (b.height - r.height / s) / 2) : 0;
      return { transform: `translate(${dx}px, ${dy}px) scale(${s})`, clipPath: `inset(${iy}px ${ix}px)` };
    }

    function open(img) {
      if (state.open) return;
      state.open = true; from = img;
      const a = img.closest('a');
      big.src = a && !pageLink(a) ? a.href : (img.currentSrc || img.src);
      big.alt = img.alt;
      words.textContent = caption(img);
      words.hidden = !words.textContent;
      box.hidden = false;
      lay(img);
      root.classList.add('rc-viewing');
      frameOf(img).classList.add('is-up');
      anims.forEach(x => x.cancel());
      const t = reduced.matches ? { duration: 180, easing: 'ease' } : { duration: 520, easing: 'cubic-bezier(.23, 1, .32, 1)' };
      anims = [
        scrim.animate([{ opacity: 0 }, { opacity: 1 }], { ...t, fill: 'both' }),
        reduced.matches ? big.animate([{ opacity: 0 }, { opacity: 1 }], { ...t, fill: 'both' })
          : big.animate([{ ...start(img), boxShadow: '0 0 0 rgba(0,0,0,0)' }, { transform: 'none', clipPath: 'inset(-90px -90px)', boxShadow: '0 24px 70px rgba(0,0,0,.28)' }], { ...t, fill: 'both' }),
        words.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { ...t, delay: reduced.matches ? 0 : 160, fill: 'both' }),
        shut.animate([{ opacity: 0 }, { opacity: 1 }], { ...t, fill: 'both' }),
      ];
      shut.focus({ preventScroll: true });
    }
    function close() {
      if (!state.open) return;
      state.open = false;
      const img = from;
      // back down to its place on the page, from wherever it is now
      anims.forEach(x => { x.playbackRate = reduced.matches ? 1 : 1.6; x.reverse(); });
      Promise.all(anims.map(x => x.finished)).then(() => {
        if (state.open) return;                           // opened again on the way down
        box.hidden = true; root.classList.remove('rc-viewing');
        frameOf(img).classList.remove('is-up');
        anims.forEach(x => x.cancel()); anims = [];
        const target = img.closest('a') || img;
        target.focus?.({ preventScroll: true });
      }).catch(() => {});
    }

    pics.forEach(img => {
      const a = img.closest('a');
      if (!a) {                                           // a picture on its own: make it a button for the keyboard too
        img.tabIndex = 0; img.setAttribute('role', 'button');
        img.setAttribute('aria-label', `Enlarge the picture${img.alt ? `: ${img.alt}` : ''}`);
        img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); } });
      }
      (a || img).setAttribute('data-zoom', '');
      frameOf(img).classList.add('rc-zoom');
      (a || img).addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(img); });
    });
    box.addEventListener('click', close);
    box.addEventListener('wheel', close, { passive: true });
    box.addEventListener('touchmove', close, { passive: true });
    addEventListener('resize', () => { if (state.open) { lay(from); } });
    return { get open() { return state.open; }, close };
  })();

  /* ---------- the line at the foot of a screen opens what it talks about ---------- */

  const cancel = list => (list || []).forEach(a => a.cancel());
  function toggle(s) {
    const btn = s.querySelector('.rc-lead'), more = s.querySelector('.rc-more'), inner = more.querySelector('.rc-more-in');
    const k = screens.indexOf(s);
    const opening = !s.classList.contains('is-open');
    s._token = (s._token || 0) + 1;
    const token = s._token;
    cancel(s._anims);
    s.classList.toggle('is-open', opening);
    btn.setAttribute('aria-expanded', String(opening));

    if (opening) {
      more.hidden = false;
      more.querySelectorAll('iframe[data-src]').forEach(f => { f.src = f.dataset.src; f.removeAttribute('data-src'); });
      // rest where the line sits at the top of the window with everything it opened under it
      const view = k === screens.length - 1 ? room() - 56 : room();
      glide(pageTop(s) + s.offsetHeight - view);
      if (reduced.matches) { s._anims = [inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease' })]; return; }
      s._anims = [
        inner.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: OPEN, easing: inOut }),
        ...[...inner.children].map((c, i) => c.animate(
          [{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }],
          { duration: 750, delay: 180 + i * 90, easing: out, fill: 'backwards' })),
      ];
    } else {
      const fold = reduced.matches ? null
        : inner.animate([{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: CLOSE, easing: 'cubic-bezier(.5, 0, .75, 0)', fill: 'forwards' });
      s._anims = fold ? [fold] : [];
      glide(startOf(k));
      // take it out of the page only once it is out of sight, so nothing below jumps
      const t0 = performance.now();
      const wait = () => {
        if (s._token !== token) return;
        if (more.getBoundingClientRect().top >= innerHeight - 1 || performance.now() - t0 > 2200) { more.hidden = true; fold?.cancel(); }
        else requestAnimationFrame(wait);
      };
      requestAnimationFrame(wait);
    }
  }
  screens.forEach((s, k) => s.querySelector('.rc-lead')?.addEventListener('click', () => {
    if (!hasMore(k)) { goTo(k + 1); return; }            // a line with nothing under it goes on to the next screen
    aim = { k, panel: !s.classList.contains('is-open'), t: performance.now() };
    toggle(s);
  }));

  /* ---------- screen 10: the first blueprint, from sketchbook page 19 (week 11) ---------- */

  const BP = {
    lanes: ['Customer', 'Front stage', 'Back stage', 'Support'],
    rows: [
      ['See a sign', 'Walk the gangway', 'Buy at a boat', 'Sit at a shared table', 'Check the event board'],
      ['Sign', 'Gangway staff', 'Boat vendor', 'Stage acts', 'Event board'],
      [null, 'Raft moves each season', 'Vendor leases', 'Winter pavilion set-up', 'Waste and cleaning'],
      ['BIA or an operator', null, 'Waterfront Toronto', null, 'City permits, 3 levels'],
    ],
    marks: { '2,1': '?', '2,3': '!', '2,4': '?!', '3,0': '?' },
  };
  function drawBlueprint(fig) {
    const NS = 'http://www.w3.org/2000/svg';
    const W = 700, LX = 112, BW = 110, BH = 54, GAP = (W - LX - 5 * BW) / 4;
    const Y = [12, 96, 196, 280], H = 346;
    const el = (name, attrs, parent) => {
      const n = document.createElementNS(NS, name);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      return parent ? parent.appendChild(n) : n;
    };
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bp', role: 'img',
      'aria-label': 'Service blueprint: a visit in five steps, with the front stage, the line of visibility, the back stage and support' });
    const wrap = (t, max = 13) => t.split(' ').reduce((ls, w) => {
      const last = ls[ls.length - 1];
      if (last && (last + ' ' + w).length <= max) ls[ls.length - 1] = last + ' ' + w; else ls.push(w);
      return ls;
    }, []);
    el('line', { x1: 0, x2: W, y1: 84, y2: 84, class: 'bp-rule' }, svg);
    el('line', { x1: 0, x2: W, y1: 268, y2: 268, class: 'bp-rule' }, svg);
    el('line', { x1: 0, x2: W, y1: 172, y2: 172, class: 'bp-vis' }, svg);
    el('text', { x: 0, y: 188, 'font-size': 12, class: 'bp-vis-label' }, svg).textContent = 'line of visibility';
    BP.lanes.forEach((name, r) => {
      el('text', { x: 0, y: Y[r] + BH / 2 + 5, 'font-size': 14, class: 'bp-lane' }, svg).textContent = name;
      BP.rows[r].forEach((label, c) => {
        if (!label) return;
        const x = LX + c * (BW + GAP), y = Y[r];
        el('rect', { x, y, width: BW, height: BH, class: 'bp-box' }, svg);
        const lines = wrap(label);
        lines.forEach((l, i) => {
          el('text', { x: x + BW / 2, y: y + BH / 2 + 5 + (i - (lines.length - 1) / 2) * 16, 'font-size': 14, 'text-anchor': 'middle' }, svg).textContent = l;
        });
        const m = BP.marks[`${r},${c}`];
        if (m) el('text', { x: x + BW, y: y - 4, 'font-size': 20, 'text-anchor': 'end', class: 'bp-mark' }, svg).textContent = m;
        if (r === 0 && c < 4) el('path', { d: `M${x + BW + 4} ${y + BH / 2}h${GAP - 8}m-5 -4 5 4 -5 4`, class: 'bp-step' }, svg);
      });
    });
    fig.prepend(svg);
  }
  document.querySelectorAll('[data-blueprint]').forEach(drawBlueprint);

  mark();
  addEventListener('load', mark);
})();

// Last screen's 1:30 timer: play, pause, and start over once it has run out.
(() => {
  const btn = document.querySelector('.rc-play'), out = document.querySelector('.rc-time');
  if (!btn) return;
  const total = 90000;
  let left = total, end = 0, tick = 0;
  const show = () => {
    const s = Math.ceil(left / 1000);
    out.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const set = running => {
    clearInterval(tick);
    if (running) { end = Date.now() + left; tick = setInterval(step, 100); }
    btn.classList.toggle('is-running', running);
    btn.setAttribute('aria-label', running ? 'Pause timer' : 'Start timer');
  };
  // counted from the clock, so it stays right in a background tab
  function step() { left = Math.max(0, end - Date.now()); show(); if (!left) set(false); }
  btn.addEventListener('click', () => {
    if (btn.classList.contains('is-running')) { step(); set(false); }
    else { if (!left) left = total; show(); set(true); }
  });
})();
