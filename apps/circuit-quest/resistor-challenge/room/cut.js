(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const cut = id('catch-the-cut');
  if (!cut) return;
  const prompt = id('cut-open'), proof = id('cut-proof');
  const text = id('cut-copy'), message = id('cut-note');
  const question = id('cut-q');
  const votes = Array.from(cut.querySelectorAll('[data-guess]'));
  const canonical = document.querySelector('link[rel=canonical]').href;
  const url = canonical + '?via=pass#catch-the-cut';
  const campaign = {feed:'cq_cut_feed',pass:'cq_cut_pass',press:'cq_cut_press',meter:'cq_cut_meter'};
  const via = new URL(location.href).searchParams.get('via');
  if (Object.hasOwn(campaign,via)) {
    for (const a of cut.querySelectorAll('.stores a')) a.href=a.href.replace('cq_cut_room',campaign[via]);
  }
  let run = 0;
  function reset(){
    run++;
    for (const b of votes) b.removeAttribute('aria-pressed');
    id('cut-verdict').textContent = message.textContent = '';
    proof.open = id('cut-clues').open = false;
    text.value = '';
    text.hidden = true;
  }
  function openCut(){
    if (location.hash !== '#catch-the-cut') return;
    cut.open = true;
    prompt.focus({preventScroll:true});
    cut.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',openCut);
  id('cut-finish').addEventListener('click',e=>{
    if (e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0) return;
    const film = id('video').querySelector('video');
    if (film) film.pause();
    if (location.hash === '#catch-the-cut') openCut();
  });
  id('again').addEventListener('click',()=>{reset();cut.open=false});
  votes.forEach(b=>b.addEventListener('click',()=>{
    votes.forEach(v=>v.setAttribute('aria-pressed',String(v===b)));
    id('cut-verdict').textContent = b.dataset.guess === 'two'
      ? 'Two circuits. You caught the cut!' : 'The numbers give the edit away. These are two different circuits.';
    proof.open = true;
    id('cut-result').scrollIntoView({block:'nearest'});
  }));
  id('cut-vote').hidden = false;
  id('cut-reset').hidden = false;
  id('cut-reset').onclick = () => {
    reset();question.focus({preventScroll:true});question.scrollIntoView({block:'start'});
  };
  id('cut-pass').hidden = false;
  id('cut-pass').onclick = async () => {
    const token=run;
    const copy='Watch this 15-second Circuit Quest Short once. One person gets the resistor, the other gets the meter. Could both readings belong to one 5 V LED circuit?';
    text.hidden = true;message.textContent = '';
    if(navigator.share){
      try {await navigator.share({title:'Catch the cut',text:copy,url});return}
      catch(e){if (e.name==='AbortError'||token!==run) return}
    }
    try{
      await navigator.clipboard.writeText(copy+' '+url);
      if(token===run)message.textContent='Challenge copied. The answer stays hidden.';
    }catch{
      if(token!==run)return;
      text.hidden=false;text.value=copy+' '+url;text.focus();text.select();
      message.textContent='Copy the question and link to share.';
    }
  };
  openCut();
})();
