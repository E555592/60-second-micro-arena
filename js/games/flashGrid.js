/**
 * Mini-Game 3: Flash Grid (تحدي الذاكرة الخاطفة)
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.flashGrid = {
    id: 'flashGrid',
    title: 'الذاكرة الخاطفة',
    icon: '🧠',
    hint: 'احفظ أماكن المربعات',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let timerId = null;
      let roundIndex = 0;
      let phase = 'memorize'; // 'memorize' | 'recall' | 'cooldown'
      let targetIndices = new Set();
      let foundIndices = new Set();

      container.innerHTML = `
        <div class="grid-wrapper">
          <div id="grid-status" class="grid-status memorize">احفظ الأماكن...</div>
          <div id="memory-grid" class="memory-grid"></div>
        </div>
      `;

      const statusEl = container.querySelector('#grid-status');
      const gridEl = container.querySelector('#memory-grid');

      function startBoard() {
        if (destroyed) return;
        clearTimeout(timerId);
        roundIndex += 1;

        const size = roundIndex <= 2 ? 3 : 4;
        const litCount = roundIndex === 1 ? 3 : roundIndex === 2 ? 4 : Math.min(6, 4 + (roundIndex - 2));
        const totalCells = size * size;

        const allIndices = Array.from({ length: totalCells }, (_, i) => i);
        const picked = rng.shuffle(allIndices).slice(0, litCount);
        targetIndices = new Set(picked);
        foundIndices = new Set();
        phase = 'memorize';

        statusEl.textContent = `احفظ ${litCount} مربعات...`;
        statusEl.className = 'grid-status memorize';

        gridEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        gridEl.innerHTML = '';

        for (let i = 0; i < totalCells; i++) {
          const cell = document.createElement('button');
          cell.type = 'button';
          cell.className = targetIndices.has(i) ? 'grid-cell lit' : 'grid-cell';
          cell.dataset.index = String(i);
          cell.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            handleCellTap(cell, i);
          });
          gridEl.appendChild(cell);
        }

        timerId = setTimeout(() => {
          if (destroyed) return;
          phase = 'recall';
          statusEl.textContent = `اضغط على الـ ${litCount} مربعات الآن!`;
          statusEl.className = 'grid-status recall';
          gridEl.querySelectorAll('.grid-cell.lit').forEach((el) => {
            el.classList.remove('lit');
          });
        }, 850);
      }

      function handleCellTap(cell, index) {
        if (destroyed || phase !== 'recall') return;
        if (foundIndices.has(index)) return;

        if (targetIndices.has(index)) {
          foundIndices.add(index);
          cell.classList.add('found');

          const isBoardCleared = foundIndices.size === targetIndices.size;
          callbacks.onHit(isBoardCleared ? 90 : 30);

          if (isBoardCleared) {
            phase = 'cooldown';
            statusEl.textContent = 'أحسنت! شبكة جديدة...';
            timerId = setTimeout(startBoard, 240);
          }
        } else {
          phase = 'cooldown';
          cell.classList.add('wrong');
          // Reveal missed cells briefly before next board
          gridEl.querySelectorAll('.grid-cell').forEach((el, idx) => {
            if (targetIndices.has(idx) && !foundIndices.has(idx)) {
              el.classList.add('lit');
            }
          });
          statusEl.textContent = 'مربع خاطئ!';
          callbacks.onMiss(25);
          timerId = setTimeout(startBoard, 380);
        }
      }

      startBoard();

      return function destroy() {
        destroyed = true;
        clearTimeout(timerId);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
