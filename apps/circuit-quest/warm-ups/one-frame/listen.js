(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const pairs = {A:[225,221], B:[42,43], C:[189,221], D:[126,121]};
  let context, source, generation=0;
  const clear = () => {
    generation++;
    if (source) {source.onended=null; source.stop(); source=null;}
    document.querySelectorAll('.active').forEach(b=>b.classList.remove('active'));
  };
  const start = 'Start with the volume low. Or play silently with frames.';
  function frames(){
    document.querySelectorAll('.numbers').forEach(x=>x.hidden=!el('silent').checked);
  }
  function explain() {
    el('readout').textContent = el('stretch').checked ? 'Gaps are 4× longer. Frame numbers stay original.' : 'Original gaps. Each frame lasts about 33 ms.';
  }
  async function hear(letter, button) {
    clear();
    const turn = generation;
    try {
      const Engine=window.AudioContext || window.webkitAudioContext;
      if (!context) context=new Engine();
      if (context.state!=='running') await context.resume();
      if (turn!==generation) return;
      const [hi,lo]=pairs[letter], speed=el('stretch').checked ? 4 : 1;
      const gap=Math.abs(hi-lo)*1600*speed;
      const buffer=context.createBuffer(1,gap+3840,48000);
      const samples=buffer.getChannelData(0);
      for (const [n,hz] of [[hi,880],[lo,330]]) {
        const index=n===Math.min(hi,lo)?0:gap;
        for(let j=0;j<3840;j++){
          samples[index+j]+=0.29*Math.min(1,(j+1)/80)*(1-j/3840)**2*Math.cos(2*Math.PI*hz*j/48000);
        }
      }
      source=context.createBufferSource();
      source.buffer=buffer;
      source.connect(context.destination);
      source.onended=()=>{
        if (turn!==generation) return;
        button.classList.remove('active');
        source=null;
        el('readout').textContent='Pair '+letter+' finished. Replay or pick the closest pair.';
      };
      button.classList.add('active');
      el('readout').textContent='Playing '+letter+(speed===4?' with a 4× gap.':' at its original timing.');
      source.start(context.currentTime+0.035);
    } catch {
      if (turn!==generation) return;
      clear();
      el('silent').checked=true;frames();
      el('readout').textContent='Audio unavailable. Find the two closest frame numbers.';
    }
  }
  for(const [letter,[hi,lo]] of Object.entries(pairs)){
    const row=document.createElement('div');row.className='pair';
    row.innerHTML='<button class="listen">▶ Play '+letter+'</button><button class="pick" id="pick'+letter+'">Pick '+letter+'</button><div class="numbers" hidden><span class="high">High '+hi+'</span> · <span class="low">Low '+lo+'</span></div>';
    const listen=row.querySelector('.listen');
    listen.onclick=()=>hear(letter,listen);
    row.querySelector('.pick').onclick=()=>{
      clear();explain();
      el('result').textContent=letter==='B'?'B wins. You got it!':letter+' is '+Math.abs(hi-lo)+' frames apart. B wins!';
      el('answer').hidden=false;
      el('pickB').classList.add('winner');
      el('result').focus();
    };
    el('pairs').append(row);
  }
  el('controls').hidden=el('share').hidden=false;
  el('stretch').onchange=()=>{clear();explain();};
  el('silent').onchange=frames;
  el('reset').onclick=()=>{
    clear();
    el('silent').checked=el('stretch').checked=false;frames();
    el('pickB').classList.remove('winner');
    el('answer').hidden=el('message').hidden=true;
    el('copied').textContent='';el('readout').textContent=start;
    document.querySelector('.listen').focus();
  };
  el('copy').onclick=async()=>{
    const text=el('message');
    try{
      await navigator.clipboard.writeText(text.value);
      el('copied').textContent='Copied without the answer.';
    }catch{
      text.hidden=false;text.focus();text.select();
      el('copied').textContent='Select and copy the challenge below.';
    }
  };
  window.addEventListener('pagehide',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();explain();}});
  frames();
})();
