/**
 * Shared data-driven Quiz Engine for Football Career, Emoji Movies, Odd Word, and Timeline Clash.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  function createQuizGame({ id, title, icon, hint, packKey, badgeLabel, isLargePrompt, twoCols }) {
    return {
      id,
      title,
      icon,
      hint,

      mount(container, rng, callbacks) {
        let destroyed = false;
        let locked = false;
        let nextTimer = null;

        const rawPack = (ns.Packs && ns.Packs[packKey]) || [];
        const deck = rng.shuffle(rawPack);
        let deckIdx = 0;

        container.innerHTML = `
          <div class="quiz-wrapper">
            <div class="quiz-card">
              <span class="quiz-badge">${badgeLabel}</span>
              <div id="quiz-prompt" class="${isLargePrompt ? 'quiz-prompt emoji-big' : 'quiz-prompt'}"></div>
            </div>
            <div id="quiz-options" class="${twoCols ? 'stroop-options' : 'quiz-options-stack'}"></div>
          </div>
        `;

        const promptEl = container.querySelector('#quiz-prompt');
        const optionsEl = container.querySelector('#quiz-options');

        function renderQuestion() {
          if (destroyed || !deck.length) return;
          locked = false;

          if (deckIdx >= deck.length) {
            deckIdx = 0;
          }
          const item = deck[deckIdx++];
          promptEl.textContent = item.prompt;
          optionsEl.innerHTML = '';

          const correct = item.odd || item.answer;
          const choices = item.options
            ? rng.shuffle(item.options)
            : rng.shuffle([item.answer, ...item.wrong]);

          choices.forEach((opt) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn quiz-choice-btn';
            btn.textContent = opt;
            btn.addEventListener('pointerdown', (e) => {
              e.preventDefault();
              if (destroyed || locked) return;
              locked = true;

              if (opt === correct) {
                btn.classList.add('correct-flash');
                callbacks.onHit(65);
              } else {
                btn.classList.add('wrong-flash');
                callbacks.onMiss(20);
              }
              nextTimer = setTimeout(renderQuestion, 160);
            });
            optionsEl.appendChild(btn);
          });
        }

        renderQuestion();

        return function destroy() {
          destroyed = true;
          clearTimeout(nextTimer);
        };
      }
    };
  }

  ns.Games.footballCareer = createQuizGame({
    id: 'footballCareer',
    title: 'خمن اللاعب',
    icon: '🏆',
    hint: 'من صاحب مسيرة الأندية دي؟',
    packKey: 'footballCareer',
    badgeLabel: '⚽ مسيرة لاعب',
    isLargePrompt: false,
    twoCols: false
  });

  ns.Games.emojiMovies = createQuizGame({
    id: 'emojiMovies',
    title: 'شفرة الإيموجي',
    icon: '🎬',
    hint: 'خمن الفيلم أو اللعبة من الإيموجي',
    packKey: 'emojiMovies',
    badgeLabel: '🎬 فيلم أم لعبة؟',
    isLargePrompt: true,
    twoCols: false
  });

  ns.Games.oddWord = createQuizGame({
    id: 'oddWord',
    title: 'الكلمة الدخيلة',
    icon: '✍️',
    hint: 'اختر الكلمة المختلفة عن المجموعة',
    packKey: 'oddWord',
    badgeLabel: '✍️ تصنيف سريع',
    isLargePrompt: false,
    twoCols: true
  });

  ns.Games.timelineClash = createQuizGame({
    id: 'timelineClash',
    title: 'تك ومعلومات',
    icon: '💡',
    hint: 'اختر الإجابة الصح بأقصى سرعة',
    packKey: 'timelineClash',
    badgeLabel: '💡 سرعة المعلومة',
    isLargePrompt: false,
    twoCols: false
  });
})(window.MicroArena = window.MicroArena || {});
