/* ممالك النيل - emoji replacement: every emoji in the UI is drawn as an inline SVG icon,
   so the look is identical on every phone and never shows empty boxes. */
(function () {
  'use strict';
  function S(inner, vb) { return '<svg viewBox="' + (vb || '0 0 24 24') + '" aria-hidden="true">' + inner + '</svg>'; }
  var ST = ' stroke-linecap="round" stroke-linejoin="round"';
  var star = '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" fill="#f7c531" stroke="#a9780a" stroke-width="1.4"' + ST + '/>';
  var M = {
    '🌾': S('<path d="M12 22V9" stroke="#8a6a1a" stroke-width="1.8" stroke-linecap="round"/><g fill="#e0b13a" stroke="#8a6a1a" stroke-width="1.1"><ellipse cx="12" cy="5" rx="2" ry="3.2"/><ellipse cx="8" cy="9" rx="2" ry="3.2" transform="rotate(-35 8 9)"/><ellipse cx="16" cy="9" rx="2" ry="3.2" transform="rotate(35 16 9)"/><ellipse cx="8.6" cy="14" rx="2" ry="3.2" transform="rotate(-35 8.6 14)"/><ellipse cx="15.4" cy="14" rx="2" ry="3.2" transform="rotate(35 15.4 14)"/></g>'),
    '💎': S('<path d="M6 3h12l4 6-10 12L2 9z" fill="#4fc3f7" stroke="#0b6a96" stroke-width="1.4" stroke-linejoin="round"/><path d="M2 9h20M9 3l-2 6 5 12 5-12-2-6" fill="none" stroke="#0b6a96" stroke-width="1.1" stroke-linejoin="round"/>'),
    '🪙': S('<circle cx="12" cy="12" r="9.5" fill="#f5c542" stroke="#a9780a" stroke-width="1.6"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#a9780a" stroke-width="1.2"/><path d="M12 7.5v9M9.6 9.6c0-1 1-1.6 2.4-1.6s2.4.7 2.4 1.6-1 1.5-2.4 1.8-2.4.9-2.4 1.9 1 1.7 2.4 1.7 2.4-.7 2.4-1.7" fill="none" stroke="#a9780a" stroke-width="1.2" stroke-linecap="round"/>'),
    '💰': S('<path d="M9 3h6l-1.5 3h-3z" fill="#b8742a" stroke="#5a3510" stroke-width="1.3"' + ST + '/><path d="M8.5 7.5C4 10 3 14 3.5 17c.5 3 3.5 4.5 8.5 4.5s8-1.5 8.5-4.5c.5-3-.5-7-5-9.5z" fill="#c58540" stroke="#5a3510" stroke-width="1.5"' + ST + '/><path d="M12 11v7M10 12.5c0-.8.9-1.3 2-1.3s2 .5 2 1.3-.9 1.2-2 1.4-2 .6-2 1.5.9 1.4 2 1.4 2-.5 2-1.4" fill="none" stroke="#f5e09a" stroke-width="1.3" stroke-linecap="round"/>'),
    '⭐': S(star), '★': null, '☆': null,
    '▫': S('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" fill="none" stroke="#b9a77a" stroke-width="1.6"' + ST + '/>'),
    '🛡': S('<path d="M12 2l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5z" fill="#3b82c4" stroke="#1d3a63" stroke-width="1.6"' + ST + '/><path d="M12 5v14M7 9h10" stroke="#fff" stroke-width="1.4" opacity=".7"/>'),
    '⚔': S('<path d="M4 3.5l9.5 9.5-1.8 1.8L2.2 5.3zM20 3.5L10.5 13l1.8 1.8L21.8 5.3z" fill="#cfd6df" stroke="#4b535c" stroke-width="1.3"' + ST + '/><path d="M12 15l3.5 3.5M12 15l-3.5 3.5M16.5 17l3 3M7.5 17l-3 3" stroke="#8a5a1a" stroke-width="2.4" stroke-linecap="round"/>'),
    '🗡': S('<path d="M19.5 3.5L9 14l1.8 1.8L21 5.3z" fill="#cfd6df" stroke="#4b535c" stroke-width="1.3"' + ST + '/><path d="M8 15l3 3M7 19l-3 2" stroke="#8a5a1a" stroke-width="2.6" stroke-linecap="round"/>'),
    '👑': S('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#f7c531" stroke="#a9780a" stroke-width="1.6"' + ST + '/><circle cx="3" cy="8" r="1.5" fill="#f7c531" stroke="#a9780a"/><circle cx="12" cy="5" r="1.5" fill="#f7c531" stroke="#a9780a"/><circle cx="21" cy="8" r="1.5" fill="#f7c531" stroke="#a9780a"/><path d="M5.5 16h13" stroke="#a9780a" stroke-width="1.3"/>'),
    '🏰': S('<path d="M3 21V9h3v2h2V9h2v2h4V9h2v2h2V9h3v12z" fill="#d9b779" stroke="#7a5a25" stroke-width="1.5"' + ST + '/><path d="M10 21v-5a2 2 0 014 0v5" fill="#6b4a20" stroke="#4a3010" stroke-width="1.2"/><path d="M12 9V3l4 1.5L12 6" fill="#c0392b" stroke="#7a1f14" stroke-width="1.2"' + ST + '/>'),
    '⚱': S('<path d="M8 3h8v2.5c3 1.2 4 4 3.5 7-.5 3.5-2.5 6-4.5 8H9c-2-2-4-4.5-4.5-8C4 9.500 5 6.700 8 5.500z" fill="#c9773a" stroke="#6a3a14" stroke-width="1.5"' + ST + '/><path d="M6 11h12M6.800 15h10.400" stroke="#f1d29a" stroke-width="1.4"/>'),
    '🏺': null,
    '⏳': S('<path d="M6 2.5h12M6 21.500h12M7 2.500c0 5 3.500 6 5 9.500-1.500 3.500-5 4.500-5 9.500M17 2.500c0 5-3.500 6-5 9.500 1.500 3.500 5 4.500 5 9.500" fill="none" stroke="#1d3a63" stroke-width="1.7"' + ST + '/><path d="M8.500 5h7c-.5 2.500-2 3.500-3.500 5-1.500-1.500-3-2.500-3.500-5z" fill="#f2c14e"/><path d="M12 14.500c-1.500 1.500-3 2.500-3.500 5h7c-.5-2.500-2-3.500-3.500-5z" fill="#f2c14e"/>'),
    '🏹': S('<path d="M5 3c8 2 13 8 14 16" fill="none" stroke="#8a5a1a" stroke-width="2.2" stroke-linecap="round"/><path d="M5 3l14 16" stroke="#5b6470" stroke-width="1.1"/><path d="M8 16L20 4" stroke="#6b4423" stroke-width="1.8" stroke-linecap="round"/><path d="M20 4l-4 .6.7 3.200z" fill="#4b535c"/><path d="M8 16l-2.500.500.500 2.500z" fill="#c0392b"/>'),
    '👥': S('<circle cx="9" cy="8" r="3.4" fill="#f0c9a0" stroke="#7a5230" stroke-width="1.4"/><path d="M2.500 20c0-3.500 2.800-6 6.500-6s6.500 2.500 6.500 6z" fill="#2563a8" stroke="#143a66" stroke-width="1.4"' + ST + '/><circle cx="17" cy="9" r="2.700" fill="#f0c9a0" stroke="#7a5230" stroke-width="1.3"/><path d="M16.500 14.200c2.800.200 4.800 2.200 4.800 5.800h-4" fill="#3b82c4" stroke="#143a66" stroke-width="1.3"' + ST + '/>'),
    '👤': S('<circle cx="12" cy="8" r="4" fill="#f0c9a0" stroke="#7a5230" stroke-width="1.5"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7z" fill="#2563a8" stroke="#143a66" stroke-width="1.5"' + ST + '/>'),
    '🧑': null,
    '🧱': S('<rect x="2.500" y="4" width="19" height="16" rx="1.500" fill="#c9784a" stroke="#6a3a1c" stroke-width="1.5"/><path d="M2.500 9.300h19M2.500 14.700h19M9 4v5.300M16 9.300v5.400M9 14.700V20" stroke="#6a3a1c" stroke-width="1.3"/>'),
    '🎁': S('<path d="M3 12a9 6 0 0118 0v8H3z" fill="#b8742a" stroke="#5a3510" stroke-width="1.6"' + ST + '/><path d="M3 13h18" stroke="#5a3510" stroke-width="1.6"/><rect x="10" y="11" width="4" height="5.500" rx="1" fill="#f5c542" stroke="#5a3510" stroke-width="1.2"/>'),
    '🔨': S('<rect x="3" y="3.500" width="11" height="6" rx="1.200" transform="rotate(35 8.500 6.500)" fill="#8a929c" stroke="#3a3f46" stroke-width="1.4"/><path d="M12 11l8.500 8.500" stroke="#8a5a1a" stroke-width="3" stroke-linecap="round"/>'),
    '⛏': S('<path d="M4 9c3-5 11-6 16-2-5-1-10 1-12 6z" fill="#9aa3ad" stroke="#4b535c" stroke-width="1.5"' + ST + '/><path d="M12 8L5 21" stroke="#8a5a1a" stroke-width="2.600" stroke-linecap="round"/>'),
    '✅': S('<circle cx="12" cy="12" r="9.500" fill="#22c55e" stroke="#15803d" stroke-width="1.5"/><path d="M7.500 12.500l3 3 6-6.500" fill="none" stroke="#fff" stroke-width="2.400"' + ST + '/>'),
    '🚩': S('<path d="M6 21V3" stroke="#6b4423" stroke-width="2" stroke-linecap="round"/><path d="M6 4h12l-3 4 3 4H6z" fill="#e53e3e" stroke="#9b1c1c" stroke-width="1.4"' + ST + '/>'),
    '🚫': S('<circle cx="12" cy="12" r="9.500" fill="#fff" stroke="#dc2626" stroke-width="2.400"/><path d="M5.500 18.500l13-13" stroke="#dc2626" stroke-width="2.400" stroke-linecap="round"/>'),
    '📜': S('<path d="M7 3h11a2 2 0 012 2v1H9a2 2 0 00-2 2V3z" fill="#e8d4a2" stroke="#8a6a2a" stroke-width="1.3"' + ST + '/><path d="M7 3a2 2 0 00-2 2v13a3 3 0 003 3h10a2 2 0 002-2V6" fill="#f3e5bd" stroke="#8a6a2a" stroke-width="1.5"' + ST + '/><path d="M9 11h8M9 14.500h8M9 18h5" stroke="#8a6a2a" stroke-width="1.300" stroke-linecap="round"/>'),
    '📋': null,
    '🏆': S('<path d="M7 3h10v7a5 5 0 01-10 0z" fill="#f7c531" stroke="#a9780a" stroke-width="1.5"' + ST + '/><path d="M7 5H3.500v1.500A3.500 3.500 0 007 10M17 5h3.500v1.500A3.500 3.500 0 0117 10" fill="none" stroke="#a9780a" stroke-width="1.5"' + ST + '/><path d="M12 15v3M8 21h8M9.500 18h5" stroke="#a9780a" stroke-width="2"' + ST + '/>'),
    '⚡': S('<path d="M13.500 2L4.500 13.500H11l-1 8.500 9-12H13z" fill="#fbbf24" stroke="#b45309" stroke-width="1.5"' + ST + '/>'),
    '👇': S('<path d="M12 4v13M6 12l6 7 6-7" fill="none" stroke="#1d3a63" stroke-width="3"' + ST + '/>'),
    '💬': S('<path d="M4 4h16a2 2 0 012 2v9a2 2 0 01-2 2h-7l-5 4v-4H4a2 2 0 01-2-2V6a2 2 0 012-2z" fill="#3b82c4" stroke="#1d3a63" stroke-width="1.5"' + ST + '/><circle cx="8" cy="10.500" r="1.300" fill="#fff"/><circle cx="12" cy="10.500" r="1.300" fill="#fff"/><circle cx="16" cy="10.500" r="1.300" fill="#fff"/>'),
    '🎉': S('<path d="M3 21l5-14 9 9z" fill="#f7c531" stroke="#a9780a" stroke-width="1.5"' + ST + '/><path d="M12 6c1-2 3-2 3-4M15 9c2-1 4-1 5-3M17 13c2 0 3 1 4 3" fill="none" stroke="#e11d48" stroke-width="1.6" stroke-linecap="round"/><circle cx="18" cy="4" r="1.200" fill="#22c55e"/><circle cx="20" cy="10" r="1.200" fill="#3b82f6"/>'),
    '💀': S('<path d="M12 2.500c-5 0-8 3.200-8 7.500 0 2.600 1.200 4.200 2.700 5.200V19a1.500 1.500 0 001.500 1.500h7.600A1.500 1.500 0 0017.300 19v-3.800C18.800 14.200 20 12.600 20 10c0-4.300-3-7.500-8-7.500z" fill="#f1f1ee" stroke="#4b4b4b" stroke-width="1.500"' + ST + '/><circle cx="8.800" cy="11" r="2" fill="#333"/><circle cx="15.200" cy="11" r="2" fill="#333"/><path d="M12 13.500l-1 2h2zM9.800 20.500v-2.500M12 20.500v-2.500M14.200 20.500v-2.500" stroke="#4b4b4b" stroke-width="1.200"/>'),
    '⛺': S('<path d="M2 20L12 4l10 16z" fill="#d9b779" stroke="#7a5a25" stroke-width="1.500"' + ST + '/><path d="M12 4v16M9 20l3-7 3 7" fill="#6b4a20" stroke="#4a3010" stroke-width="1.200"' + ST + '/>'),
    '🗼': S('<path d="M8 21l1.500-13h5L16 21zM7 8h10l-1-4H8z" fill="#c9b27a" stroke="#6a5524" stroke-width="1.500"' + ST + '/><path d="M10 12h4M9.500 16h5" stroke="#6a5524" stroke-width="1.200"/>'),
    '🐎': S('<path d="M5 21c0-5 1-8 4-10l-1.500-4L11 4.500l1.500-2L14 5c3 1 5 4 5 8 0 3-1 5-1 8z" fill="#9a5b2a" stroke="#4a2808" stroke-width="1.500"' + ST + '/><circle cx="14" cy="8.500" r=".9" fill="#fff"/><path d="M9 7c-2 2-3 5-3 9" fill="none" stroke="#2a1404" stroke-width="2.200" stroke-linecap="round"/>'),
    '🐏': S('<path d="M7 8C4 8 3 11 5 13c-1 3 1 5 4 5 1 2 5 2 6 0 3 0 5-2 4-5 2-2 1-5-2-5-1-3-5-3-6-1z" fill="#efe6d0" stroke="#6a5a3a" stroke-width="1.500"' + ST + '/><path d="M10 12h4v5a2 2 0 01-4 0z" fill="#d7b98b" stroke="#6a5a3a" stroke-width="1.200"/>'),
    '🪨': S('<path d="M3 19l3-9 6-5 7 4 2 10z" fill="#9aa3ad" stroke="#4b535c" stroke-width="1.5"' + ST + '/><path d="M6 10l6 2 7-3" fill="none" stroke="#4b535c" stroke-width="1.100"/>'),
    '🏋': S('<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12" stroke="#1d3a63" stroke-width="2.600" stroke-linecap="round"/>'),
    '🚪': S('<path d="M5 21V4a1 1 0 011-1h9a1 1 0 011 1v17zM3 21h18" fill="#a8672a" stroke="#4a2808" stroke-width="1.500"' + ST + '/><circle cx="13" cy="12.500" r="1.100" fill="#f5c542"/><path d="M19 8l3 3-3 3M22 11h-5" fill="none" stroke="#1d3a63" stroke-width="1.600"' + ST + '/>'),
    '🔞': S('<circle cx="12" cy="12" r="9.500" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.400"/><text x="12" y="15.500" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" font-family="sans-serif">18+</text>'),
    '👋': S('<path d="M8 12V6.500a1.500 1.500 0 013 0V11M11 11V5a1.500 1.500 0 013 0v6M14 11V6a1.500 1.500 0 013 0v7M17 12.500V9.500a1.500 1.500 0 013 0V15c0 4-3 7-7 7-3 0-5-1.500-6.500-4L4 13.500a1.500 1.500 0 012.500-1.500L8 14" fill="#f4cfa4" stroke="#7a5230" stroke-width="1.400"' + ST + '/>'),
    '🌊': S('<path d="M2 9c3-3 5 3 8 0s5 3 8 0 3-1 4-1M2 15c3-3 5 3 8 0s5 3 8 0 3-1 4-1" fill="none" stroke="#2f86c4" stroke-width="2.200" stroke-linecap="round"/>'),
    '🔗': S('<path d="M10 14a4 4 0 005.600 0l3-3a4 4 0 00-5.600-5.600l-1 1M14 10a4 4 0 00-5.600 0l-3 3a4 4 0 005.600 5.600l1-1" fill="none" stroke="#1d3a63" stroke-width="2.200"' + ST + '/>'),
    '⏩': S('<path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="#1d3a63" stroke="#1d3a63" stroke-width="1.200"' + ST + '/>'),
    '☥': S('<ellipse cx="12" cy="7" rx="3.800" ry="4.800" fill="none" stroke="#a9780a" stroke-width="2.200"/><path d="M12 12v10M6 15.500h12" stroke="#a9780a" stroke-width="2.400" stroke-linecap="round"/>')
  };
  M['🏺'] = M['⚱']; M['🧑'] = M['👤']; M['📋'] = M['📜'];
  var keys = Object.keys(M).filter(function (k) { return M[k]; });
  var re = new RegExp('(' + keys.map(function (k) { return k; }).join('|') + ')\\uFE0F?', 'g');
  function iconFor(ch) { return '<i class="ei">' + M[ch] + '</i>'; }
  function walk(node) {
    if (node.nodeType === 3) {
      var t = node.nodeValue;
      if (!t || !re.test(t)) { re.lastIndex = 0; return; }
      re.lastIndex = 0;
      var p = node.parentNode;
      if (!p) return;
      var tag = p.nodeName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'TITLE' || tag === 'OPTION') return;
      var span = document.createElement('span');
      span.className = 'ew';
      span.innerHTML = t.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }).replace(re, function (m, ch) { return iconFor(ch); });
      p.replaceChild(span, node);
    } else if (node.nodeType === 1) {
      var n = node.nodeName;
      if (n === 'SVG' || n === 'svg' || n === 'SCRIPT' || n === 'STYLE' || n === 'TEXTAREA' || n === 'INPUT') return;
      if (node.classList && node.classList.contains('ei')) return;
      for (var c = node.firstChild; c;) { var nx = c.nextSibling; walk(c); c = nx; }
    }
  }
  var busy = false;
  var obs = new MutationObserver(function (list) {
    if (busy) return;
    busy = true;
    try {
      list.forEach(function (m) {
        if (m.type === 'characterData') walk(m.target);
        else m.addedNodes.forEach(function (n) { walk(n); });
      });
    } finally { busy = false; }
  });
  function start() {
    walk(document.body);
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.NKIcons = { walk: walk };
})();
