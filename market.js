/* Vendors page, phone: scrolling carries the market map along the waterfront.
   The map (apps/visitor-map.html) says how many px of scrolling its journey needs; .market grows by that much and the map is
   sticky inside it, so ordinary page scrolling moves through the journey and then carries on past the map. Here we only read
   where the page is and tell the map. Nothing cancels or steers the scrolling, so it cannot trap anyone.
   On a wide window the map asks for 0 px and the page is an ordinary page. */
(() => {
  const track = document.querySelector(".market"), frame = track && track.querySelector(".market-frame");
  if (!frame) return;
  let travel = 0;
  const say = m => frame.contentWindow.postMessage({ docksMap: m }, "*");
  const tell = () => {
    if (travel) say({ p: Math.min(1, Math.max(0, -track.getBoundingClientRect().top / travel)) });
  };
  addEventListener("message", e => {
    const m = e.data && e.data.docksMap;
    if (!m || e.source !== frame.contentWindow) return;
    travel = Math.max(0, +m.travel || 0);
    track.style.setProperty("--journey", travel + "px");
    track.classList.toggle("is-journey", travel > 0);
    tell();
  });
  addEventListener("scroll", tell, { passive: true });
  addEventListener("resize", tell);
  frame.addEventListener("load", () => say({ hello: 1 }));
  say({ hello: 1 });
})();
