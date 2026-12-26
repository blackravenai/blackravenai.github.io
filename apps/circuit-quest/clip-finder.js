(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const picker = get("clips");
  const input = get("clip-query");
  const controls = picker.querySelector(".clip-filters");
  const filters = [...controls.querySelectorAll("button")];
  const cards = [...get("clip-list").querySelectorAll("a[data-clip]")];
  const count = picker.querySelector(".clip-count");
  const match = get("clip-match"), replay = get("clip-replay");
  const reset = get("clip-reset"), send = get("clip-send");
  const manual = get("clip-manual"), status = get("clip-status");
  const stores = [...match.querySelectorAll("[data-store]")].map(link => [link,link.href]);
  const shareBase = "https://www.blackravenai.com/apps/circuit-quest/#clips/";
  const wordMap = {one:1,two:2,three:3,four:4,five:5,six:6,hundred:100,
    pressed:"press",presses:"press",taps:"tap",tapping:"tap",beeps:"beep",
    clicks:"click",clicking:"click",points:"point",motors:"motor",holes:"hole",stars:"star",
    lights:"light",leds:"led",robots:"robot",notes:"note",bulbs:"bulb",cookies:"cookie"};
  const skip = new Set("a an the for me in on my at has is to get are of this can you i did do does it with why which how that circuit quest shorts video clip".split(" "));
  function words(s) {
    return (s.toLowerCase().replace(/\s*\|\s*(circuit quest|breadboard basics)$/,"").match(/[a-z0-9]+/g)||[]).filter(t=>!skip.has(t))
      .map(t=>Object.prototype.hasOwnProperty.call(wordMap,t)?String(wordMap[t]):t);
  }
  const index = cards.map(card=>{
    const title = card.querySelector("strong").textContent;
    const hints = [title, ...(card.dataset.hints||"").split("|")].map(words);
    const terms = new Set([...hints.flat(),...words(card.querySelector("span").textContent)]);
    return {card,title,hints,terms};
  });
  let current, revision=0;
  function search(s) {
    const query = words(s);
    if (!query.length) return [];
    const exact = index.filter(item=>item.hints.some(list=>list.join(" ")===query.join(" ")));
    if (exact.length) return exact;
    return index.filter(({terms})=>query.every(word=>terms.has(word) ||
      (word.length>=3 && [...terms].some(t=>t.startsWith(word)))));
  }
  function draw(rows,view,friend=false) {
    revision++;
    const selected = new Set(rows);
    for(const item of index)item.card.hidden = !selected.has(item);
    filters.forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.view===view)));
    const looking = view==="find";
    controls.hidden = looking;
    get("clip-suggestions").hidden = looking;
    reset.hidden = !looking;
    current = looking && rows.length===1 ? rows[0] : null;
    match.hidden = !current;
    get("clip-list").classList.toggle("single",!!current);
    count.textContent = !rows.length ? "No match yet. Try buzzer, cookie or robot." :
      current ? "1 challenge · "+current.title : rows.length+" of "+cards.length+" challenges";
    manual.hidden = true;
    manual.value = "";
    status.textContent = "";
    replay.hidden=true;
    replay.removeAttribute("href");
    if(!current)return;
    const id=current.card.dataset.replay;
    if(id && /^[A-Za-z0-9_-]{11}$/.test(id)){
      replay.href="https://www.youtube.com/shorts/"+id;
      replay.hidden=false;
    }
    for(const [link,original] of stores)link.href=friend ?
      original.replace("cq_clip_find","cq_clip_friend") : original;
  }
  function choose(view) {
    input.value="";
    draw(index.filter(({card})=>view==="all" ||
      (view==="pick"?card.hasAttribute("data-pick"):card.dataset.topic===view)),view);
  }
  function find(){
    if(!input.value.trim())choose("pick");
    else draw(search(input.value),"find");
  }
  function select(item,friend) {
    input.value=item.title;
    draw([item],"find",friend);
  }
  input.addEventListener("input",find);
  input.addEventListener("keydown",e=>{
    if(e.key==="Escape"){e.preventDefault();choose("pick");}
    if(e.key==="Enter" && !e.isComposing && current){e.preventDefault();current.card.focus();}
  });
  reset.onclick=()=>{choose("pick");input.focus();};
  for(const button of filters)button.onclick=()=>choose(button.dataset.view);
  for(const button of get("clip-suggestions").querySelectorAll("button")){
    button.onclick=()=>{
      const item=index.find(x=>x.card.dataset.clip===button.dataset.choice);
      if(item){select(item,false);item.card.focus();}
    };
  }
  send.textContent=typeof navigator.share==="function"?"Share challenge":"Copy challenge link";
  send.onclick=async()=>{
    if(!current)return;
    // Only allow the challenge's fixed key in a shared link, never the query.
    const url=shareBase+current.card.dataset.clip, seq=revision;
    const title=current.title+" · Circuit Quest";
    if(typeof navigator.share==="function"){
      try{await navigator.share({title,text:title+" · Your turn!",url});return;}
      catch(err){if(err.name==="AbortError" || seq!==revision)return;}
    }
    try{
      await navigator.clipboard.writeText(url);
      if(seq===revision)status.textContent="Challenge link copied.";
    }catch{
      if(seq!==revision)return;
      manual.value=url;
      manual.hidden=false;
      manual.select();
      status.textContent="Copy the selected link.";
    }
  };
  function openLink(){
    const hash=location.hash;
    if(hash==="#clips"){picker.open=true;choose("pick");return;}
    if(!hash.startsWith("#clips/"))return;
    const item=index.find(x=>"#clips/"+x.card.dataset.clip===hash);
    picker.open=true;
    if(item)select(item,true);
    else choose("pick");
    picker.scrollIntoView({block:"start"});
  }
  get("clip-search").hidden=false;
  choose("pick");
  openLink();
  window.addEventListener("hashchange",openLink);
})();
