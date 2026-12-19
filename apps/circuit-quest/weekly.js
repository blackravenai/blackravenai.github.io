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
      from: 20261214, until: 20261221, range: "Dec 14–20", title: "Cyberpunk Ambient",
      question: "The LED strip has power. Which pin tells it what color to show?",
      options: ["5V", "D6"], answer: 1,
      why: "D6 sends the color data. The 5V pin supplies power. Follow D6 to the strip’s data input in the build.",
      next: ["robot", "Dec 21", "robot"],
      art: ["...........","..c..y..r..","...........","ccccyyyyrrr","cwwcywwyrwr","ccccyyyyrrr","...........","..c..y..r..","..........."]
    },
    {
      from: 20261221, until: 20270104, range: "Dec 21 – Jan 3", title: "Line-Following Robot",
      question: "Only the left sensor sees the line. Which motor does the code turn on?",
      options: ["Left motor", "Right motor"], answer: 1,
      why: "The right motor runs. The left stops. The robot turns left. Trace the left sensor to the right motor on D10.",
      next: ["card", "Jan 4", "card lock"],
      art: [".....y.....",".....c.....","..ccccccc..",".cc.....cc.","yc.ww.ww.cy","yc.......cy",".ccccccccc.","..c..y..c..",".ccc...ccc."]
    },
    {
      from: 20270104, until: 20270111, range: "Jan 4–10", title: "Access Card Lock",
      question: "The card checks out. Which part actually moves the bolt?",
      options: ["Servo", "Card reader"], answer: 0,
      why: "The servo moves the bolt. The reader identifies the card. Find both parts in the mission.",
      next: ["knock", "Jan 11", "secret knock"],
      art: ["....www....","...ww.ww...","...w...w...","..yyyyyyy..","..yyy.yyy..","..yy...yy..","..yyy.yyy..","..yyyyyyy..","..........."]
    },
    {
      from: 20270111, until: 20270118, range: "Jan 11–17", title: "Secret Knock Club",
      question: "Three knocks. Two gaps. Which rhythm opens the door?",
      options: ["0.4 s then 1 s", "1 s then 0.4 s"], answer: 0,
      why: "Short, then long. A 400 ms gap followed by a one-second gap fits the code. Reverse the order and the door stays shut.",
      art: ["...........","...y.......","c..y......r","c..y......r","cwwywwwwwwr","c..y......r","c..y......r","...y.......","..........."]
    }
  ];
  const controls = [...panel.querySelectorAll("button")];
  const answer = byId("weekAnswer"), stores = byId("weekStores"), link = byId("weekCalendar");
  let current, timer;
  function refresh() {
    const now = new Date();
    clearTimeout(timer);
    if (Number.isFinite(now.getTime())) {
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
      timer = setTimeout(refresh, Math.max(1000, tomorrow - now + 100));
    }
    const date = now.getFullYear()*10000 + (now.getMonth()+1)*100 + now.getDate();
    const pick = picks.find(x => x.from <= date && date < x.until);
    if (pick === current) return;
    current = pick;
    panel.hidden = true;
    jump.textContent = original;
    answer.textContent = "";
    link.hidden = stores.hidden = true;
    link.removeAttribute("href");
    if (!pick) return;
    byId("weekDates").textContent = "Free this week · " + pick.range;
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
        if (current !== pick) return;
        controls.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
        answer.textContent = (i === pick.answer ? "Right! " : "Try this. ") + pick.why;
        stores.hidden = false;
      };
    });
    if (pick.next) {
      const [slug, day, label] = pick.next;
      link.href = "assets/mission-" + slug + ".ics";
      link.textContent = "Save the " + day + " " + label + " challenge · calendar file";
      link.hidden = false;
    }
    jump.textContent = "This week’s free mission & Plus";
    panel.hidden = false;
  }
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("focus", refresh);
  refresh();
})();
