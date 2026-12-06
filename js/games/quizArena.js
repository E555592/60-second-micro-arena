/**
 * Shared data-driven + procedural Quiz Engine.
 * Supports huge static decks + procedural Odd-Word & Milestone comparison generation.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  function buildDynamicOddWordDeck(rng) {
    const cats = (ns.Packs && ns.Packs.wordCategories) || [];
    if (cats.length < 2) return [];

    const generated = [];
    for (let i = 0; i < 24; i++) {
      const catAIdx = rng.int(0, cats.length - 1);
      let catBIdx = rng.int(0, cats.length - 1);
      if (catBIdx === catAIdx) {
        catBIdx = (catAIdx + 1) % cats.length;
      }
      const sameThree = rng.shuffle(cats[catAIdx]).slice(0, 3);
      const intruder = rng.pick(cats[catBIdx]);
      generated.push({
        prompt: 'اختر الكلمة الدخيلة:',
        options: rng.shuffle([...sameThree, intruder]),
        odd: intruder
      });
    }
    return generated;
  }

  function buildDynamicTimelineDeck(rng) {
    const staticTrivia = (ns.Packs && ns.Packs.timelineClash) || [];
    const milestones = (ns.Packs && ns.Packs.milestones) || [];
    const generated = [];

    if (milestones.length >= 3) {
      for (let i = 0; i < 18; i++) {
        const a = rng.pick(milestones);
        let b = rng.pick(milestones);
        let tries = 0;
        while ((b.label === a.label || Math.abs(b.year - a.year) < 2) && tries < 10) {
          b = rng.pick(milestones);
          tries += 1;
        }
        if (b.label !== a.label && Math.abs(b.year - a.year) >= 2) {
          const older = a.year < b.year ? a : b;
          const newer = a.year < b.year ? b : a;
          generated.push({
            prompt: 'أيهما صدر أولاً؟',
            answer: older.label,
            wrong: [newer.label]
          });
        }
      }
    }

    return rng.shuffle([...staticTrivia, ...generated]);
  }

  function createQuizGame({ id, title, icon, hint, packKey, badgeLabel, isLargePrompt, twoCols, deckBuilder }) {
    return {
      id,
      title,
      icon,
      hint,

      mount(container, rng, callbacks) {
        let destroyed = false;
        let locked = false;
        let nextTimer = null;

        const deck = deckBuilder
          ? deckBuilder(rng)
          : rng.shuffle((ns.Packs && ns.Packs[packKey]) || []);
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
    badgeLabel: '✍️ تصنيف سريع',
    isLargePrompt: false,
    twoCols: true,
    deckBuilder: buildDynamicOddWordDeck
  });

  ns.Games.timelineClash = createQuizGame({
    id: 'timelineClash',
    title: 'تك ومعلومات',
    icon: '💡',
    hint: 'اختر الإجابة الصح بأقصى سرعة',
    badgeLabel: '💡 سرعة المعلومة',
    isLargePrompt: false,
    twoCols: false,
    deckBuilder: buildDynamicTimelineDeck
  });
})(window.MicroArena = window.MicroArena || {});
