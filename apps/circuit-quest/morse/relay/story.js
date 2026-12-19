// Only the UTC date and the three yes/no results reach the card renderer.
// The two images are the same for everyone. Neither image carries a score.
(() => {
  "use strict";
  const get=id=>document.getElementById(id);
  const area=get("dailyCard"), share=get("shareCard"), save=get("saveCard");
  const status=get("cardStatus"), outcome=get("outcome");
  if (!area || !share || !save || !status || !outcome) return;

  function draw(stamp, marks, logo, qr) {
    const canvas=document.createElement("canvas");
    canvas.width=1080; canvas.height=1920;
    const c=canvas.getContext("2d");
    c.imageSmoothingEnabled=false;
    const gold="#ffda61", ice="#85f4ff", coral="#ff91aa", white="#fff8ed", ink="#100d23";
    const box=(x,y,w,h,color)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
    function panel(x,y,w,h,r,color) {
      box(x+r,y,w-r*2,h,color);
      box(x,y+r,w,h-r*2,color);
      box(x+r/2,y+r/2,w-r,h-r,color);
    }
    function label(text,x,y,size,color,max,align="left",face="Pixelify,monospace",weight=600) {
      c.fillStyle=color; c.font=weight+" "+size+"px "+face;
      c.textAlign=align; c.fillText(text,x,y,max);
    }
    const mono=(str,x,y,size,color,max,align)=>label(str,x,y,size,color,max,align,"ui-monospace,monospace",700);
    const sky=c.createLinearGradient(0,0,0,1920);
    sky.addColorStop(0,"#110d27"); sky.addColorStop(.45,"#271844"); sky.addColorStop(1,ink);
    box(0,0,1080,1920,sky);
    for (let x=18;x<1080;x+=36) for(let y=10;y<1920;y+=36) box(x,y,4,4,"#473863");
    const star=(x,y,s,color)=>{
      box(x-2*s,y-s/2,s*4,s,color); box(x-s/2,y-2*s,s,s*4,color);
      box(x-s,y-s,s*2,s*2,color);
    };
    [[97,94,10,ice],[712,130,8,coral],[947,82,6,gold],[852,1816,10,ice],
     [131,1776,8,gold],[433,1840,6,coral]].forEach(s=>star(...s));

    c.drawImage(logo,80,182,338,95);
    const date=new Date(stamp+"T00:00:00Z");
    const month="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ")[date.getUTCMonth()];
    mono(stamp.slice(-2)+" "+month+" "+stamp.slice(0,4)+" UTC",995,246,35,"#d7c9fa",516,"right");
    label("Morse Relay",540,444,161,white,921,"center");

    // A pocket receiver with a score display and three separate signal lamps.
    panel(72,557,936,666,40,"#0b071d");
    panel(72,534,936,660,40,"#8e72d0");
    panel(80,542,920,644,32,"#44326d");
    panel(94,558,892,610,26,"#342555");
    for (const x of [123,941]) for (const y of [584,1126]) box(x,y,16,8,"#b699f1");
    panel(156,592,768,309,20,"#62478e");
    panel(156,582,768,309,20,ink);
    panel(174,598,732,275,12,"#191630");
    for(let y=614;y<870;y+=8)box(180,y,720,2,"#221e3a");
    for (const side of [-1,1]) [24,62,116,80,38].forEach((h,i)=>{
      box(531+side*(218+28*i),733-h/2,16,h,ice);
    });
    const points=marks.filter(Boolean).length;
    label(points+" / 3",540,809,218,gold,396,"center");
    ["ORDER","PATTERN","PAUSE"].forEach((title,i)=>{
      const x=279+i*261, fill=marks[i]?ice:coral;
      panel(x-106,935,212,116,16,ink);
      // Pixel ticks and crosses don't depend on Unicode glyph availability.
      const sprite=marks[i]?["......#",".....##","#...##.","##.##..",".###...","..#...."]:
        ["##...##",".##.##.","..###..","..###..",".##.##.","##...##"];
      sprite.forEach((row,j)=>[...row].forEach((ch,k)=>{
        if(ch==="#")box(x-49+k*14,951+j*14,14,14,fill);
      }));
      mono(title,x,1117,37,white,218,"center");
    });

    label("Can you hear the gap?",540,1355,85,ice,924,"center");
    const q=qr.naturalWidth;
    if (q!==246 || qr.naturalHeight!==q) throw Error("Unexpected puzzle code");
    panel(81,1432,918,314,32,"#473566");
    panel(87,1438,906,302,26,"#201839");
    c.drawImage(qr,116,1466);
    label("Scan to play",408,1540,65,gold,535);
    label("Three signals. Two letters each.",410,1611,34,white,532,"left","Inter,system-ui,sans-serif",500);
    mono("NEW SET AT 00:00 UTC",410,1683,35,"#ccbbed",539);
    return canvas;
  }

  // Prepare once after play. File sharing must begin inside the tap handler.
  let active=null;
  function clear() {
    if (active?.href) URL.revokeObjectURL(active.href);
    active=null;
    area.hidden=share.hidden=save.hidden=true;
    share.disabled=false;
    save.removeAttribute("href");
    save.removeAttribute("download");
    status.textContent="";
  }
  function current(run) {
    if (!run || run!==active) return false;
    if (run.day!==new Date(Date.now()).toISOString().slice(0,10) || /^#(?:note|led)=/.test(location.hash)) {
      clear(); return false;
    }
    return true;
  }
  function image(src) {
    return new Promise((resolve,reject)=>{
      const photo=new Image();
      photo.onload=()=>resolve(photo);
      photo.onerror=reject;
      photo.src=src;
    });
  }
  outcome.addEventListener("relayreset",clear);
  outcome.addEventListener("relayscore",async event=>{
    const {day,marks}=event.detail;
    if (active || !Array.isArray(marks) || marks.length!==3 || !marks.every(v=>typeof v==="boolean")) return;
    const run=active={day};
    if (!current(run)) return;
    try {
      const [logo,qr]=await Promise.all([
        image("../../resistor-challenge/circuit-quest-pixel-wordmark.png"),
        image("daily-code.png"),
        document.fonts?.ready
      ]);
      if (!current(run)) return;
      const canvas=draw(day,marks,logo,qr);
      const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if (!current(run)) return;
      if (!png || png.type!=="image/png") throw Error("No image");
      const name="Morse-Relay-"+day+".png";
      save.href=run.href=URL.createObjectURL(png);
      save.download=name;
      save.hidden=area.hidden=false;
      if (typeof navigator.share==="function" && typeof navigator.canShare==="function") {
        try {
          const data={files:[new File([png],name,{type:"image/png"})]};
          if (navigator.canShare(data)) {
            run.data=data;
            share.hidden=false;
          }
        } catch { /* Download is available independently of native sharing. */ }
      }
    } catch {
      if (current(run)) status.textContent="Image unavailable. Use Copy score without answers below.";
    }
  });
  save.onclick=e=>{ if(!current(active)) e.preventDefault(); };
  share.onclick=async()=>{
    const run=active;
    if (!current(run) || !run.data || share.disabled) return;
    share.disabled=true;
    status.textContent="";
    try { await navigator.share(run.data); }
    catch (e) {
      if (current(run) && e.name!=="AbortError") status.textContent="Save the PNG to share it instead.";
    } finally {
      if (current(run)) share.disabled=false;
    }
  };
})();
