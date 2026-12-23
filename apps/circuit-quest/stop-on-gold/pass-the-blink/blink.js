(() => {
  "use strict";
  const patterns=window.blinkPatterns;
  if(!patterns)return;
  const by=id=>document.getElementById(id);
  const base="https://www.blackravenai.com/apps/circuit-quest/stop-on-gold/pass-the-blink/";
  const incoming=()=>/^#run=([01]{3})$/.exec(location.hash)?.[1];
  let bits="",project=null;
  const versions={manual:0,manualBuild:0};
  const cards={"000":"nova","001":"pixel","010":"copper","011":"star","100":"comet","101":"orbit","110":"luna","111":"spark"};
  const hasCards=!!by("relay");
  const paperCode=Object.keys(cards).find(key=>location.search==="?paper="+cards[key]);
  const duelCode=Object.keys(cards).find(key=>location.search==="?duel="+cards[key]);
  const fromDeck=!!paperCode || !!duelCode;
  const mystery=hasCards && (location.search==="?tool=blocks" || fromDeck);
  const startCode=()=>{
    const code=incoming();
    if(code)return code;
    if(location.search==="?tool=one-block")return "111";
    if(mystery)return Object.keys(cards).find(b=>location.hash==="#card="+cards[b])||paperCode||duelCode||"110";
    return "101";
  };
  const roundURL=()=>base+(fromDeck?"?duel=":"?tool=blocks#card=")+cards[bits];
  let running=0,clock=0;
  function clearLights(){
    running++;
    clearTimeout(clock);
    by("lamps").removeAttribute("data-lit");
    by("solid").removeAttribute("aria-pressed");
    by("spaced").removeAttribute("aria-pressed");
  }
  function playRound(gaps){
    clearLights();
    const ticket=running,events=[];
    for(const b of bits){
      events.push([b,gaps?600:1000]);
      if(gaps)events.push(["",400]);
    }
    const status=by("relayStatus");
    status.textContent=gaps?"With gaps · Watch for three separate flashes.":"No gaps · Watch for a light that stays on.";
    by(gaps?"spaced":"solid").setAttribute("aria-pressed","true");
    const next=()=>{
      if(ticket!==running)return;
      if(!events.length){
        clearLights();
        status.textContent=gaps?"Which three digits did you see?":"Try Add gaps. Did the number of flashes change?";
        return;
      }
      const [lit,delay]=events.shift();
      by("lamps").dataset.lit=lit;
      clock=setTimeout(next,delay);
    };
    clock=setTimeout(next,400);
  }
  function unmask(){
    clearLights();
    by("game").classList.remove("masked");
    by("clue").hidden=true;
    Array.from(by("frames").children).forEach((box,i)=>box.setAttribute("aria-label","Flash "+(i+1)+", "+(bits[i]==="1"?"left":"right")+" light"));
    by("make").hidden=false;
    by("relayStatus").textContent="Each snapshot shows one beat. Compare it with your guess.";
  }
  function loadBlocks(){
    clearLights();
    const name=cards[bits],file=base+"blocks/"+name+".sb3";
    const params=new URLSearchParams({project_url:file,project_title:"Pass the Blink - "+name});
    by("openBlocks").href="https://turbowarp.org/editor?"+params;
    by("saveBlocks").href=file;
    by("saveBlocks").download="Pass-the-Blink-"+name+".sb3";
    by("blocks").hidden=false;
    by("roundStatus").textContent="";
    if(!mystery)return;
    by("cardName").textContent="Mystery round · "+name;
    by("relayStatus").textContent="Watch the blue light. Then try the same message with gaps.";
    by("game").classList.add("masked");
    Array.from(by("frames").children).forEach((box,i)=>box.setAttribute("aria-label","Beat "+(i+1)));
    by("make").hidden=by("snapHelp").hidden=true;
    by("relay").hidden=by("clue").hidden=false;
    by("phone").open=fromDeck;
    by("blocks").open=!fromDeck;
    if(fromDeck){
      by("cardName").textContent="Secret message · "+name[0].toUpperCase()+name.slice(1);
      by("relayStatus").textContent="Play once, then add gaps. Can you see all three beats?";
    }
    by("share").textContent=fromDeck?"Copy for a partner":"Copy mystery link";
  }
  if(hasCards){
    versions.manualRound=0;
    by("solid").onclick=()=>playRound(false);
    by("spaced").onclick=()=>playRound(true);
    by("clue").onclick=()=>{unmask();by("frames").querySelector("input").focus({preventScroll:true});};
    by("passRound").onclick=()=>copy(roundURL(),"manualRound","roundStatus","Round copied. Your partner gets a name instead of the digits.");
    by("openLights").onclick=()=>{
      const phone=by("phone");
      phone.open=true;
      phone.querySelector("summary").focus({preventScroll:true});
      phone.scrollIntoView({block:"start"});
    };
    // An optional teacher extension. Only label store links on this exact route.
    if(location.search==="?tool=one-block"){
      document.querySelectorAll("#phone a[href]").forEach(a=>{
        a.href=a.href.replace("cq_pass_blink","cq_one_block");
      });
    }
    if(mystery){
      if(fromDeck){
        document.querySelector(".intro").textContent=paperCode
          ? "Cover the card. Can your partner read the same password in lights?"
          : "Three beats. Can you read them before you add the pauses?";
        by("make").querySelector("h2").textContent="Send the password back in color.";
        by("make").querySelector("p").textContent="Turn these three beats into a two-LED project. Can your partner tap it back?";
      }else{
        by("blocks").parentElement.prepend(by("blocks"));
      }
      const label=paperCode?"cq_blink_paper":duelCode?"cq_blink_duel":"cq_blink_blocks";
      document.querySelectorAll("#phone a[href]").forEach(a=>{a.href=a.href.replace("cq_pass_blink",label);});
      document.addEventListener("visibilitychange",()=>{
        if(document.hidden && by("relay").querySelector("[aria-pressed=true]")){
          clearLights();by("relayStatus").textContent="Playback stopped. Tap Play once to restart.";
        }
      });
      window.addEventListener("pagehide",clearLights);
    }
  }
  function picture(bit){
    const grid=document.createElement("div");
    grid.className="matrix";
    grid.setAttribute("role","img");
    grid.setAttribute("aria-label",bit==="1"?"Left light":"Right light");
    for(let i=0;i<25;i++){
      const dot=document.createElement("i");
      dot.className="dot"+(i===(bit==="1"?10:14)?" lit":"");
      grid.append(dot);
    }
    return grid;
  }
  function frame(bit,i){
    const group=document.createElement("fieldset");
    const direction=bit==="1"?"left":"right";
    const label=document.createElement("legend");
    label.textContent="0"+(i+1);
    group.setAttribute("aria-label","Flash "+(i+1)+", "+direction+" light");
    const guess=document.createElement("div");
    guess.className="guess";
    for(const digit of ["1","0"]){
      const radio=document.createElement("input"),caption=document.createElement("span"),wrap=document.createElement("label");
      radio.type="radio";
      radio.name="pos"+i;
      radio.value=caption.textContent=digit;
      radio.setAttribute("aria-label",digit);
      wrap.className="digit";
      wrap.append(radio,caption);
      guess.append(wrap);
    }
    group.append(label,picture(bit),guess);
    return group;
  }
  function download(id,body,mime,extension){
    const file=by(id);
    file.href="data:"+mime+";charset=utf-8,"+encodeURIComponent(body);
    file.download="PassTheBlink"+bits+extension;
  }
  function load(pattern){
    if(!Object.prototype.hasOwnProperty.call(patterns,pattern))return;
    for(const id of Object.keys(versions)){
      versions[id]++;
      by(id).hidden=true;
      by(id).value="";
    }
    bits=pattern;
    project=patterns[bits];
    by("frames").replaceChildren(...Array.from(bits,frame));
    by("reply").textContent="Choose three digits to check your answer.";
    by("reply").dataset.ok="";
    by("note").textContent="";
    by("clip").textContent="";
    by("editor").href=project.editor;
    by("qr").src=project.qr;
    download("save",project.build,"application/json",".ohm.json");
    download("py",project.micro,"text/plain",".py");
    download("ino",project.uno,"text/plain",".ino");
    by("game").hidden=by("make").hidden=false;
    if(hasCards)loadBlocks();
  }
  by("frames").addEventListener("change",()=>{
    const picks=Array.from(by("frames").querySelectorAll(":checked"),r=>r.value);
    const reply=by("reply");
    reply.dataset.ok="";
    if(picks.length<3){reply.textContent=picks.length+" of 3 chosen.";return;}
    const first=picks.findIndex((d,i)=>d!==bits[i]);
    if(first!==-1){
      reply.textContent="Look at flash "+(first+1)+" again. "+(bits[first]==="1"?"The dot is on the left.":"The dot is on the right.");
      return;
    }
    if(mystery)unmask();
    reply.dataset.ok="yes";
    reply.textContent=bits+" is right! In color that’s "+Array.from(bits,b=>b==="1"?"green":"red").join(", ")+".";
  });
  async function copy(text,fieldId,noteId,message){
    const version=++versions[fieldId],field=by(fieldId),note=by(noteId);
    field.hidden=true;
    try{
      await navigator.clipboard.writeText(text);
      if(version===versions[fieldId])note.textContent=message;
    }catch{
      if(version!==versions[fieldId])return;
      field.value=text;
      field.hidden=false;
      field.focus();
      field.select();
      note.textContent="Select all and copy the text below.";
    }
  }
  by("copy").onclick=()=>copy(project.build,"manualBuild","clip","Copied. In Circuit Quest, open Bench → Import (Workbench in the sidebar).");
  by("share").onclick=()=>copy(mystery?roundURL():base+"#run="+bits,"manual","note","Link copied. Your partner gets the same three lights.");
  by("again").onclick=()=>{
    const options=Object.keys(patterns).filter(key=>key!==bits);
    const next=options[Math.floor(Math.random()*options.length)];
    try{history.replaceState(null,"",paperCode?"?paper="+cards[next]:duelCode?"?duel="+cards[next]:mystery?"#card="+cards[next]:"#run="+next);}catch{}
    load(next);
    by("reply").textContent="New pattern. Choose three digits.";
  };
  window.addEventListener("hashchange",()=>load(startCode()));
  load(startCode());
})();
