"use strict";
(() => {
  const el = id => document.getElementById(id);
  const stages = ["gold","switch","diagnosis"].map(el);
  const clips = [...document.querySelectorAll("video")];
  const choices = stages.map(n => [...n.querySelectorAll(".choices button")]);
  const keys = [2,1,1];
  let current = 0;
  let votes = [null,null,null];
const home = "https://www.blackravenai.com/apps/circuit-quest/haunted-button/count/";
  // A shared score is a friendly target. It is never authenticated or recorded.
  const target = /^#(card|beat)=([0-3])$/.exec(location.hash);
  const rival = target ? Number(target[2]) : null;
  const via = target ? (target[1]==="card"?"cq_count_card":"cq_count_friend") :
    location.search==="?from=gold"?"cq_count_gold":location.search==="?from=button"?"cq_count_button":"cq_count_club";
  for (const link of el("bridge").querySelectorAll(".stores a")) {
    link.href=link.href.replace("cq_count_club",via);
  }
  if(target) el("lead").textContent="Score to "+(rival===3?"match":"beat")+" · "+rival+"/3. Two clips. Only one circuit needs fixing.";
  let challenge=null, imageURL=null;
  function clearMatch(){
    challenge=null;
    if(imageURL) URL.revokeObjectURL(imageURL);
    imageURL=null;
    el("saveCard").hidden=el("manual").hidden=true;
    el("saveCard").removeAttribute("href");
    el("manual").value="";
    el("sendScore").disabled=el("copyScore").disabled=false;
    el("matchStatus").textContent="";
  }
  async function makeCard(run){
    try {
      const logo=document.querySelector("header img");
      if(logo.decode) await logo.decode();
      if(challenge!==run) return;
      const canvas=document.createElement("canvas");
      drawCard(canvas,logo,run.score);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(challenge!==run||!blob) return;
      imageURL=URL.createObjectURL(blob);
      el("saveCard").href=imageURL;
      el("saveCard").hidden=false;
    } catch { /* Native sharing and plain text work without canvas. */ }
  }
  function finished(score){
    clearMatch();
    const call=score===3?"Can you match it?":"Can you beat it?";
    const line="I got "+score+"/3. Two clips, one faulty circuit. "+call;
    challenge={score,text:line,url:home+"#beat="+score};
    el("versus").textContent=rival===null?call:
      (score===rival?"A tie!":score>rival?"You beat the target!":"The target wins this one.")+
      " You "+score+" / 3 · Target "+rival+" / 3";
    el("sendScore").hidden=typeof navigator.share!=="function";
    makeCard(challenge);
  }
  el("sendScore").onclick=async()=>{
    const run=challenge;
    if(!run||el("sendScore").disabled) return;
    el("sendScore").disabled=true;
    el("matchStatus").textContent="";
    try { await navigator.share({title:"Trust the counter? · Circuit Quest",text:run.text,url:run.url}); }
    catch(e){ if(challenge===run&&e.name!=="AbortError")el("matchStatus").textContent="Use Copy link instead."; }
    finally { if(challenge===run)el("sendScore").disabled=false; }
  };
  el("copyScore").onclick=async()=>{
    const run=challenge;
    if(!run||el("copyScore").disabled) return;
    const text=run.text+"\n"+run.url;
    const field=el("manual");
    field.hidden=true;
    el("copyScore").disabled=true;
    try {
      await navigator.clipboard.writeText(text);
      if(challenge===run)el("matchStatus").textContent="Copied your score and the puzzle link.";
    } catch {
      if(challenge!==run)return;
      field.value=text;field.hidden=false;field.focus();field.select();
      el("matchStatus").textContent="Select and copy the challenge below.";
    } finally {if(challenge===run)el("copyScore").disabled=false;}
  };
  // Four QR grids travel together. Only the fragment in the player's link carries the score.
  function drawCard(canvas, logo, score){
    const grids=["f7scwj/oZa8Kds2lO90uctmp29XWU3WDhCGJ4F9VVfUHULo4APnz2C3dpatb8WUbFjrHloZJTj9uH5gFFQFJdYYSboPPdxiAKPRY6YbC9KYFDZEQU3wyRcnjZNv5P6JZH072lV1a/WPkshyoKeC/yjEa2XhlgtRhfHO66PuMqc4Q2iwJuH8A4r0syl+1M1QMysnyyF3VHfmpqw2dSHYpEcvUIEgBoP+3gxEtAQ==", "f3scwj/oV60Kds2hO90uMtmp29XWU3WDiCGJ4F9VVfUHULk4APn12C3dAaBb8XU7FjrHFIZJTj/uH5gFNUFJdcYadoPPbxmAKPRjqobCtCYEDZEgEXwyRU/jZNu5P6JZH072lV1adXPksgS5KuC/0kca2fjkidRhXHe66PsMoc4QmqQJuH8Aor0syl+1M1QM2svyyF2VHfmpqw+dSHYJEcvUIEABoP83gxEtAQ==", "f3scwj/oda8Kdu2HO90uMtmp2/XWU3WDzCGJ4F9VVfUHQLg4APnF2C3dtatb8UUZFjrHkoZJTj9mH5gFNUFJdUYWfoPPbxmCKPRTr4bCdLMPDZEAV3wyRc/nZNu5N6JZH262lV0a+WrksgyYKuC/4kYa2fhFg9RhXDW66PvOqc4Q2qQJuH8A4r0syl+9M1QM6svyyF2FHfmpqwedSHYpEcvUIEgBoP83gxEtAQ==", "f7scwj/oR60Kdu2DO90uctmp2/XWU3WDwCGJ4F9VVfUHQLs4APnD2C3dEaBb8VU5FjrHEIZJTj/mH5gFFQFJdQYeZoPPdxiCKPRo7IbCNDMODZEwFXwyRUnnZNv5N6JZH262lV0acXrkshSJKeC/+jAa2XjEiNRhfDG66PtOoc4QmiwJuH8Aor0syl+9M1QM+snyyF3FHfmpqwWdSHYJEcvUIEABoP+3gxEtAQ=="];
    canvas.width=1080;canvas.height=1350;
    const c=canvas.getContext("2d");
    c.imageSmoothingEnabled=false;
    const ink="#100f26",panel="#211d43",edge="#383062",cream="#fff6e4",gold="#ffda60",mint="#67f5cc",red="#ff6b78";
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function stamp(x,y,w,h,color){
      box(x+16,y,w-32,h,color);box(x,y+16,w,h-32,color);box(x+8,y+8,w-16,h-16,color);
    }
    function label(str,x,y,size,color,mono=false,align="center",width=930){
      c.fillStyle=color;c.font="bold "+size+"px "+(mono?"monospace":"system-ui,sans-serif");
      c.textAlign=align;c.textBaseline="middle";c.fillText(str,x,y,width);
    }
    box(0,0,1080,1350,ink);
    for(let j=24;j<1350;j+=36)for(let i=16;i<1080;i+=36)box(i,j,4,4,edge);
    stamp(46,50,988,1250,ink);
    c.drawImage(logo,342,74,396,111);
    label("TWO CLIPS.",540,277,112,cream);
    label("ONE GLITCH.",540,395,112,gold);
    // Two original pixel icons for the ring and switch prompts.
    stamp(93,492,427,278,panel);stamp(560,492,427,278,panel);
    for(let k=0;k<12;k++){
      const ang=k*Math.PI/6;
      const x=Math.round(306+78*Math.sin(ang)),y=Math.round(631-78*Math.cos(ang));
      box(x-14,y-14,28,28,k===0?gold:k===4?mint:"#60558d");
      if(k===0){box(x-6,y-24,12,48,gold);box(x-24,y-6,48,12,gold);}
    }
    label("?",306,635,78,gold,true);
    box(655,652,240,48,"#695e9f");box(672,636,206,26,"#c0b7ee");
    box(686,581,178,58,"#a83454");box(686,567,178,42,red);
    box(701,552,148,22,red);box(716,561,72,10,"#ffb5b7");
    box(680,700,26,16,"#aca5dc");box(844,700,26,16,"#aca5dc");
    label("MY SCORE",113,863,38,mint,true,"left");
    label(score+" / 3",105,983,152,cream,true,"left",485);
    label(score===3?"Match it.":"Beat it.",108,1141,84,gold,false,"left",492);
    const bits=atob(grids[score]),n=37,scale=7,side=(n+8)*scale;
    const x=973-side,y=825;
    box(x,y,side,side,cream);
    for(let i=0;i<n*n;i++) if(bits.charCodeAt(i>>3)&(1<<(i%8))) box(x+(4+i%n)*scale,y+(4+Math.floor(i/n))*scale,scale,scale,ink);
    label("SCAN TO PLAY",x+side/2,y+side+37,30,cream,true);
    box(96,1247,888,4,edge);
  }
  function mediaError() {
    el("mediaNote").textContent = "Video unavailable? Open “Solve it without video” to play with the same clues.";
  }
  clips.forEach(v => {
    v.addEventListener("error",mediaError);
    v.querySelector("source").addEventListener("error",mediaError);
  });
  for (const b of document.querySelectorAll("[data-replay]")) {
    b.onclick = async () => {
      const clip = el(b.dataset.replay);
      try {
        clip.currentTime = 0;
        await clip.play();
      } catch { mediaError(); }
    };
  }
  for (const b of document.querySelectorAll("[data-slow]")) {
    b.onclick = () => {
      const clip = el(b.dataset.slow);
      const on = clip.playbackRate !== 0.5;
      try {
        clip.playbackRate = on ? 0.5 : 1;
        b.setAttribute("aria-pressed",String(on));
      } catch { el("mediaNote").textContent = "Try playback speed in the video player."; }
    };
  }
  function mark() {
    choices[current].forEach((b,i) => b.setAttribute("aria-pressed",String(votes[current] === i)));
    el("advance").disabled = votes[current] === null;
  }
  choices.forEach((row,r) => row.forEach((button,v) => {
    button.onclick = () => {
      if (r !== current) return;
      votes[r] = v;
      mark();
    };
  }));
  const labels = ["CLIP 1 / 2","CLIP 2 / 2","REPAIR","RESULT"];
  function render(next,focus=true) {
    current = next;
    clips.forEach(v => v.pause());
    el("mediaNote").textContent = "";
    stages.forEach((n,i) => n.hidden = current !== i);
    el("lead").hidden = current !== 0;
    el("progress").textContent = labels[current];
    el("done").hidden = current !== 3;
    el("back").hidden = current === 0;
    el("advance").parentElement.hidden = current === 3;
    if (current < 3) {
      el("advance").textContent = ["Next clip →","Make a repair →","Check my calls"][current];
      if (current === 2) el("yourCounts").textContent = "Your counts · Gold "+choices[0][votes[0]].textContent+" · Presses "+choices[1][votes[1]].textContent;
      mark();
    } else {
      const score = votes.filter((v,i) => keys[i] === v).length;
      el("score").textContent = score+" / 3 · "+["Check both replays","One solid call","Almost there","You caught both tricks"][score];
      el("report").textContent = el("yourCounts").textContent+" · Repair · "+choices[2][votes[2]].textContent;
      finished(score);
    }
    if (focus) {
      (current === 3 ? el("score") : el("q"+current)).focus({preventScroll:true});
      (current === 3 ? el("done") : stages[current]).scrollIntoView({block:"start"});
    }
  }
  el("back").onclick = () => { if (current > 0 && current < 3) render(current-1); };
  el("advance").onclick = () => { if (current < 3 && votes[current] !== null) render(current+1); };
  el("restart").onclick = () => {
    clearMatch();
    votes = [null,null,null];
    for (const v of clips) {
      v.playbackRate=1;
      if (v.readyState) v.currentTime=0;
    }
    document.querySelectorAll("[data-slow],.choices button").forEach(b => b.setAttribute("aria-pressed","false"));
    stages.forEach(n => n.querySelectorAll("details").forEach(d => d.open=false));
    render(0);
  };
  el("copy").onclick = async () => {
    const box = el("invite");
    try {
      await navigator.clipboard.writeText(box.value);
      box.hidden = true;
      el("shareStatus").textContent = "Partner challenge copied.";
    } catch {
      box.hidden = false;
      box.select();
      el("shareStatus").textContent = "Select and copy the challenge below.";
    }
  };
  el("status").textContent = "Your answers stay on this page.";
  render(0,false);
})();
