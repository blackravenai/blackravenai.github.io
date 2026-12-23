(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const say=(id,value)=>{$(id).textContent=value};
  const ms=value=>value.toLocaleString('en-US')+' ms';
  const flash=150,gaps=[600,600,800],target=[0,600,1200,2000];
  const file=(type,raw)=>'data:'+type+';charset=utf-8,'+encodeURIComponent(raw);
  let raw='',ticket=0;
  function draw(id,times){
    const row=$(id);
    row.replaceChildren(...times.map(t=>{
      const mark=document.createElement('i');
      mark.style.left=100*t/2700+'%';
      return mark;
    }));
  }
  function project(trim){
    const lesson=window.TapCode.build(gaps);
    const code=[
      '// Late Light | Circuit Quest',
      '// Compare trim values from 0 to 250 ms.',
      'const int LED = 13;',
      'const int FLASH_MS = 150;',
      'const int TRIM_MS = '+trim+';',
      '',
      'void setup() {',
      '  pinMode(LED, OUTPUT);',
      '}',
      '',
      'void tap(int gapMs) {',
      '  digitalWrite(LED, HIGH);',
      '  delay(FLASH_MS);',
      '  digitalWrite(LED, LOW);',
      '  delay(gapMs - TRIM_MS);',
      '}',
      '',
      'void loop() {',
      '  while (true) {',
      '    tap(600);',
      '    tap(600);',
      '    tap(800);',
      '    tap(TRIM_MS + 2000); // Two seconds dark.',
      '  }',
      '}',''
    ].join('\n');
    Object.assign(lesson.build,{
      name:'Late Light',simProgram:'none',code,
      summary:'In Test, run My code. Watch LED1 flash four times. Set TRIM_MS between 0 and 250 to make the last flash start 2 seconds after the first.'
    });
    raw=JSON.stringify(lesson,null,2);
    $('file').href=file('application/json',raw);$('ino').href=file('text/plain',code);
    say('sketch',code);say('setting',ms(trim));
    $('import').hidden=false;
  }
  function render(){
    ticket++;say('message','');$('manual').hidden=true;$('manual').value='';
    const trim=Number($('trim').value);
    const times=target.map((t,i)=>t+i*(flash-trim)),delta=times[3]-target[3];
    draw('actual',times);say('total',ms(times[3]));say('amount',ms(trim));
    $('trim').setAttribute('aria-valuetext',ms(trim));
    say('starts','Your light starts at 0, '+times[1]+', '+times[2]+' and '+times[3]+' ms.');
    $('verdict').classList.toggle('good',delta===0);
    say('verdict',delta?'Flash four starts '+ms(Math.abs(delta))+(delta>0?' late.':' early.'):'All four start times match!');
    say('hint',delta?'The light stays on for 150 ms. Then it waits in the dark for '+(600-trim)+', '+(600-trim)+' and '+(800-trim)+' ms. Line up the four bars.':
      '150 ms of light + 450 ms of darkness gives the first 600 ms gap. The last gap needs 650 ms of darkness.');
    if(window.TapCode)project(trim);
  }
  for(const btn of document.querySelectorAll('[data-answer]')){
    btn.onclick=()=>{
      const n=Number(btn.dataset.answer);
      for(const b of document.querySelectorAll('[data-answer]'))b.setAttribute('aria-pressed',String(b===btn));
      say('answer',n===450?'Exactly. 450 ms late.':'It starts 450 ms late.');
      const why=n===150?'That counts one flash. ':n===0?'The loop also spends time with the light on. ':'';
      say('why',why+'Before flash four, three flashes have each added 150 ms. That pushes the last start from 2,000 to 2,450 ms. Can you bring it back?');
      $('bench').hidden=false;$('trim').value='0';render();
      $('answer').focus({preventScroll:true});
      $('bench').scrollIntoView({block:'nearest'});
    };
  }
  $('copy').onclick=async()=>{
    const id=++ticket,contents=raw;
    $('manual').hidden=true;
    try{
      await navigator.clipboard.writeText(contents);
      if(ticket===id)say('message','Copied. Paste this project into Bench → Import.');
    }catch{
      if(ticket!==id)return;
      $('manual').value=contents;$('manual').hidden=false;
      $('manual').focus();$('manual').select();
      say('message','Copy the selected text or save the project file.');
    }
  };
  $('trim').oninput=render;
  $('reset').onclick=()=>{$('trim').value='0';render();$('trim').focus()};
  $('vote').hidden=false;draw('target',target);render();
})();
