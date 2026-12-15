(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const period = 2500;
  const puzzles = [
    { a: 500, task: 'Which light stays on for two seconds?', pick: 'B',
      why: 'Both flash every 2.5 s. B stays on for 2 s. Swapping the delays in A would fix it.' },
    { a: 1000, task: 'Which light is on for 60% of each cycle?', pick: 'B',
      why: 'B stays on for 1.5 of every 2.5 seconds. Divide 1.5 by 2.5 to get 0.6, or 60%.' },
    { a: 1300, task: 'Which light is on for 100 ms longer than it is off?', pick: 'A',
      why: 'A spends 1,300 ms on and 1,200 ms off. The difference is just one tenth of a second.' }
  ];
  const lights = ['A', 'B'];
  const watch = byId('watch');
  let round = 0;
  let score = 0;
  let answered = false;
  let frame = null;
  function onTime(id) {
    return id === 'A' ? puzzles[round].a : period - puzzles[round].a;
  }
  function toggleTrace(show) {
    byId('trace').hidden = !show;
    byId('scope').textContent = show ? 'Hide traces' : 'Show traces';
    byId('scope').setAttribute('aria-expanded', String(show));
  }
  function lamp(id, state) {
    const button = byId(id);
    button.classList.toggle('on', state === 'On');
    button.querySelector('small').textContent = state;
  }
  function stop(finished = false) {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    for (const id of lights) lamp(id, answered ? (puzzles[round].pick === id ? 'Pass' : 'Fail') : finished ? 'Done' : 'Ready');
    watch.textContent = finished ? '▶ Replay' : '▶ Play 5 seconds';
    byId('bar').style.transform = finished ? 'scaleX(1)' : 'scaleX(0)';
  }
  watch.addEventListener('click', () => {
    if (frame !== null) return stop();
    let start;
    watch.textContent = '■ Stop';
    function tick(time) {
      if (start === undefined) start = time;
      const elapsed = time - start;
      if (elapsed >= period * 2) return stop(true);
      for (const id of lights) lamp(id, elapsed % period < onTime(id) ? 'On' : 'Off');
      byId('bar').style.transform = 'scaleX(' + elapsed / (period * 2) + ')';
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame !== null) stop();
  });
  function updateScore() {
    byId('score').textContent = 'Score ' + score + ' / 3';
  }
  function reset() {
    answered = false;
    stop();
    updateScore();
    toggleTrace(false);
    byId('advance').hidden = true;
    byId('hint').hidden = false;
    byId('result').replaceChildren();
    byId('round').textContent = 'Round ' + (round + 1) + ' / 3';
    byId('task').textContent = puzzles[round].task;
    for (const id of lights) {
      byId(id).disabled = false;
      byId(id).classList.remove('match');
      const width = onTime(id) / 10;
      const line = document.querySelector('.' + id.toLowerCase() + ' path');
      line.setAttribute('d', 'M1 43 V7 H' + width + ' V43 H250 V7 H' + (250 + width) + ' V43 H499');
      byId('times' + id).textContent = id + ' · ' + onTime(id) + ' ms on / ' + (period - onTime(id)) + ' ms off';
    }
  }
  function answer(id) {
    if (answered) return;
    answered = true;
    stop();
    const current = puzzles[round];
    const hit = current.pick === id;
    if (hit) score++;
    updateScore();
    for (const name of lights) byId(name).disabled = true;
    byId(current.pick).classList.add('match');
    byId('hint').hidden = true;
    const verdict = document.createElement('strong');
    verdict.textContent = (hit ? 'Correct! ' : 'You picked ' + id + '. ') + current.pick + ' passes.';
    const last = round === puzzles.length - 1;
    byId('result').replaceChildren(verdict, current.why + (last ? ' Final score ' + score + '/3.' : ''));
    toggleTrace(true);
    byId('advance').hidden = false;
    byId('next').textContent = last ? 'Play again' : 'Next round →';
    byId('next').focus({preventScroll:true});
    byId('trace').scrollIntoView({block:'nearest'});
    byId('advance').scrollIntoView({block:'nearest'});
  }
  for (const id of lights) byId(id).addEventListener('click', () => answer(id));
  byId('scope').addEventListener('click', () => toggleTrace(byId('trace').hidden));
  byId('next').addEventListener('click', () => {
    if (!answered) return;
    round = (round + 1) % puzzles.length;
    if (!round) score = 0;
    reset();
    byId('task').focus({preventScroll:true});
    byId('panel').scrollIntoView({block:'nearest'});
  });
  byId('copy').addEventListener('click', async () => {
    const url = document.querySelector('link[rel="canonical"]').href;
    byId('manual').hidden = true;
    try {
      await navigator.clipboard.writeText(url);
      byId('notice').textContent = 'Challenge copied. Your friend starts at round one.';
    } catch {
      const box = byId('manual');
      box.hidden = false;
      box.value = url;
      box.focus();
      box.select();
      byId('notice').textContent = 'Copy this link to start at round one.';
    }
  });
  reset();
  byId('panel').hidden = false;
  byId('copy').hidden = false;
})();
