/**
 * Main controller for 60-Second Multi-Arena.
 * Manages Multi-Arena selection, 5x12s seeded game loop, daily challenges, combos, and 1v1 sharing.
 */
(function (ns) {
  'use strict';

  const STAGE_DURATION_MS = 12000;
  const TRANSITION_MS = 680;

  const { RNG, Audio, Storage, Arenas, Games } = ns;

  // DOM References
  const appShell = document.getElementById('app');
  const screens = {
    home: document.getElementById('screen-home'),
    arena: document.getElementById('screen-arena'),
    result: document.getElementById('screen-result'),
    stats: document.getElementById('screen-stats')
  };

  // Top progress bar
  const timerTrack = document.getElementById('global-timer-track');
  const timerFill = document.getElementById('global-timer-fill');

  // Home elements
  const tamperBanner = document.getElementById('tamper-banner');
  const challengeBanner = document.getElementById('challenge-banner');
  const challengeArenaCrown = document.getElementById('challenge-arena-crown');
  const challengeIntroText = document.getElementById('challenge-intro-text');
  const challengeTargetBadge = document.getElementById('challenge-target-badge');
  const challengeSeedBadge = document.getElementById('challenge-seed-badge');
  const arenaSelector = document.getElementById('arena-selector');
  const homeArenaLabel = document.getElementById('home-arena-label');
  const homeBestScore = document.getElementById('home-best-score');
  const btnStartGame = document.getElementById('btn-start-game');
  const btnStartLabel = document.getElementById('btn-start-label');
  const btnDailyChallenge = document.getElementById('btn-daily-challenge');
  const btnDailyLabel = document.getElementById('btn-daily-label');
  const dailyScoreTag = document.getElementById('daily-score-tag');
  const btnPlayFresh = document.getElementById('btn-play-fresh');

  // Arena elements
  const hudTimeBox = document.getElementById('hud-time-box');
  const hudTimer = document.getElementById('hud-timer');
  const hudScore = document.getElementById('hud-score');
  const hudCombo = document.getElementById('hud-combo');
  const scoreFloat = document.getElementById('score-float');
  const hudStageNum = document.getElementById('hud-stage-num');
  const arenaChallengeName = document.getElementById('arena-challenge-name');
  const arenaChallengeHint = document.getElementById('arena-challenge-hint');
  const arenaSubtimer = document.getElementById('arena-subtimer');
  const arenaStage = document.getElementById('arena-stage');
  const stageTransition = document.getElementById('stage-transition');
  const transitionStep = document.getElementById('transition-step');
  const transitionIcon = document.getElementById('transition-icon');
  const transitionTitle = document.getElementById('transition-title');
  const transitionDesc = document.getElementById('transition-desc');

  // Result elements
  const resultArenaPill = document.getElementById('result-arena-pill');
  const resultNewRecord = document.getElementById('result-new-record');
  const resultScore = document.getElementById('result-score');
  const resultRank = document.getElementById('result-rank');
  const duelCard = document.getElementById('duel-card');
  const duelVerdict = document.getElementById('duel-verdict');
  const duelDetail = document.getElementById('duel-detail');
  const stageBreakdownEl = document.getElementById('stage-breakdown');
  const metricReaction = document.getElementById('metric-reaction');
  const metricAccuracy = document.getElementById('metric-accuracy');
  const metricCombo = document.getElementById('metric-combo');
  const metricSeed = document.getElementById('metric-seed');
  const playerNameInput = document.getElementById('player-name-input');
  const btnShareChallenge = document.getElementById('btn-share-challenge');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const btnReplaySeed = document.getElementById('btn-replay-seed');

  // Stats elements
  const statBestScore = document.getElementById('stat-best-score');
  const statTotalGames = document.getElementById('stat-total-games');
  const statChallengesWon = document.getElementById('stat-challenges-won');
  const statBestReaction = document.getElementById('stat-best-reaction');
  const statsArenaBests = document.getElementById('stats-arena-bests');
  const statsHistoryList = document.getElementById('stats-history-list');
  const btnResetStats = document.getElementById('btn-reset-stats');

  const toastEl = document.getElementById('toast');

  // Application State
  const urlChallenge = RNG.parseChallengeParams();
  let duelBannerDismissed = false;
  let selectedArenaId = urlChallenge.isChallenge
    ? urlChallenge.arena
    : Storage.load().selectedArena || 'arcade';
  let returnScreen = 'home';
  let toastTimer = null;
  let resetConfirmArmed = false;
  let resetArmTimer = null;
  let lastShareSummary = '';

  let runState = null;

  function showToast(msg) {
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2300);
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    timerTrack.classList.toggle('hidden', name !== 'arena');
  }

  function syncSoundIcons() {
    const muted = Audio.isMuted();
    document.querySelectorAll('.sound-icon').forEach((el) => {
      el.textContent = muted ? '🔇' : '🔊';
    });
  }

  function triggerShake(type) {
    const cls = type === 'error' ? 'shake-error' : 'shake-light';
    appShell.classList.remove('shake-light', 'shake-error');
    void appShell.offsetWidth;
    appShell.classList.add(cls);
  }

  function showScoreDelta(delta) {
    scoreFloat.className = 'score-float';
    void scoreFloat.offsetWidth;
    if (delta >= 0) {
      scoreFloat.textContent = `+${delta}`;
      scoreFloat.classList.add('show-pos');
    } else {
      scoreFloat.textContent = String(delta);
      scoreFloat.classList.add('show-neg');
    }
  }

  function getComboMultiplier(streak) {
    if (streak >= 4) return 2;
    if (streak === 3) return 1.5;
    if (streak === 2) return 1.25;
    return 1;
  }

  function getRankTitle(score) {
    if (score >= 1700) return 'أسطورة الأرينا 👑';
    if (score >= 1300) return 'سرعة البرق 🔥';
    if (score >= 900) return 'صاعقة ⚡';
    if (score >= 500) return 'قناص التحدي 🎯';
    return 'سريع البديهة 🌱';
  }

  function renderArenaSelector() {
    arenaSelector.innerHTML = '';
    Arenas.LIST.forEach((arena) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = arena.id === selectedArenaId ? 'arena-card selected' : 'arena-card';
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', String(arena.id === selectedArenaId));

      const top = document.createElement('div');
      top.className = 'arena-card-top';

      const icon = document.createElement('span');
      icon.className = 'arena-card-icon';
      icon.textContent = arena.icon;

      const check = document.createElement('span');
      check.className = 'arena-card-check';
      check.textContent = arena.id === selectedArenaId ? '● محدد' : '';

      top.append(icon, check);

      const title = document.createElement('strong');
      title.className = 'arena-card-title';
      title.textContent = arena.shortTitle;

      const desc = document.createElement('span');
      desc.className = 'arena-card-desc';
      desc.textContent = arena.desc;

      card.append(top, title, desc);
      card.addEventListener('click', () => {
        Audio.click();
        selectedArenaId = arena.id;
        Storage.saveSelectedArena(arena.id);
        renderHome();
      });

      arenaSelector.appendChild(card);
    });
  }

  function renderHome() {
    const stats = Storage.load();
    const isDuelView = urlChallenge.isChallenge && !duelBannerDismissed;
    const activeArenaId = isDuelView ? urlChallenge.arena : selectedArenaId;
    const arenaDef = Arenas.getArena(activeArenaId);

    const dailyInfo = RNG.getDailyChallengeInfo(activeArenaId);
    const todayRecord = Storage.getTodayRecord(dailyInfo.dateKey, activeArenaId);

    homeArenaLabel.textContent = arenaDef.shortTitle;
    homeBestScore.textContent = String(stats.arenaBest[activeArenaId] || 0);
    tamperBanner.classList.toggle('hidden', !urlChallenge.tampered || duelBannerDismissed);

    if (todayRecord) {
      btnDailyLabel.textContent = `إعادة تحدي اليوم (${arenaDef.shortTitle})`;
      dailyScoreTag.textContent = `${todayRecord.score} نقطة`;
      dailyScoreTag.classList.remove('hidden');
    } else {
      btnDailyLabel.textContent = `تحدي اليوم (${arenaDef.shortTitle})`;
      dailyScoreTag.classList.add('hidden');
    }

    if (isDuelView) {
      arenaSelector.classList.add('hidden');
      challengeBanner.classList.remove('hidden');
      challengeArenaCrown.textContent = `⚔️ تحدي مباشر — ${arenaDef.icon} ${arenaDef.title}`;
      challengeIntroText.textContent = `${urlChallenge.challengerName} جاب ${urlChallenge.target} نقطة في الجولة دي.. تقدر تكسر رقمه؟`;
      challengeTargetBadge.textContent = String(urlChallenge.target);
      challengeSeedBadge.textContent = urlChallenge.seed;
      btnStartLabel.textContent = 'اقبل التحدي وابدأ';
      btnPlayFresh.classList.remove('hidden');
    } else {
      challengeBanner.classList.add('hidden');
      arenaSelector.classList.remove('hidden');
      renderArenaSelector();
      btnStartLabel.textContent = `ابدأ ${arenaDef.shortTitle}`;
      btnPlayFresh.classList.add('hidden');
    }
  }

  function renderStats() {
    const stats = Storage.load();
    statBestScore.textContent = String(stats.bestScore);
    statTotalGames.textContent = String(stats.totalGames);
    statChallengesWon.textContent = String(stats.challengesWon);
    statBestReaction.textContent = stats.bestReactionMs ? `${stats.bestReactionMs} ms` : '-- ms';

    statsArenaBests.innerHTML = '';
    Arenas.LIST.forEach((arena) => {
      const chip = document.createElement('div');
      chip.className = 'arena-best-chip';
      const top = document.createElement('span');
      top.textContent = `${arena.icon} ${arena.shortTitle}`;
      const val = document.createElement('strong');
      val.className = 'tabular-nums';
      val.textContent = String(stats.arenaBest[arena.id] || 0);
      chip.append(top, val);
      statsArenaBests.appendChild(chip);
    });

    statsHistoryList.innerHTML = '';
    if (!stats.history.length) {
      const empty = document.createElement('li');
      empty.className = 'history-empty';
      empty.textContent = 'مفيش جولات مسجلة لسه — العب أول جولة!';
      statsHistoryList.appendChild(empty);
      return;
    }

    stats.history.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const arenaDef = Arenas.getArena(item.arenaId || 'arcade');
      const left = document.createElement('span');
      const badges = `${item.isDaily ? ' 📅' : ''}${item.wonChallenge ? ' 🏆' : ''}`;
      left.textContent = `${arenaDef.icon} ${arenaDef.shortTitle} (${item.seed})${badges}`;

      const right = document.createElement('strong');
      right.className = 'tabular-nums';
      right.textContent = `${item.score} نقطة`;

      li.append(left, right);
      statsHistoryList.appendChild(li);
    });
  }

  function cleanupActiveRun() {
    if (!runState) return;
    cancelAnimationFrame(runState.rafId);
    clearTimeout(runState.transitionTimer);
    if (typeof runState.destroyStage === 'function') {
      runState.destroyStage();
      runState.destroyStage = null;
    }
    runState = null;
  }

  function createEmptyStageStats(order) {
    const map = {};
    order.forEach((id) => {
      map[id] = { points: 0, hits: 0, misses: 0, bestMs: null };
    });
    return map;
  }

  function startRun({ arenaId, seed, duelTarget, challengerName, isDuel, isDaily, dailyDateKey }) {
    cleanupActiveRun();
    Audio.unlock();

    const stageOrder = Arenas.getStageOrder(arenaId, seed);

    runState = {
      arenaId,
      seed,
      stageOrder,
      isDuel: Boolean(isDuel),
      isDaily: Boolean(isDaily),
      dailyDateKey: dailyDateKey || null,
      duelTarget: duelTarget ?? null,
      challengerName: challengerName || 'صديقك',
      stageIndex: 0,
      score: 0,
      streak: 0,
      maxMultiplier: 1,
      hits: 0,
      misses: 0,
      fastestMs: null,
      stageStats: createEmptyStageStats(stageOrder),
      stageRemainingMs: STAGE_DURATION_MS,
      lastFrameTime: 0,
      lastSecondTick: null,
      inTransition: false,
      rafId: 0,
      transitionTimer: null,
      destroyStage: null
    };

    updateArenaHud();
    showScreen('arena');
    launchStage(0);
  }

  function updateArenaHud() {
    if (!runState) return;

    const totalRemainingMs =
      (runState.stageOrder.length - 1 - runState.stageIndex) * STAGE_DURATION_MS +
      Math.max(0, runState.stageRemainingMs);
    const totalDurationMs = runState.stageOrder.length * STAGE_DURATION_MS;
    const pct = Math.max(0, Math.min(100, (totalRemainingMs / totalDurationMs) * 100));

    const totalSeconds = totalRemainingMs / 1000;
    hudTimer.textContent = totalSeconds.toFixed(1);
    timerFill.style.width = `${pct}%`;

    const isWarning = totalSeconds <= 10 && totalSeconds > 5;
    const isCritical = totalSeconds <= 5;
    timerTrack.classList.toggle('warning', isWarning);
    timerTrack.classList.toggle('critical', isCritical);
    hudTimeBox.classList.toggle('danger', totalSeconds <= 10);

    const secCeil = Math.ceil(totalSeconds);
    if (secCeil > 0 && secCeil <= 5 && secCeil !== runState.lastSecondTick && !runState.inTransition) {
      runState.lastSecondTick = secCeil;
      Audio.tick();
    }

    arenaSubtimer.textContent = `${Math.ceil(Math.max(0, runState.stageRemainingMs) / 1000)}s`;
    hudScore.textContent = String(runState.score);
    hudStageNum.textContent = String(runState.stageIndex + 1);

    const mult = getComboMultiplier(runState.streak);
    if (mult > 1) {
      hudCombo.textContent = `×${mult}`;
      hudCombo.classList.remove('hidden');
    } else {
      hudCombo.classList.add('hidden');
    }
  }

  function launchStage(index) {
    if (!runState) return;

    if (typeof runState.destroyStage === 'function') {
      runState.destroyStage();
      runState.destroyStage = null;
    }

    if (index >= runState.stageOrder.length) {
      finishRun();
      return;
    }

    runState.stageIndex = index;
    runState.stageRemainingMs = STAGE_DURATION_MS;
    runState.inTransition = true;

    const gameId = runState.stageOrder[index];
    const gameDef = Games[gameId];

    arenaChallengeName.textContent = gameDef.title;
    arenaChallengeHint.textContent = gameDef.hint;
    arenaStage.innerHTML = '';

    transitionStep.textContent = `التحدي ${index + 1} من ${runState.stageOrder.length}`;
    transitionIcon.textContent = gameDef.icon;
    transitionTitle.textContent = gameDef.title;
    transitionDesc.textContent = gameDef.hint;
    stageTransition.classList.remove('hidden');

    Audio.stageStart();
    updateArenaHud();

    runState.transitionTimer = setTimeout(() => {
      if (!runState) return;
      stageTransition.classList.add('hidden');
      runState.inTransition = false;
      runState.lastFrameTime = performance.now();

      const stageRng = RNG.createSeededRng(`${runState.seed}:${gameId}`);
      runState.destroyStage = gameDef.mount(arenaStage, stageRng, {
        onHit(basePoints, meta) {
          if (!runState || runState.inTransition) return;
          runState.hits += 1;
          runState.streak += 1;

          const mult = getComboMultiplier(runState.streak);
          if (mult > runState.maxMultiplier) {
            runState.maxMultiplier = mult;
          }

          const gained = Math.round(basePoints * mult);
          runState.score += gained;

          const sStat = runState.stageStats[gameId];
          sStat.hits += 1;
          sStat.points += gained;

          if (meta && meta.reactionMs) {
            if (!runState.fastestMs || meta.reactionMs < runState.fastestMs) {
              runState.fastestMs = meta.reactionMs;
            }
            if (!sStat.bestMs || meta.reactionMs < sStat.bestMs) {
              sStat.bestMs = meta.reactionMs;
            }
          }

          Audio.success(mult);
          if (mult >= 1.5) {
            triggerShake('light');
          }
          showScoreDelta(gained);
          updateArenaHud();
        },
        onMiss(penaltyPoints = 20) {
          if (!runState || runState.inTransition) return;
          runState.misses += 1;
          runState.streak = 0;

          const prev = runState.score;
          runState.score = Math.max(0, runState.score - penaltyPoints);
          const actualLoss = runState.score - prev;

          const sStat = runState.stageStats[gameId];
          sStat.misses += 1;
          sStat.points = Math.max(0, sStat.points + actualLoss);

          Audio.error();
          triggerShake('error');
          if (actualLoss < 0) {
            showScoreDelta(actualLoss);
          }
          updateArenaHud();
        }
      });

      runState.rafId = requestAnimationFrame(tickLoop);
    }, TRANSITION_MS);
  }

  function tickLoop(now) {
    if (!runState || runState.inTransition) return;

    const dt = Math.min(100, now - runState.lastFrameTime);
    runState.lastFrameTime = now;
    runState.stageRemainingMs -= dt;

    if (runState.stageRemainingMs <= 0) {
      runState.stageRemainingMs = 0;
      updateArenaHud();
      launchStage(runState.stageIndex + 1);
      return;
    }

    updateArenaHud();
    runState.rafId = requestAnimationFrame(tickLoop);
  }

  function buildEmojiSummary(summary) {
    const segments = summary.stageOrder.map((id) => {
      const icon = Games[id].icon;
      const st = summary.stageStats[id];
      if (id === 'reflex') {
        return `${icon} ${st.bestMs ? `${st.bestMs}ms` : '—'}`;
      }
      return `${icon} ✅×${st.hits}`;
    });
    return segments.join(' | ');
  }

  function renderStageBreakdown(order, stageStats) {
    stageBreakdownEl.innerHTML = '';
    order.forEach((id) => {
      const game = Games[id];
      const st = stageStats[id];
      const tile = document.createElement('div');
      tile.className = 'stage-mini-tile';
      tile.title = game.title;

      const iconEl = document.createElement('span');
      iconEl.className = 'stage-mini-icon';
      iconEl.textContent = game.icon;

      const ptsEl = document.createElement('strong');
      ptsEl.className = 'stage-mini-pts tabular-nums';
      ptsEl.textContent = String(st.points);

      tile.append(iconEl, ptsEl);
      stageBreakdownEl.appendChild(tile);
    });
  }

  function finishRun() {
    if (!runState) return;
    const summary = { ...runState };
    cleanupActiveRun();

    const arenaDef = Arenas.getArena(summary.arenaId);
    // Accuracy = stages actually won (points > 0) out of all stages.
    // Counting raw hits/misses ignored stages that ended with no
    // interaction, so a round could show 100% while whole challenges
    // scored 0.
    const stageIds = summary.stageOrder;
    const stagesWon = stageIds.filter((id) => (summary.stageStats[id]?.points || 0) > 0).length;
    const accuracy = stageIds.length > 0 ? Math.round((stagesWon / stageIds.length) * 100) : 0;
    const wonChallenge = summary.isDuel && summary.score > summary.duelTarget;

    const { stats, isNewBest, isNewArenaBest } = Storage.recordRound({
      arenaId: summary.arenaId,
      score: summary.score,
      seed: summary.seed,
      fastestMs: summary.fastestMs,
      accuracy,
      stagesWon,
      wonChallenge,
      isDaily: summary.isDaily,
      dailyDateKey: summary.dailyDateKey
    });

    Audio.victory();

    // Populate Result Card
    resultArenaPill.textContent = `${arenaDef.icon} ${arenaDef.shortTitle}`;
    resultNewRecord.classList.toggle('hidden', !isNewBest && !isNewArenaBest);
    resultNewRecord.textContent = isNewBest ? '🏆 رقم قياسي عام جديد!' : `🏅 رقم جديد في ${arenaDef.shortTitle}!`;

    resultScore.textContent = String(summary.score);
    resultRank.textContent = getRankTitle(summary.score);
    metricReaction.textContent = summary.fastestMs ? `${summary.fastestMs} ms` : '-- ms';
    metricAccuracy.textContent = `${accuracy}%`;
    metricCombo.textContent = `×${summary.maxMultiplier}`;
    metricSeed.textContent = summary.seed;
    playerNameInput.value = stats.playerName || '';

    renderStageBreakdown(summary.stageOrder, summary.stageStats);
    lastShareSummary = buildEmojiSummary(summary);

    if (summary.isDuel) {
      duelCard.classList.remove('hidden', 'win', 'lose', 'tie');
      const diff = summary.score - summary.duelTarget;
      if (diff > 0) {
        duelCard.classList.add('win');
        duelVerdict.textContent = `فزت على ${summary.challengerName}! 🏆`;
        duelDetail.textContent = `كسرت رقمه (${summary.duelTarget}) بفارق +${diff} نقطة`;
      } else if (diff < 0) {
        duelCard.classList.add('lose');
        duelVerdict.textContent = `${summary.challengerName} كسب الجولة دي 😅`;
        duelDetail.textContent = `فرق ${Math.abs(diff)} نقطة بس عن رقمه (${summary.duelTarget})`;
      } else {
        duelCard.classList.add('tie');
        duelVerdict.textContent = `تعادل مثير مع ${summary.challengerName}! 🤝`;
        duelDetail.textContent = `انتو الاتنين جبتوا ${summary.score} نقطة بالظبط`;
      }
      btnReplaySeed.classList.remove('hidden');
    } else {
      duelCard.classList.add('hidden');
      btnReplaySeed.classList.add('hidden');
    }

    screens.result.dataset.lastArena = summary.arenaId;
    screens.result.dataset.lastSeed = summary.seed;
    screens.result.dataset.lastScore = String(summary.score);
    screens.result.dataset.lastRank = getRankTitle(summary.score);
    screens.result.dataset.lastDaily = summary.isDaily ? '1' : '0';

    showScreen('result');
  }

  async function shareChallenge() {
    Audio.click();
    const arenaId = screens.result.dataset.lastArena || selectedArenaId;
    const arenaDef = Arenas.getArena(arenaId);
    const seed = screens.result.dataset.lastSeed || RNG.generateSeed();
    const score = Number(screens.result.dataset.lastScore || 0);
    const rank = screens.result.dataset.lastRank || '';
    const isDaily = screens.result.dataset.lastDaily === '1';
    const name = playerNameInput.value.trim().slice(0, 16);
    Storage.savePlayerName(name);

    const url = RNG.buildChallengeUrl({ arena: arenaId, seed, score, name });
    const header = isDaily
      ? `📅 تحدي اليوم — ${arenaDef.icon} ${arenaDef.title} (${seed})`
      : `${arenaDef.icon} أرينا ${arenaDef.title} (جولة ${seed})`;
    const shareText = [
      header,
      lastShareSummary,
      `${name || 'أنا'}: ${score} نقطة (${rank}) — تقدر تكسر رقمي؟`
    ].filter(Boolean).join('\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: '60-Second Multi-Arena',
          text: shareText,
          url
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${url}`);
      showToast('تم نسخ ملخص التحدي والرابط! 🔗');
    } catch (_) {
      const temp = document.createElement('textarea');
      temp.value = `${shareText}\n${url}`;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
      showToast('تم نسخ رابط التحدي! 🔗');
    }
  }

  // Event Bindings
  document.querySelectorAll('.sound-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio.toggleMute();
      syncSoundIcons();
    });
  });

  btnStartGame.addEventListener('click', () => {
    Audio.click();
    if (urlChallenge.isChallenge && !duelBannerDismissed) {
      startRun({
        arenaId: urlChallenge.arena,
        seed: urlChallenge.seed,
        duelTarget: urlChallenge.target,
        challengerName: urlChallenge.challengerName,
        isDuel: true
      });
    } else if (urlChallenge.tampered && urlChallenge.seed && !duelBannerDismissed) {
      startRun({
        arenaId: urlChallenge.arena,
        seed: urlChallenge.seed,
        isDuel: false
      });
    } else {
      startRun({
        arenaId: selectedArenaId,
        seed: RNG.generateSeed(),
        isDuel: false
      });
    }
  });

  btnDailyChallenge.addEventListener('click', () => {
    Audio.click();
    const activeArena = urlChallenge.isChallenge && !duelBannerDismissed
      ? urlChallenge.arena
      : selectedArenaId;
    const daily = RNG.getDailyChallengeInfo(activeArena);
    startRun({
      arenaId: activeArena,
      seed: daily.seed,
      isDuel: false,
      isDaily: true,
      dailyDateKey: daily.dateKey
    });
  });

  btnPlayFresh.addEventListener('click', () => {
    Audio.click();
    duelBannerDismissed = true;
    renderHome();
  });

  btnPlayAgain.addEventListener('click', () => {
    Audio.click();
    const arenaId = screens.result.dataset.lastArena || selectedArenaId;
    startRun({
      arenaId,
      seed: RNG.generateSeed(),
      isDuel: false
    });
  });

  btnReplaySeed.addEventListener('click', () => {
    Audio.click();
    startRun({
      arenaId: urlChallenge.arena,
      seed: urlChallenge.seed || screens.result.dataset.lastSeed,
      duelTarget: urlChallenge.target,
      challengerName: urlChallenge.challengerName,
      isDuel: urlChallenge.isChallenge
    });
  });

  btnShareChallenge.addEventListener('click', shareChallenge);

  playerNameInput.addEventListener('input', () => {
    Storage.savePlayerName(playerNameInput.value);
  });

  document.getElementById('btn-result-home').addEventListener('click', () => {
    Audio.click();
    renderHome();
    showScreen('home');
  });

  document.getElementById('btn-open-stats-home').addEventListener('click', () => {
    Audio.click();
    returnScreen = 'home';
    renderStats();
    showScreen('stats');
  });

  document.getElementById('btn-open-stats-result').addEventListener('click', () => {
    Audio.click();
    returnScreen = 'result';
    renderStats();
    showScreen('stats');
  });

  document.getElementById('btn-stats-back').addEventListener('click', () => {
    Audio.click();
    if (returnScreen === 'home') renderHome();
    showScreen(returnScreen);
  });

  btnResetStats.addEventListener('click', () => {
    Audio.click();
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      showToast('اضغط مرة أخرى لمسح السجل');
      clearTimeout(resetArmTimer);
      resetArmTimer = setTimeout(() => {
        resetConfirmArmed = false;
      }, 2800);
      return;
    }

    resetConfirmArmed = false;
    clearTimeout(resetArmTimer);
    Storage.reset();
    renderStats();
    renderHome();
    showToast('تم مسح السجل بنجاح');
  });

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Initialize App
  syncSoundIcons();
  renderHome();
  showScreen('home');
})(window.MicroArena = window.MicroArena || {});
