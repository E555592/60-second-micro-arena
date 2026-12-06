/**
 * Mini-Game 2: Stroop Color (تحدي اللون المخادع)
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  const COLORS = [
    { id: 'red', label: 'أحمر', hex: '#F43F5E' },
    { id: 'blue', label: 'أزرق', hex: '#38BDF8' },
    { id: 'green', label: 'أخضر', hex: '#10B981' },
    { id: 'yellow', label: 'أصفر', hex: '#FACC15' }
  ];

  ns.Games.stroop = {
    id: 'stroop',
    title: 'اللون المخادع',
    icon: '🎨',
    hint: 'اختر لون الخط لا الكلمة',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let locked = false;
      let nextTimer = null;
      let currentInkId = null;

      container.innerHTML = `
        <div class="stroop-wrapper">
          <div class="stroop-card">
            <span class="stroop-prompt">ما هو لون الخط؟</span>
            <div id="stroop-word" class="stroop-word">أزرق</div>
          </div>
          <div id="stroop-options" class="stroop-options"></div>
        </div>
      `;

      const wordEl = container.querySelector('#stroop-word');
      const optionsEl = container.querySelector('#stroop-options');

      function renderRound() {
        if (destroyed) return;
        locked = false;

        const wordColor = rng.pick(COLORS);
        const inkCandidates = COLORS.filter((c) => c.id !== wordColor.id);
        const inkColor = rng.pick(inkCandidates);
        currentInkId = inkColor.id;

        wordEl.textContent = wordColor.label;
        wordEl.style.color = inkColor.hex;

        const shuffledOptions = rng.shuffle(COLORS);
        optionsEl.innerHTML = '';

        shuffledOptions.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'choice-btn';
          btn.dataset.colorId = opt.id;

          const dot = document.createElement('span');
          dot.className = 'color-dot';
          dot.style.backgroundColor = opt.hex;

          const text = document.createElement('span');
          text.textContent = opt.label;

          btn.append(dot, text);
          btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            handleChoice(btn, opt.id);
          });
          optionsEl.appendChild(btn);
        });
      }

      function handleChoice(btn, chosenId) {
        if (destroyed || locked) return;
        locked = true;

        if (chosenId === currentInkId) {
          btn.classList.add('correct-flash');
          callbacks.onHit(55);
        } else {
          btn.classList.add('wrong-flash');
          callbacks.onMiss(20);
        }

        nextTimer = setTimeout(renderRound, 130);
      }

      renderRound();

      return function destroy() {
        destroyed = true;
        clearTimeout(nextTimer);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
