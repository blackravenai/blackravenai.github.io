(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const base=document.querySelector('link[rel=canonical]').href;
  const lights=Array.from(document.querySelectorAll('.lights i'));
  const offsets=[0,600,1200,2000], pitches=[330,440,550,660];
  const gaps=offsets.slice(1).map((t,i)=>t-offsets[i]);
  const set=(id,text)=>{$(id).textContent=text};
  const pad=$('pad');
  let state, player, times, scores, target, ctx, playId=0, timers=[], voices=[], shareId=0;
  function mark(i) {
    lights.forEach((l,n)=>l.className=n<i?'done':n===i?'lit':'');
    timers.push(setTimeout(()=>lights[i].className='done',155));
  }
  function quiet(){
    voices.forEach(v=>{try{v.stop()}catch{}});
    voices=[];
  }
  function clear(){
    playId++;
    quiet();
    timers.forEach(t=>clearTimeout(t));timers=[];
    lights.forEach(l=>l.className='');
    times=[];
    pad.setAttribute('aria-disabled','false');
  }
  function soundOff(){
    $('audio').checked=false;
    quiet();
    set('cue','Sound unavailable. Follow the lights.');
  }
  async function tones(id){
    if(!$('audio').checked)return;
    try{
      const audio=ctx||(ctx=new (window.AudioContext||window.webkitAudioContext)());
      if(audio.state!=='running'){
        await Promise.race([audio.resume(),new Promise(resolve=>setTimeout(resolve,650))]);
        if(id!==playId)return;
        if(audio.state!=='running')throw new Error('unavailable');
      }
      const t0=audio.currentTime+.15;
      offsets.forEach((offset,i)=>{
        const t=t0+offset/1000,o=audio.createOscillator(),g=audio.createGain();
        o.frequency.value=pitches[i];
        g.gain.setValueAtTime(.0001,t);
        g.gain.exponentialRampToValueAtTime(.14,t+.007);
        g.gain.exponentialRampToValueAtTime(.0001,t+.125);
        o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.14);
        voices.push(o);
      });
    }catch{if(id===playId)soundOff()}
  }
  function panel(id,focus){
    for(const el of ['stage','swap','result'])$(el).hidden=el!==id;
    if(focus){
      $(focus).focus({preventScroll:true});
      $(id).scrollIntoView({block:'nearest'});
    }
  }
  function start(n,focus,feedback){
    clear();shareId++;
    state='ready';player=n;
    set('player','Player '+n);
    set('pad','▶ Play beat');
    set('cue',feedback||'Listen or watch the lights. Then tap it back.');
    $('listen').disabled=true;
    $('audio').disabled=false;
    $('url').hidden=true;set('sent','');
    panel('stage',focus?'pad':null);
  }
  function init(focus){
    const m=/^#miss=(0|[1-9]\d{0,3})$/.exec(location.hash);
    target=m&&+m[1]<=1133?+m[1]:null;
    $('dare').hidden=target===null;
    set('dare',target===null?'':'Shared score · '+target+' ms average miss. '+(target===0?'Can you match it?':'Can you get closer?'));
    scores=[];$('scores').replaceChildren();set('winner','');
    start(1,focus);
  }
  async function play(){
    if(!['ready','go','tapping'].includes(state))return;
    clear();state='playing';
    pad.setAttribute('aria-disabled','true');
    $('listen').disabled=true;
    $('audio').disabled=true;
    set('pad','Watch…');
    set('cue','Four notes. Wait for your turn.');
    pad.focus({preventScroll:true});
    const id=playId;
    await tones(id);
    if(id!==playId)return;
    offsets.forEach((t,i)=>timers.push(setTimeout(()=>mark(i),t+150)));
    timers.push(setTimeout(()=>{
      state='go';pad.setAttribute('aria-disabled','false');
      $('audio').disabled=false;$('listen').disabled=false;
      set('cue','Your turn. Start whenever you’re ready.');
      set('pad','Tap 1 of 4');
    },2550));
  }
  function score(t){
    const actual=t.slice(1).map((n,i)=>Math.round(n-t[i]));
    const errors=actual.map((v,i)=>v-gaps[i]);
    const avg=Math.round(errors.reduce((sum,v)=>sum+Math.abs(v),0)/3);
    return {actual,avg,last:errors[2]};
  }
  function tap(){
    if(state==='ready')return play();
    if(state!=='go'&&state!=='tapping')return;
    const now=performance.now();
    const gap=times.length?now-times[times.length-1]:null;
    if(gap!==null&&gap<125)return;
    if(gap>1800)return start(player,true,'Long pause. Replay the beat and try again.');
    if(state==='go')clear();
    state='tapping';times.push(now);mark(times.length-1);
    if(times.length<4){
      set('pad','Tap '+(times.length+1)+' of 4');
      set('cue','Keep going…');
      const count=times.length;
      timers.push(setTimeout(()=>{
        if(state==='tapping'&&times.length===count)start(player,true,'Long pause. Replay the beat and try again.');
      },1801));
      return;
    }
    scores.push(score(times));clear();
    if(player===1&&target===null){state='pass';panel('swap','pass')}
    else reveal();
  }
  function reveal(){
    state='end';const a=scores[0].avg;
    const b=scores.length===2?scores[1].avg:target;
    const win=b==null?'Average miss · '+a+' ms':a===b?'Dead heat!':
      target!==null?(a<b?'You beat it!':'The shared score wins.'):
      'Player '+(a<b?1:2)+' wins!';
    set('winner',win);$('scores').replaceChildren();
    scores.forEach((s,i)=>{
      const card=document.createElement('div');card.className='entry';
      const line=document.createElement('div');line.className='total';
      const label=document.createElement('span'),amount=document.createElement('span');
      label.textContent=scores.length===2?'Player '+(i+1):'You';
      amount.textContent=s.avg+' ms';line.append(label,amount);
      const last=document.createElement('p');
      last.textContent=s.last===0?'Last gap right on the beat.':'Last gap · '+Math.abs(s.last)+' ms '+(s.last<0?'short. You rushed it.':'long. You waited.');
      const detail=document.createElement('p');detail.className='small';
      detail.textContent='Your gaps · '+s.actual.join(' / ')+' ms';
      card.append(line,last,detail);$('scores').append(card);
    });
    set('definition','Target · 600 / 600 / 800 ms. Lower wins. Your score is the average absolute miss across all three gaps, rounded to the nearest millisecond.');
    set('challenge',scores.length===2?'Send best score':'Send my score');
    panel('result','winner');
  }
  $('pass').onclick=()=>{if(state==='pass')start(2,true)};
  $('solo').onclick=()=>{if(state==='pass')reveal()};
  $('listen').onclick=play;
  $('audio').onchange=()=>{if(!$('audio').checked)quiet()};
  $('reset').onclick=()=>init(true);
  $('again').onclick=()=>init(true);
  pad.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.isPrimary===false||state==='ready')return;
    e.preventDefault();pad.focus({preventScroll:true});tap();
  });
  pad.onkeydown=e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)tap()}
  };
  pad.onclick=e=>{if(state==='ready'||e.detail===0||!window.PointerEvent)tap()};
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&['playing','tapping','go'].includes(state))start(player,false,'Paused. Play the beat again.');
  });
  window.addEventListener('hashchange',e=>{
    const was=new URL(e.oldURL).hash;
    if(location.hash.startsWith('#miss=')||(!location.hash&&was.startsWith('#miss=')))init(true);
  });
  $('challenge').onclick=async()=>{
    if(state!=='end')return;
    const miss=Math.min(...scores.map(s=>s.avg));
    const url=base+'#miss='+miss,run=++shareId;
    set('sent','');$('url').hidden=true;
    const text=(scores.length===2?'Our best':'My')+' average miss was '+miss+' ms. Can you '+(miss===0?'match':'beat')+' it?';
    if(navigator.share){
      try{await navigator.share({title:'Who rushes tap four?',text,url});return}
      catch(e){if(e.name==='AbortError')return}
    }
    if(shareId!==run)return;
    try{
      await navigator.clipboard.writeText(url);
      if(shareId===run)set('sent','Challenge link copied · '+miss+' ms.');
    }catch{
      if(shareId!==run)return;
      $('url').hidden=false;$('url').value=url;$('url').select();
      set('sent','Copy this link to send the score.');
    }
  };
  $('mission').tabIndex=-1;
  for(const a of document.querySelectorAll('a[href="#mission"]')){
    a.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
      e.preventDefault();
      $('mission').focus({preventScroll:true});
      $('mission').scrollIntoView({block:'start'});
    };
  }
  init(false);$('game').hidden=false;
})();
