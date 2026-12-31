(() => {
  "use strict";
  // Each new selection uses the visitor's clock. Never interrupt an open vote.
  const shows = [
    {
      key: "ghost", name: "Ghost Press", seconds: "9.4", cue: 1.85,
      source: "../haunted-button/watch/who-pressed-that.mp4",
      poster: "../haunted-button/watch/cover.jpg",
      track: "../haunted-button/watch/who-pressed-that.en.vtt",
      question: "Nobody touched it. Why is it counting?",
      clue: "The red button stays up while the counter climbs. When the switch is open, its input pin has no connection to power or ground.",
      choices: ["The input is floating", "The switch is bouncing"], answer: 0,
      result: "A floating pin can pick up noise. A pull-down resistor holds it LOW until you press the button.",
      next: "../haunted-button/#challenge", label: "Test two switches",
      transfer: "Finish a quest in First light. Then hunt Floatling in Bug Hunt."
    },
    {
      key: "star", name: "Third Star", seconds: "15", cue: 5.6,
      start: "2026-12-29T18:30:00-06:00",
      source: "../led-resistor-calculator/two-bots/third-star/third-star.mp4",
      poster: "../led-resistor-calculator/two-bots/third-star/cover.jpg",
      track: "../led-resistor-calculator/two-bots/third-star/third-star.vtt",
      question: "Both bots fixed it. Who gets three stars?",
      clue: "Smallest gap wins. Pip’s currents are 9.09 and 8.18 mA. Pop’s are 5.36 and 5.45 mA.",
      choices: ["Pip", "Pop"], answer: 1,
      result: "Pop wins. Using the readings on screen, Pop’s gap is 0.09 mA. Pip’s is 0.91 mA.",
      next: "../led-resistor-calculator/two-bots/third-star/#teacher", label: "See the third solution",
      transfer: "Keep blue at 330 Ω. Can you get exactly two stars by changing red? Try Even glow in Puzzle Bench."
    },
    {
      key: "beep", name: "One Bad Beep", seconds: "9.4", cue: 4.08,
      start: "2026-12-30T18:30:00-06:00",
      source: "one-bad-beep.mp4", poster: "one-bad-beep.png", track: "one-bad-beep.vtt",
      question: "Bo copied three beeps. Which one changed?",
      clue: "Pip plays high, low, high. Bo plays high, high, high.",
      choices: ["First", "Middle", "Last"], answer: 1,
      result: "The middle note went up. Give high a 1 and low a 0. Pip sent 101 and Bo sent 111. Just one bit flipped.",
      next: "../stop-on-gold/pass-the-blink/one-bad-beep.html#luna", label: "Play Luna’s rematch",
      transfer: "Turn a tune into a light pattern. Play Luna’s round and copy the build into Circuit Quest."
    },
    {
      key: "last", name: "Last Second", seconds: "10.8", cue: 6.31,
      start: "2026-12-31T11:00:00-06:00",
      source: "last-second.mp4", poster: "last-second.png", track: "last-second.vtt",
      question: "Which press lasts exactly one second?",
      clue: "The counter adds one point every 10 milliseconds. A scored 80, B scored 120 and C scored 100. There are 1,000 milliseconds in a second.",
      choices: ["A", "B", "C"], answer: 2,
      result: "C hit 100. Each point is 10 milliseconds, so 100 points take exactly one second. A was 0.2 seconds short. B went 0.2 seconds over.",
      next: "hold-for-100.html", label: "Can you hit 100?",
      transfer: "In Circuit Quest, try First light → Blink a light. Tap along each time the LED turns on. Half a second on plus half a second off makes one whole second."
    }
  ];
  const get = id => document.getElementById("pause" + id);
  const panel = get(""), player = get("Film"), bar = get("List"), options = get("Options");
  const currentShows = () => shows.filter(s => !s.start || Date.parse(s.start) <= Date.now());
  const base = "https://www.blackravenai.com/apps/circuit-quest/warm-ups/#pause-";
  const stores = [...get("Stores").querySelectorAll("a")].map(link => [link,link.href]);
  let active, stopped = false, voted = false;
  function reset() {
    voted = stopped = false;
    get("Info").textContent = "The clip pauses for a vote. Pick an answer or press play to continue.";
    get("After").hidden = true;
    get("Hint").open = false;
    for (const btn of options.children) btn.setAttribute("aria-pressed","false");
  }
  function select(show) {
    if (active === show) return;
    player.pause();
    player.muted = true;
    active = show;
    get("Flag").textContent = show.name + " · " + show.seconds + " seconds";
    get("Question").textContent = show.question;
    get("Clue").textContent = show.clue;
    player.setAttribute("aria-label", show.name + " · Illustrated electronics quiz");
    player.poster = show.poster;
    get("Track").src = show.track;
    player.src = show.source;
    get("Rematch").textContent = show.label + " →";
    get("Rematch").href = show.next;
    get("Build").textContent = show.transfer;
    for (const [link,url] of stores) link.href = url.replace("cq_pause_ghost","cq_pause_"+show.key);
    get("CopyMsg").textContent = "";
    get("Manual").hidden = true;
    options.replaceChildren();
    show.choices.forEach((text,i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = text;
      btn.onclick = () => {
        voted = true;
        for (const b of options.children) b.setAttribute("aria-pressed", String(b === btn));
        get("Info").textContent = (i === show.answer ? "Got it! " : "Look again. ") + show.result;
        get("After").hidden = false;
      };
      options.append(btn);
    });
    reset();
  }
  function loadRound() {
    const available = currentShows();
    const show = available.find(x => location.hash === "#pause-"+x.key) || available[available.length-1];
    bar.replaceChildren();
    bar.hidden = available.length === 1;
    for (const r of available.slice().reverse()) {
      const a = document.createElement("a");
      a.href = "#pause-"+r.key;
      a.textContent = r.name;
      if (r === show) a.setAttribute("aria-current","true");
      bar.append(a);
    }
    select(show);
  }
  function route() {
    if (!/^#pause(?:-(ghost|star|beep|last))?$/.test(location.hash)) {
      if (active) player.pause();
      return;
    }
    panel.open = true;
    loadRound();
    panel.scrollIntoView({block:"start"});
  }
  player.addEventListener("timeupdate", () => {
    if (!active || voted || stopped || player.currentTime < active.cue || player.ended) return;
    stopped = true;
    if (player.currentTime <= active.cue + 0.95) {
      player.pause();
      get("Info").textContent = "Vote now. Press play to see the rest.";
    }
  });
  player.addEventListener("error", () => {
    if (voted) return;
    get("Hint").open = true;
    get("Info").textContent = "Video unavailable. Read the clue and choose your answer.";
  });
  panel.addEventListener("toggle", () => {
    if (panel.open) loadRound();
    else if (active) player.pause();
  });
  get("Again").onclick = () => {
    player.pause();
    player.currentTime = 0;
    reset();
    player.play().catch(() => {get("Info").textContent = "Press play to start again or read the clue."});
  };
  get("Copy").onclick = async () => {
    const original = active, url = base+active.key;
    get("Manual").hidden = true;
    try {
      await navigator.clipboard.writeText(url);
      if (active === original) get("CopyMsg").textContent = "Round link copied. Your vote stays private.";
    } catch {
      if (active !== original) return;
      get("Manual").value = url;
      get("Manual").hidden = false;
      get("Manual").select();
      get("CopyMsg").textContent = "Copy this round’s link.";
    }
  };
  if (!location.hash.startsWith("#pause")) panel.open = false;
  get("Jump").hidden = panel.hidden = false;
  get("Jump").onclick = () => { if (location.hash === "#pause") route(); };
  window.addEventListener("hashchange", route);
  route();
})();
