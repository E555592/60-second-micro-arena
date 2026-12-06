/**
 * Mini-Game: Perfect Stop (توقيت الإيقاف الذهبي)
 * Stop the moving cursor inside the golden target zone.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.perfectStop = {
    id: 'perfectStop',
    title: 'الإيقاف الذهبي',
    icon: '🎯',
    hint: 'أوقف المؤشر داخل المنطقة الذهبية',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let locked = false;
      let rafId = 0;
      let nextTimer = null;
      let round = 0;
      let pos = 0;
      let dir = 1;
      let speed = 0.55; // normalized units per second — slow enough to react to
      let zoneStart = 0.35;
      let zoneWidth = 0.28;
      let lastTime = performance.now();

      container.innerHTML = `
        <div class="stop-wrapper">
          <div class="stop-card">
            <span id="stop-feedback" class="stop-feedback">اضغط الزر في التوقيت الصح!</span>
            <div class="stop-track">
              <div id="stop-zone" class="stop-zone">
                <div class="stop-bullseye"></div>
              </div>
              <div id="stop-cursor" class="stop-cursor"></div>
            </div>
          </div>
          <button id="stop-btn" class="btn-primary stop-action-btn" type="button">
            <span>أوقف الآن!</span>
            <span>🛑</span>
          </button>
        </div>
      `;

      const feedbackEl = container.querySelector('#stop-feedback');
      const zoneEl = container.querySelector('#stop-zone');
      const cursorEl = container.querySelector('#stop-cursor');
      const stopBtn = container.querySelector('#stop-btn');

      function setupRound() {
        if (destroyed) return;
        locked = false;
        round += 1;
        zoneWidth = Math.max(0.18, 0.28 - (round - 1) * 0.02);
        zoneStart = rng.int(12, Math.round((0.88 - zoneWidth) * 100)) / 100;
        // Gentle ramp: round 1 crosses the zone in ~0.5s, round 5 in ~0.2s.
        // The old speeds (1.15–2.25 u/s) left the cursor inside the zone for
        // only ~0.06–0.23s per pass — too fast for a human to hit.
        speed = Math.min(1.05, 0.55 + (round - 1) * 0.09);
        pos = rng.next() > 0.5 ? 0.04 : 0.96;
        dir = pos < 0.5 ? 1 : -1;
        lastTime = performance.now();

        zoneEl.style.left = `${zoneStart * 100}%`;
        zoneEl.style.width = `${zoneWidth * 100}%`;
        feedbackEl.textContent = `جولة ${round} — أوقف المؤشر في الذهبي`;
        feedbackEl.className = 'stop-feedback';
        stopBtn.disabled = false;
      }

      function loop(now) {
        if (destroyed) return;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (!locked) {
          pos += dir * speed * dt;
          if (pos >= 1) {
            pos = 1;
            dir = -1;
          } else if (pos <= 0) {
            pos = 0;
            dir = 1;
          }
          cursorEl.style.left = `${pos * 100}%`;
        }
        rafId = requestAnimationFrame(loop);
      }

      function handleStop(e) {
        e.preventDefault();
        if (destroyed || locked) return;
        locked = true;
        stopBtn.disabled = true;

        const zoneEnd = zoneStart + zoneWidth;
        const center = zoneStart + zoneWidth / 2;
        const distFromCenter = Math.abs(pos - center);

        if (pos >= zoneStart && pos <= zoneEnd) {
          const isBullseye = distFromCenter <= zoneWidth * 0.22;
          feedbackEl.textContent = isBullseye ? 'دقة أسطورية! +120 🔥' : 'إيقاف ممتاز! +75 ⚡';
          feedbackEl.className = 'stop-feedback good';
          callbacks.onHit(isBullseye ? 120 : 75);
        } else {
          feedbackEl.textContent = 'خارج المنطقة! (-25)';
          feedbackEl.className = 'stop-feedback bad';
          callbacks.onMiss(25);
        }

        nextTimer = setTimeout(setupRound, 320);
      }

      stopBtn.addEventListener('pointerdown', handleStop);
      setupRound();
      rafId = requestAnimationFrame(loop);

      return function destroy() {
        destroyed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(nextTimer);
        stopBtn.removeEventListener('pointerdown', handleStop);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
