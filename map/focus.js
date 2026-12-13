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
        HoverSound.play('knock', [1, 1.12, .9, 1.06, .95, 1.18, .85][names.indexOf(v)]);
      }
      heard = v;
    } };
    const handle = figure.mount({ stage, svg, read }, figure.range[1]);

    /* give each place a body that can move while its ground marks stay put */
    const places = [...svg.querySelectorAll('g[data-place]')].map(g => {
      const body = HL.mk('g', {}, g);
      const pieces = [...g.children].filter(n => n !== body && !n.classList.contains('under'))
        .map(n => { const holder = HL.mk('g', {}, body); holder.appendChild(n); return holder; });
      const home = document.createComment('home');
      svg.insertBefore(home, g);
      return { i: +g.dataset.place, g, body, pieces, home, box: body.getBBox(), flight: null };
    }).sort((a, b) => a.i - b.i);

    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const clamp = x => Math.min(Math.max(x, 0), 1);
    const easeOut = x => 1 - (1 - x) * (1 - x);
    const easyEase = x => x * x * (3 - 2 * x);

    /* the pose at k (0 at home, 1 at centre) with a press of p (0 none, 1 fully in) */
    function pose(pl, k, p) {
      const b = pl.box;
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      const big = Math.min(SIZE, ROOM[0] / b.width, ROOM[1] / b.height);
      const scale = (1 + (big - 1) * k) * (1 - DEPTH * p);
      const { bow = none, lift = none, tilt = none } = pl.flight.route;
      const dx = CENTRE[0] - x, dy = CENTRE[1] - y;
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

    function dim() {
      const front = places[focused]?.g;
      [...svg.children].forEach(n => n.classList.toggle('dim', focused >= 0 && n !== front));
    }

    /* button or finger down: the place goes in and waits there */
    function press(i) {
      const pl = places[i];
      if (pl.flight) clear(pl);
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
      let sprung = false, moving = false, from;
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
        if (type === 'pointerdown' && e.button === 0 && !held) {
          const was = focused, hit = under(e);
          const onIt = was >= 0 && places[was].g.contains(e.target);
          if (was >= 0) send(was);
          if (hit >= 0 && !onIt && hit !== was) press(hit);
        }
        if (busy || held) e.stopPropagation();
      }, true));
    /* a press away from the drawing also puts the place back */
    addEventListener('pointerdown', e => { if (focused >= 0 && !stage.contains(e.target)) send(focused); });
    addEventListener('pointerup', e => { if (held) release(under(e) === held.pl.i); });
    addEventListener('pointercancel', () => { if (held) release(false); });
    addEventListener('blur', () => { if (held) release(false); });
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (held) release(false); else if (focused >= 0) send(focused);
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
