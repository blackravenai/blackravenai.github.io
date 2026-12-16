(() => {
  "use strict";
  const patterns=window.blinkPatterns;
  if(!patterns)return;
  const by=id=>document.getElementById(id);
  const base="https://www.blackravenai.com/apps/circuit-quest/stop-on-gold/pass-the-blink/";
  const incoming=()=>/^#run=([01]{3})$/.exec(location.hash)?.[1];
  let bits="",project=null;
  const versions={manual:0,manualBuild:0};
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
  by("copy").onclick=()=>copy(project.build,"manualBuild","clip","Copied. In Circuit Quest, open Workbench → Import.");
  by("share").onclick=()=>copy(base+"#run="+bits,"manual","note","Link copied. Your partner gets the same three lights.");
  by("again").onclick=()=>{
    const options=Object.keys(patterns).filter(key=>key!==bits);
    const next=options[Math.floor(Math.random()*options.length)];
    try{history.replaceState(null,"","#run="+next);}catch{}
    load(next);
    by("reply").textContent="New pattern. Choose three digits.";
  };
  window.addEventListener("hashchange",()=>load(incoming()||"101"));
  load(incoming()||"101");
})();
