'use strict';
(() => {
  const el = id => document.getElementById(id);
  const rounds = Array.from(document.querySelectorAll('[data-round]'));
  // Only the printed strip and label reader use these two fixed routes.
  const campaign = location.search === '?via=drawer' ? 'cq_drawer_quiz' :
    location.search === '?via=labels' ? 'cq_parts_labels' : '';
  if (campaign) document.querySelectorAll('#app .stores a').forEach(a => {
    a.href = a.href.replace('cq_band_game', campaign);
  });
  let index = 0;
  let points = 0;
  function reset() {
    points = index = 0;
    el('score').textContent = '0 / 3';
    el('answers').hidden = el('next').hidden = el('result').hidden = el('fallback').hidden = true;
    el('fallback').value = el('copied').textContent = '';
    rounds.forEach((round,i) => {
      round.hidden = i !== 0;
      round.querySelector('.explain').hidden = true;
      round.querySelectorAll('button').forEach(option => {
        option.disabled = false;
        option.classList.remove('hit','miss');
        option.querySelector('em').textContent = '';
      });
    });
  }
  function answer(round,choice) {
    const explanation = round.querySelector('.explain');
    if (round !== rounds[index] || !explanation.hidden) return;
    const hit = choice.dataset.pick === round.dataset.answer;
    if (hit) points++;
    el('score').textContent = points+' / 3';
    round.querySelectorAll('button').forEach(option => {
      option.disabled = true;
      if (option.dataset.pick === round.dataset.answer) {
        option.classList.add('hit');
        option.querySelector('em').textContent = '✓';
      } else if (option === choice) {
        option.classList.add('miss');
        option.querySelector('em').textContent = '×';
      }
    });
    explanation.querySelector('span').textContent = hit ? 'Correct! ' : 'You chose '+choice.dataset.pick+'. ';
    explanation.hidden = false;
    el('next').textContent = index === rounds.length-1 ? 'See score →' : 'Next pair →';
    el('next').hidden = false;
    explanation.focus();
  }
  rounds.forEach(round => {
    round.querySelectorAll('button').forEach(option => {
      option.addEventListener('click',() => answer(round,option));
    });
  });
  el('next').addEventListener('click',() => {
    if (el('next').hidden) return;
    el('next').hidden = rounds[index].hidden = true;
    index++;
    if (index < rounds.length) {
      rounds[index].hidden = false;
      rounds[index].querySelector('h2').focus();
      rounds[index].scrollIntoView({block:'nearest'});
    } else {
      el('result').hidden = false;
      el('final').textContent = points+' / 3 · '+['Try the key','One down','Almost there','Perfect run'][points];
      el('reward').textContent = points===3 ? 'Can a friend match your score without peeking at the key?' : 'Try again with the four-band guide below. The third band tells you what to multiply by.';
      el('final').focus();
      el('result').scrollIntoView({block:'start'});
    }
  });
  el('replay').addEventListener('click',() => {
    reset();
    el('r1').focus();
    window.scrollTo(0,0);
  });
  el('copy').addEventListener('click',async () => {
    const challenge = 'I got '+points+'/3 on Spot the Stripe. One band changes a resistor by a factor of 10. Can you spot it? https://www.blackravenai.com/apps/circuit-quest/led-resistor-calculator/bands/';
    try {
      await navigator.clipboard.writeText(challenge);
      el('fallback').hidden = true;
      el('copied').textContent = 'Score and puzzle link copied.';
    } catch {
      el('fallback').value = challenge;
      el('fallback').hidden = false;
      el('copied').textContent = 'Select the challenge below and copy it.';
      el('fallback').select();
    }
  });
  el('print').hidden = false;
  el('print').addEventListener('click',() => window.print());
  reset();
})();
