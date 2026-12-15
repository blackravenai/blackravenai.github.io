// Only copy the fixed, public template at a visitor's request.
for (const panel of document.querySelectorAll('.mail-help')) {
  const state = panel.querySelector('[role="status"]');
  for (const button of panel.querySelectorAll('button[data-part]')) {
    const part = button.dataset.part;
    const target = panel.querySelector(part === 'message' ? '[data-message]' : '[data-address]');
    if (!target || !state) continue;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(target.textContent);
        state.textContent = part === 'message'
          ? 'Message copied. Paste it into your email, fill in the blanks and send.'
          : 'Address copied. Paste it into the To field of your email.';
      } catch {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(target);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        state.textContent = 'Copy the ' + part + ' manually, then paste it into your email.';
      }
    });
    button.hidden = false;
  }
}
