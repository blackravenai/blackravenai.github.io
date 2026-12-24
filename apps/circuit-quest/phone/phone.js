(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const text=(id,value)=>{el(id).textContent=value};
  let rev=0;
  function beatRace(gaps){
    // Reuse the two independent resistor/LED branches of the sprint board.
    const file=JSON.parse(el('sprint').textContent), b=file.build;
    const button=b.placements.findIndex(x=>x.ref==='BTN1');
    if(button<0)throw Error('Missing sprint board');
    b.placements.splice(button,1);
    b.connections=b.connections.filter(c=>c.from.p!==button&&c.to.p!==button);
    for(const wire of b.connections){
      for(const end of [wire.from,wire.to])if(end.p>button)end.p--;
    }
    // Merge both timelines. Simultaneous edges share a delay.
    const edges=[];
    function flash(pin,time){
      edges.push([time,pin,'HIGH'],[time+80,pin,'LOW']);
    }
    for(const t of [0,600,1200,2000])flash('GREEN',t);
    let finish=0;
    flash('RED',finish);
    for(const gap of gaps){finish+=gap;flash('RED',finish)}
    const sketch=[
      '// Beat Race. Green is the original. Red is your take.',
      '// Your gaps in ms: '+gaps.join(', '),
      'const int GREEN = 9;', 'const int RED = 10;', 'const int SLOW = 4;',
      'void setup() {','  pinMode(GREEN, OUTPUT);','  pinMode(RED, OUTPUT);','}',
      'void loop() {','  while (true) {','    delay(500);'
    ];
    let at=0;
    for(const [t,pin,level] of edges.sort((a,b)=>a[0]-b[0])){
      if(t>at)sketch.push('    delay('+(t-at)+' * SLOW);');
      sketch.push('    digitalWrite('+pin+', '+level+');');
      at=t;
    }
    sketch.push('    delay(1500);','  }','}');
    const delta=finish-2000;
    const result=delta===0?'Both finish together. Did they split up in the middle?':
      'At the original speed, your last tap landed '+Math.abs(delta)+' ms '+(delta<0?'early.':'late.');
    const goal='Green LED1 plays the original. Red LED2 plays your taps. Both start together at quarter speed. '+result;
    Object.assign(b,{name:'Beat Race',icon:'bulb',accent:'flux',summary:goal,
      tags:['led','rhythm'],estMinutes:3,code:sketch.join('\n')});
    return {project:file,title:b.name,name:'Beat-Race-'+gaps.join('-'),goal,
      label:'Your three gaps · milliseconds',cells:gaps,campaign:'cq_beat_race',
      task:'Close flashes can look simultaneous. Change SLOW from 4 to 6 and run again. On beat two, which light comes on first?',
      back:'../warm-ups/tap-duel/#echo='+gaps.join('-'),backText:'Play against your own take →'};
  }
  function details(hash) {
    let m;
    if((m=/^#race=([1-9]\d{2,3})-([1-9]\d{2,3})-([1-9]\d{2,3})$/.exec(hash))){
      const gaps=m.slice(1).map(Number);
      return gaps.every(n=>n>=125&&n<=1800)?beatRace(gaps):null;
    }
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
    if((m=/^#lights=(1[01]|[1-9])(?:[.]([ABCD]{2,4}))?$/.exec(hash))){
      const index=Number(m[1])-1, board=window.cardLab.initial(index);
      return {
        campaign:m[2]?'cq_light_replay':undefined,
        project:window.cardLab.project(index,m[2]),title:'Lights for You',name:'Lights-for-You-'+(index+1),
        label:'Puzzle '+(index+1)+' · starting lights',cells:board.map(n=>n?'On':'Off'),
        goal:m[2]?'Watch the five LEDs replay your switches in order · '+m[2].split('').join(' → '):'Watch the five LEDs replay a shortest solution, one move at a time.',
        task:'Change STEP_MS from 1000 to 500 and run it again. Look for what stays the same when the lights speed up.',
        back:'../warm-ups/lights-for-you/#pattern='+(index+1),backText:'Replay just the puzzle →'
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
    if(d.campaign)for(const {node,base} of stores)node.href=base.replace('cq_build_phone',d.campaign);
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
