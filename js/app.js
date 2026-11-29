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

  // ---------- SVG icons (no emoji fonts needed) ----------
  var IC = function (p, vb) { return '<svg viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var ICONS = {
    village: IC('<path d="M3 21V11l3-2 2 1.5L12 7l4 3.5L18 9l3 2v10z"/><path d="M10 21v-5a2 2 0 014 0v5"/><path d="M12 7V3m0 0l3 1.2L12 5.4"/>'),
    army: IC('<path d="M4 4l11 11M20 4L9 15"/><path d="M13 17l4 4M11 17l-4 4M15 13l2 2M9 13l-2 2" /><path d="M3 21l2-2M21 21l-2-2"/>'),
    map: IC('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14m6-12v14"/>'),
    menu: IC('<circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/>'),
    missions: IC('<path d="M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    alliance: IC('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    friends: IC('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.6.3 4.5 2.4 4.5 5"/>'),
    trophy: IC('<path d="M8 4h8v6a4 4 0 01-8 0z"/><path d="M8 6H4v1a4 4 0 004 4m8-5h4v1a4 4 0 01-4 4"/><path d="M12 14v4m-4 3h8m-6-3h4"/>'),
    gem: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="#4fc3f7" stroke="#0b6a96" stroke-width="1.4" stroke-linejoin="round"/><path d="M2 9h20M9 3l-2 6 5 12 5-12-2-6" fill="none" stroke="#0b6a96" stroke-width="1.1" stroke-linejoin="round"/></svg>',
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#f5c542" stroke="#a9780a" stroke-width="1.6"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#a9780a" stroke-width="1.2"/><path d="M12 7.5v9M9.6 9.6c0-1 1-1.6 2.4-1.6s2.4.7 2.4 1.6-1 1.5-2.4 1.8-2.4.9-2.4 1.9 1 1.7 2.4 1.7 2.4-.7 2.4-1.7" fill="none" stroke="#a9780a" stroke-width="1.2" stroke-linecap="round"/></svg>',
    food: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V9" stroke="#8a6a1a" stroke-width="1.8" stroke-linecap="round"/><g fill="#e0b13a" stroke="#8a6a1a" stroke-width="1.1"><ellipse cx="12" cy="5" rx="2" ry="3.2"/><ellipse cx="8" cy="9" rx="2" ry="3.2" transform="rotate(-35 8 9)"/><ellipse cx="16" cy="9" rx="2" ry="3.2" transform="rotate(35 16 9)"/><ellipse cx="8.6" cy="14" rx="2" ry="3.2" transform="rotate(-35 8.6 14)"/><ellipse cx="15.4" cy="14" rx="2" ry="3.2" transform="rotate(35 15.4 14)"/></g></svg>',
    wood: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="12" width="19" height="7.5" rx="3.5" fill="#a9692b" stroke="#5a3510" stroke-width="1.4"/><rect x="5.5" y="4.5" width="13" height="7.5" rx="3.5" fill="#c58540" stroke="#5a3510" stroke-width="1.4"/><circle cx="19" cy="15.7" r="2.2" fill="#e8c28a" stroke="#5a3510" stroke-width="1"/><circle cx="16.8" cy="8.2" r="2" fill="#e8c28a" stroke="#5a3510" stroke-width="1"/></svg>',
    stone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19l3-9 6-5 7 4 2 10z" fill="#9aa3ad" stroke="#4b535c" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 10l6 2 7-3M12 12l-1 7" fill="none" stroke="#4b535c" stroke-width="1.1"/></svg>',
    ore: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20l2-8 5-6 7 2 4 12z" fill="#5b6470" stroke="#2c323a" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 11l2-4 3 3-2 5zM15 14l2-3 2 3-2 3z" fill="#f2b632" stroke="#8a5a0a" stroke-width="1"/></svg>',
    tree: '<svg viewBox="0 0 44 54" aria-hidden="true"><rect x="19" y="30" width="7" height="20" rx="2" fill="#7a4a1d" stroke="#46280c" stroke-width="1.6"/><circle cx="22" cy="19" r="14" fill="#2f9e4f" stroke="#1b6a33" stroke-width="2"/><circle cx="12" cy="27" r="9" fill="#3cb55e" stroke="#1b6a33" stroke-width="2"/><circle cx="33" cy="26" r="9.5" fill="#34a855" stroke="#1b6a33" stroke-width="2"/><circle cx="18" cy="14" r="4" fill="#6fd68a" opacity=".6"/></svg>',
    rock: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 36l5-17 12-13 14 6 11 12 0 12z" fill="#a4acb6" stroke="#4b535c" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 19l12 5 14-6M20 24l-3 12M34 18l4 16" fill="none" stroke="#5d6670" stroke-width="1.6"/><path d="M20 6l14 6-14 12z" fill="#c4cbd3" opacity=".7"/></svg>',
    orevein: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 36l4-15 10-14 15 3 12 14 3 12z" fill="#4f5762" stroke="#232930" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 22l5-9 5 6-4 11zM28 26l4-8 5 7-4 8z" fill="#f2b632" stroke="#8a5a0a" stroke-width="1.4"/><path d="M21 12l3 2-3 3z" fill="#7dd3fc"/><circle cx="12" cy="30" r="2" fill="#7dd3fc"/></svg>',
    worker: '<svg viewBox="0 0 56 70" aria-hidden="true"><ellipse cx="26" cy="66" rx="15" ry="3.6" fill="rgba(60,35,10,.35)"/><g class="w-leg2"><rect x="26.5" y="44" width="6" height="19" rx="2.6" fill="#b9763f" stroke="#7a4a22" stroke-width="1.2"/><path d="M24.5 62.5h10l1.5 3H23z" fill="#8a5a2b" stroke="#4a2c0e" stroke-width="1"/></g><g class="w-leg1"><rect x="19" y="44" width="6" height="19" rx="2.6" fill="#c98a55" stroke="#7a4a22" stroke-width="1.2"/><path d="M17 62.5h10l1.5 3H15.500z" fill="#8a5a2b" stroke="#4a2c0e" stroke-width="1"/></g><g class="w-body"><path d="M15 36h22l3 14H12z" fill="#fbf4e2" stroke="#b9a678" stroke-width="1.4"/><path d="M20 38l-1 11M26 38v11M32 38l1 11" stroke="#d9cba3" stroke-width="1"/><rect x="15" y="33" width="22" height="5" rx="2" fill="#1f5fa8" stroke="#0f3c70" stroke-width="1.2"/><rect x="23" y="33.5" width="6" height="4" rx="1" fill="#f5c542" stroke="#a9780a" stroke-width=".8"/><path d="M16 24q10-4 20 0l1 11H15z" fill="#d9985f" stroke="#7a4a22" stroke-width="1.3"/><path d="M18 24q8 8 16 0" fill="none" stroke="#f5c542" stroke-width="2.4"/><path d="M19 25q7 6 14 0" fill="none" stroke="#1f5fa8" stroke-width="1.4"/><g class="w-arm0"><rect x="10" y="25" width="6" height="13" rx="3" fill="#c98a55" stroke="#7a4a22" stroke-width="1.2" transform="rotate(8 13 26)"/></g><g class="w-head"><rect x="22" y="19" width="8" height="6" rx="2" fill="#c98a55"/><ellipse cx="26" cy="13" rx="8.2" ry="8.8" fill="#dfa066" stroke="#7a4a22" stroke-width="1.3"/><path d="M17.600 12.500Q17 3.500 26 3.500T34.400 12.500L34 20 31 14.500Q26 8.500 21 14.500L18 20z" fill="#fbf4e2" stroke="#b9a678" stroke-width="1.3"/><path d="M19 7.500q7-5 14 0M18 10.500q8-5 16 0" fill="none" stroke="#1f5fa8" stroke-width="1.6"/><path d="M17.800 12.600h16.400" stroke="#f5c542" stroke-width="2"/><circle cx="23" cy="15" r="1.1" fill="#2b1a0a"/><circle cx="29.500" cy="15" r="1.1" fill="#2b1a0a"/><path d="M23.500 19q2.500 1.800 5 0" fill="none" stroke="#7a3b22" stroke-width="1.1" stroke-linecap="round"/></g><g class="w-arm"><rect x="35" y="25" width="6" height="13" rx="3" fill="#dfa066" stroke="#7a4a22" stroke-width="1.2" transform="rotate(-20 38 26)"/><g class="w-tool"><path d="M41 36L50 8" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/><path d="M41 36L50 8" stroke="#c28a4a" stroke-width="1" stroke-linecap="round"/><path d="M42 6.500q8-3 11 4l-2.500 1q-2-4-7-2.500z" fill="#8b929b" stroke="#444b55" stroke-width="1.3"/><path d="M42.500 7q5-1.600 8 1" stroke="#d6dbe0" stroke-width="1" fill="none"/><circle cx="41" cy="37" r="3.300" fill="#dfa066" stroke="#7a4a22" stroke-width="1.1"/></g></g></g></svg>',
    plus: IC('<path d="M12 5v14M5 12h14"/>'),
    minus: IC('<path d="M5 12h14"/>'),
    target: IC('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5z" fill="#64748b" stroke="#fff" stroke-width="1.6"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h11a2 2 0 0 1 2 2v13a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6" fill="#fbeecb" stroke="#a9780a" stroke-width="1.6"/><path d="M9 8h7M9 12h7M9 16h5" stroke="#a9780a" stroke-width="1.5" stroke-linecap="round"/><path d="M6 3a2 2 0 0 0-2 2v1h3" fill="none" stroke="#a9780a" stroke-width="1.6"/></svg>',
    swords: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l9 9M20 4l-9 9M6 17l-2 2M18 17l2 2M9 14l-3 3M15 14l3 3" stroke="#c0392b" stroke-width="2.2" stroke-linecap="round"/></svg>',
    chest: '<svg viewBox="0 0 32 28" aria-hidden="true"><path d="M3 12a13 8 0 0126 0v12H3z" fill="#b8742a" stroke="#5a3510" stroke-width="2" stroke-linejoin="round"/><path d="M3 14h26" stroke="#5a3510" stroke-width="2"/><rect x="13" y="12" width="6" height="7" rx="1.2" fill="#f5c542" stroke="#5a3510" stroke-width="1.5"/></svg>',
    boat: '<svg viewBox="0 0 48 44" aria-hidden="true"><path d="M24 4v28" stroke="#5a3510" stroke-width="2.4"/><path d="M26 6c10 4 14 13 16 22H26z" fill="#fff8e1" stroke="#8a6a1a" stroke-width="1.8" stroke-linejoin="round"/><path d="M22 10C14 14 10 22 8 30h14z" fill="#f3e0a8" stroke="#8a6a1a" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 32h40l-6 9H10z" fill="#8a4b14" stroke="#4a2808" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="36" r="2.6" fill="#f5c542"/></svg>'
  };
  function renderIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      if (ICONS[el.dataset.icon] && !el.firstChild) el.innerHTML = ICONS[el.dataset.icon];
    });
  }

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
    D.RES_KEYS.forEach(function (k) { if (cost[k]) parts.push('<i class="ci">' + ICONS[k === 'gold' ? 'coin' : k] + '</i>' + fmt(cost[k])); });
    return parts.join(' ');
  }
  function missingMsg(cost) {
    var m = E.missingList(state, cost);
    if (!m.length) return 'الموارد مش كفاية';
    return 'ناقصك: ' + m.map(function (x) { return D.RES_NAMES[x.k] + ' ' + fmt(x.n); }).join(' · ');
  }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toast._h);
    toast._h = setTimeout(function () { t.classList.add('hidden'); }, 2200);
  }
  function NOW() { return (typeof window !== 'undefined' && window.NKClock) ? window.NKClock.now() : Date.now(); }
  var NET = window.GhazwaNet;
  var SFX = window.GhazwaSfx || { click: function () {}, build: function () {}, collect: function () {}, train: function () {}, war: function () {}, hit: function () {}, win: function () {}, lose: function () {} };
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.btn')) SFX.click();
  });

  var lastBak = 0;
  function save() {
    if (!state) return;
    state.savedAt = NOW();
    if (NET && NET.isReady() && !NET.isAnonymous()) state.cloudUid = NET.getUid();
    var json;
    try { json = JSON.stringify(state); } catch (e) { return; }
    try {
      if (NOW() - lastBak > 60000) { var prev = localStorage.getItem(SAVE_KEY); if (prev) localStorage.setItem(SAVE_KEY + '-bak', prev); lastBak = NOW(); }
      localStorage.setItem(SAVE_KEY, json);
      if (window.NKClock) NKClock.remember();
    } catch (e) {
      if (!save._warned) { save._warned = 1; toast('مساحة التخزين مليانة، التقدم ممكن مايتحفظش'); }
    }
    if (NET && NET.isReady()) { NET.sync(state, D, E); NET.saveFull(state); NET.publishProfile(state.name, E.palaceLevel(state)); }
  }
  function tryParse(key) {
    try { var raw = localStorage.getItem(key); if (!raw) return null; var p = JSON.parse(raw); return p && p.name ? p : null; } catch (e) { return null; }
  }
  function load() {
    var parsed = tryParse(SAVE_KEY), fromBak = false;
    if (!parsed) { parsed = tryParse(SAVE_KEY + '-bak'); fromBak = !!parsed; }
    if (!parsed) return false;
    state = E.migrate(parsed);
    if (fromBak) setTimeout(function () { toast('رجّعنا آخر نسخة محفوظة احتياطياً'); }, 800);
    rebaseClock();
    return true;
  }
  // timestamps in saves follow the trusted (server) clock: shift them once when the device clock was off
  function shiftTimes(o, delta, depth) {
    if (!o || typeof o !== 'object' || depth > 8) return;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (typeof v === 'number') { if (v > 1.4e12 && v < 3e12) o[k] = v + delta; }
      else if (v && typeof v === 'object') shiftTimes(v, delta, (depth || 0) + 1);
    });
  }
  function rebaseClock() {
    if (!state || !window.NKClock || !NKClock.known()) return;
    var off = NKClock.offset(), delta = off - (state.clockApplied || 0);
    if (Math.abs(delta) > 30000) { shiftTimes(state, delta, 0); state.clockApplied = off; save(); if (typeof renderAll === 'function') renderAll(); }
  }
  if (window.NKClock) NKClock.onSynced = rebaseClock;
  window.addEventListener('pagehide', function () { save(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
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
    $('res-wood').textContent = fmt(state.res.wood || 0);
    $('res-stone').textContent = fmt(state.res.stone || 0);
    $('res-ore').textContent = fmt(state.res.ore || 0);
  }

  // ---------- village ----------
  var GOAL_TAB = { collect: 'village', build: 'village', train: 'army', raid: 'map', star: 'map', hunt: 'map', palace2: 'village' };
  function nextGoal() {
    var st = E.questStatus(state);
    if (!st.allDone) return { title: st.quest.text, head: 'طريق الملك ' + (st.idx + 1) + '/' + st.total, ready: st.ready, reward: st.quest.reward, go: GOAL_TAB[st.quest.id] || 'village', quest: true };
    var pal = E.palaceLevel(state);
    if (pal < D.MAX_LEVEL) { var nt = D.PALACE_TIERS[pal + 1]; return { title: 'طوّر القصر لمستوى ' + nt.name, head: 'هدفك الجاي', sub: 'يفتح: ' + nt.unlock, go: 'village' }; }
    var hasElite = state.desert && state.desert.beasts.some(function (x) { return x.elite && x.deadUntil <= NOW(); });
    if (hasElite) return { title: 'اصطد وحش نخبة (عليه نجمة ذهبية)', head: 'هدفك الجاي', sub: 'غنيمته ×٢.٥', go: 'map' };
    return { title: 'انضم لتحالف وحقق هدف الأسبوع', head: 'هدفك الجاي', go: 'alliance' };
  }
  function renderQuestCard() {
    var bar = $('goal-bar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'goal-bar';
      var hud = $('hud'); hud.parentNode.insertBefore(bar, hud.nextSibling);
    }
    if (!state || ['village', 'army', 'map', 'missions', 'friends', 'alliance'].indexOf(tab) < 0) { bar.classList.add('hidden'); return; }
    var g = nextGoal();
    bar.classList.remove('hidden');
    bar.classList.toggle('q-ready', !!g.ready);
    var parts = [];
    if (g.reward) { if (g.reward.gold) parts.push('<span class="ci">' + ICONS.coin + '</span>' + g.reward.gold); if (g.reward.food) parts.push('<span class="ci">' + ICONS.food + '</span>' + g.reward.food); if (g.reward.coins) parts.push('<span class="ci">' + ICONS.gem + '</span>' + g.reward.coins); }
    bar.innerHTML = '<div class="gb-ic">' + ICONS.scroll + '</div><div class="gb-txt"><div class="gb-head">' + g.head + '</div><div class="gb-title">' + g.title + '</div>' +
      (g.sub ? '<div class="gb-sub">' + g.sub + '</div>' : (parts.length ? '<div class="gb-sub">المكافأة: ' + parts.join(' · ') + '</div>' : '')) + '</div>' +
      (g.ready ? '<button class="btn btn-small btn-gold" id="q-claim">استلم</button>' : '<button class="btn btn-small gb-go" id="q-go">روح</button>');
    if (g.ready) {
      $('q-claim').addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (this.disabled) return; this.disabled = true;
        var done = E.claimQuest(state);
        if (!done) return;
        SFX.win(); save();
        if (done.last) {
          openModal('<h3 style="text-align:center">🏆 قائد النيل</h3>' +
            '<p class="result-line">كمّلت طريق الملك كله! بقيت قائد حقيقي لمملكتك 👑</p>' +
            '<div class="modal-actions"><button class="btn btn-gold" id="m-ok">يلا نحكم!</button></div>');
          $('m-ok').addEventListener('click', closeModal);
        } else toast('مهمة كاملة! المكافأة وصلت 🎁');
        renderAll();
      });
    } else {
      $('q-go').addEventListener('click', function () { switchTab(g.go); });
    }
  }

  function renderEventBanner() {
    var host = $('screen-village');
    if (!host) return;
    var b = $('event-banner');
    if (!E.nileEventActive(NOW())) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('div');
      b.id = 'event-banner';
      b.className = 'card';
      b.style.cssText = 'background:linear-gradient(135deg,#d4a017,#f0c040);color:#3a2a00;text-align:center;font-weight:bold;border:2px solid #8a6a00';
      host.insertBefore(b, host.firstChild);
    }
    b.innerHTML = '⚱️ كنز النيل! الغنائم مضاعفة ×' + D.NILE_EVENT.LOOT_MULT + ' — ينتهي بعد ' + fmtTime(E.nileEventEndsAt(NOW()) - NOW()) + ' ⏳';
  }

  var villageKey = '';
  var SMOKERS = { barracks: [[78, 8]], mine: [[70, 12], [30, 10]], camp: [[50, 22]], palace: [[18, 8], [82, 8]], storage: [] };
  function lifeLayer(grid) {
    var L = grid.querySelector('.v-life');
    if (L) return L;
    L = document.createElement('div'); L.className = 'v-life';
    var paths = [
      { y: 8, a: 6, b: 86, d: 26 }, { y: 47, a: 4, b: 70, d: 31 }, { y: 62, a: 20, b: 92, d: 23 },
      { y: 88, a: 2, b: 80, d: 29 }, { y: 30, a: 10, b: 60, d: 34 }, { y: 75, a: 8, b: 50, d: 28 }
    ];
    var n = Math.min(6, 2 + Math.floor(state.buildings.length / 3));
    for (var i = 0; i < n; i++) {
      var p = paths[i], w = document.createElement('div');
      w.className = 'v-walker';
      w.style.cssText = 'top:' + p.y + '%;--a:' + p.a + '%;--b:' + p.b + '%;animation-duration:' + p.d + 's;animation-delay:-' + (i * 7) + 's';
      w.innerHTML = '<div class="wm-unit walking v-u"><div class="wu-fig">' + ICONS.worker + '</div></div>';
      L.appendChild(w);
    }
    grid.appendChild(L);
    return L;
  }
  function renderVillage() {
    renderEventBanner();
    renderQuestCard();
    var grid = $('village-grid');
    var nowT = NOW();
    var key = placing + '|' + state.buildings.map(function (b) { return [b.id, b.type, b.x, b.y, b.lvl, b.readyAt ? 1 : 0, (b.stored || 0) >= 1 ? 1 : 0].join(','); }).join(';');
    if (key === villageKey && grid.querySelector('.bld')) {
      // same layout: only refresh the timers and progress bars so animations keep running
      state.buildings.forEach(function (b) {
        if (!b.readyAt) return;
        var el = grid.querySelector('.bld[data-id="' + b.id + '"]'); if (!el) return;
        var t = el.querySelector('.b-timer'); if (t) t.textContent = fmtTime(b.readyAt - nowT);
        var p = el.querySelector('.b-prog > div');
        if (p) { var st = b.startedAt || (b.readyAt - 60000); p.style.width = Math.max(4, Math.min(100, (nowT - st) / (b.readyAt - st) * 100)) + '%'; }
      });
      return;
    }
    villageKey = key;
    grid.classList.toggle('wall-mode', placing === 'wall');
    Array.prototype.slice.call(grid.children).forEach(function (ch) { if (!ch.classList.contains('v-life')) grid.removeChild(ch); });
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
    var life = lifeLayer(grid);
    life.style.display = placing ? 'none' : '';
    // buildings
    state.buildings.forEach(function (b) {
      var cfg = D.BUILDINGS[b.type];
      var el = document.createElement('div');
      var lvl = E.lvlOf(b);
      el.className = 'bld b-size' + cfg.size + (b.readyAt ? ' working' : '') + ' lv' + lvl;
      el.dataset.id = b.id;
      el.style.gridColumn = (b.x + 1) + ' / span ' + cfg.size;
      el.style.gridRow = (b.y + 1) + ' / span ' + cfg.size;
      var ART = { palace: 1, mine: 1, farm: 1, storage: 1, barracks: 1, camp: 1, tower: 1, wall: 1 };
      var html = ART[b.type]
        ? '<img class="b-img" src="assets/bld-' + b.type + '.png" alt="">'
        : '<span class="b-emoji">' + cfg.emoji + '</span>';
      if (ART[b.type]) el.classList.add('has-art');
      if (b.readyAt) {
        var st = b.startedAt || (b.readyAt - 60000);
        html += '<span class="b-scaf"></span><span class="b-hammer"><span class="wm-unit mining v-u"><span class="wu-fig">' + ICONS.worker + '</span></span></span><span class="b-dust"><i></i><i></i><i></i></span>' +
          '<span class="b-prog"><div style="width:' + Math.max(4, Math.min(100, (nowT - st) / (b.readyAt - st) * 100)) + '%"></div></span>' +
          '<span class="b-timer">' + fmtTime(b.readyAt - nowT) + '</span>';
      } else {
        if (b.type !== 'wall') html += '<span class="b-lvl l' + lvl + '"><b>' + lvl + '</b></span>';
        var sm = SMOKERS[b.type];
        if (sm && sm.length && b.type !== 'wall') sm.forEach(function (p) { html += '<span class="b-smoke" style="left:' + p[0] + '%;top:' + p[1] + '%"><i></i><i></i><i></i></span>'; });
        if ((b.type === 'mine' || b.type === 'farm') && (b.stored || 0) >= 1) {
          html += '<span class="b-collect">' + (b.type === 'mine' ? '🪙' : '🌾') + '</span>';
        }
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
    var nowT = NOW();
    var html = '<div class="row-flex"><img class="b-modal-img" src="assets/bld-' + b.type + '.png" alt="">' +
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
      if (!afford) actions += '<div class="cost no" style="text-align:center">' + missingMsg(next.cost) + '</div>';
    } else if (b.lvl >= cfg.levels.length) {
      actions += '<div class="muted" style="text-align:center">وصل لأعلى مستوى ⭐</div>';
    } else {
      actions += '<div class="muted" style="text-align:center">طوّر القصر الأول 🏰</div>';
    }
    actions += '<button class="btn" id="m-close">رجوع</button>';
    if (b.type === 'palace') {
      var tr = D.PALACE_TIERS[b.lvl], tn = D.PALACE_TIERS[b.lvl + 1];
      html += '<div class="card"><div class="muted">رتبتك الحالية</div><b>' + tr.name + ' (مستوى ' + b.lvl + ')</b><div class="muted">فاتح: ' + tr.unlock + '</div>' + (tn ? '<div class="muted" style="margin-top:4px">الرتبة الجاية: <b>' + tn.name + '</b> تفتح: ' + tn.unlock + '</div>' : '') + '</div>';
    }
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
        '<img class="b-modal-img" src="assets/bld-' + type + '.png" alt="">' +
        '<div class="grow"><b>' + cfg.name + '</b><div class="muted">' + cfg.desc + '</div></div>' +
        '<span class="cost' + (afford ? '' : ' no') + '">' + costText(cost) + '</span></div>';
    });
    html += '<button class="btn" id="m-close">رجوع</button></div>';
    openModal(html);
    $('modal').querySelectorAll('.build-opt').forEach(function (el) {
      el.addEventListener('click', function () {
        var type = el.dataset.type;
        var cfg = D.BUILDINGS[type];
        if (!E.canAfford(state, cfg.levels[0].cost)) { toast(missingMsg(cfg.levels[0].cost)); return; }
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
    var nowT = NOW();
    state.training.forEach(function (item, i) {
      var t = D.TROOPS[item.troop];
      var div = document.createElement('div');
      div.className = 'queue-item';
      div.innerHTML = '<img class="u-img sm" src="assets/unit-' + item.troop + '.png" alt=""><span class="grow">' + t.name + ' ×' + item.count + '</span>' +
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

  // ---------- الخريطة الكبيرة (قلاع + لاعبين + أصدقاء + وحوش في خريطة واحدة) ----------
  var WORLD_W = 2400, WORLD_H = 1800;
  var wm = { s: 0.8, tx: 0, ty: 0, ready: false, items: {}, friends: {}, key: '', raf: 0, pts: new Map(), moved: false, lastDist: 0, terrain: false };
  var friendList = [];
  var BEAST_PX = { scorpion: 20, hyena: 26, cobra: 24, crocodile: 32 };

  function hashStr(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function polar(uid, rMin, rMax) {
    var rnd = BT.mulberry32(hashStr(uid));
    var a = rnd() * Math.PI * 2, r = rMin + rnd() * (rMax - rMin);
    return { x: Math.max(110, Math.min(WORLD_W - 110, WORLD_W / 2 + Math.cos(a) * r * 1.35)), y: Math.max(110, Math.min(WORLD_H - 110, WORLD_H / 2 + Math.sin(a) * r)) };
  }
  function nudgeFromMe(p) {
    var dx = p.x - WORLD_W / 2, dy = p.y - WORLD_H / 2, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 170) { var k = 170 / (d || 1); if (!d) { dx = 1; dy = 0; k = 170; } p.x = WORLD_W / 2 + dx * k; p.y = WORLD_H / 2 + dy * k; }
    return p;
  }

  function drawTerrain() {
    if (wm.terrain) return;
    wm.terrain = true;
    var cv = $('wm-canvas'), c = cv.getContext('2d');
    var rnd = BT.mulberry32(777);
    var g = c.createLinearGradient(0, 0, WORLD_W, WORLD_H);
    g.addColorStop(0, '#e9cf98'); g.addColorStop(0.5, '#efd9a6'); g.addColorStop(1, '#e2c286');
    c.fillStyle = g; c.fillRect(0, 0, WORLD_W, WORLD_H);
    var noiseN = 6000;
    for (var q = 0; q < noiseN; q++) { c.fillStyle = 'rgba(' + (rnd() < .5 ? '255,245,215' : '150,110,55') + ',' + (0.05 + rnd() * 0.1).toFixed(2) + ')'; c.fillRect(rnd() * WORLD_W, rnd() * WORLD_H, 2 + rnd() * 5, 1 + rnd() * 3); }
    decor();
    function decor() {
      var i, x, y;
      // natural desert ground: tonal patches, gravel fields, cracked clay, wind ripples
      for (i = 0; i < 150; i++) {
        x = rnd() * WORLD_W; y = rnd() * WORLD_H;
        var pr = 90 + rnd() * 230, pale = rnd() < .5;
        c.save(); c.translate(x, y); c.scale(1, .55 + rnd() * .3);
        var pg = c.createRadialGradient(0, 0, 0, 0, 0, pr);
        pg.addColorStop(0, pale ? 'rgba(255,243,210,.30)' : 'rgba(176,128,70,.22)'); pg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = pg; c.beginPath(); c.arc(0, 0, pr, 0, 7); c.fill(); c.restore();
      }
      for (i = 0; i < 46; i++) { // gravel (hamada) patches
        x = rnd() * WORLD_W; y = rnd() * WORLD_H;
        var gw = 70 + rnd() * 150, gh = gw * (.5 + rnd() * .3), pn = Math.round(gw * gh / 90);
        c.fillStyle = 'rgba(140,108,72,.14)'; c.beginPath(); c.ellipse(x, y, gw, gh, rnd() * .6 - .3, 0, 7); c.fill();
        for (var k2 = 0; k2 < pn; k2++) {
          var ga = rnd() * 6.283, gd = Math.sqrt(rnd()), px2 = x + Math.cos(ga) * gw * gd, py2 = y + Math.sin(ga) * gh * gd, ps2 = 1.2 + rnd() * 3.2;
          c.fillStyle = 'rgba(70,50,30,.28)'; c.beginPath(); c.ellipse(px2 + 1, py2 + 1.2, ps2, ps2 * .65, 0, 0, 7); c.fill();
          var tone = 120 + Math.floor(rnd() * 70);
          c.fillStyle = 'rgb(' + tone + ',' + (tone - 22) + ',' + (tone - 52) + ')'; c.beginPath(); c.ellipse(px2, py2, ps2, ps2 * .7, 0, 0, 7); c.fill();
          c.fillStyle = 'rgba(255,240,210,.45)'; c.fillRect(px2 - ps2 * .4, py2 - ps2 * .5, ps2 * .5, ps2 * .3);
        }
      }
      for (i = 0; i < 14; i++) { // dry cracked clay
        x = 100 + rnd() * (WORLD_W - 200); y = 100 + rnd() * (WORLD_H - 200);
        var cw = 50 + rnd() * 80;
        c.fillStyle = 'rgba(225,200,150,.35)'; c.beginPath(); c.ellipse(x, y, cw, cw * .6, 0, 0, 7); c.fill();
        c.strokeStyle = 'rgba(110,80,40,.38)'; c.lineWidth = 1.2;
        for (var k3 = 0; k3 < 28; k3++) {
          var ca = rnd() * 6.283, cd = Math.sqrt(rnd()) * cw, cx2 = x + Math.cos(ca) * cd, cy2 = y + Math.sin(ca) * cd * .6, cl = 8 + rnd() * 16, a0 = rnd() * 6.283;
          c.beginPath(); c.moveTo(cx2, cy2);
          for (var br = 0; br < 3; br++) { var ba = a0 + br * 2.1 + (rnd() - .5) * .6; c.moveTo(cx2, cy2); c.lineTo(cx2 + Math.cos(ba) * cl, cy2 + Math.sin(ba) * cl * .7); }
          c.stroke();
        }
      }
      for (i = 0; i < 420; i++) { // wind ripples
        x = rnd() * WORLD_W; y = rnd() * WORLD_H;
        var rl = 40 + rnd() * 70, ra = -.35 + rnd() * .15, rows = 4 + Math.floor(rnd() * 6);
        for (var rr2 = 0; rr2 < rows; rr2++) {
          var ox = x + rr2 * 3, oy = y + rr2 * 7;
          c.strokeStyle = 'rgba(120,85,40,.16)'; c.lineWidth = 1.4;
          c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(ox + rl / 2, oy + Math.sin(ra) * rl / 2 - 4, ox + rl, oy + Math.sin(ra) * rl); c.stroke();
          c.strokeStyle = 'rgba(255,248,225,.32)'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(ox, oy - 1.5); c.quadraticCurveTo(ox + rl / 2, oy + Math.sin(ra) * rl / 2 - 5.5, ox + rl, oy + Math.sin(ra) * rl - 1.5); c.stroke();
        }
      }
      // dunes
      c.lineCap = 'round';
      for (i = 0; i < 160; i++) {
        x = rnd() * WORLD_W; y = rnd() * WORLD_H;
        var w = 35 + rnd() * 70;
        c.strokeStyle = 'rgba(255,248,225,.5)'; c.lineWidth = 5;
        c.beginPath(); c.arc(x, y, w, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
        c.strokeStyle = 'rgba(160,120,60,.25)'; c.lineWidth = 4;
        c.beginPath(); c.arc(x + 8, y + 10, w, Math.PI * 1.15, Math.PI * 1.65); c.stroke();
      }
      // the Nile: a wide winding river from south to north
      function river(wd, col, off) {
        c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(1900 + off, WORLD_H + 40);
        c.bezierCurveTo(1500 + off, 1500, 2100 + off, 1150, 1650 + off, 800);
        c.bezierCurveTo(1300 + off, 500, 1750 + off, 250, 1450 + off, -40);
        c.stroke();
      }
      river(150, 'rgba(120,170,90,.55)', 0);
      river(112, '#9fd3d8', 0);
      river(86, '#4aa3c7', 0);
      river(30, 'rgba(255,255,255,.28)', 0);
      // realistic boulders and clusters on the ground (skip the river)
      function dry(px, py) { var d = c.getImageData(Math.max(0, Math.min(WORLD_W - 1, px)), Math.max(0, Math.min(WORLD_H - 1, py)), 1, 1).data; return d[2] < d[0] + 10; }
      var rr3 = 0;
      function rockSpot(px, py, size, kind) { if (px < 40 || py < 40 || px > WORLD_W - 40 || py > WORLD_H - 40 || !dry(Math.round(px), Math.round(py))) return; NKRocks.scatter(c, px, py, size, 3000 + (rr3++), kind); }
      for (i = 0; i < 16; i++) { // rocky badlands: big boulder + satellites
        x = 120 + rnd() * (WORLD_W - 240); y = 120 + rnd() * (WORLD_H - 240);
        var bn = 4 + Math.floor(rnd() * 5);
        for (var k = 0; k < bn; k++) rockSpot(x + (rnd() - .5) * 190, y + (rnd() - .5) * 110, k === 0 ? 46 + rnd() * 24 : 12 + rnd() * 30, rnd() < .35 ? 'sand' : 'stone');
      }
      for (i = 0; i < 90; i++) rockSpot(rnd() * WORLD_W, rnd() * WORLD_H, 9 + rnd() * 22, rnd() < .3 ? 'sand' : 'stone');
      // oases + palms + ruins (drawn shapes, no emoji fonts)
      function palm(px, py, sc) {
        c.strokeStyle = '#7a5226'; c.lineWidth = 4 * sc; c.beginPath(); c.moveTo(px, py + 22 * sc); c.quadraticCurveTo(px + 4 * sc, py + 8 * sc, px, py - 6 * sc); c.stroke();
        c.fillStyle = '#2f8f4e'; c.strokeStyle = '#1f6a38'; c.lineWidth = 1;
        for (var l = 0; l < 6; l++) { var an = l * Math.PI / 3 + .3; c.beginPath(); c.moveTo(px, py - 6 * sc); c.quadraticCurveTo(px + Math.cos(an) * 14 * sc, py - 6 * sc + Math.sin(an) * 8 * sc - 8 * sc, px + Math.cos(an) * 24 * sc, py - 6 * sc + Math.sin(an) * 14 * sc); c.quadraticCurveTo(px + Math.cos(an) * 12 * sc, py - 6 * sc + Math.sin(an) * 7 * sc, px, py - 6 * sc); c.fill(); }
      }
      function rock(px, py, sc) { c.fillStyle = '#9b8a74'; c.strokeStyle = '#6f6050'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px - 12 * sc, py + 8 * sc); c.lineTo(px - 7 * sc, py - 6 * sc); c.lineTo(px + 4 * sc, py - 9 * sc); c.lineTo(px + 13 * sc, py + 8 * sc); c.closePath(); c.fill(); c.stroke(); }
      function cactus(px, py, sc) { c.strokeStyle = '#3f9a57'; c.lineWidth = 6 * sc; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, py + 16 * sc); c.lineTo(px, py - 12 * sc); c.moveTo(px, py + 2 * sc); c.lineTo(px - 9 * sc, py + 2 * sc); c.lineTo(px - 9 * sc, py - 6 * sc); c.moveTo(px, py - 2 * sc); c.lineTo(px + 9 * sc, py - 2 * sc); c.lineTo(px + 9 * sc, py - 9 * sc); c.stroke(); }
      function pillar(px, py, sc) { c.fillStyle = '#d8c398'; c.strokeStyle = '#8c7646'; c.lineWidth = 1.5; c.fillRect(px - 6 * sc, py - 14 * sc, 12 * sc, 28 * sc); c.strokeRect(px - 6 * sc, py - 14 * sc, 12 * sc, 28 * sc); c.fillRect(px - 9 * sc, py - 17 * sc, 18 * sc, 5 * sc); }
      function pyramid(px, py, w) { c.fillStyle = '#e3c27a'; c.strokeStyle = '#8c6a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(px - w, py + w * .6); c.lineTo(px, py - w * .7); c.lineTo(px + w, py + w * .6); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(120,80,20,.35)'; c.beginPath(); c.moveTo(px, py - w * .7); c.lineTo(px + w, py + w * .6); c.lineTo(px + w * .1, py + w * .6); c.closePath(); c.fill(); }
      for (i = 0; i < 6; i++) {
        x = 150 + rnd() * (WORLD_W - 300); y = 150 + rnd() * (WORLD_H - 300);
        c.fillStyle = 'rgba(90,160,110,.55)'; c.beginPath(); c.ellipse(x, y, 90, 60, 0, 0, 7); c.fill();
        c.fillStyle = '#6fc1d4'; c.beginPath(); c.ellipse(x, y, 42, 26, 0, 0, 7); c.fill();
        palm(x - 55, y - 12, 1.3); palm(x + 52, y - 6, 1.2); palm(x + 5, y - 38, 1.1);
      }
      for (i = 0; i < 90; i++) {
        x = rnd() * WORLD_W; y = rnd() * WORLD_H; var kind = Math.floor(rnd() * 5), sc = .6 + rnd() * .6;
        if (kind < 3) cactus(x, y, sc * .8); else pillar(x, y, sc * .8);
      }
      // pyramids landmark (north-west)
      c.textAlign = 'center';
      pyramid(330, 300, 85); pyramid(440, 345, 55); pyramid(240, 350, 45);
      c.font = 'bold 26px sans-serif'; c.fillStyle = 'rgba(90,60,20,.7)'; c.fillText('أهرامات الجيزة', 335, 415);
      c.fillText('نهر النيل', 1700, 790);
      // map edge frame
      c.strokeStyle = 'rgba(120,80,20,.8)'; c.lineWidth = 14; c.strokeRect(7, 7, WORLD_W - 14, WORLD_H - 14);
    }
  }

  function applyView() {
    var vw = $('wm-view').clientWidth, vh = $('wm-view').clientHeight;
    if (!vw || !vh) return;
    var minS = Math.max(vw / WORLD_W, vh / WORLD_H);
    wm.s = Math.max(minS, Math.min(1.8, wm.s));
    var w = WORLD_W * wm.s, h = WORLD_H * wm.s;
    wm.tx = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, wm.tx));
    wm.ty = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, wm.ty));
    var wd = $('wm-world');
    wd.style.transform = 'translate(' + wm.tx + 'px,' + wm.ty + 'px) scale(' + wm.s + ')';
    wd.style.setProperty('--ms', Math.pow(wm.s, -0.3).toFixed(3));
    wd.classList.toggle('far', wm.s < 0.55);
    if (!wm.raf) wm.raf = requestAnimationFrame(function () { wm.raf = 0; drawMini(); });
  }
  function zoomAt(f, cx, cy) {
    var ns = Math.max(0.1, Math.min(1.8, wm.s * f));
    var wx = (cx - wm.tx) / wm.s, wy = (cy - wm.ty) / wm.s;
    wm.s = ns; wm.tx = cx - wx * ns; wm.ty = cy - wy * ns;
    applyView();
  }
  function centerOn(x, y, s) {
    var vw = $('wm-view').clientWidth, vh = $('wm-view').clientHeight;
    if (s) wm.s = s;
    wm.tx = vw / 2 - x * wm.s; wm.ty = vh / 2 - y * wm.s;
    applyView();
  }
  function drawMini() {
    var mc = $('wm-mini'); if (!mc) return;
    var c = mc.getContext('2d'), W = mc.width, H = mc.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#e8cf9a'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4aa3c7'; c.fillRect(W * 0.62, 0, W * 0.07, H);
    var kx = W / WORLD_W, ky = H / WORLD_H;
    Object.keys(wm.items).forEach(function (id) {
      var it = wm.items[id];
      if (it.kind === 'beast') return;
      c.fillStyle = it.kind === 'me' ? '#ffd700' : it.kind === 'friend' ? '#22c55e' : it.kind === 'player' ? '#2563eb' : '#7a6a55';
      var r = it.kind === 'me' ? 4 : 3;
      c.beginPath(); c.arc(it.x * kx, it.y * ky, r, 0, 7); c.fill();
      if (it.kind === 'me') { c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke(); }
    });
    var vw = $('wm-view').clientWidth, vh = $('wm-view').clientHeight;
    c.strokeStyle = '#c0392b'; c.lineWidth = 2;
    c.strokeRect((-wm.tx / wm.s) * kx, (-wm.ty / wm.s) * ky, (vw / wm.s) * kx, (vh / wm.s) * ky);
  }

  function addItem(id, kind, x, y, html, onTap, cls) {
    var el = document.createElement('div');
    el.className = 'wm-item wm-' + kind + (cls ? ' ' + cls : '');
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.zIndex = kind === 'beast' || kind === 'chest' ? 2 : (kind === 'me' ? 6 : 4);
    el.innerHTML = html;
    el.addEventListener('click', function (e) { if (wm.moved) return; e.stopPropagation(); onTap(); });
    $('wm-items').appendChild(el);
    wm.items[id] = { el: el, kind: kind, x: x, y: y };
    return el;
  }
  function starsOf(n) { var st = ''; for (var i = 0; i < 4; i++) st += i < n ? '★' : '☆'; return st; }

  function worldPlayers() { return window.__testPlayers || onlineEntries; }

  function buildWorld() {
    var items = $('wm-items');
    items.innerHTML = ''; wm.items = {};
    if (!mapEntries) mapEntries = AI.genMap(MAP_SEED, state.name);
    var myPal = E.palaceLevel(state);
    var lootMult = E.nileEventActive(NOW()) ? D.NILE_EVENT.LOOT_MULT : 1;
    var i;
    // AI kingdoms
    mapEntries.filter(function (e2) { return e2.kind === 'ai'; }).forEach(function (e2) {
      var p = nudgeFromMe({ x: e2.x * 24, y: e2.y * 18 });
      e2._x = p.x; e2._y = p.y;
      var best = (state.bestStars || {})[e2.id] || 0;
      addItem(e2.id, 'ai', p.x, p.y,
        '<img src="assets/bld-palace.png" style="width:' + (62 + e2.palaceLvl * 8) + 'px" alt=""><div class="wm-name">' + esc(e2.name) + '</div><div class="wm-lvl">' + starsOf(e2.palaceLvl) + (best ? ' ' + '⭐'.repeat(best) : '') + '</div>' + threatChip(e2) + '<span class="tap-ring"></span>',
        function () { attackPrep(e2); });
    });
    // event barge
    if (lootMult > 1) {
      var barge = { id: 'nile-barge', kind: 'ai', name: '⚱️ سفينة كنز النيل', arch: 'rich', palaceLvl: D.NILE_EVENT.BARGE_PAL, villageSeed: D.NILE_EVENT.BARGE_SEED };
      addItem('nile-barge', 'barge', 1640, 800, '<div class="wm-barge">' + ICONS.boat + '</div><div class="wm-name">كنز النيل ×٢</div>', function () { attackPrep(barge); });
    }
    // real players + friends
    worldPlayers().forEach(function (e2) {
      var isF = !!wm.friends[e2.id];
      var p = nudgeFromMe(isF ? polar(e2.id, 240, 420) : polar(e2.id, 320, 760));
      var shielded = e2.snapshot && e2.snapshot.createdAt && (NOW() - e2.snapshot.createdAt < 172800000);
      addItem('p-' + e2.id, isF ? 'friend' : 'player', p.x, p.y,
        '<img src="assets/bld-palace.png" style="width:' + (62 + e2.palaceLvl * 8) + 'px" alt="">' + (isF ? '<div class="wm-badge">صديق</div>' : '') + (shielded ? '<div class="wm-badge sh">' + ICONS.shield + '</div>' : '') +
        '<div class="wm-name">' + esc(e2.name) + '</div><div class="wm-lvl">' + starsOf(e2.palaceLvl) + '</div>' + (isF ? '' : threatChip(e2)) + '<span class="tap-ring"></span>',
        function () { playerTap(e2, isF, shielded); });
    });
    // me
    addItem('me', 'me', WORLD_W / 2, WORLD_H / 2,
      '<div class="wm-ring"></div><img src="assets/bld-palace.png" style="width:' + (96 + myPal * 6) + 'px" alt=""><div class="wm-name">' + esc(state.name) + ' (أنت)</div><div class="wm-lvl">' + starsOf(myPal) + '</div>',
      function () {
        openModal('<h3>👑 قلعتك: ' + esc(state.name) + '</h3><div class="muted">مستوى القصر ' + myPal + '</div><div class="modal-actions"><button class="btn btn-primary" id="m-go">ادخل القرية 🏰</button><button class="btn" id="m-close">رجوع</button></div>');
        $('m-go').addEventListener('click', function () { closeModal(); switchTab('village'); });
        $('m-close').addEventListener('click', closeModal);
      });
    // beasts + chests
    E.genDesert(state, NOW());
    state.desert.beasts.forEach(function (b) {
      var cfg = D.BEASTS[b.type], hp0 = E.huntPreview(state, b), tcls = hp0.locked ? 'lock' : hp0.canWin ? 'ok' : 'hard';
      var pips = ''; for (var pp = 0; pp < hp0.minPal; pp++) pips += '<i></i>';
      addItem(b.id, 'beast', b.x, b.y, '<div class="bthreat bt-' + tcls + (b.elite ? ' elite' : '') + '">' + pips + (b.elite ? '<b>★</b>' : '') + '</div><div class="bw"><img src="assets/beast-' + b.type + '.png" style="width:' + BEAST_PX[b.type] + 'px" alt=""></div><span class="beast-name">' + cfg.name + '</span><span class="beast-timer hidden"></span><span class="wm-hunting hidden">' + ICONS.swords + '</span>',
        function () { if (b.deadUntil <= NOW()) huntModal(b); else toast('الوحش ده اتصاد، هيرجع بعد ' + fmtTime(b.deadUntil - NOW())); });
      var bi = wm.items[b.id]; if (b.elite) bi.el.classList.add('elite-beast'); bi.beast = b; bi.hx = b.x; bi.hy = b.y; bi.cx = b.x; bi.cy = b.y; bi.tx = b.x; bi.ty = b.y; bi.wait = Math.random() * 1.5; bi.sp = 34 + Math.random() * 26; bi.flip = 1;
    });
    (state.desert.chests || []).forEach(function (ch) {
      addItem(ch.id, 'chest', ch.x, ch.y, '<div class="wm-chest">' + ICONS.chest + '</div>',
        function () {
          if (ch.nextAt > NOW()) { toast('الكنز ده اتاخد، يرجع بعد ' + fmtTime(ch.nextAt - NOW())); return; }
          var cap = E.storageCap(state);
          state.res.gold = Math.min(cap, state.res.gold + ch.gold); state.res.food = Math.min(cap, state.res.food + ch.food);
          ch.nextAt = NOW() + 1800000; SFX.win();
          toast('لقيت كنز! +🪙' + ch.gold + ' +🌾' + ch.food); save(); renderHud(); updateWorld();
        });
      wm.items[ch.id].chest = ch;
    });
    // gatherable nodes
    E.genNodes(state);
    state.nodes.list.forEach(function (n) {
      var ic = n.type === 'tree' ? 'tree' : n.type === 'stone' ? 'rock' : 'orevein';
      var tv = n.type === 'tree' ? treeVar(n.id) : 0, nsvg = n.type === 'tree' ? TREE_SVGS[tv] : '<img class="rk" src="' + NKRocks.sprite(n.type === 'ore' ? 'ore' : 'stone', treeVar(n.id) % 5, 1) + '" alt="">';
      addItem(n.id, 'node', n.x, n.y, '<div class="wm-nd nd-' + n.type + '"' + (n.type === 'tree' ? ' style="width:' + TREE_W[tv] + 'px"' : '') + '>' + nsvg + '</div><span class="nd-tag">' + D.NODE_TYPES[n.type].name + '</span>', function () { sendUnitToNode(n); });
      wm.items[n.id].node = n;
    });
    // my worker unit
    addItem('unit', 'unit', state.unit.x, state.unit.y, '<div class="wu-bar hidden"><div></div></div><div class="bw wu-fig">' + ICONS.worker + '</div><div class="wm-name wu-name">عاملك</div>', function () {});
    wm.items.unit.el.style.zIndex = 7;
    wm.key = worldKey();
    updateWorld();
    drawMini();
    applyView();
  }


  // ---------- my worker: walk anywhere, gather from trees and rocks ----------
  var UNIT_SPEED = 150;
  function clampW(x, y) { return { x: Math.max(40, Math.min(WORLD_W - 40, x)), y: Math.max(40, Math.min(WORLD_H - 40, y)) }; }
  function setUnitTarget(x, y) {
    var p = clampW(x, y);
    wm.u = wm.u || {};
    wm.u.tx = p.x; wm.u.ty = p.y; wm.u.moving = true; wm.u.gathering = false;
    var u = wm.items.unit;
    if (u) u.el.querySelector('.wu-bar').classList.add('hidden');
    var m = $('wm-target');
    if (!m) { m = document.createElement('div'); m.id = 'wm-target'; $('wm-items').appendChild(m); }
    m.style.left = p.x + 'px'; m.style.top = p.y + 'px'; m.className = 'on';
  }
  function sendUnitToNode(n) {
    if (n.nextAt > NOW()) { toast('اتجمّع، هيرجع بعد ' + fmtTime(n.nextAt - NOW())); return; }
    setUnitTarget(n.x + 18, n.y + 12);
    wm.u.act = n.id;
    toast('عاملك رايح لـ' + D.NODE_TYPES[n.type].name);
  }
  function unitStep(dt) {
    var u = wm.items.unit;
    if (!u || !wm.u || !state) return;
    var r = wm.u, st = state.unit;
    var nowT = NOW();
    if (r.moving) {
      var dx = r.tx - st.x, dy = r.ty - st.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 4) {
        r.moving = false;
        var m = $('wm-target'); if (m) m.className = '';
        if (r.act) {
          var nd = wm.items[r.act] && wm.items[r.act].node;
          if (!nd || nd.nextAt > nowT) { r.act = null; }
          else { r.gathering = true; r.t0 = nowT; u.el.querySelector('.wu-bar').classList.remove('hidden'); }
        }
      } else {
        var stp = Math.min(d, UNIT_SPEED * dt);
        st.x += dx / d * stp; st.y += dy / d * stp;
        if (Math.abs(dx) > 1) { var f = dx > 0 ? 1 : -1; if (f !== r.flip) { r.flip = f; u.el.querySelector('.wu-fig').style.transform = 'scaleX(' + f + ')'; } }
        u.el.style.left = st.x + 'px'; u.el.style.top = st.y + 'px';
        u.x = st.x; u.y = st.y;
      }
    }
    u.el.classList.toggle('walking', !!r.moving);
    u.el.classList.toggle('mining', !!r.gathering);
    if (r.gathering) {
      var nd2 = wm.items[r.act].node, cfg = D.NODE_TYPES[nd2.type];
      var pr = (nowT - r.t0) / cfg.time;
      u.el.querySelector('.wu-bar div').style.width = Math.min(100, pr * 100) + '%';
      if (pr >= 1) {
        r.gathering = false; r.act = null;
        u.el.querySelector('.wu-bar').classList.add('hidden');
        var res = E.gatherNode(state, nd2.id, nowT);
        if (res.ok) { SFX.collect(); toast('+' + res.amount + ' ' + D.RES_NAMES[res.res]); save(); renderHud(); updateWorld(); }
      }
    }
  }


  var TREE_SVGS = [
    // tall palm
    '<svg viewBox="0 0 60 120" aria-hidden="true"><path d="M28 118 Q33 70 30 36 L35 36 Q38 72 36 118Z" fill="#8a5a2b" stroke="#4a2c0e" stroke-width="1.5"/><path d="M31 34 Q8 22 2 38 Q18 28 31 38Z M33 34 Q56 20 59 36 Q44 28 33 38Z M32 33 Q20 6 6 8 Q22 12 32 34Z M33 33 Q46 6 58 10 Q44 14 34 34Z M32 32 Q30 2 32 0 Q36 8 33 33Z" fill="#2f9e4f" stroke="#1b6a33" stroke-width="1.4"/><circle cx="31" cy="38" r="3" fill="#a06a2c"/><circle cx="36" cy="40" r="2.6" fill="#a06a2c"/></svg>',
    // short palm
    '<svg viewBox="0 0 70 80" aria-hidden="true"><path d="M30 78 Q36 56 33 38 L38 38 Q41 56 40 78Z" fill="#9a6a35" stroke="#4a2c0e" stroke-width="1.5"/><path d="M34 38 Q8 26 2 44 Q20 32 34 42Z M37 38 Q64 24 68 42 Q50 32 37 42Z M35 37 Q22 8 6 12 Q26 14 35 38Z M37 37 Q50 8 66 14 Q46 16 37 38Z M36 36 Q34 6 38 4 Q41 14 37 37Z" fill="#3cb55e" stroke="#1b6a33" stroke-width="1.4"/><circle cx="36" cy="42" r="3" fill="#b07a38"/></svg>',
    // acacia
    '<svg viewBox="0 0 90 80" aria-hidden="true"><path d="M43 78 L44 44 Q30 34 16 36 M44 44 Q56 32 76 34 M44 50 L50 40" stroke="#6b4420" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="22" cy="30" rx="22" ry="11" fill="#7bb342" stroke="#4d7a22" stroke-width="2"/><ellipse cx="66" cy="28" rx="22" ry="10" fill="#6aa336" stroke="#4d7a22" stroke-width="2"/><ellipse cx="44" cy="20" rx="24" ry="11" fill="#8cc152" stroke="#4d7a22" stroke-width="2"/></svg>',
    // sycamore (round, lush)
    '<svg viewBox="0 0 80 90" aria-hidden="true"><rect x="35" y="48" width="10" height="40" rx="3" fill="#7a4a1d" stroke="#46280c" stroke-width="1.6"/><circle cx="40" cy="30" r="26" fill="#2f9e4f" stroke="#1b6a33" stroke-width="2"/><circle cx="20" cy="46" r="15" fill="#3cb55e" stroke="#1b6a33" stroke-width="2"/><circle cx="60" cy="46" r="16" fill="#34a855" stroke="#1b6a33" stroke-width="2"/><circle cx="32" cy="20" r="7" fill="#7fe09a" opacity=".55"/></svg>',
    // tamarisk / cypress (tall narrow)
    '<svg viewBox="0 0 40 100" aria-hidden="true"><rect x="18" y="80" width="5" height="18" fill="#7a4a1d"/><path d="M20 2 Q36 30 33 60 Q31 84 20 84 Q9 84 7 60 Q4 30 20 2Z" fill="#2c8a4a" stroke="#1b6a33" stroke-width="2"/><path d="M20 14 Q28 36 24 70" stroke="#58c47a" stroke-width="3" fill="none" opacity=".6"/></svg>'
  ];
  var TREE_W = [46, 56, 78, 70, 36];
  function treeVar(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h % TREE_SVGS.length; }

  // monsters walk around their home spot
  var lastWalk = 0;
  function walkLoop(ts) {
    requestAnimationFrame(walkLoop);
    var dt = Math.min(0.1, (ts - lastWalk) / 1000); lastWalk = ts;
    if (wm.ready && state && wm.items.unit) unitStep(dt);
    if (!wm.ready || tab !== 'map' || !state || !state.desert) return;
    var nowT = NOW();
    var hunting = {};
    state.hunts.forEach(function (x) { hunting[x.beastId] = 1; });
    Object.keys(wm.items).forEach(function (id) {
      var it = wm.items[id];
      if (!it.beast) return;
      var frozen = it.beast.deadUntil > nowT || hunting[id];
      var moving = false;
      if (!frozen) {
        if (it.wait > 0) it.wait -= dt;
        else {
          var dx = it.tx - it.cx, dy = it.ty - it.cy, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 3) {
            var an = Math.random() * 6.283, r = 40 + Math.random() * 150;
            it.tx = Math.max(60, Math.min(WORLD_W - 60, it.hx + Math.cos(an) * r));
            it.ty = Math.max(60, Math.min(WORLD_H - 60, it.hy + Math.sin(an) * r * .7));
            if (it.beast.type === 'crocodile') it.tx = Math.max(1450, it.tx);
            it.wait = 0.3 + Math.random() * 1.6;
          } else {
            var st = Math.min(d, it.sp * dt);
            it.cx += dx / d * st; it.cy += dy / d * st; moving = true;
            if (Math.abs(dx) > 1) { var f = dx > 0 ? -1 : 1; if (f !== it.flip) { it.flip = f; it.el.firstChild.style.transform = 'scaleX(' + f + ')'; } }
            it.el.style.left = it.cx + 'px'; it.el.style.top = it.cy + 'px';
          }
        }
      }
      it.el.classList.toggle('walking', moving);
    });
  }
  requestAnimationFrame(walkLoop);

  var threatCache = {};
  function threatFor(entry) {
    var v = entry.kind === 'player' ? (entry.snapshot ? { buildings: entry.snapshot.buildings, loot: entry.snapshot.res || { gold: 0, food: 0 } } : null)
      : AI.genVillage(entry.villageSeed, entry.palaceLvl, entry.arch);
    if (!v) return { cls: 'na', loot: 0 };
    var used = E.armyUsed(state), key = entry.id + '|' + JSON.stringify(state.troops);
    if (threatCache[key]) return threatCache[key];
    var cls = 'na', loot = Math.round(v.loot.gold * D.LOOT_RATIO);
    if (used > 0) {
      var defB = v.buildings.map(function (b) { return { type: b.type, x: b.x, y: b.y, lvl: b.lvl }; });
      var pct = BT.simulate(defB, deployFor(state.troops, 'west'), v.loot, 12345).result.pct;
      cls = pct >= 100 ? 'ok' : pct >= 60 ? 'mid' : pct >= 30 ? 'warn' : 'bad';
    }
    return (threatCache[key] = { cls: cls, loot: loot });
  }
  function threatChip(entry) {
    var t = threatFor(entry);
    return '<div class="wm-threat t-' + t.cls + '"><span class="dot"></span><span class="ci">' + ICONS.coin + '</span>' + fmt(t.loot) + '</div>';
  }
  function worldKey() {
    return E.armyUsed(state) + '|' + E.palaceLevel(state) + '|' + state.desert.day + '|' + state.desert.beasts.length + '|' + worldPlayers().map(function (p) { return p.id + (wm.friends[p.id] ? 'f' : ''); }).join(',');
  }

  function playerTap(e2, isF, shielded) {
    var loot = (e2.snapshot && e2.snapshot.res) ? e2.snapshot.res : { gold: 0, food: 0 };
    var html = '<h3>' + (isF ? '👥 ' : '👤 ') + esc(e2.name) + '</h3><div class="stars">' + starsOf(e2.palaceLvl) + '</div>';
    if (isF) {
      html += '<p class="muted">صديقك. قلعته قريبة من قلعتك على الخريطة.</p><div class="modal-actions"><button class="btn btn-gold" id="m-chat">دردشة 💬</button><button class="btn" id="m-close">رجوع</button></div>';
      openModal(html);
      $('m-chat').addEventListener('click', function () { closeModal(); openChat({ uid: e2.id, name: e2.name }); });
    } else {
      html += '<p class="muted">' + (shielded ? '🛡️ لاعب جديد تحت الحماية (٤٨ ساعة)' : 'غنيمة متوقعة: 🪙' + fmt(loot.gold * D.LOOT_RATIO) + ' 🌾' + fmt(loot.food * D.LOOT_RATIO)) + '</p><div class="modal-actions">' +
        (shielded ? '' : '<button class="btn btn-danger" id="m-atk">غزوة ⚔️</button>') + '<button class="btn" id="m-close">رجوع</button></div>';
      openModal(html);
      if (!shielded) $('m-atk').addEventListener('click', function () { closeModal(); attackPrep(e2); });
    }
    $('m-close').addEventListener('click', closeModal);
  }

  var lastHuntSeen = 0;
  function updateWorld() {
    if (!wm.ready || !state || !state.desert) return;
    var nowT = NOW();
    if (state.lastHunt && state.lastHunt.ts > lastHuntSeen) {
      lastHuntSeen = state.lastHunt.ts;
      var h = state.lastHunt;
      if (h.ok) { SFX.win(); toast('اصطدت ' + h.beast + '! 🎉 +' + h.food + ' 🌾' + (h.coins ? ' +' + h.coins + ' 💎' : '') + (h.lost ? ' (خسرت ' + h.lost + ' جندي)' : '')); }
      else { SFX.lose(); toast(h.beast + ' هزم الصيادين... 💀'); }
      save();
    }
    var hunting = {};
    state.hunts.forEach(function (x) { hunting[x.beastId] = x.returnAt; });
    Object.keys(wm.items).forEach(function (id) {
      var it = wm.items[id];
      if (it.beast) {
        var dead = it.beast.deadUntil > nowT;
        it.el.classList.toggle('dead', dead);
        it.el.querySelector('.beast-timer').classList.toggle('hidden', !dead);
        it.el.querySelector('.beast-name').classList.toggle('hidden', dead);
        if (dead) it.el.querySelector('.beast-timer').textContent = '⏳ ' + fmtTime(it.beast.deadUntil - nowT);
        it.el.querySelector('.wm-hunting').classList.toggle('hidden', !hunting[id]);
      } else if (it.node) {
        var nd = it.node.nextAt > nowT;
        it.el.classList.toggle('dead', nd);
        it.el.querySelector('.nd-tag').textContent = nd ? '⏳ ' + fmtTime(it.node.nextAt - nowT) : D.NODE_TYPES[it.node.type].name;
      } else if (it.chest) {
        it.el.classList.toggle('dead', it.chest.nextAt > nowT);
      }
    });
    var chips = $('desert-hunts');
    if (state.hunts.length) {
      chips.classList.remove('hidden');
      chips.innerHTML = state.hunts.map(function (h2) {
        var n = h2.squad.soldier + h2.squad.archer + h2.squad.knight;
        return '<span class="hunt-chip">🏹 ' + n + ' صياد يرجع بعد ' + fmtTime(h2.returnAt - nowT) + '</span>';
      }).join('');
    } else { chips.classList.add('hidden'); chips.innerHTML = ''; }
  }

  function initWorldUI() {
    var view = $('wm-view');
    view.addEventListener('pointerdown', function (e) {
      wm.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      wm.moved = false; wm.lastDist = 0; wm.startX = e.clientX; wm.startY = e.clientY;
    });
    view.addEventListener('pointermove', function (e) {
      var p = wm.pts.get(e.pointerId); if (!p) return;
      if (wm.pts.size === 1) {
        var dx = e.clientX - p.x, dy = e.clientY - p.y;
        if (!wm.moved && Math.abs(e.clientX - wm.startX) + Math.abs(e.clientY - wm.startY) < 8) return;
        wm.moved = true;
        p.x = e.clientX; p.y = e.clientY;
        wm.tx += dx; wm.ty += dy; applyView();
      } else if (wm.pts.size === 2) {
        p.x = e.clientX; p.y = e.clientY; wm.moved = true;
        var a = Array.from(wm.pts.values());
        var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        if (wm.lastDist) {
          var r = view.getBoundingClientRect();
          zoomAt(d / wm.lastDist, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top);
        }
        wm.lastDist = d;
      }
    });
    function up(e) {
      wm.pts.delete(e.pointerId); wm.lastDist = 0;
      setTimeout(function () { if (!wm.pts.size) wm.moved = false; }, 60);
    }
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    view.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = view.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    function vc() { var v = $('wm-view'); return { x: v.clientWidth / 2, y: v.clientHeight / 2 }; }
    view.addEventListener('click', function (e) {
      if (wm.moved || !state) return;
      var r = view.getBoundingClientRect();
      setUnitTarget((e.clientX - r.left - wm.tx) / wm.s, (e.clientY - r.top - wm.ty) / wm.s);
      if (wm.u) wm.u.act = null;
    });
    $('wm-un').addEventListener('click', function () { centerOn(state.unit.x, state.unit.y, 0.9); });
    $('wm-zin').addEventListener('click', function () { var c = vc(); zoomAt(1.3, c.x, c.y); });
    $('wm-zout').addEventListener('click', function () { var c = vc(); zoomAt(1 / 1.3, c.x, c.y); });
    $('wm-me').addEventListener('click', function () { centerOn(WORLD_W / 2, WORLD_H / 2, 0.7); });
    var fi = 0;
    $('wm-fr').addEventListener('click', function () {
      var ids = Object.keys(wm.items).filter(function (k) { return wm.items[k].kind === 'friend'; });
      if (!ids.length) { toast('لسه مفيش أصدقاء على الخريطة. ضيف أصدقاء من تبويب الأصدقاء 👥'); return; }
      var it = wm.items[ids[fi++ % ids.length]];
      centerOn(it.x, it.y, 1.0);
      it.el.classList.add('pulse'); setTimeout(function () { it.el.classList.remove('pulse'); }, 2500);
    });
    $('wm-lb').addEventListener('click', showLeaderboard);
    $('wm-mini').addEventListener('click', function (e) {
      var r = e.target.getBoundingClientRect();
      centerOn((e.clientX - r.left) / r.width * WORLD_W, (e.clientY - r.top) / r.height * WORLD_H);
    });
    window.addEventListener('resize', function () { if (tab === 'map') applyView(); });
    wm.ready = true;
  }

  function renderMap() {
    if (!wm.ready) initWorldUI();
    drawTerrain();
    if (window.__testFriends) wm.friends = window.__testFriends;
    E.genDesert(state, NOW());
    if (NET && NET.isReady() && !wm.fetching) {
      wm.fetching = true;
      NET.listFriends(function (fr) {
        friendList = fr || []; wm.friends = {};
        friendList.forEach(function (f) { wm.friends[f.uid] = true; });
        NET.fetchKingdoms(function (real) {
          wm.fetching = false;
          onlineEntries = real;
          if (tab === 'map' && wm.key !== worldKey()) { buildWorld(); }
        });
      });
    }
    var first = !Object.keys(wm.items).length;
    if (first || wm.key !== worldKey()) buildWorld();
    if (first) centerOn(WORLD_W / 2, WORLD_H / 2, 0.6);
    else applyView();
    updateWorld();
  }

  // ---------- battle ----------
  var EDGES = { west: 'الغرب', north: 'الشمال', south: 'الجنوب', east: 'الشرق' };
  var RANGED = { archer: 1, catapult: 1 };
  function deployFor(troops, edge) {
    var order = ['ram', 'knight', 'soldier', 'archer', 'catapult'], list = [], n = 0, G = D.GRID;
    order.forEach(function (k) { for (var i = 0; i < (troops[k] || 0); i++) list.push(k); });
    list.forEach(function (k, idx) {
      var depth = RANGED[k] ? 0.5 : 1.5, along = 0.8 + (idx * 0.9) % (G - 1.6);
      var d = { troop: k };
      if (edge === 'west') { d.x = depth; d.y = along; }
      else if (edge === 'east') { d.x = G - depth; d.y = along; }
      else if (edge === 'north') { d.x = along; d.y = depth; }
      else { d.x = along; d.y = G - depth; }
      n++; list[idx] = d;
    });
    return list;
  }
  function intelFor(buildings) {
    var g = BT.garrisonFor(buildings), cnt = {}, towers = 0, walls = 0;
    g.forEach(function (u) { cnt[u.troop] = (cnt[u.troop] || 0) + 1; });
    buildings.forEach(function (b) { if (b.type === 'tower') towers++; if (b.type === 'wall') walls++; });
    return { garrison: cnt, garTotal: g.length, towers: towers, walls: walls };
  }
  function tipsFor(intel, troops) {
    var t = [], siege = (troops.ram || 0) + (troops.catapult || 0);
    if ((intel.towers || intel.walls) && !siege) t.push('فيه ' + (intel.towers ? 'أبراج' : 'أسوار') + ': الكباش والمنجنيق بتهدها أسرع بكتير.');
    if ((intel.garrison.archer || 0) >= 2 && !(troops.knight)) t.push('عندهم رماة: الفرسان بتكسرهم (×1.6).');
    if ((intel.garrison.knight || 0) >= 1 && !(troops.soldier)) t.push('عندهم فرسان: الجنود بتغلبهم (×1.5).');
    if ((intel.garrison.soldier || 0) >= 3 && !(troops.archer)) t.push('عندهم جنود: الرماة بيضربوهم من بعيد (×1.4).');
    if (intel.towers && (troops.archer || 0) > 0 && !(troops.knight)) t.push('الرماة بيتفادوا الأبراج، فحطهم بعيد عنها.');
    return t.slice(0, 3);
  }
  function attackPrep(entry, edge) {
    edge = edge || 'west';
    var used = E.armyUsed(state);
    if (used <= 0) { toast('جيشك فاضي، درّب جنود الأول ⚔️'); switchTab('army'); return; }
    var v = entry.kind === 'player'
      ? { buildings: entry.snapshot.buildings, loot: entry.snapshot.res || { gold: 0, food: 0 } }
      : AI.genVillage(entry.villageSeed, entry.palaceLvl, entry.arch);
    var mult = E.nileEventActive(NOW()) ? D.NILE_EVENT.LOOT_MULT : 1;
    var rep = repeatInfo(entry.id);
    if (rep.coolMs > 0) { toast('الجيش لسه راجع، استنى ' + fmtTime(rep.coolMs) + ' قبل ما تهاجم نفس المملكة'); return; }
    mult *= rep.mult;
    var intel = intelFor(v.buildings);
    var deployPrev = deployFor(state.troops, edge);
    var defB = v.buildings.map(function (b) { return { type: b.type, x: b.x, y: b.y, lvl: b.lvl }; });
    var pv = BT.simulate(defB, deployPrev, v.loot, 12345).result;
    var verdict = pv.pct >= 100 ? ['ok', 'نصر مضمون تقريباً'] : pv.pct >= 60 ? ['mid', 'فرصة كويسة'] : pv.pct >= 30 ? ['warn', 'معركة صعبة'] : ['bad', 'خطر: هتخسر'];
    var armyH = '', gk = '';
    ['soldier', 'archer', 'knight', 'ram', 'catapult'].forEach(function (k) { if (state.troops[k] > 0) armyH += '<span class="pv-chip"><img class="u-img sm" src="assets/unit-' + k + '.png" alt="">×' + state.troops[k] + '</span>'; });
    ['soldier', 'archer', 'knight'].forEach(function (k) { if (intel.garrison[k]) gk += '<span class="pv-chip"><img class="u-img sm" src="assets/unit-' + k + '.png" alt="">×' + intel.garrison[k] + '</span>'; });
    var tips = tipsFor(intel, state.troops);
    var lost = 0; Object.keys(pv.lost).forEach(function (k) { lost += pv.lost[k]; });
    var edgesH = Object.keys(EDGES).map(function (e) { return '<button class="edge-btn' + (e === edge ? ' on' : '') + '" data-edge="' + e + '">' + EDGES[e] + '</button>'; }).join('');
    var html = '<h3>غزوة على ' + entry.name + '</h3>' +
      '<div class="pv-verdict ' + verdict[0] + '"><b>' + verdict[1] + '</b><span>التوقع: تدمير ' + pv.pct + '% · ' + pv.stars + ' نجوم · خسارة تقريبية ' + lost + ' جندي</span></div>' +
      '<div class="pv-row"><div class="muted">جيشك</div><div class="pv-chips">' + armyH + '</div></div>' +
      '<div class="pv-row"><div class="muted">دفاعهم</div><div class="pv-chips">' + (gk || '<span class="muted">مفيش جنود</span>') +
      (intel.towers ? '<span class="pv-chip">برج×' + intel.towers + '</span>' : '') + (intel.walls ? '<span class="pv-chip">سور×' + intel.walls + '</span>' : '') + '</div></div>' +
      '<div class="pv-row"><div class="muted">من أي جهة تهجم؟ (بتغيّر ترتيب الوصول للأبراج)</div><div class="edge-row">' + edgesH + '</div></div>' +
      (tips.length ? '<div class="card pv-tips"><b>نصائح</b><ul>' + tips.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="card"><div class="muted">الغنيمة عند التدمير الكامل:</div>' +
      '<b>🪙' + fmt(v.loot.gold * D.LOOT_RATIO * mult) + ' · 🌾' + fmt(v.loot.food * D.LOOT_RATIO * mult) + '</b>' +
      (E.nileEventActive(NOW()) ? '<div class="muted">⚱️ مضاعفة بمناسبة كنز النيل</div>' : '') + (rep.hits ? '<div class="muted">الغنيمة نزلت لـ' + Math.round(rep.mult * 100) + '% لأنك هاجمتهم ' + rep.hits + ' مرة آخر ساعة</div>' : '') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-danger" id="m-attack">ابدأ الهجوم ⚔️</button>' +
      '<button class="btn" id="m-close">رجوع</button></div>';
    openModal(html);
    Array.prototype.forEach.call(document.querySelectorAll('.edge-btn'), function (bt) {
      bt.addEventListener('click', function () { attackPrep(entry, bt.getAttribute('data-edge')); });
    });
    $('m-attack').addEventListener('click', function () {
      closeModal();
      startBattle(entry, v, edge);
    });
    $('m-close').addEventListener('click', closeModal);
  }

  function repeatInfo(id) {
    var t = NOW(), log = ((state.attackLog || {})[id] || []).filter(function (x) { return t - x < 3600000; });
    var last = log.length ? log[log.length - 1] : 0;
    return { hits: log.length, mult: Math.pow(0.5, log.length), coolMs: last ? Math.max(0, 300000 - (t - last)) : 0 };
  }
  function startBattle(entry, village, edge) {
    var rc = repeatInfo(entry.id);
    if (rc.coolMs > 0) { toast('الجيش لسه راجع، استنى ' + fmtTime(rc.coolMs) + ' قبل ما تهاجم نفس المملكة'); return; }
    SFX.war();
    var deploy = deployFor(state.troops, edge || 'west');
    var sent = {};
    deploy.forEach(function (d) { sent[d.troop] = (sent[d.troop] || 0) + 1; });
    // remove sent troops now
    Object.keys(sent).forEach(function (k) { state.troops[k] -= sent[k]; });
    E.track(state, 'attacks', 1);

    var seed = (NOW() % 2147483647) >>> 0;
    var defB = village.buildings.map(function (b) { return { type: b.type, x: b.x, y: b.y, lvl: b.lvl }; });
    var ri = repeatInfo(entry.id);
    var pool = { gold: Math.round((village.loot.gold || 0) * ri.mult), food: Math.round((village.loot.food || 0) * ri.mult) };
    var sim = BT.simulate(defB, deploy, pool, seed);
    // the result is decided and saved now: closing the app or reloading can't undo a bad fight
    if (!state.attackLog) state.attackLog = {};
    (state.attackLog[entry.id] = state.attackLog[entry.id] || []).push(NOW());
    state.pending = { entry: { id: entry.id, kind: entry.kind, name: entry.name }, sent: sim.sent, result: sim.result, ts: NOW() };
    save();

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
    battle.els.g = [];
    (battle.sim.garrison || []).forEach(function (g, i) {
      var f0 = battle.sim.frames[0].def[i];
      var el = document.createElement('div');
      el.className = 'bt foe';
      el.innerHTML = '<img class="bt-img" src="assets/unit-' + g.troop + '.png" alt="">';
      el.style.left = (f0[0] / D.GRID * 100) + '%'; el.style.top = (f0[1] / D.GRID * 100) + '%';
      grid.appendChild(el); battle.els.g.push(el);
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
    (f.def || []).forEach(function (u, i) {
      var el = battle.els.g[i]; if (!el) return;
      el.style.left = (u[0] / D.GRID * 100) + '%'; el.style.top = (u[1] / D.GRID * 100) + '%';
      el.classList.toggle('dead', !u[2]);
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

  function endBattle(simArg, entryArg) {
    if (!simArg) { if (!battle || battle.done) return; battle.done = true; }
    var sim = simArg || battle.sim, bEntry = entryArg || battle.entry;
    var r = sim.result;
    if (r.stars > 0) SFX.win(); else SFX.lose();
    if (battle) clearInterval(battle.iv);
    // apply outcome
    // loot is capped by what the surviving army can carry (100 + 20 per survivor)
    var survivorCount = 0;
    Object.keys(r.survivors).forEach(function (k) { survivorCount += r.survivors[k]; state.troops[k] += r.survivors[k]; });
    var carry = 100 + survivorCount * 20;
    var eventMult = E.nileEventActive(NOW()) ? D.NILE_EVENT.LOOT_MULT : 1;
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
    if (bEntry && r.stars > (state.bestStars[bEntry.id] || 0)) state.bestStars[bEntry.id] = r.stars;
    if (bEntry && bEntry.kind === 'player' && NET && NET.isReady()) {
      NET.reportAttack(bEntry.id, state, r);
    }
    state.pending = null;
    save();
    var stars = '';
    for (var i = 0; i < 3; i++) stars += i < r.stars ? '⭐' : '▫️';
    var html = '<h3 style="text-align:center">' + (r.stars > 0 ? 'نصر! 🎉' : 'هزيمة… 💀') + '</h3>' +
      '<div class="result-stars">' + stars + '</div>' +
      '<div class="result-line">التدمير: ' + r.pct + '%</div>' +
      '<div class="result-line">الغنيمة: 🪙' + gotGold + ' · 🌾' + gotFood + '</div>' +
      (eventMult > 1 ? '<div class="result-line">⚱️ كنز النيل: الغنيمة مضاعفة!</div>' : '') +
      summaryHtml(r, sim, carry) +
      (r.stars === 0 ? '<div class="result-line muted">النجمة الأولى: دمّر ٥٠٪ من المباني</div>' :
       r.stars === 1 ? '<div class="result-line muted">النجمة التانية: اهدم القصر 🏰</div>' :
       r.stars === 2 ? '<div class="result-line muted">النجمة التالتة: دمّر كل حاجة (١٠٠٪)</div>' : '') +
      '<div class="modal-actions"><button class="btn btn-gold" id="m-share">شارك تقرير الغزوة 📤</button><button class="btn btn-primary" id="m-back">ارجع للقرية 🏰</button></div>';
    battle = null;
    openModal(html);
    $('m-share').addEventListener('click', function () {
      var txt = (r.stars > 0 ? 'نصر في ممالك النيل! ' : 'غزوة في ممالك النيل. ') + ('⭐'.repeat(r.stars) || '▫️') + '\n' +
        'التدمير ' + r.pct + '٪ · الغنيمة 🪙' + gotGold + ' 🌾' + gotFood + '\n' +
        'تعالى حارب معايا: https://nile-kingdoms.github.io';
      if (navigator.share) navigator.share({ text: txt }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('اتنسخ التقرير، ابعته لصاحبك 📋'); }, function () { window.open('https://wa.me/?text=' + encodeURIComponent(txt)); });
      else window.open('https://wa.me/?text=' + encodeURIComponent(txt));
    });
    $('m-back').addEventListener('click', function () {
      closeModal();
      showScreen(tab === 'map' ? 'map' : 'village');
      renderAll();
    });
  }

  var BNAMES = { palace: 'القصر', mine: 'منجم', farm: 'مزرعة', storage: 'مخزن', barracks: 'ثكنة', camp: 'معسكر', tower: 'برج', wall: 'سور' };
  function summaryHtml(r, sim, carry) {
    var rows = '', k;
    ['soldier', 'archer', 'knight', 'ram', 'catapult'].forEach(function (t) {
      var sent = sim.sent[t] || 0; if (!sent) return;
      var lost = r.lost[t] || 0;
      rows += '<div class="sm-row"><span><img class="u-img sm" src="assets/unit-' + t + '.png" alt=""> ' + D.TROOPS[t].name + '</span><span>أرسلت ' + sent + ' · رجع ' + (r.survivors[t] || 0) + (lost ? ' · <b class="neg">خسرت ' + lost + '</b>' : '') + '</span></div>';
    });
    var dest = Object.keys(r.destroyed).map(function (t) { return BNAMES[t] + '×' + r.destroyed[t]; }).join('، ');
    var cappedMsg = (r.loot.gold > carry || r.loot.food > carry) ? '<div class="result-line muted">الشنطة اتملت: كل جندي بيشيل ٢٠ بس، فحافظ على جنودك تاخد غنيمة أكبر.</div>' : '';
    return '<div class="card sm-card">' + rows +
      '<div class="sm-row"><span>اتهدم</span><span>' + (dest || 'لا شيء') + '</span></div>' +
      (r.garrisonTotal ? '<div class="sm-row"><span>جنود العدو</span><span>قتلت ' + r.garrisonKilled + ' من ' + r.garrisonTotal + '</span></div>' : '') +
      (r.mvp ? '<div class="sm-row"><span>الأفضل في المعركة</span><span><img class="u-img sm" src="assets/unit-' + r.mvp + '.png" alt=""> ' + D.TROOPS[r.mvp].name + '</span></div>' : '') +
      '<div class="sm-row"><span>الوقت</span><span>' + r.seconds + ' ثانية</span></div></div>' + cappedMsg;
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
        if (btn.disabled) return; btn.disabled = true;
        var r = E.claimMission(state, m.id);
        if (r.ok) { toast('+' + r.reward + ' كوينز 💎'); save(); renderAll(); } else err(r);
      });
      list.appendChild(card);
    });
    var done = state.missions.items.filter(function (m) { return m.claimed; }).length, tot = state.missions.items.length;
    var bc = document.createElement('div');
    bc.className = 'card mission-bonus' + (done === tot ? ' ready' : '');
    var b = E.allMissionsBonus ? null : null;
    if (done === tot && !state.missions.bonus) {
      var r = E.allMissionsBonus(state); if (r.ok) { toast('مكافأة اليوم كله: +' + r.reward + ' كوينز 🎁'); save(); }
    }
    bc.innerHTML = '<div class="grow"><b>كمّل مهام النهارده كلها</b><div class="muted">مكافأة إضافية ' + 10 + ' كوينز · أيام متتالية: ' + (state.missionStreak || 0) + '</div></div><span class="pill">' + (state.missions.bonus ? '✅' : done + '/' + tot) + '</span>';
    list.appendChild(bc);
    var nx = document.createElement('div'); nx.className = 'muted'; nx.style.cssText = 'text-align:center;margin:8px 0';
    nx.textContent = 'مهام جديدة كل يوم';
    list.appendChild(nx);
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
    $('tab-menu').classList.toggle('active', ['missions', 'alliance', 'friends'].indexOf(name) >= 0);
    $('menu-sheet').classList.add('hidden');
    if (name === 'friends') watchFriends(); else unwatchFriends();
    if (name === 'alliance') renderAlliance(); else if (NET && myAllianceId) NET.allianceChatOff(myAllianceId);
    renderAll();
  }
  document.querySelectorAll('.tab[data-tab]').forEach(function (t) {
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
    renderQuestCard();
    if (tab === 'village') renderVillage();
    else if (tab === 'army') renderArmy();
    else if (tab === 'map') renderMap();
    else if (tab === 'missions') renderMissions();
    else if (tab === 'friends') renderFriends();
    else if (tab === 'alliance') { /* rendered by switchTab / async loads */ }
  }

  // ---------- desert hunts (now on the world map) ----------
  function huntModal(b) {
    var cfg = D.BEASTS[b.type], pv = E.huntPreview(state, b), st = pv.stats;
    var ratio = Math.min(1, pv.have / pv.need), cls = pv.locked ? 'bad' : pv.canWin ? 'ok' : 'warn';
    var verdict = pv.locked ? 'مقفول: محتاج قصر ' + D.PALACE_TIERS[pv.minPal].name + ' (مستوى ' + pv.minPal + ')' : pv.canWin ? 'جيشك يكفي، فرصتك كويسة' : pv.hunters ? 'جيشك أضعف من الوحش، هتخسر جنود' : 'مفيش صيادين';
    var html = '<div class="row-flex"><img class="u-img" src="assets/beast-' + b.type + '.png" alt="">' +
      '<div class="grow"><h3>' + cfg.name + (b.elite ? ' <span class="elite-tag">نخبة ★</span>' : '') + '</h3><div class="muted">' + cfg.desc + '</div></div></div>' +
      '<div class="pv-verdict ' + cls + '"><b>' + verdict + '</b><span>قوة الوحش ' + pv.need + ' · قوة صيادينك ' + Math.round(pv.have) + '</span></div>' +
      '<div class="bar pv-bar"><div style="width:' + Math.round(ratio * 100) + '%"></div></div>' +
      '<div class="card"><div class="muted">الصيد:</div><b><span class="ci">' + ICONS.food + '</span>' + st.food + (st.coins ? ' · <span class="ci">' + ICONS.gem + '</span>' + st.coins : '') + '</b>' +
      (b.elite ? '<div class="muted">وحش نخبة: أقوى ×١.٨ وغنيمته ×٢.٥</div>' : '') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-danger" id="m-hunt" ' + (pv.hunters && !pv.locked ? '' : 'disabled') + '>ابعت الصيادين (دقيقة)</button>' +
      '<button class="btn" id="m-close">رجوع</button></div>';
    openModal(html);
    if (pv.hunters && !pv.locked) {
      $('m-hunt').addEventListener('click', function () {
        var r = E.sendHunt(state, b.id, NOW());
        closeModal();
        if (r.ok) {
          SFX.war();
          toast('الصيادين خرجوا للصيد 🏹');
          save(); updateWorld();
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
      var cur = w && w.week === E.weekKey(NOW());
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

  function allianceObjectives() {
    var wk = state.weekly && state.weekly.key === E.weekKey(NOW()) ? state.weekly : { hunts: 0, wins: 0, loot: 0 };
    var obj = [
      { t: 'اصطد ٥ وحوش هذا الأسبوع', v: wk.hunts, g: 5 },
      { t: 'اكسب ٣ غزوات', v: wk.wins, g: 3 },
      { t: 'اجمع غنائم ٢٠٠٠', v: Math.round(wk.loot), g: 2000 }
    ];
    return '<div class="card"><b>مهام التحالف (إسهامك هذا الأسبوع)</b>' + obj.map(function (o) {
      var p = Math.min(100, Math.round(o.v / o.g * 100));
      return '<div class="al-obj"><div class="row-flex"><span class="grow">' + o.t + '</span><span class="muted">' + Math.min(o.v, o.g) + '/' + o.g + '</span></div><div class="bar"><div style="width:' + p + '%"></div></div></div>';
    }).join('') + '<div class="muted" style="margin-top:6px">كل عضو بيساهم، وغنائم الغزوات بتتجمع في هدف التحالف فوق.</div></div>';
  }
  function renderMyAlliance(a) {
    var body = $('alliance-body');
    body.innerHTML = '<h2>[' + esc(a.tag) + '] ' + esc(a.name) + ' 🛡️</h2>' +
      '<p class="muted">' + (a.memberCount || 0) + ' عضو</p>' +
      '<div class="card" id="al-weekly"><b>🏺 هدف الأسبوع</b><div id="al-weekly-body"><p class="muted">جاري التحميل...</p></div></div>' +
      allianceObjectives() +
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
    if (tab === 'map') updateWorld();
  }, 1000);
  setInterval(function () { save(); if (NET && NET.hasConflict && NET.hasConflict() && !setInterval._c) { setInterval._c = 1; toast('فيه نسخة أحدث من قريتك على السحابة، افتح اللعبة على الجهاز الأحدث'); } }, 10000);

  // ---------- online boot ----------
  function restoreCloudIfNeeded() {
    if (!NET || !NET.isReady() || NET.isAnonymous()) return;
    var uidNow = NET.getUid();
    if (state && state.cloudUid === uidNow) return;
    NET.loadFull(function (v) {
      if (v && v.name) {
        state = E.migrate(v);
        state.cloudUid = uidNow;
        state.lastTick = NOW();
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
    var info = E.streakInfo(state, NOW());
    if (!info.claimable) return;
    var r = info.reward;
    var parts = [];
    if (r.gold) parts.push('🪙' + r.gold);
    if (r.food) parts.push('🌾' + r.food);
    if (r.coins) parts.push('💎' + r.coins);
    var html = '<h3 style="text-align:center">بركة النيل 🌊</h3>' +
      '<p class="result-line">يوم ' + info.day + ' من ٧ في سلسلة دخولك! تعالى كل يوم لهدية أكبر.</p>' +
      '<p class="result-line">هدية النهارده: <b>' + parts.join(' · ') + '</b></p>' +
      '<div class="modal-actions"><button class="btn btn-gold" id="m-streak">خد الهدية 🎁</button>' +
      '<button class="btn" id="m-streak-later" style="background:transparent;color:inherit;box-shadow:none;opacity:.75">افتحها بعدين</button></div>';
    openModal(html);
    $('m-streak-later').addEventListener('click', function () { closeModal(); });
    $('m-streak').addEventListener('click', function () {
      E.claimStreak(state, NOW());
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
      if (state.pending) { var pd = state.pending; setTimeout(function () { endBattle({ sent: pd.sent, result: pd.result }, pd.entry); }, 600); }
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


  renderIcons();
  $('tab-menu').addEventListener('click', function () { $('menu-sheet').classList.toggle('hidden'); });
  $('menu-sheet').addEventListener('click', function (e) { if (e.target === $('menu-sheet')) $('menu-sheet').classList.add('hidden'); });
  document.querySelectorAll('.menu-item').forEach(function (b) {
    b.addEventListener('click', function () {
      $('menu-sheet').classList.add('hidden');
      var g = b.dataset.go;
      if (g === 'board') showLeaderboard(); else if (g === 'store') storeModal(); else switchTab(g);
    });
  });
  boot();
})();
