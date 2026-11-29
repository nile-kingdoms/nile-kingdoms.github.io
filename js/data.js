/* ممالك النيل - static game data. Original content, no copied assets. */
(function (global) {
  'use strict';

  var BUILDINGS = {
    palace: {
      name: 'القصر', emoji: '🏰', size: 3, unique: true,
      desc: 'قلب قريتك. مستواه يحدد سقف باقي المباني.',
      levels: [
        { hp: 1500, cost: null, time: 0 },
        { hp: 2200, cost: { gold: 800 }, time: 120 },
        { hp: 3000, cost: { gold: 2500, food: 1500 }, time: 420 },
        { hp: 4000, cost: { gold: 7000, food: 4000 }, time: 900 }
      ]
    },
    mine: {
      name: 'منجم ذهب', emoji: '⛏️', size: 2,
      desc: 'ينتج ذهب مع الوقت. اضغط عليه للتجميع.',
      levels: [
        { hp: 400, cost: { food: 150 }, time: 30, rate: 6, store: 300 },
        { hp: 550, cost: { food: 600 }, time: 90, rate: 12, store: 800 },
        { hp: 750, cost: { food: 1800, gold: 500 }, time: 240, rate: 22, store: 1800 },
        { hp: 1000, cost: { food: 5000, gold: 2000 }, time: 600, rate: 38, store: 3500 }
      ]
    },
    farm: {
      name: 'مزرعة', emoji: '🌾', size: 2,
      desc: 'ينتج طعام للجنود والبناء.',
      levels: [
        { hp: 400, cost: { gold: 150 }, time: 30, rate: 6, store: 300 },
        { hp: 550, cost: { gold: 600 }, time: 90, rate: 12, store: 800 },
        { hp: 750, cost: { gold: 1800, food: 500 }, time: 240, rate: 22, store: 1800 },
        { hp: 1000, cost: { gold: 5000, food: 2000 }, time: 600, rate: 38, store: 3500 }
      ]
    },
    storage: {
      name: 'مخزن', emoji: '🏺', size: 2,
      desc: 'يزود سعة الذهب والطعام.',
      levels: [
        { hp: 600, cost: { gold: 200, food: 200 }, time: 45, cap: 2000 },
        { hp: 800, cost: { gold: 900, food: 900 }, time: 150, cap: 5000 },
        { hp: 1100, cost: { gold: 3000, food: 3000 }, time: 360, cap: 12000 },
        { hp: 1500, cost: { gold: 9000, food: 9000 }, time: 720, cap: 30000 }
      ]
    },
    barracks: {
      name: 'ثكنة', emoji: '⚔️', size: 2,
      desc: 'تفتح تدريب الجنود وتسرّعه.',
      levels: [
        { hp: 500, cost: { gold: 300, food: 300 }, time: 60, speed: 1 },
        { hp: 700, cost: { gold: 1200, food: 1200 }, time: 180, speed: 1.25 },
        { hp: 950, cost: { gold: 4000, food: 4000 }, time: 420, speed: 1.5 },
        { hp: 1300, cost: { gold: 10000, food: 10000 }, time: 840, speed: 1.8 }
      ]
    },
    camp: {
      name: 'معسكر', emoji: '⛺', size: 2,
      desc: 'يزود عدد الجيش اللي تقدر تحتفظ بيه.',
      levels: [
        { hp: 450, cost: { food: 250 }, time: 45, space: 15 },
        { hp: 650, cost: { food: 1000 }, time: 150, space: 30 },
        { hp: 900, cost: { food: 3500, gold: 1000 }, time: 360, space: 55 },
        { hp: 1200, cost: { food: 9000, gold: 4000 }, time: 720, space: 90 }
      ]
    },
    tower: {
      name: 'برج الحراسة', emoji: '🗼', size: 1,
      desc: 'يدافع عن قريتك وقت الهجوم.',
      levels: [
        { hp: 700, cost: { gold: 400 }, time: 90, dps: 18, range: 5 },
        { hp: 950, cost: { gold: 1600 }, time: 240, dps: 30, range: 5 },
        { hp: 1300, cost: { gold: 5000, food: 1500 }, time: 480, dps: 48, range: 6 },
        { hp: 1800, cost: { gold: 12000, food: 5000 }, time: 960, dps: 75, range: 6 }
      ]
    },
    wall: {
      name: 'سور', emoji: '🧱', size: 1,
      desc: 'يعطّل المهاجمين ويكسبك وقت.',
      levels: [
        { hp: 900, cost: { gold: 100 }, time: 15 },
        { hp: 1400, cost: { gold: 400 }, time: 30 },
        { hp: 2000, cost: { gold: 1500 }, time: 60 },
        { hp: 3000, cost: { gold: 5000 }, time: 120 }
      ]
    }
  };

  // v1.24: buildings now cost gathered materials (wood, stone, ore) as well
  var MAT_COSTS = {
    palace: [null, { gold: 500, wood: 300, stone: 200 }, { gold: 1500, food: 1000, wood: 800, stone: 600, ore: 200 }, { gold: 4000, food: 2500, wood: 2000, stone: 1600, ore: 800 }],
    mine: [{ food: 100, wood: 60, stone: 40 }, { food: 300, wood: 200, stone: 150 }, { food: 900, wood: 500, stone: 400, ore: 100 }, { food: 2500, gold: 1000, wood: 1200, stone: 900, ore: 400 }],
    farm: [{ gold: 100, wood: 80 }, { gold: 300, wood: 250 }, { gold: 900, wood: 600, stone: 150 }, { gold: 2500, wood: 1500, stone: 500, ore: 100 }],
    storage: [{ wood: 150, stone: 120 }, { gold: 400, wood: 500, stone: 400 }, { gold: 1500, wood: 1200, stone: 1000, ore: 150 }, { gold: 4500, wood: 3000, stone: 2500, ore: 600 }],
    barracks: [{ gold: 150, wood: 120, stone: 80, ore: 40 }, { gold: 600, wood: 400, stone: 300, ore: 150 }, { gold: 2000, wood: 1000, stone: 800, ore: 500 }, { gold: 5000, wood: 2500, stone: 2000, ore: 1400 }],
    camp: [{ food: 150, wood: 120 }, { food: 600, wood: 400, stone: 100 }, { food: 1800, wood: 1000, stone: 400 }, { food: 4500, wood: 2500, stone: 1000, ore: 200 }],
    tower: [{ stone: 150, ore: 60 }, { gold: 600, stone: 500, ore: 200 }, { gold: 2000, stone: 1200, ore: 600 }, { gold: 5000, stone: 3000, ore: 1600 }],
    wall: [{ stone: 40 }, { stone: 150, ore: 20 }, { stone: 500, ore: 100 }, { stone: 1600, ore: 400 }]
  };
  Object.keys(MAT_COSTS).forEach(function (t) {
    MAT_COSTS[t].forEach(function (c, i) { BUILDINGS[t].levels[i].cost = c; });
  });
  var RES_KEYS = ['gold', 'food', 'wood', 'stone', 'ore'];
  var RES_NAMES = { gold: 'ذهب', food: 'طعام', wood: 'خشب', stone: 'حجر', ore: 'خام' };
  // gatherable map nodes (the worker walks to them and gathers)
  var NODE_TYPES = {
    tree: { name: 'شجرة', res: 'wood', min: 60, max: 100, respawn: 600000, time: 5000 },
    stone: { name: 'صخرة حجر', res: 'stone', min: 50, max: 90, respawn: 720000, time: 6000 },
    ore: { name: 'عرق خام', res: 'ore', min: 25, max: 45, respawn: 1200000, time: 8000 }
  };

  var TROOPS = {
    soldier: { name: 'جندي', emoji: '🗡️', hp: 110, dps: 22, speed: 1.1, range: 0.7, cost: { food: 25 }, time: 20, space: 1, desc: 'رخيص وسريع، عماد أي جيش.' },
    archer: { name: 'رامي سهام', emoji: '🏹', hp: 65, dps: 34, speed: 1.0, range: 3.2, cost: { food: 45 }, time: 35, space: 1, desc: 'يضرب من بعيد، بس هش.' },
    knight: { name: 'فارس', emoji: '🐎', hp: 340, dps: 50, speed: 1.9, range: 0.8, cost: { food: 130, gold: 40 }, time: 100, space: 3, desc: 'غالي، لكنه يكسر خطوط الدفاع.' },
    ram: { name: 'كبش محصن', emoji: '🐏', hp: 1200, dps: 85, speed: 0.6, range: 0.8, cost: { food: 300, gold: 150 }, time: 180, space: 6, desc: 'دبابة المعركة: يمتص الضرب ويهد الأسوار.' },
    catapult: { name: 'منجنيق', emoji: '🪨', hp: 220, dps: 95, speed: 0.5, range: 5.5, cost: { food: 200, gold: 250 }, time: 240, space: 5, desc: 'يقصف من مسافة بعيدة جداً، بطيء وهش.' }
  };

  var MISSION_POOL = [
    { id: 'collect_gold', text: 'اجمع 500 ذهب من المناجم', goal: 500, metric: 'gold_collected', reward: 5 },
    { id: 'collect_food', text: 'اجمع 500 طعام من المزارع', goal: 500, metric: 'food_collected', reward: 5 },
    { id: 'train_10', text: 'درّب 10 جنود', goal: 10, metric: 'troops_trained', reward: 5 },
    { id: 'build_1', text: 'ابنِ أو طوّر مبنى واحد', goal: 1, metric: 'buildings_done', reward: 8 },
    { id: 'gather_wood', text: 'اقطع 150 خشب من الأشجار', goal: 150, metric: 'wood_gathered', reward: 5 },
    { id: 'gather_stone', text: 'استخرج 100 حجر من الصخور', goal: 100, metric: 'stone_gathered', reward: 5 },
    { id: 'attack_1', text: 'اشن غزوة واحدة', goal: 1, metric: 'attacks', reward: 10 },
    { id: 'attack_3', text: 'اشن 3 غزوات', goal: 3, metric: 'attacks', reward: 20 },
    { id: 'win_star', text: 'اكسب نجمة على الأقل في غزوة', goal: 1, metric: 'stars_won', reward: 10 },
    { id: 'loot_1000', text: 'انهب 1000 ذهب', goal: 1000, metric: 'gold_looted', reward: 12 },
    { id: 'hunt_1', text: 'اصطد وحش من وحوش الصحراء', goal: 1, metric: 'beasts_killed', reward: 10 }
  ];
  var DAILY_MISSIONS = 3;

  // وحوش الصحراء: huntable beasts on the wide desert map
  var BEASTS = {
    scorpion: { minPal: 1, name: 'عقرب الصحراء', power: 300, reward: { food: 150, coins: 1 }, desc: 'سريع وسام، بيختبئ تحت الرمال.' },
    hyena: { minPal: 2, name: 'ضبع الصحراء', power: 450, reward: { food: 250, coins: 2 }, desc: 'بيهاجم في مجموعات، جعان دايماً.' },
    cobra: { minPal: 3, name: 'كوبرا الملك', power: 700, reward: { food: 400, coins: 3 }, desc: 'حارسة المعابد القديمة.' },
    crocodile: { minPal: 4, name: 'تمساح النيل', power: 1000, reward: { food: 600, coins: 5 }, desc: 'وحش النهر الأسطوري، أقوى صيد.' }
  };
  var ELITE = { powerMult: 1.8, rewardMult: 2.5, coinsBonus: 2 };
  var PALACE_TIERS = {
    1: { name: 'قرية', unlock: 'عقارب الصحراء، المباني الأساسية' },
    2: { name: 'حصن', unlock: 'الضباع، الأبراج والمخازن' },
    3: { name: 'قلعة', unlock: 'كوبرا الملك، الثكنات، الكباش' },
    4: { name: 'مملكة', unlock: 'تمساح النيل، الأسوار، فرسان الحراسة' }
  };
  var HUNT_SECONDS = 60;
  var BEAST_RESPAWN_MS = 3600000;
  var DESERT_BEASTS = 40;
  // هدف الغنائم الأسبوعي للتحالف
  var WEEKLY_LOOT_PER_MEMBER = 20000;
  var WEEKLY_REWARD_COINS = 25;
  // ⚱️ كنز النيل: فعالية الجمعة - غنائم مضاعفة ٢٤ ساعة + سفينة كنز خاصة
  var NILE_EVENT = { LOOT_MULT: 2, BARGE_SEED: 987654321, BARGE_PAL: 5 };

  // Chat word filter (store UGC policy). Masked with ★★★ on send and display.
  var BANNED_WORDS = [
    'كسخت', 'كسم', 'زب', 'عرص', 'شرموط', 'قحب', 'منيوك', 'خول', 'متناك', 'لبوة', 'عاهر',
    'ابن الكلب', 'ابن الشرموطة', 'ابن المتناكة', 'يا كلب', 'يا حيوان',
    'a7a', 'kos ', 'kosom', 'zby', 'sharmota', 'sharmout', 'manyak', 'manyak', 'khawal', 'kawad', 'ya kalb', 'ya hmar', 'metnak', '3ars', '2a7ba',
    'fuck', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'whore', 'slut', 'nigger', 'faggot', 'bastard', 'asshole'
  ];

  function filterText(t) {
    var out = String(t || '');
    BANNED_WORDS.forEach(function (w) {
      var re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      out = out.replace(re, '★★★');
    });
    return out;
  }

  var CHAT_TERMS = 'ممنوع الإهانة أو التحرش أو التهديد أو العنصرية أو المحتوى الجنسي أو السبام أو النصب في الدردشة. مخالفة الشروط تعرضك للحظر. تقدر تبلّغ عن أي رسالة أو تحظر أي لاعب.';

  // طريق الملك: beginner quest chain (one active objective at a time)
  var QUESTS = [
    { id: 'collect', text: 'جمّع أول حصاد من المنجم أو المزرعة', reward: { food: 100 } },
    { id: 'build', text: 'ابنِ ثكنة عشان تدرّب جيشك', reward: { gold: 150 } },
    { id: 'train', text: 'درّب ٣ جنود', reward: { food: 150 } },
    { id: 'raid', text: 'اغزُ أول مملكة من الخريطة', reward: { gold: 200 } },
    { id: 'star', text: 'اكسب نجمة على الأقل في غزوة', reward: { coins: 5 } },
    { id: 'hunt', text: 'اصطد أول وحش من خريطة الصحراء', reward: { gold: 250, coins: 5 } },
    { id: 'palace2', text: 'طوّر القصر للمستوى ٢', reward: { gold: 500, food: 500 } }
  ];

  // Grid: 16x16 village. Palace footprint 3x3 at center.
  var GRID = 16;

  var DATA = {
    BUILDINGS: BUILDINGS, TROOPS: TROOPS,
    MISSION_POOL: MISSION_POOL, DAILY_MISSIONS: DAILY_MISSIONS,
    QUESTS: QUESTS,
    BEASTS: BEASTS, HUNT_SECONDS: HUNT_SECONDS, BEAST_RESPAWN_MS: BEAST_RESPAWN_MS, DESERT_BEASTS: DESERT_BEASTS,
    WEEKLY_LOOT_PER_MEMBER: WEEKLY_LOOT_PER_MEMBER, WEEKLY_REWARD_COINS: WEEKLY_REWARD_COINS,
    NILE_EVENT: NILE_EVENT,
    BANNED_WORDS: BANNED_WORDS, filterText: filterText, CHAT_TERMS: CHAT_TERMS,
    GRID: GRID,
    START: { gold: 800, food: 600, coins: 20, wood: 400, stone: 300, ore: 100 },
    ELITE: ELITE, PALACE_TIERS: PALACE_TIERS, RES_KEYS: RES_KEYS, RES_NAMES: RES_NAMES, NODE_TYPES: NODE_TYPES,
    BASE_CAP: 1500,          // resource cap before storage buildings
    BASE_ARMY: 10,           // army space before camps
    COIN_PER_MINUTE: 1,      // speed-up cost: 1 coin per started 2 minutes remaining
    COIN_MINUTE_CHUNK: 2,
    LOOT_RATIO: 0.3,         // share of defender stored resources lootable at 100% destruction
    BATTLE_SECONDS: 90,
    MAX_LEVEL: 4,
    SHIELD_MS: 172800000,    // beginner protection: 48h
    STREAK: [                // بركة النيل - daily login reward, 7-day cycle
      { gold: 200 },
      { food: 200 },
      { gold: 300, food: 300 },
      { gold: 500 },
      { gold: 300, food: 500 },
      { gold: 800, food: 800 },
      { gold: 1000, coins: 5 }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else global.GhazwaData = DATA;
})(typeof window !== 'undefined' ? window : this);
