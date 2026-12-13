/* Sets --hh to the header's height so page sections can size against it. */
(() => {
  const h = document.querySelector('.header');
  if (!h) return;
  const set = () => document.documentElement.style.setProperty('--hh', h.offsetHeight + 'px');
  set();
  addEventListener('resize', set);
  document.fonts?.ready.then(set);
})();
