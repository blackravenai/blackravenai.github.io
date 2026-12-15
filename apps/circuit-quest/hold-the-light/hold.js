(() => {
  'use strict';
  // Recorded by the app's Hold the light judge, indexed by HIGH-LOW delays.
  const readings = {
    "500-500": [
      495,
      false
    ],
    "500-1000": [
      495,
      false
    ],
    "500-1500": [
      495,
      false
    ],
    "500-2000": [
      495,
      false
    ],
    "500-2500": [
      495,
      false
    ],
    "1000-500": [
      995,
      false
    ],
    "1000-1000": [
      995,
      false
    ],
    "1000-1500": [
      995,
      false
    ],
    "1000-2000": [
      995,
      false
    ],
    "1000-2500": [
      995,
      false
    ],
    "1500-500": [
      1495,
      false
    ],
    "1500-1000": [
      1495,
      false
    ],
    "1500-1500": [
      1495,
      false
    ],
    "1500-2000": [
      1495,
      false
    ],
    "1500-2500": [
      1495,
      false
    ],
    "2000-500": [
      1995,
      true
    ],
    "2000-1000": [
      1995,
      true
    ],
    "2000-1500": [
      1995,
      true
    ],
    "2000-2000": [
      1995,
      true
    ],
    "2000-2500": [
      1995,
      true
    ],
    "2500-500": [
      2495,
      false
    ],
    "2500-1000": [
      2495,
      false
    ],
    "2500-1500": [
      2495,
      false
    ],
    "2500-2000": [
      2495,
      false
    ],
    "2500-2500": [
      2495,
      false
    ]
  };
  const el = id => document.getElementById(id);
  const high = el('first');
  const low = el('second');

  function report(metric, hint, win = false) {
    el('reply').dataset.win = String(win);
    el('metric').textContent = metric;
    el('tip').textContent = hint;
  }
  function pending() {
    report('Goal · 1,950–2,050 ms on', 'Test your edit to check the on-time.');
  }
  for (const select of [high, low]) {
    select.disabled = false;
    select.addEventListener('change', pending);
  }
  el('buttons').hidden = false;
  el('test').addEventListener('click', () => {
    const [ms, win] = readings[high.value + '-' + low.value];
    let hint;
    if (win) {
      hint = 'HIGH starts the light. The first delay holds it there. Try a different second delay. Can you still win?';
    } else if (high.value === '500' && low.value !== '500') {
      hint = 'You changed how long it stays dark. Try the delay just after HIGH.';
    } else if (ms > 2050) {
      hint = 'Too long. Shorten the delay between HIGH and LOW.';
    } else {
      hint = 'Too short. Which delay happens while the pin is HIGH?';
    }
    report(ms.toLocaleString('en-US') + ' ms on' + (win ? ' · Quest cleared' : ''), hint, win);
  });
  el('reset').addEventListener('click', () => {
    high.value = low.value = '500';
    report('Goal · 1,950–2,050 ms on', 'Change a number, then check the on-time.');
    high.focus();
  });
  el('share').hidden = false;
  el('share').addEventListener('click', async () => {
    const url = document.querySelector('link[rel="canonical"]').href;
    const input = el('manual');
    input.hidden = true;
    try {
      await navigator.clipboard.writeText(url);
      el('note').textContent = 'Puzzle link copied without the answer.';
    } catch {
      input.value = url;
      input.hidden = false;
      input.focus();
      input.select();
      el('note').textContent = 'Copy this puzzle link.';
    }
  });
})();
