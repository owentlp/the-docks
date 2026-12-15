/* Which way the page transition runs (menu order), and keeping the header still while it does.
   Load in <head>, without defer: it has to be listening before the page is first drawn. Style: transitions.css. */
(() => {
  const ORDER = ["index", "about", "vendors", "in-the-area", "contact", "sign-in"];
  const page = (url) => new URL(url, location.href).pathname.split("/").pop().replace(".html", "") || "index";
  // pages outside the menu (planner, booking, 404) count as further along than the menu
  const at = (name) => (ORDER.includes(name) ? ORDER.indexOf(name) : ORDER.length);
  const store = (k, v) => { try { v === undefined ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} };
  const read = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };

  // the header stays where it is, as long as it is on screen
  const hold = () => {
    const header = document.querySelector(".header");
    if (header && scrollY < 8) header.style.viewTransitionName = "site-header";
    return () => header?.style.removeProperty("view-transition-name");
  };

  let fromKeys = false; // key presses change page at once
  addEventListener("click", (e) => { fromKeys = e.detail === 0 && !!e.target.closest?.("a[href]"); }, true);

  addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return;
    store("docks-from", page(location.href));
    if (fromKeys) { store("docks-instant", "1"); e.viewTransition.skipTransition(); return; }
    e.viewTransition.finished.finally(hold());
  });

  addEventListener("pagereveal", (e) => {
    const t = e.viewTransition, from = read("docks-from"), instant = read("docks-instant");
    store("docks-instant");
    if (!t) return;
    if (instant || from === null || from === page(location.href)) return t.skipTransition();
    t.types.add(at(page(location.href)) < at(from) ? "back" : "forward");
    const release = hold();
    const edge = document.body.appendChild(document.createElement("div"));
    edge.className = "gangway-edge";
    t.finished.finally(() => { edge.remove(); release(); });
  });
})();
