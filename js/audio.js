/**
 * Zero-dependency Web Audio API synthesizer + safe haptic feedback helper.
 */
(function (ns) {
  'use strict';

  const MUTE_KEY = 'microArena_muted';
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (_) {
    muted = false;
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function vibrate(pattern) {
    if (muted) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch (_) {
        // Ignore unsupported vibration calls
      }
    }
  }

  function playTone(freq, duration, type = 'sine', volume = 0.14, slideTo = null) {
    if (muted) return;
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function click() {
    playTone(520, 0.05, 'triangle', 0.1, 340);
  }

  function success(comboMultiplier = 1) {
    const pitchBoost = Math.min(comboMultiplier - 1, 1) * 180;
    playTone(580 + pitchBoost, 0.09, 'sine', 0.14, 780 + pitchBoost);
    setTimeout(() => playTone(860 + pitchBoost, 0.11, 'triangle', 0.12), 55);
    vibrate(14);
  }

  function error() {
    playTone(170, 0.18, 'sawtooth', 0.12, 110);
    vibrate([35, 25, 35]);
  }

  function tick() {
    playTone(900, 0.04, 'sine', 0.07);
  }

  function stageStart() {
    playTone(440, 0.07, 'triangle', 0.11);
    setTimeout(() => playTone(660, 0.1, 'triangle', 0.12), 65);
  }

  function victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => playTone(n, 0.16, 'triangle', 0.14), idx * 85);
    });
    vibrate([20, 40, 30]);
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (_) {
      // Ignore storage quota errors
    }
    if (!muted) {
      ensureContext();
      click();
    }
    return muted;
  }

  ns.Audio = {
    unlock: ensureContext,
    click,
    success,
    error,
    tick,
    stageStart,
    victory,
    isMuted,
    toggleMute
  };
})(window.MicroArena = window.MicroArena || {});
