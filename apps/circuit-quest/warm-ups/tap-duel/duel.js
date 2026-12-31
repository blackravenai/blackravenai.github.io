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
  const fromClip=location.protocol==='https:'&&location.search==='?via=clips';
  const source=location.protocol==='https:'&&/^\?via=(feed|music|relay|blink|judge)$/.test(location.search)?location.search.slice(5):'';
  const labels={clip:'cq_clip_duel',echo:'cq_duel_echo',feed:'cq_midi_feed',music:'cq_midi_jingle',jump:'cq_jump_share',demo:'cq_jump_demo',relay:'cq_relay_duel',blink:'cq_blink_five',judge:'cq_note_five'};
  const judging=source==='blink'||source==='judge';
  // Use the mission's per-gap rule on web timestamps. The web duel still ranks by mean miss.
  const limit=round=>190-15*round;
  const misses=actual=>actual.map((value,i)=>Math.abs(value-gaps[i]));
  function showDecision(choice,round){
    const max=limit(round);
    const examples=[[600,600,675],[700,500,900]];
    const lines=examples.map((take,i)=>{
      const errors=misses(take),ok=errors.every(ms=>ms<=max);
      const row=document.createElement('p');
      const name=document.createElement('strong');
      name.textContent=(i===0?'A':'B')+(ok?' · Pass':' · Replay');
      name.style.color=ok?'var(--mint)':'var(--pink)';
      row.append(name,document.createElement('br'),'Misses · '+errors.join(' / ')+' ms');
      return row;
    });
    $('ruling').hidden=false;
    $('opinion').textContent=choice==='B'?'You caught it. Only B clears round five.':'A has the better average. Only B clears round five.';
    $('calls').replaceChildren(...lines);
    $('cutoff').textContent='Round '+round+' · Up to '+max+' ms off per gap.';
    $('explain').textContent=round===5?'A gets two gaps exactly right, then rushes the last by 125 ms. That’s 10 ms too far. B stays inside the limit three times.':'Both clear round four. Moving to round five cuts 15 ms from the allowance for each gap.';
    for(const id of ['A','B'])$('choose'+id).setAttribute('aria-pressed',String(choice===id));
    for(const n of [4,5])$('round'+n).setAttribute('aria-pressed',String(n===round));
    $('round4').onclick=()=>showDecision(choice,4);
    $('round5').onclick=()=>showDecision(choice,5);
  }
  if(judging){
    $('chooseA').onclick=()=>showDecision('A',5);
    $('chooseB').onclick=()=>showDecision('B',5);
    $('tryBeat').onclick=()=>{
      if(state==='end')init(false);
      pad.focus({preventScroll:true});
      $('stage').scrollIntoView({block:'start'});
    };
  }
  const initialTitle=$('headline').innerHTML,initialIntro=$('intro').textContent;
  const stores=['ios','play'].map(id=>({id,el:$(id),href:$(id).href}));
  let replay=null,shortRound=false,preview=null,schedule=[];
  function timeline(g){return [0,g[0],g[0]+g[1],g[0]+g[1]+g[2]]}
  function route(){
    const parts=/^#echo=([1-9]\d{2,3})-([1-9]\d{2,3})-([1-9]\d{2,3})$/.exec(location.hash);
    const gapsIn=parts?parts.slice(1).map(Number):[];
    replay=gapsIn.length===3&&gapsIn.every(v=>v>=125&&v<=1800)?gapsIn:null;
    const demo=location.search==='?via=demo'&&!location.hash;
    const fromGif=location.search==='?via=jump'&&replay;
    if(demo)replay=[600,600,600];
    $('example').hidden=!demo;$('example').open=false;
    $('exampleGif').removeAttribute('src');
    shortRound=Boolean(replay||fromClip||source);
    $('judge').hidden=!judging||Boolean(replay);
    $('originalClip').parentElement.hidden=judging&&!replay;
    $('headline').innerHTML=replay?'Beat their<br><em>four taps.</em>':fromClip?'Copy this<br><em>beat.</em>':initialTitle;
    set('intro',replay?'Try to get closer to the original than the player who sent you this rhythm.':fromClip?'Same four notes as the Alien Beatbox clip. Watch the lights, then tap them back. You’ll hear how close you got.':initialIntro);
    if(source&&!replay){
      $('headline').innerHTML='Can you land<br><em>tap four?</em>';
      set('intro','Tap the beat back. Save both takes in one MIDI file and see exactly where your rhythm changed.');
      if(source==='relay'){
        $('headline').innerHTML='Put the pause<br><em>back in.</em>';
        set('intro','Copy the original four taps from the Morse Relay bonus. Can you wait an extra 200 ms before tap four?');
      }
      if(judging){
        $('headline').innerHTML='Who survives<br><em>round five?</em>';
        set('intro','Four taps. Three gaps. Two players copy the same beat. Only one passes the alien’s final timing test.');
      }
    }
    $('mode').hidden=!shortRound;
    if(demo||fromGif){
      $('headline').innerHTML=demo?'Beat the<br><em>robot.</em>':'Your turn<br><em>to jump.</em>';
      set('intro',demo?'The bot kept a perfect beat and still missed. Play the original. Tap it back. Can you get under 67 ms?':'Copy the green alien’s rhythm. Each tap moves your bot one hop. The smaller the average miss, the better.');
    }
    const routeName=location.protocol!=='https:'?'':demo?'demo':fromGif?'jump':replay?'echo':fromClip?'clip':source;
    for(const {id,el,href} of stores){
      el.href=routeName?href.replace('cq_tap_duel',labels[routeName]):href;
      el.querySelector('img').src=(routeName?routeName+'-':'')+id+'.png';
    }
  }
  $('example').ontoggle=()=>{
    if($('example').open)$('exampleGif').src='four-jumps.gif';
    else $('exampleGif').removeAttribute('src');
  };
  // 100 BPM, 600 ticks per quarter. One tick is one millisecond.
  // Format 0 places both phrases in a single editable instrument track.
  function midiTake(actual) {
    const bytes=[], keys=[64,69,73,76];
    function variable(n){
      const seq=[n&127];
      for(n>>=7;n;n>>=7)seq.unshift((n&127)|128);
      return seq;
    }
    function text(type,label){
      const letters=Array.from(label,ch=>ch.charCodeAt(0));
      bytes.push(0,255,type,...variable(letters.length),...letters);
    }
    text(3,'Circuit Quest - four taps');
    bytes.push(0,255,81,3,9,39,192,0,255,88,4,4,2,24,8,0,192,12);
    let last=0;
    for(const [start,pattern] of [[0,offsets],[2400,timeline(actual)]]){
      for(const [i,offset] of pattern.entries()){
        const at=start+offset;
        bytes.push(...variable(at-last),144,keys[i],i===0?98:85,100,128,keys[i],0);
        last=at+100;
      }
    }
    const bars=Math.max(2,Math.ceil(last/2400));
    bytes.push(...variable(2400*bars-last),255,47,0);
    return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,2,88,77,84,114,107,
      0,0,bytes.length>>8,bytes.length&255,...bytes]);
  }
  $('saveMidi').onclick=()=>{
    if(state!=='end'||!shortRound||scores.length!==1)return;
    stopPreview();
    const gaps=scores[0].actual;
    const link=document.createElement('a');
    let url;
    try {
      const data=midiTake(gaps);
      url=URL.createObjectURL(new Blob([data],{type:'audio/midi'}));
      link.href=url;link.download='Circuit-Quest-'+gaps.join('-')+'.mid';
      document.body.append(link);
      link.click();
      set('midiNote','Open the .mid file at 100 BPM with automatic timing correction off.');
    } catch {
      set('midiNote','File export unavailable. Enter these gaps by hand in milliseconds · '+gaps.join(' / '));
    } finally {
      link.remove();
      if(url)setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
  };

  function stopPreview(){
    if(!preview)return;
    quiet();schedule.forEach(clearTimeout);schedule=[];
    for(const row of $('lines').children)row.removeAttribute('data-playing');
    set('theirBeat','▶ Hear their taps');
    set('compare','▶ Hear the original, then your taps');
    preview=null;
  }
  async function audition(kind){
    if(kind==='theirBeat'?(!replay||state!=='ready'):(!shortRound||state!=='end'||!scores.length))return;
    if(!$('audio').checked){
      set(kind,kind==='theirBeat'?'Sound off · see the gaps below':'Sound off · compare the two rows');
      return;
    }
    const same=preview&&preview.kind===kind;
    stopPreview();if(same)return;
    const token=preview={kind};set(kind,'■ Stop');
    const sets=kind==='compare'?[offsets,timeline(scores[0].actual)]:[timeline(replay)];
    try{
      const sound=ctx||(ctx=new (window.AudioContext||window.webkitAudioContext)());
      if(sound.state!=='running')await Promise.race([sound.resume(),new Promise(resolve=>setTimeout(resolve,900))]);
      if(token!==preview)return;
      if(sound.state!=='running')throw new Error();
      const at=sound.currentTime;let lead=90;
      for(const [n,times] of sets.entries()){
        const start=lead;
        schedule.push(setTimeout(()=>{
          if(token!==preview)return;
          set(kind,'■ '+(kind==='theirBeat'?'Their taps':n?'Your taps':'Original'));
          for(const [i,row] of Array.from($('lines').children).entries())row.toggleAttribute('data-playing',i===n)
        },start));
        times.forEach((time,i)=>note(sound,at+(start+time)/1000,i));
        lead+=times[3]+670;
      }
      schedule.push(setTimeout(()=>{if(preview===token)stopPreview()},lead-360));
    }catch{
      if(token!==preview)return;
      stopPreview();set(kind,'No audio · compare the gaps');
    }
  }
  function chart(actual){
    const box=$('lines');box.replaceChildren();
    const times=timeline(actual),length=Math.max(offsets[3],times[3]);
    for(const [label,marks] of [['Original',offsets],['You',times]]){
      const row=document.createElement('div');row.className='pulse-row';row.textContent=label;
      const track=document.createElement('div');track.className='pulse-track';
      for(const t of marks){
        const tick=document.createElement('i');tick.style.left=(t*100/length)+'%';track.append(tick)
      }
      row.append(track);box.append(row)
    }
  }
  $('theirBeat').onclick=()=>audition('theirBeat');
  $('compare').onclick=()=>audition('compare');
  window.addEventListener('pagehide',stopPreview);
  function note(audio,t,i){
        const o=audio.createOscillator(),g=audio.createGain();
        o.frequency.value=pitches[i];
        g.gain.setValueAtTime(.0001,t);
        g.gain.exponentialRampToValueAtTime(.14,t+.007);
        g.gain.exponentialRampToValueAtTime(.0001,t+.125);
        o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.14);
        voices.push(o);
  }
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
      offsets.forEach((offset,i)=>note(audio,t0+offset/1000,i));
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
    stopPreview();clear();shareId++;
    set('midiNote','');$('pianoRoll').open=false;
    $('incoming').hidden=!replay;
    set('theirBeat','▶ Hear their taps');
    set('compare','▶ Hear the original, then your taps');
    $('jump').removeAttribute('data-gaps');$('jump').dispatchEvent(new Event('clearjump'));
    if(replay)set('theirGaps',($('example').hidden?'Their gaps · ':'Bot gaps · ')+replay.join(' / ')+' ms');
    $('lines').replaceChildren();$('echo').hidden=true;
    $('raceLink').removeAttribute('href');
    const carry=$('cq-carry');
    carry.hidden=true;carry.querySelector('a').removeAttribute('href');
    carry.querySelector('a').replaceChildren();carry.querySelector('b').textContent='';
    carry.parentElement.classList.remove('cq-handoff');
    state='ready';player=n;
    set('player',shortRound?'Your turn':'Player '+n);
    set('pad','▶ Play beat');
    set('cue',feedback||'Listen or watch the lights. Then tap it back.');
    $('listen').disabled=true;
    $('audio').disabled=false;
    $('url').hidden=true;set('sent','');
    panel('stage',focus?'pad':null);
  }
  function init(focus){
    route();
    const m=/^#miss=(0|[1-9]\d{0,3})$/.exec(location.hash);
    target=replay?score(timeline(replay)).avg:m&&+m[1]<=1133?+m[1]:null;
    $('dare').hidden=target===null;
    set('dare',target===null?'':'Shared score · '+target+' ms average miss. '+(target===0?'Can you match it?':'Can you get closer?'));
    scores=[];$('scores').replaceChildren();set('winner','');
    start(1,focus);
  }
  async function play(){
    if(!['ready','go','tapping'].includes(state))return;
    stopPreview();$('incoming').hidden=true;clear();state='playing';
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
    if(player===1&&target===null&&!shortRound){state='pass';panel('swap','pass')}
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
      if(judging&&!replay){
        const errors=misses(s.actual),worst=Math.max(...errors),index=errors.indexOf(worst);
        const ruling=document.createElement('p'),verdict=document.createElement('strong');
        verdict.textContent=worst<=limit(5)?'Inside all three limits!':'Try gap '+(index+1)+' again.';
        verdict.style.color=worst<=limit(5)?'var(--mint)':'var(--pink)';
        const advice=worst<=limit(5)?'Largest miss · '+worst+' ms.':
          'Between taps '+(index+1)+' and '+(index+2)+', '+(s.actual[index]<gaps[index]?'wait ':'trim ')+(worst-limit(5))+' ms to reach the limit.';
        ruling.append(verdict,document.createElement('br'),advice);
        const next=document.createElement('a');next.href='#mission';next.textContent='Try the five-round mission →';
        card.append(ruling,next);
      }
    });
    set('definition','Target · 600 / 600 / 800 ms. Lower wins. Your score is the average absolute miss across all three gaps, rounded to the nearest millisecond.');
    if(judging&&!replay)set('definition','Your score is the average miss. The round-five check tests each gap against ±115 ms. This web exercise uses your taps and a fixed beat. The app generates new rhythms.');
    set('challenge',scores.length===2?'Send best score':'Send my score');
    if(shortRound){
      const actual=scores[0].actual;
      chart(actual);$('echo').hidden=false;
      $('jump').dataset.gaps=actual.join('-');
      const race='race='+actual.join('-');
      $('raceLink').href='../../phone/#'+race;
      if(typeof window.cqCarry==='function')window.cqCarry(race,actual.join(' · ')+' ms');
      const drift=timeline(actual)[3]-offsets[3];
      const where=drift===0?'landed on time':Math.abs(drift)+' ms '+(drift<0?'early':'late');
      set('arrival',drift===0?'Tap four landed on time relative to tap one.':'From tap one, your fourth note landed '+where+'.');
      $('pianoRoll').open=Boolean(source&&!replay);
      $('compare').hidden=!$('audio').checked;
      set('challenge',replay?'Reply with my taps':'Send my replay');
      $('challenge').setAttribute('aria-describedby','echoHint');
    }else $('challenge').removeAttribute('aria-describedby');
    panel('result','winner');
  }
  $('pass').onclick=()=>{if(state==='pass')start(2,true)};
  $('solo').onclick=()=>{if(state==='pass')reveal()};
  $('listen').onclick=play;
  $('audio').onchange=()=>{
    if(!$('audio').checked){stopPreview();quiet()}
    set('theirBeat','▶ Hear their taps');
    set('compare','▶ Hear the original, then your taps');
  };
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
    if(document.hidden)stopPreview();
    if(document.hidden&&['playing','tapping','go'].includes(state))start(player,false,'Paused. Play the beat again.');
  });
  window.addEventListener('hashchange',e=>{
    const was=new URL(e.oldURL).hash;
    if(location.search==='?via=demo'||[was,location.hash].some(h=>/^#(miss|echo)=/.test(h)))init(true);
  });
  $('challenge').onclick=async()=>{
    if(state!=='end')return;
    const miss=Math.min(...scores.map(s=>s.avg));
    stopPreview();
    const url=base+(shortRound?'#echo='+scores[0].actual.join('-'):'#miss='+miss),run=++shareId;
    set('sent','');$('url').hidden=true;
    const text=shortRound?'Four taps. I missed by '+miss+' ms on average. Listen to my replay and see if you can '+(miss===0?'match':'beat')+' it.':(scores.length===2?'Our best':'My')+' average miss was '+miss+' ms. Can you '+(miss===0?'match':'beat')+' it?';
    if(navigator.share){
      try{await navigator.share({title:shortRound?'Can you beat my four taps?':'Who rushes tap four?',text,url});return}
      catch(e){if(e.name==='AbortError')return}
    }
    if(shareId!==run)return;
    try{
      await navigator.clipboard.writeText(url);
      if(shareId===run)set('sent',(shortRound?'Replay':'Challenge')+' link copied · '+miss+' ms.');
    }catch{
      if(shareId!==run)return;
      $('url').hidden=false;$('url').value=url;$('url').select();
      set('sent',shortRound?'Copy this link to send your rhythm.':'Copy this link to send the score.');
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
  if ($('midiPanel')) {
    const btn=$('midiConnect'), picker=$('midiChoice'), info=s=>set('midiStatus',s);
    let access=null, input=null, generation=0;
    $('midiPanel').hidden=false;
    const fallback='Play with the on-screen pad or Space instead.';
    function release(){
      if(!input)return;
      const port=input;input=null;
      port.onmidimessage=null;
      try{port.close().catch(()=>{});}catch{}
    }
    function disconnect(text){
      generation++;
      if(access)access.onstatechange=null;
      access=null;release();picker.replaceChildren();$('midiPick').hidden=true;
      btn.disabled=false;btn.textContent='Connect MIDI input';info(text);
    }
    function notePressed(event){
      const data=event.data;
      if(!input||event.target!==input||document.hidden||(state!=='go'&&state!=='tapping'))return;
      if(data&&data.length===3&&(data[0]&240)===144&&data[2]>0)tap();
    }
    async function select(){
      release();
      const port=access?.inputs.get(picker.value);
      if(!port){info('Choose an input to use it.');return;}
      input=port;info('Connecting…');
      try{
        await port.open();
        if(input!==port)return;
        port.onmidimessage=notePressed;
        info('Connected. Use Play beat, then play four notes on your turn.');
      }catch{
        if(input===port)disconnect('Could not open that input. '+fallback);
      }
    }
    function list(){
      if(!access)return;
      const ports=Array.from(access.inputs.values()).filter(p=>p.state==='connected');
      if(input&&!ports.includes(input))release();
      picker.replaceChildren(new Option('Choose an input',''));
      ports.forEach((p,i)=>picker.add(new Option(p.name||'Input '+(i+1),p.id)));
      $('midiPick').hidden=!ports.length;
      if(input)picker.value=input.id;
      else info(ports.length?'Choose an input to use it.':'No input found. Plug one in or use the on-screen pad.');
    }
    picker.onchange=select;
    if(typeof navigator.requestMIDIAccess!=='function'){
      btn.hidden=true;info('This browser doesn’t offer Web MIDI. '+fallback);
    }else{
      btn.onclick=async()=>{
        if(access){disconnect('Disconnected.');return;}
        const id=++generation;
        btn.disabled=true;info('Waiting for your permission…');
        try{
          const device=await navigator.requestMIDIAccess({sysex:false});
          if(id!==generation)return;
          access=device;access.onstatechange=list;
          btn.disabled=false;btn.textContent='Disconnect MIDI';list();
        }catch{
          if(id===generation)disconnect('MIDI access unavailable. '+fallback);
        }
      };
      const suspend=()=>{if(access||btn.disabled)disconnect('Input off. Reconnect to play again.');};
      window.addEventListener('pagehide',suspend);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
      $('midiPanel').addEventListener('toggle',()=>{if(!$('midiPanel').open)suspend();});
    }
  }
  init(false);$('game').hidden=false;
})();
