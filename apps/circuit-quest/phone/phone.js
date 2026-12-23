(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const text=(id,value)=>{el(id).textContent=value};
  let rev=0;
  function details(hash) {
    let m;
    if((m=/^#tune=([1-6]{6})$/.exec(hash))){
      const sequence=m[1];
      return {
        project:window.jingleBuild(sequence),title:'Pocket Jingle',
        name:'PocketJingle_'+sequence,label:'Tune A · six notes',
        cells:[...sequence].map(n=>['C4','D4','E4','G4','A4','C5'][Number(n)-1]),
        goal:'Watch the red LED blink once per note. The app preview is silent.',
        task:'In the code, change GAP_MS from 80 to 160. The light stays dark longer between notes.',
        back:'../pocket-jingle/#riff='+sequence+'-1-'+(sequence[0]==='1'?'2':'1'),
        backText:'Hear this tune with a new challenge →'
      };
    }
    if((m=/^#taps=(\d{3,4})-(\d{3,4})-(\d{3,4})$/.exec(hash))){
      const ms=m.slice(1).map(Number);
      if(ms.join('-')!==hash.slice(6)||ms.some(n=>n<400||n>1600||n%50))return null;
      return {
        project:window.TapCode.build(ms),title:'Tap Light',name:'TapLight',
        label:'Gaps between flashes · milliseconds',cells:ms,
        goal:'Your four taps are now an LED pattern. The gaps are rounded to 50 ms.',
        task:'Find the first tap('+ms[0]+') in the loop. Change the number to '+(ms[0]===1000?'500':'1000')+' and run it again. Which flash moved?',
        back:'../tap-light/#beat='+ms.join('-')
      };
    }
    if((m=/^#lights=(1[01]|[1-9])$/.exec(hash))){
      const index=Number(m[1])-1, board=window.cardLab.initial(index);
      return {
        project:window.cardLab.project(index),title:'Lights for You',name:'Lights-for-You-'+(index+1),
        label:'Puzzle '+(index+1)+' · starting lights',cells:board.map(n=>n?'On':'Off'),
        goal:'Watch the five LEDs replay a shortest solution, one move at a time.',
        task:'Change STEP_MS from 1000 to 500 and run it again. Look for what stays the same when the lights speed up.',
        back:'../warm-ups/lights-for-you/#card='+(index+1)+'.1',backText:'Play this light pattern again →'
      };
    }
    if(hash==='#hydra')return {
      project:JSON.parse(el('sprint').textContent),title:'Hydra Sprint',name:'Hydra-Sprint',
      label:'Three presses vs. 100 points',cells:['1','2','3'],
      goal:'Tap BTN1 three times under Inputs. Green LED1 means you win. Red LED2 means Hydra got to 100 first.',
      task:'Hold BTN1 until red wins. Tap the circular arrow to restart, then make three short presses with a clear release between them. Can you still win if you change LIMIT from 100 to 50?',
      back:'../warm-ups/hold-for-100.html',backText:'Play Hold for 100 in your browser →'
    };
    if(hash==='#midnight')return {
      project:JSON.parse(el('counter').textContent),title:'Midnight Counter',name:'Midnight-Counter',
      label:'Five lights · watch the count',cells:['13','14','15','16','17'],
      goal:'When the count reaches 16, the four lights on the right go dark. Watch the fifth light on the left.',
      task:'Change STEP_MS to 500 and run it again. What would the last four lights show if you covered the leftmost LED?',
      back:'../warm-ups/midnight.html#start=15',backText:'Try the four-light puzzle →'
    };
    return null;
  }
  const stores=['apple','android'].map(id=>({node:el(id),base:el(id).href}));
  function render(){
    for(const {node,base} of stores){
      node.href=location.hash==='#hydra'?base.replace('cq_build_phone','cq_hydra_build'):base;
    }
    const ticket=++rev;
    el('ready').hidden=true;el('empty').hidden=false;
    el('manual').hidden=true;el('manual').value='';el('copy').onclick=null;
    el('file').removeAttribute('href');el('back').removeAttribute('href');
    el('pulses').replaceChildren();text('status','');
    text('error','This link is missing a valid pattern. Scan the project code again or open a puzzle below.');
    let d;
    try{d=details(location.hash)}
    catch{text('error','The project could not load. Check your connection and reload this tab.');return}
    if(!d)return;
    const raw=JSON.stringify(d.project,null,2);
    text('subhead',d.label);text('title',d.title);text('goal',d.goal);text('try',d.task);
    for(const num of d.cells){
      const chip=document.createElement('span');chip.textContent=num;
      if(num==='On'||num==='16'||(d.name==='Hydra-Sprint'&&num==='3'))chip.className='hot';
      el('pulses').append(chip);
    }
    el('back').href=d.back;text('back',d.backText||'Play this beat again →');
    el('file').download=d.name+'.ohm.json';
    el('file').href='data:application/json;charset=utf-8,'+encodeURIComponent(raw);
    el('copy').onclick=async()=>{
      const status='Copied. Open Bench → Import in the app and paste the project.';
      try{
        await navigator.clipboard.writeText(raw);
        if(ticket===rev){el('manual').hidden=true;text('status',status)}
      }catch{
        if(ticket!==rev)return;
        el('manual').value=raw;el('manual').hidden=false;
        el('manual').focus();el('manual').select();text('status','Select all the text below and copy it, or save the file.');
      }
    };
    el('empty').hidden=true;el('ready').hidden=false;
  }
  window.addEventListener('hashchange',render);
  render();
})();
