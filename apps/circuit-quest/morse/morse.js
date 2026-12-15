(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const alphabet = {C:'-.-.', Q:'--.-', Y:'-.--', X:'-..-'};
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
  // Transfer a fixed public project only when requested. Guesses stay on the page.
  const copy = el('copy'), manual = el('manual');
  copy.hidden = false;
  copy.onclick = async () => {
    copy.disabled = true;
    manual.hidden = true;
    const notice = el('copy-state');
    notice.textContent = 'Opening CQ Signal Light…';
    try {
      const response = await fetch(el('file').href, {credentials:'omit', redirect:'error'});
      if (!response.ok) throw new Error();
      const data = await response.text();
      const project = JSON.parse(data);
      if (project.format !== 'ohm.build' || project.build?.name !== 'CQ Signal Light') throw new Error();
      try {
        await navigator.clipboard.writeText(data);
        notice.textContent = 'Build copied. Paste it in Workbench → Import.';
      } catch {
        manual.value = data;
        manual.hidden = false;
        manual.select();
        notice.textContent = 'Copy the selected text, then paste it in Workbench → Import.';
      }
    } catch {
      notice.textContent = 'Couldn’t load the build. Try Save build file or check your connection.';
    } finally {
      copy.disabled = false;
    }
  };
  reset();
  el('panel').hidden = false;
})();
