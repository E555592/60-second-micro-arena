/**
 * Mini-Game: Aim Trainer + Trap Bomb (صياد الأهداف)
 * Tap cyan/green targets quickly; avoid tapping red trap bombs.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.aimTrainer = {
    id: 'aimTrainer',
    title: 'صياد الأهداف',
    icon: '🔫',
    hint: 'اضغط الأهداف وتجنب القنابل الحمراء',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let spawnTimer = null;
      let targetCount = 0;

      container.innerHTML = `
        <div class="aim-wrapper">
          <div id="aim-field" class="aim-field"></div>
        </div>
      `;

      const field = container.querySelector('#aim-field');

      function spawnNext() {
        if (destroyed) return;
        clearTimeout(spawnTimer);
        field.innerHTML = '';
        targetCount += 1;

        const isBomb = targetCount > 2 && rng.next() < 0.25;
        const size = isBomb ? 64 : Math.max(46, 68 - Math.min(targetCount, 10) * 2);
        const xPct = rng.int(14, 86);
        const yPct = rng.int(16, 84);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isBomb ? 'aim-target bomb' : 'aim-target';
        btn.style.width = `${size}px`;
        btn.style.height = `${size}px`;
        btn.style.left = `${xPct}%`;
        btn.style.top = `${yPct}%`;
        btn.textContent = isBomb ? '💣' : '🎯';

        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (destroyed) return;
          clearTimeout(spawnTimer);

          if (isBomb) {
            callbacks.onMiss(40);
          } else {
            callbacks.onHit(50);
          }
          spawnNext();
        });

        field.appendChild(btn);

        const lifetime = isBomb ? 950 : Math.max(850, 1500 - targetCount * 35);
        spawnTimer = setTimeout(() => {
          if (destroyed) return;
          spawnNext();
        }, lifetime);
      }

      spawnNext();

      return function destroy() {
        destroyed = true;
        clearTimeout(spawnTimer);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
