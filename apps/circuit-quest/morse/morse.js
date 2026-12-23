(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const alphabet = {
    A:'.-', B:'-...', C:'-.-.', D:'-..', E:'.', F:'..-.', G:'--.', H:'....', I:'..',
    J:'.---', K:'-.-', L:'.-..', M:'--', N:'-.', O:'---', P:'.--.', Q:'--.-',
    R:'.-.', S:'...', T:'-', U:'..-', V:'...-', W:'.--', X:'-..-', Y:'-.--', Z:'--..'
  };
  const rounds = [
    ['QC','The letters traded places. C ends short, Q ends long.'],
    ['CY','Listen to the second letter. Q starts with two long pulses. Y starts long, short.'],
    ['XQ','Look at the first letter. C alternates long and short. X has two short pulses in the middle.']
  ];
  const beat = 0.24;
  function signal(code) {
    let cursor = 0;
    const marks = [];
    for (const [index,letter] of [...code].entries()) {
      if (index) cursor += 3;
      for (const [j,part] of [...alphabet[letter]].entries()) {
        if (j) cursor++;
        const length = part === '-' ? 3 : 1;
        marks.push({start:cursor, length});
        cursor += length;
      }
    }
    return {code,marks,units:cursor};
  }
  const groups = [...document.querySelectorAll('.trace')];
  const picks = [...document.querySelectorAll('[data-pick]')];
  const plays = [...document.querySelectorAll('[data-play]')];
  const lamp = document.querySelector('.lamp');
  const bar = document.querySelector('.progress i');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const side = i => i ? 'B' : 'A';
  let current = 0, score = 0, pair, right, answered, opened;
  let generation = 0, frame = 0, ctx, voice, useSound = false;
  const tell = msg => { el('state').textContent = msg; };
  function draw(i, through) {
    const track = groups[i];
    const bits = pair[i].marks.filter(m => through >= m.start);
    track.replaceChildren();
    for (const m of bits) {
      const pulse = document.createElement('i');
      pulse.style.gridColumn = (m.start+1)+' / span '+m.length;
      track.append(pulse);
    }
    const words = bits.map((m,k) => (k===4 ? 'pause, ' : '')+(m.length===1 ? 'short' : 'long'));
    track.setAttribute('aria-label','Signal '+side(i)+' '+(words.join(', ') || 'hidden'));
  }
  function allowChoices() {
    picks.forEach(b => { b.disabled = answered || !opened.every(Boolean); });
  }
  function halt() {
    generation++;
    cancelAnimationFrame(frame);
    if (voice) {
      voice.stop();
      voice.disconnect();
      voice = null;
    }
    lamp.classList.remove('on');
    bar.style.transform = 'scaleX(0)';
    el('stop').disabled = true;
    plays.forEach((b,i) => {
      draw(i,opened[i] ? Infinity : -1);
      b.textContent = (opened[i] ? '↻ Play ' : '▶ Play ')+side(i);
      b.disabled = false;
    });
    allowChoices();
  }
  function reset() {
    right = Math.random() < .5 ? 0 : 1;
    pair = right ? [signal(rounds[current][0]),signal('CQ')] : [signal('CQ'),signal(rounds[current][0])];
    answered = false;
    opened = [false,false];
    halt();
    groups.forEach((_,i) => draw(i,-1));
    picks.forEach(b => b.classList.remove('correct'));
    el('round').textContent = 'Round '+(current+1)+' of 3';
    el('answer').textContent = '';
    el('finish').hidden = true;
    el('next').hidden = true;
    tell('Play A and B or show both patterns.');
  }
  async function play(i) {
    halt();
    const turn = generation;
    const data = pair[i];
    plays.forEach(b => { b.disabled = true; });
    picks.forEach(b => { b.disabled = true; });
    el('stop').disabled = false;
    tell('Playing '+side(i)+'…');
    let clock = () => performance.now()/1000;
    if (useSound) {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!ctx) ctx = new Audio();
        if (ctx.state !== 'running') await ctx.resume();
        if (generation !== turn) return;
        if (ctx.state !== 'running') throw new Error('no audio');
        clock = () => ctx.currentTime;
      } catch {
        if (generation !== turn) return;
        useSound = false;
        soundLabel();
        el('audioNote').textContent = 'Sound unavailable. The pulse patterns still work.';
      }
    }
    const start = clock()+.05;
    const duration = data.units*beat;
    if (useSound) {
      const gain = ctx.createGain();
      voice = ctx.createOscillator();
      voice.frequency.value = 580;
      voice.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = 0;
      for (const m of data.marks) {
        const on = start + m.start*beat, off = on + m.length*beat;
        gain.gain.setValueAtTime(0,on);
        gain.gain.linearRampToValueAtTime(.075,on+.008);
        gain.gain.setValueAtTime(.075,off-.008);
        gain.gain.linearRampToValueAtTime(0,off);
      }
      voice.start(start);
      voice.stop(start+duration);
    }
    let drawn = -1;
    function update() {
      if (generation !== turn) return;
      const elapsed = clock()-start;
      const n = elapsed/beat;
      if (elapsed >= duration) {
        opened[i] = true;
        draw(i,Infinity);
        halt();
        tell(answered ? 'Replay complete.' : opened.every(Boolean) ? 'Pick the call.' : 'Now try '+side(1-i)+'.');
        return;
      }
      if (!motion.matches) {
        lamp.classList.toggle('on',data.marks.some(m => n>=m.start && n<m.start+m.length));
        bar.style.transform = 'scaleX('+Math.max(0,elapsed/duration)+')';
        if (Math.floor(n)!==drawn) {draw(i,n);drawn=Math.floor(n);}
      }
      frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
  }
  function soundLabel() {
    el('sound').textContent = useSound ? 'Sound on' : 'Sound off';
    el('sound').setAttribute('aria-pressed',String(useSound));
  }
  el('sound').onclick = () => {
    if (!el('stop').disabled) {halt();tell('Playback stopped. Play again with your new setting.');}
    useSound = !useSound;
    soundLabel();
    el('audioNote').textContent = '';
  };
  el('stop').onclick = () => {halt();tell('Stopped. Replay either signal.');};
  el('show').onclick = () => {
    opened = [true,true];
    halt();
    groups.forEach((_,i)=>draw(i,Infinity));
    tell(answered ? 'Both signals shown.' : 'Both signals shown. Pick the call.');
  };
  plays.forEach((b,i) => {b.onclick = () => play(i);});
  picks.forEach((b,i) => {
    b.onclick = () => {
      if (answered || !opened.every(Boolean)) return;
      answered = true;
      if (i===right) score++;
      allowChoices();
      picks[right].classList.add('correct');
      tell(side(right)+' calls CQ. '+side(1-right)+' sends '+rounds[current][0]+'.');
      const end = current === rounds.length-1;
      el('finish').hidden = !end;
      el('answer').textContent = (i===right ? 'You got it. ' : 'Close! ')+rounds[current][1] +
        (end ? ' Final score '+score+'/3.' : '');
      el('next').hidden = false;
      el('next').textContent = end ? 'Play again ↻' : 'Next pair →';
    };
  });
  el('next').onclick = () => {
    if (++current === rounds.length) {current = 0;score = 0;}
    reset();
    el('round').focus();
  };
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && !el('stop').disabled) {halt();tell('Paused when you left. Play again when ready.');}
  });
  let wasOpen;
  window.addEventListener('beforeprint',()=>{wasOpen=el('club').open;el('club').open=true;});
  window.addEventListener('afterprint',()=>{el('club').open=wasOpen;});
  document.querySelector('header a[href="#club"]').addEventListener('click', () => {
    el('club').open = true;
  });
  if (location.hash==='#club') el('club').open = true;
  // Use a single public template for every choice. The build fetch never includes the two letters. Only puzzle links encode them.
  let file = el('file');
  const copy = el('copy'), manual = el('manual'), notice = el('copy-state');
  const originalURL = file.href, originalName = file.download, originalHint = el('rhythm').textContent;
  const selectors = [el('first'), el('second')];
  const dialog = el('decode'), flash = el('flash'), reveal = el('reveal');
  const symbols = letter => alphabet[letter].replaceAll('.', '·').replaceAll('-', '−');
  const words = letter => [...alphabet[letter]].map(mark => mark === '.' ? 'short' : 'long').join(' ');
  let choice = 'CQ', revision = 0, customURL, customText, template;
  async function baseProject() {
    if (template) return template;
    const response = await fetch(originalURL, {credentials:'omit', redirect:'error'});
    if (!response.ok) throw new Error();
    const data = await response.text();
    const project = JSON.parse(data);
    if (project.format !== 'ohm.build' || project.version !== 1 ||
        project.build?.name !== 'CQ Signal Light' || !project.build.code.includes('void loop()')) throw new Error();
    template = data;
    return data;
  }
  function personalize(text, letters) {
    const project = JSON.parse(text), build = project.build;
    build.name = letters+' Signal Light';
    build.summary = 'Choose Test → My code and run the simulation. Watch the red LED spell '+letters+'. '+
      [...letters].map(ch => ch+' is '+words(ch)+'.').join(' ');
    const data = signal(letters);
    const calls = data.marks.map(({start,length},i) => {
      const next = data.marks[i+1]?.start ?? data.units+7;
      return '    flash('+length+', '+(next-start-length)+');';
    });
    const header = build.code.slice(0,build.code.indexOf('void loop()')).replace('CQ Signal Light',build.name);
    build.code = [header+'void loop() {','  while (true) {',...calls,'  }','}'].join('\n');
    return JSON.stringify(project,null,2)+'\n';
  }
  function clearCopy() {
    manual.hidden = true;
    manual.value = '';
    notice.textContent = '';
  }
  async function changeLetters() {
    const next = selectors.map(s=>s.value).join('');
    if (!/^[A-Z]{2}$/.test(next)) return;
    const token = ++revision;
    choice = next;
    const id = (next.charCodeAt(0)-65)*26 + next.charCodeAt(1)-64;
    el('relay-note').href = 'relay/#note='+String(id).padStart(3,'0');
    clearCopy();
    if (customURL) {
      // Give the next file a fresh anchor. Some URL implementations cache opaque blob URLs.
      const fresh = file.cloneNode(true);
      fresh.removeAttribute('href');
      file.replaceWith(fresh);
      file = fresh;
      URL.revokeObjectURL(customURL);
    }
    customURL = customText = undefined;
    el('retry').hidden = true;
    file.hidden = false;
    copy.disabled = false;
    el('letters-title').textContent = next+'.';
    el('project-title').textContent = next+' Signal Light';
    selectors.forEach((s,i) => {
      const marks = el(s.id+'-marks');
      marks.textContent = symbols(next[i]);
      marks.setAttribute('aria-label',words(next[i]));
    });
    if (next === 'CQ') {
      el('rhythm').textContent = originalHint;
      file.href = originalURL;
      file.download = originalName;
      return;
    }
    el('rhythm').textContent = 'Watch for '+words(next[0])+', then '+words(next[1])+'.';
    file.hidden = copy.disabled = true;
    file.removeAttribute('href');
    notice.textContent = 'Preparing your build…';
    try {
      const text = await baseProject();
      if (token !== revision) return;
      customText = personalize(text,next);
      copy.disabled = false;
      notice.textContent = '';
      if (!URL.createObjectURL) {
        notice.textContent = 'Use Copy build to move your letters into Circuit Quest.';
        return;
      }
      customURL = URL.createObjectURL(new Blob([customText],{type:'application/json'}));
      file.href = customURL;
      file.download = next.toLowerCase()+'-signal-light.ohm.json';
      file.hidden = false;
    } catch {
      if (token !== revision) return;
      notice.textContent = 'Couldn’t prepare the build. Try again or choose C and Q to save the original.';
      el('retry').hidden = false;
    }
  }
  el('retry').onclick = changeLetters;
  copy.hidden = false;
  copy.onclick = async () => {
    const token = revision;
    copy.disabled = true;
    clearCopy();
    notice.textContent = 'Opening '+choice+' Signal Light…';
    try {
      const data = customText ?? await baseProject();
      if (token !== revision) return;
      try {
        await navigator.clipboard.writeText(data);
        if (token === revision) notice.textContent = 'Build copied. Paste it in Bench → Import (Workbench in the sidebar).';
      } catch {
        if (token !== revision) return;
        manual.value = data;
        manual.hidden = false;
        manual.select();
        notice.textContent = 'Copy the selected text, then paste it in Bench → Import (Workbench in the sidebar).';
      }
    } catch {
      if (token === revision) notice.textContent = 'Couldn’t load the build. Try Save build file or check your connection.';
    } finally {
      if (token === revision) copy.disabled = false;
    }
  };
  // Partner round. No autoplay. The printed marks work with no light or sound.
  let pulseFrame = null;
  function stopPreview() {
    if (pulseFrame !== null) cancelAnimationFrame(pulseFrame);
    pulseFrame = null;
    el('pilot').classList.remove('on');
    flash.textContent = '▶ Play the light';
  }
  flash.onclick = () => {
    if (pulseFrame !== null) {stopPreview();return;}
    const data = signal(choice), startTime = performance.now();
    flash.textContent = 'Stop the light';
    function update(now) {
      const position = (now-startTime)/250;
      if (position >= data.units || !dialog.open) {stopPreview();return;}
      el('pilot').classList.toggle('on',data.marks.some(m => position>=m.start && position<m.start+m.length));
      pulseFrame = requestAnimationFrame(update);
    }
    pulseFrame = requestAnimationFrame(update);
  };
  el('pass').onclick = () => {
    halt();
    stopPreview();
    el('message-marks').textContent = [...choice].map(symbols).join('  /  ');
    el('message-marks').setAttribute('aria-label',[...choice].map(words).join(', pause, '));
    el('key-card').open = false;
    el('decoded').textContent = '';
    el('swap').hidden = true;
    reveal.hidden = false;
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  reveal.onclick = () => {
    stopPreview();
    el('key-card').open = false;
    el('decoded').textContent = choice;
    reveal.hidden = true;
    el('swap').hidden = false;
    el('swap').focus();
  };
  el('back').onclick = () => dialog.close();
  el('swap').onclick = () => { dialog.close(); selectors[0].focus(); };
  dialog.addEventListener('close',stopPreview);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview();});
  for (const letter of Object.keys(alphabet)) {
    selectors.forEach(s => s.add(new Option(letter,letter)));
    const row = document.createElement('div'), marks = document.createElement('span');
    marks.textContent = symbols(letter);
    marks.setAttribute('aria-label',words(letter));
    row.append(letter, marks);
    el('decoder-key').append(row);
  }
  selectors.forEach((s,i) => {s.value=choice[i];s.onchange=changeLetters;});
  function openSignal() {
    const match = /^#flash=([0-9]{3})$/.exec(location.hash);
    if (!match || +match[1]<1 || +match[1]>676) return false;
    const n = Number(match[1])-1;
    selectors[0].value = String.fromCharCode(65+Math.floor(n/26));
    selectors[1].value = String.fromCharCode(65+n%26);
    changeLetters();
    el('build').focus();
    el('build').scrollIntoView({block:'start'});
    return true;
  }
  window.addEventListener('hashchange', openSignal);
  el('pass').hidden = !dialog.showModal;
  el('letter-picker').hidden = false;
  reset();
  el('panel').hidden = false;
  if (!openSignal()) changeLetters();
})();
