# site

The assembled Docks website: every finished piece (header, landing intro, events, community photos, hairline focus map, persona cards, Key button) laid out to the QQE-website Figma file, plus the East Quay Market visitor map and commission planner. Self-contained, no build step; this folder can be published on its own.

Entry points: `index.html` (home), `about.html`, `vendors.html`, `vendor-signup.html`, `planner.html`, `in-the-area.html`, `contact.html`, `sign-in.html`, `404.html` (shown for any missing page), `seating.html` (seating builder, not linked from the menu).

Scrolling: every page uses `shared/scroll.js` (guide: `shared/SCROLL.md`). Don't add another page-scroll effect. The header scrolls away and fades; each page's last screen leaves 56px of the footer showing.

Page changes use the "Gangway" transition (`shared/transitions.css` and `.js`, chosen in `page-transitions/`); browsers without page-to-page view transitions change page as usual.

Home: the landing (line drawing, render, text sheet, then the header drops in; it plays once per browser tab) comes from `landing/final/`; This Month is the cards from `events/final/` with the month drop-down from `events/month-drop.*`. `about.html` with `about/` comes from `about-page/sticky-v4/`, using the site's header, footer and corrected text.

Notes: files under `header/`, `events/`, `community-photos/`, `landing/`, `map/`, `persona-cards/`, `buttons/` and `shared/` are copies of the originals in the repo root, so changes there need copying across. The contact and sign-up forms send and store nothing.

`apps/market-map.html` is the Vendors page's map. It is built by `market-map-study/build.py` in the repo root, so change it there. `apps/visitor-map.html` is the earlier map, kept as the source of the layout and vendor details.
