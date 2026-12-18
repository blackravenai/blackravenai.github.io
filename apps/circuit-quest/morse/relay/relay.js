(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const dictionary = {
    A:".-", B:"-...", C:"-.-.", D:"-..", E:".", F:"..-.", G:"--.", H:"....", I:"..",
    J:".---", K:"-.-", L:".-..", M:"--", N:"-.", O:"---", P:".--.", Q:"--.-",
    R:".-.", S:"...", T:"-", U:"..-", V:"...-", W:".--", X:"-..-", Y:"-.--", Z:"--.."
  };
  const letters = Object.keys(dictionary);
  const pairs = letters.flatMap(a => letters.map(b => a+b));
  const url = "https://www.blackravenai.com/apps/circuit-quest/morse/relay/";
  const index = text => String(pairs.indexOf(text)+1).padStart(3,"0");
  const challenge = text => url+"#note="+index(text);
  const blink = text => "../#flash="+index(text);
  const marks = text => [...text].map(ch => dictionary[ch]);
  const symbols = s => s.replaceAll(".","·").replaceAll("-","−");
  const spell = s => [...s].map(x => x === "." ? "dot" : "dash").join(" ");
  const say = text => marks(text).map(spell).join(", pause, ");
  function pattern(id,text) {
    const box = get(id);
    box.replaceChildren();
    box.setAttribute("aria-label",say(text));
    for (const part of marks(text)) {
      const span = document.createElement("span");
      span.textContent = symbols(part);
      box.append(span);
    }
  }

  // Short/long tones and inner/letter gaps use the 1:3 International Morse ratio.
  function rhythm(text) {
    let units=0;
    const notes=[];
    marks(text).forEach((letter,l) => {
      if (l) units+=3;
      [...letter].forEach((mark,m) => {
        if (m) units++;
        const length=mark === "-" ? 3 : 1;
        notes.push([units,length]); units+=length;
      });
    });
    return {units,notes};
  }
  function wave(text) {
    const rate=16000, beat=3840, start=4000, end=7200, fade=128;
    const {units,notes}=rhythm(text);
    const size=(start+units*beat+end)*2;
    const raw=new ArrayBuffer(44+size), data=new DataView(raw);
    const str=(offset,name)=>[...name].forEach((ch,i)=>data.setUint8(offset+i,ch.charCodeAt(0)));
    const u32=(o,v)=>data.setUint32(o,v,true),u16=(o,v)=>data.setUint16(o,v,true);
    str(0,"RIFF"); u32(4,size+36); str(8,"WAVE"); str(12,"fmt "); u32(16,16);
    u16(20,1); u16(22,1); u32(24,rate); u32(28,rate*2); u16(32,2); u16(34,16);
    str(36,"data"); u32(40,size);
    for (const [offset,length] of notes) {
      const n=length*beat;
      for (let i=0;i<n;i++) {
        const f=Math.min(1,i/fade,(n-1-i)/fade);
        data.setInt16(44+2*(start+offset*beat+i),Math.round(4000*f*Math.sin(2*Math.PI*580*i/rate)),true);
      }
    }
    return raw;
  }
  const urls=new Map();
  function loadSound(id,save,text) {
    const audio=get(id),button=get(save);
    audio.pause();
    button.hidden=true;
    audio.removeAttribute("src");
    if (urls.has(id)) URL.revokeObjectURL(urls.get(id));
    urls.delete(id);
    try {
      const blob=new Blob([wave(text)],{type:"audio/wav"});
      const src=URL.createObjectURL(blob);
      urls.set(id,src);
      audio.src=button.href=src;
      audio.hidden=button.hidden=false;
    } catch {
      audio.hidden=true;
      if (id==="listen") get("audioHelp").textContent="Audio unavailable. Use the dots and dashes to play.";
    }
  }
  get("listen").onplay=()=>get("preview").pause();
  get("preview").onplay=()=>get("listen").pause();
  get("listen").onerror=()=>{get("audioHelp").textContent="Can’t play audio here? Try the dots and dashes.";};

  // A UTC day selects a fixed set and ordering, independent of the player or device.
  function groups(signature) {
    const map=new Map();
    for (const pair of pairs) {
      const k=signature(marks(pair));
      if (!map.has(k)) map.set(k,[]);
      map.get(k).push(pair);
    }
    return [...map.values()].filter(g=>g.length>=3);
  }
  const order=pairs.filter(t=>t[0]!==t[1]);
  const twins=groups(([a,b])=>a.length+"/"+b.length+"/"+(a+b).split("-").length)
    .filter(g=>marks(g[0]).every(x=>x.length>=2));
  const gaps=groups(([a,b])=>a+b);
  function generator(seed) {
    let n=seed>>>0;
    return max => { n=(Math.imul(n,1664525)+1013904223)>>>0; return Math.floor(n/4294967296*max); };
  }
  function shuffle(set,rand) {
    const out=set.slice();
    for(let i=out.length-1;i>0;i--){
      const j=rand(i+1);
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function daily(day) {
    const rand=generator(Math.imul(day,2654435761));
    const last=shuffle(gaps[(day*31)%gaps.length],rand).slice(0,3);
    let offset=(day*137)%order.length;
    const collides=word=>last.includes(word)||last.includes(word[1]+word[0]);
    while(collides(order[offset]))offset=(offset+1)%order.length;
    const a=order[offset];
    const first=[a,a[1]+a[0]];
    const pool=twins.filter(g=>g.filter(p=>!first.includes(p)&&!last.includes(p)).length>=3);
    const second=shuffle(pool[rand(pool.length)].filter(p=>!first.includes(p)&&!last.includes(p)),rand).slice(0,3);
    return [
      {text:first[rand(2)],options:shuffle(first,rand),tip:"Same two letters. Which comes first?"},
      {text:second[rand(3)],options:second,tip:"Same number of dots and dashes. Listen for the order."},
      {text:last[rand(3)],options:last,tip:"The dots and dashes are identical. Where is the long pause?"}
    ];
  }
  function custom(text) {
    const rand=generator(Number(index(text))*31337);
    const count=marks(text).join("").length;
    const others=pairs.filter(p=>p!==text && marks(p).join("").length===count);
    return [{text,options:shuffle([text,...shuffle(others,rand).slice(0,2)],rand),tip:"The long pause separates the two letters."}];
  }
  let day,stamp,personal,rounds,at,answers,roundLink;
  const utc=()=>Math.floor(Date.now()/86400000);
  const write=(id,text)=>{get(id).textContent=text;};
  get("reply").addEventListener("toggle",()=>{
    if (!get("reply").open) get("preview").pause();
  });
  function start(focus) {
    get("preview").pause();
    const code=/^#note=([0-9]{3})$/.exec(location.hash);
    personal=code ? pairs[Number(code[1])-1] : null;
    get("invalid").hidden=!!personal || !location.hash.startsWith("#note");
    day=utc();
    stamp=new Date(day*86400000).toISOString().slice(0,10);
    rounds=personal ? custom(personal) : daily(day);
    at=0; answers=[];
    roundLink=personal ? challenge(personal) : url;
    write("date",personal ? "Partner message · Two letters" : stamp+" · New puzzle at 00:00 UTC");
    write("lead",personal ? "A friend sent two letters. Can you get them in one listen?" :
      "Three signals. Two letters each. In the last round, the only clue is the pause.");
    get("receiver").hidden=false;
    get("reply").open=false;
    get("today").hidden=!personal;
    render(focus);
  }
  function updateDay() {
    if (!personal && utc()!==day) { start(false); return true; }
    return false;
  }
  function showPattern(show) {
    get("signal").hidden=!show;
    get("see").setAttribute("aria-expanded",String(show));
    write("see",show ? "Hide dots and dashes" : "Show dots and dashes");
  }
  function render(focus) {
    const round=rounds[at];
    write("stage",personal ? "Incoming signal" : "Signal "+(at+1)+" / 3");
    write("tip",round.tip);
    write("duration",(rhythm(round.text).units*.24+.70).toFixed(2)+" s");
    write("audioHelp","Start at a low volume. Or read the signal below with sound off.");
    write("roundStatus","");
    write("copyRound",personal?"Copy puzzle link":"Copy daily game link");
    get("roundText").hidden=true;
    get("wav").download=personal?"morse-note.wav":"morse-"+stamp+"-"+(at+1)+".wav";
    loadSound("listen","wav",round.text);
    showPattern(false);
    pattern("signal",round.text);
    get("cheat").open=false;
    get("bridge").hidden=get("outcome").hidden=get("feedback").hidden=true;
    get("choices").replaceChildren();
    get("choices").classList.toggle("two",round.options.length===2);
    for(const option of round.options){
      const b=document.createElement("button");
      b.textContent=option;
      b.onclick=()=>check(option,b);
      get("choices").append(b);
    }
    if (focus) get("listen").hidden ? get("see").focus() : get("listen").focus();
  }
  function check(option,button) {
    if(updateDay() || answers.length!==at) return;
    const text=rounds[at].text;
    const correct=option===text;
    answers.push(correct);
    get("listen").pause();
    get("cheat").open=false;
    for(const b of get("choices").children){
      b.disabled=true;
      b.classList.toggle("choice",b===button);
      b.classList.toggle("right",b.textContent===text);
    }
    showPattern(true);
    get("feedback").hidden=false;
    write("verdict",correct ? "Yes · "+text : "It was "+text);
    const clue=marks(text).map((part,i)=>text[i]+" is "+spell(part)).join(". ")+".";
    write("proof",clue+(!personal&&at===2?" The longer gap comes after mark "+dictionary[text[0]].length+".":""));
    const final=at+1===rounds.length;
    get("next").hidden=final;
    get("outcome").hidden=get("bridge").hidden=!final;
    if(final){
      const score=answers.filter(Boolean).length;
      write("total",personal?"Your turn to send":score+" / 3 · "+(score===3?"Perfect copy!":"Signal received"));
      write("summary",personal?"Make a new puzzle below or try today’s three signals.":
        "Order, pattern, pause · "+answers.map(x=>x?"✓":"×").join("  ")+" · New set at midnight UTC.");
      write("copyRound",personal?"Copy puzzle link":"Copy score without answers");
      write("signalLetters",text);
      get("build").href=blink(text);
    }
    get("verdict").focus();
  }
  get("next").onclick=()=>{
    if(updateDay() || answers.length!==at+1 || at+1>=rounds.length)return;
    at++; render(true);
  };
  get("see").onclick=()=>showPattern(get("signal").hidden);
  function invite(link) {return "I sent two letters in Morse. Can you decode them in one listen?\n"+link;}
  async function copy(msg,status,field) {
    const manual=get(field);
    manual.hidden=true;
    try {
      await navigator.clipboard.writeText(msg);
      write(status,"Copied without the answer.");
    } catch {
      manual.value=msg;manual.hidden=false;manual.select();
      write(status,"Select and copy the text below.");
    }
  }
  get("copyRound").onclick=()=>{
    if(updateDay())return;
    const msg=personal?invite(roundLink):"Morse Relay · "+stamp+
      (answers.length===3?" · "+answers.filter(Boolean).length+"/3 "+answers.map(x=>x?"🟩":"⬛").join(""):"")+
      "\nIn the last round only the pause changes. Can you catch it? New game at 00:00 UTC.\n"+roundLink;
    copy(msg,"roundStatus","roundText");
  };

  const selectors=[get("one"),get("two")];
  for(const letter of letters) {
    selectors.forEach(s=>s.add(new Option(letter,letter)));
    const row=document.createElement("div"), code=document.createElement("span");
    code.textContent=symbols(dictionary[letter]);
    code.setAttribute("aria-label",spell(dictionary[letter]));
    row.append(letter,code);
    get("keyList").append(row);
  }
  const outgoing=()=>selectors.map(s=>s.value).join("");
  function compose() {
    const text=outgoing();
    if(!/^[A-Z]{2}$/.test(text))return;
    write("outStatus","");
    get("outText").hidden=true;
    get("test").href=challenge(text);
    get("light").href=blink(text);
    pattern("outMarks",text);
    loadSound("preview","save",text);
  }
  selectors.forEach((s,i)=>{s.value="HI"[i];s.onchange=compose;});
  get("copy").onclick=()=>copy(invite(challenge(outgoing())),"outStatus","outText");
  get("share").hidden=typeof navigator.share!=="function";
  get("share").onclick=async()=>{
    const text=outgoing();
    try {await navigator.share({title:"Morse Relay",text:"I sent two letters. Can you decode them in one listen?",url:challenge(text)});}
    catch(e){if(e.name!=="AbortError")write("outStatus","Use Copy link to send your puzzle.");}
  };
  get("test").onclick=e=>{
    if (get("test").href===location.href) { e.preventDefault(); start(true); }
  };
  get("sendReply").onclick=e=>{
    e.preventDefault();
    get("reply").open=true;
    selectors[0].focus();
  };
  compose();
  get("reply").hidden=false;
  start(false);
  window.addEventListener("hashchange",()=>start(true));
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){get("listen").pause();get("preview").pause();}
    else updateDay();
  });
  setInterval(updateDay,30000);
})();
