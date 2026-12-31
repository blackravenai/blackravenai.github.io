(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canon = 'https://www.blackravenai.com/apps/circuit-quest/pocket-jingle/';
  const names = ['C4','D4','E4','G4','A4','C5'];
  const hz = [262,294,330,392,440,523], midi = [60,62,64,67,69,72];
  const rate = 24000, beat = 7680, hold = 5760;
  const note = n => names[Number(n)-1];
  const digits = '123456';
  const fromClick=new URLSearchParams(location.search).get('via')==='click';
  let excerpt;
  const tape = [...document.querySelectorAll('.tape span')];
  const votes = [...$('votes').querySelectorAll('button')];
  let riff = '135642', altered = 3, swap = '3', slot = 0;
  let revision = 0, project = '', audio, active, highlight = 0, sequence = 0, toast;
  const other = () => riff.slice(0,altered)+swap+riff.slice(altered+1);
  const url = () => canon+'#riff='+riff+'-'+(altered+1)+'-'+swap;
  const controls = (id,handler) => [...digits].map((num,i)=>{
    const btn=document.createElement('button');
    btn.type='button';
    btn.onclick=()=>handler(i);
    $(id).appendChild(btn);
    return btn;
  });

  // A short attack and release keep the edges smooth. All notes share one level.
  const clips = hz.map(freq=>{
    const clip = new Int16Array(beat);
    for(let i=0;i<hold;i++) {
      const phase=2*Math.PI*freq*i/rate;
      const envelope=Math.min(1,i/180,(hold-1-i)/480);
      clip[i]=Math.round(7900*envelope*(Math.sin(phase)+0.13*Math.sin(3*phase)));
    }
    return clip;
  });
  function samples(s) {
    const pcm=new Int16Array(beat*s.length);
    [...s].forEach((n,i)=>pcm.set(clips[n-1],i*beat));
    return pcm;
  }
  function wav(s) {
    const pcm=samples(s), bytes=pcm.byteLength, buf=new ArrayBuffer(44+bytes);
    const data=new DataView(buf);
    function word(i,n){data.setUint16(i,n,true);}
    function dword(i,n){data.setUint32(i,n,true);}
    function chars(i,t){[...t].forEach((c,j)=>data.setUint8(i+j,c.charCodeAt(0)));}
    chars(0,'RIFF'); dword(4,36+bytes); chars(8,'WAVEfmt '); dword(16,16);
    word(20,1); word(22,1); dword(24,rate); dword(28,rate*2);
    word(32,2); word(34,16); chars(36,'data'); dword(40,bytes);
    pcm.forEach((n,i)=>data.setInt16(44+2*i,n,true));
    return new Blob([buf],{type:'audio/wav'});
  }
  function song(s) {
    // 96 ticks per quarter at 640000 microseconds. A slot = 36 on, 12 off.
    const track=[0,255,81,3,9,196,0,0,192,10];
    [...s].forEach((id,i)=>{
      const pitch=midi[id-1];
      track.push(i===0?0:12,144,pitch,82,36,128,pitch,0);
    });
    track.push(12,255,47,0);
    const header=[77,84,104,100,0,0,0,6,0,0,0,1,0,96,77,84,114,107,0,0,0,track.length];
    return new Blob([new Uint8Array(header.concat(track))],{type:'audio/midi'});
  }
  function stop() {
    sequence++;
    if(excerpt){excerpt.pause();excerpt=null;}
    if(active) {
      active.onended=null;
      try {active.stop();} catch {}
      try {active.disconnect();} catch {}
      active=null;
    }
    clearInterval(highlight);
    tape.forEach(e=>e.classList.remove('lit'));
    $('player').removeAttribute('data-playing');
    $('stop').disabled=true;
  }
  async function hear(s,label) {
    stop();
    const ticket=sequence;
    $('soundNote').textContent='';
    $('stop').disabled=false;
    try {
      if (!audio || audio.state==='closed') audio=new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state!=='running') await audio.resume();
      if(ticket!==sequence)return;
      const pcm=samples(s);
      const wave=audio.createBuffer(1,pcm.length,rate), values=wave.getChannelData(0);
      for(let i=0;i<pcm.length;i++)values[i]=pcm[i]/32768;
      const voice=audio.createBufferSource();
      active=voice;
      voice.buffer=wave; voice.connect(audio.destination);
      voice.onended=()=>{if(ticket===sequence)stop();};
      const at=audio.currentTime;
      voice.start(at);
      $('player').dataset.playing=label;
      function paint(){
        const n=Math.floor((audio.currentTime-at)/0.32);
        tape.forEach((el,i)=>el.classList.toggle('lit',i===n));
      }
      if(label!=='key'){paint();highlight=setInterval(paint,26);}
    } catch {
      if(ticket!==sequence)return;
      stop();
      $('soundNote').textContent='Audio unavailable here. Choose Show notes to compare the pitches.';
    }
  }
  function closeNote() {
    revision++;
    clearTimeout(toast);
    $('manual').hidden=$('feedback').hidden=true;
    $('manual').value=$('status').textContent='';
  }
  async function copy(text,native=false) {
    closeNote();
    const ticket=revision;
    if(native && typeof navigator.share==='function'){
      try {
        await navigator.share({title:'Pocket Jingle',text:'I changed one note. Can you hear which one?',url:text});
        return;
      } catch(e){if(e.name==='AbortError'||revision!==ticket)return;}
    }
    try {
      await navigator.clipboard.writeText(text);
      if(ticket!==revision)return;
      $('feedback').hidden=false;
      $('status').textContent=text===project?'Project copied. Paste it in Bench → Import (Workbench in the sidebar).':'Puzzle link copied.';
      toast=setTimeout(closeNote,3500);
    } catch {
      if(ticket!==revision)return;
      $('feedback').hidden=$('manual').hidden=false;
      $('manual').value=text;
      $('status').textContent='Select and copy this text.';
      $('manual').select();
    }
  }
  const blobs = new Map();
  function files() {
    const obj=window.jingleBuild(riff);
    project=JSON.stringify(obj,null,2);
    window.cqCarry?.('tune='+riff,'Tune A · '+[...riff].map(note).join(' '));
    $('program').textContent=obj.build.code;
    $('fileStatus').textContent='';
    const jobs = [
      ['wav','wav',()=>wav(riff)],
      ['midi','mid',()=>song(riff)],
      ['ino','ino',()=>new Blob([obj.build.code],{type:'text/plain'})],
      ['file','ohm.json',()=>new Blob([project],{type:'application/json'})]
    ];
    for(const [id,ext,get] of jobs) {
      const el=$(id), last=blobs.get(id);
      if(last) {
        try {URL.revokeObjectURL(last);} catch {}
        blobs.delete(id);
      }
      el.hidden=true; el.removeAttribute('href');
      try {
        const src=URL.createObjectURL(get());
        blobs.set(id,src); el.href=src;
        el.download='PocketJingle_'+riff+'.'+ext;
        el.hidden=false;
      } catch {
        $('fileStatus').textContent='Some downloads are unavailable. You can copy the project or the code below.';
      }
    }
  }
  function setVisual(show) {
    $('visual').setAttribute('aria-pressed',String(show));
    $('visual').textContent=show?'Hide notes':'Show notes';
    $('patterns').hidden=!show;
  }
  function displaySteps() {
    $('slot').textContent=String(slot+1);
    steps.forEach((btn,i)=>{
      btn.textContent=note(riff[i]);
      btn.setAttribute('aria-pressed',String(i===slot));
      btn.setAttribute('aria-label','Slot '+(i+1)+', '+note(riff[i]));
      btn.style.setProperty('--height',(12+7*Number(riff[i]))+'%');
    });
    keys.forEach((btn,i)=>{
      btn.setAttribute('aria-pressed',String(riff[slot]===digits[i]));
      btn.setAttribute('aria-label','Set slot '+(slot+1)+' to '+names[i]);
      btn.textContent=names[i];
    });
  }
  function refresh(rebuild=true,loading=false) {
    if(!loading)$('notice').hidden=true;
    stop(); closeNote();
    $('soundNote').textContent='';
    $('verdict').textContent='';
    $('reward').hidden=true;
    if($('encore')){
      $('encMystery').open=false;$('encGraph').hidden=true;$('encFeedback').textContent='';
      for(const id of ['encLight','encSound'])$(id).setAttribute('aria-pressed','false');
    }
    votes.forEach(btn=>{btn.removeAttribute('data-outcome');btn.setAttribute('aria-pressed','false');});
    $('change').value=String(altered+1);
    if(swap===riff[altered])swap=digits[(Number(swap)+1)%6];
    [...$('pitch').options].forEach(o=>{o.disabled=o.value===riff[altered];});
    $('pitch').value=swap;
    $('riffText').textContent=riff;
    $('patterns').replaceChildren();
    for (const [label,s] of [['A',riff],['B',other()]]) {
      const row=document.createElement('div');
      for (const value of [label,...[...s].map(note)]) {
        const cell=document.createElement('span');
        cell.textContent=value; row.appendChild(cell);
      }
      $('patterns').appendChild(row);
    }
    setVisual(false);
    displaySteps();
    if(rebuild)files();
  }
  function load() {
    const hash=location.hash;
    const parsed=/^#riff=([1-6]{6})-([1-6])-([1-6])$/.exec(hash);
    if(parsed && parsed[1][parsed[2]-1]!==parsed[3]){
      riff=parsed[1]; altered=Number(parsed[2])-1; swap=parsed[3];
      $('notice').hidden=true;
    }else{
      riff=fromClick?'534625':'135642'; altered=3; swap='3';
      $('notice').hidden=!hash || ['#player','#studio','#send','#take','#export','#teach'].includes(hash);
      $('notice').textContent=$('notice').hidden?'':'That link is incomplete. Try the starter puzzle instead.';
    }
    slot=0;refresh(true,true);
  }
  const steps=controls('steps',i=>{slot=i; displaySteps();});
  const keys=controls('keys',i=>{
    riff=riff.slice(0,slot)+digits[i]+riff.slice(slot+1);
    refresh(); hear(digits[i],'key');
  });
  for(const [i,d] of [...digits].entries()){
    $('change').add(new Option(d,d));
    $('pitch').add(new Option(names[i],d));
  }
  $('change').onchange=()=>{altered=Number($('change').value)-1;refresh(false);};
  $('pitch').onchange=()=>{swap=$('pitch').value;refresh(false);};
  $('playA').onclick=$('listen').onclick=()=>hear(riff,'A');
  $('playB').onclick=$('check').onclick=()=>hear(other(),'B');
  $('stop').onclick=stop;
  $('visual').onclick=()=>setVisual($('patterns').hidden);
  $('share').onclick=()=>copy(url(),true);
  $('copy').onclick=()=>copy(url());
  $('projectCopy').onclick=()=>copy(project);
  $('dismiss').onclick=closeNote;
  $('another').onclick=()=>{
    const random=n=>Math.floor(Math.random()*n), previous=altered;
    riff=[...digits].map(()=>digits[random(6)]).join('');
    altered=(previous+1+random(5))%6;
    swap=digits[(Number(riff[altered])+random(5))%6];slot=0;refresh();
  };
  document.querySelectorAll('[data-preset]').forEach(btn=>{
    btn.onclick=()=>{riff=btn.dataset.preset;slot=0;refresh();hear(riff,'A');};
  });
  // Plot an ideal square wave at the note frequency used by the exported sketch.
  function trace(freq){
    let line='M0 4',y=4;
    for(let i=1;i*10000/freq<200;i++){
      y=26-y;
      line+=' H'+(i*10000/freq).toFixed(2)+' V'+y;
    }
    return line+' H200';
  }
  function encore(guess){
    if($('reward').hidden)return;
    const a=hz[Number(riff[altered])-1],b=hz[Number(swap)-1];
    $('encLight').setAttribute('aria-pressed',String(!guess));
    $('encSound').setAttribute('aria-pressed',String(guess));
    $('encFeedback').textContent=(guess?'Caught! ':'Clickbeetle fooled you. ')+
      'D12 lights for 240 ms either way. D8 switches '+(b>a?'faster':'slower')+' in B, so the pitch goes '+(b>a?'up':'down')+'.';
    $('encCaption').textContent='Note '+(altered+1)+' · Buzzer signal model';
    $('encFirst').textContent='A · '+a+' Hz';
    $('encSecond').textContent='B · '+b+' Hz';
    $('traceA').setAttribute('d',trace(a));$('traceB').setAttribute('d',trace(b));
    $('encGraph').hidden=false;
  }
  if($('encore')){
    $('encLight').onclick=()=>encore(false);
    $('encSound').onclick=()=>encore(true);
  }
  votes.forEach((btn,i)=>{
    btn.setAttribute('aria-label','Note '+(i+1));
    btn.onclick=()=>{
      if(!$('reward').hidden)return;
      const hit=altered===i;
      votes.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      btn.dataset.outcome=hit?'yes':'no';
      if(!hit){
        $('verdict').textContent='Note '+(i+1)+' stayed the same. Try again or show the notes.';
        return;
      }
      const direction=Number(swap)>Number(riff[i])?'up':'down';
      $('verdict').textContent='Correct! Note '+(i+1)+' moved '+direction+' from '+note(riff[i])+' to '+note(swap)+'.';
      $('reward').hidden=false;
      setVisual(true);
    };
  });
  window.addEventListener('hashchange',()=>{
    if(!['#player','#studio','#send','#take','#export','#teach'].includes(location.hash))load();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',stop);
  if(fromClick){
    document.title='Why does a passive buzzer only click? · Circuit Quest';
    document.querySelector('.intro .kicker').textContent='Bug Hunt · Clickbeetle';
    document.querySelector('.intro h1').innerHTML='One click. <em>No song.</em>';
    document.querySelector('.intro p').textContent='Which line makes the buzzer sing?';
    $('meetBug').hidden=true;
    $('beetle').hidden=$('nextPuzzle').hidden=false;
    for(const link of $('stores').querySelectorAll('a')){
      link.href=link.href.replace('cq_pocket_riff','cq_click_tone');
      const img=link.querySelector('img');
      img.src='beetle-'+img.getAttribute('src');
      const quick=document.createElement('a');
      quick.href=link.href;
      quick.textContent=link.textContent.trim()+' ↗';
      $('bugStores').appendChild(quick);
    }
    function playBug(note){
      stop();
      const ticket=sequence;
      $('high').setAttribute('aria-pressed',String(!note));
      $('tone').setAttribute('aria-pressed',String(note));
      $('hearing').textContent=note
        ? 'A4! The signal cycles 440 times a second. That keeps the buzzer vibrating.'
        : 'Click. Then silence. A steady HIGH gives the buzzer one push. Try a signal that keeps changing.';
      if(note)$('solo').hidden=false;
      function silent(){
        if(ticket===sequence)$('hearing').textContent+=' Audio unavailable on this device.';
      }
      try{
        excerpt=new Audio(note?'a4.wav':'chirp.wav');
        excerpt.play()?.catch(silent);
      }catch{silent();}
    }
    $('high').onclick=()=>playBug(false);
    $('tone').onclick=()=>playBug(true);
  }
  load();
})();
