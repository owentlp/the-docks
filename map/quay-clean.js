/* Queens Quay East as one quiet isometric model. Seven places, four transit pieces and the waterfront
   path answer the pointer: each floats up slowly, its pieces following one another.
   The transit layer: Queens Quay behind the front buildings
   (bike path, streetcar tracks, two car lanes), the Jarvis Slip inlet beside Sugar Beach, a bike
   lock-up at the corner of Sugar Beach and Queens Quay, and the water taxi and its route.
   World units: x runs west to east along the quay, y is north (negative) to south (positive, the lake). */
const { Cam, disposer, facing, fillet, fit, hull, mk, open, place, pointer, poly, prism, proj, put, register, rrect, solid, tdone, tset, tval, tween } = HL;

const NAMES = ["sugar beach", "george brown", "sherbourne", "market", "parliament slip", "arts centre", "biidaasige", "streetcar", "streetcar east", "bike lock-up", "water taxi", "waterfront path"];
const DUR = 950, STEP = 55;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(14, 0.56, 1.0);
  fit(C, [[-64, -80, 34], [372, -80, 34], [-64, 30, 0], [372, 82, 0]], 200, 152);   // 152: lifted from 166 so the waterfront sits higher in the band
  const P = proj(C), front = facing(C);
  let lift = value, act = -1;

  /* steps round each corner. The kernel's own 4 show as flats once a place is enlarged (Hairline rule 09) */
  const STEPS = 14;

  const path = (g, cls, d) => mk("path", { class: cls, d }, g);
  const line = (g, pts, z, cls = "nf lo") => path(g, cls, open(pts.map((p) => P(p[0], p[1], z))));
  /* one smooth curve through the points */
  const smooth = (pts, n = 16) => {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [pts[Math.max(i - 1, 0)], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]];
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    return out.concat([pts[pts.length - 1]]);
  };
  const bend = (g, pts, z, cls) => line(g, smooth(pts), z, cls);
  /* an open line with its corners rounded: one radius a point, 0 at the ends */
  const rounded = (pts, radii) => fillet(pts, radii, STEPS);
  /* a soft slab: its outline filleted, then a second line for thickness */
  const slab = (g, pts, r, t, z = 0, cls = "sil") => {
    const f = fillet(pts, pts.map(() => r), STEPS);
    path(g, cls, poly(f.map((p) => P(p[0], p[1], z))));
    return path(g, cls, poly(f.map((p) => P(p[0], p[1], z + t))));
  };
  /* a rounded solid: silhouette and one crease */
  const block = (g, x0, y0, x1, y1, r, z0, z1, cls) => {
    const b = 1.2, s = solid(g);
    const ring = rrect(x0, y0, x1, y1, r, STEPS), inner = rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b), STEPS);
    put(s, prism(P, front, ring, inner, z0, z1));
    if (cls) { s.sil.setAttribute("class", cls); s.cr.setAttribute("class", "nf lo"); }
    return s;
  };
  const tree = (g, x, y, r, z = 0, cls = "sil") => {
    const base = P(x, y, z), top = P(x, y, z + r * 1.5);
    path(g, "nf lo", open([base, top]));
    place(mk("ellipse", { class: cls, rx: r, ry: r * 0.94 }, g), top);
  };

  /* a market stall: walls, a pitched roof, and an optional colour for both */
  const hut = (g, x, y, tint) => {
    const s = block(g, x - 4, y - 3.5, x + 4, y + 3.5, 1.5, 2, 6);
    const at = (dx, dy, z) => P(x + dx, y + dy, z);
    const roof = path(g, "sil", poly(hull([at(-4, -3.5, 6), at(4, -3.5, 6), at(4, 0, 9), at(4, 3.5, 6), at(-4, 3.5, 6), at(-4, 0, 9)])));
    path(g, "nf", open([at(-4, 0, 9), at(4, 0, 9)]));
    path(g, "nf", open([at(4, 3.5, 6), at(4, 0, 9), at(4, -3.5, 6)]));
    if (tint) [s.sil, roof].forEach((el) => el.classList.add(tint));
  };

  /* every entry is { box: [x0, x1, y0, y1], draw }; painted far to near */
  const scene = [];
  const ground = mk("g", {}, svg);
  /* the dock edge and the back of the promenade, broken at Jarvis Slip and Parliament Slip */
  line(ground, [[272, 0], [1900, 0]], 0, "nf");
  line(ground, [[-1500, -7], [-22, -7]], 0);
  line(ground, [[5.3, -7], [244, -7]], 0);
  line(ground, [[272, -7], [1900, -7]], 0);

  /* Jarvis Slip: the dock edge turns in, follows Sugar Beach's west shore north, and stops well short of Queens Quay */
  line(ground, rounded([[-1500, 0], [-26, 0], [-6.3, -34.5], [22.1, -34.5], [1, 0], [244, 0]], [0, 4, 11, 7, 4, 0]), 0, "nf");
  [[-14, -10], [-6, -22]].forEach(([x, y]) => bend(ground, [[x, y], [x + 5, y - 1.5], [x + 10, y], [x + 15, y - 1.5]], 0));

  /* Queens Quay, south to north: the bike path, the streetcar, two car lanes */
  [-50, -54, -64, -71].forEach((y, k) => line(ground, [[-1500, y], [1900, y]], 0, k % 3 ? "nf lo" : "nf"));

  /* the water taxi: in from the lake to the alcove on Biidaasige Park's south-west shore, up to the Arts Centre, into the
     middle of the market, then on west. One smooth line through these points, the stops among them (STOPS). */
  const STOPS = [[331, 67], [290, 10], [109, 44]];         // Biidaasige Park, Arts Centre, the market
  const ROUTE = [[336, 112], [333, 88], STOPS[0], [311, 52], [299, 26], STOPS[1], [258, 18], [200, 44], [136, 54], STOPS[2], [82, 54], [20, 60], [-110, 64]];
  /* a light rolling average over the curve takes the kinks out of the turns; the ends stay put */
  const ease = (pts, r = 7) => pts.map((p, i) => {
    const lo = Math.max(i - r, 0), hi = Math.min(i + r, pts.length - 1), w = Math.min(i - lo, hi - i);
    const near = pts.slice(i - w, i + w + 1);
    return [0, 1].map((j) => near.reduce((t, q) => t + q[j], 0) / near.length);
  });
  const WAY = ease(smooth(ROUTE));
  line(ground, WAY, 0, "nf t-taxi");
  [[40, 30], [88, 56], [232, 34], [262, 62], [70, 70], [196, 68], [18, 46]].forEach(([x, y]) =>
    bend(ground, [[x, y], [x + 5, y - 1.5], [x + 10, y], [x + 15, y - 1.5]], 0));

  /* the neighbours: low, rounded, dim, and never answering */
  [[42, -40, 54, -12, 16], [98, -44, 105, -14, 20], [138, -42, 160, -14, 14], [166, -46, 186, -16, 24], [192, -40, 212, -14, 18], [218, -44, 236, -16, 27],
   [324, -44, 340, -16, 17], [346, -42, 368, -14, 12], [20, -88, 40, -76, 20], [70, -90, 92, -76, 28], [150, -90, 172, -76, 32], [296, -90, 314, -76, 26]]
    .forEach(([x0, y0, x1, y1, h]) => scene.push({ box: [x0, x1, y0, y1], draw: (g) => block(g, x0, y0, x1, y1, 5, 0, h, "lo") }));
  [330, 346, 362].forEach((x) =>
    scene.push({ box: [x - 2, x + 2, -5.5, -1.5], draw: (g) => tree(g, x, -3.5, 2.1, 0, "sil") }));

  /* the Redpath sugar refinery, across the slip from Sugar Beach */
  scene.push({ box: [-54, -30, -40, -8], draw: (g) => { block(g, -54, -40, -30, -8, 5, 0, 16, "lo"); block(g, -50, -36, -38, -22, 4, 16, 30, "lo"); } });

  /* a rounded solid turned to an angle: for the water taxi, which follows its line */
  const turned = (cx, cy, L, W, r, th) => {
    const c = Math.cos(th), n = Math.sin(th);
    return rrect(-L / 2, -W / 2, L / 2, W / 2, r, STEPS).map((q) => ({ u: cx + q.u * c - q.v * n, v: cy + q.u * n + q.v * c, nu: q.nu * c - q.nv * n, nv: q.nu * n + q.nv * c }));
  };
  const boatSolid = (g, cx, cy, L, W, r, th, z0, z1, cls) => {
    const ring = turned(cx, cy, L, W, r, th), inner = turned(cx, cy, L - 2.4, W - 2.4, Math.max(0.3, r - 1.2), th), sd = solid(g);
    put(sd, prism(P, front, ring, inner, z0, z1));
    if (cls) sd.sil.classList.add(cls);
    return sd;
  };
  /* the boat sits on the line between the Arts Centre and the market, pointing the way it travels */
  const BK = WAY.reduce((best, q, k) => (Math.abs(q[0] - 214) < Math.abs(WAY[best][0] - 214) ? k : best), 1);
  const [BX, BY] = WAY[BK], BTH = Math.atan2(WAY[BK + 1][1] - WAY[BK - 1][1], WAY[BK + 1][0] - WAY[BK - 1][0]);
  const along = (d, w = 0) => [BX + d * Math.cos(BTH) - w * Math.sin(BTH), BY + d * Math.sin(BTH) + w * Math.cos(BTH)];
  const BOAT = [along(-10, -4), along(10, -4), along(10, 4), along(-10, 4)];

  /* the seven places: top is the height used for pointing, pieces are lifted one after another */
  const places = [
    { foot: [[2, -2], [28, -46], [38, -44], [34, -2]], top: 8, pieces: [
      (g) => slab(g, [[2, -2], [28, -46], [38, -44], [34, -2]], 5, 2.5),
      (g) => [[30, -38], [31, -29], [28, -21]].forEach(([x, y]) => tree(g, x, y, 3.6, 2.5)),
      (g) => [[22, -26], [17, -17], [24, -13], [11, -8], [19, -7]].forEach(([x, y]) => { line(g, [[x, y], [x, y]], 2.5); path(g, "nf", open([P(x, y, 2.5), P(x, y, 7)])); block(g, x - 2.8, y - 2.8, x + 2.8, y + 2.8, 2.8, 7, 8).sil.classList.add("pink"); }),
      (g) => [[30, -12], [27, -5]].forEach(([x, y]) => tree(g, x, y, 3.4, 2.5))
    ] },
    { foot: [[58, -40], [94, -40], [94, -10], [58, -10]], top: 22, pieces: [
      (g) => block(g, 58, -40, 94, -12, 7, 0, 15),
      (g) => block(g, 62, -36, 80, -20, 5, 15, 21).sil.classList.add("yellow"),
      (g) => block(g, 84, -34, 90, -20, 2.5, 15, 18)
    ] },
    { foot: [[108, -4], [116, -44], [132, -44], [124, -4]], top: 6, pieces: [
      (g) => slab(g, [[108, -4], [116, -44], [132, -44], [124, -4]], 6, 2).classList.add("green"),
      (g) => { bend(g, [[113, -6], [116, -18], [119, -26], [122, -42]], 2, "nf"); bend(g, [[116, -6], [119, -18], [122, -26], [125, -42]], 2, "nf"); },
      (g) => [[127, -38], [126, -30], [123, -18]].forEach(([x, y]) => tree(g, x, y, 3.2, 2))
    ] },
    { foot: [[67, 10], [155, 10], [155, 44], [67, 44]], top: 9,
      base: [[[67, 10], [155, 10], [155, 20], [147, 20], [147, 44], [133, 44], [133, 20], [115, 20], [115, 36], [103, 36], [103, 20], [87, 20], [87, 42], [75, 42], [75, 20], [67, 20]], 2], pieces: [
      (g) => slab(g, [[67, 10], [155, 10], [155, 20], [67, 20]], 3, 2),
      (g) => { slab(g, [[75, 20], [87, 20], [87, 42], [75, 42]], 3, 2); slab(g, [[103, 20], [115, 20], [115, 36], [103, 36]], 3, 2); slab(g, [[133, 20], [147, 20], [147, 44], [133, 44]], 3, 2); },
      /* stalls: [x, y, tint] */
      ...[[[81, 25, "yellow"], [81, 36]], [[93, 15], [109, 26, "blue"], [123, 15]], [[140, 27, "red"], [140, 38], [149, 15, "yellow"]]].map((huts) => (g) => huts.forEach(([x, y, tint]) => hut(g, x, y, tint)))
    ] },
    { foot: [[242, -46], [270, -46], [274, 2], [240, 2]], top: 6, pieces: [
      (g) => { slab(g, [[242, -46], [270, -46], [274, 2], [240, 2]], 5, 2); slab(g, [[246, -42], [266, -42], [269, -4], [245, -4]], 4, 0, 2).classList.add("blue"); },
      (g) => { block(g, 259, -32, 265, -8, 2.5, 2, 4); block(g, 260, -28, 264, -18, 2, 4, 7); },
      (g) => [[251, -34], [250, -24], [253, -15]].forEach(([x, y]) => slab(g, [[x, y - 3.5], [x + 1.8, y], [x + 1.2, y + 3], [x - 1.2, y + 3], [x - 1.8, y]], 1, 0, 2, "nf")),
      (g) => { line(g, [[240, -1], [257, -1], [274, -1]], 6, "nf"); line(g, [[240, 3], [257, 3], [274, 3]], 6, "nf"); }
    ] },
    { foot: [[282, -42], [316, -42], [316, -10], [282, -10]], top: 30, pieces: [
      (g) => block(g, 282, -40, 318, -10, 5, 0, 13),
      (g) => { const s = block(g, 287, -38, 313, -14, 12, 13, 28); s.sil.classList.add("rest", "pink"); },   // the Arts Centre drum takes pink
      (g) => [[295, -30], [303, -24], [308, -31]].forEach(([x, y]) => tree(g, x, y, 2.4, 28))
    ] },
    { foot: [[316, 26], [344, 16], [374, 28], [376, 66], [354, 80], [330, 58]], top: 8,
      base: [[[316, 30], [328, 20], [346, 18], [374, 28], [378, 62], [362, 80], [344, 76], [332, 58], [318, 46]], 9], pieces: [
      (g) => slab(g, [[316, 30], [328, 20], [346, 18], [374, 28], [378, 62], [362, 80], [344, 76], [332, 58], [318, 46]], 9, 3),
      (g) => { bend(g, [[322, 34], [338, 30], [350, 40], [360, 58], [362, 76]], 3, "nf"); bend(g, [[326, 37], [337, 34], [346, 43], [356, 60], [357, 75]], 3); },
      (g) => [[338, 24, 4], [350, 25, 3], [330, 45, 3.6], [341, 56, 4.4]].forEach(([x, y, r]) => tree(g, x, y, r, 3, "sil green")),
      (g) => [[366, 44, 5], [369, 58, 3.8], [352, 70, 4.6]].forEach(([x, y, r]) => tree(g, x, y, r, 3, "sil green"))
    ] },
    /* the streetcars on Queens Quay: westbound on the north track behind Sherbourne Common,
       eastbound on the south track above Jarvis Slip */
    { foot: [[102, -63], [132, -63], [132, -59.4], [102, -59.4]], top: 5, base: [[[102, -63], [132, -63], [132, -59.4], [102, -59.4]], 1.6], pieces: [
      (g) => block(g, 102, -63, 132, -59.4, 1.6, 0, 5).sil.classList.add("red")
    ] },
    { foot: [[-42, -58.6], [-12, -58.6], [-12, -55], [-42, -55]], top: 5, base: [[[-42, -58.6], [-12, -58.6], [-12, -55], [-42, -55]], 1.6], pieces: [
      (g) => block(g, -42, -58.6, -12, -55, 1.6, 0, 5).sil.classList.add("red")
    ] },
    /* the bike lock-up: at the corner of Sugar Beach and Queens Quay, between the head of the slip and the road */
    { foot: [[-3, -47], [14, -47], [14, -39], [-3, -39]], top: 6, base: [[[-3, -47], [14, -47], [14, -39], [-3, -39]], 3], pieces: [
      (g) => block(g, -3, -47, 14, -39, 3, 0, 4),
      (g) => block(g, 0, -45, 11, -41, 2, 4, 6).sil.classList.add("green")
    ] },
    /* the water taxi: a soft green hull and a white cabin toward the stern */
    { foot: BOAT, top: 5, base: [BOAT, 4], pieces: [
      (g) => boatSolid(g, BX, BY, 20, 8, 4, BTH, 0, 2, "green"),
      (g) => { const [cx, cy] = along(-2.5); boatSolid(g, cx, cy, 9, 5, 2.5, BTH, 2, 4.6); }
    ] },
    /* the waterfront path, Sugar Beach to Parliament Slip; it stays where it is when brought forward */
    { foot: [[2, -1.5], [239, -1.5], [239, 5], [2, 5]], top: 2, pieces: [
      (g) => slab(g, [[2, -1.5], [239, -1.5], [239, 5], [2, 5]], 3, 2).classList.add("orange"),
      (g) => { for (let x = 8; x < 232; x += 9) line(g, [[x, 1.75], [x + 4.5, 1.75]], 2, "nf"); },
      /* its trees stand on the promenade's north edge and rise with it */
      (g) => [50, 62, 100, 134, 148, 162, 176, 190, 204, 218, 232].forEach((x) => tree(g, x, -0.4, 2.1, 2, "sil"))
    ] }
  ];
  const PATH = places.length - 1;
  places.forEach((pl, i) => {
    const xs = pl.foot.map((p) => p[0]), ys = pl.foot.map((p) => p[1]);
    scene.push({ box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], draw: (g) => {
      g.setAttribute("data-place", i);
      /* left behind on the ground when the place lifts: a shadow and a dashed border */
      pl.under = mk("g", { class: "under", visibility: "hidden" }, g);
      const [shape, r] = pl.base || [pl.foot, 5];
      slab(pl.under, shape, r, 0, 0, "fo shade");
      slab(pl.under, shape, r, 0, 0, "nf dash");
      pl.parts = pl.pieces.map((draw) => { const node = mk("g", {}, g); draw(node); return { node, z: tween(0, DUR) }; });
      pl.g = g;
    } });
    /* the hit shape is the rest pose, so a rising piece never slips from under the pointer */
    pl.hit = hull(pl.foot.flatMap((p) => [P(p[0], p[1], 0), P(p[0], p[1], pl.top + 4)]));
  });
  /* apart front to back: the northern one first; otherwise the western one first */
  const behind = ({ box: a }, { box: b }) => (a[3] <= b[2] ? true : b[3] <= a[2] ? false : a[0] + a[1] < b[0] + b[1]);
  const queue = scene.sort((a, b) => a.box[2] + a.box[3] - b.box[2] - b.box[3]);
  while (queue.length) {
    const i = queue.findIndex((b) => !queue.some((a) => a !== b && behind(a, b)));
    queue.splice(Math.max(i, 0), 1)[0].draw(mk("g", {}, svg));
  }
  /* the footbridge to the park */
  const bridge = mk("g", {}, svg);
  [[0, 0], [-6, 3]].forEach(([dx, dy]) => bend(bridge, [[288 + dx, -4 + dy], [304 + dx, -5 + dy], [314 + dx, 4 + dy], [318 + dx, 18 + dy], [326 + dx, 28 + dy]], 4, "nf"));

  const ends = [P(-8, 1.75, 0), P(380, 1.75, 0)];

  const inside = ([x, y], pts) => pts.reduce((odd, a, i) => {
    const b = pts[(i + 1) % pts.length];
    return (a[1] > y) !== (b[1] > y) && x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) ? !odd : odd;
  }, false);
  const rise = (z) => P(0, 0, 0)[1] - P(0, 0, z)[1];

  const B = register(stage, (_dt, now) => {
    let moving = false;
    places.forEach((pl) => pl.parts.forEach((part) => {
      part.node.setAttribute("transform", `translate(0 ${-rise(tval(part.z, now)).toFixed(2)})`);
      if (!tdone(part.z, now)) moving = true;
    }));
    return moving;
  });
  bag.add(B.unregister);

  const mark = svg.querySelector(".rest");
  mark.classList.add("hi");
  function choose(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    places.forEach((pl, i) => {
      pl.g.classList.toggle("on", i === a);
      pl.under.setAttribute("visibility", i === a ? "visible" : "hidden");
      pl.g.querySelectorAll(".sil").forEach((el) => el.classList.toggle("hi", i === a));
      /* the base moves first and the pieces on it follow, rising a little further */
      pl.parts.forEach((part, k) => tset(part.z, i === a ? lift + Math.min(k, 3) * lift * 0.16 : 0, now, k * STEP));
    });
    mark.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : NAMES[a];
    B.wake();
  }
  const at = (point) => places.reduce((best, pl, i) => (inside(point, pl.hit) && (i !== PATH || best < 0) ? i : best), -1);
  bag.add(pointer(stage, { move: (p) => choose(at(p)), down: (p) => choose(at(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { lift = v; }, destroy: bag.dispose, pick: choose, at, along: PATH, keep: 3,
    /* the point on the path at a fraction of the map's width */
    onPath: (f) => { const [a, b] = ends, x = f * 400; return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]; } };
}

hairline({
  name: "quay",
  names: NAMES,
  means: "Seven places and the waterfront path on Queens Quay East: the one under the pointer floats up, its pieces following one another.",
  rules: [1, 5, 8, 9],
  range: [4, 7, 11],
  tour: [[60, 160], [180, 190], [320, 140], null],
  mount,
});
