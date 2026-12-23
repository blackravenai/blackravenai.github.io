// Draw the two runners on a shared time axis. Only the picture is sampled.
// Both the score and the fourth-tap verdict come from the original gaps.
import {matrix} from '../hold-card-v1.js';
import './gif.js';

export function makeJump(gaps,link,logo,bo){
  if(gaps.length!==3||gaps.some(n=>!Number.isInteger(n)||n<125||n>1800))throw Error('Invalid gaps');
  const W=540,H=960,mid=W/2;
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.imageSmoothingEnabled=false;
  const [ink,night,plum,line,cream,light,gold,green,pink]=
    ['#0b071c','#16102d','#261b47','#49346e','#fff6e6','#d4c5f9','#ffce48','#82ffce','#ff82a8'];
  const colors=[ink,night,plum,line,cream,light,gold,green,pink,
    '#fffefe','#c5b1ff','#7555c8','#ff5b70','#f53a7e','#ae395a','#feba72','#582d61','#8668cf',
    '#54dfb3','#228b86','#2a5a5b','#224050','#35285b','#bca1e4','#705087','#463767','#665077',
    '#7865a1','#988dbc','#f8acbd','#b63f78','#352050','#845171','#504479','#926b8d','#585070',
    '#43416b','#d5ab65','#956742','#613142','#48303d','#7e3446','#967eab','#ad8fb9','#a789ed',
    '#6cc2b3','#448a86','#35505e','#d1fadd','#f3dc99','#f0e4d6','#f9e5ea','#a19cc9','#bca5d5'];
  const rgb=colors.map(s=>s.slice(1).match(/../g).map(h=>parseInt(h,16)));
  const memo=new Uint8Array(32768);
  function index(x,y,w,h){
    const rgba=c.getImageData(x,y,w,h).data, out=new Uint8Array(w*h);
    for(let n=0,i=0;n<out.length;n++,i+=4){
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2],key=(r>>3)*1024+(g>>3)*32+(b>>3);
      if(!memo[key]){
        let min=Infinity;
        for(let j=0;j<rgb.length;j++){
          const q=rgb[j],v=(q[0]-r)**2+(q[1]-g)**2+(q[2]-b)**2;
          if(v<min){min=v;memo[key]=j+1}
        }
      }
      out[n]=memo[key]-1;
    }
    return out;
  }
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  function box(x,y,w,h,r,col){
    rect(x+r,y,w-r*2,h,col);rect(x,y+r,w,h-r*2,col);
    const m=Math.ceil(r/3);rect(x+m,y+m,w-2*m,h-2*m,col);
  }
  function text(s,x,y,size,color,max=480,face='Pixel,monospace'){
    c.textAlign='center';c.textBaseline='middle';c.font=size+'px '+face;
    c.fillStyle=color;c.fillText(s,x,y,max);
  }
  const strong=(s,x,y,size,col,max)=>text(s,x,y,size,col,max,'system-ui,sans-serif');
  const steps=[84,208,332,456],lanes=[338,529],original=[0,600,1200,2000];
  const actual=[0,gaps[0],gaps[0]+gaps[1],gaps[0]+gaps[1]+gaps[2]];
  const delta=actual[3]-2000;
  const miss=Math.round(gaps.reduce((a,n,i)=>a+Math.abs(n-[600,600,800][i]),0)/3);
  const verdict=delta?'BOT '+Math.abs(delta)+' ms '+(delta<0?'EARLY':'LATE'):'TIED ON TAP 4';
  rect(0,0,W,H,night);
  for(let y=0;y<H;y+=24)for(let x=4;x<W;x+=24)rect(x,y,3,3,plum);
  function spark(x,y,col){rect(x-7,y,18,4,col);rect(x,y-7,4,18,col)}
  for(const x of [58,482]){spark(x,65,line);spark(x===58?94:446,45,gold)}
  c.drawImage(logo,145,33,250,70);
  text('Who lands first?',mid,152,53,cream,484);
  for(let i=0;i<2;i++){
    const y=lanes[i],accent=i===0?green:pink;
    box(26,y-138,488,175,16,ink);box(26,y-143,488,175,16,line);box(29,y-140,482,169,14,plum);
    box(47,y-130,157,30,6,ink);text(i?'PLAYER BOT':'THE BEAT',126,y-115,22,accent,143);
    for(let j=0;j<4;j++){
      const x=steps[j];
      if(j<3)for(let k=0;k<5;k++)rect(x+42+k*10,y+4,5,4,line);
      box(x-36,y,72,21,4,line);rect(x-34,y,68,4,accent);
      for(let a=-20;a<=20;a+=10)rect(x+a-2,y+9,5,6,ink);
      if(j===3)for(let k=0;k<6;k++)for(let l=0;l<2;l++)rect(x-30+k*10,y-118+l*10,10,10,(l+k)%2?ink:cream);
    }
  }
  box(26,585,488,76,12,ink);
  text('Watch the fourth tap',mid,621,34,gold,451);
  const qr=matrix(link),size=Math.floor(202/(qr.size+8)),side=size*(qr.size+8);
  const left=400-Math.floor(side/2),top=790-Math.floor(side/2);
  rect(left,top,side,side,'#fffefe');
  for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.get(y,x))rect(left+(x+4)*size,top+(y+4)*size,size,size,ink);
  text(miss?'Beat this':'Match this',160,727,33,cream,245);
  text(miss+' ms',160,786,58,gold,246);
  strong('average miss',160,840,23,light,239);
  text('Scan to play the same round',mid,914,25,green,459);
  const background=index(0,0,W,H),frame=new Uint8Array(W*H);
  box(26,585,488,76,12,ink);text(verdict,mid,621,37,delta?pink:green,452);
  const reveal=index(26,585,488,76);
  rect(0,0,90,60,plum);
  c.drawImage(bo,0,0,90,60);
  const alien=index(0,0,90,60);
  // Pixel robot, 18 x 12 dots. Feet extend during a jump.
  const bot=['.......gg.........','.......gm.........','.......s..........','...ppppppppppp....','..pwwpppppppppm...','..pkkkkkkkkkkkm...','mgpkkwwkkkwwkkmpg.','mspkkwwkkkwwkkmps.','..pkkkkkkkkkkkm...','..mppppppppppmm...','....mmmmmmmmm.....','....gg.....gg.....'];
  const dye={p:pink,m:colors[14],g:gold,w:cream,s:colors[12],k:ink};
  rect(0,0,90,60,plum);
  bot.forEach((row,y)=>[...row].forEach((v,x)=>{if(dye[v])rect(x*5,y*5,5,5,dye[v])}));
  const machine=index(0,0,90,60);
  function pixel(x,y,w,h,v){
    for(let k=0;k<h;k++){const n=(y+k)*W+x;frame.fill(v,n,n+w)}
  }
  function pose(times,i,t){
    let beat=0;
    while(beat<3&&t>=times[beat+1])beat++;
    const interval=times[beat+1]-times[beat],wait=Math.min(105,interval*.15);
    const u=beat===3?0:Math.max(0,(t-times[beat]-wait)/(interval-wait));
    const x=Math.round(steps[beat]+124*u),jump=Math.round(39*4*u*(1-u)),floor=lanes[i];
    const y=floor-60-jump+(i?0:4),art=i?machine:alien;
    for(let j=0;j<=beat;j++)pixel(steps[j]-32,floor+4,64,13,i?8:7);
    for(let b=0;b<art.length;b++)if(art[b]!==2)frame[(y+Math.floor(b/90))*W+x-45+b%90]=art[b];
    if(t-times[beat]<132&&t>0){
      for(const s of [-1,1]){
        pixel(x+38*s-2,floor-19,5,5,6);
        pixel(x+43*s-2,floor-30,5,7,6);
      }
    }
  }
  const gif=window.cqGif(W,H,colors);
  const end=Math.max(actual[3],2000);
  for(let t=0;t<end;t+=50){
    frame.set(background);pose(original,0,t);pose(actual,1,t);
    gif.push(frame,t===0?60:5);
  }
  frame.set(background);pose(original,0,end);pose(actual,1,end);
  gif.push(frame,26);
  for(let i=0;i<76;i++)frame.set(reveal.subarray(i*488,i*488+488),(585+i)*W+26);
  gif.push(frame,175);
  return {bytes:gif.finish(),miss,delta,verdict};
}
