/* Hosts the drawing and brings a pressed place forward. Holding it down presses
   it in; letting go springs it back and sends it, along the chosen route, to the
   middle of the landscape, easing in and out as it grows and its colour returns. */
(function () {
  const DOWN = 100, UP = 140;    // ms to press in and to spring back
  const HOLD = 120;              // shortest press, so the two notes stay apart on a quick click
  const DEPTH = .06, SINK = 2;   // how far a press shrinks and lowers it
  const TRAVEL = 750;            // ms to the middle
  const RETURN = 300;            // ms back home
  const SIZE = 3.5;              // multiple of its resting size
  const CENTRE = [200, 167];     // middle of the visible band, in viewBox units
  const ROOM = [380, 156];       // the largest a focused place may be
  /* with its card open (cluster.js) a place rests in the room left of the card */
  const STAY = 4;                // how far the waterfront path rises; it keeps its place and size
  const ZOOM = 2.6;              // with the waterfront path open, the whole map comes this much closer, around the market
  const ZOOMING = 750;           // ms to come in and to go back out
  const ARRIVE = .7;             // how far along its route a place is when its card starts to unroll (as on the Vendors map)

  /* Routes from home (k = 0) to the middle (k = 1). `bow` is how far off the
     straight line the place is at k, sideways to the line of travel; a positive
     bow bends over the top. `lift` raises it, `tilt` leans it, in degrees. */
  const hill = k => Math.sin(Math.PI * k);
  const PATHS = [
    { id: 'straight', name: 'Straight' },
    { id: 'arc',   name: '1 Arc',    bow: k => .18 * hill(k) },
    { id: 'scoop', name: '2 Scoop',  bow: k => -.18 * hill(k) },
    { id: 'toss',  name: '3 Toss',   lift: k => 30 * hill(Math.pow(k, .65)) },
    { id: 'bend',  name: '4 S-bend', bow: k => .11 * Math.sin(2 * Math.PI * k) },
    { id: 'swing', name: '5 Swing',  bow: k => .34 * hill(k), tilt: k => 6 * hill(k) }
  ];
  const none = () => 0;

  window.hairline = figure => {
    const stage = document.getElementById('stage');
    HL.inject(document);
    stage.setAttribute('data-hairline', figure.name);
    stage.setAttribute('role', 'img');
    stage.setAttribute('aria-label', figure.means);
    const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);

    let route = PATHS[1], focused = -1, held = null, heard = 'rest';   // held: the place under a finger or button
    const names = [];
    const read = { set textContent(v) {
      stage.toggleAttribute('data-over', v !== 'rest');
      if (v !== 'rest' && v !== heard && focused < 0 && !held) {
        if (!names.includes(v)) names.push(v);
        HoverSound.play('knock', [1, 1.12, .9, 1.06, .95, 1.18, .85, 1.08, .92, 1.15, .97, 1.03][names.indexOf(v)]);
      }
      heard = v;
      if (focused < 0 && !held) AreaCluster.name(figure.names.indexOf(v));
    } };
    const handle = figure.mount({ stage, svg, read }, figure.range[1]);

    /* The stage is taller than the map and reaches up behind the page's header. Only this
       pane, over the map itself, and the drawn places take the pointer (see area.css). */
    const pane = document.createElement('div');
    pane.className = 'pane';
    stage.insertBefore(pane, svg);

    /* give each place a body that can move while its ground marks stay put */
    const places = [...svg.querySelectorAll('g[data-place]')].map(g => {
      const body = HL.mk('g', {}, g);
      const pieces = [...g.children].filter(n => n !== body && !n.classList.contains('under'))
        .map(n => { const holder = HL.mk('g', {}, body); holder.appendChild(n); return holder; });
      const home = document.createComment('home');
      svg.insertBefore(home, g);
      return { i: +g.dataset.place, g, body, pieces, home, box: body.getBBox(), stay: +g.dataset.place === handle.along, flight: null };
    }).sort((a, b) => a.i - b.i);

    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = x => Math.min(Math.max(x, 0), 1);
    const easeOut = x => 1 - (1 - x) * (1 - x);
    const easyEase = x => x * x * (3 - 2 * x);

    /* where a place comes to rest when forward: its middle and its size there */
    function rest(pl) {
      const b = pl.box;
      if (pl.stay) return { x: b.x + b.width / 2, y: b.y + b.height / 2 - STAY, scale: 1 };
      if (AreaCluster.compact()) return { x: CENTRE[0], y: CENTRE[1], scale: Math.min(SIZE, ROOM[0] / b.width, ROOM[1] / b.height) };
      const r = AreaCluster.room();
      return { x: r.x, y: r.y, scale: Math.min(SIZE, r.w / b.width, r.h / b.height) };
    }

    /* the pose at k (0 at home, 1 at centre) with a press of p (0 none, 1 fully in) */
    function pose(pl, k, p) {
      const b = pl.box;
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      const end = rest(pl), big = end.scale;
      const scale = (1 + (big - 1) * k) * (1 - DEPTH * p);
      const { bow = none, lift = none, tilt = none } = pl.flight.route;
      const dx = end.x - x, dy = end.y - y;
      const side = dx < 0 ? -1 : 1;       // keeps a positive bow on the upper side
      const off = bow(k) * side;
      const tx = x + dx * k + dy * off;
      const ty = y + dy * k - dx * off - lift(k) + SINK * p * (1 - k);
      pl.body.setAttribute('transform', `translate(${tx} ${ty}) rotate(${tilt(k) * side}) scale(${scale}) translate(${-x} ${-y})`);
      pl.flight.k = k; pl.flight.p = p;
    }

    /* run draw(ms) every frame until it returns true; a newer run replaces it */
    function run(f, draw) {
      cancelAnimationFrame(f.frame);
      let start;
      const step = now => {
        start ??= now;
        if (!draw(still.matches ? 1e6 : now - start)) f.frame = requestAnimationFrame(step);
      };
      f.frame = requestAnimationFrame(step);
    }

    /* the waterfront path brings the whole map closer, around the market, cropped to the
       map band and to the room left of its card */
    let zoomed = false, unclip = 0;
    svg.style.transformOrigin = '0 0';
    svg.style.transition = `transform ${ZOOMING}ms cubic-bezier(.65, 0, .35, 1)`;
    function zoom(on) {
      clearTimeout(unclip);
      zoomed = on;
      if (!on) {
        svg.style.transform = '';
        unclip = setTimeout(() => { stage.style.clipPath = ''; }, still.matches ? 0 : ZOOMING);
        return;
      }
      const u = stage.clientWidth / 400, m = places[handle.keep].box;
      const at = [m.x + m.width / 2, m.y + m.height * .3];
      const r = AreaCluster.compact() ? { x: CENTRE[0], y: CENTRE[1], w: 0 } : AreaCluster.room();
      svg.style.transform = `translate(${(r.x - ZOOM * at[0]) * u}px, ${(r.y - ZOOM * at[1]) * u}px) scale(${ZOOM})`;
      const crop = stage.parentElement, top = -stage.offsetTop, bottom = stage.clientHeight - top - crop.clientHeight;
      const right = r.w ? Math.max(stage.clientWidth - (r.x + r.w / .86 / 2) * u, 0) : 0;
      stage.style.clipPath = `inset(${top}px ${right}px ${bottom}px 0)`;
    }
    addEventListener('resize', () => { if (zoomed) zoom(true); });

    function dim() {
      const along = focused === handle.along;
      const front = [places[focused]?.g];
      if (along !== zoomed) zoom(along);
      [...svg.children].forEach(n => n.classList.toggle('dim', focused >= 0 && !front.includes(n)));
      /* the page heading and the hint step back with the rest of the map */
      document.querySelectorAll('.area-head, .area-map .hint').forEach(n => n.classList.toggle('dim', focused >= 0));
      stage.toggleAttribute('data-trail', along);
    }

    /* button or finger down: the place goes in and waits there */
    function press(i) {
      const pl = places[i];
      if (pl.flight) clear(pl);
      AreaCluster.name(-1);
      const f = pl.flight = { route, k: 0, p: 0 };
      held = { pl, at: performance.now() };
      pl.g.classList.add('held');
      handle.pick(-1);                      // its pieces settle as it goes
      HoverSound.play('openDown');
      run(f, t => { pose(pl, 0, easeOut(clamp(t / DOWN))); return t >= DOWN; });
    }

    /* let go: spring back, then travel. Letting go elsewhere only springs back */
    function release(go) {
      const { pl, at } = held, f = pl.flight;
      const wait = go ? Math.max(HOLD - (performance.now() - at), 0) : 0;
      held = null;
      if (go) {
        focused = pl.i;
        stage.setAttribute('data-focus', '');
      }
      let sprung = false, moving = false, shown = false, from;
      run(f, t => {
        if (t < wait) { pose(pl, 0, easeOut(clamp((performance.now() - at) / DOWN))); return false; }
        if (!sprung) {
          sprung = true; from = f.p;
          if (go) HoverSound.play('openUp');
        }
        const u = t - wait;
        if (u < UP) { pose(pl, 0, from * (1 - easeOut(u / UP))); return false; }
        if (!go) { clear(pl); return true; }
        if (!moving) {
          moving = true;
          svg.appendChild(pl.g);            // in front of everything
          pl.g.classList.add('going');
          pl.g.classList.remove('held');    // colour returns as it sets off
          dim();
        }
        const k = clamp((u - UP) / TRAVEL);
        pose(pl, easyEase(k), 0);
        if (!shown && k >= ARRIVE) { shown = true; AreaCluster.open(pl.i); }
        return k === 1;
      });
    }

    /* put everything back exactly as it was */
    function clear(pl) {
      cancelAnimationFrame(pl.flight.frame);
      pl.body.removeAttribute('transform');
      pl.g.classList.remove('held', 'going');
      svg.insertBefore(pl.g, pl.home.nextSibling);
      pl.flight = null;
    }

    function send(i) {
      const pl = places[i], f = pl.flight, k0 = f.k, p0 = f.p;
      focused = -1;
      stage.removeAttribute('data-focus');
      AreaCluster.close();
      pl.g.classList.remove('held');
      dim();
      const time = Math.max(RETURN * k0, 160);
      run(f, t => {
        const u = clamp(t / time), left = 1 - easyEase(u);
        pose(pl, k0 * left, p0 * left);
        if (u === 1) clear(pl);
        return u === 1;
      });
    }

    const under = e => {
      if (!stage.contains(e.target)) return -1;
      const r = stage.getBoundingClientRect();
      return handle.at([(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 320]);
    };

    /* audio may only start from a click, tap or key press */
    ['pointerdown', 'pointerup', 'keydown'].forEach(type => addEventListener(type, HoverSound.unlock, true));

    /* runs ahead of the drawing's own pointer handling, and silences it while a place is held or forward */
    ['pointerdown', 'pointermove', 'pointerleave'].forEach(type =>
      stage.parentElement.addEventListener(type, e => {
        const busy = focused >= 0 || held;
        /* a finger down with a place open may be the start of a scroll: wait for the tap, below */
        if (type === 'pointerdown' && e.pointerType === 'touch' && focused >= 0) { e.stopPropagation(); return; }
        if (type === 'pointerdown' && e.button === 0 && !held) {
          const was = focused, hit = under(e);
          const onIt = was >= 0 && places[was].g.contains(e.target);
          if (was >= 0) send(was);
          if (hit >= 0 && !onIt && hit !== was) press(hit);
        }
        if (busy || held) e.stopPropagation();
      }, true));
    /* a press away from the drawing also puts the place back */
    const away = e => !stage.contains(e.target) && !AreaCluster.contains(e.target);
    addEventListener('pointerdown', e => { if (focused >= 0 && e.pointerType !== 'touch' && !AreaCluster.compact() && away(e)) send(focused); });
    /* by touch, only a finished tap counts, so the page can be scrolled with a place open. The same
       in a narrow window, where closing moves the page up and would pull a link from under the press */
    let tapOn = -1;
    addEventListener('pointerdown', e => { tapOn = e.pointerType === 'touch' || AreaCluster.compact() ? focused : -1; }, true);
    addEventListener('click', e => {
      if (tapOn < 0 || focused !== tapOn || AreaCluster.contains(e.target)) return;
      const was = focused, hit = under(e), onIt = places[was].g.contains(e.target);
      send(was);
      if (hit >= 0 && !onIt && hit !== was) { press(hit); release(true); }
    });
    addEventListener('pointerup', e => { if (held) release(under(e) === held.pl.i); });
    addEventListener('pointercancel', () => { if (held) release(false); });
    addEventListener('blur', () => { if (held) release(false); });
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (held) release(false); else if (focused >= 0) send(focused);
    });

    /* the pop-up pieces and the place buttons */
    const px = () => stage.clientWidth / 400;
    const top = () => stage.offsetTop;
    AreaCluster.setup({
      stage: () => stage,
      home: i => places[i].box,
      drawing: i => {
        const copy = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        copy.setAttribute('aria-hidden', 'true');
        copy.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        const body = copy.appendChild(places[i].body.cloneNode(true));
        [body, ...body.querySelectorAll('g[transform]')].forEach(n => n.removeAttribute('transform'));
        return copy;
      },
      /* the open icon, in px on the map; `from` is where it came from */
      target: i => {
        const r = rest(places[i]), b = places[i].box, s = px();
        return { x: r.x * s, y: r.y * s + top(), w: b.width * r.scale * s, h: b.height * r.scale * s, from: (b.x + b.width / 2) * s };
      },
      path: f => { const [x, y] = handle.onPath(f); return [x * px(), y * px() + top()]; },
      open: i => { if (held) return; if (focused >= 0) send(focused); press(i); release(true); },
      close: () => { if (focused >= 0) send(focused); },
      preview: i => { if (focused < 0 && !held) handle.pick(i); },
      refit: () => { const f = places[focused]?.flight; if (f) pose(places[focused], f.k, 0); }
    });

    const bar = document.querySelector('.paths');
    const use = next => {
      route = next;
      bar.querySelectorAll('button').forEach((b, n) => b.setAttribute('aria-pressed', PATHS[n] === next));
      history.replaceState(null, '', '#' + next.id);
    };
    PATHS.forEach(path => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = path.name;
      b.addEventListener('click', () => use(path));
      bar.appendChild(b);
    });
    use(PATHS.find(path => '#' + path.id === location.hash) || PATHS[1]);
  };
})();
