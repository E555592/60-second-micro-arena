/**
 * LocalStorage persistence for player stats, daily challenge record, and round history.
 */
(function (ns) {
  'use strict';

  const STORAGE_KEY = 'microArena_stats_v1';

  const DEFAULT_DATA = {
    bestScore: 0,
    totalGames: 0,
    challengesWon: 0,
    bestReactionMs: null,
    playerName: '',
    dailyRecord: null,
    history: []
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_DATA, history: [] };
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        totalGames: Number(parsed.totalGames) || 0,
        challengesWon: Number(parsed.challengesWon) || 0,
        bestReactionMs: parsed.bestReactionMs ? Number(parsed.bestReactionMs) : null,
        playerName: typeof parsed.playerName === 'string' ? parsed.playerName : '',
        dailyRecord: parsed.dailyRecord && parsed.dailyRecord.dateKey ? parsed.dailyRecord : null,
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 10) : []
      };
    } catch (_) {
      return { ...DEFAULT_DATA, history: [] };
    }
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore storage failure in private browsing
    }
  }

  function savePlayerName(name) {
    const data = load();
    data.playerName = String(name || '').trim().slice(0, 16);
    save(data);
  }

  function getTodayRecord(dateKey) {
    const data = load();
    if (data.dailyRecord && data.dailyRecord.dateKey === dateKey) {
      return data.dailyRecord;
    }
    return null;
  }

  function recordRound({ score, seed, fastestMs, accuracy, wonChallenge, isDaily, dailyDateKey }) {
    const data = load();
    const isNewBest = score > data.bestScore;

    if (isNewBest) {
      data.bestScore = score;
    }
    data.totalGames += 1;
    if (wonChallenge) {
      data.challengesWon += 1;
    }
    if (fastestMs && (!data.bestReactionMs || fastestMs < data.bestReactionMs)) {
      data.bestReactionMs = fastestMs;
    }

    if (isDaily && dailyDateKey) {
      // Keep the official first daily score for today unless not yet set
      if (!data.dailyRecord || data.dailyRecord.dateKey !== dailyDateKey) {
        data.dailyRecord = {
          dateKey: dailyDateKey,
          seed,
          score,
          accuracy
        };
      }
    }

    data.history.unshift({
      score,
      seed,
      accuracy,
      fastestMs: fastestMs || null,
      wonChallenge: Boolean(wonChallenge),
      isDaily: Boolean(isDaily),
      ts: Date.now()
    });
    data.history = data.history.slice(0, 10);

    save(data);
    return { stats: data, isNewBest };
  }

  function reset() {
    const currentName = load().playerName;
    const fresh = { ...DEFAULT_DATA, playerName: currentName, history: [] };
    save(fresh);
    return fresh;
  }

  ns.Storage = {
    load,
    savePlayerName,
    getTodayRecord,
    recordRound,
    reset
  };
})(window.MicroArena = window.MicroArena || {});
