// Trusted clock: server time when online, never goes backwards when the device clock is changed.
(function (w) {
  'use strict';
  var KEY = 'nk-clock-floor', offset = 0, known = false, last = 0;
  var floor = 0; try { floor = +localStorage.getItem(KEY) || 0; } catch (e) {}
  var t0 = Math.max(Date.now(), floor), p0 = (w.performance && performance.now()) || 0;
  function mono() { return t0 + ((w.performance && performance.now()) || 0) - p0; }
  function now() {
    var base = Date.now() + (known ? offset : 0);
    var v = Math.max(base, last);          // a clock moved backwards is ignored
    if (!known) v = Math.max(v, floor);    // offline: never earlier than the last time we saw
    last = v; return Math.round(v);
  }
  function setOffset(off) {
    if (typeof off !== 'number' || isNaN(off)) return false;
    offset = off; known = true; last = 0; t0 = Date.now() + off; p0 = (w.performance && performance.now()) || 0;
    return true;
  }
  function remember() { try { localStorage.setItem(KEY, String(now())); } catch (e) {} }
  w.NKClock = { now: now, setOffset: setOffset, remember: remember, offset: function () { return offset; }, known: function () { return known; } };
})(window);
