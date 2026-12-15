'use strict';
// Each result is a manual observation. Nothing is saved or transmitted.
function tally(pairs) {
  const n = { open: 0, ok: 0, bad: 0, skip: 0, resolved: 0 };
  for (const [a,b] of pairs) {
    if (a === 'skip' && b === 'skip') n.skip++;
    else if (b === 'bad') n.bad++;
    else if (a === 'ok' && b === 'ok') n.ok++;
    else if (a === 'bad' && b === 'ok') n.resolved++;
    else n.open++;
  }
  return n;
}
function summary(pairs) {
  const n = tally(pairs);
  const detail = [n.ok+' matched', n.resolved+' improved', n.bad+' failed on new host', n.open+' incomplete', n.skip+' N/A'].join(' · ');
  if (n.skip === pairs.length) return [detail, 'No task was checked. Select at least one relevant step to compare.'];
  if (n.bad) return [detail, 'Reproduce each failure on the new host before switching. An earlier failure may have carried over.'];
  if (n.open) return [detail, 'Fill both columns for a comparison. Use N/A on both sides to skip a step. Print a copy before leaving.'];
  return [detail, 'Every compared step worked on the new host. Print your results and check any other critical tasks separately.'];
}
if (typeof module !== 'undefined' && module.exports) module.exports = {tally,summary};
if (typeof document !== 'undefined') {
  const rows = Array.from(document.querySelectorAll('#worksheet ol li'));
  const sheet = document.getElementById('worksheet');
  function update() {
    const pairs = rows.map(row => Array.from(row.querySelectorAll('select'), select => {
      select.nextElementSibling.textContent = select.selectedOptions[0].textContent;
      return select.value;
    }));
    const [line, note] = summary(pairs);
    document.getElementById('result').textContent = line;
    document.getElementById('hint').textContent = note;
  }
  sheet.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  window.addEventListener('beforeprint', update);
  const print = document.getElementById('print');
  print.addEventListener('click', () => window.print());
  print.hidden = false;
  update();
}
