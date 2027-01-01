"use strict";
// MODEL START
function calculate(p) {
  if (!p || typeof p !== "object") return null;
  const {vs, lo, hi, min, max, r, tol} = p;
  if (![vs, lo, hi, min, max, r, tol].every(Number.isFinite) ||
      vs < 1 || vs > 12 || lo < 0.1 || hi > 6 || lo > hi || hi >= vs ||
      min < 0.1 || min > max || max > 30 ||
      r < 1 || r > 150000 || tol < 0 || tol > 20) return null;
  const a = 1000 * (vs - hi) / (1 + tol/100);
  const b = 1000 * (vs - lo) / (1 - tol/100);
  const low = a/r, high = b/r, mid = 1000 * (vs - (lo+hi)/2) / r;
  // Remove only numerical noise at exact endpoints, before any display rounding.
  const fit = low >= min - 1e-11 && high <= max + 1e-11;
  const first = Math.max(1, Math.ceil(b/max - 1e-9));
  const last = Math.floor(a/min + 1e-9);
  return {low, high, mid, fit, first, last};
}
// MODEL END

(() => {
  const el = id => document.getElementById(id);
  const fields = Array.from(document.querySelectorAll("input"));
  const choices = Array.from(document.querySelectorAll("[data-r]"));
  const txt = (id, value) => { el(id).textContent = value; };
  const format = x => x >= 0.01 ? x.toFixed(2) : x.toPrecision(3);
  const mark = (btn, active) => btn.setAttribute("aria-pressed", String(active));
  let varied = location.hash !== "#vote";
  function render() {
    const p = Object.fromEntries(fields.map(f => [f.id, f.valueAsNumber]));
    choices.forEach(b => mark(b, Number(b.dataset.r) === p.r));
    mark(el("ideal"), !varied);
    mark(el("vary"), varied);
    let error = "";
    for (const f of fields) {
      const invalid = !Number.isFinite(f.valueAsNumber) || !f.validity.valid;
      f.setAttribute("aria-invalid", String(invalid));
      if (!error && invalid) error = "For " + f.labels[0].firstChild.textContent +
        ", enter " + f.min + " to " + f.max + " with up to three decimal places.";
    }
    const raw = calculate(p);
    el("answer").hidden = !raw || !!error;
    setupInvite(el("answer").hidden ? null : p);
    el("error").hidden = !el("answer").hidden;
    if (el("answer").hidden) {
      txt("assumptions", "Check the circuit values below.");
      txt("error", error || (p.lo > p.hi ? "Minimum LED drop must be at most the maximum." :
        p.hi >= p.vs ? "Both LED drops must be below the supply." :
        "Minimum current must be at most the maximum."));
      return;
    }
    const midpoint = (p.lo + p.hi)/2;
    const x = varied ? raw : calculate({...p, lo:midpoint, hi:midpoint, tol:0});
    const spread = varied && (p.lo !== p.hi || p.tol !== 0);
    const drops = varied && p.lo !== p.hi ? p.lo + "–" + p.hi : Number(midpoint.toFixed(4));
    txt("assumptions", p.vs + " V supply · LED " + drops + " V · " + p.r + " Ω ±" + (varied ? p.tol : 0) + "%");
    el("feedback").dataset.fit = x.fit ? "yes" : "no";
    const below = x.low < p.min - 1e-11, above = x.high > p.max + 1e-11;
    txt("verdict", x.fit ? "In range" : below && above ? "Crosses both limits" : above ? "Over the limit" : "Below target");
    txt("target", "Goal " + p.min + "–" + p.max + " mA");
    txt("current",(spread ? format(x.low) + "–" : "") + format(x.high) + " mA");
    const axis = Math.ceil(Math.max(x.high, p.max) * 1.15);
    const pc = n => n/axis*100 + "%";
    el("band").style.left = pc(p.min);
    el("band").style.width = pc(p.max-p.min);
    el("extent").style.left = pc(x.low);
    el("extent").style.width = pc(x.high-x.low);
    el("point").style.left = pc(x.mid);
    txt("ceiling", axis + " mA");
    txt("nominal", "Nominal current · " + format(x.mid) + " mA");
    const range = x.first === x.last ? x.first : x.first + "–" + x.last;
    txt("interval", x.first > x.last ? "No whole-ohm value fits these limits." :
      "Whole-ohm range · " + range + " Ω");
  }
  for (const btn of choices) btn.onclick = () => { el("r").value = btn.dataset.r; render(); };
  for (const field of fields) field.addEventListener("input", render);
  el("ideal").onclick = () => { varied = false; render(); };
  el("vary").onclick = () => { varied = true; render(); };
  el("reset").onclick = () => {
    fields.forEach(f => f.value = f.defaultValue);
    varied = true;
    render();
  };
  el("apply").onclick = () => {
    render();
    if (!el("answer").hidden) el("controls").open = false;
    el("feedback").scrollIntoView({block:"center"});
  };
  el("share").onclick = async () => {
    const puzzle = "390 Ω or 430 Ω? Can both keep an LED between 5 and 8 mA? Use 5 V and a 2.1 V LED drop. Vote again with a 1.9–2.3 V drop and ±5% resistance.\nhttps://www.blackravenai.com/apps/circuit-quest/led-resistor-calculator/#vote";
    try {
      await navigator.clipboard.writeText(puzzle);
      txt("notice","Copied the original puzzle and link.");
      el("manual").hidden = true;
    } catch {
      el("manual").value = puzzle;
      el("manual").hidden = false;
      el("manual").select();
      txt("notice","Select and copy the puzzle below.");
    }
  };
  const base = "https://www.blackravenai.com/apps/circuit-quest/led-resistor-calculator/";
  const keys = ["vs","lo","hi","min","max","tol"];
  const supplyRounds = [5,4.5].map(vs => ({vs,lo:1.9,hi:2.3,min:5,max:8,tol:5,pair:[390,430]}));
  const check = (p,r) => calculate({...p,r});
  const span = (l,h) => l === h ? String(l) : l + "–" + h;
  const pairName = p => p.pair.join(" Ω or ") + " Ω";
  const goal = p => span(p.min,p.max) + " mA";
  const invite = p => pairName(p) + "? Which stays at " + goal(p) + " with a " + p.vs + " V supply?";
  let custom = null;
  // Include the user's resistor and a counterexample. Prefer a nearby E24 value
  // that looks plausible at nominal voltage. Fall back to a 0.001-ohm grid.
  function makePair(p) {
    const mine = calculate(p);
    if (!mine) return null;
    const options = [];
    for (let power=1; power<=100000; power*=10) {
      for (const n of [10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91]) {
        const r = power*n/10;
        const x = check(p,r);
        if (x && x.fit !== mine.fit) {
          options.push({r, misses:x.mid < p.min || x.mid > p.max});
        }
      }
    }
    options.sort((a,b) => Number(a.misses)-Number(b.misses) || Math.abs(a.r-p.r)-Math.abs(b.r-p.r));
    let alt = options[0]?.r;
    if (alt === undefined) {
      const floor = 1000*(p.vs-p.lo)/(1-p.tol/100)/p.max;
      const ceil = 1000*(p.vs-p.hi)/(1+p.tol/100)/p.min;
      const candidates = [Math.max(1,Math.ceil(floor*1000-1e-7)/1000), Math.floor(ceil*1000+1e-7)/1000];
      alt = candidates.find(r => check(p,r)?.fit === !mine.fit);
    }
    return alt === undefined ? null : {...p,pair:[p.r,alt].sort((a,b) => a-b)};
  }
  function setupInvite(p) {
    txt("pickNotice","");
    el("manualPick").hidden = true;
    custom = p && makePair(p);
    el("copyPick").disabled = !custom;
    el("preview").hidden = !custom;
    if (!custom) {
      el("preview").removeAttribute("href");
      txt("customInfo",p ? "No resistor on this 0.001 Ω grid fits. Widen the current range or narrow the variation, then try again." : "Fix the values above to make a challenge.");
      return;
    }
    txt("customInfo",invite(custom));
    el("preview").href = "#pick=" + [...keys.map(k => p[k]),...custom.pair].join(",");
  }
  function decode(hash) {
    if (!hash.startsWith("#pick=") || hash.length > 100) return null;
    const data = hash.slice(6).split(",");
    if (data.length !== 8 || !data.every(n => /^(0|[1-9]\d{0,5})(\.\d{1,3})?$/.test(n))) return null;
    const p = Object.fromEntries(keys.map((k,i) => [k,Number(data[i])]));
    p.pair = data.slice(6).map(Number);
    const [a,b] = p.pair.map(r => check(p,r));
    return p.pair[0] < p.pair[1] && a && b && a.fit !== b.fit ? p : null;
  }
  async function copy(text,box,status) {
    box.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      txt(status,"Challenge copied. The link opens without answers.");
    } catch {
      box.value = text;
      box.hidden = false;
      box.select();
      txt(status,"Select and copy the challenge below.");
    }
  }
  el("copyPick").onclick = () => {
    if (custom) copy(invite(custom)+"\n"+base+el("preview").hash,el("manualPick"),"pickNotice");
  };
  const append = (node,tag,text,cls="") => {
    const child = document.createElement(tag);
    child.textContent = text;
    child.className = cls;
    node.append(child);
    return child;
  };
  const misses = (p,x) => {
    const low = x.low < p.min-1e-11, high = x.high > p.max+1e-11;
    return x.fit ? "fits" : low && high ? "crosses both limits" : low ? "too low" : "too high";
  };
  function roundText(p,r) {
    const x = check(p,r);
    let digits = 2;
    // Preserve small differences so a rounded near miss won't look like a pass.
    while (digits < 10 && !x.fit && +x.low.toFixed(digits) >= p.min && +x.high.toFixed(digits) <= p.max) digits++;
    return r+" Ω · "+span(x.low.toFixed(digits),x.high.toFixed(digits))+" mA · "+misses(p,x);
  }
  function play(rounds,hash) {
    const first = rounds[0], two = rounds.length === 2;
    txt("brief",two ? "The supply drops half a volt. Keep your resistor or swap it? Pick one for each supply to stay between 5 and 8 mA." :
      "Which resistor keeps the current at "+goal(first)+" across the whole range?");
    txt("parts","One LED · "+span(first.lo,first.hi)+" V drop · resistors ±"+first.tol+"%");
    document.querySelector(".app").hidden = true;
    const picks = new Array(rounds.length).fill(null);
    el("ballot").hidden = false;
    el("results").hidden = true;
    el("escape").hidden = false;
    el("again").onclick = () => { play(rounds,hash); el("rounds").querySelector("button").focus(); };
    el("reveal").disabled = true;
    txt("reveal",two ? "Check my picks" : "Check my pick");
    el("rounds").replaceChildren();
    rounds.forEach((p,i) => {
      const row = append(el("rounds"),"fieldset","","round");
      append(row,"legend",(two ? (i ? "Then" : "First") : "Supply")+" · "+p.vs+" V");
      const options = append(row,"div","","actions");
      for (const r of p.pair) {
        const b = append(options,"button",r+" Ω");
        mark(b,false);
        b.onclick = () => {
          picks[i] = r;
          for (const sibling of options.children) mark(sibling,b === sibling);
          el("reveal").disabled = picks.includes(null);
        };
      }
    });
    el("reveal").onclick = () => {
      if (picks.includes(null)) return;
      const score = rounds.filter((p,i) => check(p,picks[i]).fit).length;
      txt("score",score+"/"+rounds.length+" · "+(two ? "Swap it!" : first.pair.find(r => check(first,r).fit)+" Ω fits"));
      txt("why",two ? "At 5 V, 390 Ω can let too much current through. At 4.5 V, 430 Ω can dip below 5 mA. Half a volt flips the answer." :
        "Check both ends. The lowest LED drop and resistance give the highest current. The highest drop and resistance give the lowest.");
      el("breakdown").replaceChildren();
      rounds.forEach((p,i) => {
        const row = append(el("breakdown"),"div","","round");
        append(row,"strong",p.vs+" V · You picked "+picks[i]+" Ω");
        for (const r of p.pair) append(row,"p",roundText(p,r),check(p,r).fit?"fits":"miss");
      });
      txt("sent","");
      el("copyDuel").hidden = true;
      el("send").onclick = () => copy((two ? "I got "+score+"/2. Same LED, two voltages. Can you get both right?" : invite(first))+"\n"+base+hash,el("copyDuel"),"sent");
      el("rematch").hidden = two;
      el("ballot").hidden = el("escape").hidden = true;
      el("results").hidden = document.querySelector(".app").hidden = false;
      el("score").focus();
    };
  }
  const title = document.querySelector("h1"), originalTitle = title.cloneNode(true);
  const stores = [...document.querySelectorAll(".stores a")].map(a => [a,a.href]);
  function route(event) {
    const hash = location.hash;
    const incoming = decode(hash), swap = hash === "#swap", active = !!incoming || swap;
    const label = location.search === "?via=sarc27" ? "cq_sarc27" :
      swap ? "cq_led_swap" : incoming ? "cq_led_duel" :
      location.search === "?via=print" && hash === "#vote" ? "cq_led_print" : "cq_led_range";
    stores.forEach(([a,url]) => { a.href = url.replace("cq_led_range",label); });
    el("duel").hidden = !active;
    for (const node of document.querySelectorAll("#lab,.intro:not(#brief),.math,.app,#startDuel")) node.hidden = active;
    el("badInvite").hidden = active || !hash.startsWith("#pick=");
    if (active) {
      title.textContent = swap ? "Keep it or " : "Which one ";
      append(title,"span",swap ? "swap?" : "fits?");
      play(swap ? supplyRounds : [incoming],hash);
      const last = incoming || supplyRounds[1];
      for (const key of keys) el(key).value = last[key];
      if (swap || !last.pair.includes(el("r").valueAsNumber)) el("r").value = last.pair[0];
    } else {
      title.replaceChildren(...originalTitle.cloneNode(true).childNodes);
      if (hash === "#vote") fields.forEach(f => f.value = f.defaultValue);
      varied = hash !== "#vote";
      el("controls").open = hash === "#make";
      render();
    }
    if (event || hash === "#make") {
      const focus = hash === "#make" ? el("controls").querySelector("summary") : title;
      if (focus === title) title.tabIndex = -1;
      focus.focus({preventScroll:true});
      (focus === title ? el("swap") : focus).scrollIntoView({block:"start"});
    }
  }
  window.addEventListener("hashchange",route);
  route();
})();
