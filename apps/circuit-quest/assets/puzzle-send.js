// The sender chooses a destination. Each shared link opens the original puzzle.
(() => {
  'use strict';
  const panel = document.getElementById('puzzle-send');
  if (!panel) return;
  const btn = panel.querySelector('button');
  const note = panel.querySelector('[role=status]');
  const manual = panel.querySelector('input');
  const url = panel.dataset.puzzle;
  const title = panel.dataset.question;
  const native = typeof navigator.share === 'function';
  btn.textContent = native ? 'Share puzzle' : 'Copy puzzle link';
  btn.hidden = false;
  btn.addEventListener('click', async () => {
    manual.hidden = true;
    note.textContent = '';
    if (native) {
      try {
        await navigator.share({title, url});
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      note.textContent = 'Puzzle link copied.';
    } catch {
      note.textContent = 'Copy this puzzle link.';
      manual.value = url;
      manual.hidden = false;
      manual.focus();
      manual.select();
    }
  });
  // QR visitors get one of two fixed campaign names. Never forward query text.
  if (location.search !== '?via=card') return;
  const labels = {
    '/apps/circuit-quest/warm-ups/one-wheel/pencil.html': ['cq_robot_pair','cq_axle_card'],
    '/apps/circuit-quest/warm-ups/one-wheel/race.html': ['cq_pivot_math','cq_race_card']
  };
  const pair = labels[location.pathname];
  if (!pair) return;
  for (const a of document.querySelectorAll('footer nav a')) {
    if (a.hostname === 'apps.apple.com' || a.hostname === 'play.google.com') {
      a.href = a.href.replace(pair[0],pair[1]).replace('utm_medium%3Dprint','utm_medium%3Dcard').replace('utm_medium%3Dweb','utm_medium%3Dcard');
    }
  }
})();
