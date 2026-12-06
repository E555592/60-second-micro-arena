/**
 * LocalStorage persistence for Multi-Arena best scores, daily challenge records, and history.
 */
(function (ns) {
  'use strict';

  const STORAGE_KEY = 'microArena_stats_v2';

  const DEFAULT_DATA = {
    bestScore: 0,
    totalGames: 0,
    challengesWon: 0,
    bestReactionMs: null,
    playerName: '',
    selectedArena: 'arcade',
    arenaBest: {
      arcade: 0,
      senses: 0,
      culture: 0,
      mix: 0
    },
    dailyRecords: {},
    history: []
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        totalGames: Number(parsed.totalGames) || 0,
        challengesWon: Number(parsed.challengesWon) || 0,
        bestReactionMs: parsed.bestReactionMs ? Number(parsed.bestReactionMs) : null,
        playerName: typeof parsed.playerName === 'string' ? parsed.playerName : '',
        selectedArena: typeof parsed.selectedArena === 'string' ? parsed.selectedArena : 'arcade',
        arenaBest: {
          arcade: Number(parsed.arenaBest?.arcade) || 0,
          senses: Number(parsed.arenaBest?.senses) || 0,
          culture: Number(parsed.arenaBest?.culture) || 0,
          mix: Number(parsed.arenaBest?.mix) || 0
        },
        dailyRecords: parsed.dailyRecords && typeof parsed.dailyRecords === 'object' ? parsed.dailyRecords : {},
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, 12) : []
      };
    } catch (_) {
      return cloneDefault();
    }
  }

  function cloneDefault() {
    return {
      ...DEFAULT_DATA,
      arenaBest: { ...DEFAULT_DATA.arenaBest },
      dailyRecords: {},
      history: []
    };
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore private browsing errors
    }
  }

  function savePlayerName(name) {
    const data = load();
    data.playerName = String(name || '').trim().slice(0, 16);
    save(data);
  }

  function saveSelectedArena(arenaId) {
    const data = load();
    data.selectedArena = arenaId;
    save(data);
  }

  function getTodayRecord(dateKey, arenaId) {
    const data = load();
    const rec = data.dailyRecords[`${dateKey}:${arenaId}`];
    return rec || null;
  }

  function recordRound({ arenaId, score, seed, fastestMs, accuracy, stagesWon, wonChallenge, isDaily, dailyDateKey }) {
    const data = load();
    const prevArenaBest = data.arenaBest[arenaId] || 0;
    const isNewBest = score > data.bestScore;
    const isNewArenaBest = score > prevArenaBest;

    if (isNewBest) {
      data.bestScore = score;
    }
    if (isNewArenaBest) {
      data.arenaBest[arenaId] = score;
    }

    data.totalGames += 1;
    // "Challenges won" counts the stages actually won in this round
    // (points > 0), so the records panel matches the results screen.
    // (It used to count only duel wins, so it stayed 0 after normal rounds.)
    data.challengesWon += Number(stagesWon) || 0;
    if (fastestMs && (!data.bestReactionMs || fastestMs < data.bestReactionMs)) {
      data.bestReactionMs = fastestMs;
    }

    if (isDaily && dailyDateKey) {
      const key = `${dailyDateKey}:${arenaId}`;
      if (!data.dailyRecords[key]) {
        data.dailyRecords[key] = { dateKey: dailyDateKey, arenaId, seed, score, accuracy };
      }
    }

    data.history.unshift({
      arenaId,
      score,
      seed,
      accuracy,
      fastestMs: fastestMs || null,
      wonChallenge: Boolean(wonChallenge),
      isDaily: Boolean(isDaily),
      ts: Date.now()
    });
    data.history = data.history.slice(0, 12);

    save(data);
    return { stats: data, isNewBest, isNewArenaBest };
  }

  function reset() {
    const current = load();
    const fresh = cloneDefault();
    fresh.playerName = current.playerName;
    fresh.selectedArena = current.selectedArena;
    save(fresh);
    return fresh;
  }

  ns.Storage = {
    load,
    savePlayerName,
    saveSelectedArena,
    getTodayRecord,
    recordRound,
    reset
  };
})(window.MicroArena = window.MicroArena || {});
