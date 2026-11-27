/* ممالك النيل - sound effects, pure WebAudio, no audio files */
(function (global) {
  'use strict';
  var ctx = null;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } }
    return ctx;
  }
  function tone(f, d, type, g, slideTo, delay) {
    var c = ac(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), ga = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + d);
    ga.gain.setValueAtTime(g || 0.07, t0);
    ga.gain.exponentialRampToValueAtTime(0.001, t0 + d);
    o.connect(ga); ga.connect(c.destination);
    o.start(t0); o.stop(t0 + d);
  }
  function drum(d, g, delay) {
    var c = ac(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var len = Math.floor(c.sampleRate * d);
    var buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = c.createBufferSource(); s.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 200;
    var ga = c.createGain();
    ga.gain.setValueAtTime(g || 0.18, t0);
    ga.gain.exponentialRampToValueAtTime(0.001, t0 + d);
    s.connect(f); f.connect(ga); ga.connect(c.destination);
    s.start(t0);
  }
  global.GhazwaSfx = {
    click: function () { tone(620, 0.06, 'square', 0.045); },
    build: function () { tone(300, 0.16, 'triangle', 0.09, 540); },
    collect: function () { tone(880, 0.09, 'sine', 0.08, 1320); tone(1320, 0.08, 'sine', 0.05, null, 0.07); },
    train: function () { tone(440, 0.1, 'triangle', 0.07, 660); },
    war: function () { drum(0.2, 0.22); drum(0.2, 0.22, 0.25); drum(0.3, 0.26, 0.5); },
    hit: function () { drum(0.08, 0.07); },
    win: function () { tone(520, 0.12, 'triangle', 0.09); tone(660, 0.12, 'triangle', 0.09, null, 0.12); tone(880, 0.22, 'triangle', 0.1, null, 0.24); },
    lose: function () { tone(300, 0.3, 'sawtooth', 0.06, 140); }
  };
})(typeof window !== 'undefined' ? window : this);
