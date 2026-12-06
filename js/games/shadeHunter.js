/**
 * Mini-Game: Shade Hunter (صياد الدرجة اللونية)
 * Spot the single slightly lighter tile in the color grid.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.shadeHunter = {
    id: 'shadeHunter',
    title: 'صياد اللون',
    icon: '🌈',
    hint: 'اعثر على المربع الأفتح لوناً',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let locked = false;
      let nextTimer = null;
      let round = 0;

      container.innerHTML = `
        <div class="odd-wrapper">
          <div id="shade-grid" class="odd-grid"></div>
        </div>
      `;

      const gridEl = container.querySelector('#shade-grid');

      function renderBoard() {
        if (destroyed) return;
        locked = false;
        round += 1;

        const size = round <= 2 ? 3 : round <= 5 ? 4 : 5;
        const total = size * size;
        const oddIdx = rng.int(0, total - 1);

        const hue = rng.int(0, 359);
        const sat = rng.int(62, 85);
        const baseLight = rng.int(36, 48);
        const delta = Math.max(6, 18 - round * 2);

        const normalColor = `hsl(${hue}, ${sat}%, ${baseLight}%)`;
        const oddColor = `hsl(${hue}, ${sat}%, ${baseLight + delta}%)`;

        gridEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        gridEl.innerHTML = '';

        for (let i = 0; i < total; i++) {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = 'shade-cell';
          cell.style.backgroundColor = i === oddIdx ? oddColor : normalColor;
          cell.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (destroyed || locked) return;
            locked = true;

            if (i === oddIdx) {
              cell.classList.add('correct');
              callbacks.onHit(65);
            } else {
              cell.classList.add('wrong');
              callbacks.onMiss(20);
            }
            nextTimer = setTimeout(renderBoard, 150);
          });
          gridEl.appendChild(cell);
        }
      }

      renderBoard();

      return function destroy() {
        destroyed = true;
        clearTimeout(nextTimer);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
