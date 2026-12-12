(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const choices = Array.from(document.querySelectorAll('[data-ohms]'));
  const supplies = [5, 9, 3.3];
  const readings = supplies.map(v => choices.map(button => {
    const r = Number(button.dataset.ohms);
    const ma = 1000 * (v - 2.1) / r;
    return {r, label: r === 1000 ? '1 kΩ' : r + ' Ω', current: ma.toFixed(1) + ' mA',
      state: ma < 5 ? 'Low' : ma > 8 ? 'High' : 'Fits'};
  }));
  const answers = readings.map(row => row.findIndex(item => item.state === 'Fits'));
  const descriptions = [
    'Subtract the LED drop. That leaves 2.9 V across the resistor.',
    'The supply went up. A larger resistor brings the current back down.',
    'Just 1.2 V is left across the resistor. The smallest resistance wins.'
  ];
  let round = 0;
  let revealed = false;
  let score = 0;
  let group = false;
  function resetBoard() {
    revealed = false;
    byId('step').textContent = 'Round ' + (round + 1) + ' of 3';
    byId('title').textContent = ['Which resistor fits?', 'What if we go higher?', 'Now drop the voltage.'][round];
    byId('volts').textContent = supplies[round] + ' V';
    document.querySelectorAll('.ticks i').forEach((tick, i) => {
      tick.className = i <= round ? 'on' : '';
    });
    choices.forEach(button => {
      button.disabled = false;
      button.className = '';
      button.querySelector('small').textContent = '';
    });
    byId('verdict').textContent = '';
    byId('why').textContent = '';
    byId('advance').textContent = 'Reveal answer';
    byId('clue').hidden = false;
    byId('clue').textContent = 'Get a hint';
    byId('clue').setAttribute('aria-expanded', 'false');
    byId('hint').hidden = true;
    byId('hint').textContent = 'Current in mA = 1,000 × (' + supplies[round] + ' − 2.1) ÷ resistance in ohms.';
  }
  function reveal(index) {
    if (revealed) return;
    revealed = true;
    const answer = answers[round];
    const best = readings[round][answer];
    if (index === null) group = true;
    if (index === answer) score++;
    choices.forEach((button, i) => {
      const item = readings[round][i];
      button.disabled = true;
      button.className = i === answer ? 'win' : i === index ? 'miss' : '';
      button.querySelector('small').textContent = item.current + ' · ' + item.state;
    });
    const prefix = index === null ? 'Choice ' + (answer + 1) + ' wins. ' :
      index === answer ? 'Got it! ' : 'Current too ' + readings[round][index].state.toLowerCase() + '. ';
    byId('verdict').textContent = prefix + best.label + ' gives ' + best.current + '.';
    byId('why').textContent = descriptions[round];
    byId('hint').hidden = true;
    byId('clue').hidden = true;
    byId('advance').textContent = round === 2 ? 'See results & Bug Hunt' : 'Next round →';
    byId('advance').focus({preventScroll:true});
  }
  function moveFocus(node) {
    node.focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
  function finish() {
    byId('stage').hidden = true;
    byId('finish').hidden = false;
    byId('score').textContent = group ? 'How did everyone do?' :
      ['0 out of 3. Try again!', '1 out of 3', '2 out of 3', '3 out of 3. Perfect!'][score];
    byId('rounds').replaceChildren();
    answers.forEach((answer, i) => {
      const item = readings[i][answer];
      const row = document.createElement('p');
      row.textContent = supplies[i] + ' V → ' + item.label + ' → ' + item.current;
      byId('rounds').append(row);
    });
    byId('video').replaceChildren(byId('clip').content.cloneNode(true));
    moveFocus(byId('score'));
  }
  choices.forEach((button, i) => button.addEventListener('click', () => reveal(i)));
  byId('advance').addEventListener('click', () => {
    if (!revealed) return reveal(null);
    if (round === 2) return finish();
    round++;
    resetBoard();
    moveFocus(byId('title'));
  });
  byId('clue').addEventListener('click', () => {
    const hint = byId('hint');
    hint.hidden = !hint.hidden;
    byId('clue').setAttribute('aria-expanded', String(!hint.hidden));
    byId('clue').textContent = hint.hidden ? 'Get a hint' : 'Hide hint';
  });
  byId('again').addEventListener('click', () => {
    const video = byId('video').querySelector('video');
    if (video) video.pause();
    byId('video').replaceChildren();
    round = 0;
    score = 0;
    group = false;
    byId('finish').hidden = true;
    byId('stage').hidden = false;
    resetBoard();
    moveFocus(byId('title'));
  });
  byId('share').addEventListener('click', async () => {
    const url = document.querySelector('link[rel=canonical]').href;
    try {
      await navigator.clipboard.writeText(url);
      byId('note').textContent = 'Game link copied.';
    } catch {
      byId('note').textContent = 'Copy this link — ' + url;
    }
  });
  resetBoard();
  byId('stage').hidden = false;
  byId('share').hidden = false;
})();
