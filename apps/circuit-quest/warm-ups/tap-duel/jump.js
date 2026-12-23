// Local, opt-in challenge card. No recording, uploads, or outbound sharing on load.
const $=id=>document.getElementById(id);
const panel=$('jump'),make=$('makeJump'),pic=$('jumpPic'),save=$('saveJump'),send=$('sendJump');
const note=s=>{$('jumpStatus').textContent=s};
let revision=0,objectURL=null;

function reset(){
  revision++;
  make.disabled=false;make.setAttribute('aria-expanded','false');
  make.textContent='Turn my taps into a GIF';
  $('jumpCard').hidden=true;send.hidden=true;send.onclick=null;pic.hidden=true;
  save.removeAttribute('href');pic.removeAttribute('src');$('jumpLink').removeAttribute('href');
  if(objectURL)URL.revokeObjectURL(objectURL);
  objectURL=null;note('');
}
panel.addEventListener('clearjump',reset);
make.onclick=async()=>{
  if(objectURL){reset();return}
  const gaps=panel.dataset.gaps;
  if(!gaps||$('echo').hidden)return;
  const id=++revision;
  const current=()=>id===revision&&gaps===panel.dataset.gaps;
  make.disabled=true;note('Building the race on this device…');
  try{
    const logo=document.querySelector('header img'),bo=document.querySelector('.mast img');
    const [{makeJump}]=await Promise.all([import('./jump-art.js'),logo.decode(),bo.decode(),document.fonts.load('24px Pixel')]);
    if(!current())return;
    const link=document.querySelector('link[rel=canonical]').href+'?via=jump#echo='+gaps;
    const {bytes,miss,delta}=makeJump(gaps.split('-').map(Number),link,logo,bo);
    const blob=new Blob([bytes],{type:'image/gif'});
    objectURL=URL.createObjectURL(blob);save.href=objectURL;
    $('jumpLink').href=link;
    const result=(delta?'Bot lands '+Math.abs(delta)+' ms '+(delta<0?'early':'late'):'Both land together')+' on tap four. Average miss is '+miss+' ms.';
    pic.alt=result;
    if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
      pic.src=objectURL;pic.hidden=false;
    }
    note(result+' The QR code shares your three time gaps.');
    make.textContent='Close GIF';make.setAttribute('aria-expanded','true');
    $('jumpCard').hidden=false;
    try{
      const data={files:[new File([blob],save.download,{type:blob.type})]};
      if(navigator.share&&navigator.canShare?.(data)){
        send.hidden=false;
        send.onclick=async()=>{
          if(!current())return;
          try{await navigator.share(data)}
          catch(error){
            if(current()&&error.name!=='AbortError')note('Save the GIF and attach it to your message, or use the replay link above.');
          }
        };
      }
    }catch{/* Saving remains available on browsers without file sharing. */}
  }catch{
    if(current()){reset();note('GIF unavailable. Use the replay link above to send this round.')}
  }finally{if(current())make.disabled=false}
};
if(location.protocol==='https:'&&typeof URL.createObjectURL==='function')panel.hidden=false;
