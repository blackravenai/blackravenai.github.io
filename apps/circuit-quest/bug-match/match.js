(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const home = "https://www.blackravenai.com/apps/circuit-quest/bug-match/";
  const roster = {
    flipwick:{
      name:"Flipwick", ink:"#ff9caa", world:1, motto:"It fits if I turn it around.",
      why:"You’ll take the whole thing apart before you check the little arrow. Still, nobody gets a second attempt right faster.",
      tease:"Both legs are in. The LED is dark.",
      fault:"In this simulation the 5 V supply and series resistor are fine. The LED’s flat edge faces the positive side. What would you change?",
      picks:["Swap the resistor’s ends","Turn the LED around","Move both LED legs onto one strip"],right:1,
      clue:"The flat edge usually marks the cathode on a round LED.",
      answer:"Face the cathode toward ground in this circuit. Keep the series resistor in place."
    },
    rowlock:{
      name:"Rowlock", ink:"#ffdc78", world:1, motto:"We all fit on one bench.",
      why:"You’re the reason everyone squeezes into one photo. You also put the entire project on three square inches of desk.",
      tease:"Two different holes. One piece of metal.",
      fault:"A resistor has one leg in a9 and the other in e9. On this board, a9 through e9 share a metal strip. Which move puts the second leg on a different strip?",
      picks:["Move e9 to b9","Move e9 to d9","Move e9 to e12"],right:2,
      clue:"Follow the number. Letters a through e on number 9 all touch the same clip.",
      answer:"The leg in e12 is on a separate metal strip. In a9 and e9, the two legs were connected by the same clip."
    },
    floatling:{
      name:"Floatling", ink:"#9eeafa", world:2, motto:"I’m keeping my options open.",
      why:"You have seven possible designs and no strong feelings about any of them. Until somebody picks one.",
      tease:"Nobody touched the button. The input changed.",
      fault:"A simulated Arduino button connects D2 to ground when pressed. When released, D2 is left floating. Which pin mode gives it a steady HIGH when released?",
      picks:["INPUT_PULLUP","INPUT","Leave D2 unconnected"],right:0,
      clue:"The pin needs a gentle connection to a HIGH voltage while the switch is open.",
      answer:"INPUT_PULLUP turns on the internal pull-up. The open switch reads HIGH and a press connects D2 to ground for LOW."
    },
    "bounce-imp":{
      name:"Bounce Imp", ink:"#b6f49a", world:2, motto:"I pressed it once. Probably.",
      why:"You tap the elevator button three times to make sure it knows. If there’s a button marked TEST, you’ve already found it.",
      tease:"One tap. Three points. Nobody cheated.",
      fault:"For the first few milliseconds of a press, the switch flickers between open and closed. How should the scorekeeper count one press?",
      picks:["Count every change","Count every LOW reading","Wait for a stable press and a stable release before counting another"],right:2,
      clue:"Repeated readings during a single press belong to the same turn.",
      answer:"A debounce check ignores the brief chatter. Count one settled press and wait for a settled release to rearm."
    }
  };
  const ids=Object.keys(roster);
  const prompts=[
    ["Ten minutes to the demo. What’s your job?",["Find the part we put in backwards.","Fit four people around one laptop.","Ask if we’re sure about the name.","Click Run until something happens."]],
    ["The project works. What’s your next move?",["Turn it over to see how it works.","Make a smaller version.","Start a completely different project.","Do it again. Faster."]],
    ["Pick a message for the group chat.",["“Rotate your screen.”","“Move over. I’m bringing snacks.”","“Maybe. I’ll let you know.”","“Did you see my last three texts?”"]],
    ["Three-way tie. Pick your signature move.",["Plot twist","Group hug","Last-minute switch","Double tap"]]
  ];
  const order=[[0,1,2,3],[2,3,0,1],[1,0,3,2],[3,2,1,0]];
  let history=[], active="", fromLink=false, revision=0;
  const incoming=()=>{const id=location.hash.slice(6);return location.hash.startsWith("#case=")&&ids.includes(id)?id:""};
  const destination=()=>home+"#case="+active;
  function focus(id){
    const node=$(id);node.focus({preventScroll:true});node.scrollIntoView?.({block:"nearest"});
  }
  function screen(s){
    revision++;
    for(const id of ["quiz","result","case"])$(id).hidden=id!==s;
    $("stores").hidden=s==="quiz"||s==="case";
    $("manual").hidden=true;$("manual").value=$("notice").textContent="";
    document.querySelector("header").classList.toggle("small-head",s!=="quiz");
    $("intro").hidden=s!=="quiz";
  }
  function storeLinks(){
    const route=fromLink?"duo":"match", c="cq_bug_"+route;
    $("ios").href="https://apps.apple.com/app/apple-store/id6819515995?pt=128392373&ct="+c+"&mt=8";
    $("play").href="https://play.google.com/store/apps/details?id=com.blackravenai.circuitquest&referrer="+encodeURIComponent("utm_source=circuitquest&utm_medium=web&utm_campaign="+c);
    for(const store of ["ios","play"]) $(store+"QR").src=route+"-"+store+".png";
    const b=roster[active];
    $("name").textContent=b.name;
    $("world").textContent=b.world===1?"Look in World 1, First light.":"Look in World 2, Inputs & control. Progress through a World 1 quest to unlock these hunts.";
    $("stores").hidden=false;
  }
  function button(parent,text,fn){
    const btn=document.createElement("button");btn.type="button";btn.textContent=text;btn.onclick=fn;$(parent).appendChild(btn);return btn;
  }
  function question(move=true){
    screen("quiz");
    const n=history.length;
    $("step").textContent=n===3?"Bonus · Break the tie":"Question "+(n+1)+" / 3";
    $("back").hidden=n===0;
    $("prompt").textContent=prompts[n][0];$("options").replaceChildren();
    order[n].forEach(i=>{
      const id=ids[i];
      if(n===3&&!history.includes(id))return;
      const el=button("options",prompts[n][1][i],()=>{
        if($("quiz").hidden||n!==history.length)return;
        history.push(id);
        if(history.length<3)return question();
        const winner=history.find(v=>history.filter(u=>u===v).length>=2);
        if(!winner)return question();
        active=winner;result();
      });
      el.dataset.bug=id;
    });
    if(move)focus("prompt");
  }
  function result(){
    screen("result");
    const b=roster[active];$("result").dataset.bug=active;
    $("match").textContent=b.name;$("motto").textContent=b.motto;
    $("portrait").src=active+".png";$("why").textContent=b.why;$("tease").textContent=b.tease;
    $("download").href=active+"-story.png";$("download").download="Circuit-Quest-"+active+".png";
    document.documentElement.style.setProperty("--accent",b.ink);
    storeLinks();focus("match");
  }
  function mystery(move=true){
    screen("case");
    const b=roster[active];$("case").dataset.bug=active;
    document.documentElement.style.setProperty("--accent",b.ink);
    $("suspect").textContent=b.name;$("villain").src=active+".png";$("clue").textContent=b.tease;
    $("fault").textContent=b.fault;$("return").hidden=fromLink;
    $("fixes").replaceChildren();$("feedback").textContent="";delete $("feedback").dataset.success;
    b.picks.forEach((text,i)=>{
      const btn=button("fixes",text,()=>{
        if($("feedback").dataset.success==="yes")return;
        const ok=i===b.right;
        btn.dataset.mark=ok?"yes":"no";
        $("feedback").dataset.success=btn.dataset.mark;
        $("feedback").textContent=ok?"Fixed! "+b.answer:"Try again. "+b.clue;
        if(ok){
          for(const item of $("fixes").children)item.setAttribute("aria-disabled","true");
          storeLinks();
        }
      });
    });
    if(move)focus("suspect");
  }
  async function send(native){
    const url=destination(), ticket=++revision;
    $("notice").textContent="";$("manual").hidden=true;
    if(native&&navigator.share){
      try{await navigator.share({title:"Fix my bug",text:"I got "+roster[active].name+". "+roster[active].tease+" Can you fix it?",url});return}
      catch(e){if(e.name==="AbortError"||ticket!==revision)return}
    }
    try{
      await navigator.clipboard.writeText(url);
      if(ticket===revision)$("notice").textContent="Puzzle link copied.";
    }catch{
      if(ticket!==revision)return;
      $("notice").textContent="Copy this puzzle link.";$("manual").hidden=false;
      $("manual").value=url;$("manual").select();
    }
  }
  function start(move=true){
    fromLink=false;active="";history=[];
    document.documentElement.style.removeProperty("--accent");
    question(move);
  }
  function open(move=true){
    const id=incoming();
    if(!id)return start(move);
    active=id;fromLink=true;history=[];mystery(move);
  }
  $("back").onclick=()=>{if(history.length){history.pop();question()}};
  $("solve").onclick=()=>mystery();$("return").onclick=result;
  $("retry").onclick=$("start").onclick=()=>{
    if(location.hash){try{window.history.replaceState(null,"",location.pathname)}catch{}}
    start();
  };
  $("copy").onclick=()=>send(false);$("share").onclick=()=>send(true);
  window.addEventListener("hashchange",()=>open());
  open(false);
})();
