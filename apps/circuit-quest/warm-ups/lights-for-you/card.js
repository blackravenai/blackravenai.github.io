(() => {
  "use strict";
  const game=window.cardLab, el=id=>document.getElementById(id);
  const base=document.querySelector('link[rel=canonical]').href;
  // Keep printed tags separate from ordinary puzzle shares. Never pass the greeting to a store.
  if (new URLSearchParams(location.search).get('via') === 'tag') {
    document.querySelectorAll('.stores a').forEach(link => {
      link.href = link.href.replace('cq_light_note', 'cq_light_tags');
      const image = link.querySelector('img');
      if (image) image.src = 'tags-' + image.getAttribute('src');
    });
  }
  const note=el('note'), switches=[...el('pad').children], lamps=[...el('row').children];
  const start=el('headline').innerHTML, rule=el('rule').textContent;
  let level, greeting, board, moves, order, fileUrl="", serial="";
  function clean() {
    if(fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl="";
    el('file').hidden=true;
    el('file').removeAttribute('href');
    el('manual').hidden=true;
    el('fileStatus').textContent="";
    el('replay').hidden=true;
    el('skip').hidden=true;
    serial="";
  }
  function noteChange(){
    el('address').hidden=true;
    el('sent').textContent="";
    el('cardName').textContent="Puzzle "+(level+1)+" of "+game.count+" · "+game.solution(level).length+" moves at best. Use New puzzle to change it.";
  }
  function offer(){
    const solution=game.solution(level);
    const personal=moves===solution.length;
    const replay=personal?order:solution.map(n=>"ABCD"[n]).join("");
    const path=replay.split("").join(" → ");
    serial=JSON.stringify(game.project(level,replay),null,2);
    window.cqCarry?.("lights="+(level+1)+(personal?"."+order:""),"Puzzle "+(level+1)+" · "+path);
    el("buildTitle").textContent=personal?"Replay your moves in 3D.":"See a shorter fix in 3D.";
    el("solve").textContent=personal?"Your switches, in order · "+path:"You used "+moves+" moves. The project shows a "+solution.length+"-move fix · "+path;
    el("skip").hidden=false;
    el("skip").textContent=personal?"Run my switch order in Circuit Quest ↓":"Run the shorter fix in Circuit Quest ↓";
    el('replay').hidden=false;
    try{
      fileUrl=URL.createObjectURL(new Blob([serial],{type:"application/json"}));
      el('file').href=fileUrl;
      el('file').download="Lights-for-You-"+(level+1)+".ohm.json";
      el('file').hidden=false;
    }catch{el('fileStatus').textContent="Copy the project text to import it."}
  }
  function draw(){
    const won=game.lit(board), min=game.solution(level).length;
    switches.forEach(btn=>{btn.disabled=won;btn.classList.remove("try");});
    el('hint').hidden=won;
    el('help').textContent="";
    document.querySelector('.night').classList.toggle('done',won);
    lamps.forEach((lamp,i)=>lamp.classList.toggle('on',!!board[i]));
    const lit=board.map((value,i)=>value?i+1:0).filter(Boolean);
    if(won){
      el('tag').textContent=greeting===null?"Pattern complete":"Your note";
      el('headline').textContent=greeting===null?"All five glow!":note.options[greeting].text;
      el('rule').textContent=moves===min?"Perfect. You found a shortest route!":"You did it. Can you do it in "+min+" moves?";
      el('progress').textContent="All five lit in "+moves+" moves.";
      offer();
      el('headline').focus({preventScroll:true});
      if(el('headline').getBoundingClientRect().top<0)el('headline').scrollIntoView({block:"start"});
    }else{
      el('tag').textContent="Lights for You";
      if(greeting===null) el('headline').textContent="Can you light all five?";
      else el('headline').innerHTML=start;
      el('rule').textContent=greeting===null?"Each switch flips two bulbs. Try a different order.":rule;
      el('progress').textContent="Lit · "+lit.join(", ")+"   /   "+moves+" "+(moves===1?"move":"moves")+" · Best "+min;
    }
  }
  function reset(){
    clean();board=game.initial(level);moves=0;order="";draw();noteChange();
  }
  function load(){
    const match=/^#card=([1-9]|10|11)\.([1-8])$/.exec(location.hash);
    // Phone transfers carry a pattern, never the sender’s greeting.
    const pattern=/^#pattern=(1[01]|[1-9])$/.exec(location.hash);
    level=pattern?Number(pattern[1])-1:match?Number(match[1])-1:0;
    greeting=pattern?null:match?Number(match[2])-1:0;
    note.selectedIndex=1;
    reset();
  }
  switches.forEach((btn,i)=>btn.onclick=()=>{
    if(game.lit(board))return;
    board=game.toggle(board,i);moves++;
    if(moves<=4)order+="ABCD"[i];
    draw();
  });
  el('skip').onclick=()=>{
    el('replay').focus({preventScroll:true});
    el('replay').scrollIntoView({block:"start"});
  };
  el('reset').onclick=reset;
  el('next').onclick=()=>{
    level=(level+1)%game.count;
    if(greeting!==null)greeting=note.selectedIndex;
    const route=greeting===null?"#pattern="+(level+1):"#card="+(level+1)+"."+(greeting+1);
    try{history.replaceState(null,"",route);}catch{}
    reset();
  };
  el('hint').onclick=()=>{
    const i=board.indexOf(0);
    if(i<0 || i>3)return;
    switches[i].classList.add("try");
    el('help').textContent="Work from the left. Tap "+"ABCD"[i]+" to light bulb "+(i+1)+". Leave that switch alone after that.";
  };
  function link(){return base+"#card="+(level+1)+"."+(note.selectedIndex+1)}
  async function copy(text,id,status,ok){
    const area=el(id);
    try{await navigator.clipboard.writeText(text);area.hidden=true;el(status).textContent=ok}
    catch{area.value=text;area.hidden=false;area.focus();area.select();el(status).textContent="Select and copy the text above."}
  }
  el('copyBuild').onclick=()=>copy(serial,"manual","fileStatus","Project copied. Paste it into Bench → Import (Workbench in the sidebar).");
  el('copyLink').onclick=()=>copy(link(),"address","sent","Card link copied. Send it to a friend.");
  el('send').onclick=async()=>{
    const url=link();
    if(navigator.share){
      try{await navigator.share({title:"Lights for You",text:"I hid a note in five lights. Can you open it?",url});return}
      catch(e){if(e.name==="AbortError")return}
    }
    await copy(url,"address","sent","Card link copied. Send it to a friend.");
  };
  document.querySelector('a[href="#write"]').onclick=e=>{
    e.preventDefault();
    el("write").scrollIntoView({block:"start"});note.focus({preventScroll:true});
  };
  note.onchange=noteChange;
  window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#card=")||location.hash.startsWith("#pattern=")||!location.hash)load()});
  load();
})();
