/* ==========================================================================
   Persona Deck — Arching Split (Round 3 · Variation 02)
   - Fixed home slots in a symmetric fanned hand
   - Monotonic wing parting keeps both adjacent cards wide open & clickable
   - Hover peeks gently in place without changing z-index
   - Only selecting raises a card to the front plane (z-index: 20)
   - Click outside cards (or press Escape) to return all cards to the stack
   ========================================================================== */

(() => {
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const BASE_DURATION_MS = 600;
  const isCompact = () => window.innerWidth <= 960;

  const monotonicPush = (absDist) => {
    if (absDist === 1) return 56;
    if (absDist === 2) return 80;
    if (absDist === 3) return 94;
    return 102;
  };

  function computeArchingSplitPose(idx, total, selectedIdx, hoveredIdx) {
    const s = isCompact() ? 0.56 : 1;
    const center = (total - 1) / 2;
    const offset = idx - center;
    const abs = Math.abs(offset);

    let x = offset * 90 * s;
    let y = (24 + abs * abs * 6) * s;
    let rot = offset * 6.0;
    let scale = 0.915;

    const isSel = idx === selectedIdx;
    const isHov = idx === hoveredIdx && !isSel;

    // Monotonic wing parting around the selected card
    if (selectedIdx !== null && !isSel) {
      const dist = idx - selectedIdx;
      const dir = Math.sign(dist);
      const absDist = Math.abs(dist);
      x += dir * monotonicPush(absDist) * s;
      rot += dir * (absDist === 1 ? 4.2 : 5.4);
      y += (12 + absDist * 3.5) * s;
    }

    // Gentle neighbor parting on hover (never moves the hovered card sideways)
    if (hoveredIdx !== null && hoveredIdx !== selectedIdx && !isHov && !isSel) {
      const dist = idx - hoveredIdx;
      const dir = Math.sign(dist);
      const absDist = Math.abs(dist);
      x += dir * (absDist === 1 ? 24 : 30) * s;
      rot += dir * (absDist === 1 ? 2.0 : 2.2);
    }

    if (isSel) {
      y -= 92 * s;
      rot = 0;
      scale = 1.045;
    } else if (isHov) {
      y -= 48 * s;
      rot *= 0.5;
      scale = 0.965;
    }

    return { x, y, rot, scale };
  }

  function initPersonaDeck(deckEl) {
    if (!deckEl || deckEl._personaDeckReady) return null;
    deckEl._personaDeckReady = true;

    const cards = Array.from(deckEl.querySelectorAll(".persona-card"));
    if (!cards.length) return null;

    const initialAttr = deckEl.dataset.initial;
    let selectedIdx =
      initialAttr !== undefined && initialAttr !== "" && !Number.isNaN(Number(initialAttr))
        ? Number(initialAttr)
        : null;
    let hoveredIdx = null;
    let returningIdx = null;
    let zToken = 0;

    function select(nextIdx) {
      if (nextIdx === selectedIdx) return;

      const prevIdx = selectedIdx;
      selectedIdx = nextIdx;
      if (hoveredIdx === nextIdx) hoveredIdx = null;

      const token = ++zToken;
      returningIdx = prevIdx;
      render();

      deckEl.dispatchEvent(
        new CustomEvent("persona-select", {
          bubbles: true,
          detail: {
            index: selectedIdx,
            card: selectedIdx !== null ? cards[selectedIdx] : null,
          },
        })
      );

      if (prevIdx !== null) {
        const settleDelay = reducedMotionQuery.matches ? 20 : Math.round(BASE_DURATION_MS * 0.45);
        window.setTimeout(() => {
          if (zToken !== token) return;
          returningIdx = null;
          render();
        }, settleDelay);
      }
    }

    function render() {
      deckEl.dataset.hasSelection = String(selectedIdx !== null);

      cards.forEach((card, idx) => {
        const pose = computeArchingSplitPose(idx, cards.length, selectedIdx, hoveredIdx);
        const isSel = idx === selectedIdx;
        const isHov = idx === hoveredIdx && !isSel;
        const isRet = idx === returningIdx && !isSel;

        card.dataset.selected = String(isSel);
        card.dataset.hovered = String(isHov);
        card.setAttribute("aria-pressed", String(isSel));

        // Natural deck z-order preserved on hover; only selected card rises to front
        let z = idx + 1;
        if (isSel) z = 20;
        else if (isRet) z = 14;
        card.style.zIndex = String(z);

        if (reducedMotionQuery.matches) {
          const lift = isSel ? -28 : isHov ? -12 : 0;
          card.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${(24 + lift).toFixed(1)}px, 0) scale(${isSel ? 1.02 : 0.92})`;
        } else {
          card.style.transform =
            `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, 0) ` +
            `rotateZ(${pose.rot.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
        }
      });
    }

    cards.forEach((card, idx) => {
      card.addEventListener("click", (e) => {
        e.stopPropagation();
        select(selectedIdx === idx ? null : idx);
      });

      card.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse" && !finePointerQuery.matches) return;
        if (hoveredIdx !== idx) {
          hoveredIdx = idx;
          render();
        }
      });

      card.addEventListener("pointerleave", () => {
        if (hoveredIdx === idx) {
          hoveredIdx = null;
          render();
        }
      });
    });

    // Click whitespace anywhere outside a card to return all cards to the stack
    document.addEventListener("click", (e) => {
      if (selectedIdx === null) return;
      if (e.target.closest(".persona-card, [data-persona-keep]")) return;
      select(null);
    });

    // Keyboard support: Escape returns to stack, Left/Right steps cleanly
    deckEl.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && selectedIdx !== null) {
        e.preventDefault();
        select(null);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        select(selectedIdx === null ? 0 : (selectedIdx + 1) % cards.length);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        select(selectedIdx === null ? cards.length - 1 : (selectedIdx - 1 + cards.length) % cards.length);
      }
    });

    let resizeRaf = 0;
    window.addEventListener("resize", () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(render);
    });

    render();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        deckEl.dataset.ready = "true";
      });
    });
    return { select, reset: () => select(null) };
  }

  window.initPersonaDeck = initPersonaDeck;

  const boot = () => {
    document.querySelectorAll(".persona-deck").forEach(initPersonaDeck);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
