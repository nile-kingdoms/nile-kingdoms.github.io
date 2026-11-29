/* ممالك النيل - online layer (Firebase Auth anonymous + Realtime Database).
   Loads only when a config is present; game works fully offline without it.
   Data model:
     /villages/{uid}            public village snapshot for attacks & map
     /attacks/{uid}/{pushId}    battle reports for the defender to apply
     /players/{uid}             name + lastActive
*/
(function (global) {
  'use strict';
  // filled after Firebase console setup (project: ghazwa, Yaya Google account)
  var CONFIG = {
    apiKey: 'AIzaSyBcNihvhcGLMhlqZc-RWdqEZyflzt_rPPA',
    authDomain: 'ghazwa-65255.firebaseapp.com',
    databaseURL: 'https://ghazwa-65255-default-rtdb.europe-west1.firebasedatabase.app',
    projectId: 'ghazwa-65255',
    storageBucket: 'ghazwa-65255.firebasestorage.app',
    messagingSenderId: '103710511562',
    appId: '1:103710511562:web:96c820b598ad2e398c3f33'
  };

  var app = null, db = null, auth = null, uid = null, ready = false;
  var listeners = [];

  var redirectError = null;

  var G_CLIENT_ID = '103710511562-eq56aou9ppif2uf1umjmai8kiebrcf0g.apps.googleusercontent.com';
  var G_STORE_KEY = 'ghazwa-gauth';

  // First-party Google OAuth: redirect straight to Google and back to OUR page
  // with response_type=id_token, then signInWithCredential. No popup, no
  // cross-domain storage handoff (works in locked-down/mobile browsers).
  function googleRedirect(mode) {
    var nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { localStorage.setItem(G_STORE_KEY, JSON.stringify({ mode: mode, nonce: nonce })); } catch (e) {}
    var url = 'https://accounts.google.com/o/oauth2/v2/auth' +
      '?client_id=' + G_CLIENT_ID +
      '&redirect_uri=' + encodeURIComponent(location.origin + location.pathname) +
      '&response_type=id_token' +
      '&scope=' + encodeURIComponent('openid email profile') +
      '&nonce=' + encodeURIComponent(nonce) +
      '&prompt=select_account';
    location.href = url;
  }

  function parseJwt(token) {
    try {
      var p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(p))));
    } catch (e) { return null; }
  }

  // returns {mode, idToken} when the URL hash carries a valid Google answer
  function parseGoogleReturn() {
    if (!location.hash) return null;
    var h = location.hash.slice(1);
    if (h.indexOf('id_token=') < 0 && h.indexOf('error=') < 0) return null;
    var params = {};
    h.split('&').forEach(function (pair) {
      var kv = pair.split('=');
      params[kv[0]] = decodeURIComponent(kv[1] || '');
    });
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    if (params.error) { redirectError = 'oauth:' + params.error; return null; }
    var stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(G_STORE_KEY) || 'null');
      localStorage.removeItem(G_STORE_KEY);
    } catch (e) {}
    var payload = parseJwt(params.id_token || '');
    if (!stored || !payload || payload.nonce !== stored.nonce) {
      redirectError = 'oauth:nonce';
      return null;
    }
    return { mode: stored.mode, idToken: params.id_token };
  }

  function init(onReady) {
    if (!CONFIG || !global.firebase) { if (onReady) onReady(false); return; }
    try {
      app = firebase.initializeApp(CONFIG);
      auth = firebase.auth();
      db = firebase.database();
      var done = false;
      function finish(user) {
        if (done || !user) return;
        done = true;
        uid = user.uid;
        ready = true;
        watchServerClock();
        db.ref('players/' + uid).update({ lastActive: firebase.database.ServerValue.TIMESTAMP });
        if (onReady) onReady(true);
      }
      function anon() {
        auth.signInAnonymously().then(function (cred) { finish(cred.user); })
          .catch(function () { if (onReady) onReady(false); });
      }
      var pending = parseGoogleReturn();
      var settled = false, unSub = null;
      function withUser(user) {
        if (settled) return;
        settled = true;
        if (unSub) { try { unSub(); } catch (e) {} }
        if (pending) {
          var cred = firebase.auth.GoogleAuthProvider.credential(pending.idToken);
          if (pending.mode === 'link' && user) {
            user.linkWithCredential(cred).then(function (c) { finish(c.user); })
              .catch(function (e) { redirectError = (e && e.code) || 'err'; finish(user); });
          } else {
            auth.signInWithCredential(cred).then(function (c) { finish(c.user); })
              .catch(function (e) {
                redirectError = (e && e.code) || 'err';
                if (user) finish(user); else anon();
              });
          }
          return;
        }
        if (user) { finish(user); return; }
        anon();
      }
      unSub = auth.onAuthStateChanged(function (user) { withUser(user); });
      setTimeout(function () { withUser(auth.currentUser); }, 5000);
    } catch (e) { if (onReady) onReady(false); }
  }

  function takeRedirectError() { var e = redirectError; redirectError = null; return e; }

  function villageSnapshot(state, D, E) {
    return {
      name: state.name,
      palaceLvl: E.palaceLevel(state),
      buildings: state.buildings.map(function (b) { return { type: b.type, x: b.x, y: b.y, lvl: b.lvl }; }),
      res: { gold: Math.floor(state.res.gold), food: Math.floor(state.res.food) },
      stats: { attacks: state.stats.attacks || 0, wins: state.stats.wins || 0, stars: state.stats.stars_won || 0 },
      createdAt: state.createdAt || null,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    };
  }

  // server clock offset (ms): used by the game clock so timers and daily rewards follow server time
  function watchServerClock() {
    try {
      db.ref('.info/serverTimeOffset').on('value', function (s) {
        var off = s.val();
        if (typeof off === 'number' && global.NKClock && global.NKClock.setOffset(off)) {
          if (global.NKClock.onSynced) global.NKClock.onSynced(off);
        }
      });
    } catch (e) {}
  }

  var syncTimer = null;
  function sync(state, D, E) {
    if (!ready) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      try { db.ref('villages/' + uid).set(villageSnapshot(state, D, E)); } catch (e) {}
    }, 3000);
  }

  // full private save for the signed-in owner (restore on any device)
  var fullTimer = null;
  function saveFull(state) {
    if (!ready || isAnonymous()) return;
    clearTimeout(fullTimer);
    fullTimer = setTimeout(function () { pushFull(state, 0); }, 3000);
  }
  var fullConflict = false;
  function pushFull(state, attempt) {
    try {
      var ref = db.ref('saves/' + uid);
      // never overwrite a newer cloud save with an older device's data
      ref.child('savedAt').once('value').then(function (s) {
        var remote = s.val() || 0, mine = state.savedAt || 0;
        if (remote > mine && state.cloudSavedAt !== remote) { fullConflict = true; return; }
        fullConflict = false;
        return ref.set(state).then(function () { state.cloudSavedAt = state.savedAt; });
      }).catch(function () { if (attempt < 4) setTimeout(function () { pushFull(state, attempt + 1); }, 4000 * Math.pow(2, attempt)); });
    } catch (e) {}
  }
  function hasConflict() { return fullConflict; }
  function loadFull(cb) {
    if (!ready) { cb && cb(null); return; }
    db.ref('saves/' + uid).once('value')
      .then(function (s) { cb && cb(s.val()); })
      .catch(function () { cb && cb(null); });
  }

  // fetch real players' villages for the kingdom map
  function fetchKingdoms(cb) {
    if (!ready) { cb([]); return; }
    db.ref('villages').limitToFirst(50).once('value').then(function (snap) {
      var out = [];
      snap.forEach(function (child) {
        if (child.key === uid) return;
        var v = child.val();
        if (!v || !v.buildings) return;
        out.push({ id: child.key, kind: 'player', name: v.name || 'لاعب', palaceLvl: v.palaceLvl || 1, snapshot: v });
      });
      cb(out);
    }).catch(function () { cb([]); });
  }

  // report an attack so the defender applies losses and sees it
  function reportAttack(defenderUid, state, result) {
    if (!ready || !defenderUid) return;
    try {
      db.ref('attacks/' + defenderUid).push({
        by: uid, name: state.name, pct: result.pct, stars: result.stars,
        lootGold: result.loot.gold, lootFood: result.loot.food,
        at: firebase.database.ServerValue.TIMESTAMP, seen: false
      });
    } catch (e) {}
  }

  // defender side: apply unseen attack losses once, return reports for UI
  function applyIncoming(state, cb) {
    if (!ready) { cb([]); return; }
    db.ref('attacks/' + uid).once('value').then(function (snap) {
      var reports = [];
      var updates = {};
      snap.forEach(function (child) {
        var a = child.val();
        if (a && !a.seen) {
          reports.push(a);
          updates[child.key + '/seen'] = true;
        }
      });
      if (Object.keys(updates).length) db.ref('attacks/' + uid).update(updates);
      cb(reports);
    }).catch(function () { cb([]); });
  }

  // ---------- social: friends, chat, block, report ----------
  function myCode() { return uid; }

  function signInGoogle(cb) {
    if (!auth) { cb && cb(false, 'net'); return; }
    googleRedirect('signin');
  }

  function linkGoogle(cb) {
    if (!auth || !auth.currentUser) { cb && cb(false, 'net'); return; }
    googleRedirect('link');
  }

  function isAnonymous() { return auth && auth.currentUser ? auth.currentUser.isAnonymous : true; }

  function onRequests(cb) {
    if (!ready) return function () {};
    var ref = db.ref('friend_requests/' + uid);
    var h = ref.on('value', function (snap) {
      var out = [];
      snap.forEach(function (c) { out.push({ from: c.key, name: (c.val() && c.val().name) || 'لاعب', ts: (c.val() && c.val().ts) || 0 }); });
      cb(out);
    }, function () { cb([]); });
    return function () { ref.off('value', h); };
  }

  function onFriends(cb) {
    if (!ready) return function () {};
    var ref = db.ref('friends/' + uid);
    var h = ref.on('value', function (snap) {
      var out = [];
      snap.forEach(function (c) { out.push({ uid: c.key, name: (c.val() && c.val().name) || 'لاعب' }); });
      cb(out);
    }, function () { cb([]); });
    return function () { ref.off('value', h); };
  }

  function chatIdWith(other) { return [uid, other].sort().join('_'); }

  function sendFriendRequest(toUid, myName, cb) {
    if (!ready || !toUid || toUid === uid) { cb && cb({ ok: false, err: 'bad' }); return; }
    db.ref('villages/' + toUid + '/name').once('value').then(function (s) {
      if (!s.exists()) { cb && cb({ ok: false, err: 'no-player' }); return; }
      db.ref('friend_requests/' + toUid + '/' + uid).set({
        name: myName || 'لاعب', ts: firebase.database.ServerValue.TIMESTAMP
      }).then(function () { cb && cb({ ok: true, toName: s.val() }); })
        .catch(function () { cb && cb({ ok: false, err: 'denied' }); });
    }).catch(function () { cb && cb({ ok: false, err: 'net' }); });
  }

  function listRequests(cb) {
    if (!ready) { cb([]); return; }
    db.ref('friend_requests/' + uid).once('value').then(function (snap) {
      var out = [];
      snap.forEach(function (c) { out.push({ from: c.key, name: (c.val() && c.val().name) || 'لاعب', ts: (c.val() && c.val().ts) || 0 }); });
      cb(out);
    }).catch(function () { cb([]); });
  }

  function acceptRequest(fromUid, fromName, myName, cb) {
    if (!ready) { cb && cb(false); return; }
    var up = {};
    up['friends/' + uid + '/' + fromUid] = { name: fromName || 'لاعب', ts: firebase.database.ServerValue.TIMESTAMP };
    up['friends/' + fromUid + '/' + uid] = { name: myName || 'لاعب', ts: firebase.database.ServerValue.TIMESTAMP };
    up['friend_requests/' + uid + '/' + fromUid] = null;
    db.ref().update(up).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  }

  function declineRequest(fromUid, cb) {
    if (!ready) { cb && cb(false); return; }
    db.ref('friend_requests/' + uid + '/' + fromUid).remove()
      .then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  }

  function listFriends(cb) {
    if (!ready) { cb([]); return; }
    db.ref('friends/' + uid).once('value').then(function (snap) {
      var out = [];
      snap.forEach(function (c) { out.push({ uid: c.key, name: (c.val() && c.val().name) || 'لاعب' }); });
      cb(out);
    }).catch(function () { cb([]); });
  }

  function sendChat(otherUid, text, cb) {
    if (!ready) { cb && cb(false); return; }
    db.ref('chats/' + chatIdWith(otherUid)).push({
      from: uid, text: String(text).slice(0, 500), ts: firebase.database.ServerValue.TIMESTAMP
    }).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  }

  function onChat(otherUid, cb) {
    if (!ready) return function () {};
    var ref = db.ref('chats/' + chatIdWith(otherUid)).limitToLast(50);
    var h = ref.on('value', function (snap) {
      var out = [];
      snap.forEach(function (c) { var m = c.val(); if (m) out.push({ from: m.from, text: m.text, ts: m.ts || 0 }); });
      out.sort(function (a, b) { return a.ts - b.ts; });
      cb(out, uid);
    }, function () { cb([], uid); });
    return function () { ref.off('value', h); };
  }

  function blockUser(otherUid, cb) {
    if (!ready) { cb && cb(false); return; }
    var up = {};
    up['blocks/' + uid + '/' + otherUid] = true;
    up['friends/' + uid + '/' + otherUid] = null;
    db.ref().update(up).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  }

  function reportUser(otherUid, reason, cb) {
    if (!ready) { cb && cb(false); return; }
    db.ref('modreports').push({
      reporter: uid, reported: otherUid, reason: String(reason).slice(0, 200),
      ts: firebase.database.ServerValue.TIMESTAMP
    }).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  }

  // ---------- alliances ----------
  var BAD_WORDS = ['كس', 'زب', 'عرص', 'شرموط', 'خول', 'منيوك', 'fuck', 'shit', 'bitch', 'cunt', 'nigger'];
  function cleanChat(t) {
    var s = String(t || '').slice(0, 200);
    if (global.GhazwaData && global.GhazwaData.filterText) return global.GhazwaData.filterText(s);
    BAD_WORDS.forEach(function (w) {
      s = s.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '***');
    });
    return s;
  }

  function myAlliance(cb) {
    if (!ready || !uid) { cb && cb(null); return; }
    db.ref('player_alliance/' + uid).once('value').then(function (snap) {
      var aid = snap.val();
      if (!aid) { cb(null); return; }
      db.ref('alliances/' + aid).once('value').then(function (a) {
        var v = a.val();
        if (!v) { cb(null); return; }
        v.id = aid; cb(v);
      }).catch(function () { cb(null); });
    }).catch(function () { cb(null); });
  }

  function listAlliances(cb) {
    if (!ready) { cb && cb([]); return; }
    db.ref('alliances').orderByChild('memberCount').limitToLast(50).once('value').then(function (snap) {
      var out = [];
      snap.forEach(function (c) { var v = c.val(); v.id = c.key; out.push(v); });
      out.reverse();
      cb(out);
    }).catch(function () { cb([]); });
  }

  function createAlliance(name, tag, playerName, cb) {
    if (!ready || !uid) { cb && cb(false, 'غير متصل'); return; }
    name = String(name || '').trim().slice(0, 24);
    tag = String(tag || '').trim().slice(0, 5);
    if (name.length < 3 || tag.length < 2) { cb(false, 'الاسم ٣ أحرف على الأقل والشعار حرفان على الأقل'); return; }
    db.ref('player_alliance/' + uid).once('value').then(function (snap) {
      if (snap.val()) { cb(false, 'أنت بالفعل في تحالف'); return; }
      db.ref('alliances').orderByChild('tag').equalTo(tag).limitToFirst(1).once('value').then(function (dup) {
        if (dup.exists()) { cb(false, 'هذا الشعار مستخدم بالفعل'); return; }
        var aid = db.ref('alliances').push().key;
        var up = {};
        up['alliances/' + aid] = { name: name, tag: tag, leader: uid, createdAt: firebase.database.ServerValue.TIMESTAMP, memberCount: 1 };
        up['alliance_members/' + aid + '/' + uid] = { name: String(playerName || 'قائد').slice(0, 20), role: 'leader' };
        up['player_alliance/' + uid] = aid;
        db.ref().update(up).then(function () { cb(true); }).catch(function (e) { cb(false, String(e && e.message || e)); });
      }).catch(function (e) { cb(false, String(e && e.message || e)); });
    }).catch(function (e) { cb(false, String(e && e.message || e)); });
  }

  function joinAlliance(aid, playerName, cb) {
    if (!ready || !uid) { cb && cb(false, 'غير متصل'); return; }
    db.ref('alliances/' + aid).once('value').then(function (snap) {
      var a = snap.val();
      if (!a) { cb(false, 'التحالف غير موجود'); return; }
      if ((a.memberCount || 0) >= 50) { cb(false, 'التحالف ممتلئ'); return; }
      var up = {};
      up['alliance_members/' + aid + '/' + uid] = { name: String(playerName || 'عضو').slice(0, 20), role: 'member' };
      up['player_alliance/' + uid] = aid;
      up['alliances/' + aid + '/memberCount'] = (a.memberCount || 0) + 1;
      db.ref().update(up).then(function () { cb(true); }).catch(function (e) { cb(false, String(e && e.message || e)); });
    }).catch(function (e) { cb(false, String(e && e.message || e)); });
  }

  function leaveAlliance(cb) {
    if (!ready || !uid) { cb && cb(false, 'غير متصل'); return; }
    db.ref('player_alliance/' + uid).once('value').then(function (snap) {
      var aid = snap.val();
      if (!aid) { cb(false, 'لست في تحالف'); return; }
      db.ref('alliances/' + aid).once('value').then(function (a) {
        var av = a.val() || {};
        var up = {};
        up['player_alliance/' + uid] = null;
        if (av.leader === uid) {
          // leader leaves -> disband (parent delete covers the member rows;
          // never mix parent + child deletes in one update, Firebase rejects it)
          up['alliances/' + aid] = null;
          up['alliance_members/' + aid] = null;
          up['alliance_chat/' + aid] = null;
        } else {
          up['alliance_members/' + aid + '/' + uid] = null;
          up['alliances/' + aid + '/memberCount'] = Math.max(0, (av.memberCount || 1) - 1);
        }
        try {
          db.ref().update(up).then(function () { cb(true); }).catch(function (e) { cb(false, String(e && e.message || e)); });
        } catch (e) { cb(false, String(e && e.message || e)); }
      });
    }).catch(function (e) { cb(false, String(e && e.message || e)); });
  }

  function listMembers(aid, cb) {
    if (!ready) { cb && cb([]); return; }
    db.ref('alliance_members/' + aid).once('value').then(function (snap) {
      var out = [];
      snap.forEach(function (c) { var v = c.val(); v.uid = c.key; out.push(v); });
      out.sort(function (a, b) { return (a.role === 'leader' ? -1 : 0) - (b.role === 'leader' ? -1 : 0); });
      cb(out);
    }).catch(function () { cb([]); });
  }

  // ---------- alliance weekly loot goal ----------
  function weekKeyNow() {
    var d = new Date();
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = (t.getUTCDay() + 6) % 7;
    t.setUTCDate(t.getUTCDate() - day + 3);
    var first = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
    var fday = (first.getUTCDay() + 6) % 7;
    first.setUTCDate(first.getUTCDate() - fday + 3);
    var week = 1 + Math.round((t - first) / (7 * 86400000));
    return t.getUTCFullYear() + '-W' + (week < 10 ? '0' : '') + week;
  }

  // add battle loot to the alliance's shared weekly pot (resets on week change)
  function reportAllianceLoot(aid, amount) {
    if (!ready || !uid || !aid || !(amount > 0)) return;
    var wk = weekKeyNow();
    db.ref('alliances/' + aid + '/weekly').transaction(function (w) {
      if (!w || w.week !== wk) w = { week: wk, loot: 0 };
      w.loot = (w.loot || 0) + Math.round(amount);
      return w;
    }).catch(function () {});
  }

  function getAllianceWeekly(aid, cb) {
    if (!ready) { cb && cb(null); return; }
    db.ref('alliances/' + aid + '/weekly').once('value').then(function (snap) {
      cb && cb(snap.val());
    }).catch(function () { cb && cb(null); });
  }

  // claim this week's reward; succeeds only if goal reached and not already claimed
  function claimAllianceWeekly(aid, goal, cb) {
    if (!ready || !uid) { cb && cb(false); return; }
    var wk = weekKeyNow();
    db.ref('alliances/' + aid + '/weekly').transaction(function (w) {
      if (!w || w.week !== wk) return; // abort
      if ((w.loot || 0) < goal) return; // abort
      if (w.claimed && w.claimed[uid]) return; // abort
      if (!w.claimed) w.claimed = {};
      w.claimed[uid] = true;
      return w;
    }).then(function (res) { cb && cb(res.committed); })
      .catch(function () { cb && cb(false); });
  }

  var chatListeners = {};
  function allianceChatSend(aid, text, playerName, cb) {
    if (!ready || !uid) { cb && cb(false); return; }
    var clean = cleanChat(text);
    if (!clean.trim()) { cb(false); return; }
    db.ref('alliance_chat/' + aid).push({
      from: uid, name: String(playerName || 'لاعب').slice(0, 20),
      text: clean, ts: firebase.database.ServerValue.TIMESTAMP
    }).then(function () { cb && cb(true); }).catch(function () { cb && cb(false); });
  }

  function allianceChatOn(aid, cb) {
    if (!ready) return;
    allianceChatOff(aid);
    chatListeners[aid] = db.ref('alliance_chat/' + aid).limitToLast(50).on('value', function (snap) {
      var out = [];
      snap.forEach(function (c) { out.push(c.val()); });
      cb(out);
    });
  }

  function allianceChatOff(aid) {
    if (chatListeners[aid]) { db.ref('alliance_chat/' + aid).off('value', chatListeners[aid]); delete chatListeners[aid]; }
  }

  function publishProfile(playerName, palLevel) {
    if (!ready || !uid) return;
    db.ref('players/' + uid).update({ name: String(playerName || 'لاعب').slice(0, 20), pal: palLevel || 1, ts: firebase.database.ServerValue.TIMESTAMP }).catch(function () {});
  }

  function leaderboard(cb) {
    if (!ready) { cb && cb([]); return; }
    db.ref('players').orderByChild('pal').limitToLast(50).once('value').then(function (snap) {
      var out = [];
      snap.forEach(function (c) { var v = c.val(); v.uid = c.key; out.push(v); });
      out.reverse();
      cb(out);
    }).catch(function () { cb([]); });
  }

  global.GhazwaNet = {
    init: init, sync: sync, fetchKingdoms: fetchKingdoms,
    reportAttack: reportAttack, applyIncoming: applyIncoming,
    isReady: function () { return ready; },
    getUid: function () { return uid; },
    myCode: myCode, chatIdWith: chatIdWith,
    sendFriendRequest: sendFriendRequest, listRequests: listRequests,
    acceptRequest: acceptRequest, declineRequest: declineRequest,
    listFriends: listFriends, sendChat: sendChat, onChat: onChat,
    blockUser: blockUser, reportUser: reportUser,
    signInGoogle: signInGoogle, linkGoogle: linkGoogle, isAnonymous: isAnonymous,
    takeRedirectError: takeRedirectError, saveFull: saveFull, loadFull: loadFull, hasConflict: hasConflict,
    onRequests: onRequests, onFriends: onFriends,
    myAlliance: myAlliance, listAlliances: listAlliances, createAlliance: createAlliance,
    reportAllianceLoot: reportAllianceLoot, getAllianceWeekly: getAllianceWeekly, claimAllianceWeekly: claimAllianceWeekly,
    joinAlliance: joinAlliance, leaveAlliance: leaveAlliance, listMembers: listMembers,
    allianceChatSend: allianceChatSend, allianceChatOn: allianceChatOn, allianceChatOff: allianceChatOff,
    publishProfile: publishProfile, leaderboard: leaderboard, cleanChat: cleanChat
  };
})(typeof window !== 'undefined' ? window : this);
