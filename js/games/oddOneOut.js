/**
 * Mini-Game 5: Odd One Out (تحدي الأيقونة المختلفة)
 * Uses crisp inline SVGs for identical cross-platform rendering.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  const SVG_THEMES = [
    {
      // Open ring: normal gap on right vs odd gap on left
      normal: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><path d="M46 18 A20 20 0 1 0 46 46" stroke="${color}" stroke-width="7" stroke-linecap="round"/></svg>`,
      odd: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><path d="M18 18 A20 20 0 1 1 18 46" stroke="${color}" stroke-width="7" stroke-linecap="round"/></svg>`
    },
    {
      // Circle with center dot vs empty circle
      normal: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="20" stroke="${color}" stroke-width="6"/><circle cx="32" cy="32" r="6" fill="${color}"/></svg>`,
      odd: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="20" stroke="${color}" stroke-width="6"/></svg>`
    },
    {
      // Up arrow vs down arrow
      normal: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><path d="M32 14 L32 50 M18 28 L32 14 L46 28" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      odd: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><path d="M32 50 L32 14 M18 36 L32 50 L46 36" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      // Diamond vs rotated square
      normal: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><rect x="16" y="16" width="32" height="32" rx="6" stroke="${color}" stroke-width="6"/></svg>`,
      odd: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><rect x="18" y="18" width="28" height="28" rx="6" transform="rotate(45 32 32)" stroke="${color}" stroke-width="6"/></svg>`
    },
    {
      // Triangle up vs triangle with inner bar
      normal: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><polygon points="32,12 54,50 10,50" stroke="${color}" stroke-width="6" stroke-linejoin="round"/></svg>`,
      odd: (color) =>
        `<svg viewBox="0 0 64 64" fill="none"><polygon points="32,12 54,50 10,50" stroke="${color}" stroke-width="6" stroke-linejoin="round"/><circle cx="32" cy="37" r="4.5" fill="${color}"/></svg>`
    }
  ];

  const PALETTE = ['#06B6D4', '#A78BFA', '#F59E0B', '#10B981'];

  ns.Games.oddOneOut = {
    id: 'oddOneOut',
    title: 'الأيقونة المختلفة',
    icon: '👁️',
    hint: 'اعثر على الشكل المختلف بسرعة',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let locked = false;
      let nextTimer = null;
      let boardCount = 0;

      container.innerHTML = `
        <div class="odd-wrapper">
          <div id="odd-grid" class="odd-grid"></div>
        </div>
      `;

      const gridEl = container.querySelector('#odd-grid');

      function renderBoard() {
        if (destroyed) return;
        locked = false;
        boardCount += 1;

        const size = boardCount <= 2 ? 3 : boardCount <= 4 ? 4 : 5;
        const total = size * size;
        const oddIdx = rng.int(0, total - 1);
        const theme = rng.pick(SVG_THEMES);
        const color = rng.pick(PALETTE);
        const swapRole = rng.next() > 0.5;

        const normalSvg = swapRole ? theme.odd(color) : theme.normal(color);
        const oddSvg = swapRole ? theme.normal(color) : theme.odd(color);

        gridEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
        gridEl.innerHTML = '';

        for (let i = 0; i < total; i++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'odd-cell';
          btn.innerHTML = i === oddIdx ? oddSvg : normalSvg;
          btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            handleTap(btn, i === oddIdx);
          });
          gridEl.appendChild(btn);
        }
      }

      function handleTap(btn, isOdd) {
        if (destroyed || locked) return;
        locked = true;

        if (isOdd) {
          btn.classList.add('correct');
          callbacks.onHit(70);
        } else {
          btn.classList.add('wrong');
          callbacks.onMiss(20);
        }

        nextTimer = setTimeout(renderBoard, 150);
      }

      renderBoard();

      return function destroy() {
        destroyed = true;
        clearTimeout(nextTimer);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
