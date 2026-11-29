/* ممالك النيل - core engine: state, economy, timers, missions. No DOM. Node-testable. */
(function (global) {
  'use strict';
  function NOW() { return (typeof window !== 'undefined' && window.NKClock) ? window.NKClock.now() : Date.now(); }
  var DATA = (typeof module !== 'undefined') ? require('./data.js') : global.GhazwaData;
  var B = DATA.BUILDINGS, T = DATA.TROOPS;

  function now() { return NOW(); }
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function newGame(name) {
    var s = {
      v: 1, name: name || 'غازي',
      res: { gold: DATA.START.gold, food: DATA.START.food, wood: DATA.START.wood, stone: DATA.START.stone, ore: DATA.START.ore },
      coins: DATA.START.coins,
      buildings: [], nextBId: 1,
      troops: { soldier: 5, archer: 0, knight: 0, ram: 0, catapult: 0 },
      training: [],        // [{troop, count, readyAt}]
      missions: null,      // {day, items:[...]}
      bestStars: {},       // map entry id -> best star count
      createdAt: now(),    // beginner shield: new villages are protected for 48h
      stats: { gold_collected: 0, food_collected: 0, troops_trained: 0, buildings_done: 0, attacks: 0, stars_won: 0, gold_looted: 0, wins: 0 },
      lastTick: now()
    };
    // starter village: palace + one mine + one farm, ready
    addBuilding(s, 'palace', 6, 6, true);
    addBuilding(s, 'mine', 3, 3, true);
    addBuilding(s, 'farm', 11, 11, true);
    rollMissions(s, s.lastTick);
    return migrate(s);
  }

  function addBuilding(s, type, x, y, instant) {
    var b = { id: s.nextBId++, type: type, x: x, y: y, lvl: 1, startedAt: now(), readyAt: instant ? null : now() + B[type].levels[0].time * 1000, stored: 0 };
    s.buildings.push(b);
    if (instant) track(s, 'buildings_done', 1);
    return b;
  }

  function byId(s, id) { for (var i = 0; i < s.buildings.length; i++) if (s.buildings[i].id === id) return s.buildings[i]; return null; }
  function lvlOf(b) { return b.readyAt ? Math.max(1, b.lvl - 1) : b.lvl; } // while upgrading, old level applies
  function buildingReady(b) { return !b.readyAt; }
  function palaceLevel(s) { var p = s.buildings.filter(function (b) { return b.type === 'palace'; })[0]; return p ? lvlOf(p) : 1; }
  function maxLevelFor(s, type) { if (type === 'palace') return DATA.MAX_LEVEL; return palaceLevel(s); }

  function storageCap(s) {
    var cap = DATA.BASE_CAP;
    s.buildings.forEach(function (b) {
      if (b.type === 'storage' && buildingReady(b)) cap += B.storage.levels[lvlOf(b) - 1].cap;
    });
    return cap;
  }
  function armySpace(s) {
    var sp = DATA.BASE_ARMY;
    s.buildings.forEach(function (b) {
      if (b.type === 'camp' && buildingReady(b)) sp += B.camp.levels[lvlOf(b) - 1].space;
    });
    return sp;
  }
  function armyUsed(s) {
    var u = 0;
    for (var k in s.troops) u += s.troops[k] * T[k].space;
    return u;
  }
  function barracksSpeed(s) {
    var sp = 0;
    s.buildings.forEach(function (b) {
      if (b.type === 'barracks' && buildingReady(b)) sp = Math.max(sp, B.barracks.levels[lvlOf(b) - 1].speed);
    });
    return sp;
  }
  function hasBarracks(s) { return s.buildings.some(function (b) { return b.type === 'barracks' && buildingReady(b); }); }

  function footprintsOverlap(s, type, x, y, ignoreId) {
    var size = B[type].size;
    for (var i = 0; i < s.buildings.length; i++) {
      var b = s.buildings[i];
      if (ignoreId && b.id === ignoreId) continue;
      var bs = B[b.type].size;
      if (x < b.x + bs && x + size > b.x && y < b.y + bs && y + size > b.y) return true;
    }
    return false;
  }
  function canPlace(s, type, x, y) {
    var size = B[type].size;
    if (x < 0 || y < 0 || x + size > DATA.GRID || y + size > DATA.GRID) return false;
    if (B[type].unique && s.buildings.some(function (b) { return b.type === type; })) return false;
    return !footprintsOverlap(s, type, x, y);
  }
  function canAfford(s, cost) {
    if (!cost) return true;
    return DATA.RES_KEYS.every(function (k) { return !cost[k] || (s.res[k] || 0) >= cost[k]; });
  }
  function missingList(s, cost) {
    var out = [];
    if (!cost) return out;
    DATA.RES_KEYS.forEach(function (k) { var need = (cost[k] || 0) - (s.res[k] || 0); if (need > 0) out.push({ k: k, n: Math.ceil(need) }); });
    return out;
  }
  function pay(s, cost) {
    if (!canAfford(s, cost)) return false;
    if (cost) DATA.RES_KEYS.forEach(function (k) { s.res[k] = (s.res[k] || 0) - (cost[k] || 0); });
    return true;
  }

  function placeBuilding(s, type, x, y) {
    if (!B[type]) return { ok: false, err: 'مبنى غير معروف' };
    if (!canPlace(s, type, x, y)) return { ok: false, err: 'المكان مش فاضي' };
    if (!pay(s, B[type].levels[0].cost)) return { ok: false, err: 'الموارد مش كفاية' };
    var b = addBuilding(s, type, x, y, false);
    return { ok: true, building: b };
  }
  function startUpgrade(s, id) {
    var b = byId(s, id);
    if (!b || b.readyAt) return { ok: false, err: 'المبنى مشغول' };
    var max = Math.min(B[b.type].levels.length, maxLevelFor(s, b.type));
    if (b.lvl >= max) return { ok: false, err: b.lvl >= B[b.type].levels.length ? 'أعلى مستوى' : 'طوّر القصر الأول' };
    var lv = B[b.type].levels[b.lvl]; // next level config (index = target lvl)
    if (!pay(s, lv.cost)) return { ok: false, err: 'الموارد مش كفاية' };
    b.lvl += 1;
    b.startedAt = now();
    b.readyAt = now() + lv.time * 1000;
    return { ok: true };
  }
  function speedUpCost(readyAt, at) {
    var msLeft = Math.max(0, readyAt - at);
    var minutes = Math.ceil(msLeft / 60000);
    return Math.max(1, Math.ceil(minutes / DATA.COIN_MINUTE_CHUNK));
  }
  function speedUp(s, kind, id) {
    var t = now();
    var readyAt = null;
    if (kind === 'building') { var b = byId(s, id); if (!b || !b.readyAt) return { ok: false }; readyAt = b.readyAt; }
    else if (kind === 'training') { var q = s.training[id]; if (!q) return { ok: false }; readyAt = q.readyAt; }
    else return { ok: false };
    var cost = speedUpCost(readyAt, t);
    if (s.coins < cost) return { ok: false, err: 'الكوينز مش كفاية', cost: cost };
    s.coins -= cost;
    if (kind === 'building') byId(s, id).readyAt = t;
    else s.training[id].readyAt = t;
    tick(s, t);
    return { ok: true, cost: cost };
  }

  function collect(s, id) {
    var b = byId(s, id);
    if (!b || (b.type !== 'mine' && b.type !== 'farm') || !buildingReady(b)) return { ok: false };
    var lv = B[b.type].levels[b.lvl - 1];
    var amount = Math.floor(Math.min(b.stored, lv.store));
    if (amount <= 0) return { ok: false, err: 'فاضي' };
    b.stored -= amount;
    var cap = storageCap(s);
    var key = b.type === 'mine' ? 'gold' : 'food';
    var room = Math.max(0, cap - s.res[key]);
    var taken = Math.min(amount, room);
    s.res[key] += taken;
    track(s, key + '_collected', taken);
    return { ok: true, amount: taken, lost: amount - taken };
  }

  function train(s, troop, count) {
    if (!T[troop] || !hasBarracks(s)) return { ok: false, err: 'محتاج ثكنة' };
    count = Math.floor(count);
    if (count < 1) return { ok: false, err: 'العدد غلط' };
    var spaceLeft = armySpace(s) - armyUsed(s) - queuedSpace(s);
    if (T[troop].space * count > spaceLeft) return { ok: false, err: 'المعسكر مليان' };
    var costGold = (T[troop].cost.gold || 0) * count, costFood = (T[troop].cost.food || 0) * count;
    if (!pay(s, { gold: costGold, food: costFood })) return { ok: false, err: 'الموارد مش كفاية' };
    var spd = barracksSpeed(s) || 1;
    var t = now();
    var lastReady = s.training.length ? s.training[s.training.length - 1].readyAt : t;
    var start = Math.max(t, lastReady);
    var readyAt = start + Math.ceil(T[troop].time * count / spd) * 1000;
    s.training.push({ troop: troop, count: count, readyAt: readyAt });
    return { ok: true };
  }
  function queuedSpace(s) {
    var u = 0;
    s.training.forEach(function (q) { u += T[q.troop].space * q.count; });
    return u;
  }

  function track(s, metric, amount) {
    if (!amount) return;
    s.stats[metric] = (s.stats[metric] || 0) + amount;
    var wk = weekKey(NOW());
    if (!s.weekly || s.weekly.key !== wk) s.weekly = { key: wk, hunts: 0, wins: 0, loot: 0 };
    if (metric === 'beasts_killed') s.weekly.hunts += amount;
    else if (metric === 'wins') s.weekly.wins += amount;
    else if (metric === 'gold_looted') s.weekly.loot += amount;
    if (s.missions) s.missions.items.forEach(function (m) {
      if (m.metric === metric && !m.claimed) m.progress = Math.min(m.goal, m.progress + amount);
    });
  }
  function rollMissions(s, t) {
    var pool = DATA.MISSION_POOL.slice();
    var items = [];
    while (items.length < DATA.DAILY_MISSIONS && pool.length) {
      var i = Math.floor(Math.random() * pool.length);
      var m = pool.splice(i, 1)[0];
      items.push({ id: m.id, text: m.text, goal: m.goal, metric: m.metric, reward: m.reward, progress: 0, claimed: false });
    }
    s.missions = { day: dayKey(t), items: items };
  }
  function allMissionsBonus(s) {
    if (!s.missions || s.missions.bonus) return { ok: false };
    var all = s.missions.items.every(function (m) { return m.claimed; });
    if (!all) return { ok: false };
    s.missions.bonus = true; s.coins += 10; s.missionStreak = (s.missionStreak || 0) + 1;
    return { ok: true, reward: 10, streak: s.missionStreak };
  }
  function claimMission(s, id) {
    if (!s.missions) return { ok: false };
    for (var i = 0; i < s.missions.items.length; i++) {
      var m = s.missions.items[i];
      if (m.id === id && !m.claimed && m.progress >= m.goal) {
        m.claimed = true;
        s.coins += m.reward;
        return { ok: true, reward: m.reward };
      }
    }
    return { ok: false, err: 'لسه ما خلصتش' };
  }

  function tick(s, t) {
    t = t || now();
    var dt = Math.max(0, (t - s.lastTick) / 1000);
    // finish constructions/upgrades
    s.buildings.forEach(function (b) {
      if (b.readyAt && t >= b.readyAt) { b.readyAt = null; track(s, 'buildings_done', 1); }
    });
    // production accumulation (per minute rates)
    s.buildings.forEach(function (b) {
      if ((b.type === 'mine' || b.type === 'farm') && buildingReady(b)) {
        var lv = B[b.type].levels[b.lvl - 1];
        b.stored = Math.min(lv.store, (b.stored || 0) + lv.rate * dt / 60);
      }
    });
    // finish training queue
    for (var i = s.training.length - 1; i >= 0; i--) {
      if (t >= s.training[i].readyAt) {
        var q = s.training[i];
        s.troops[q.troop] += q.count;
        track(s, 'troops_trained', q.count);
        s.training.splice(i, 1);
      }
    }
    // new day -> new missions
    if (!s.missions || s.missions.day !== dayKey(t)) rollMissions(s, t);
    genDesert(s, t);
    resolveHunts(s, t);
    s.lastTick = t;
    return s;
  }

  // fill fields that may be missing in older/cloud saves (RTDB drops empty arrays/objects)
  function migrate(s) {
    if (!s || typeof s !== 'object') return s;
    if (!Array.isArray(s.buildings)) s.buildings = [];
    if (typeof s.nextBId !== 'number') s.nextBId = s.buildings.reduce(function (a, b) { return Math.max(a, b.id || 0); }, 0) + 1;
    if (!s.troops || typeof s.troops !== 'object') s.troops = {};
    Object.keys(DATA.TROOPS).forEach(function (k) { s.troops[k] = s.troops[k] || 0; });
    if (!Array.isArray(s.training)) s.training = [];
    if (!s.res || typeof s.res !== 'object') s.res = { gold: DATA.START.gold, food: DATA.START.food };
    ['wood', 'stone', 'ore'].forEach(function (k) { if (typeof s.res[k] !== 'number') s.res[k] = DATA.START[k]; });
    if (!s.unit || typeof s.unit.x !== 'number') s.unit = { x: 1290, y: 960 };
    if (typeof s.coins !== 'number') s.coins = DATA.START.coins;
    if (!s.bestStars || typeof s.bestStars !== 'object') s.bestStars = {};
    if (!s.stats || typeof s.stats !== 'object') s.stats = {};
    if (!s.streak || typeof s.streak !== 'object') s.streak = { count: 0, last: null, claimed: null };
    if (!s.quest || typeof s.quest !== 'object') s.quest = { idx: 0 };
    if (typeof s.quest.idx !== 'number') s.quest.idx = 0;
    if (!Array.isArray(s.hunts)) s.hunts = [];
    if (typeof s.lastTick !== 'number') s.lastTick = now();
    return s;
  }

  // بركة النيل: daily login streak, 7-day reward cycle
  function streakInfo(s, nowTs) {
    var today = dayKey(nowTs);
    var st = s.streak || { count: 0, last: null, claimed: null };
    if (st.claimed === today) return { claimable: false, day: ((Math.max(1, st.count) - 1) % 7) + 1 };
    var yest = dayKey(nowTs - 86400000);
    var count = (st.last === yest) ? (st.count || 0) + 1 : 1;
    var day = ((count - 1) % 7) + 1;
    return { claimable: true, day: day, count: count, reward: DATA.STREAK[day - 1] };
  }

  function claimStreak(s, nowTs) {
    var info = streakInfo(s, nowTs);
    if (!info.claimable) return null;
    var r = info.reward;
    s.res.gold += r.gold || 0;
    s.res.food += r.food || 0;
    if (r.coins) s.coins += r.coins;
    var today = dayKey(nowTs);
    s.streak = { count: info.count, last: today, claimed: today };
    return info;
  }

  // طريق الملك: beginner quest chain
  function questReady(s, idx) {
    var q = DATA.QUESTS[idx];
    if (!q) return false;
    switch (q.id) {
      case 'collect': return ((s.stats.gold_collected || 0) + (s.stats.food_collected || 0)) > 0;
      case 'build': return hasBarracks(s);
      case 'train': return (s.stats.troops_trained || 0) >= 3;
      case 'raid': return (s.stats.attacks || 0) >= 1;
      case 'star': return (s.stats.stars_won || 0) >= 1;
      case 'hunt': return (s.stats.beasts_killed || 0) >= 1;
      case 'palace2': return palaceLevel(s) >= 2;
    }
    return false;
  }

  function questStatus(s) {
    var idx = s.quest && typeof s.quest.idx === 'number' ? s.quest.idx : 0;
    if (idx >= DATA.QUESTS.length) return { allDone: true };
    return { allDone: false, idx: idx, quest: DATA.QUESTS[idx], ready: questReady(s, idx), total: DATA.QUESTS.length };
  }

  function claimQuest(s) {
    var st = questStatus(s);
    if (st.allDone || !st.ready) return null;
    var r = st.quest.reward;
    s.res.gold += r.gold || 0;
    s.res.food += r.food || 0;
    if (r.coins) s.coins += r.coins;
    s.quest.idx = st.idx + 1;
    return { quest: st.quest, idx: st.idx, last: s.quest.idx >= DATA.QUESTS.length };
  }

  // ⚱️ كنز النيل: every Friday (local time), 24h
  function nileEventActive(ts) { return new Date(ts).getDay() === 5; }
  function nileEventEndsAt(ts) {
    var d = new Date(ts);
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  }

  // ISO-style week key (YYYY-Www) for alliance weekly goals
  function weekKey(ts) {
    var d = new Date(ts);
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = (t.getUTCDay() + 6) % 7; // Monday = 0
    t.setUTCDate(t.getUTCDate() - day + 3); // Thursday of this week
    var first = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
    var fday = (first.getUTCDay() + 6) % 7;
    first.setUTCDate(first.getUTCDate() - fday + 3);
    var week = 1 + Math.round((t - first) / (7 * 86400000));
    return t.getUTCFullYear() + '-W' + (week < 10 ? '0' : '') + week;
  }

  function weeklyGoal(memberCount) {
    return DATA.WEEKLY_LOOT_PER_MEMBER * Math.max(1, memberCount || 1);
  }

  // ---------- desert hunts ----------
  var HUNTER_TYPES = ['soldier', 'archer', 'knight'];
  function unitPower(t) { var d = DATA.TROOPS[t]; return d.hp + d.dps * 5; }

  function genDesert(s, nowTs) {
    var day = dayKey(nowTs);
    if (s.desert && s.desert.v === 3 && s.desert.day === day && Array.isArray(s.desert.beasts)) return;
    var W = 2400, H = 1800;
    var types = ['scorpion', 'scorpion', 'scorpion', 'hyena', 'hyena', 'cobra', 'cobra', 'crocodile'];
    var beasts = [];
    function farFromCenter(x, y) { return Math.abs(x - W / 2) > 200 || Math.abs(y - H / 2) > 150; }
    for (var i = 0; i < DATA.DESERT_BEASTS; i++) {
      var x, y, t = 0;
      do { x = 90 + Math.floor(Math.random() * (W - 180)); y = 90 + Math.floor(Math.random() * (H - 180)); t++; } while (!farFromCenter(x, y) && t < 20);
      var ty = types[Math.floor(Math.random() * types.length)];
      // crocodiles live near the Nile (east side)
      if (ty === 'crocodile') { x = 1500 + Math.floor(Math.random() * 500); }
      beasts.push({ id: 'b' + i, type: ty, x: x, y: y, deadUntil: 0, elite: Math.random() < 0.18 });
    }
    var chests = [];
    for (var j = 0; j < 12; j++) {
      chests.push({ id: 'c' + j, x: 100 + Math.floor(Math.random() * (W - 200)), y: 100 + Math.floor(Math.random() * (H - 200)), gold: 60 + Math.floor(Math.random() * 90), food: 60 + Math.floor(Math.random() * 90), nextAt: 0 });
    }
    s.desert = { v: 3, day: day, beasts: beasts, chests: chests };
  }

  function beastStats(b) {
    var c = DATA.BEASTS[b.type], el = !!b.elite, E2 = DATA.ELITE;
    return {
      power: Math.round(c.power * (el ? E2.powerMult : 1)),
      food: Math.round((c.reward.food || 0) * (el ? E2.rewardMult : 1)),
      coins: (c.reward.coins || 0) + (el ? E2.coinsBonus : 0),
      minPal: Math.min(DATA.MAX_LEVEL, c.minPal + (el ? 1 : 0)), elite: el
    };
  }
  function huntPreview(s, b) {
    var st = beastStats(b), power = 0, n = 0;
    HUNTER_TYPES.forEach(function (t) { var c = s.troops[t] || 0; power += c * unitPower(t); n += c; });
    var pal = palaceLevel(s);
    return { need: st.power, have: power, hunters: n, minPal: st.minPal, locked: pal < st.minPal, canWin: power >= st.power, stats: st };
  }
  function sendHunt(s, beastId, nowTs) {
    genDesert(s, nowTs);
    var b = null;
    s.desert.beasts.forEach(function (x) { if (x.id === beastId) b = x; });
    if (!b) return { ok: false, err: 'الوحش مش موجود' };
    if (b.deadUntil > nowTs) return { ok: false, err: 'الوحش ده اتصاد، هيرجع تاني' };
    var bs = beastStats(b);
    if (palaceLevel(s) < bs.minPal) return { ok: false, err: 'محتاج قصر مستوى ' + bs.minPal + ' عشان تصطاد ده (' + DATA.PALACE_TIERS[bs.minPal].name + ')' };
    var need = bs.power;
    var squad = { soldier: 0, archer: 0, knight: 0 };
    var power = 0;
    while (power < need) {
      var picked = null;
      for (var i = 0; i < HUNTER_TYPES.length; i++) {
        var t = HUNTER_TYPES[i];
        if (s.troops[t] > squad[t]) { picked = t; break; }
      }
      if (!picked) break;
      squad[picked]++;
      power += unitPower(picked);
    }
    if (power === 0) return { ok: false, err: 'مفيش صيادين، درّب جنود الأول' };
    HUNTER_TYPES.forEach(function (t) { s.troops[t] -= squad[t]; });
    s.hunts.push({ beastId: b.id, squad: squad, power: power, returnAt: nowTs + DATA.HUNT_SECONDS * 1000 });
    return { ok: true, power: power, need: need };
  }

  // called from tick(): resolve finished hunts
  function resolveHunts(s, t) {
    for (var i = s.hunts.length - 1; i >= 0; i--) {
      var h = s.hunts[i];
      if (h.returnAt > t) continue;
      s.hunts.splice(i, 1);
      var b = null;
      if (s.desert && s.desert.beasts) s.desert.beasts.forEach(function (x) { if (x.id === h.beastId) b = x; });
      var bst = b ? beastStats(b) : null, success = b && h.power >= bst.power;
      var squad = h.squad;
      if (success) {
        var r = { food: bst.food, coins: bst.coins };
        s.res.food += r.food || 0;
        if (r.coins) s.coins += r.coins;
        track(s, 'beasts_killed', 1);
        b.deadUntil = t + DATA.BEAST_RESPAWN_MS;
        // light losses on a close call
        var lost = 0;
        if (h.power < bst.power * 1.5 && squad.soldier > 0) { squad.soldier -= 1; lost = 1; }
        s.lastHunt = { ok: true, beast: DATA.BEASTS[b.type].name, food: r.food || 0, coins: r.coins || 0, lost: lost, ts: t };
      } else {
        // failed hunt: lose one hunter
        if (squad.soldier > 0) squad.soldier -= 1;
        else if (squad.archer > 0) squad.archer -= 1;
        else if (squad.knight > 0) squad.knight -= 1;
        s.lastHunt = { ok: false, beast: b ? DATA.BEASTS[b.type].name : 'الوحش', ts: t };
      }
      HUNTER_TYPES.forEach(function (tt) { s.troops[tt] += squad[tt]; });
    }
  }


  // ---------- map gathering: trees, stone rocks, ore veins ----------
  function genNodes(s) {
    if (s.nodes && s.nodes.v === 1 && Array.isArray(s.nodes.list)) return;
    var seed = 424242;
    function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
    var W = 2400, H = 1800, list = [], id = 0;
    function cluster(type, centers, per, spread, xr) {
      for (var c = 0; c < centers; c++) {
        var cx = xr ? xr[0] + rnd() * (xr[1] - xr[0]) : 140 + rnd() * (W - 280), cy = 140 + rnd() * (H - 280);
        for (var k = 0; k < per[0] + Math.floor(rnd() * (per[1] - per[0] + 1)); k++) {
          var x = Math.max(60, Math.min(W - 60, cx + (rnd() - .5) * spread)), y = Math.max(60, Math.min(H - 60, cy + (rnd() - .5) * spread * .7));
          if (Math.abs(x - W / 2) < 190 && Math.abs(y - H / 2) < 150) continue;
          list.push({ id: 'n' + (id++), type: type, x: Math.round(x), y: Math.round(y), nextAt: 0 });
        }
      }
    }
    cluster('tree', 11, [3, 5], 200);
    cluster('stone', 8, [2, 3], 150);
    cluster('ore', 5, [2, 3], 120, [100, 900]);
    s.nodes = { v: 1, list: list };
  }
  function gatherNode(s, id, t) {
    genNodes(s);
    var n = null;
    s.nodes.list.forEach(function (x) { if (x.id === id) n = x; });
    if (!n) return { ok: false, err: 'مش موجود' };
    if (n.nextAt > t) return { ok: false, err: 'اتجمّع، هيرجع بعد شوية' };
    var cfg = DATA.NODE_TYPES[n.type];
    var mult = 1 + 0.25 * (palaceLevel(s) - 1);
    var amt = Math.round((cfg.min + Math.random() * (cfg.max - cfg.min)) * mult);
    var cap = storageCap(s);
    s.res[cfg.res] = Math.min(Math.max(cap, s.res[cfg.res] || 0), (s.res[cfg.res] || 0) + amt);
    n.nextAt = t + cfg.respawn;
    track(s, cfg.res + '_gathered', amt);
    return { ok: true, res: cfg.res, amount: amt };
  }

  var api = {
    newGame: newGame, tick: tick, dayKey: dayKey, migrate: migrate,
    streakInfo: streakInfo, claimStreak: claimStreak,
    questStatus: questStatus, claimQuest: claimQuest, questReady: questReady,
    nileEventActive: nileEventActive, nileEventEndsAt: nileEventEndsAt,
    weekKey: weekKey, weeklyGoal: weeklyGoal,
    genDesert: genDesert, beastStats: beastStats, huntPreview: huntPreview, sendHunt: sendHunt, resolveHunts: resolveHunts,
    placeBuilding: placeBuilding, startUpgrade: startUpgrade, speedUp: speedUp, speedUpCost: speedUpCost,
    collect: collect, train: train, track: track, claimMission: claimMission, allMissionsBonus: allMissionsBonus,
    storageCap: storageCap, armySpace: armySpace, armyUsed: armyUsed, queuedSpace: queuedSpace,
    palaceLevel: palaceLevel, maxLevelFor: maxLevelFor, canPlace: canPlace, canAfford: canAfford, missingList: missingList, genNodes: genNodes, gatherNode: gatherNode,
    hasBarracks: hasBarracks, buildingReady: buildingReady, byId: byId, lvlOf: lvlOf
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.GhazwaEngine = api;
})(typeof window !== 'undefined' ? window : this);
