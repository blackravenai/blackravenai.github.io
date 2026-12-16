(() => {
  const movie = document.querySelector('#movie');
  const help = document.querySelector('#help');
  const links = [...document.querySelectorAll('nav a')];
  const time = url => Number(new URL(url).searchParams.get('t'));
  let deepLink = time(location.href);
  if (links.some(a => time(a.href) === deepLink)) {
    const seek = () => { movie.currentTime = deepLink; };
    if (movie.readyState >= 1) seek();
    else movie.addEventListener('loadedmetadata', seek, {once:true});
  }
  // Chapter links remain real URLs for copying or opening separately.
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      deepLink = time(link.href);
      movie.currentTime = deepLink;
      movie.play().catch(() => { help.textContent = 'Tap play in the video, or use the MP4 link below.'; });
    });
  }
  movie.addEventListener('playing', () => { help.textContent = ''; });
  movie.addEventListener('timeupdate', () => {
    const ends = [8,10,16,20];
    links.forEach((a,i) => {
      if (movie.currentTime >= time(a.href) && movie.currentTime < ends[i]) a.setAttribute('aria-current','time');
      else a.removeAttribute('aria-current');
    });
  });
  const quiz = document.querySelector('#vote');
  const choices = [...quiz.querySelectorAll('button')];
  for (const choice of choices) {
    choice.setAttribute('aria-pressed','false');
    choice.addEventListener('click', () => {
      choices.forEach(b => b.setAttribute('aria-pressed', String(b === choice)));
      const lead = {battle:'You caught it!',blink:'The LED build used the smaller one.',tie:'They differ by 170 Ω.'};
      document.querySelector('#verdict').textContent = lead[choice.value] +
        ' Bug Hunt used 390 Ω at 0:04.5. The blink project used 220 Ω at 0:14.';
    });
  }
  quiz.hidden = false;
  const share = document.querySelector('#share');
  const status = document.querySelector('#copied');
  const manual = document.querySelector('#manual');
  const data = {
    title:'Spot the resistor swap | Circuit Quest',
    text:'A bug battle or a blinking LED? Catch both resistor values in 30 seconds and tell me which was higher.',
    url:document.querySelector('link[rel="canonical"]').href
  };
  share.addEventListener('click', async () => {
    status.textContent = '';
    manual.hidden = true;
    if (navigator.share) {
      try { await navigator.share(data); return; }
      catch (err) { if (err.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(data.text + ' ' + data.url);
      status.textContent = 'Challenge copied. The answer stays hidden.';
    } catch {
      manual.hidden = false;
      const field = manual.querySelector('input');
      field.focus();
      field.select();
    }
  });
  share.hidden = false;
  for (const button of document.querySelectorAll('#host [data-copy]')) {
    const field = document.getElementById(button.dataset.copy);
    const notice = button.parentElement.querySelector('[role="status"]');
    button.hidden = false;
    button.addEventListener('click', async () => {
      notice.textContent = '';
      try {
        await navigator.clipboard.writeText(field.value);
        notice.textContent = 'Copied.';
      } catch {
        field.focus();
        field.select();
        notice.textContent = 'Text selected. Choose Copy on your device.';
      }
    });
  }
})();
