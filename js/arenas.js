/**
 * Arena definitions for 60-Second Multi-Arena.
 * Each arena provides a themed 5-challenge sequence deterministically ordered by seed.
 */
(function (ns) {
  'use strict';

  const ARENAS = {
    arcade: {
      id: 'arcade',
      title: 'الأركيد والسرعة',
      shortTitle: 'الأركيد',
      icon: '⚡',
      desc: 'رد فعل، دقة تصويب، إيقاف ذهبي، وأرقام',
      stages: ['reflex', 'perfectStop', 'numberRush', 'aimTrainer', 'speedMath']
    },
    senses: {
      id: 'senses',
      title: 'الحواس والتركيز',
      shortTitle: 'الحواس',
      icon: '👁️',
      desc: 'ألوان، ذاكرة، أذن موسيقية، واختلاف بصري',
      stages: ['shadeHunter', 'stroop', 'flashGrid', 'pitchMatch', 'oddOneOut']
    },
    culture: {
      id: 'culture',
      title: 'كورة وثقافة وترفيه',
      shortTitle: 'كورة وثقافة',
      icon: '⚽',
      desc: 'ضربات جزاء، مسيرة لاعبين، إيموجي، ومعلومات',
      stages: ['penaltyFlick', 'footballCareer', 'emojiMovies', 'oddWord', 'timelineClash']
    },
    mix: {
      id: 'mix',
      title: 'الأرينا الشاملة',
      shortTitle: 'الشاملة Mix',
      icon: '🎲',
      desc: 'تحدي متنوع من كل المجالات في ٦٠ ثانية',
      stages: null // dynamically composed per seed
    }
  };

  function getArena(id) {
    return ARENAS[id] || ARENAS.arcade;
  }

  function getStageOrder(arenaId, seed) {
    const rng = ns.RNG.createSeededRng(`${seed}:order:${arenaId}`);
    if (arenaId === 'mix') {
      const picks = [
        rng.pick(['reflex', 'perfectStop', 'aimTrainer']),
        rng.pick(['shadeHunter', 'stroop', 'flashGrid', 'pitchMatch']),
        rng.pick(['penaltyFlick', 'footballCareer']),
        rng.pick(['emojiMovies', 'oddWord', 'timelineClash']),
        rng.pick(['numberRush', 'speedMath', 'oddOneOut'])
      ];
      return rng.shuffle(picks);
    }
    const def = getArena(arenaId);
    return rng.shuffle(def.stages.slice());
  }

  ns.Arenas = {
    LIST: [ARENAS.arcade, ARENAS.senses, ARENAS.culture, ARENAS.mix],
    MAP: ARENAS,
    getArena,
    getStageOrder
  };
})(window.MicroArena = window.MicroArena || {});
