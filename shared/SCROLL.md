# The Docks scroll feel

Every page of the site scrolls this way. It is one script, `scroll.js`, so the feel is set in one place. **Don't write another scroll effect, copy this code into a page, or change its numbers for one page.**

## What it should feel like

- Every scroll moves the page. It is slightly heavy.
- As a flick weakens, the next section draws the page into place, with no pause, snap or bounce.
- Sections sit back and fade a little until they reach their place.

## Add it to a page

```html
<link rel="stylesheet" href="shared/scroll.css">
<body data-scroll-ticks>                      <!-- ticks: optional section marks -->
  <section class="header">…</section>          <!-- scrolls away, fading -->
  <main>
    <section data-screen aria-label="History">
      <div data-scroll-focus>picture</div>     <!-- sits back and fades -->
      <div data-scroll-focus>words</div>
    </section>
    <footer data-screen data-tone="dark" aria-label="Contact">…</footer>
  </main>
  <script src="shared/scroll.js"></script>
</body>
```

| Attribute | Use |
|---|---|
| `data-screen` | A section the page comes to rest on. At least one window tall; taller ones scroll freely inside |
| `data-scroll-focus` | A part that sits back and fades while out of place. The script sets its `transform` and `opacity`, so don't animate those on the same element |
| `data-scroll-ticks` (on `body`) | Section marks on the right |
| `data-tone="dark"` | White marks over a dark screen |
| `data-scroll-ignore` | An area that handles its own scrolling, such as a map or dialog |

- Load the script after the content.
- Give every section of a page `data-screen`. Unmarked stretches scroll with no pull.
- A component that uses the wheel itself calls `preventDefault()`, and the page then stays still.
- While an opening animation plays: `DocksScroll.lock()`, then `DocksScroll.unlock()`.
- To move the page from a button with the site's own glide: `DocksScroll.glide(y)` (it goes to the resting point nearest `y`). Used by the Behind the Scenes page.

## The events cards are separate

The "This Month" cards have their own scroll animation (`events/events.js`). They take a scroll, swipe or arrow key **only within 32px of the furthest edge of a card or date on show**. Anywhere else the page scrolls with the site's feel. Who gets a scroll is decided as it starts, so a page scroll passing over the cards is not caught.

- Give the events section `data-screen`, and put **no** `data-scroll-focus` on it or inside it.
- Don't change the cards' motion settings to match the site.

## Header and footer

- The header is not fixed. It scrolls away with the page and fades out, and is back at the top.
- One screen is the whole window.
- The last screen of a page stops with the top **56px of the footer** showing. A page with one short screen is that much shorter; a tall last screen has a resting point there.

## Settings

Chosen on 2026-12-14 from `about-page/sticky-v3/`, version 2 "Heavy": weight **20%**, settle time **0.80 s**, intensity **25%**. They are the constants at the top of `scroll.js`. Changing them changes every page.

## Reduced motion

With reduced motion on, scrolling is the browser's own.

## Phones and tablets (first pass, to revisit)

- The phone's own scrolling is kept, and the page is guided into place after the finger lifts.
- One screen is the smallest window height (`svh`), so the toolbar sliding away doesn't move anything.
- Section marks are hidden.
- Not yet tried on a real device.

## Reference page

`about-page/sticky-v4/`
