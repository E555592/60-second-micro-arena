/**
 * Mini-Game 4: Speed Math (تحدي الحساب السريع)
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.speedMath = {
    id: 'speedMath',
    title: 'الحساب السريع',
    icon: '🔢',
    hint: 'اختر الناتج الصحيح بأقصى سرعة',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let locked = false;
      let nextTimer = null;
      let qIndex = 0;
      let correctAnswer = 0;

      container.innerHTML = `
        <div class="math-wrapper">
          <div class="math-card">
            <span class="math-label">احسب الناتج</span>
            <div id="math-equation" class="math-equation">17 + 26 = ?</div>
          </div>
          <div id="math-options" class="math-options"></div>
        </div>
      `;

      const eqEl = container.querySelector('#math-equation');
      const optionsEl = container.querySelector('#math-options');

      function generateProblem() {
        qIndex += 1;
        const ops = qIndex <= 2 ? ['+', '-'] : ['+', '-', '×'];
        const op = rng.pick(ops);
        let a = 0;
        let b = 0;
        let ans = 0;

        if (op === '+') {
          a = rng.int(11, 39 + qIndex * 3);
          b = rng.int(8, 29 + qIndex * 2);
          ans = a + b;
        } else if (op === '-') {
          a = rng.int(22, 58 + qIndex * 3);
          b = rng.int(7, a - 4);
          ans = a - b;
        } else {
          a = rng.int(4, 12);
          b = rng.int(3, 9);
          ans = a * b;
        }

        const distractors = new Set();
        const offsets = rng.shuffle([-10, -2, -1, 1, 2, 10, -3, 3]);
        for (const off of offsets) {
          if (distractors.size >= 2) break;
          const cand = ans + off;
          if (cand > 0 && cand !== ans) {
            distractors.add(cand);
          }
        }
        while (distractors.size < 2) {
          const fallback = ans + rng.int(1, 6);
          if (fallback !== ans) distractors.add(fallback);
        }

        return {
          text: `${a} ${op} ${b} = ?`,
          answer: ans,
          options: rng.shuffle([ans, ...distractors])
        };
      }

      function renderRound() {
        if (destroyed) return;
        locked = false;

        const problem = generateProblem();
        correctAnswer = problem.answer;
        eqEl.textContent = problem.text;
        optionsEl.innerHTML = '';

        problem.options.forEach((val) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'choice-btn';
          btn.textContent = String(val);
          btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            handleChoice(btn, val);
          });
          optionsEl.appendChild(btn);
        });
      }

      function handleChoice(btn, val) {
        if (destroyed || locked) return;
        locked = true;

        if (val === correctAnswer) {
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
