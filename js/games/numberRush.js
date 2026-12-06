/**
 * Mini-Game: 1 -> 9 Rush (سباق الأرقام)
 * Tap numbers 1 through 9 in ascending order as fast as possible.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.numberRush = {
    id: 'numberRush',
    title: 'سباق الأرقام',
    icon: '🔢',
    hint: 'اضغط الأرقام من 1 إلى 9 بالترتيب',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let nextExpected = 1;
      let timerId = null;

      container.innerHTML = `
        <div class="rush-wrapper">
          <div class="rush-target-bar">
            الرقم المطلوب: <strong id="rush-next" class="tabular-nums">1</strong>
          </div>
          <div id="rush-grid" class="rush-grid"></div>
        </div>
      `;

      const nextEl = container.querySelector('#rush-next');
      const gridEl = container.querySelector('#rush-grid');

      function renderBoard() {
        if (destroyed) return;
        nextExpected = 1;
        nextEl.textContent = '1';

        const nums = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        gridEl.innerHTML = '';

        nums.forEach((n) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'rush-cell tabular-nums';
          btn.textContent = String(n);
          btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (destroyed || btn.classList.contains('cleared')) return;

            if (n === nextExpected) {
              btn.classList.add('cleared');
              const isBoardDone = nextExpected === 9;
              callbacks.onHit(isBoardDone ? 95 : 22);
              nextExpected += 1;

              if (isBoardDone) {
                nextEl.textContent = '✓';
                timerId = setTimeout(renderBoard, 180);
              } else {
                nextEl.textContent = String(nextExpected);
              }
            } else {
              btn.classList.add('wrong');
              setTimeout(() => btn.classList.remove('wrong'), 180);
              callbacks.onMiss(20);
            }
          });
          gridEl.appendChild(btn);
        });
      }

      renderBoard();

      return function destroy() {
        destroyed = true;
        clearTimeout(timerId);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
