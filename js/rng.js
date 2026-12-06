/**
 * Seeded PRNG (FNV-1a + Mulberry32), Daily Seed, and signed 1v1 challenge URLs.
 */
(function (ns) {
  'use strict';

  const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const SIG_SALT = 'MA60_DUEL_V1';

  /**
   * Hash an arbitrary string into an unsigned 32-bit integer (FNV-1a).
   * @param {string} str
   * @returns {number}
   */
  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /**
   * Create a deterministic PRNG scoped to a seed string.
   * Each mini-game uses `seed + ':' + gameId` so pacing differences
   * in earlier stages never desynchronize later stages in 1v1 duels.
   * @param {string} seedStr
   */
  function createSeededRng(seedStr) {
    let state = hashString(String(seedStr || 'ARENA')) || 1;

    function next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    function int(min, max) {
      return Math.floor(next() * (max - min + 1)) + min;
    }

    function pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    }

    function shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    }

    return { next, int, pick, shuffle };
  }

  /**
   * Generate a short human-readable seed code (e.g. A7X9).
   * @param {number} length
   * @returns {string}
   */
  function generateSeed(length = 4) {
    let out = '';
    for (let i = 0; i < length; i++) {
      out += SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)];
    }
    return out;
  }

  /**
   * Return today's local date key (YYYY-MM-DD) and deterministic daily seed.
   * @returns {{ dateKey: string, seed: string }}
   */
  function getDailyChallengeInfo() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const dateKey = `${yyyy}-${mm}-${dd}`;
    const seed = `D${String(yyyy).slice(2)}${mm}${dd}`;
    return { dateKey, seed };
  }

  /**
   * Compute a short anti-tamper signature for challenge links.
   */
  function signChallenge(seed, target, name) {
    const cleanName = (name || '').trim().slice(0, 16);
    const payload = `${seed}|${Math.round(target)}|${cleanName}|${SIG_SALT}`;
    return hashString(payload).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  }

  /**
   * Sanitize a seed string to uppercase alphanumeric characters.
   * @param {string|null} raw
   * @returns {string|null}
   */
  function sanitizeSeed(raw) {
    if (!raw) return null;
    const cleaned = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    return cleaned.length >= 2 ? cleaned : null;
  }

  /**
   * Parse `?seed=...&target=...&name=...&sig=...` challenge parameters from URL.
   */
  function parseChallengeParams() {
    const params = new URLSearchParams(window.location.search);
    const seed = sanitizeSeed(params.get('seed'));
    const rawTarget = params.get('target');
    const parsedTarget = rawTarget !== null ? parseInt(rawTarget, 10) : NaN;
    const rawName = (params.get('name') || '').trim().replace(/\s+/g, ' ').slice(0, 16);
    const rawSig = params.get('sig');

    const hasValidShape = Boolean(seed && Number.isFinite(parsedTarget) && parsedTarget >= 0);
    let tampered = false;

    if (hasValidShape && rawSig !== null) {
      const expectedSig = signChallenge(seed, parsedTarget, rawName);
      if (rawSig.toUpperCase() !== expectedSig) {
        tampered = true;
      }
    }

    return {
      isChallenge: hasValidShape && !tampered,
      tampered,
      seed,
      target: hasValidShape && !tampered ? parsedTarget : null,
      challengerName: rawName || 'صديقك'
    };
  }

  /**
   * Build a signed shareable 1v1 challenge link.
   * @param {{ seed: string, score: number, name: string }} data
   * @returns {string}
   */
  function buildChallengeUrl({ seed, score, name }) {
    const base = window.location.origin === 'null'
      ? window.location.href.split('?')[0]
      : `${window.location.origin}${window.location.pathname}`;
    const cleanScore = Math.max(0, Math.round(score));
    const cleanName = (name || '').trim().slice(0, 16);

    const params = new URLSearchParams();
    params.set('seed', seed);
    params.set('target', String(cleanScore));
    if (cleanName) {
      params.set('name', cleanName);
    }
    params.set('sig', signChallenge(seed, cleanScore, cleanName));
    return `${base}?${params.toString()}`;
  }

  ns.RNG = {
    createSeededRng,
    generateSeed,
    getDailyChallengeInfo,
    signChallenge,
    parseChallengeParams,
    buildChallengeUrl
  };
})(window.MicroArena = window.MicroArena || {});
