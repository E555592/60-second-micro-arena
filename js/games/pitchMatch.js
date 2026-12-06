/**
 * Mini-Game: Pitch Match (الأذن الموسيقية)
 * Plays two tones via Web Audio API and asks if the second is higher or lower.
 * Includes visual wave heights fallback if sound is muted.
 */
(function (ns) {
  'use strict';

  ns.Games = ns.Games || {};

  const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

  ns.Games.pitchMatch = {
    id: 'pitchMatch',
    title: 'الأذن الموسيقية',
    icon: '🎧',
    hint: 'هل النغمة الثانية أعلى أم أوطى؟',

    mount(container, rng, callbacks) {
      let destroyed = false;
      let locked = false;
      let nextTimer = null;
      let seqTimers = [];
      let expected = 'higher';
      let f1 = 329.63;
      let f2 = 440.0;

      container.innerHTML = `
        <div class="pitch-wrapper">
          <div class="pitch-card">
            <div class="pitch-bars" aria-hidden="true">
              <div id="pitch-bar-1" class="pitch-bar">1</div>
              <div id="pitch-bar-2" class="pitch-bar">2</div>
            </div>
            <p id="pitch-status" class="pitch-status">اسمع النغمتين...</p>
            <button id="pitch-replay" class="icon-pill" type="button">🔊 أعد السماع</button>
          </div>
          <div class="stroop-options">
            <button id="btn-pitch-higher" class="choice-btn" type="button">⬆️ أعلى</button>
            <button id="btn-pitch-lower" class="choice-btn" type="button">⬇️ أوطى</button>
          </div>
        </div>
      `;

      const bar1 = container.querySelector('#pitch-bar-1');
      const bar2 = container.querySelector('#pitch-bar-2');
      const statusEl = container.querySelector('#pitch-status');
      const replayBtn = container.querySelector('#pitch-replay');
      const higherBtn = container.querySelector('#btn-pitch-higher');
      const lowerBtn = container.querySelector('#btn-pitch-lower');

      function clearSeq() {
        seqTimers.forEach((t) => clearTimeout(t));
        seqTimers = [];
      }

      function playFreq(freq, barEl) {
        if (destroyed) return;
        barEl.classList.add('active');
        setTimeout(() => barEl.classList.remove('active'), 240);

        if (ns.Audio.isMuted()) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        if (!ns.Games._pitchCtx) {
          ns.Games._pitchCtx = new AudioCtx();
        }
        const ctx = ns.Games._pitchCtx;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      }

      function playSequence() {
        clearSeq();
        statusEl.textContent = ns.Audio.isMuted()
          ? 'الصوت مكتوم — راقب ارتفاع الموجة!'
          : 'اسمع النغمة الأولى ثم الثانية...';

        playFreq(f1, bar1);
        seqTimers.push(setTimeout(() => playFreq(f2, bar2), 320));
      }

      function nextRound() {
        if (destroyed) return;
        locked = false;

        const idx1 = rng.int(1, NOTES.length - 2);
        const goHigher = rng.next() > 0.5;
        const idx2 = goHigher ? rng.int(idx1 + 1, NOTES.length - 1) : rng.int(0, idx1 - 1);

        f1 = NOTES[idx1];
        f2 = NOTES[idx2];
        expected = goHigher ? 'higher' : 'lower';

        // Subtle visual bars only when muted so audio challenge remains real when sound is on
        if (ns.Audio.isMuted()) {
          bar1.style.height = `${30 + idx1 * 8}px`;
          bar2.style.height = `${30 + idx2 * 8}px`;
        } else {
          bar1.style.height = '54px';
          bar2.style.height = '54px';
        }

        higherBtn.className = 'choice-btn';
        lowerBtn.className = 'choice-btn';
        playSequence();
      }

      function answer(choice, btn) {
        if (destroyed || locked) return;
        locked = true;
        clearSeq();

        if (choice === expected) {
          btn.classList.add('correct-flash');
          callbacks.onHit(65);
        } else {
          btn.classList.add('wrong-flash');
          callbacks.onMiss(20);
        }
        nextTimer = setTimeout(nextRound, 180);
      }

      replayBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        playSequence();
      });
      higherBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        answer('higher', higherBtn);
      });
      lowerBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        answer('lower', lowerBtn);
      });

      nextRound();

      return function destroy() {
        destroyed = true;
        clearSeq();
        clearTimeout(nextTimer);
      };
    }
  };
})(window.MicroArena = window.MicroArena || {});
