// Schutz: Entwicklertools, Quelltext-Ansicht, Rechtsklick und Kopieren sperren (nicht auf dem eigenen Rechner beim Entwickeln)
(() => {
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)) return;
  const free = (t) => t && t.closest && t.closest('input,textarea,[contenteditable]');
  addEventListener('contextmenu', e => { if (!free(e.target)) e.preventDefault(); }, true);
  for (const ev of ['copy', 'cut', 'dragstart', 'selectstart']) addEventListener(ev, e => { if (!free(e.target)) e.preventDefault(); }, true);
  addEventListener('keydown', e => {
    const c = e.ctrlKey || e.metaKey, k = e.code;
    if (k === 'F12' || (c && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyK', 'KeyM'].includes(k)) || (c && e.altKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyU'].includes(k)) || (c && ['KeyU', 'KeyS', 'KeyP'].includes(k))) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  let out = false;
  const trip = () => {
    if (out || (typeof NET !== 'undefined' && NET.admin)) return; out = true;
    try { if (typeof NET !== 'undefined' && NET.ws) NET.ws.close(); } catch (e) { }
    document.documentElement.innerHTML = '<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#000;color:#ffd54f;font:20px sans-serif;text-align:center"><div>⚠ Entwicklertools sind in Fallout Empire nicht erlaubt.<br><br><small style="color:#aaa">Schließe sie und lade die Seite neu.</small></div></body>';
  };
  const chk = new Function('debugger');
  setInterval(() => { const t = performance.now(); chk(); if (performance.now() - t > 150) trip(); }, 1000);
})();
