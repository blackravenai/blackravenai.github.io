(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const keys = new Set(), pads=[$("left"),$("right")], scores=[0,0];
  const letters=["A","L"];
  let mode="idle", frame=0, start=0, goTime=0, ended=false, group=0, early=false;
  let code="", withGaps=false;
  const raf=fn=>{frame=requestAnimationFrame(fn)};
  function showLight(n){$("lights").dataset.light=n}
  function showScore(){ $("scoreA").textContent=scores[0];$("scoreL").textContent=scores[1] }
  function signal(value){$("signal").textContent=value;$("signal").parentElement.classList.toggle("gold",value==="GO!")}
  function halt(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    if(mode==="blink"){
      showLight("off"); $("report").textContent="Message stopped.";
    }
    if(mode==="duel"){
      group=0; pads.forEach(b=>b.disabled=true);
      $("wait").disabled=false;
      $("runDuel").textContent="Start round";
      signal("READY");$("round").textContent="Round stopped. No point awarded.";
    }
    mode="idle";
  }
  function reset(){
    halt();scores.fill(0);showScore();ended=false;
    signal("READY");$("runDuel").textContent="Start round";
    $("round").textContent="Wait until the star turns gold.";
  }
  function score(){
    const hit=group;
    halt();
    if(hit===3){
      signal("TIE");$("round").textContent="A and L tapped together. No point.";return;
    }
    const first=hit-1,win=early?1-first:first,player=letters[win];
    scores[win]++; showScore();
    ended=scores[win]===3;
    signal(ended?player+" WINS":player+" +1");
    $("round").textContent=(early?letters[first]+" tapped early. ":player+" tapped first. ")+player+(ended?" wins the match!":" gets a point.");
    $("runDuel").textContent=ended?"New match":"Next round";
  }
  function tick(){
    if(mode!=="duel")return;
    if(group){score();return}
    const elapsed=performance.now()-start;
    const message=elapsed<1800?String(3-Math.floor(elapsed/600)):elapsed<goTime?"WAIT":"GO!";
    if(message!==$("signal").textContent) signal(message);
    raf(tick);
  }
  function tap(n){
    if(mode!=="duel")return;
    if(!group)early=$("signal").textContent!=="GO!";
    group|=1<<n;
  }
  pads.forEach((button,i)=>{
    button.addEventListener("pointerdown",e=>{
      if(e.button!==0)return;
      e.preventDefault();tap(i);
    });
    button.addEventListener("click",e=>{if(e.detail===0||!window.PointerEvent)tap(i)});
  });
  document.addEventListener("keydown",e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.matches?.("select,textarea,input,[contenteditable]"))return;
    if(e.key==="Escape"){halt();return}
    const k=e.key.toUpperCase();
    if(!letters.includes(k)||keys.has(k))return;
    keys.add(k);tap(letters.indexOf(k));
  });
  document.addEventListener("keyup",e=>keys.delete(e.key.toUpperCase()));
  function pause(){keys.clear();halt()}
  window.addEventListener("blur",pause);
  window.addEventListener("pagehide",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
  $("runDuel").onclick=()=>{
    if(mode==="duel"){halt();return}
    if(ended)reset();else halt();
    if(keys.size){$("round").textContent="Lift both keys, then press Start.";return}
    goTime=1800+1000*(1+Math.floor(Math.random()*Number($("wait").value)));
    mode="duel";start=performance.now();group=0;
    pads.forEach(b=>b.disabled=false);
    $("wait").disabled=true;
    $("runDuel").textContent="Stop round";
    $("round").textContent="Wait for GO!";signal("3");raf(tick);
  };
  $("reset").onclick=reset;
  function waitSetting(){
    reset();const n=$("wait").value;
    $("limit").textContent=n;
    $("duelFile").href="duel-"+n+".sb3";
    $("duelLabel").textContent="Max wait "+n;
    $("hint").textContent="After the countdown the wait is "+["","always 1 second","1 or 2 seconds","1, 2 or 3 seconds","1, 2, 3 or 4 seconds"][n]+". Changing the block resets the match.";
  }
  $("wait").onchange=waitSetting;
  function lightsSetting(){
    if(mode==="blink")halt();
    const digits="1"+$("middle").value+"1";
    $("blinkFile").href="blink-"+digits+".sb3";$("blinkLabel").textContent="Message "+digits;
    $("report").textContent="Ready. Each digit takes one second.";
  }
  function flash(){
    if(mode!=="blink")return;
    const t=performance.now()-start-(withGaps?400:0);
    if(t>=3000){
      halt();$("report").textContent=withGaps?"111 · Three separate left flashes.":code==="111"?"111 · The left light stayed on.":"101 · Left, right, left.";
      return;
    }
    const n=t<0||(withGaps&&t%1000>=600)?"off":code[Math.floor(t/1000)];
    if($("lights").dataset.light!==n)showLight(n);
    raf(flash);
  }
  function send(gap){
    halt();mode="blink";start=performance.now();withGaps=gap;
    code=gap?"111":"1"+$("middle").value+"1";
    $("report").textContent="Watch the lights…";flash();
  }
  $("middle").onchange=lightsSetting;
  $("send").onclick=()=>send(false);
  $("gap").onclick=()=>send(true);
  waitSetting();lightsSetting();
})();
