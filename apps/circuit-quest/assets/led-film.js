(()=>{
  'use strict';
  const el=id=>document.getElementById(id);
  const movie=el('film'),canonical=document.querySelector('link[rel="canonical"]').href;
  const duration=Number(movie.dataset.duration);
  const chapters=[...document.querySelectorAll('nav a[data-start]')];
  const at=(seconds)=>canonical+'?t='+seconds;
  let requested=null;
  function mark(){
    let active=chapters[0];
    for(const a of chapters)if(Number(a.dataset.start)<=movie.currentTime+.001)active=a;
    for(const a of chapters){
      if(a===active)a.setAttribute('aria-current','true');
      else a.removeAttribute('aria-current');
    }
  }
  function seek(){
    if(requested===null||movie.readyState<1)return;
    movie.currentTime=requested;
    requested=null;
    mark();
  }
  function jump(n,bringIntoView){
    if(!Number.isFinite(n)||n<0||n>=duration)return;
    movie.pause();
    requested=n;
    if(movie.readyState>=1)seek();
    else{movie.preload='auto';if(movie.networkState===0)movie.load();}
    if(bringIntoView)movie.scrollIntoView({block:'nearest'});
  }
  movie.addEventListener('loadedmetadata',seek);
  movie.addEventListener('timeupdate',mark);
  movie.addEventListener('seeked',mark);
  movie.addEventListener('error',()=>{el('words').open=true;el('share-note').textContent='Video unavailable. Read the steps below or open the MP4.'});
  chapters.forEach(a=>a.addEventListener('click',event=>{
    if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    const n=Number(a.dataset.start);
    jump(n,true);
    try{history.replaceState(null,'',a.getAttribute('href'));}catch{}
  }));
  mark();
  const raw=new URLSearchParams(location.search).get('t');
  if(raw!==null&&/^\d{1,2}(?:\.\d{1,2})?$/.test(raw))jump(Number(raw),false);
  el('restart').hidden=false;
  el('restart').onclick=async()=>{
    requested=null;
    try{
      movie.currentTime=0;
      history.replaceState(null,'',location.pathname);
    }catch{}
    try{await movie.play();}catch{el('share-note').textContent='Use the play button on the video.'}
  };
  el('share').hidden=false;
  el('share').onclick=async()=>{
    movie.pause();
    const stamp=Math.floor(Math.min(duration-.1,Math.max(0,requested??movie.currentTime))*10)/10;
    const url=at(stamp),note=el('share-note');
    el('manual').hidden=true;note.textContent='';
    if(typeof navigator.share==='function'){
      try{
        await navigator.share({title:document.title,text:movie.dataset.invite,url});
        return;
      }catch(e){if(e.name==='AbortError')return;}
    }
    try{await navigator.clipboard.writeText(url);note.textContent='Copied a link to '+stamp.toFixed(1)+' seconds.'}
    catch{el('manual').value=url;el('manual').hidden=false;el('manual').select();note.textContent='Copy this link to share the paused frame.'}
  };
  const options=[...el('choices').querySelectorAll('button')];
  const answer=el('answer');
  function update(button){
    options.forEach(o=>o.setAttribute('aria-pressed',String(o===button)));
    answer.replaceChildren();
    const headline=document.createElement('b');
    let detail,hit;
    if(el('board')){
      const [long,short]=button.value.split(' ');
      el('board').querySelectorAll('[data-leg]').forEach(cell=>{
        cell.textContent=cell.id;cell.removeAttribute('data-leg');
      });
      for(const [cell,label] of [[el(long),'+'],[el(short),'−']]){
        cell.dataset.leg=label;cell.textContent=label+' '+cell.id;
      }
      hit=long==='c12'&&short==='c13';
      headline.textContent=hit?'Same circuit. The LED still blinks.':long==='f12'?'The gap breaks the path.':'Both legs share strip 12.';
      detail=hit?'The long leg still shares the resistor’s strip at e12. The short leg stays on strip 13. Moving both legs kept the connections.':long==='f12'?'The contacts below the center gap are separate from the ones above. The new legs no longer reach the original strips.':'With both legs on one strip there’s no voltage across the LED. Move the short leg to strip 13.';
    }else{
      const r=Number(button.value),mA=3000/r;
      hit=r===330;
      headline.textContent=mA.toFixed(1)+' mA · '+(hit?'Highest under the limit.':mA>12?'Over 12 mA.':'Under 12 mA, with room to spare.');
      detail='The resistor gets 5 − 2 = 3 V. Divide 3,000 by '+r+' Ω to get milliamps. '+(hit?'That matches the reading at the end of the repair.':mA>12?'Try more resistance.':'Try a smaller resistor while keeping the current under 12 mA.');
      el('level').style.width=(100*mA/16)+'%';
      el('level').classList.toggle('high',mA>12);
    }
    answer.dataset.hit=String(hit);answer.append(headline,document.createTextNode(' '+detail));
  }
  for(const button of options)button.onclick=()=>update(button);
  el('choices').hidden=false;
})();
