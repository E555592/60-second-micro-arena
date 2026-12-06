/**
 * Mini-Game 1: Reflex Tap (تحدي رد الفعل)
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  ns.Games.reflex = {
    id: 'reflex',
    title: 'تحدي رد الفعل',
    icon: '⚡',
    hint: 'اضغط فور اللون الأخضر',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let timerId = null;
      let state = 'wait'; // 'wait' | 'go' | 'cooldown'
      let goTimestamp = 0;
      let attemptCount = 0;
      let bestMs = null;

      container.innerHTML = `
        <div class="reflex-wrapper">
          <div class="reflex-meta">
            <span>المحاولة: <strong id="reflex-attempt" class="tabular-nums">1</strong></span>
            <span>أسرع زمن: <strong id="reflex-best" class="tabular-nums">-- ms</strong></span>
          </div>
          <button id="reflex-pad" class="reflex-pad state-wait" type="button">
            <span id="reflex-main" class="reflex-pad-main">استعد...</span>
            <span id="reflex-sub" class="reflex-pad-sub">انتظر اللون الأخضر</span>
          </button>
        </div>
      `;

      const pad = container.querySelector('#reflex-pad');
      const mainText = container.querySelector('#reflex-main');
      const subText = container.querySelector('#reflex-sub');
      const attemptEl = container.querySelector('#reflex-attempt');
      const bestEl = container.querySelector('#reflex-best');

      function scheduleGreen() {
        if (destroyed) return;
        clearTimeout(timerId);
        state = 'wait';
        attemptCount += 1;
        attemptEl.textContent = String(attemptCount);

        pad.className = 'reflex-pad state-wait';
        mainText.textContent = 'استعد...';
        subText.textContent = 'لا تضغط الآن';

        const delay = rng.int(1050, 2250);
        timerId = setTimeout(() => {
          if (destroyed) return;
          state = 'go';
          goTimestamp = performance.now();
          pad.className = 'reflex-pad state-go';
          mainText.textContent = 'اضغط الآن!';
          subText.textContent = 'بأقصى سرعة ⚡';
        }, delay);
      }

      function handlePress(e) {
        e.preventDefault();
        if (destroyed || state === 'cooldown') return;

        if (state === 'wait') {
          clearTimeout(timerId);
          state = 'cooldown';
          pad.className = 'reflex-pad state-early';
          mainText.textContent = 'تسرّعت!';
          subText.textContent = 'انتظر الأخضر (-50)';
          callbacks.onMiss(50);

          timerId = setTimeout(scheduleGreen, 520);
          return;
        }

        if (state === 'go') {
          const reactionMs = Math.max(80, Math.round(performance.now() - goTimestamp));
          state = 'cooldown';

          if (!bestMs || reactionMs < bestMs) {
            bestMs = reactionMs;
            bestEl.textContent = `${bestMs} ms`;
          }

          const points = Math.max(45, Math.round(210 - (reactionMs - 140) * 0.42));
          mainText.textContent = `${reactionMs} ms`;
          subText.textContent = reactionMs < 230 ? 'رد فعل خارق! 🔥' : 'ممتاز! ⚡';
          callbacks.onHit(points, { reactionMs });

          timerId = setTimeout(scheduleGreen, 550);
        }
      }

      pad.addEventListener('pointerdown', handlePress);
      scheduleGreen();

      return function destroy() {
        destroyed = true;
        clearTimeout(timerId);
        pad.removeEventListener('pointerdown', handlePress);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
