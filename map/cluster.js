/* The pop-up pieces around a focused place: a title, pictures and short facts,
   floating free of the drawing. Loads before focus.js, which calls
   AreaCluster.setup() once and then open() and close(). Words: places.js.

   Wide windows: the pieces stand in a column on each side of the icon and one sits
   under it. A place that came from the east has its columns swapped. The path keeps
   its place on the map, so its pieces stand above and below the line instead.
   Every piece is kept inside the window.
   Narrow windows: the same pieces stack under the map as ordinary page content. */
(function () {
  const COMPACT = 860;           // narrowest map, in px, that can hold the pieces around the icon
  const FULL = 1200;             // map width the sizes below are written for
  const EDGE = 16;               // least gap to the window edge
  const GAP = 24;                // between pieces in a column
  const PLACES = window.AREA_PLACES, HAVE = new Set(window.AREA_PHOTOS || []);
  const make = (tag, cls, into, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    if (into) into.appendChild(n);
    return n;
  };

  let root, crop, box, host, spots = [], openAt = -1, timer = 0;
  const compact = () => document.querySelector('.area-map .crop').clientWidth < COMPACT;

  /* a close-up of the place's own drawing, for a slot with no picture yet */
  function drawn(frame, i, n) {
    const svg = host.drawing(i), b = host.home(i);
    const w = b.width * .62, h = w / 1.5;
    const x = b.x + (n % 2 ? b.width - w : 0), y = b.y + (b.height - h) * (n % 2 ? .7 : .4);
    svg.setAttribute('viewBox', [x, y, w, h].join(' '));
    frame.setAttribute('data-hairline', 'detail');
    frame.classList.add('area-drawn');
    frame.appendChild(svg);
    make('span', 'area-soon', frame, 'Photo to come');
  }

  function fill(i) {
    const p = PLACES[i];
    box.replaceChildren();
    const title = make('div', 'area-piece area-title', box);
    make('h2', '', title, p.name);
    make('p', '', title, p.line);
    const pics = p.photos.map((alt, n) => {
      const f = make('figure', 'area-piece area-pic', box);
      if (HAVE.has(p.id + '-' + (n + 1))) {
        const img = make('img', '', f);
        img.alt = alt;
        img.draggable = false;
        img.src = 'map/photos/' + p.id + '-' + (n + 1) + '.jpg';
      } else drawn(f, i, n);
      return f;
    });
    const facts = p.facts.map(([label, text]) => {
      const f = make('div', 'area-piece area-fact', box);
      make('h3', '', f, label);
      make('p', '', f, text);
      return f;
    });
    const shut = make('button', 'area-shut', box);
    shut.type = 'button';
    shut.setAttribute('aria-label', 'Close ' + p.name);
    shut.addEventListener('click', () => { host.close(); spots[i].focus({ preventScroll: true }); });
    box.setAttribute('aria-label', p.name);
    box.dataset.pics = pics.length;
    box.pieces = { title, pics, facts };
  }

  /* where each piece goes, in px from the map's top left corner */
  function arrange(i) {
    const { title, pics, facts } = box.pieces;
    [box, title, ...pics, ...facts].forEach(n => n.removeAttribute('style'));
    if (compact()) return;

    const W = crop.clientWidth, k = W / FULL, icon = host.target(i);
    box.style.left = crop.offsetLeft + 'px';
    box.style.top = crop.offsetTop + 'px';
    box.style.width = W + 'px';
    box.style.height = crop.clientHeight + 'px';
    const left = crop.getBoundingClientRect().left;
    const min = EDGE - left, max = document.documentElement.clientWidth - EDGE - left;
    const wide = (n, w) => { n.style.width = Math.round(w * k) + 'px'; };
    const put = (n, x, y) => {
      n.at = { x: Math.max(Math.min(x, max - n.offsetWidth), min), y, w: n.offsetWidth, h: n.offsetHeight };
      n.style.left = n.at.x + 'px';
      n.style.top = n.at.y + 'px';
    };
    if (PLACES[i].along) {
      const on = host.path;      // the point on the path at a fraction of the map's width
      const above = (n, x, gap) => put(n, x * k, on(x / FULL)[1] - gap * k - n.offsetHeight);
      const below = (n, x, gap) => put(n, x * k, on((x * k + n.offsetWidth) / W)[1] + gap * k);
      [[title, 300], [facts[0], 240], [facts[1], 250], [facts[2], 240], [pics[0], 250], [pics[1], 225], [pics[2], 210]]
        .forEach(([n, w]) => wide(n, w));
      above(title, 0, 40); above(pics[0], 325, 34); above(pics[1], 715, 62); above(facts[0], 960, 44);
      below(facts[2], 190, 92); below(pics[2], 520, 62); below(facts[1], 790, 48);
    } else {
      const flip = icon.from > W / 2;
      [[title, 300], [pics[0], 252], [pics[1], 285], [facts[0], 250], [facts[1], 262], [facts[2], 220]].forEach(([n, w]) => wide(n, w));
      if (pics[2]) wide(pics[2], 200);
      /* [piece, how far in from the outer edge] */
      const near = [[title, 0], [pics[0], 48], [facts[1], 12]];
      const far = [[pics[1], 15], [facts[0], 0], ...(pics[2] ? [[pics[2], 70]] : [])];
      [[near, flip], [far, !flip]].forEach(([column, right]) => {
        const tall = column.reduce((h, [n]) => h + n.offsetHeight, 0) + GAP * k * (column.length - 1);
        let y = (crop.clientHeight - tall) / 2;
        column.forEach(([n, inset]) => {
          put(n, right ? W - n.offsetWidth - inset * k : inset * k, y);
          y += n.offsetHeight + GAP * k;
        });
      });
      put(facts[2], icon.x - facts[2].offsetWidth / 2, icon.y + icon.h / 2 + 22 * k);
    }

    /* each piece drifts out from the icon, one after another */
    [title, pics[0], pics[1], facts[0], facts[1], facts[2], ...pics.slice(2)].forEach((n, order) => {
      const cx = n.at.x + n.at.w / 2, cy = n.at.y + n.at.h / 2;
      const d = Math.hypot(cx - icon.x, cy - icon.y) || 1;
      n.style.setProperty('--dx', (icon.x - cx) / d * 26 + 'px');
      n.style.setProperty('--dy', (icon.y - cy) / d * 26 + 'px');
      n.style.setProperty('--n', order);
    });
  }

  window.AreaCluster = {
    /* h: { drawing(i), home(i), target(i), path(f), open(i), close(), preview(i), refit() } */
    setup(h) {
      host = h;
      root = document.querySelector('.area-map');
      crop = root.querySelector('.crop');
      const list = make('div', 'area-spots');
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', 'Places on the map');
      root.querySelector('.scroll').after(list);
      box = make('div', 'area-cluster');
      box.id = 'area-cluster';
      box.setAttribute('role', 'region');
      box.hidden = true;
      list.after(box);
      /* one button a place: an outline on the map for the keyboard, a row of names on a phone */
      spots = PLACES.map((p, i) => {
        const b = make('button', 'area-spot'), r = h.home(i);
        b.type = 'button';
        b.setAttribute('aria-expanded', 'false');
        b.setAttribute('aria-controls', 'area-cluster');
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
        if (openAt >= 0) { h.refit(); arrange(openAt); }
      });
    },
    compact,
    contains: n => !!box && (box.contains(n) || spots.some(b => b.contains(n))),
    /* the name beside a place under the pointer */
    name(i) { spots.forEach((b, n) => b.classList.toggle('is-near', n === i)); },
    open(i) {
      clearTimeout(timer);
      openAt = i;
      box.hidden = false;
      box.classList.remove('is-open', 'is-leaving');
      fill(i);
      arrange(i);
      root.classList.add('has-open');
      spots.forEach((b, n) => b.setAttribute('aria-expanded', n === i));
      if (compact()) {                                  // bring its name into view in the row, without moving the page
        const list = spots[i].parentElement, b = spots[i];
        list.scrollTo({ left: b.offsetLeft - list.offsetLeft - (list.clientWidth - b.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      void box.offsetWidth;                             // start from the resting style
      box.classList.add('is-open');
    },
    close() {
      if (openAt < 0) return;
      openAt = -1;
      root.classList.remove('has-open');
      spots.forEach(b => b.setAttribute('aria-expanded', 'false'));
      box.classList.remove('is-open');
      box.classList.add('is-leaving');
      clearTimeout(timer);
      timer = setTimeout(() => {
        box.hidden = true;
        box.classList.remove('is-leaving');
        box.replaceChildren();
      }, compact() ? 0 : 220);
    }
  };
})();
