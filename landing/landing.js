/* Landing intro. From landing/reference.html, unchanged. */
(function () {
      const { Spring, ease, prefersReducedMotion, prepareStrokes, runSketch } = window.QQESpring;

      const DRAW_DURATION_MS = 2750;
      const FADE_DURATION_MS = 3000;
      const AUTO_REVEAL_DELAY_MS = 1000;

      const svgLayer = document.getElementById('svgLayer');
      const renderLayer = document.getElementById('renderLayer');
      const artViewport = document.getElementById('artViewport');
      const whiteSheet = document.getElementById('whiteSheet');
      const sheetTitle = document.getElementById('sheetTitle');
      const sheetBody = document.getElementById('sheetBody');

      const svg = window.mountVendorSVG(svgLayer);
      const strokes = prepareStrokes(svg);

      const sheetSpring = new Spring({ stiffness: 235, damping: 27, mass: 1.0, initial: 0 });
      const titleSpring = new Spring({ stiffness: 255, damping: 28, mass: 0.95, initial: 0 });
      const bodySpring = new Spring({ stiffness: 235, damping: 28, mass: 1.0, initial: 0 });

      let sheetOpen = false;
      let staggerTimers = [];
      let autoRevealTimer = null;
      let userScrolled = false;
      let hasScrolledDown = false;

      sheetSpring.onUpdate((v) => {
        const yPct = (1 - v) * 102;
        whiteSheet.style.transform = `translate3d(0, ${yPct.toFixed(3)}%, 0)`;
        const heroLift = -18 * ease.clamp(v, -0.1, 1.15);
        artViewport.style.transform = `translate3d(0, ${heroLift.toFixed(2)}px, 0)`;
      });

      titleSpring.onUpdate((v) => {
        const c = ease.clamp(v, 0, 1);
        const y = (1 - v) * 18;
        const blur = (1 - c) * 4;
        sheetTitle.style.opacity = c.toFixed(3);
        sheetTitle.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        sheetTitle.style.filter = blur > 0.08 ? `blur(${blur.toFixed(2)}px)` : 'none';
      });

      bodySpring.onUpdate((v) => {
        const c = ease.clamp(v, 0, 1);
        const y = (1 - v) * 16;
        const blur = (1 - c) * 3.5;
        sheetBody.style.opacity = c.toFixed(3);
        sheetBody.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        sheetBody.style.filter = blur > 0.08 ? `blur(${blur.toFixed(2)}px)` : 'none';
      });

      function clearStaggers() {
        staggerTimers.forEach(clearTimeout);
        staggerTimers = [];
      }

      function clearAutoReveal() {
        if (autoRevealTimer) {
          clearTimeout(autoRevealTimer);
          autoRevealTimer = null;
        }
      }

      function setSheetState(open) {
        if (sheetOpen === open) return;
        sheetOpen = open;
        clearStaggers();

        if (open) {
          sheetSpring.setTarget(1, { stiffness: 235, damping: 27 });
          staggerTimers.push(setTimeout(() => titleSpring.setTarget(1, { stiffness: 255, damping: 28 }), 95));
          staggerTimers.push(setTimeout(() => bodySpring.setTarget(1, { stiffness: 235, damping: 28 }), 175));
        } else {
          titleSpring.setTarget(0, { stiffness: 320, damping: 32 });
          bodySpring.setTarget(0, { stiffness: 340, damping: 34 });
          staggerTimers.push(setTimeout(() => sheetSpring.setTarget(0, { stiffness: 280, damping: 31 }), 35));
        }
      }

      function scheduleAutoReveal() {
        clearAutoReveal();
        if (sheetOpen || userScrolled) return;
        autoRevealTimer = setTimeout(() => {
          autoRevealTimer = null;
          if (!sheetOpen && !userScrolled) {
            setSheetState(true);
          }
        }, AUTO_REVEAL_DELAY_MS);
      }

      function sketchSchedule(s) {
        const xNorm = ease.clamp((s.cx - 105) / 1381);
        switch (s.layer) {
          case 'datum':
            return { delay: 0, duration: 180, ease: ease.outCubic };
          case 'frame':
            return { delay: 35 + s.layerIndex * 18, duration: 340, ease: ease.outQuart };
          case 'castings':
            return { delay: 200 + s.layerIndex * 10, duration: 220, ease: ease.outCubic };
          case 'awning':
            return { delay: 260 + s.layerIndex * 10, duration: 260, ease: ease.outQuart };
          case 'window':
            return { delay: 370 + s.layerIndex * 18, duration: 240, ease: ease.outCubic };
          case 'counter':
            return { delay: 460 + s.layerIndex * 24, duration: 240, ease: ease.outQuart };
          case 'interior':
            return { delay: 520 + s.layerIndex * 22, duration: 220, ease: ease.outCubic };
          case 'corrugation':
            return { delay: 390 + xNorm * 490, duration: 230, ease: ease.outCubic };
          case 'deck': {
            const dist = Math.abs(s.cx - 796) / 760;
            return { delay: 690 + dist * 250, duration: 220, ease: ease.outCubic };
          }
          default:
            return { delay: 200, duration: 240 };
        }
      }

      function runRenderFade() {
        if (prefersReducedMotion()) {
          renderLayer.style.opacity = '1';
          renderLayer.style.transform = 'scale(1)';
          svgLayer.style.opacity = '0';
          scheduleAutoReveal();
          return;
        }

        const start = performance.now();

        function step(now) {
          const raw = Math.min(1, (now - start) / FADE_DURATION_MS);
          const t = ease.outQuint(raw);
          const scale = ease.lerp(1.012, 1, t);
          renderLayer.style.opacity = t.toFixed(4);
          renderLayer.style.transform = `scale(${scale.toFixed(5)})`;

          const inkFade = 1 - ease.outCubic(ease.remap(raw, 0.2, 0.92));
          svgLayer.style.opacity = inkFade.toFixed(4);

          if (raw < 1) {
            requestAnimationFrame(step);
          } else {
            renderLayer.style.opacity = '1';
            renderLayer.style.transform = 'scale(1)';
            svgLayer.style.opacity = '0';
            scheduleAutoReveal();
          }
        }
        requestAnimationFrame(step);
      }

      window.addEventListener(
        'scroll',
        () => {
          const y = window.scrollY;
          if (y > 42) {
            userScrolled = true;
            hasScrolledDown = true;
            clearAutoReveal();
            if (!sheetOpen) setSheetState(true);
          } else if (y < 24 && hasScrolledDown && sheetOpen) {
            hasScrolledDown = false;
            setSheetState(false);
          }
        },
        { passive: true }
      );

      // Start landing animation
      sheetSpring.snap(0);
      titleSpring.snap(0);
      bodySpring.snap(0);
      renderLayer.style.opacity = '0';
      renderLayer.style.transform = 'scale(1.012)';
      svgLayer.style.opacity = '1';

      let renderStarted = false;
      const fadeTrigger = Math.max(0.80, 1 - 240 / DRAW_DURATION_MS);

      runSketch(strokes, sketchSchedule, {
        targetDurationMs: DRAW_DURATION_MS,
        onProgress(p) {
          if (!renderStarted && p >= fadeTrigger) {
            renderStarted = true;
            runRenderFade();
          }
        },
        onComplete() {
          if (!renderStarted) {
            renderStarted = true;
            runRenderFade();
          }
        },
      });
    })();
