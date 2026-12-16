/* In the Area: press a picture in a place's card and it grows and glides into the middle of the
   window over a dimmed page. Press it again, press anywhere, or Escape, and it glides back into its
   frame. Web Animations with the card's own curves; a press half way turns it round from where it is.
   Reduced motion: a plain fade. Added 16 Dec; styles in map/zoom.css. Touches no other script. */
(function () {
  const OPEN = 520, SHUT = 380, FADE = 200;
  const EASE_OPEN = 'cubic-bezier(0.32, 0.72, 0, 1)', EASE_SHUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let veil, pic, from = null, shown = false, anims = [];

  /* the picture's frame on the page and its big place in the window, as two poses of the copy.
     The copy is laid out at the big size; the small pose shrinks it onto the frame and clips it
     to the frame's crop, so the move is one transform and one clip */
  function poses(img) {
    const nw = img.naturalWidth, nh = img.naturalHeight, S = img.parentElement.getBoundingClientRect();
    const W = document.documentElement.clientWidth, H = innerHeight;
    const m = Math.max(16, Math.min(64, W * .04));
    const f = Math.min((W - 2 * m) / nw, (H - 2 * m) / nh);
    const T = { w: nw * f, h: nh * f };
    T.left = (W - T.w) / 2; T.top = (H - T.h) / 2;
    const s = Math.max(S.width / nw, S.height / nh) * nw / T.w;     // the frame crops like object-fit: cover
    const dx = S.left + S.width / 2 - T.left - T.w * s / 2, dy = S.top + S.height / 2 - T.top - T.h * s / 2;
    const ix = Math.max(0, (T.w - S.width / s) / 2), iy = Math.max(0, (T.h - S.height / s) / 2);
    if (still.matches) return { T, small: { opacity: 0 }, big: { opacity: 1 } };
    return {
      T,
      small: { transform: `translate(${dx}px, ${dy}px) scale(${s})`, clipPath: `inset(${iy}px ${ix}px round ${6 / s}px)` },
      big: { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px round 6px)' }
    };
  }

  function lay(T) {
    Object.assign(pic.style, { left: T.left + 'px', top: T.top + 'px', width: T.w + 'px', height: T.h + 'px' });
  }

  /* from where it is now (or from fresh) to a pose; the veil follows */
  function play(start, to, veilTo, dur, ease, keep) {
    const cs = getComputedStyle(pic), v0 = start ? 0 : +getComputedStyle(veil).opacity;
    const now = start || (still.matches ? { opacity: cs.opacity } : { transform: cs.transform, clipPath: cs.clipPath });
    anims.forEach(a => a.cancel());
    const opt = { duration: still.matches ? FADE : dur, easing: still.matches ? 'ease' : ease, fill: keep ? 'forwards' : 'none' };
    anims = [pic.animate([now, to], opt), veil.animate([{ opacity: v0 }, { opacity: veilTo }], opt)];
    return anims[0];
  }

  function open(img) {
    if (from && from !== img) drop();
    const fresh = !shown && pic.hidden;
    const p = poses(img);
    from = img; shown = true;
    if (fresh) { pic.src = img.currentSrc || img.src; lay(p.T); }
    else if (!anims.some(a => a.playState === 'running')) lay(p.T);
    pic.alt = img.alt;
    pic.hidden = veil.hidden = false;
    pic.classList.remove('is-going'); veil.classList.remove('is-going');
    img.style.visibility = 'hidden';
    play(fresh ? p.small : null, p.big, 1, OPEN, EASE_OPEN, false);
  }

  function shut() {
    if (!shown || !from) return;
    shown = false;
    pic.classList.add('is-going'); veil.classList.add('is-going');
    const img = from;
    const go = play(null, poses(img).small, 0, SHUT, EASE_SHUT, true);
    go.onfinish = () => { if (!shown && from === img) drop(); };
  }

  /* put everything away at once */
  function drop() {
    anims.forEach(a => a.cancel()); anims = [];
    if (from) from.style.visibility = '';
    from = null; shown = false;
    pic.hidden = veil.hidden = true;
    pic.removeAttribute('src');
  }

  function setup() {
    veil = document.createElement('div');
    veil.className = 'az-veil';
    pic = document.createElement('img');
    pic.className = 'az-pic';
    pic.draggable = false;
    pic.hidden = veil.hidden = true;
    document.body.append(veil, pic);
    /* a press on the veil or the picture sends it back; it stops here so the map does not put its place back */
    [veil, pic].forEach(n => {
      n.addEventListener('pointerdown', e => e.stopPropagation());
      n.addEventListener('click', e => { e.stopPropagation(); shut(); });
      n.addEventListener('wheel', e => e.preventDefault(), { passive: false });
      n.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
    });
    /* the frame takes the press, so a picture on its way back (hidden in its frame) can be caught again */
    document.addEventListener('click', e => {
      const frame = e.target.closest && e.target.closest('.area-card .ac-frame');
      const img = frame && frame.querySelector(':scope > img');
      if (!img || !img.complete || !img.naturalWidth) return;
      if (shown && from === img) shut(); else open(img);
    });
    /* Escape puts the picture back first; the place stays open for the next Escape */
    addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !shown) return;
      e.stopPropagation();
      e.preventDefault();
      shut();
    }, true);
    addEventListener('resize', () => {
      if (!shown || !from) return;
      anims.forEach(a => a.cancel()); anims = [];
      lay(poses(from).T);
    });
  }

  if (document.body) setup(); else addEventListener('DOMContentLoaded', setup);
})();
