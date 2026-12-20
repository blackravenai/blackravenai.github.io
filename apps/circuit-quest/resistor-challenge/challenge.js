(() => {
  'use strict';
  const choices = document.getElementById('choices');
  const buttons = Array.from(choices.querySelectorAll('button[data-ohms]'));
  const feedback = document.getElementById('feedback');
  const title = document.getElementById('feedback-title');
  const math = document.getElementById('feedback-math');
  const explanation = document.getElementById('feedback-explanation');
  const options = new Set([220, 390, 1000]);
  const nextStep = document.getElementById('next-step');
  const move = document.getElementById('recorded-move');
  const clip = move.querySelector('video');
  const note = document.getElementById('player-note');
  document.getElementById('play-move').addEventListener('click', () => {
    move.open = true;
    note.hidden = true;
    clip.focus({preventScroll: true});
    clip.scrollIntoView({behavior: 'instant', block: 'center'});
    if (clip.ended) clip.currentTime = 0;
    clip.play().catch(() => { note.hidden = false; });
  });
  clip.addEventListener('playing', () => { note.hidden = true; });
  move.addEventListener('toggle', () => {
    if (!move.open && !clip.paused) clip.pause();
  });

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const resistance = Number(button.dataset.ohms);
      if (!options.has(resistance)) return;
      const current = 1000 * (5 - 2.1) / resistance;
      const verdict = current < 5 ? 'below' : current > 8 ? 'above' : 'inside';
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      feedback.dataset.verdict = verdict;
      title.textContent = current.toFixed(1) + ' mA — ' + verdict + ' this target.';
      math.textContent = '1,000 × (5 − 2.1) ÷ ' + resistance.toLocaleString('en-US') + ' = ' + current.toFixed(1) + ' mA';
      explanation.textContent = verdict === 'inside'
        ? '390 Ω fits. Watch the player place the LED. Which leg faces the resistor?'
        : verdict === 'above'
          ? 'More resistance lowers the current. Try another choice, or reveal the answers.'
          : 'Less resistance raises the current. Try another choice, or reveal the answers.';
      math.hidden = false;
      explanation.hidden = false;
      nextStep.hidden = verdict !== 'inside';
    });
  });
  choices.hidden = false;
  feedback.hidden = false;
  document.getElementById('fallback-choices').hidden = true;

  const copyButton = document.getElementById('copy-challenge');
  const copyStatus = document.getElementById('copy-status');
  const manualCopy = document.getElementById('manual-copy');
  const shareMessage = document.getElementById('share-message');
  const {passLink, passText} = document.getElementById("challenge").dataset;
  const message = passLink && passText ? passText + "\n" + passLink : '5 V supply. 2.1 V LED. Target: 5–8 mA. Which resistor fits: 220 Ω, 390 Ω or 1 kΩ? Try this one-question Circuit Quest challenge — no app or parts needed: https://www.blackravenai.com/apps/circuit-quest/resistor-challenge/';
  shareMessage.value = message;
  copyButton.addEventListener('click', async () => {
    copyButton.disabled = true;
    copyStatus.textContent = '';
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('Clipboard unavailable');
      }
      await navigator.clipboard.writeText(message);
      manualCopy.hidden = true;
      copyStatus.textContent = 'Challenge copied. Paste it wherever you want to share.';
    } catch {
      manualCopy.hidden = false;
      copyStatus.textContent = 'Copy the message below to share the challenge.';
      shareMessage.focus();
      shareMessage.select();
    } finally {
      copyButton.disabled = false;
    }
  });
  copyButton.hidden = false;
})();
