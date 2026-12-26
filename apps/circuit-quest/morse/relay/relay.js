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
  // The score, puzzle links and project stay independent of the optional edit.
  const edit=get("beatEdit"), picks=[get("beatOriginal"),...get("cutOptions").children];
  const tracks=["listen","preview","duet"].map(get);
  let sample=null;
  function quietEdit(){
    if(sample) sample.pause();
    sample=null;
  }
  function playEdit(index){
    quietEdit();
    for(const track of tracks)track.pause();
    picks.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
    const gaps=[600,600,800];
    if(index)gaps[index-1]-=200;
    get("cutResult").textContent=!index?"Original · Listen for the extra space.":
      index===3?"In time! The last gap was 800 ms. Now every tap starts 600 ms after the last.":
      "Your gaps are "+gaps.join(", ")+" ms. One gap got too short. Try another cut.";
    if(index===3)get("cutWin").hidden=false;
    get("cutMuted").hidden=true;
    try{
      const sound=sample=new Audio("beat-"+index+".wav");
      const fallback=()=>{if(sound===sample)get("cutMuted").hidden=false;};
      sound.onerror=fallback;
      sound.play()?.catch(fallback);
    }catch{get("cutMuted").hidden=false;}
  }
  picks.forEach((button,i)=>{button.onclick=()=>playEdit(i);});
  tracks.forEach(track=>track.addEventListener("play",quietEdit));
  edit.ontoggle=()=>{if(!edit.open)quietEdit();};
  get("outcome").addEventListener("relayscore",()=>{edit.hidden=false;});
  get("outcome").addEventListener("relayreset",()=>{
    quietEdit();
    edit.hidden=get("cutWin").hidden=get("cutMuted").hidden=true;
    edit.open=get("beatMap").open=false;
    get("cutResult").textContent="";
    picks.forEach(b=>b.setAttribute("aria-pressed","false"));
  });
  window.addEventListener("pagehide",quietEdit);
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
  // The complete Signal Light template is public and bundled with the game.
  // Build it locally so a copy tap retains the browser's user gesture.
  let transfer, projectText, download, qrSet, version=0;
  const ledPage = text => url+"#led="+index(text);
  const storeButtons = [...get("bridge").querySelectorAll(".pair a")].map(a=>[a,a.href]);
  const robotLink=url+"?play=hi";
  const robotMode=()=>location.search==="?play=hi" && !location.hash;
  function storeGroup(receiving) {
    if (receiving) return "cq_relay_transfer";
    if (personal && location.search==="?via=room") return "cq_relay_room";
    if (robotMode()) return "cq_relay_hi";
    // The directory might add its documented tags. Only classify a known
    // origin or a precise pair of public tags if the referrer was stripped.
    let origin="";
    try { origin=new URL(document.referrer).origin; } catch {}
    // Only the two verified outbound links or the directory origin itself.
    // The LED transfer, daily score and friend links never carry referral tags.
    if (origin==="https://arcadeindex.io" || (!document.referrer && (
      location.search==="?utm_source=arcadeindex&utm_medium=referral&utm_campaign=game_zsszwf&utm_content=play_external" ||
      location.search==="?utm_source=arcadeindex&utm_medium=referral&utm_campaign=game_zsszwf&utm_content=source_attribution"
    ))) return "cq_relay_arcade";
    if (origin==="https://bestdaily.games" || (!document.referrer &&
      location.search==="?utm_source=bestdaily.games&utm_medium=referral")) return "cq_relay_bdg";
    if (origin==="https://www.alldle.net" || origin==="https://alldle.net") return "cq_relay_alldle";
    if (origin==="https://play.logicers.com") return "cq_relay_logic";
    if (origin==="https://guilyx.github.io") return "cq_relay_gdm";
    // WordleWeb uses an explicit source tag. Do not count unrelated GitHub links.
    if ((!document.referrer || origin==="https://github.com") &&
        location.search==="?utm_source=wordleweb") return "cq_relay_ww";
    return "cq_morse_relay";
  }
  function prepareLED(text) {
    const project=JSON.parse(get("baseFile").textContent);
    const b=project.build, data=rhythm(text);
    b.name=text+" Signal Light";
    b.summary="In Test, choose My code and run the simulation. Watch the LED spell "+text+". "+say(text)+".";
    const setup=b.code.split("void loop()")[0].replace("CQ Signal Light",b.name)
      .replaceAll("BEAT = 250","BEAT = 240").replace("from 250 to 400","from 240 to 400");
    const steps=data.notes.map(([start,length],i)=>{
      const gap=(data.notes[i+1]?.[0] ?? data.units+7)-start-length;
      return "    flash("+length+", "+gap+");";
    });
    b.code=[setup+"void loop() {","  while (true) {",...steps,"  }","}"].join("\n");
    return JSON.stringify(project,null,2)+"\n";
  }
  function clearProject(){
    version++;
    if(download)URL.revokeObjectURL(download);
    projectText=download=null;
    get("saveFile").hidden=true;
    get("saveFile").removeAttribute("href");
    get("copyFile").disabled=false;
    get("projectManual").hidden=true;
    get("projectManual").value="";
    write("projectStatus","");
    get("take").open=false;
    get("qr").hidden=true;
    get("qr").removeAttribute("src");
    write("qrStatus","");
  }
  // Use the same unit lengths as the exported sketch. This diagram never flashes.
  function drawSignal(text){
    const strip=get("timing");
    const {units,notes}=rhythm(text);
    strip.replaceChildren();
    strip.setAttribute("aria-label",say(text)+". The LED is dark for 720 milliseconds between letters.");
    const split=marks(text)[0].length;
    notes.forEach(([start,length],i)=>{
      const bar=document.createElement("i");
      bar.style.width=(100*length/units)+"%";
      bar.style.left=(100*start/units)+"%";
      bar.className=i<split?"first":"second";
      strip.append(bar);
    });
    write("timingText",text[0]+" · "+symbols(marks(text)[0])+"    /    720 ms dark    /    "+text[1]+" · "+symbols(marks(text)[1]));
    write("toLED","Make "+text+" blink on an LED →");
  }
  get("toLED").onclick=()=>{
    get("bridge").focus({preventScroll:true});
    get("bridge").scrollIntoView({block:"start"});
  };
  function showProject(text,receiving) {
    drawSignal(text);
    clearProject();
    get("bridge").hidden=false;
    write("signalLetters",text);
    write("copyFile","Copy "+text+" build");
    get("build").href=blink(text);
    get("returnDaily").hidden=!receiving;
    get("take").hidden=receiving;
    get("phoneLink").href=ledPage(text);
    const group=storeGroup(receiving);
    for(const [a,base] of storeButtons)a.href=base.replace("cq_morse_relay",group);
    projectText=prepareLED(text);
    try {
      download=URL.createObjectURL(new Blob([projectText],{type:"application/json"}));
      get("saveFile").href=download;
      get("saveFile").download=text.toLowerCase()+"-signal-light.ohm.json";
      get("saveFile").hidden=false;
    } catch { /* The clipboard and text fallback also work without object URLs. */ }
  }
  get("copyFile").onclick=async()=>{
    if(!projectText)return;
    const id=version, data=projectText;
    const btn=get("copyFile");
    btn.disabled=true;
    get("projectManual").hidden=true;
    try {
      await navigator.clipboard.writeText(data);
      if(id===version)write("projectStatus","Build copied. Paste it in Bench → Import (Workbench in the sidebar).");
    } catch {
      if(id!==version)return;
      const box=get("projectManual");
      box.value=data;box.hidden=false;box.focus();box.select();
      write("projectStatus","Copy the selected build below. Paste it in Bench → Import (Workbench in the sidebar).");
    } finally {
      if(id===version)btn.disabled=false;
    }
  };
  // All 676 printable QR grids travel in a single, fixed file. The server
  // receives no choice, letters or scores. Each code includes a 4-cell border.
  function transferQR(s) {
    const bits=atob(s);
    if(bits.length!==172)throw Error("Invalid grid");
    let d="";
    for(let i=0;i<1369;i++)if(bits.charCodeAt(i>>3)&(1<<(i%8))){
      d+="M"+(4+i%37)+" "+(4+Math.floor(i/37))+"h1v1h-1z";
    }
    return "data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="225" height="225" viewBox="0 0 45 45" shape-rendering="crispEdges"><rect width="45" height="45" fill="white"/><path d="'+d+'"/></svg>');
  }
  get("take").ontoggle=async()=>{
    const id=version;
    if(!get("take").open || get("take").hidden || !projectText || !get("qr").hidden)return;
    write("qrStatus","Preparing code…");
    try {
      if(!qrSet) {
        const req=await fetch("transfer.json",{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
        if(!req.ok)throw Error("Unavailable");
        const data=await req.json();
        if(!Array.isArray(data)||data.length!==676)throw Error("Incomplete file");
        qrSet=data;
      }
      if(id!==version || !get("take").open)return;
      const text=get("signalLetters").textContent;
      const img=get("qr");
      img.src=transferQR(qrSet[pairs.indexOf(text)]);
      img.alt="Open the "+text+" Signal Light project on your phone";
      img.hidden=false;
      write("qrStatus","");
    } catch {
      if(id===version)write("qrStatus","Code unavailable. Use the project link below.");
    }
  };
  function robotRound(){
    get("receiver").hidden=get("reply").hidden=get("rules").hidden=true;
    get("bridge").hidden=get("robotAnswer").hidden=get("robotText").hidden=true;
    get("silent").open=false;
    write("date","Morse Relay · One round");
    write("lead","Six beeps each. One robot said HI. The other got the letters backwards.");
    document.querySelector("h1").innerHTML='Which robot said <em>HI?</em>';
    write("robotStatus","");
    const sound=get("duet");
    sound.src="two-robots.wav";
    const buttons=[get("robotA"),get("robotB")];
    buttons.forEach((button,i)=>{
      button.disabled=false;
      button.className="";
      button.onclick=()=>{
        sound.pause();
        for(const b of buttons)b.disabled=true;
        button.classList.add("guess");
        buttons[1].classList.add("yes");
        write("robotVerdict",i===1?"Right! B said HI.":"A said IH. B said HI.");
        get("robotAnswer").hidden=false;
        showProject("HI",false);
        write("intro","Watch four flashes, a pause, then two flashes on a virtual breadboard. No parts needed.");
        get("robotVerdict").focus();
      };
    });
    get("robotLED").onclick=get("toLED").onclick;
    get("copyRobot").onclick=()=>copy("Two robots. Six beeps each. Which one said HI? Pick A or B.\n"+robotLink,"robotStatus","robotText");
  }
  function start(focus) {
    get("outcome").dispatchEvent(new Event("relayreset"));
    clearProject();
    get("listen").pause();
    const match=/^#led=([0-9]{3})$/.exec(location.hash);
    transfer=match ? pairs[Number(match[1])-1] : null;
    get("rules").hidden=!!transfer;
    get("rules").open=location.hash==="#rules";
    get("preview").pause();
    const code=/^#note=([0-9]{3})$/.exec(location.hash);
    personal=code ? pairs[Number(code[1])-1] : null;
    get("invalid").hidden=!!(transfer||personal) || !/^#(note|led)/.test(location.hash);
    day=utc();
    stamp=new Date(day*86400000).toISOString().slice(0,10);
    get("duet").pause();
    get("robots").hidden=!robotMode();
    get("tryRobot").hidden=robotMode();
    get("robotSheet").hidden=!!transfer;
    get("reply").hidden=false;
    if(robotMode()){robotRound();return;}
    document.querySelector("h1").innerHTML='Morse <em>Relay</em>';
    rounds=personal ? custom(personal) : daily(day);
    at=0; answers=[];
    roundLink=personal ? challenge(personal) : url;
    write("date",personal ? "Partner message · Two letters" : stamp+" · New puzzle at 00:00 UTC");
    write("lead",personal ? "A friend sent two letters. Can you get them in one listen?" :
      "Three signals. Two letters each. In the last round, the only clue is the pause.");
    if(personal && location.search==="?via=room"){
      write("date","Morse Relay · Group round");
      write("lead","Listen here or follow the host. Tap the two letters you heard. Your answer stays on this device.");
    }
    get("receiver").hidden=false;
    get("reply").open=false;
    get("today").hidden=!personal;
    if(transfer){
      get("receiver").hidden=true;
      write("date","Signal Light · Two-letter project");
      write("lead","Your project is ready. Copy it here, then open Circuit Quest to make it blink.");
      showProject(transfer,true);
      write("intro","Run your two-letter pattern on a virtual breadboard. No parts needed.");
      if(focus)get("copyFile").focus();
      return;
    }
    render(focus);
  }
  function updateDay() {
    if (!robotMode() && !transfer && !personal && utc()!==day) { start(false); return true; }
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
      write("intro","Make this two-letter pattern blink on a virtual breadboard. No parts needed.");
      showProject(text,false);
      if (!personal) get("outcome").dispatchEvent(new CustomEvent("relayscore", {
        detail:{day:stamp, marks:answers.slice()}
      }));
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
  // A shared signal uses the same deterministic choices as the personal link.
  // Fetch the whole set on demand so no letters or votes reach a server.
  const room=get("room"), grids=new Map();
  let round, ticket=0, showingBuild=false;
  async function roomCode(build){
    const text=round.text, active=++ticket, img=get("roomCode");
    showingBuild=build;
    img.hidden=true;
    img.removeAttribute("src");
    img.alt=build?"Scan for the Signal Light project":"Scan for this Morse puzzle";
    get("roomLink").href=build?ledPage(text):url+"?via=room#note="+index(text);
    write("roomLink",build?"Open the LED project ↗":"Open the puzzle ↗");
    write("roomPrompt",build?"Make it blink":"Scan to guess");
    write("roomGuide",build?"Copy this signal into Circuit Quest to run it on a virtual LED.":"Play on your phone. Guesses stay on each device.");
    write("roomSwap",build?"Show puzzle code":"Show LED project code");
    write("roomStatus","Preparing code…");
    const path=build?"transfer.json":"room.json";
    try{
      if(!grids.has(path)){
        const req=await fetch(path,{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer"});
        if(!req.ok)throw Error("Unavailable");
        const data=await req.json();
        if(!Array.isArray(data)||data.length!==676)throw Error("Missing codes");
        grids.set(path,data);
      }
      if(active!==ticket||!room.open)return;
      img.src=transferQR(grids.get(path)[pairs.indexOf(text)]);
      img.hidden=false;
      write("roomStatus","");
    }catch{
      if(active===ticket && room.open)write("roomStatus","Code unavailable. Use the link below.");
    }
  }
  function hint(show){
    get("roomMarks").hidden=!show;
    get("roomHint").setAttribute("aria-expanded",String(show));
    write("roomHint",show?"Hide dots and dashes":"Show dots and dashes");
  }
  function openRoom(text){
    if(!pairs.includes(text))return;
    quietEdit();
    tracks.forEach(t=>t.pause());
    round=custom(text)[0];
    loadSound("roomAudio","roomWave",text);
    pattern("roomMarks",text);
    hint(get("roomAudio").hidden);
    const ballot=get("ballot");
    ballot.replaceChildren();
    round.options.forEach((pair,i)=>{
      const card=document.createElement("div"), name=document.createElement("b"), key=document.createElement("span");
      name.textContent=pair;
      key.setAttribute("aria-label",say(pair));
      const parts=marks(pair);
      key.append(symbols(parts[0])," ");
      const last=document.createElement("i");
      last.style.fontStyle="normal";
      last.textContent=symbols(parts[1]);
      key.append(last);
      card.append(String(i+1),name,key);
      ballot.append(card);
    });
    write("roomVerdict","Vote with one, two or three fingers. Then reveal the answer.");
    get("roomReveal").hidden=false;
    get("roomSwap").hidden=true;
    if(!room.open)room.showModal();
    room.scrollTop=0;
    roomCode(false);
  }
  function randomRoom(){
    const pool=pairs.filter(pair=>pair!==round?.text);
    openRoom(pool[Math.floor(Math.random()*pool.length)]);
  }
  get("roomHint").onclick=()=>hint(get("roomMarks").hidden);
  get("roomReveal").onclick=()=>{
    const i=round.options.indexOf(round.text);
    get("ballot").children[i].classList.add("right");
    write("roomVerdict","Choice "+(i+1)+" · "+round.text+". "+say(round.text)+".");
    get("roomReveal").hidden=true;
    get("roomSwap").hidden=false;
    get("roomSwap").focus({preventScroll:true});
  };
  get("roomSwap").onclick=()=>roomCode(!showingBuild);
  get("leaveRoom").onclick=()=>room.close();
  room.onclose=()=>{if(!room.open){ticket++;get("roomAudio").pause();}};
  get("roomNext").onclick=randomRoom;
  get("hostRoom").onclick=randomRoom;
  get("showRoom").onclick=()=>openRoom(outgoing());
  compose();
  get("reply").hidden=false;
  start(false);
  if(typeof room.showModal==="function"){
    get("hostRoom").hidden=get("showRoom").hidden=false;
    if(location.search==="?play=room" && !location.hash)randomRoom();
  }
  window.addEventListener("hashchange",()=>{
    if(room.open)room.close();
    if(location.hash==="#rules"&&!transfer&&!personal&&get("robots").hidden){get("rules").open=true;return;}
    start(true);
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){get("roomAudio").pause();quietEdit();get("duet").pause();get("listen").pause();get("preview").pause();}
    else updateDay();
  });
  setInterval(updateDay,30000);
})();
