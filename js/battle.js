/* ممالك النيل - battle simulator. Deterministic given seed; produces replayable frames. No DOM. */
(function (global) {
  'use strict';
  var DATA = (typeof module !== 'undefined') ? require('./data.js') : global.GhazwaData;
  var B = DATA.BUILDINGS, T = DATA.TROOPS;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function distToRect(px, py, rx, ry, size) {
    var dx = Math.max(rx - px, 0, px - (rx + size));
    var dy = Math.max(ry - py, 0, py - (ry + size));
    return Math.sqrt(dx * dx + dy * dy);
  }

  // ---- strategy tables ----
  // damage multiplier of an attacker troop against a building type
  var VS_BUILDING = {
    soldier:  { wall: 0.5, tower: 0.7 },
    archer:   { wall: 0.4, tower: 0.7 },
    knight:   { wall: 0.7, tower: 1.0 },
    ram:      { wall: 2.2, tower: 1.5, palace: 1.3 },
    catapult: { wall: 1.8, tower: 1.8, palace: 1.2 }
  };
  // damage multiplier against enemy (garrison) units: counters
  var VS_UNIT = {
    soldier:  { knight: 1.5, archer: 0.9, soldier: 1.0, ram: 1.2, catapult: 1.2 },
    archer:   { soldier: 1.4, knight: 0.7, archer: 1.0, ram: 0.6, catapult: 1.0 },
    knight:   { archer: 1.6, soldier: 0.75, knight: 1.0, catapult: 1.5, ram: 0.8 },
    ram:      { soldier: 0.3, archer: 0.3, knight: 0.3 },
    catapult: { soldier: 0.5, archer: 0.5, knight: 0.4 }
  };
  // how much each troop "wants" a building type (distance bonus, in grid cells)
  var PRIORITY = {
    soldier:  { tower: -1 },
    archer:   { mine: 2, farm: 2, storage: 2, tower: -2 },
    knight:   { barracks: 3, camp: 3, tower: 1 },
    ram:      { wall: 5, tower: 4, palace: 1 },
    catapult: { tower: 6, wall: 3, palace: 1 }
  };
  var SIEGE = { ram: 1, catapult: 1 };

  // defenders' troops come from the village's buildings (same rule for AI and real players)
  function garrisonFor(defBuildings) {
    var n = { soldier: 0, archer: 0, knight: 0 }, palace = null;
    defBuildings.forEach(function (b) {
      var lv = b.lvl || 1;
      if (b.type === 'palace') { palace = b; n.soldier += Math.max(0, lv - 1) * 2; if (lv >= 4) n.knight += 1; }
      if (b.type === 'barracks') n.soldier += lv * 2;
      if (b.type === 'camp') n.archer += lv * 2;
    });
    var list = [], i, k, order = ['soldier', 'archer', 'knight'];
    var cx = palace ? palace.x + 1 : 8, cy = palace ? palace.y + 1 : 8, idx = 0;
    order.forEach(function (t) {
      for (i = 0; i < Math.min(n[t], 8); i++) {
        var ang = idx * 2.4, rad = 1.6 + (idx % 4) * 0.5;
        list.push({ troop: t, x: Math.max(0.5, Math.min(DATA.GRID - 0.5, cx + Math.cos(ang) * rad)), y: Math.max(0.5, Math.min(DATA.GRID - 0.5, cy + Math.sin(ang) * rad)) });
        idx++;
      }
    });
    return list;
  }

  function power(units) { // rough strength number for previews
    var p = 0;
    units.forEach(function (u) { var t = T[u.troop]; p += Math.sqrt(t.hp * t.dps) * (SIEGE[u.troop] ? 1.0 : 1); });
    return Math.round(p);
  }

  // defBuildings: [{type,x,y,lvl}]  deploy: [{troop,x,y}]  lootPool: {gold,food}
  function simulate(defBuildings, deploy, lootPool, seed) {
    var rnd = mulberry32(seed >>> 0);
    var buildings = defBuildings.map(function (b, i) {
      var lv = B[b.type].levels[(b.lvl || 1) - 1];
      return { i: i, type: b.type, x: b.x, y: b.y, size: B[b.type].size, hp: lv.hp, maxHp: lv.hp, alive: true, dps: lv.dps || 0, range: lv.range || 0 };
    });
    var totalHp = buildings.reduce(function (a, b) { return a + b.maxHp; }, 0);
    var troops = deploy.map(function (d, i) {
      return { i: i, troop: d.troop, x: d.x, y: d.y, hp: T[d.troop].hp, alive: true, jitter: rnd() * 0.5 };
    });
    var gar = garrisonFor(defBuildings).map(function (g, i) {
      return { i: i, troop: g.troop, x: g.x, y: g.y, hp: T[g.troop].hp, alive: true };
    });
    var sentByType = {}, dmgBy = {}, lostBy = {}, garKilled = 0;
    deploy.forEach(function (d) { sentByType[d.troop] = (sentByType[d.troop] || 0) + 1; });

    function moveTo(u, tx, ty, speed) {
      var dx = tx - u.x, dy = ty - u.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      u.x += (dx / len) * speed; u.y += (dy / len) * speed;
    }
    var dt = 0.25, frames = [], events = [];
    var t = 0, ticks = Math.floor(DATA.BATTLE_SECONDS / dt);
    for (var k = 0; k <= ticks; k++) {
      // attackers act
      for (var i = 0; i < troops.length; i++) {
        var tr = troops[i];
        if (!tr.alive) continue;
        var cfg = T[tr.troop], vsU = VS_UNIT[tr.troop] || {}, vsB = VS_BUILDING[tr.troop] || {}, pri = PRIORITY[tr.troop] || {};
        // 1) non-siege fight nearby garrison first
        if (!SIEGE[tr.troop]) {
          var ge = null, gd = 1e9;
          for (var g = 0; g < gar.length; g++) {
            if (!gar[g].alive) continue;
            var dd = Math.sqrt((gar[g].x - tr.x) * (gar[g].x - tr.x) + (gar[g].y - tr.y) * (gar[g].y - tr.y));
            if (dd < gd) { gd = dd; ge = gar[g]; }
          }
          if (ge && gd <= cfg.range + 3.5) {
            if (gd <= cfg.range + 0.4) {
              var dmg = cfg.dps * dt * (vsU[ge.troop] || 1);
              ge.hp -= dmg; dmgBy[tr.troop] = (dmgBy[tr.troop] || 0) + dmg;
              if (ge.hp <= 0) { ge.alive = false; garKilled++; }
            } else moveTo(tr, ge.x, ge.y, cfg.speed * dt);
            continue;
          }
        }
        // 2) buildings by priority score
        var best = null, bestS = 1e9;
        for (var j = 0; j < buildings.length; j++) {
          var b = buildings[j];
          if (!b.alive) continue;
          var sc = distToRect(tr.x, tr.y, b.x, b.y, b.size) + tr.jitter - (pri[b.type] || 0);
          if (sc < bestS) { bestS = sc; best = b; }
        }
        if (!best) break;
        var realD = distToRect(tr.x, tr.y, best.x, best.y, best.size);
        if (realD <= cfg.range) {
          var dm = cfg.dps * dt * (vsB[best.type] || 1);
          best.hp -= dm; dmgBy[tr.troop] = (dmgBy[tr.troop] || 0) + dm;
          if (best.hp <= 0 && best.alive) {
            best.hp = 0; best.alive = false;
            events.push({ t: Math.round(t), kind: 'destroyed', building: best.i, type: best.type });
          }
        } else moveTo(tr, best.x + best.size / 2, best.y + best.size / 2, cfg.speed * dt);
      }
      // garrison acts: hit nearest attacker in range, else chase one that is close
      for (var g2 = 0; g2 < gar.length; g2++) {
        var gu = gar[g2];
        if (!gu.alive) continue;
        var gc = T[gu.troop], vs2 = VS_UNIT[gu.troop] || {};
        var tg = null, tdd = 1e9;
        for (var i3 = 0; i3 < troops.length; i3++) {
          if (!troops[i3].alive) continue;
          var d3 = Math.sqrt((troops[i3].x - gu.x) * (troops[i3].x - gu.x) + (troops[i3].y - gu.y) * (troops[i3].y - gu.y));
          if (d3 < tdd) { tdd = d3; tg = troops[i3]; }
        }
        if (!tg || tdd > gc.range + 4.5) continue;
        if (tdd <= gc.range + 0.4) {
          tg.hp -= gc.dps * dt * (vs2[tg.troop] || 1);
          if (tg.hp <= 0 && tg.alive) { tg.alive = false; lostBy[tg.troop] = (lostBy[tg.troop] || 0) + 1; events.push({ t: Math.round(t), kind: 'troopDown', troop: tg.i }); }
        } else moveTo(gu, tg.x, tg.y, gc.speed * dt * 0.9);
      }
      // towers act
      for (var j2 = 0; j2 < buildings.length; j2++) {
        var bt = buildings[j2];
        if (!bt.alive || !bt.dps) continue;
        var tcx = bt.x + bt.size / 2, tcy = bt.y + bt.size / 2;
        var tgt = null, td = 1e9;
        for (var i2 = 0; i2 < troops.length; i2++) {
          var tr2 = troops[i2];
          if (!tr2.alive) continue;
          var d2 = Math.sqrt((tr2.x - tcx) * (tr2.x - tcx) + (tr2.y - tcy) * (tr2.y - tcy));
          if (d2 <= bt.range && d2 < td) { td = d2; tgt = tr2; }
        }
        if (tgt) {
          tgt.hp -= bt.dps * dt;
          if (tgt.hp <= 0 && tgt.alive) { tgt.alive = false; lostBy[tgt.troop] = (lostBy[tgt.troop] || 0) + 1; events.push({ t: Math.round(t), kind: 'troopDown', troop: tgt.i }); }
        }
      }
      if (k % 4 === 0) {
        frames.push({
          t: Math.round(t),
          troops: troops.map(function (tr) { return [Math.round(tr.x * 10) / 10, Math.round(tr.y * 10) / 10, tr.alive ? 1 : 0]; }),
          def: gar.map(function (u) { return [Math.round(u.x * 10) / 10, Math.round(u.y * 10) / 10, u.alive ? 1 : 0]; }),
          bhp: buildings.map(function (b) { return Math.max(0, Math.round(b.hp)); })
        });
      }
      var anyTroop = troops.some(function (tr) { return tr.alive; });
      var anyBuilding = buildings.some(function (b) { return b.alive; });
      if (!anyTroop || !anyBuilding) break;
      t += dt;
    }

    var hpLeft = buildings.reduce(function (a, b) { return a + Math.max(0, b.hp); }, 0);
    var pct = totalHp ? Math.round(100 * (1 - hpLeft / totalHp)) : 100;
    var palaceDown = buildings.some(function (b) { return b.type === 'palace' && !b.alive; });
    var stars = (pct >= 50 ? 1 : 0) + (palaceDown ? 1 : 0) + (pct >= 100 ? 1 : 0);
    var lootGold = Math.round((lootPool.gold || 0) * DATA.LOOT_RATIO * pct / 100);
    var lootFood = Math.round((lootPool.food || 0) * DATA.LOOT_RATIO * pct / 100);
    var survivors = {};
    troops.forEach(function (tr) { if (tr.alive) survivors[tr.troop] = (survivors[tr.troop] || 0) + 1; });
    var destroyed = {};
    buildings.forEach(function (b) { if (!b.alive) destroyed[b.type] = (destroyed[b.type] || 0) + 1; });
    var mvp = null, mv = 0;
    Object.keys(dmgBy).forEach(function (k2) { if (dmgBy[k2] > mv) { mv = dmgBy[k2]; mvp = k2; } });

    return {
      seed: seed, frames: frames, events: events,
      buildings: defBuildings, sent: sentByType, garrison: gar.map(function (u) { return { troop: u.troop }; }),
      result: {
        pct: pct, stars: stars,
        loot: { gold: lootGold, food: lootFood },
        palaceDown: palaceDown,
        survivors: survivors, lost: lostBy, destroyed: destroyed, garrisonKilled: garKilled, garrisonTotal: gar.length,
        damageBy: dmgBy, mvp: mvp,
        seconds: Math.round(t)
      }
    };
  }

  var api = { simulate: simulate, mulberry32: mulberry32, garrisonFor: garrisonFor, power: power, VS_UNIT: VS_UNIT, VS_BUILDING: VS_BUILDING, PRIORITY: PRIORITY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.GhazwaBattle = api;
})(typeof window !== 'undefined' ? window : this);
