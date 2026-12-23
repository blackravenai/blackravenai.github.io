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
  function sideQuest() {
    const rematch = canonical + '?via=rematch';
    const campaign = location.search === '?via=sidequest' ? 'cq_clip_quest' : 'cq_quest_reply';
    const rounds = [
      {prompt:'How much damage did the hit deal?', answers:['20','40','80'], right:1, reveal:'40 damage. Watch the number pop over Flipwick.', at:8},
      {prompt:'What was the quest on the map?', answers:['Blink a light','Catch a bug','Wire a buzzer'], right:0, reveal:'The map said “Blink a light.” The build used a 220 Ω resistor.', at:10},
      {prompt:'What did Wire Whip add per hit?', answers:['4% damage only','12% damage','12% Overload'], right:2, reveal:'The blue line shows +12% Overload per hit. The damage bonus was +4%.', at:20}
    ];
    const vote = byId('vote'), box = byId('side'), ask = byId('ask');
    const next = byId('advance'), review = byId('rewatch'), invite = byId('side-share');
    const status = byId('side-status'), manual = byId('side-url');
    let index=0, points=0, answered=false, run=0;
    document.querySelector('h1 span').textContent = 'One circuit.';
    document.querySelector('h1 em').textContent = 'Three clues.';
    prompt.textContent = 'Watch this 30-second gameplay clip once. Look for a hit, a quest and a silver chest. Can you remember all three?';
    byId('host').hidden=true;
    const hostLink=document.querySelector('a[href="#host"]');
    hostLink.href=canonical+'#host';
    hostLink.textContent='Run the group vote on the original page →';
    byId('install').textContent='Play your own side quest';
    byId('install-note').textContent='Try Bug Hunt or build your first blinking LED in Circuit Quest. Both are free to start.';
    storeLinks.forEach(({el,url}) => {el.href=url.replace('cq_gameplay_watch',campaign)});
    codes.forEach(({el,src}) => {
      el.src=(campaign==='cq_clip_quest'?'quest-':'reply-')+src;
      el.width=el.height=src==='play.png'?183:150;
    });
    let seekId=0;
    const seek=second=>{
      const ticket=++seekId;
      const play=()=>{
        if(ticket!==seekId)return;
        movie.currentTime=second;
        movie.play().catch(()=>{if(ticket===seekId)help.textContent='Use the video controls to play this moment.'});
      };
      movie.scrollIntoView({block:'nearest'});
      if(movie.readyState>=1)play();
      else {movie.addEventListener('loadedmetadata',play,{once:true});help.textContent='Press play if the clip is still loading.'}
    };
    links.forEach(link=>{
      link.addEventListener('click',event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
        event.preventDefault();seek(time(link.href));
      });
    });
    movie.addEventListener('playing',()=>{help.textContent=''});
    function show(focus) {
      const meterRound=byId('meter-round');if(meterRound)meterRound.hidden=true;
      const q=rounds[index];
      byId('side-actions').hidden=true;
      answered=false;
      verdict.textContent='';review.hidden=next.hidden=true;
      byId('counter').textContent='CLUE '+(index+1)+' / 3   ·   SCORE '+points;
      ask.textContent=q.prompt;
      vote.hidden=false;vote.setAttribute('aria-label',q.prompt);
      choices.forEach((choice,i)=>{
        choice.textContent=q.answers[i];choice.disabled=false;
        choice.removeAttribute('aria-pressed');
      });
      if(focus)ask.focus();
    }
    function result(){
      const meterRound=byId('meter-round');if(meterRound)meterRound.hidden=false;
      vote.hidden=review.hidden=true;
      byId('counter').textContent='SIDE QUEST COMPLETE';
      ask.textContent=points+' / 3  ·  '+['Try a second look','You caught one','One clue slipped by','You caught all three'][points];
      verdict.textContent='Try a rematch or challenge someone with the same clip. Your score stays here unless you share it.';
      next.textContent='Play again ↻';invite.hidden=false;
      ask.focus();
    }
    choices.forEach((choice,i)=>choice.addEventListener('click',()=>{
      if(answered||index>=3)return;
      const q=rounds[index],correct=i===q.right;
      answered=true;if(correct)points++;
      choices.forEach((c,n)=>{c.disabled=true;c.setAttribute('aria-pressed',String(n===i))});
      byId('counter').textContent='CLUE '+(index+1)+' / 3   ·   SCORE '+points;
      verdict.textContent=(correct?'You got it. ':'Look again. ')+q.reveal;
      byId('side-actions').hidden=false;
      review.textContent='Replay 0:'+String(q.at).padStart(2,'0');
      review.hidden=next.hidden=false;
      next.textContent=index===2?'See score →':'Next clue →';
      next.focus({preventScroll:true});
      next.scrollIntoView({block:'nearest'});
    }));
    review.onclick=()=>{if(answered&&index<3)seek(rounds[index].at)};
    next.onclick=()=>{
      if(index===3){
        run++;seekId++;help.textContent='';points=0;index=0;movie.pause();
        if(movie.readyState>=1)movie.currentTime=0;
        invite.hidden=manual.hidden=true;status.textContent='';manual.value='';
        show(false);movie.focus();movie.scrollIntoView({block:'nearest'});return;
      }
      if(!answered)return;
      index++;
      if(index===3)result();else show(true);
    };
    invite.onclick=async()=>{
      const ticket=run;
      const text='I caught '+points+' of 3 clues in Circuit Quest. Watch once. Can you '+(points===3?'match that':'beat me')+'?';
      status.textContent='';manual.hidden=true;
      if(navigator.share){
        try {await navigator.share({title:'One circuit. Three clues.',text,url:rematch});return}
        catch(e){if(e.name==='AbortError'||run!==ticket)return}
      }
      try {
        await navigator.clipboard.writeText(text+' '+rematch);
        if(run===ticket)status.textContent='Challenge copied. The answers stay hidden.';
      } catch {
        if(run!==ticket)return;
        manual.value=text+' '+rematch;manual.hidden=false;manual.focus();manual.select();
        status.textContent='Copy this message to send the challenge.';
      }
    };
    box.hidden=false;show(false);
  }
  if(window.top===window&&location.protocol==='https:'&&['?via=sidequest','?via=rematch'].includes(location.search)){
    sideQuest();return;
  }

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
  // Keep only a campaign label. No referrer is saved or passed to a store.
  const indie = window.top === window && !location.search &&
    /^https:\/\/built\.indie\.pit\.world\//.test(document.referrer);
  const lab = byId('swap-lab'), dial = byId('ohms');
  const directLab = new URL(location.href).searchParams.get('try') === 'swap';
  let current;
  function updateLab() {
    const r = dial.valueAsNumber;
    const ma = 2900 / r;
    const hint = ma > 8 ? 'Too high. Add resistance.' :
      ma < 5 ? 'Too low. Reduce resistance.' :
      2900 / (r - 5) > 8 ? 'You found the edge! At 360 Ω the current jumps to 8.06 mA.' :
      'In range. Can you go lower on resistance?';
    byId('resistance').textContent = r + ' Ω';
    dial.setAttribute('aria-valuetext', r + ' ohms');
    byId('less').disabled = r === Number(dial.min);
    byId('more').disabled = r === Number(dial.max);
    byId('meter').style.setProperty('--position', (ma / 20 * 100) + '%');
    byId('amps').textContent = ma.toFixed(2) + ' mA · ' + hint;
    lab.dataset.hit = String(ma >= 5 && ma <= 8);
  }
  dial.addEventListener('input', updateLab);
  for (const [id,value] of [['less',-5],['more',5],['low',220],['high',390]]) {
    byId(id).addEventListener('click', () => {
      dial.value = value > 5 ? value : dial.valueAsNumber + value;
      updateLab();
    });
  }
  function setQuestion(chest) {
    const q = questions[Number(chest)];
    if (q === current) return;
    current = q;
    lab.hidden = chest || !directLab;
    lab.open = !lab.hidden;
    dial.value = '220';
    updateLab();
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
    const campaign = chest ? 'cq_chest_replay' : indie ? 'cq_built_indie' : 'cq_gameplay_watch';
    storeLinks.forEach(({el,url}) => { el.href = url.replace('cq_gameplay_watch',campaign); });
    codes.forEach(({el,src}) => {
      el.setAttribute('src', chest ? 'chest-'+src : indie ? 'indie-'+src : src);
      el.width = el.height = src === 'play.png' ? 183 : (chest || indie ? 135 : 147);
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
      if (current === questions[0]) lab.hidden = false;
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
