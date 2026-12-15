/* About page: the opening only. The scrolling is the site's own, ../shared/scroll.js. */
(() => {
  const VIDEO = 1200, TITLE_AT = 1250, RISE = 650, I = .45;

  const $ = s => document.querySelector(s);
  const hero = $('.hero'), shrink = $('.shrink'), win = $('.window'), film = $('.film');
  const video = hero.querySelector('video'), title = hero.querySelector('h1'), line = $('.line');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lerp = (a, b) => a + (b - a) * I;
  let opening = [];

  function fit() {
    const w = hero.clientWidth, room = hero.clientHeight, u = w / 1728;
    // upright screens get a bigger title than the scaled Figma size would give
    const least = w < room ? Math.min(.15 * w, 96) : 40;
    const s = Math.max(Math.min(u, room / 1022), least / 128);
    const short = room - 256 * s;
    const vw = Math.max(1.335 * w, room * 16 / 9), vh = vw * 9 / 16;
    shrink.style.height = `${room}px`;
    Object.assign(video.style, {
      width: `${vw}px`, left: `${(w - vw) / 2}px`, bottom: 'auto',
      top: `${Math.min(0, Math.max(room - vh, short / 2 - .54 * vh))}px`,
    });
    Object.assign(title.style, { fontSize: `${128 * s}px`, height: `${128 * s}px`, bottom: `${64 * s}px` });
    return { u, lifted: `inset(0 0 ${100 * (room - short) / room}% 0)` };
  }

  function open(time = 0) {
    opening.forEach(a => a.cancel());
    const { u, lifted } = fit();
    const inOut = `cubic-bezier(${lerp(.45, .87)}, 0, ${lerp(.55, .13)}, 1)`;
    const all = 'inset(0 0 0% 0)';
    const play = (el, frames, duration, easing, delay = 0) => el.animate(frames, { duration, delay, easing, fill: 'both' });
    if (reduced.matches) {
      win.style.clipPath = 'none';
      line.style.transform = 'none';
      opening = [play(shrink, [{ clipPath: all }, { clipPath: lifted }], 1, 'linear', TITLE_AT),
                 play(title, [{ opacity: 0 }, { opacity: 1 }], 300, 'ease', TITLE_AT)];
    } else {
      opening = [
        play(win, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: all }], VIDEO, inOut),
        play(film, [{ transform: `translateY(${-90 * I * u}px)` }, { transform: 'none' }], VIDEO, inOut),
        play(shrink, [{ clipPath: all }, { clipPath: lifted }], RISE, inOut, TITLE_AT),
        play(line, [{ transform: 'translateY(115%)' }, { transform: 'none' }], RISE, 'cubic-bezier(.23, 1, .32, 1)', TITLE_AT + RISE * .3),
      ];
    }
    opening.forEach(a => { a.currentTime = time; });
  }

  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  DocksScroll.lock();   // nothing else moves until the title has landed
  fit();
  let started = false;
  function start() {
    if (started) return;
    started = true;
    video.play().catch(() => {});
    open();
    setTimeout(() => DocksScroll.unlock(), TITLE_AT + RISE * 1.3);
  }
  if (video.readyState >= 2) start();
  else {
    video.addEventListener('loadeddata', start, { once: true });
    setTimeout(start, 2000);
  }
  addEventListener('resize', () => open(Math.max(0, ...opening.map(a => a.currentTime))));
})();
