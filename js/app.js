/* ممالك النيل - UI controller. */
(function () {
  'use strict';
  var D = window.GhazwaData, E = window.GhazwaEngine, BT = window.GhazwaBattle, AI = window.GhazwaAI;
  var $ = function (id) { return document.getElementById(id); };
  var SAVE_KEY = 'ghazwa-save-v1';
  var MAP_SEED = 20261127;

  var state = null;
  var tab = 'village';
  var placing = null; // building type being placed
  var battle = null;  // active battle replay

  // ---------- helpers ----------
  function fmt(n) { n = Math.floor(n); return n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : '' + n; }
  function fmtTime(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(s / 60), h = Math.floor(m / 60);
    if (h > 0) return h + ':' + ('' + (m % 60)).padStart(2, '0');
    return m + ':' + ('' + (s % 60)).padStart(2, '0');
  }
  function costText(cost) {
    if (!cost) return 'مجاني';
    var parts = [];
    if (cost.gold) parts.push('🪙' + fmt(cost.gold));
    if (cost.food) parts.push('🌾' + fmt(cost.food));
    return parts.join(' ');
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toast._h);
    toast._h = setTimeout(function () { t.classList.add('hidden'); }, 2200);
  }
  var NET = window.GhazwaNet;
  var SFX = window.GhazwaSfx || { click: function () {}, build: function () {}, collect: function () {}, train: function () {}, war: function () {}, hit: function () {}, win: function () {}, lose: function () {} };
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.btn')) SFX.click();
  });

  function save() {
    if (!state) return;
    if (NET && NET.isReady() && !NET.isAnonymous()) state.cloudUid = NET.getUid();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
    if (NET && NET.isReady()) { NET.sync(state, D, E); NET.saveFull(state); NET.publishProfile(state.name, E.palaceLevel(state)); }
  }
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.name) {
          state = E.migrate(parsed);
          return true;
        }
      }
    } catch (e) {}
    return false;
  }
  function err(res) { if (res && res.err) toast(res.err); return res; }

  // ---------- modal ----------
  function openModal(html) {
    $('modal').innerHTML = html;
    $('modal-backdrop').classList.remove('hidden');
  }
  function closeModal() { $('modal-backdrop').classList.add('hidden'); }
  $('modal-backdrop').addEventListener('click', function (e) {
    if (e.target === $('modal-backdrop')) closeModal();
  });

  // ---------- HUD ----------
  function renderHud() {
    $('res-gold').textContent = fmt(state.res.gold) + '/' + fmt(E.storageCap(state));
    $('res-food').textContent = fmt(state.res.food);
    $('res-coins').textContent = state.coins;
  }

  // ---------- village ----------
  function renderQuestCard() {
    var host = $('screen-village');
    var card = $('quest-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'quest-card';
      host.insertBefore(card, host.firstChild);
    }
    var st = E.questStatus(state);
    if (st.allDone) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    var r = st.quest.reward;
    var parts = [];
    if (r.gold) parts.push('🪙' + r.gold);
    if (r.food) parts.push('🌾' + r.food);
    if (r.coins) parts.push('💎' + r.coins);
    card.innerHTML = '<div class="q-head">📜 طريق الملك · مهمة ' + (st.idx + 1) + ' من ' + st.total + '</div>' +
      '<div class="q-text">' + st.quest.text + '</div>' +
      '<div class="q-row"><span class="muted">المكافأة: ' + parts.join(' · ') + '</span>' +
      (st.ready ? '<button class="btn btn-small btn-gold" id="q-claim">استلم ✔</button>' : '') + '</div>';
    if (st.ready) {
      card.classList.add('q-ready');
      $('q-claim').addEventListener('click', function () {
        var done = E.claimQuest(state);
        if (!done) return;
        SFX.win(); save();
        if (done.last) {
          openModal('<h3 style="text-align:center">🏆 قائد النيل</h3>' +
            '<p class="result-line">كمّلت طريق الملك كله! بقيت قائد حقيقي لمملكتك 👑</p>' +
            '<div class="modal-actions"><button class="btn btn-gold" id="m-ok">يلا نحكم!</button></div>');
          $('m-ok').addEventListener('click', closeModal);
        } else {
          toast('مهمة كاملة! المكافأة وصلت 🎁');
        }
        renderAll();
      });
    } else {
      card.classList.remove('q-ready');
    }
  }

  function renderEventBanner() {
    var host = $('screen-village');
    if (!host) return;
    var b = $('event-banner');
    if (!E.nileEventActive(Date.now())) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('div');
      b.id = 'event-banner';
      b.className = 'card';
      b.style.cssText = 'background:linear-gradient(135deg,#d4a017,#f0c040);color:#3a2a00;text-align:center;font-weight:bold;border:2px solid #8a6a00';
      host.insertBefore(b, host.firstChild);
    }
    b.innerHTML = '⚱️ كنز النيل! الغنائم مضاعفة ×' + D.NILE_EVENT.LOOT_MULT + ' — ينتهي بعد ' + fmtTime(E.nileEventEndsAt(Date.now()) - Date.now()) + ' ⏳';
  }

  function renderVillage() {
    renderEventBanner();
    renderQuestCard();
    var grid = $('village-grid');
    grid.innerHTML = '';
    grid.classList.toggle('wall-mode', placing === 'wall');
    // cells
    for (var y = 0; y < D.GRID; y++) for (var x = 0; x < D.GRID; x++) {
      var c = document.createElement('div');
      c.className = 'cell';
      c.dataset.x = x; c.dataset.y = y;
      if (placing) {
        c.classList.add(E.canPlace(state, placing, x, y) ? 'place-ok' : 'place-no');
      }
      grid.appendChild(c);
    }
    // buildings
    var nowT = Date.now();
    state.buildings.forEach(function (b) {
      var cfg = D.BUILDINGS[b.type];
      var el = document.createElement('div');
      el.className = 'bld b-size' + cfg.size + (b.readyAt ? ' working' : '');
      el.style.gridColumn = (b.x + 1) + ' / span ' + cfg.size;
      el.style.gridRow = (b.y + 1) + ' / span ' + cfg.size;
      var lvl = E.lvlOf(b);
      var ART = { palace: 1, mine: 1, farm: 1, storage: 1, barracks: 1, camp: 1, tower: 1, wall: 1 };
      var html = ART[b.type]
        ? '<img class="b-img" src="assets/bld-' + b.type + '.png" alt="">'
        : '<span class="b-emoji">' + cfg.emoji + '</span>';
      if (ART[b.type]) el.classList.add('has-art');
      if (b.readyAt) {
        html += '<span class="b-timer">' + fmtTime(b.readyAt - nowT) + '</span>';
      } else if ((b.type === 'mine' || b.type === 'farm') && (b.stored || 0) >= 1) {
        html += '<span class="b-collect">' + (b.type === 'mine' ? '🪙' : '🌾') + '</span>';
      }
      el.innerHTML = html;
      el.title = cfg.name + ' ' + lvl;
      el.addEventListener('click', function () { if (!placing) buildingModal(b.id); });
      grid.appendChild(el);
    });
  }

  // grid click for placement
  $('village-grid').addEventListener('click', function (e) {
    if (!placing) return;
    var cell = e.target.closest('.cell');
    if (!cell) return;
    var x = +cell.dataset.x, y = +cell.dataset.y;
    var res = E.placeBuilding(state, placing, x, y);
    if (res.ok) SFX.build();
    if (!res.ok) { err(res); return; }
    if (placing === 'wall') {
      toast('سور اتبنى 🧱 اسحب أو اضغط لسور تاني');
      save(); renderAll();
      return;
    }
    toast(D.BUILDINGS[placing].name + ' قيد البناء 🔨');
    placing = null;
    $('placement-banner').classList.add('hidden');
    save(); renderAll();
  });

  // drag placement for walls: hold and sweep across cells
  var wallDrag = false;
  $('village-grid').addEventListener('pointerdown', function (e) {
    if (placing !== 'wall') return;
    wallDrag = true;
    try { $('village-grid').setPointerCapture(e.pointerId); } catch (err) {}
  });
  $('village-grid').addEventListener('pointermove', function (e) {
    if (!wallDrag || placing !== 'wall') return;
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var cell = el && el.closest ? el.closest('.cell') : null;
    if (!cell) return;
    var res = E.placeBuilding(state, 'wall', +cell.dataset.x, +cell.dataset.y);
    if (res.ok) { SFX.build(); save(); renderVillage(); }
  });
  window.addEventListener('pointerup', function () {
    if (wallDrag) { wallDrag = false; if (placing === 'wall') { save(); renderAll(); } }
  });
  function cancelPlace() {
    placing = null;
    $('placement-banner').classList.add('hidden');
    renderVillage();
  }
  $('btn-cancel-place').addEventListener('click', cancelPlace);

  function buildingModal(id) {
    var b = E.byId(state, id);
    if (!b) return;
    var cfg = D.BUILDINGS[b.type];
    var lvl = E.lvlOf(b);
    var lv = cfg.levels[lvl - 1];
    var nowT = Date.now();
    var html = '<div class="row-flex"><span class="big-emoji">' + cfg.emoji + '</span>' +
      '<div class="grow"><h3>' + cfg.name + ' <span class="pill">مس ' + lvl + '</span></h3>' +
      '<div class="muted">' + cfg.desc + '</div></div></div>';
    if (b.readyAt) {
      var cost = E.speedUpCost(b.readyAt, nowT);
      html += '<p style="margin-top:10px">⏳ جاهز بعد <b>' + fmtTime(b.readyAt - nowT) + '</b></p>' +
        '<div class="modal-actions"><button class="btn btn-gold" id="m-speed">إنهاء فوري 💎' + cost + '</button>' +
        '<button class="btn" id="m-close">رجوع</button></div>';
      openModal(html);
      $('m-speed').addEventListener('click', function () {
        var r = E.speedUp(state, 'building', id);
        if (r.ok) { toast('اتسرّع بالكوينز ⚡'); save(); closeModal(); renderAll(); } else err(r);
      });
      $('m-close').addEventListener('click', closeModal);
      return;
    }
    var actions = '';
    if ((b.type === 'mine' || b.type === 'farm') && (b.stored || 0) >= 1) {
      actions += '<button class="btn btn-primary" id="m-collect">تجميع (' + Math.floor(b.stored) + ' ' + (b.type === 'mine' ? '🪙' : '🌾') + ')</button>';
    }
    var maxL = Math.min(cfg.levels.length, E.maxLevelFor(state, b.type));
    if (b.lvl < maxL) {
      var next = cfg.levels[b.lvl];
      var afford = E.canAfford(state, next.cost);
      actions += '<button class="btn btn-primary" id="m-up" ' + (afford ? '' : 'disabled') + '>ترقية لمس ' + (b.lvl + 1) + ' (' + costText(next.cost) + ' · ' + fmtTime(next.time * 1000) + ')</button>';
      if (!afford) actions += '<div class="cost no" style="text-align:center">الموارد مش كفاية</div>';
    } else if (b.lvl >= cfg.levels.length) {
      actions += '<div class="muted" style="text-align:center">وصل لأعلى مستوى ⭐</div>';
    } else {
      actions += '<div class="muted" style="text-align:center">طوّر القصر الأول 🏰</div>';
    }
    actions += '<button class="btn" id="m-close">رجوع</button>';
    if (b.type === 'palace' && b.lvl < maxL && b.lvl < cfg.levels.length) {
      html += '<div class="card"><div class="muted">مرسوم ملكي 👑</div>' +
        'مستوى القصر ' + (b.lvl + 1) + ' يفتح ترقية كل المباني لمستوى ' + (b.lvl + 1) + '، وجيش أكبر وغنايم أحسن</div>';
    }
    openModal(html + '<div class="modal-actions">' + actions + '</div>');
    if ($('m-collect')) $('m-collect').addEventListener('click', function () {
      var r = E.collect(state, id);
      if (r.ok) SFX.collect();
      if (r.ok) { toast('+' + r.amount + (b.type === 'mine' ? ' 🪙' : ' 🌾')); save(); closeModal(); renderAll(); }
    });
    if ($('m-up')) $('m-up').addEventListener('click', function () {
      var r = E.startUpgrade(state, id);
      if (r.ok) { toast('بدأت الترقية 🔨'); save(); closeModal(); renderAll(); } else { err(r); closeModal(); }
    });
    $('m-close').addEventListener('click', closeModal);
  }

  function buildMenu() {
    var html = '<h3>ابنِ مبنى جديد</h3><div class="modal-actions">';
    Object.keys(D.BUILDINGS).forEach(function (type) {
      var cfg = D.BUILDINGS[type];
      var owned = state.buildings.filter(function (b) { return b.type === type; }).length;
      if (cfg.unique && owned) return;
      var cost = cfg.levels[0].cost;
      var afford = E.canAfford(state, cost);
      html += '<div class="build-opt" data-type="' + type + '" ' + (afford ? '' : 'style="opacity:.45"') + '>' +
        '<span class="big-emoji">' + cfg.emoji + '</span>' +
        '<div class="grow"><b>' + cfg.name + '</b><div class="muted">' + cfg.desc + '</div></div>' +
        '<span class="cost' + (afford ? '' : ' no') + '">' + costText(cost) + '</span></div>';
    });
    html += '<button class="btn" id="m-close">رجوع</button></div>';
    openModal(html);
    $('modal').querySelectorAll('.build-opt').forEach(function (el) {
      el.addEventListener('click', function () {
        var type = el.dataset.type;
        var cfg = D.BUILDINGS[type];
        if (!E.canAfford(state, cfg.levels[0].cost)) { toast('الموارد مش كفاية'); return; }
        placing = type;
        closeModal();
        switchTab('village');
        $('placement-banner').innerHTML = (type === 'wall' ? 'اضغط أو اسحب على الأرض لبناء سور متصل 🧱 ' : 'اختار مكان المبنى 👇 ') + '<button id="btn-cancel-place" class="btn btn-small">إلغاء</button>';
        $('btn-cancel-place').addEventListener('click', cancelPlace);
        $('placement-banner').classList.remove('hidden');
        renderVillage();
      });
    });
    $('m-close').addEventListener('click', closeModal);
  }

  // ---------- army ----------
  function renderArmy() {
    var used = E.armyUsed(state), sp = E.armySpace(state);
    $('army-space').textContent = 'سعة الجيش: ' + used + ' / ' + sp + (E.hasBarracks(state) ? '' : ' — ابنِ ثكنة للتدريب ⚔️');
    var list = $('army-list');
    list.innerHTML = '';
    Object.keys(D.TROOPS).forEach(function (k) {
      var t = D.TROOPS[k];
      var card = document.createElement('div');
      card.className = 'card troop-card';
      card.innerHTML = '<img class="u-img" src="assets/unit-' + k + '.png" alt="">' +
        '<div class="grow"><b>' + t.name + '</b><div class="muted">' + t.desc + '</div></div>' +
        '<span class="troop-count">×' + (state.troops[k] || 0) + '</span>';
      list.appendChild(card);
    });
    var q = $('train-queue');
    q.innerHTML = '';
    var nowT = Date.now();
    state.training.forEach(function (item, i) {
      var t = D.TROOPS[item.troop];
      var div = document.createElement('div');
      div.className = 'queue-item';
      div.innerHTML = '<span>' + t.emoji + '</span><span class="grow">' + t.name + ' ×' + item.count + '</span>' +
        '<span>⏳ ' + fmtTime(item.readyAt - nowT) + '</span>' +
        '<button class="btn btn-small btn-gold" data-i="' + i + '">💎</button>';
      q.appendChild(div);
    });
    q.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var r = E.speedUp(state, 'training', +btn.dataset.i);
        if (r.ok) { toast('اتسرّع ⚡'); save(); renderAll(); } else err(r);
      });
    });
    var tl = $('train-list');
    tl.innerHTML = '';
    Object.keys(D.TROOPS).forEach(function (k) {
      var t = D.TROOPS[k];
      var card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = '<div class="row-flex"><img class="u-img" src="assets/unit-' + k + '.png" alt="">' +
        '<div class="grow"><b>' + t.name + '</b><div class="cost">' + costText({ gold: (t.cost.gold || 0) * 5, food: (t.cost.food || 0) * 5 }) + ' / 5</div></div>' +
        '<div class="stepper"><button class="btn btn-small" data-k="' + k + '" data-n="1">+1</button>' +
        '<button class="btn btn-small btn-primary" data-k="' + k + '" data-n="5">+5</button></div></div>';
      tl.appendChild(card);
    });
    tl.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var r = E.train(state, btn.dataset.k, +btn.dataset.n);
        if (r.ok) SFX.train();
        if (r.ok) { toast('في التدريب 🏋️'); save(); renderAll(); } else err(r);
      });
    });
  }

  // ---------- map ----------
  var mapEntries = null;
  var onlineEntries = [];
  function showLeaderboard() {
    SFX.click();
    openModal('<h3 style="text-align:center">🏆 عرش الممالك</h3><div id="lb-list"><p class="muted">جاري التحميل...</p></div>' +
      '<div class="modal-actions"><button class="btn" id="m-close">رجوع</button></div>');
    $('m-close').addEventListener('click', closeModal);
    if (!NET || !NET.isReady()) { $('lb-list').innerHTML = '<p class="muted">محتاج نت عشان المتصدرين</p>'; return; }
    NET.leaderboard(function (rows) {
      var el = $('lb-list');
      if (!el) return;
      rows = rows.filter(function (p) { return p.name && typeof p.pal === 'number'; });
      if (!rows.length) { el.innerHTML = '<p class="muted">لسه مفيش ملوك على العرش</p>'; return; }
      var me = NET.getUid();
      var html = '';
      rows.forEach(function (p, i) {
        var crown = i === 0 ? '👑 ' : (i + 1) + '. ';
        var stars = '';
        for (var j = 0; j < 4; j++) stars += j < (p.pal || 1) ? '⭐' : '▫️';
        html += '<div class="lb-row' + (p.uid === me ? ' lb-me' : '') + '"><b>' + crown + esc(p.name) + (p.uid === me ? ' (أنت)' : '') + '</b><span>' + stars + '</span></div>';
      });
      el.innerHTML = html;
    });
  }

  function renderMap() {
    if (!mapEntries) mapEntries = AI.genMap(MAP_SEED, state.name);
    var list = $('map-list');
    list.innerHTML = '';
    if (!$('btn-lb')) {
      var lb = document.createElement('button');
      lb.id = 'btn-lb';
      lb.className = 'btn btn-small btn-gold';
      lb.style.cssText = 'width:auto;margin:0 12px 10px';
      lb.textContent = '🏆 عرش الممالك';
      lb.addEventListener('click', showLeaderboard);
      list.parentElement.insertBefore(lb, list);
    }
    if (NET && NET.isReady()) {
      NET.fetchKingdoms(function (real) {
        onlineEntries = real;
        renderMap();
      });
    }
    onlineEntries.forEach(function (e2) {
      var card = document.createElement('div');
      card.className = 'card kingdom';
      var st = '';
      for (var i = 0; i < 4; i++) st += i < e2.palaceLvl ? '★' : '☆';
      var loot = (e2.snapshot && e2.snapshot.res) ? e2.snapshot.res : { gold: 0, food: 0 };
      var shielded = e2.snapshot && e2.snapshot.createdAt && (Date.now() - e2.snapshot.createdAt < 172800000);
      card.innerHTML = '<span class="k-emoji">👤</span>' +
        '<div class="grow"><b>' + e2.name + ' (لاعب حقيقي)</b><div class="stars">' + st + '</div>' +
        '<div class="muted">' + (shielded ? '🛡️ لاعب جديد تحت الحماية (٤٨ ساعة)' : 'غنيمة متوقعة: 🪙' + fmt(loot.gold * D.LOOT_RATIO * (E.nileEventActive(Date.now()) ? D.NILE_EVENT.LOOT_MULT : 1)) + ' 🌾' + fmt(loot.food * D.LOOT_RATIO * (E.nileEventActive(Date.now()) ? D.NILE_EVENT.LOOT_MULT : 1))) + '</div></div>' +
        (shielded ? '<span class="pill">🛡️ حماية</span>' : '<button class="btn btn-small btn-danger">غزوة ⚔️</button>');
      if (!shielded) card.querySelector('button').addEventListener('click', function () { attackPrep(e2); });
      list.appendChild(card);
    });
    var myPal = E.palaceLevel(state);
    var lootMult = E.nileEventActive(Date.now()) ? D.NILE_EVENT.LOOT_MULT : 1;
    var aiList = mapEntries.filter(function (e2) { return e2.kind !== 'player'; })
      .sort(function (a, b) { return Math.abs(a.palaceLvl - myPal) - Math.abs(b.palaceLvl - myPal); })
      .slice(0, 5);
    if (lootMult > 1) {
      aiList.unshift({ id: 'nile-barge', kind: 'ai', name: '⚱️ سفينة كنز النيل', arch: 'rich', palaceLvl: D.NILE_EVENT.BARGE_PAL, villageSeed: D.NILE_EVENT.BARGE_SEED });
    }
    aiList.forEach(function (e2) {
      var v = AI.genVillage(e2.villageSeed, e2.palaceLvl, e2.arch);
      var card = document.createElement('div');
      card.className = 'card kingdom';
      var st = '';
      for (var i = 0; i < 4; i++) st += i < e2.palaceLvl ? '★' : '☆';
      var best = (state.bestStars || {})[e2.id] || 0;
      var bestTxt = best ? ' · أفضل نتيجة: ' + '⭐'.repeat(best) : '';
      card.innerHTML = '<span class="k-emoji">🏯</span>' +
        '<div class="grow"><b>' + e2.name + ' <span class="pill">' + AI.ARCHS[e2.arch].label + '</span></b><div class="stars">' + st + '</div>' +
        '<div class="muted">غنيمة متوقعة: 🪙' + fmt(v.loot.gold * D.LOOT_RATIO * lootMult) + ' 🌾' + fmt(v.loot.food * D.LOOT_RATIO * lootMult) + bestTxt + '</div></div>' +
        '<button class="btn btn-small btn-danger">غزوة ⚔️</button>';
      card.querySelector('button').addEventListener('click', function () { attackPrep(e2); });
      list.appendChild(card);
    });
  }

  // ---------- battle ----------
  function attackPrep(entry) {
    var used = E.armyUsed(state);
    if (used <= 0) { toast('جيشك فاضي، درّب جنود الأول ⚔️'); switchTab('army'); return; }
    var v = entry.kind === 'player'
      ? { buildings: entry.snapshot.buildings, loot: entry.snapshot.res || { gold: 0, food: 0 } }
      : AI.genVillage(entry.villageSeed, entry.palaceLvl, entry.arch);
    var html = '<h3>غزوة على ' + entry.name + '</h3>' +
      '<p class="muted">هتبعت كل جيشك الجاهز. اللي ينجو يرجع معاك.</p>' +
      '<div class="card"><div class="muted">الغنيمة عند التدمير الكامل:</div>' +
      '<b>🪙' + fmt(v.loot.gold * D.LOOT_RATIO * (E.nileEventActive(Date.now()) ? D.NILE_EVENT.LOOT_MULT : 1)) + ' · 🌾' + fmt(v.loot.food * D.LOOT_RATIO * (E.nileEventActive(Date.now()) ? D.NILE_EVENT.LOOT_MULT : 1)) + '</b>' +
      (E.nileEventActive(Date.now()) ? '<div class="muted">⚱️ مضاعفة بمناسبة كنز النيل</div>' : '') + '</div>' +
      '<div class="card"><div class="muted">النجوم:</div>⭐ دمّر ٥٠٪ · ⭐⭐ اهدم القصر · ⭐⭐⭐ دمّر ١٠٠٪</div>' +
      '<div class="modal-actions"><button class="btn btn-danger" id="m-attack">ابدأ الهجوم ⚔️</button>' +
      '<button class="btn" id="m-close">رجوع</button></div>';
    openModal(html);
    $('m-attack').addEventListener('click', function () {
      closeModal();
      startBattle(entry, v);
    });
    $('m-close').addEventListener('click', closeModal);
  }

  function startBattle(entry, village) {
    SFX.war();
    // deploy whole army along the west edge
    var deploy = [];
    var y = 1;
    Object.keys(state.troops).forEach(function (k) {
      for (var i = 0; i < state.troops[k]; i++) {
        deploy.push({ troop: k, x: 0.5, y: 0.5 + (y % (D.GRID - 1)) });
        y += 0.8;
      }
    });
    var sent = {};
    deploy.forEach(function (d) { sent[d.troop] = (sent[d.troop] || 0) + 1; });
    // remove sent troops now
    Object.keys(sent).forEach(function (k) { state.troops[k] -= sent[k]; });
    E.track(state, 'attacks', 1);

    var seed = (Date.now() % 2147483647) >>> 0;
    var defB = village.buildings.map(function (b) { return { type: b.type, x: b.x, y: b.y, lvl: b.lvl }; });
    var sim = BT.simulate(defB, deploy, village.loot, seed);

    battle = { sim: sim, frame: 0, entry: entry, deploy: deploy };
    showScreen('battle');
    $('battle-title').textContent = 'غزوة على ' + entry.name;
    renderBattleStart();
    var iv = setInterval(function () {
      if (!battle) { clearInterval(iv); return; }
      battle.frame++;
      if (battle.frame >= battle.sim.frames.length) {
        clearInterval(iv);
        endBattle();
        return;
      }
      renderBattleFrame();
    }, 300);
    battle.iv = iv;
  }

  function renderBattleStart() {
    var grid = $('battle-grid');
    grid.innerHTML = '';
    battle.els = { b: [], t: [] };
    battle.sim.buildings.forEach(function (b, i) {
      var cfg = D.BUILDINGS[b.type];
      var el = document.createElement('div');
      el.className = 'bb';
      el.style.left = (b.x / D.GRID * 100) + '%';
      el.style.top = (b.y / D.GRID * 100) + '%';
      el.style.width = (cfg.size / D.GRID * 100) + '%';
      el.style.height = (cfg.size / D.GRID * 100) + '%';
      var art = { palace: 1, mine: 1, farm: 1, storage: 1, barracks: 1, camp: 1, tower: 1, wall: 1 }[b.type];
      if (art) el.classList.add('has-art');
      el.innerHTML = (art ? '<img class="bb-img" src="assets/bld-' + b.type + '.png" alt="">' : cfg.emoji) + '<span class="hpbar"><div style="width:100%"></div></span>';
      grid.appendChild(el);
      battle.els.b.push(el);
    });
    battle.deploy.forEach(function (d, i) {
      var el = document.createElement('div');
      el.className = 'bt';
      el.innerHTML = '<img class="bt-img" src="assets/unit-' + d.troop + '.png" alt="">';
      el.style.left = (d.x / D.GRID * 100) + '%';
      el.style.top = (d.y / D.GRID * 100) + '%';
      grid.appendChild(el);
      battle.els.t.push(el);
    });
    renderBattleFrame();
  }

  function renderBattleFrame() {
    var f = battle.sim.frames[battle.frame];
    if (!f) return;
    f.troops.forEach(function (tr, i) {
      var el = battle.els.t[i];
      if (!el) return;
      el.style.left = (tr[0] / D.GRID * 100) + '%';
      el.style.top = (tr[1] / D.GRID * 100) + '%';
      el.classList.toggle('dead', !tr[2]);
    });
    f.bhp.forEach(function (hp, i) {
      var el = battle.els.b[i];
      var max = D.BUILDINGS[battle.sim.buildings[i].type].levels[(battle.sim.buildings[i].lvl || 1) - 1].hp;
      var bar = el.querySelector('.hpbar > div');
      if (bar) bar.style.width = Math.max(0, hp / max * 100) + '%';
      el.classList.toggle('destroyed', hp <= 0);
    });
    $('battle-timer').textContent = Math.max(0, D.BATTLE_SECONDS - f.t);
    // live pct from hp
    var tot = 0, left = 0;
    battle.sim.buildings.forEach(function (b, i) {
      var max = D.BUILDINGS[b.type].levels[(b.lvl || 1) - 1].hp;
      tot += max; left += Math.max(0, f.bhp[i]);
    });
    $('battle-pct').textContent = Math.round(100 * (1 - left / tot)) + '%';
  }

  function endBattle() {
    var r = battle.sim.result;
    if (r.stars > 0) SFX.win(); else SFX.lose();
    clearInterval(battle.iv);
    // apply outcome
    // loot is capped by what the surviving army can carry (100 + 20 per survivor)
    var survivorCount = 0;
    Object.keys(r.survivors).forEach(function (k) { survivorCount += r.survivors[k]; state.troops[k] += r.survivors[k]; });
    var carry = 100 + survivorCount * 20;
    var eventMult = E.nileEventActive(Date.now()) ? D.NILE_EVENT.LOOT_MULT : 1;
    var gotGold = Math.min(r.loot.gold, carry) * eventMult, gotFood = Math.min(r.loot.food, carry) * eventMult;
    var cap = E.storageCap(state);
    state.res.gold = Math.min(cap, state.res.gold + gotGold);
    state.res.food = Math.min(cap, state.res.food + gotFood);
    E.track(state, 'gold_looted', gotGold);
    E.track(state, 'stars_won', r.stars);
    if (myAllianceId && NET && NET.isReady() && (gotGold + gotFood) > 0) {
      NET.reportAllianceLoot(myAllianceId, gotGold + gotFood);
    }
    if (r.stars > 0) E.track(state, 'wins', 1);
    if (!state.bestStars) state.bestStars = {};
    if (battle.entry && r.stars > (state.bestStars[battle.entry.id] || 0)) state.bestStars[battle.entry.id] = r.stars;
    if (battle.entry && battle.entry.kind === 'player' && NET && NET.isReady()) {
      NET.reportAttack(battle.entry.id, state, r);
    }
    save();
    var stars = '';
    for (var i = 0; i < 3; i++) stars += i < r.stars ? '⭐' : '▫️';
    var html = '<h3 style="text-align:center">' + (r.stars > 0 ? 'نصر! 🎉' : 'هزيمة… 💀') + '</h3>' +
      '<div class="result-stars">' + stars + '</div>' +
      '<div class="result-line">التدمير: ' + r.pct + '%</div>' +
      '<div class="result-line">الغنيمة: 🪙' + gotGold + ' · 🌾' + gotFood + '</div>' +
      (eventMult > 1 ? '<div class="result-line">⚱️ كنز النيل: الغنيمة مضاعفة!</div>' : '') +
      (r.stars === 0 ? '<div class="result-line muted">النجمة الأولى: دمّر ٥٠٪ من المباني</div>' :
       r.stars === 1 ? '<div class="result-line muted">النجمة التانية: اهدم القصر 🏰</div>' :
       r.stars === 2 ? '<div class="result-line muted">النجمة التالتة: دمّر كل حاجة (١٠٠٪)</div>' : '') +
      '<div class="modal-actions"><button class="btn btn-primary" id="m-back">ارجع للقرية 🏰</button></div>';
    battle = null;
    openModal(html);
    $('m-back').addEventListener('click', function () {
      closeModal();
      showScreen(tab === 'map' ? 'map' : 'village');
      renderAll();
    });
  }

  // ---------- missions ----------
  function renderMissions() {
    var list = $('mission-list');
    list.innerHTML = '';
    state.missions.items.forEach(function (m) {
      var card = document.createElement('div');
      card.className = 'card mission' + (m.progress >= m.goal && !m.claimed ? ' done' : '');
      var pctM = Math.min(100, Math.round(m.progress / m.goal * 100));
      card.innerHTML = '<div class="grow"><b>' + m.text + '</b>' +
        '<div class="row-flex" style="margin-top:6px"><div class="bar"><div style="width:' + pctM + '%"></div></div>' +
        '<span class="muted">' + Math.floor(m.progress) + '/' + m.goal + '</span></div></div>' +
        (m.claimed ? '<span class="pill">✅</span>' :
          '<button class="btn btn-small ' + (m.progress >= m.goal ? 'btn-gold' : '') + '" ' + (m.progress >= m.goal ? '' : 'disabled') + '>💎' + m.reward + '</button>');
      var btn = card.querySelector('button');
      if (btn) btn.addEventListener('click', function () {
        var r = E.claimMission(state, m.id);
        if (r.ok) { toast('+' + r.reward + ' كوينز 💎'); save(); renderAll(); } else err(r);
      });
      list.appendChild(card);
    });
  }

  // ---------- store ----------
  function storeModal() {
    var packs = [
      { n: 'كيس كوينز', c: 80, p: 'قريباً' },
      { n: 'صندوق كوينز', c: 500, p: 'قريباً' },
      { n: 'كنز الغازي', c: 1200, p: 'قريباً' }
    ];
    var html = '<h3>متجر الكوينز 💎</h3><p class="muted">اكسب كوينز مجانية من مهام اليوم 📜، أو اشترِ باقات لتسرّع تطويرك.</p><div class="modal-actions">';
    packs.forEach(function (p) {
      html += '<div class="build-opt" style="opacity:.6"><span class="big-emoji">💎</span>' +
        '<div class="grow"><b>' + p.n + '</b><div class="muted">' + p.c + ' كوينز</div></div>' +
        '<span class="pill">' + p.p + '</span></div>';
    });
    html += '<button class="btn" id="m-close">رجوع</button></div>';
    openModal(html);
    $('m-close').addEventListener('click', closeModal);
  }
  $('btn-store').addEventListener('click', storeModal);
  $('btn-skip').addEventListener('click', function () {
    if (battle) { clearInterval(battle.iv); battle.frame = battle.sim.frames.length - 1; endBattle(); }
  });

  // ---------- navigation ----------
  function showScreen(name) {
    ['start', 'village', 'army', 'map', 'missions', 'alliance', 'desert', 'friends', 'chat', 'battle'].forEach(function (s) {
      var el = $('screen-' + s); if (el) el.classList.toggle('hidden', s !== name);
    });
    $('hud').classList.toggle('hidden', name === 'start' || name === 'battle');
    $('hud-frieze').classList.toggle('hidden', name === 'start' || name === 'battle');
    $('tabbar').classList.toggle('hidden', name === 'start' || name === 'battle' || name === 'chat');
  }
  function switchTab(name) {
    tab = name;
    showScreen(name);
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === name);
    });
    if (name === 'friends') watchFriends(); else unwatchFriends();
    if (name === 'alliance') renderAlliance(); else if (NET && myAllianceId) NET.allianceChatOff(myAllianceId);
    renderAll();
  }
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { switchTab(t.dataset.tab); });
  });

  // build FAB on village screen (inside tab bar area: use long-press? no - add floating button)
  var fab = document.createElement('button');
  fab.id = 'btn-build';
  fab.className = 'btn btn-gold';
  fab.textContent = '🔨 ابنِ';
  fab.style.cssText = 'position:absolute;bottom:16px;left:16px;width:auto;padding:12px 22px;z-index:7;box-shadow:0 4px 12px rgba(0,0,0,.25)';
  fab.addEventListener('click', buildMenu);
  $('screen-village').appendChild(fab);

  // ---------- render loop ----------
  function renderAll() {
    if (!state) return;
    renderHud();
    if (tab === 'village') renderVillage();
    else if (tab === 'army') renderArmy();
    else if (tab === 'map') renderMap();
    else if (tab === 'missions') renderMissions();
    else if (tab === 'friends') renderFriends();
    else if (tab === 'alliance') { /* rendered by switchTab / async loads */ }
    else if (tab === 'desert') renderDesert();
  }

  // ---------- desert hunts ----------
  var lastHuntSeen = 0;

  function renderDesert() {
    if (!state) return;
    E.genDesert(state, Date.now());
    // hunt result feedback
    if (state.lastHunt && state.lastHunt.ts > lastHuntSeen) {
      lastHuntSeen = state.lastHunt.ts;
      var h = state.lastHunt;
      if (h.ok) { SFX.win(); toast('اصطدت ' + h.beast + '! 🎉 +' + h.food + ' 🌾' + (h.coins ? ' +' + h.coins + ' 💎' : '') + (h.lost ? ' (خسرت ' + h.lost + ' جندي)' : '')); }
      else { SFX.lose(); toast(h.beast + ' هزم الصيادين... 💀'); }
      save();
    }
    var world = $('desert-world');
    world.innerHTML = '';
    var nowT = Date.now();
    state.desert.beasts.forEach(function (b) {
      var cfg = D.BEASTS[b.type];
      var el = document.createElement('div');
      el.className = 'beast' + (b.deadUntil > nowT ? ' dead' : '');
      el.style.left = b.x + 'px';
      el.style.top = b.y + 'px';
      el.innerHTML = '<img src="assets/beast-' + b.type + '.png" alt="">' +
        (b.deadUntil > nowT ? '<span class="beast-timer">⏳ ' + fmtTime(b.deadUntil - nowT) + '</span>' : '<span class="beast-name">' + cfg.name + '</span>');
      if (b.deadUntil <= nowT) {
        el.addEventListener('click', function () { huntModal(b); });
      }
      world.appendChild(el);
    });
    var hunts = $('desert-hunts');
    if (state.hunts.length) {
      hunts.classList.remove('hidden');
      hunts.innerHTML = state.hunts.map(function (h2) {
        var n = h2.squad.soldier + h2.squad.archer + h2.squad.knight;
        return '<span class="hunt-chip">🏹 ' + n + ' صياد يرجع بعد ' + fmtTime(h2.returnAt - nowT) + '</span>';
      }).join('');
    } else {
      hunts.classList.add('hidden');
      hunts.innerHTML = '';
    }
  }

  function huntModal(b) {
    var cfg = D.BEASTS[b.type];
    var hunters = (state.troops.soldier || 0) + (state.troops.archer || 0) + (state.troops.knight || 0);
    var html = '<div class="row-flex"><img class="u-img" src="assets/beast-' + b.type + '.png" alt="">' +
      '<div class="grow"><h3>' + cfg.name + '</h3><div class="muted">' + cfg.desc + '</div></div></div>' +
      '<div class="card"><div class="muted">الصيد:</div><b>🌾' + cfg.reward.food + (cfg.reward.coins ? ' · 💎' + cfg.reward.coins : '') + '</b></div>' +
      '<div class="card"><div class="muted">قوة الوحش:</div><b>⚔️' + cfg.power + '</b><div class="muted">عندك ' + hunters + ' صياد (جنود ورماة وفرسان)</div></div>' +
      '<div class="modal-actions"><button class="btn btn-danger" id="m-hunt" ' + (hunters ? '' : 'disabled') + '>ابعت الصيادين 🏹 (دقيقة)</button>' +
      '<button class="btn" id="m-close">رجوع</button></div>';
    openModal(html);
    if (hunters) {
      $('m-hunt').addEventListener('click', function () {
        var r = E.sendHunt(state, b.id, Date.now());
        closeModal();
        if (r.ok) {
          SFX.war();
          toast('الصيادين خرجوا للصيد 🏹');
          save(); renderDesert();
        } else err(r);
      });
    }
    $('m-close').addEventListener('click', closeModal);
  }

  // ---------- alliances ----------
  var myAllianceId = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function renderAlliance() {
    var body = $('alliance-body');
    if (!body) return;
    if (!NET || !NET.isReady()) {
      body.innerHTML = '<h2>التحالفات 🛡️</h2><p class="muted">جاري الاتصال...</p>';
      return;
    }
    body.innerHTML = '<h2>التحالفات 🛡️</h2><p class="muted">جاري التحميل...</p>';
    NET.myAlliance(function (a) {
      myAllianceId = a ? a.id : null;
      if (a) renderMyAlliance(a); else renderAllianceLobby();
    });
  }

  function renderAllianceLobby() {
    var body = $('alliance-body');
    var html = '<h2>التحالفات 🛡️</h2>' +
      '<p class="muted">انضم لتحالف أو أسّس تحالفك وقوده للمجد!</p>' +
      '<div class="card"><b>أسّس تحالف جديد</b>' +
      '<input id="input-al-name" maxlength="24" placeholder="اسم التحالف (٣ أحرف على الأقل)" autocomplete="off">' +
      '<input id="input-al-tag" maxlength="5" placeholder="الشعار (٢-٥ أحرف)" autocomplete="off" style="margin-top:8px">' +
      '<button class="btn btn-small btn-gold" id="btn-al-create" style="margin-top:8px">تأسيس التحالف 👑</button></div>' +
      '<h3>أقوى التحالفات</h3><div id="al-list"><p class="muted">جاري التحميل...</p></div>';
    body.innerHTML = html;
    $('btn-al-create').addEventListener('click', function () {
      SFX.click();
      var name = $('input-al-name').value, tag = $('input-al-tag').value;
      NET.createAlliance(name, tag, state && state.name, function (ok, err) {
        toast(ok ? 'مبروك! تحالفك اتأسس 👑' : ('مش نافع: ' + (err || '')));
        if (ok) renderAlliance();
      });
    });
    NET.listAlliances(function (list) {
      var el = $('al-list');
      if (!el) return;
      el.innerHTML = list.length ? '' : '<p class="muted">لسه مفيش تحالفات. كون أول واحد!</p>';
      list.forEach(function (a) {
        var row = document.createElement('div');
        row.className = 'friend-row';
        row.innerHTML = '<div><b>[' + esc(a.tag) + '] ' + esc(a.name) + '</b><div class="muted">' + (a.memberCount || 0) + ' عضو</div></div>';
        var btn = document.createElement('button');
        btn.className = 'btn btn-small btn-primary';
        btn.textContent = 'انضم';
        btn.addEventListener('click', function () {
          SFX.click();
          btn.disabled = true;
          NET.joinAlliance(a.id, state && state.name, function (ok, err) {
            toast(ok ? 'أهلاً بيك في [' + a.tag + ']! 🛡️' : ('مش نافع: ' + (err || '')));
            if (ok) renderAlliance(); else btn.disabled = false;
          });
        });
        row.appendChild(btn);
        el.appendChild(row);
      });
    });
  }

  function loadWeekly(a) {
    NET.getAllianceWeekly(a.id, function (w) {
      var el = $('al-weekly-body');
      if (!el) return;
      var goal = E.weeklyGoal(a.memberCount);
      var cur = w && w.week === E.weekKey(Date.now());
      var loot = cur ? (w.loot || 0) : 0;
      var claimed = cur && w.claimed && w.claimed[NET.getUid()];
      var done = loot >= goal;
      var pct = Math.min(100, Math.round(loot / goal * 100));
      el.innerHTML = '<div class="row-flex" style="margin-top:6px"><div class="bar"><div style="width:' + pct + '%"></div></div>' +
        '<span class="muted">' + fmt(loot) + '/' + fmt(goal) + '</span></div>' +
        '<div class="muted" style="margin-top:4px">اجمعوا غنائم من الغزوات سوا. الجائزة: 💎' + D.WEEKLY_REWARD_COINS + ' لكل عضو</div>' +
        (done && !claimed ? '<button class="btn btn-small btn-gold" id="btn-weekly-claim" style="margin-top:8px">استلم جائزتك 💎' + D.WEEKLY_REWARD_COINS + '</button>' : '') +
        (done && claimed ? '<div style="margin-top:8px"><span class="pill">استلمت جائزة الأسبوع ✅</span></div>' : '');
      var btn = $('btn-weekly-claim');
      if (btn) btn.addEventListener('click', function () {
        SFX.click();
        btn.disabled = true;
        NET.claimAllianceWeekly(a.id, goal, function (ok) {
          if (ok) {
            state.coins += D.WEEKLY_REWARD_COINS;
            save(); renderHud();
            toast('جائزة التحالف وصلت! 💎' + D.WEEKLY_REWARD_COINS);
            loadWeekly(a);
          } else {
            toast('الهدف لسه مااتحققش');
            btn.disabled = false;
          }
        });
      });
    });
  }

  function renderMyAlliance(a) {
    var body = $('alliance-body');
    body.innerHTML = '<h2>[' + esc(a.tag) + '] ' + esc(a.name) + ' 🛡️</h2>' +
      '<p class="muted">' + (a.memberCount || 0) + ' عضو</p>' +
      '<div class="card" id="al-weekly"><b>🏺 هدف الأسبوع</b><div id="al-weekly-body"><p class="muted">جاري التحميل...</p></div></div>' +
      '<h3>الأعضاء</h3><div id="al-members"><p class="muted">جاري التحميل...</p></div>' +
      '<h3>دردشة التحالف</h3><div id="al-chat" class="al-chat"></div>' +
      '<div id="chat-input-row" style="position:static;margin-top:8px">' +
      '<input id="input-al-chat" maxlength="200" placeholder="اكتب للتحالف..." autocomplete="off">' +
      '<button class="btn btn-small btn-primary" id="btn-al-send">إرسال</button></div>' +
      '<button class="btn btn-small" id="btn-al-leave" style="margin-top:12px">مغادرة التحالف 🚪</button>';
    loadWeekly(a);
    NET.listMembers(a.id, function (members) {
      var el = $('al-members');
      if (!el) return;
      el.innerHTML = '';
      members.forEach(function (m) {
        var row = document.createElement('div');
        row.className = 'friend-row';
        row.innerHTML = '<div><b>' + esc(m.name) + '</b> ' + (m.role === 'leader' ? '👑' : '') + '</div>';
        el.appendChild(row);
      });
    });
    NET.allianceChatOn(a.id, function (msgs) {
      var el = $('al-chat');
      if (!el) return;
      el.innerHTML = msgs.length ? '' : '<p class="muted">ابدأ الكلام مع تحالفك!</p>';
      msgs.forEach(function (m) {
        var d = document.createElement('div');
        d.className = 'al-msg';
        d.innerHTML = '<b>' + esc(m.name) + ':</b> ' + esc(m.text);
        el.appendChild(d);
      });
      el.scrollTop = el.scrollHeight;
    });
    $('btn-al-send').addEventListener('click', function () {
      var inp = $('input-al-chat');
      var t = inp.value;
      if (!t.trim()) return;
      SFX.click();
      inp.value = '';
      NET.allianceChatSend(a.id, t, state && state.name, function (ok) { if (!ok) toast('الرسالة ماتبعتتش'); });
    });
    $('input-al-chat').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('btn-al-send').click(); });
    $('btn-al-leave').addEventListener('click', function () {
      SFX.click();
      var isLeader = a.leader === NET.getUid();
      if (!confirm(isLeader ? 'انت القائد! لو مشيت التحالف كله هيتحل. متأكد؟' : 'متأكد إنك عايز تمشي من التحالف؟')) return;
      NET.leaveAlliance(function (ok) {
        toast(ok ? 'مشيت من التحالف' : 'حصل خطأ');
        if (ok) { myAllianceId = null; renderAlliance(); }
      });
    });
  }

  // ---------- social: age gate, friends, chat ----------
  var chatWith = null, chatOff = null;

  function ageGate(cb) {
    if (state.ageGate) { cb(); return; }
    var html = '<h3>منطقة الأصدقاء والدردشة 🔞</h3>' +
      '<p>المحادثات هنا بين لاعبين حقيقيين. لازم يكون عمرك 18 سنة أو أكثر.</p>' +
      '<label class="terms-line"><input type="checkbox" id="m-terms"> أوافق على شروط الدردشة: ' + D.CHAT_TERMS + '</label>' +
      '<p class="muted"><a href="privacy.html" target="_blank" style="color:var(--ph-lapis,#1d3a63)">سياسة الخصوصية</a></p>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-primary" id="m-age-ok">عمري 18+ وأوافق</button>' +
      '<button class="btn" id="m-age-no">رجوع</button></div>';
    openModal(html);
    $('m-age-ok').addEventListener('click', function () {
      if (!$('m-terms').checked) { toast('لازم توافق على الشروط الأول'); return; }
      state.ageGate = true; save(); closeModal(); cb();
    });
    $('m-age-no').addEventListener('click', function () { closeModal(); switchTab('village'); });
  }

  var reqUnsub = null, friendsUnsub = null;

  function renderFriends() {
    if (!NET || !NET.isReady()) {
      $('my-code').textContent = 'الأونلاين مش متاح دلوقتي';
      return;
    }
    $('my-code').textContent = NET.myCode();
    var linkBtn = $('btn-link-google');
    if (linkBtn) linkBtn.classList.toggle('hidden', !NET.isAnonymous());
    NET.listRequests(function (reqs) {
      var el = $('request-list');
      el.innerHTML = reqs.length ? '' : '<p class="muted">مفيش طلبات</p>';
      reqs.forEach(function (r) {
        var c = document.createElement('div');
        c.className = 'card';
        c.innerHTML = '<div class="grow"><b>' + r.name + '</b><div class="muted">عاوز يضيفك</div></div>' +
          '<button class="btn btn-small btn-primary">قبول</button> <button class="btn btn-small">رفض</button>';
        var btns = c.querySelectorAll('button');
        btns[0].addEventListener('click', function () {
          NET.acceptRequest(r.from, r.name, state.name, function (ok) {
            toast(ok ? 'بقيتوا أصدقاء! 👥' : 'حصل خطأ'); renderFriends();
          });
        });
        btns[1].addEventListener('click', function () {
          NET.declineRequest(r.from, function () { renderFriends(); });
        });
        el.appendChild(c);
      });
    });
    NET.listFriends(function (friends) {
      var el = $('friend-list');
      el.innerHTML = friends.length ? '' : '<p class="muted">لسه مفيش أصدقاء</p>';
      friends.forEach(function (f) {
        var c = document.createElement('div');
        c.className = 'card';
        c.innerHTML = '<span class="k-emoji">👤</span><div class="grow"><b>' + f.name + '</b></div>' +
          '<button class="btn btn-small btn-gold">دردشة 💬</button>';
        c.querySelector('button').addEventListener('click', function () { openChat(f); });
        el.appendChild(c);
      });
    });
  }

  function watchFriends() {
    unwatchFriends();
    if (!NET || !NET.isReady()) return;
    reqUnsub = NET.onRequests(function () { if (tab === 'friends') renderFriends(); });
    friendsUnsub = NET.onFriends(function () { if (tab === 'friends') renderFriends(); });
  }

  function unwatchFriends() {
    if (reqUnsub) { reqUnsub(); reqUnsub = null; }
    if (friendsUnsub) { friendsUnsub(); friendsUnsub = null; }
  }

  function openChat(f) {
    chatWith = f;
    $('chat-name').textContent = f.name;
    switchTab('chat');
    if (chatOff) chatOff();
    chatOff = NET.onChat(f.uid, function (msgs, myUid) {
      var el = $('chat-msgs');
      el.innerHTML = msgs.length ? '' : '<p class="muted">ابدأوا الكلام 👋</p>';
      msgs.forEach(function (m) {
        var d = document.createElement('div');
        d.className = 'bubble' + (m.from === myUid ? ' me' : '');
        d.textContent = D.filterText(m.text);
        el.appendChild(d);
      });
      el.scrollTop = el.scrollHeight;
    });
  }

  $('btn-chat-back').addEventListener('click', function () {
    if (chatOff) { chatOff(); chatOff = null; }
    chatWith = null;
    switchTab('friends');
  });
  $('btn-chat-send').addEventListener('click', function () {
    var t = ($('input-chat').value || '').trim();
    if (!t || !chatWith) return;
    $('input-chat').value = '';
    NET.sendChat(chatWith.uid, D.filterText(t), function (ok) {
      if (!ok) toast('الرسالة مبعتتش — ممكن تكون محظور أو الصداقة اتلغت');
    });
  });
  $('input-chat').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') $('btn-chat-send').click();
  });
  $('btn-chat-report').addEventListener('click', function () {
    if (!chatWith) return;
    openModal('<h3>إبلاغ 🚩</h3><p>هيتسجل بلاغ عن ' + chatWith.name + ' ويتمراجع.</p>' +
      '<div class="modal-actions"><button class="btn btn-danger" id="m-rep-ok">تأكيد البلاغ</button>' +
      '<button class="btn" id="m-rep-no">إلغاء</button></div>');
    $('m-rep-ok').addEventListener('click', function () {
      NET.reportUser(chatWith.uid, 'chat-abuse', function () { closeModal(); toast('وصل البلاغ، شكراً 🚩'); });
    });
    $('m-rep-no').addEventListener('click', closeModal);
  });
  $('btn-chat-block').addEventListener('click', function () {
    if (!chatWith) return;
    openModal('<h3>حظر 🚫</h3><p>حظر ' + chatWith.name + ' هيلغي الصداقة ويمنع رسايله.</p>' +
      '<div class="modal-actions"><button class="btn btn-danger" id="m-blk-ok">حظر</button>' +
      '<button class="btn" id="m-blk-no">إلغاء</button></div>');
    $('m-blk-ok').addEventListener('click', function () {
      NET.blockUser(chatWith.uid, function () {
        closeModal();
        if (chatOff) { chatOff(); chatOff = null; }
        chatWith = null;
        toast('اتحظر 🚫');
        switchTab('friends');
      });
    });
    $('m-blk-no').addEventListener('click', closeModal);
  });
  $('btn-copy-code').addEventListener('click', function () {
    var code = NET && NET.isReady() ? NET.myCode() : '';
    if (!code) return;
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { toast('الكود اتنسخ 📋'); });
    else toast(code);
  });
  $('btn-add-friend').addEventListener('click', function () {
    var code = ($('input-friend-code').value || '').trim();
    if (!code) return;
    if (!NET || !NET.isReady()) { toast('الأونلاين مش متاح'); return; }
    NET.sendFriendRequest(code, state.name, function (r) {
      if (r.ok) { toast('الطلب اتبعت لـ ' + (r.toName || 'اللاعب') + ' ✅'); $('input-friend-code').value = ''; }
      else if (r.err === 'no-player') toast('الكود ده مش للاعب موجود');
      else if (r.err === 'bad') toast('كود غلط');
      else toast('مقدرش أبعت الطلب دلوقتي');
    });
  });

  // wrap switchTab so the friends tab passes the age gate first
  var origSwitchTab = switchTab;
  switchTab = function (name) {
    if (name === 'friends') { ageGate(function () { origSwitchTab(name); }); return; }
    origSwitchTab(name);
  };

  setInterval(function () {
    if (!state || battle) return;
    E.tick(state);
    // light refresh for timers/collect badges
    renderHud();
    if (tab === 'village') renderVillage();
    if (tab === 'army') renderArmy();
    if (tab === 'desert') renderDesert();
  }, 1000);
  setInterval(save, 10000);

  // ---------- online boot ----------
  function restoreCloudIfNeeded() {
    if (!NET || !NET.isReady() || NET.isAnonymous()) return;
    var uidNow = NET.getUid();
    if (state && state.cloudUid === uidNow) return;
    NET.loadFull(function (v) {
      if (v && v.name) {
        state = E.migrate(v);
        state.cloudUid = uidNow;
        state.lastTick = Date.now();
        E.tick(state);
        save();
        showScreen('village');
        switchTab('village');
        renderAll();
        toast('رجّعنا قريتك من السحابة ✓');
        checkStreak();
      } else if (state && state.name) {
        state.cloudUid = uidNow;
        save();
      }
    });
  }

  function netBoot() {
    if (!NET) return;
    NET.init(function (okNet) {
      if (!okNet) return;
      var rerr = NET.takeRedirectError ? NET.takeRedirectError() : null;
      if (rerr === 'auth/credential-already-in-use') toast('حساب جوجل ده مربوط بلاعب تاني');
      else if (rerr) toast('التسجيل بجوجل مكمّلش، جرّب تاني');
      save();
      restoreCloudIfNeeded();
      NET.myAlliance(function (a) { myAllianceId = a ? a.id : null; });
      if (!state) return;
      NET.applyIncoming(state, function (reports) {
        if (!reports.length) return;
        var g = 0, f = 0;
        reports.forEach(function (a) { g += a.lootGold || 0; f += a.lootFood || 0; });
        state.res.gold = Math.max(0, state.res.gold - g);
        state.res.food = Math.max(0, state.res.food - f);
        save(); renderAll();
        var last = reports[reports.length - 1];
        openModal('<h3 style="text-align:center">اتهاجمت! 🛡️</h3>' +
          '<p class="result-line">' + reports.length + ' غزوة على قريتك وانت مش موجود</p>' +
          '<p class="result-line">آخر مهاجم: ' + (last.name || 'مجهول') + ' (' + (last.pct || 0) + '%)</p>' +
          '<p class="result-line">خسرت: 🪙' + g + ' · 🌾' + f + '</p>' +
          '<div class="modal-actions"><button class="btn btn-primary" id="m-ok">فهمت</button></div>');
        $('m-ok').addEventListener('click', closeModal);
      });
    });
  }

  // ---------- boot ----------
  function checkStreak() {
    if (!state) return;
    var info = E.streakInfo(state, Date.now());
    if (!info.claimable) return;
    var r = info.reward;
    var parts = [];
    if (r.gold) parts.push('🪙' + r.gold);
    if (r.food) parts.push('🌾' + r.food);
    if (r.coins) parts.push('💎' + r.coins);
    var html = '<h3 style="text-align:center">بركة النيل 🌊</h3>' +
      '<p class="result-line">يوم ' + info.day + ' من ٧ في سلسلة دخولك! تعالى كل يوم لهدية أكبر.</p>' +
      '<p class="result-line">هدية النهارده: <b>' + parts.join(' · ') + '</b></p>' +
      '<div class="modal-actions"><button class="btn btn-gold" id="m-streak">خد الهدية 🎁</button></div>';
    openModal(html);
    $('m-streak').addEventListener('click', function () {
      E.claimStreak(state, Date.now());
      SFX.win(); save(); renderAll(); closeModal();
      toast('بركة النيل وصلت! 🎁');
    });
  }

  function boot() {
    var qs = new URLSearchParams(location.search);
    if (qs.get('demo')) {
      state = E.newGame(qs.get('demo'));
      state.res.gold = 9000; state.res.food = 9000;
      state.troops = { soldier: 8, archer: 6, knight: 2 };
      save();
      showScreen('village');
      switchTab(qs.get('tab') || 'village');
      if (qs.get('battle') === '1') {
        var entries = AI.genMap(MAP_SEED, state.name).filter(function (e2) { return e2.kind === 'ai'; });
        var en = entries[0];
        startBattle(en, AI.genVillage(en.villageSeed, en.palaceLvl, en.arch));
      }
      netBoot();
      checkStreak();
      return;
    }
    if (load() && state && state.name) {
      E.tick(state);
      showScreen('village');
      switchTab('village');
      netBoot();
      checkStreak();
    } else {
      showScreen('start');
      netBoot();
    }
  }
  $('btn-start').addEventListener('click', function () {
    var name = ($('input-name').value || '').trim() || 'غازي';
    state = E.newGame(name);
    save();
    showScreen('village');
    switchTab('village');
    netBoot();
    toast('أهلاً يا ' + name + '! 🏰');
  });
  $('input-name').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') $('btn-start').click();
  });
  $('btn-google').addEventListener('click', function () {
    if (!NET || !NET.isReady()) { toast('الأونلاين مش متاح دلوقتي، جرّب كضيف'); return; }
    toast('جاري تحويلك لجوجل...');
    NET.signInGoogle(function (ok) {
      if (!ok) toast('التسجيل بجوجل مفعّلش، جرّب تاني');
    });
  });
  $('btn-link-google').addEventListener('click', function () {
    if (!NET || !NET.isReady()) return;
    toast('جاري تحويلك لجوجل...');
    NET.linkGoogle(function (ok) {
      if (!ok) toast('الربط مفعّلش، جرّب تاني');
    });
  });


  boot();
})();
