(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const arena = $("arena"), pads = [$("a"), $("l")], score = [0,0], calls = pads.map(p=>p.querySelector(".call"));
  const url = "https://www.blackravenai.com/apps/circuit-quest/stop-on-gold/split-second/";
  const held = new Set(), pressed = new Set();
  let state = "idle", gate = 0, signal = 0, settle = 0, stamp = 0, early = 0, ties = 0, serial = 0;
  let text = "";
  if (window.self !== window.top) {
    $("next").remove();
    $("extras").remove();
    $("share").hidden = $("copy").hidden = true;
  }
  function clear() {
    clearTimeout(gate);
    cancelAnimationFrame(signal);
    cancelAnimationFrame(settle);
    gate = signal = settle = 0;
    pressed.clear();
    stamp++;
  }
  function display(mode,title,hint,winner="") {
    state = arena.dataset.state = mode;
    arena.dataset.winner = winner;
    $("status").textContent = title;
    $("hint").textContent = hint;
    $("start").hidden = !["idle","point","paused"].includes(mode);
    $("start").textContent = mode==="paused" ? "Resume round" : mode==="point" ? "Next round" : "Start round";
    $("again").hidden = mode!=="paused";
    $("rematch").hidden = mode!=="done";
    $("more").hidden = mode!=="done";
    $("more").textContent = window.self===window.top ? "Share ↓" : "Score ↓";
    $("result").hidden = mode!=="done";
    pads.forEach((pad,i) => {
      $("score"+pad.id.toUpperCase()).textContent = String(score[i]);
      pad.querySelectorAll(".dots i").forEach((pip,n)=>pip.classList.toggle("on",n<score[i]));
      calls[i].textContent = winner==="tie" ? "Draw" : winner ? (winner===pad.id ? (mode==="done" ? "Winner" : "+1") : "—") :
        ({idle:"Tap here",wait:"Wait",go:"GO",paused:"Paused"})[mode];
    });
  }
  function begin() {
    if (!["idle","point","paused"].includes(state) || document.hidden) return;
    if (held.size) {
      $("hint").textContent="Release both sides, then start.";
      return;
    }
    clear();
    display("wait","Wait","Gold means go.");
    const round=stamp;
    gate=setTimeout(()=>{
      if (round!==stamp || pressed.size) return;
      signal=requestAnimationFrame(()=>{
        if (round===stamp && !pressed.size && state==="wait") display("go","GO","Tap your side!");
      });
    },1200+Math.floor(Math.random()*2601));
  }
  function take(i) {
    if (state!=="wait" && state!=="go") return;
    pressed.add(i);
    if (settle) return;
    const jump=state==="wait", round=stamp;
    settle=requestAnimationFrame(()=>{
      if (round!==stamp) return;
      const tie=pressed.size===2;
      clear();
      if (tie) {
        ties++;
        display("point","Draw","Same frame. No point.","tie");
        return;
      }
      const winner=jump ? 1-i : i;
      if (jump) early++;
      const id=pads[winner].id, side=id.toUpperCase(), name=pads[i].id.toUpperCase();
      score[winner]++;
      const won=score[winner]===3;
      const reason=jump ? name+" went early. Point to "+side+"." : side+" tapped first on gold.";
      if (won) {
        const line="A "+score[0]+" – "+score[1]+" L";
        const detail=early+" false start"+(early===1?"":"s")+" · "+ties+" draw"+(ties===1?"":"s");
        $("summary").textContent=line;
        $("record").textContent=detail+". Swap ends for a rematch.";
        text="Split Second · "+line+"\n"+detail+"\nOne phone, two players. I bet you’ll tap too soon.";
      }
      display(won ? "done" : "point",side+(won?" wins!":" scores"),reason,id);
    });
  }
  function reset() {
    clear();
    serial++;
    score.fill(0); early=ties=0;
    text=$("sent").textContent=$("manual").value="";
    $("manual").hidden=true;
    display("idle","Swap ends?","First to three. Tap early and lose the point.");
  }
  function pause() {
    held.clear();
    if (!["wait","go"].includes(state)) return;
    clear();
    display("paused","Paused","Round stopped. Scores kept.");
  }
  $("start").onclick=begin;
  $("rematch").onclick=$("again").onclick=reset;
  pads.forEach((pad,i)=>{
    pad.addEventListener("pointerdown",e=>{
      if (e.button!==0) return;
      e.preventDefault();
      const token="p"+e.pointerId;
      if (held.has(token)) return;
      held.add(token);
      try {pad.setPointerCapture(e.pointerId);} catch {}
      take(i);
    });
    pad.addEventListener("contextmenu",e=>e.preventDefault());
    // Keyboard and assistive-technology activations have no pointer click count.
    pad.addEventListener("click",e=>{if(e.detail===0)take(i);});
  });
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
    window.addEventListener(type,e=>held.delete("p"+e.pointerId),true);
  }
  document.addEventListener("keydown",e=>{
    if (e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target?.matches?.("textarea,input,[contenteditable]")) return;
    const k=e.key.toLowerCase();
    if (k==="enter" && !e.target?.closest?.("a,summary,button:not(#start)")) {
      e.preventDefault();
      if (!e.repeat) begin();
    } else if (k==="a"||k==="l") {
      e.preventDefault();
      if (!e.repeat&&!held.has(k)) {held.add(k);take(k==="a"?0:1);}
    }
  });
  document.addEventListener("keyup",e=>held.delete(e.key.toLowerCase()));
  window.addEventListener("blur",pause);
  window.addEventListener("pagehide",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  async function send(native) {
    if (state!=="done" || window.self!==window.top) return;
    const ticket=++serial, body=text+"\n"+url;
    $("manual").hidden=true;
    $("sent").textContent="";
    if (native && typeof navigator.share==="function") {
      try {await navigator.share({title:"Split Second · Circuit Quest",text,url});return;}
      catch(err){if(err.name==="AbortError" || ticket!==serial)return;}
    }
    try {
      await navigator.clipboard.writeText(body);
      if (ticket===serial) $("sent").textContent="Challenge copied.";
    } catch {
      if (ticket!==serial) return;
      $("manual").value=body;
      $("manual").hidden=false;
      $("manual").select();
      $("sent").textContent="Select and copy your challenge.";
    }
  }
  $("copy").onclick=()=>send(false);
  $("share").onclick=()=>send(true);
})();
