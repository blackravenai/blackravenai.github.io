(() => {
  const copy = document.getElementById('copy-build');
  const status = document.getElementById('build-state');
  const manual = document.getElementById('build-text');
  if (!window.fetch) return;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    copy.disabled = true;
    manual.hidden = true;
    status.textContent = 'Getting Twin Blinks…';
    try {
      const response = await fetch(document.getElementById('save-build').href, {mode:'same-origin'});
      if (!response.ok) throw Error();
      const text = await response.text();
      const file = JSON.parse(text);
      if (file.format !== 'ohm.build' || file.version !== 1 || file.build?.name !== 'Twin Blinks' || !file.build.code) throw Error();
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = 'Copied. Paste in Bench → Import (Workbench in the sidebar).';
      } catch {
        manual.value = text;
        manual.hidden = false;
        manual.focus();
        manual.select();
        status.textContent = 'Copy the selected text, then paste it in Bench → Import (Workbench in the sidebar).';
      }
    } catch {
      status.textContent = 'Couldn’t load the build. Retry or use Save build file.';
    } finally {
      copy.disabled = false;
    }
  });
})();
