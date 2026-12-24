// Local dates from Circuit Quest 1.2.0. The robot stays for both weeks 52 and 53.
// Keep the ordinary Missions instructions when the clock is unknown or out of range.
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const panel = byId("week");
  const jump = document.querySelector('a[href="#plus"]');
  if (!panel || !jump) return;
  const original = jump.textContent;
  const picks = [
    {
      id: "ambient", from: 20261214, until: 20261221, range: "Dec 14–20", title: "Cyberpunk Ambient",
      question: "The LED strip has power. Which pin tells it what color to show?",
      options: ["5V", "D6"], answer: 1,
      why: "D6 sends the color data. The 5V pin supplies power. Follow D6 to the strip’s data input in the build.",
      next: ["robot", "Dec 21", "robot"],
      art: ["...........","..c..y..r..","...........","ccccyyyyrrr","cwwcywwyrwr","ccccyyyyrrr","...........","..c..y..r..","..........."]
    },
    {
      id: "robot", from: 20261221, until: 20270104, range: "Dec 21 – Jan 3", title: "Line-Following Robot",
      question: "Only the left sensor sees the line. Which motor does the code turn on?",
      options: ["Left motor", "Right motor"], answer: 1,
      why: "The right motor runs. The left stops. The robot turns left. Trace the left sensor to the right motor on D10.",
      next: ["card", "Jan 4", "card lock"],
      art: [".....y.....",".....c.....","..ccccccc..",".cc.....cc.","yc.ww.ww.cy","yc.......cy",".ccccccccc.","..c..y..c..",".ccc...ccc."]
    },
    {
      id: "card", from: 20270104, until: 20270111, range: "Jan 4–10", title: "Access Card Lock",
      question: "The card checks out. Which part actually moves the bolt?",
      options: ["Servo", "Card reader"], answer: 0,
      why: "The servo moves the bolt. The reader identifies the card. Find both parts in the mission.",
      next: ["knock", "Jan 11", "secret knock"],
      art: ["....www....","...ww.ww...","...w...w...","..yyyyyyy..","..yyy.yyy..","..yy...yy..","..yyy.yyy..","..yyyyyyy..","..........."]
    },
    {
      id: "knock", from: 20270111, until: 20270118, range: "Jan 11–17", title: "Secret Knock Club",
      question: "Three claps. Two gaps. Which rhythm lights the lamp?",
      options: ["0.4 s then 1 s", "1 s then 0.4 s"], answer: 0,
      why: "Short, then long. Wait 0.4 seconds between the first two claps, then one second before the third. The lamp stays on for five seconds. Three quick flashes mean try again.",
      art: ["...........","...y.......","c..y......r","c..y......r","cwwywwwwwwr","c..y......r","c..y......r","...y.......","..........."]
    }
  ];
  const controls = [...panel.querySelectorAll(".choices button")];
  const answer = byId("weekAnswer"), stores = byId("weekStores"), link = byId("weekCalendar");
  const invite = byId("weekShare"), status = byId("weekSent"), manual = byId("weekCopy"), build = byId("weekBuild");
  const slug = new URLSearchParams(location.search).get("mission");
  const shared = picks.find(x => x.id === slug);
  if (shared) {
    for (const store of stores.querySelectorAll("a")) {
      store.href = store.href.replace("cq_weekly_pick", "cq_week_share");
      const img = store.querySelector("img");
      img.src = img.src.replace("weekly-", "week-share-");
    }
  }
  let current, featured, timer, attempt = 0;
  invite.onclick = async () => {
    const pick = current;
    refresh();
    if (!pick || pick !== current) return;
    const request = ++attempt;
    const url = "https://www.blackravenai.com/apps/circuit-quest/?mission=" + pick.id + "#plus";
    const text = pick.question + " " + pick.options.join(" or ") + "?";
    manual.hidden = true;
    status.textContent = "";
    if (navigator.share) {
      try {
        await navigator.share({title: "Circuit Quest · " + pick.title, text, url});
        return;
      } catch (e) {
        if (e.name === "AbortError" || request !== attempt) return;
      }
    }
    const message = text + "\n" + url;
    try {
      await navigator.clipboard.writeText(message);
      if (request === attempt) status.textContent = "Copied! Send the question to a friend and compare guesses.";
    } catch {
      if (request !== attempt) return;
      status.textContent = "Copy the question and link below.";
      manual.value = message;
      manual.hidden = false;
      manual.focus();
      manual.select();
    }
  };
  function refresh() {
    const now = new Date();
    clearTimeout(timer);
    if (Number.isFinite(now.getTime())) {
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
      timer = setTimeout(refresh, Math.max(1000, tomorrow - now + 100));
    }
    const date = now.getFullYear()*10000 + (now.getMonth()+1)*100 + now.getDate();
    const active = picks.find(x => x.from <= date && date < x.until);
    const pick = shared || active;
    if (pick === current && active === featured) return;
    current = pick;
    featured = active;
    attempt++;
    manual.hidden = build.hidden = true;
    manual.value = status.textContent = "";
    panel.hidden = true;
    jump.textContent = original;
    answer.textContent = "";
    link.hidden = stores.hidden = true;
    link.removeAttribute("href");
    if (!pick) return;
    const live = pick === active;
    byId("weekDates").textContent = live ? "Free this week · " + pick.range : "Friend challenge · Mission preview";
    byId("weekTitle").textContent = pick.title;
    byId("weekQuestion").textContent = pick.question;
    const pixels = document.createDocumentFragment();
    const colors = {w:"#fff8ed",c:"#81edf9",y:"#ffda60",r:"#ff8eae"};
    for (const dot of pick.art.join("")) {
      const cell = document.createElement("i");
      if (colors[dot]) cell.style.backgroundColor = colors[dot];
      pixels.append(cell);
    }
    byId("weekSprite").replaceChildren(pixels);
    controls.forEach((button,i) => {
      button.textContent = pick.options[i];
      button.setAttribute("aria-pressed","false");
      button.onclick = () => {
        refresh();
        if (current !== pick || active !== featured) return;
        controls.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
        answer.textContent = (i === pick.answer ? "Right! " : "Try this. ") + pick.why;
        build.textContent = live
          ? "Build it in Circuit Quest. Go to Hub → Missions → Open free mission. Plus keeps all missions open."
          : "In Circuit Quest, go to Hub → Missions → " + pick.title + " → Try free preview. Full builds outside the free rotation require Plus.";
        build.hidden = false;
        stores.hidden = false;
      };
    });
    if (live && pick.next) {
      const [slug, day, label] = pick.next;
      link.href = "assets/mission-" + slug + ".ics";
      link.textContent = "Save the " + day + " " + label + " challenge · calendar file";
      link.hidden = false;
    }
    jump.textContent = live ? "This week’s free mission & Plus" : "Try the shared challenge";
    panel.hidden = false;
  }
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("focus", refresh);
  refresh();
})();
