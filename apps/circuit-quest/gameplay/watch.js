(() => {
  const movie = document.querySelector('#movie');
  const help = document.querySelector('#help');
  const links = [...document.querySelectorAll('nav a')];
  const time = url => {
    const t = new URL(url).searchParams.get('t');
    return ['3','8','13','16','20'].includes(t) ? Number(t) : null;
  };
  const canonical = document.querySelector('link[rel="canonical"]').href;
  const byId = id => document.getElementById(id);
  const storeLinks = [...document.querySelectorAll('.stores a')].map(el => ({el,url:el.href}));
  const codes = [...document.querySelectorAll('.codes img')].map(el => ({el,src:el.getAttribute('src')}));
  const verdict = byId('verdict'), again = byId('again');
  const choices = [...byId('vote').querySelectorAll('button')];
  const prompt = document.querySelector('.prompt p');
  const swapText = prompt.textContent;
  const defaultNote = byId('install-note').textContent;
  const questions = [
    {
      start:'Spot the', end:'resistor swap.', text:swapText,
      choices:['Bug battle','LED build','Same value'],
      right:0, answer:'Bug Hunt used 390 Ω at 0:04.5. The blink project used 220 Ω at 0:14. The battle wins by 170 Ω.',
      next:'Try the silver chest question →', target:'?t=20',
      share:{title:'Spot the resistor swap | Circuit Quest',text:'A bug battle or a blinking LED? Catch both resistor values in 30 seconds and tell me which was higher.',url:canonical}
    },
    {
      start:'Open the', end:'silver chest.', text:'Press play. Which bonus shows the bigger percentage on the blue line?',
      choices:['Damage','Overload','They tie'],
      right:1, answer:'Wire Whip shows +4% damage and +12% Overload per hit. The Overload percentage is three times as large.',
      next:'Try the resistor swap →', target:'?t=3',
      share:{title:'The silver chest | Circuit Quest',text:'Six seconds. One silver chest. Which bonus shows the bigger percentage, damage or Overload?',url:canonical+'?t=20'}
    }
  ];
  let current;
  function setQuestion(chest) {
    const q = questions[Number(chest)];
    if (q === current) return;
    current = q;
    document.querySelector('h1 span').textContent = q.start;
    document.querySelector('h1 em').textContent = q.end;
    prompt.textContent = q.text;
    byId('vote').setAttribute('aria-label', q.text);
    choices.forEach((b,i) => {
      b.textContent = q.choices[i];
      b.setAttribute('aria-pressed','false');
    });
    verdict.textContent = '';
    again.hidden = true;
    again.firstElementChild.textContent = q.next;
    again.firstElementChild.href = q.target;
    byId('manual').querySelector('input').value = q.share.url;
    byId('manual').hidden = true;
    byId('copied').textContent = '';
    byId('install-note').textContent = chest ? 'Play Bug Hunt free and earn Relic Chests. This reward came from one recorded hunt. Yours may differ.' : defaultNote;
    storeLinks.forEach(({el,url}) => { el.href = chest ? url.replace('cq_gameplay_watch','cq_chest_replay') : url; });
    codes.forEach(({el,src}) => {
      el.setAttribute('src', chest ? 'chest-'+src : src);
      el.width = el.height = src === 'play.png' ? 183 : (chest ? 135 : 147);
    });
  }
  let deepLink = time(location.href);
  setQuestion(deepLink === 20);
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
      const chapterUrl = new URL(location.href);
      chapterUrl.searchParams.set('t', String(deepLink));
      try { history.replaceState(history.state, '', chapterUrl.href); } catch { /* Chapters also work when embedded without history access. */ }
      setQuestion(deepLink === 20);
      movie.currentTime = deepLink;
      movie.play().catch(() => { help.textContent = 'Tap play in the video, or use the MP4 link below.'; });
    });
  }
  movie.addEventListener('playing', () => { help.textContent = ''; });
  movie.addEventListener('timeupdate', () => {
    const ends = [8,10,16,20,26];
    links.forEach((a,i) => {
      if (movie.currentTime >= time(a.href) && movie.currentTime < ends[i]) a.setAttribute('aria-current','time');
      else a.removeAttribute('aria-current');
    });
  });
  choices.forEach((choice,i) => {
    choice.addEventListener('click', () => {
      choices.forEach(b => b.setAttribute('aria-pressed', String(b === choice)));
      verdict.textContent = (i === current.right ? 'You caught it! ' : 'Look again. ') + current.answer;
      again.hidden = false;
    });
  });
  byId('vote').hidden = false;
  const share = document.querySelector('#share');
  const status = document.querySelector('#copied');
  const manual = document.querySelector('#manual');
  share.addEventListener('click', async () => {
    const data = current.share;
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
