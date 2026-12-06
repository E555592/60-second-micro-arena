/**
 * Mini-Game: Penalty Flick (ضربات الجزاء السريعة)
 * Shoot into Left, Center, or Right corner while the keeper dives/patrols.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.penaltyFlick = {
    id: 'penaltyFlick',
    title: 'ضربات الجزاء',
    icon: '⚽',
    hint: 'سدد في الزاوية البعيدة عن الحارس',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let locked = false;
      let rafId = 0;
      let nextTimer = null;
      let keeperPos = 0.5; // 0 = left, 0.5 = center, 1 = right
      let keeperDir = 1;
      let speed = 1.15;
      let shots = 0;
      let lastTime = performance.now();

      container.innerHTML = `
        <div class="penalty-wrapper">
          <div id="penalty-status" class="penalty-status">اختر زاوية التسديد!</div>
          <div class="penalty-goal">
            <div id="penalty-keeper" class="penalty-keeper">🧤</div>
            <div id="penalty-ball" class="penalty-ball">⚽</div>
          </div>
          <div class="math-options">
            <button class="choice-btn penalty-zone-btn" data-zone="0" type="button">↖️ يسار</button>
            <button class="choice-btn penalty-zone-btn" data-zone="1" type="button">⬆️ وسط</button>
            <button class="choice-btn penalty-zone-btn" data-zone="2" type="button">↗️ يمين</button>
          </div>
        </div>
      `;

      const statusEl = container.querySelector('#penalty-status');
      const keeperEl = container.querySelector('#penalty-keeper');
      const ballEl = container.querySelector('#penalty-ball');
      const zoneBtns = container.querySelectorAll('.penalty-zone-btn');

      function resetShot() {
        if (destroyed) return;
        locked = false;
        shots += 1;
        speed = Math.min(2.2, 1.05 + shots * 0.14);
        keeperPos = rng.next();
        keeperDir = rng.next() > 0.5 ? 1 : -1;
        ballEl.style.transform = 'translate(-50%, 0) scale(1)';
        statusEl.textContent = 'سدد الآن في الزاوية الفاضية!';
        statusEl.className = 'penalty-status';
      }

      function loop(now) {
        if (destroyed) return;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (!locked) {
          keeperPos += keeperDir * speed * dt;
          if (keeperPos >= 0.9) {
            keeperPos = 0.9;
            keeperDir = -1;
          } else if (keeperPos <= 0.1) {
            keeperPos = 0.1;
            keeperDir = 1;
          }
          keeperEl.style.left = `${keeperPos * 100}%`;
        }
        rafId = requestAnimationFrame(loop);
      }

      function shoot(zoneIdx) {
        if (destroyed || locked) return;
        locked = true;

        const zoneCenters = [0.17, 0.5, 0.83];
        const targetX = zoneCenters[zoneIdx];
        const keeperZone = keeperPos < 0.34 ? 0 : keeperPos < 0.66 ? 1 : 2;
        const isSaved = zoneIdx === keeperZone || Math.abs(targetX - keeperPos) < 0.17;

        const shiftPx = (zoneIdx - 1) * 95;
        ballEl.style.transform = `translate(calc(-50% + ${shiftPx}px), -82px) scale(0.72)`;

        if (isSaved) {
          statusEl.textContent = 'تصدى لها الحارس! 🧤 (-20)';
          statusEl.className = 'penalty-status bad';
          callbacks.onMiss(20);
        } else {
          statusEl.textContent = 'جووول عالمي! ⚽🔥';
          statusEl.className = 'penalty-status good';
          callbacks.onHit(75);
        }

        nextTimer = setTimeout(resetShot, 260);
      }

      zoneBtns.forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          shoot(Number(btn.dataset.zone));
        });
      });

      resetShot();
      rafId = requestAnimationFrame(loop);

      return function destroy() {
        destroyed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(nextTimer);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
