(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const lights = [...document.querySelectorAll(".lamps i")];
  const base = document.querySelector('link[rel="canonical"]').href;
  const starter = [400, 1050, 750];
  let goal, rhythm, project, audio, noticeTimer, limit, flash, sounds = [], times = [];
  let timers = [];
  const show = (id, text) => { el(id).textContent = text; };
  function note(text) {
    clearTimeout(noticeTimer);
    show("notice", text);
    noticeTimer = setTimeout(() => show("notice", ""), 3500);
  }
  function encode() { return base + "#beat=" + rhythm.join("-"); }
  function current() {
    const parsed = /^#beat=([1-9]\d{2,3})-([1-9]\d{2,3})-([1-9]\d{2,3})$/.exec(location.hash);
    if (!parsed) return null;
    const ms = parsed.slice(1).map(Number);
    return ms.every(n => n >= 400 && n <= 1600 && n % 50 === 0) ? ms : null;
  }
  function assign(ms, label) {
    rhythm = ms.slice();
    project = window.TapCode.build(rhythm);
    window.cqCarry?.("taps="+rhythm.join("-"),rhythm.join(" · ")+" ms");
    const {code} = project.build;
    show("using", label);
    show("numbers", rhythm.join(" · ") + " ms");
    show("math", "First gap · " + rhythm[0] + " ms. The light is on for 150 ms and off for " + (rhythm[0] - 150) + " ms. After flash four, it rests for two seconds.");
    show("source", code);
    el("downloadProject").href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(project, null, 2));
    el("ino").href = "data:text/plain;charset=utf-8," + encodeURIComponent(code);
  }
  function silent() {
    sounds.forEach(osc => { try { osc.stop(); } catch {} });
    sounds = [];
  }
  function prepareSound() {
    if (!el("sound").checked) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume().catch(noSound);
    } catch { noSound(); }
  }
  function noSound() {
    el("sound").checked = false;
    silent();
    note("Sound unavailable. Follow the four lights instead.");
  }
  function tone(delay) {
    if (!audio || !el("sound").checked) return;
    try {
      const osc = audio.createOscillator(), gain = audio.createGain();
      const start = audio.currentTime + delay / 1000;
      osc.frequency.value = 580;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.13, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);
      osc.connect(gain); gain.connect(audio.destination);
      osc.start(start); osc.stop(start + 0.12); sounds.push(osc);
    } catch { noSound(); }
  }
  function clearLamps() {
    clearTimeout(flash);
    lights.forEach(lamp => { lamp.className = ""; });
  }
  function light(i) {
    clearLamps();
    lights.forEach((lamp, n) => { lamp.className = n <= i ? "done" : ""; });
    lights[i].classList.add("lit");
    flash = setTimeout(() => lights[i].classList.remove("lit"), 150);
  }
  function stop() {
    timers.forEach(clearTimeout); timers = [];
    clearTimeout(limit); silent(); clearLamps();
    times = [];
    el("pad").disabled = false;
    show("pad", "Tap here");
  }
  function reset() {
    stop();
    const incoming = current();
    goal = incoming || starter;
    el("result").hidden = true;
    show("label", incoming ? "A FRIEND’S KNOCK" : "THE CHALLENGE");
    show("status", !incoming && location.hash.startsWith("#beat=") ? "That beat link is invalid. Try this one." : "Press Play to learn the knock, or tap your own.");
    assign(goal, incoming ? "Shared beat" : "Sample beat");
  }
  function play(ms, own) {
    stop(); prepareSound();
    el("pad").disabled = true;
    show("pad", "Watch the lights");
    show("label", own ? "YOUR TAPS" : "THE CHALLENGE");
    show("status", "Watch for four flashes.");
    let start = 200;
    for (let i = 0; i < 4; i++) {
      tone(start);
      timers.push(setTimeout(() => light(i), start));
      start += ms[i] || 0;
    }
    timers.push(setTimeout(() => {
      show("status", own ? "That’s your beat. Send it or play again." : "Your turn. Tap four times.");
      el("pad").disabled = false;
      show("pad", "Tap here");
    }, start + 210));
  }
  function firstAgain() {
    stop(); show("status", "That pause was over 1.6 seconds. Tap to start again.");
  }
  function tap() {
    if (el("pad").disabled) return;
    const now = performance.now();
    let gap = times.length ? Math.round(now - times[times.length - 1]) : 0;
    if (times.length && gap < 400) {
      show("status", "Too quick. Wait a little and continue.");
      return;
    }
    if (gap > 1600) stop();
    if (!times.length) {
      stop();
      if (!el("result").hidden) assign(goal, "Challenge beat");
      el("result").hidden = true;
      show("label", "YOUR TAPS");
      prepareSound();
    }
    clearTimeout(limit);
    times.push(now); tone(0); light(times.length - 1);
    if (times.length < 4) {
      show("status", times.length + " of 4. Keep the beat.");
      show("pad", "Tap " + (times.length + 1) + " of 4");
      limit = setTimeout(firstAgain, 1601);
      return;
    }
    const raw = times.slice(1).map((t, i) => Math.round(t - times[i]));
    const diff = raw.map((n, i) => n - goal[i]);
    const hit = diff.filter(d => Math.abs(d) <= 100).length;
    const worst = diff.reduce((w, d, i) => Math.abs(d) > Math.abs(diff[w]) ? i : w, 0);
    times = [];
    show("pad", "Tap again");
    show("status", hit + " of 3 gaps matched. Your project is ready.");
    show("score", hit === 3 ? "3/3 · Knock cracked!" : hit + "/3 · Gaps matched");
    show("target", goal.join(" · ") + " ms");
    show("attempt", raw.join(" · ") + " ms");
    show("tip", hit === 3 ? "All three gaps were within 100 ms. Can a friend match your version?" :
      "Gap " + (worst + 1) + " was " + Math.abs(diff[worst]) + " ms too " + (diff[worst] > 0 ? "long" : "short") + ". Try the knock again or keep your own beat.");
    el("result").hidden = false;
    assign(raw.map(n => Math.round(n / 50) * 50), "Your beat · rounded to 50 ms");
  }
  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      note(label + " copied.");
    } catch {
      show("reason", "Copy the selected text for " + label.toLowerCase());
      el("text").value = text;
      if (el("manual").showModal) el("manual").showModal();
      else el("manual").setAttribute("open", "");
      el("text").focus(); el("text").select();
    }
  }
  el("send").onclick = async () => {
    const url = encode();
    if (navigator.share) {
      try {
        await navigator.share({title: "Tap Light", text: "Four taps. Can you copy my secret knock?", url});
        return;
      } catch (e) { if (e.name === "AbortError") return; }
    }
    copy(url, "Beat link");
  };
  el("link").onclick = () => copy(encode(), "Beat link");
  el("copyProject").onclick = () => copy(JSON.stringify(project, null, 2), "Circuit Quest build");
  el("copyCode").onclick = () => copy(project.build.code, "Arduino sketch");
  el("play").onclick = () => play(goal, false);
  el("again").onclick = () => play(rhythm, true);
  el("sound").onchange = () => el("sound").checked ? prepareSound() : silent();
  el("pad").onclick = tap;
  el("reset").onclick = reset;
  window.addEventListener("hashchange", e => {
    if (location.hash.startsWith("#beat=") || !location.hash) reset();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (times.length || el("pad").disabled)) {
      stop(); show("status", "Playback paused. Press Play or tap again.");
    }
  });
  document.querySelectorAll('a[href="#phone"]').forEach(a => a.onclick = e => {
    e.preventDefault();
    el("phone").scrollIntoView();
    el("phone").focus({preventScroll:true});
  });
  el("phone").tabIndex = -1;
  reset();
  [el("game"), ...document.querySelectorAll(".recipe,.project,.sketch")].forEach(n => { n.hidden = false; });
})();
