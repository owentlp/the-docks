/* The card for a focused place: its story in pictures and words, and the seating at two places.
   Loads before focus.js, which calls AreaCluster.setup() once and then open() and close().
   Words and picture names: places.js.

   It moves like a stall card on the Vendors map: the place travels to the left, and when it is
   most of the way there the card unrolls from its left side, first across, then down; the lines
   settle one after another. Closing rolls it back up.

   Wide windows: the place's name and one line sit on the left, under the faded page heading. On the
   right, with no card outline, a column runs from under the site menu to the foot of the window: a
   headline, then large pictures and short blocks of words in turn. It scrolls on its own and fades
   into the page at the top and foot wherever there is more to scroll to.
   Narrow windows: the column stacks under the map as ordinary page content, the name above the headline.
   (Earlier layouts A to D and the other versions of D: Assignment 3/_to_delete/area layouts backup.) */
(function () {
  const COMPACT = 860;           // narrowest map, in px, that can hold the card beside the place
  const GAP = 44;                // between the place and the card
  const UNFURL = 560, FURL = 200;
  const EASE_OPEN = 'cubic-bezier(0.32, 0.72, 0, 1)', EASE_SHUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const WIDTH = 480;             // widest the column gets, in px
  const PLACES = window.AREA_PLACES, HAVE = new Set(window.AREA_PHOTOS || []);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, cls, into, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    if (into) into.appendChild(n);
    return n;
  };

  let root, page, list, crop, head, wrap, paper, host, now, scroller, spots = [], openAt = -1;
  const compact = () => document.querySelector('.area-map .crop').clientWidth < COMPACT;
  const side = () => parseFloat(getComputedStyle(head).paddingLeft) || 24;
  const cardWidth = () => Math.min(WIDTH, root.clientWidth * .38);

  /* a close-up of the place's own drawing, for a photo slot with no picture yet */
  function drawn(frame, i, n) {
    const svg = host.drawing(i), b = host.home(i);
    const w = b.width * .62, h = w / 1.5;
    const x = b.x + (n % 2 ? b.width - w : 0), y = b.y + (b.height - h) * (n % 2 ? .7 : .4);
    svg.setAttribute('viewBox', [x, y, w, h].join(' '));
    frame.setAttribute('data-hairline', 'detail');
    frame.classList.add('ac-drawn');
    frame.appendChild(svg);
    make('span', 'ac-soon', frame, 'Photo to come');
  }

  /* one picture: a file in map/photos, or a stand-in */
  function picture(into, cls, pic, i, n, soon) {
    const f = make('figure', cls, into);
    const frame = make('div', 'ac-frame', f);
    if (HAVE.has(pic.src)) {
      const img = make('img', '', frame);
      img.alt = pic.alt;
      img.draggable = false;
      img.decoding = 'async';
      img.src = 'map/photos/' + pic.src + '.jpg';
    } else if (soon) {
      frame.classList.add('ac-tocome');
      make('span', '', frame, soon);
      frame.setAttribute('role', 'img');
      frame.setAttribute('aria-label', pic.alt + ' (' + soon.toLowerCase() + ')');
    } else drawn(frame, i, n);
    if (pic.caption) make('figcaption', '', f, pic.caption);
    return f;
  }

  /* the body of the card as a story, in order; built from photos and facts when a place has none */
  function story(p) {
    if (p.story) return p.story;
    const words = [{ text: p.intro }, ...p.facts.map(([title, text]) => ({ title, text }))], out = [];
    p.photos.forEach((pic, n) => { out.push({ pic: n }); if (words.length) out.push(words.shift()); });
    return out.concat(words);
  }

  function fill(i) {
    const p = PLACES[i];
    paper.replaceChildren();
    scroller = make('div', 'ac-scroll', paper);
    scroller.addEventListener('scroll', edges, { passive: true });
    const top = make('header', 'ac-head', scroller);
    const words = make('div', '', top);
    make('p', 'ac-kicker', words, p.name + ' · ' + p.walk);
    make('h2', '', words, p.headline || p.name);
    if (p.lede) make('p', 'ac-lede', words, p.lede);
    const shut = make('button', 'ac-shut', top, 'Close');
    shut.type = 'button';
    shut.setAttribute('aria-label', 'Close ' + p.name);
    shut.addEventListener('click', () => { host.close(); spots[i].focus({ preventScroll: true }); });
    const used = [];
    let pair = null;                                   // a picture and the words after it
    story(p).forEach(b => {
      if (b.title || b.text) {
        const block = make('section', 'ac-block', pair || (pair = make('div', 'ac-pair', scroller)));
        if (b.title) make('h3', '', block, b.title);
        make('p', '', block, b.text);
        return;
      }
      const pic = b.pic != null ? p.photos[b.pic] : p.seating.shots[b.shot];
      used.push(pic);
      pair = make('div', 'ac-pair', scroller);
      picture(pair, 'ac-big', b.caption ? Object.assign({}, pic, { caption: b.caption }) : pic, i, b.pic || 0, pic.soon);
    });
    const credits = [...new Set(used.filter(pic => pic.credit && HAVE.has(pic.src)).map(pic => pic.credit))];
    if (credits.length) make('p', 'ac-credit', pair || scroller, 'Pictures: ' + credits.join('; ') + '.');
    now.querySelector('h2').textContent = p.name;
    now.querySelector('p').textContent = p.line || p.kind;
    wrap.setAttribute('aria-label', p.name);
  }

  /* the parts that fade in one after another as the paper reaches them */
  const lines = () => [...paper.querySelectorAll('.ac-head, figure, .ac-block, .ac-credit')];

  /* where the column sits: on the right at the page margin, from under the site menu to the foot of
     the window. It hangs from the page itself, so it can rise over the faded heading; on a phone it
     goes back under the map, in the flow of the page. */
  function place() {
    wrap.removeAttribute('style');
    paper.style.height = '';
    if (compact()) { if (wrap.parentNode !== root) list.after(wrap); edges(); return; }
    if (wrap.parentNode !== page) page.appendChild(wrap);
    const w = cardWidth(), pt = page.getBoundingClientRect().top, menu = document.querySelector('.header-bar');
    const top = (menu ? menu.getBoundingClientRect().bottom : 0) - pt;
    wrap.style.width = Math.round(w) + 'px';
    wrap.style.left = Math.round(page.clientWidth - side() - w) + 'px';
    wrap.style.top = Math.round(top) + 'px';
    const foot = document.querySelector('footer'), end = Math.min(innerHeight, foot ? foot.getBoundingClientRect().top : innerHeight);
    const tall = Math.max(360, Math.round(end - pt - top));           // stops at the footer if that is in view
    paper.style.height = tall + 'px';
    /* the white behind it runs to the page's right edge, and down past the map if the window is short */
    wrap.style.setProperty('--edge', Math.round(side()) + 'px');
    wrap.style.setProperty('--under', Math.max(0, Math.round(crop.getBoundingClientRect().bottom - pt - top - tall)) + 'px');
    edges();
  }

  /* the place's name and one line, on the left just under the faded page heading */
  function showNow(on) {
    on = on && !compact();
    if (on) {
      const pr = page.getBoundingClientRect(), h1 = head.querySelector('h1') || head, r = h1.getBoundingClientRect();
      now.style.left = Math.round(r.left - pr.left) + 'px';
      now.style.top = Math.round(head.getBoundingClientRect().bottom - pr.top + 14) + 'px';
      now.style.maxWidth = Math.round(page.clientWidth - side() - cardWidth() - GAP - (r.left - pr.left)) + 'px';
    }
    now.classList.toggle('is-on', on);
    now.setAttribute('aria-hidden', !on);
  }

  /* fade the column's ends only where there is more to scroll to */
  function edges() {
    if (!scroller) return;
    const top = scroller.scrollTop, more = scroller.scrollHeight - scroller.clientHeight - top;
    paper.style.setProperty('--ft', top > 1 ? 'var(--fade-top)' : '0px');
    paper.style.setProperty('--fb', more > 1 ? 'var(--fade-foot)' : '0px');
  }

  /* where the place comes to rest, in the drawing's units: the room left of the card */
  function room() {
    const st = host.stage(), k = st.clientWidth / 400;
    const left = Math.max(side() - crop.offsetLeft, 0), right = root.clientWidth - side() - cardWidth() - GAP - crop.offsetLeft;
    const w = right - left, h = crop.clientHeight * .6;
    const cx = left + w / 2, cy = crop.clientHeight * .5;
    return { x: cx / k, y: (cy - st.offsetTop) / k, w: w * .86 / k, h: h / k };
  }

  const shape = (right, bottom) => `inset(0 ${right} ${bottom} 0 round 9px)`;
  /* fade: only fade in (the waterfront path, which reaches the card's edge as it lifts) */
  function unfurl(fade) {
    paper.getAnimations().forEach(a => a.cancel());
    lines().forEach(n => n.getAnimations().forEach(a => a.cancel()));
    wrap.hidden = false;
    paper.style.visibility = '';
    if (still.matches) { paper.animate([{ opacity: 0 }, { opacity: 1 }], 200); return; }
    if (fade) { paper.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' }); return; }
    if (compact()) {
      paper.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: UNFURL, easing: EASE_OPEN });
    } else {
      const strip = 'calc(100% - 62px)';
      paper.animate([
        { clipPath: shape('100%', strip), easing: EASE_OPEN },
        { clipPath: shape('0%', strip), easing: EASE_OPEN, offset: .36 },
        { clipPath: shape('0%', '0%') }
      ], { duration: UNFURL });
    }
    lines().forEach((n, k) => n.animate([{ opacity: 0 }, { opacity: 1 }],
      { duration: 220, delay: 180 + Math.min(k, 12) * 35, easing: 'ease-out', fill: 'backwards' }));
  }
  function furl() {
    if (wrap.hidden) return;
    const from = getComputedStyle(paper).clipPath;
    paper.getAnimations().forEach(a => a.cancel());
    if (still.matches || compact()) { wrap.hidden = true; paper.replaceChildren(); return; }
    const roll = paper.animate([{ clipPath: from === 'none' ? shape('0%', '0%') : from }, { clipPath: shape('100%', 'calc(100% - 62px)') }],
      { duration: FURL, easing: EASE_SHUT, fill: 'forwards' });
    roll.onfinish = () => { if (openAt < 0) { wrap.hidden = true; paper.replaceChildren(); } roll.cancel(); };
  }

  window.AreaCluster = {
    /* h: { stage(), drawing(i), home(i), target(i), open(i), close(), preview(i), refit() } */
    setup(h) {
      host = h;
      root = document.querySelector('.area-map');
      crop = root.querySelector('.crop');
      head = document.querySelector('.area-head');
      page = root.closest('main') || root.parentElement;
      list = make('div', 'area-spots');
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', 'Places on the map');
      root.querySelector('.scroll').after(list);
      wrap = make('div', 'area-card');
      wrap.id = 'area-card';
      wrap.setAttribute('role', 'region');
      wrap.hidden = true;
      paper = make('div', 'ac-paper', wrap);
      list.after(wrap);
      now = make('div', 'area-now', page);
      now.setAttribute('aria-hidden', 'true');
      make('h2', '', now);
      make('p', '', now);
      /* one button a place: an outline on the map for the keyboard, a row of names on a phone */
      spots = PLACES.map((p, i) => {
        const b = make('button', 'area-spot'), r = h.home(i);
        b.type = 'button';
        b.setAttribute('aria-expanded', 'false');
        b.setAttribute('aria-controls', 'area-card');
        make('span', '', b, p.name);
        if (p.along) b.classList.add('is-along');
        b.style.setProperty('--x', r.x / 4 + '%');
        b.style.setProperty('--y', (r.y - 84) / 1.66 + '%');
        b.style.setProperty('--w', r.width / 4 + '%');
        b.style.setProperty('--h', r.height / 1.66 + '%');
        b.addEventListener('click', () => openAt === i ? h.close() : h.open(i));
        b.addEventListener('focus', () => { if (b.matches(':focus-visible')) h.preview(i); });
        b.addEventListener('blur', () => h.preview(-1));
        return b;
      });
      PLACES.map((p, i) => [p.tab, i]).sort((a, b) => a[0] - b[0]).forEach(([, i]) => list.appendChild(spots[i]));
      let was = innerWidth;
      addEventListener('resize', () => {
        if (innerWidth === was) return;                 // a phone's address bar only changes the height
        was = innerWidth;
        if (openAt >= 0) { h.refit(); place(); showNow(true); }
      });
    },
    compact,
    room,
    contains: n => !!wrap && (wrap.contains(n) || spots.some(b => b.contains(n))),
    /* the name beside a place under the pointer */
    name(i) { spots.forEach((b, n) => b.classList.toggle('is-near', n === i)); },
    open(i, fade) {
      openAt = i;
      fill(i);
      wrap.hidden = false;
      paper.style.visibility = 'hidden';               // measured and placed first, then unrolled
      place();
      wrap.classList.add('is-on');
      showNow(true);
      root.classList.add('has-open');
      spots.forEach((b, n) => b.setAttribute('aria-expanded', n === i));
      if (compact()) {                                  // bring its name into view in the row, without moving the page
        const list = spots[i].parentElement, b = spots[i];
        list.scrollTo({ left: b.offsetLeft - list.offsetLeft - (list.clientWidth - b.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
      }
      unfurl(fade);
    },
    close() {
      if (openAt < 0) return;
      openAt = -1;
      root.classList.remove('has-open');
      wrap.classList.remove('is-on');
      showNow(false);
      spots.forEach(b => b.setAttribute('aria-expanded', 'false'));
      furl();
    }
  };
})();
