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
  // Only the fixed print link selects this aggregate label. Copies use the original puzzle URL.
  if (location.search === "?via=print" && location.hash === "#vote") {
    document.querySelectorAll(".stores a").forEach(link => {
      link.href = link.href.replace("cq_led_range", "cq_led_print");
    });
  }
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
  render();
  el("lab").hidden = false;
})();
