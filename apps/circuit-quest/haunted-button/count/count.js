"use strict";
(() => {
  const el = id => document.getElementById(id);
  const stages = ["gold","switch","diagnosis"].map(el);
  const clips = [...document.querySelectorAll("video")];
  const choices = stages.map(n => [...n.querySelectorAll(".choices button")]);
  const keys = [2,1,1];
  let current = 0;
  let votes = [null,null,null];
  const finished = () => {};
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
      finished();
    }
    if (focus) {
      (current === 3 ? el("score") : el("q"+current)).focus({preventScroll:true});
      (current === 3 ? el("done") : stages[current]).scrollIntoView({block:"start"});
    }
  }
  el("back").onclick = () => { if (current > 0 && current < 3) render(current-1); };
  el("advance").onclick = () => { if (current < 3 && votes[current] !== null) render(current+1); };
  el("restart").onclick = () => {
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
