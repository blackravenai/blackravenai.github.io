// Three browser practice rounds. Only the first is the tray from the recorded Blind Build turn.
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const el = key => by('b-' + key);
  const tasks = [
    {color: 'yellow', tint: '#ffcf43', supply: 5, drop: 2.1, min: 5, max: 8, tray: [3300, 0, 390, 82]},
    {color: 'red', tint: '#ff777f', supply: 3.3, drop: 2, min: 5, max: 6, tray: [220, 0, 47, 1800]},
    {color: 'blue', tint: '#69ceff', supply: 5, drop: 3.2, min: 7, max: 10, tray: [1500, 0, 39, 180]}
  ];
  const home = 'https://www.blackravenai.com/apps/circuit-quest/resistor-challenge/';
  const intro = document.querySelector('.intro');
  const title = by('page-title');
  const warmup = Array.from(title.childNodes);
  const eyebrow = intro.querySelector('.eyebrow'), original = eyebrow.textContent;
  const card = by('blind');
  if (window.self === window.top) {
    const stores = document.querySelectorAll('#get-game .store-link');
    el('ios').href = stores[0].href;
    el('android').href = stores[1].href;
  }
  const label = r => r === 0 ? 'Wire only' : r >= 1000 ? r / 1000 + ' kΩ' : r + ' Ω';
  const points = () => hits.filter(Boolean).length;
  let hits = [], tested = false, rival = null, active = false, token = 0;
  function focus(node) {
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'nearest'});
  }
  function choices(name, prompt, options) {
    const field = document.createElement('fieldset');
    const legend = document.createElement('legend');
    const group = document.createElement('div');
    legend.textContent = prompt;
    group.className = 'b-options';
    for (const [value, copy] of options) {
      const option = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = value;
      input.autocomplete = 'off';
      option.append(input, document.createTextNode(copy));
      group.append(option);
    }
    field.append(legend, group);
    el('tray').append(field);
  }
  const finish = el('finish'), replay = el('replay'), watch = el('watch');
  const replayLabel = watch.textContent;
  let playId = 0;
  function closeReplay() {
    playId++;
    finish.pause();
    replay.hidden = true;
    watch.setAttribute('aria-expanded','false');
    watch.textContent = replayLabel;
    el('note').hidden = true;
    replay.querySelector('details').open = false;
  }
  function replayProblem() {
    if (replay.hidden) return;
    el('note').textContent = 'Press Play or open “Read the finish” for the full move.';
    el('note').hidden = false;
  }
  finish.addEventListener('error', replayProblem);
  finish.addEventListener('playing', () => { el('note').hidden = true; });
  by('recorded-move').addEventListener('toggle', () => {
    if (by('recorded-move').open) closeReplay();
  });
  window.addEventListener('pagehide', closeReplay);
  function round(scroll) {
    closeReplay();
    const t = tasks[hits.length];
    tested = false;
    el('level').textContent = 'Build ' + (hits.length + 1) + ' of 3';
    el('total').textContent = points() + ' / 3 hits';
    by('blind-title').textContent = hits.length ? 'Hit the ' + t.color + ' LED target.' : 'Flipwick has 23 HP. Light the yellow LED.';
    el('supply').textContent = t.supply + ' V';
    el('drop').textContent = t.drop + ' V';
    el('target').textContent = t.min + '–' + t.max + ' mA';
    el('lamp').style.color = t.tint;
    el('lamp').classList.remove('on');
    el('tray').replaceChildren();
    choices('part', '1. Pick a part', t.tray.map(r => [r, label(r)]));
    choices('leg', '2. Which LED leg faces that part?', [['forward','Long (+)'],['reverse','Short (−)']]);
    choices('pin', '3. Connect the other leg to…', [['GND','GND'],['5V','+ supply']]);
    el('test').disabled = true;
    el('test').textContent = 'Choose all three';
    el('test').hidden = false;
    el('answer').hidden = el('end').hidden = true;
    watch.hidden = true;
    if (scroll) {
      focus(by('blind-title'));
      card.scrollIntoView({block:'start'});
    }
  }
  function reset(scroll) {
    token++;
    hits = [];
    el('status').textContent = '';
    el('manual').hidden = true;
    el('manual').value = '';
    el('match').hidden = rival === null;
    el('match').textContent = rival === null ? '' :
      (rival === 3 ? 'Can you match a perfect 3/3?' : 'Can you beat ' + rival + '/3?');
    round(scroll);
  }
  function route(scroll) {
    const hash = location.hash, match = /^#blind(?:-([0-3]))?$/.exec(hash);
    if (!match && hash && hash !== '#challenge') return;
    const next = match && match[1] !== undefined ? Number(match[1]) : null;
    if (active === !!match && rival === next) return;
    closeReplay();
    active = !!match;
    rival = next;
    card.hidden = !active;
    by('challenge').hidden = by('blind-start').hidden = intro.querySelector('.lead').hidden = active;
    document.querySelector('.share-section').hidden = active;
    by('b-route').hidden = !active;
    document.querySelector('.skip-link').href = active ? '#blind' : '#challenge';
    by('recorded-move').open = false;
    if (active) {
      eyebrow.textContent = 'Browser practice · Blind Build';
      const line = document.createElement('span');
      line.textContent = 'One test each.';
      title.replaceChildren('Three builds.', document.createElement('br'), line);
      reset(scroll);
    } else {
      token++;
      title.replaceChildren(...warmup);
      eyebrow.textContent = original;
      if (scroll) {
        by('question-title').tabIndex = -1;
        focus(by('question-title'));
        by('challenge').scrollIntoView({block:'start'});
      }
    }
  }
  el('tray').addEventListener('change', () => {
    if (!active || tested) return;
    for (const input of el('tray').querySelectorAll('input')) {
      input.parentElement.classList.toggle('chosen', input.checked);
    }
    const n = el('tray').querySelectorAll('input:checked').length;
    el('test').disabled = n !== 3;
    el('test').textContent = n === 3 ? 'Test circuit' : n + ' / 3 selected';
  });
  el('test').addEventListener('click', () => {
    if (!active || tested) return;
    const picks = Array.from(el('tray').querySelectorAll('input:checked'), i => i.value);
    if (picks.length !== 3) return;
    const [part, leg, pin] = picks, r = Number(part), t = tasks[hits.length];
    if (!t.tray.includes(r)) return;
    tested = true;
    for (const field of el('tray').querySelectorAll('fieldset')) field.disabled = true;
    const current = r ? (t.supply - t.drop) * 1000 / r : null;
    const hit = pin === 'GND' && leg === 'forward' && current !== null &&
      current >= t.min && current <= t.max;
    hits.push(hit);
    el('total').textContent = points() + ' / 3 hits';
    el('lamp').classList.toggle('on', hit);
    el('test').hidden = true;
    el('answer').hidden = false;
    const verdict = el('verdict');
    verdict.dataset.hit = hit ? 'yes' : 'no';
    if (pin !== 'GND') {
      verdict.textContent = 'Both ends are on + supply.';
      el('why').textContent = 'There’s no voltage across the loop. Return the other LED leg to GND.';
    } else if (leg !== 'forward') {
      verdict.textContent = 'The LED is backward.';
      el('why').textContent = 'Turn the long leg toward the positive side. The short leg goes to GND.';
    } else if (!r) {
      verdict.textContent = 'A wire can’t limit the current.';
      el('why').textContent = 'Choose a resistor in series with the LED to set the current.';
    } else {
      verdict.textContent = current.toFixed(1) + ' mA · ' +
        (hit ? 'Target hit!' : current < t.min ? 'Below target' : 'Above target');
      el('why').textContent = '1,000 × (' + t.supply + ' − ' + t.drop + ') ÷ ' + r +
        ' = ' + current.toFixed(1) + ' mA.' + (hit ? '' : current < t.min ?
          ' A smaller resistor raises the current.' : ' A larger resistor lowers the current.');
    }
    const solution = t.tray.find(n => n > 0 && (t.supply-t.drop)*1000/n >= t.min && (t.supply-t.drop)*1000/n <= t.max);
    el('fix').textContent = (hit ? 'Your build' : 'A working build') + ' · ' + label(solution) +
      ' → long leg (+) → short leg (−) → GND.';
    watch.hidden = hits.length !== 1;
    const done = hits.length === tasks.length;
    el('next').hidden = done;
    el('next').textContent = 'Next build →';
    if (done) {
      const n = points();
      el('end').hidden = false;
      el('result').textContent = n + '/3 · ' + (rival === null ?
        ['Try a fresh run.', 'One target hit!', 'One away!', 'Perfect run!'][n] :
        n > rival ? 'You beat the target!' : n === rival ? 'You tied!' : 'Try again?');
      el('summary').textContent = tasks.map((task,i) => task.color + (hits[i] ? ' ✓' : ' ×')).join('   ·   ');
    }
    focus(verdict);
    el('answer').scrollIntoView({block:'start'});
  });
  el('next').onclick = () => { if (active && tested && hits.length < 3) round(true); };
  el('reset').onclick = () => reset(true);
  watch.onclick = () => {
    if (!active || !tested || hits.length !== 1) return;
    if (!replay.hidden) { closeReplay(); return; }
    by('recorded-move').open = false;
    replay.hidden = false;
    watch.setAttribute('aria-expanded', 'true');
    watch.textContent = 'Close replay ↑';
    const attempt = ++playId;
    try {
      if (finish.currentTime) finish.currentTime = 0;
      const request = finish.play();
      if (request) request.catch(() => { if (attempt === playId) replayProblem(); });
    } catch { replayProblem(); }
    focus(finish);
  };
  el('copy').onclick = async () => {
    if (!active || hits.length !== 3) return;
    const turn = ++token, n = points();
    const text = 'I hit ' + n + '/3 in the Circuit Quest browser challenge. Three LEDs. One test each. ' +
      (n === 3 ? 'Can you match it?' : 'Can you beat it?') + '\n' + home + '#blind-' + n;
    el('manual').hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      if (turn === token) el('status').textContent = 'Copied your score and a fresh challenge. No answers included.';
    } catch {
      if (turn !== token) return;
      el('status').textContent = 'Select all and copy this challenge.';
      el('manual').hidden = false;
      el('manual').value = text;
      el('manual').focus();
      el('manual').select();
    }
  };
  by('blind-start').hidden = by('blind-after').hidden = false;
  window.addEventListener('hashchange', () => route(true));
  route(false);
})();
