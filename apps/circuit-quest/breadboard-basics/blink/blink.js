(() => {
  "use strict";
  const el = name => document.getElementById("bl-"+name);
  const video=el("clip"), buttons=[el("left"), el("right")];
  // Keep the two store buttons and their QR codes paired. No visitor data is forwarded.
  if (location.hash === "#blink" && new URLSearchParams(location.search).get("from") === "case-c") {
    const targets = [
      ["https://apps.apple.com/app/apple-store/id6819515995?pt=128392373&ct=cq_case_blink&mt=8", "blink/case-ios.png"],
      ["https://play.google.com/store/apps/details?id=com.blackravenai.circuitquest&referrer=utm_source%3Dcircuitquest%26utm_medium%3Dweb%26utm_campaign%3Dcq_case_blink", "blink/case-play.png"]
    ];
    el("finish").querySelectorAll("a.store").forEach((link, i) => {
      link.href = targets[i][0];
      link.querySelector("img").src = targets[i][1];
    });
    el("description").textContent = "You found two strips in Case C. Now use the diagram or watch the guide pause at e12. No sound needed.";
  }
  const quiz=[
    {
      q:"Which hole connects the LED’s long leg to e12 without a jumper?",
      options:["d12","f12"],correct:0,
      step:"1 / 2 · Gold marks the resistor end at e12.",
      key:"d12 and e12 share a strip.",
      why:"The upper strip runs from a12 to e12. The gap cuts off f12. Play the rest of the clip to see both LED legs."
    },
    {
      q:"The short leg goes at e13. Which empty hole shares the e13 strip?",
      options:["c12","c13"],correct:1,
      step:"2 / 2 · The long leg stays at d12.",
      key:"c13 shares the e13 strip.",
      why:"The letter changes, but the number stays 13. Both holes are above the gap. At c12, both legs would share strip 12 and the LED would have no voltage across it."
    }
  ];
  let turn=0,hits=0,answered=false,waiting=true;
  function board(reveal) {
    const map=el("map"),r=quiz[turn];
    const answer=r.options[r.correct];
    function cell(label,style=""){
      const item=document.createElement("span");
      item.textContent=label;item.className=style;map.append(item);
    }
    map.replaceChildren();
    const numbers=[10,11,12,13];
    cell("");numbers.forEach(n=>cell(String(n)));
    for(const row of "abcdefghij"){
      if(row==="f")cell("GAP","bl-gap");
      cell(row);
      for(const n of numbers){
        const hole=row+n;
        if(hole==="e12")cell("e12","bl-pin");
        else if(turn===1&&["d12","e13"].includes(hole))cell(hole,"bl-pin");
        else if(reveal&&hole===answer)cell(hole+" ✓","bl-target");
        else if(r.options.includes(hole))cell(hole,"bl-active");
        else cell("•",reveal&&row<"f"&&n===(turn?13:12)?"bl-hit":"bl-hole");
      }
    }
    map.setAttribute("aria-label","Diagram of columns 10 to 13. Rows a through e are above the gap. Rows f through j are below. The resistor ends at e12. "+
      (turn?"The LED legs are at d12 and e13. ":"")+"Candidates "+r.options.join(" or ")+". "+(reveal?r.key:""));
  }
  function ask(focus) {
    const r=quiz[turn];answered=false;
    board(false);
    el("q").textContent=r.q;el("status").textContent=r.step;
    buttons.forEach((b,i)=>b.textContent=r.options[i]);
    el("q").hidden=el("pick").hidden=false;
    el("explain").hidden=el("finish").hidden=true;
    if(focus)el("q").focus();
  }
  buttons.forEach((button,i)=>button.onclick=()=>{
    if(answered)return;
    answered=true;waiting=false;
    const r=quiz[turn],ok=i===r.correct;
    if(ok)hits++;
    board(true);
    el("q").hidden=el("pick").hidden=true;
    el("explain").hidden=false;
    el("status").textContent="You picked "+r.options[i]+".";
    el("answer").textContent=(ok?"Yes! ":"")+r.key;
    el("why").textContent=r.why;
    el("next").textContent=turn?"Play again":"One more move →";
    if(turn){
      el("finish").hidden=false;
      el("score").textContent=hits+" / 2 · "+(hits===2?"Both connections found":"Compare the two strips");
    }
    el("answer").focus();
  });
  el("next").onclick=()=>{
    if(!answered)return;
    if(turn===0)turn=1;
    else{
      turn=hits=0;waiting=true;el("key").open=false;
      video.pause();if(video.currentTime>0)video.currentTime=0;
    }
    ask(true);
  };
  function stopOnResistor(){
    if(waiting&&video.currentTime>=7.3){
      waiting=false;video.pause();
      if(video.currentTime>=8.2)video.currentTime=7.3;
      el("status").textContent="Paused at e12. Make a guess, then press play to check it.";
    }
  }
  video.addEventListener("timeupdate",stopOnResistor);
  video.addEventListener("seeked",stopOnResistor);
  video.addEventListener("error",()=>{
    el("description").textContent="The clip couldn’t load. The diagram and written answer below have all the clues.";
  });
  const invite="The resistor ends at e12. Which hole connects the LED, d12 or f12?\nhttps://www.blackravenai.com/apps/circuit-quest/breadboard-basics/#blink";
  el("copy").onclick=async()=>{
    const area=el("text");area.hidden=true;
    try{await navigator.clipboard.writeText(invite);el("message").textContent="Puzzle copied without the answer.";}
    catch{area.value=invite;area.hidden=false;area.select();el("message").textContent="Copy the selected question and link.";}
  };
  ask(false);
  el("play").hidden=el("copy").hidden=false;
})();
