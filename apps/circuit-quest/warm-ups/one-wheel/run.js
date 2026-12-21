(() => {
  'use strict'
  const el=id=>document.getElementById(id)
  const root=document.querySelector('link[rel="canonical"]').href
  // Each route has two turns, two straight sections and a final off-line sample.
  const routes=['LSRS','SRSL','SLRS','RSLS','LSSR','SSRL','LRSS','SRLS','RSSL','SSLR','RLSS','SLSR']
  const steps={
    L:{left:true,right:false,question:'Turn left. Which motor runs?',why:'The left sensor switches on the right motor. The left wheel stays put, so the robot pivots left.'},
    R:{left:false,right:true,question:'Turn right. Which motor runs?',why:'The right sensor switches on the left motor. The right wheel stays put, so the robot pivots right.'},
    S:{left:true,right:true,question:'Both see the line. Which motors run?',why:'Both sensors see the line. Both wheels move forward together.'},
    X:{left:false,right:false,question:'The line ends. Which motors run?',why:'Both sensors lose the line. Neither motor gets a signal. The robot stops.'}
  }
  const controls=Array.from(document.querySelectorAll('[data-choice]'))
  let track,index,points,locked,route,poses,request=0,rev=0
  const pivot=24
  const path=(pose,letter,t=1)=>{
    const {x,y,a}=pose
    if(letter==='S')return {x:x+60*t*Math.sin(a),y:y-60*t*Math.cos(a),a}
    if(letter==='X')return {x,y,a}
    const side=letter==='R'?1:-1
    const b=a+side*t*Math.PI/2
    return {x:x+side*pivot*(Math.cos(a)-Math.cos(b)),y:y+side*pivot*(Math.sin(a)-Math.sin(b)),a:b}
  }
  const xy=p=>p.x.toFixed(3)+' '+p.y.toFixed(3)
  const segment=(k,t=1)=>{
    const letter=route[k]
    if(letter==='X'||!t)return ''
    const command=letter==='S'?' L':' A24 24 0 0 '+(letter==='R'?1:0)+' '
    return command+xy(path(poses[k],letter,t))
  }
  const trace=k=>'M0 0'+Array.from({length:k},(_,i)=>segment(i)).join('')
  function place(p){
    el('bot').setAttribute('transform','translate('+xy(p)+') rotate('+(p.a*180/Math.PI)+')')
  }
  function animate(bits){
    const token=rev
    const letter=route[index]
    const from=poses[index]
    const start=performance.now()
    const instant=letter==='X'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const prior=trace(index)
    function update(now){
      if(token!==rev)return
      const u=instant?1:Math.max(0,Math.min(1,(now-start)/780))
      const t=u*u*(3-2*u)
      place(path(from,letter,t))
      el('done').setAttribute('d',prior+segment(index,t))
      for(const [id,flag] of [['leftGrip',1],['rightGrip',2]]){
        const active=Boolean(bits&flag)
        el(id).setAttribute('stroke',active?'#8bf8d6':'#9e95c4')
        el(id).setAttribute('transform','translate(0 '+(active&&u<1?(Math.floor(t*32)%7)-3:0)+')')
      }
      if(u<1)request=requestAnimationFrame(update)
    }
    update(start)
  }
  function clear(){
    rev++
    cancelAnimationFrame(request)
    el('manual').hidden=true
    el('manual').value=''
    el('note').textContent=''
  }
  function show(focus){
    clear()
    locked=false
    const step=steps[route[index]]
    el('round').textContent='Track '+(track+1)+' · Call '+(index+1)+'/5'
    el('points').textContent=points+' correct'
    el('question').textContent=step.question
    el('response').hidden=true
    el('end').hidden=true
    el('play').hidden=false
    el('done').setAttribute('d',trace(index))
    place(poses[index])
    for(const side of ['left','right']){
      const label=side==='left'?'Left':'Right'
      el(side).textContent=label+(step[side]?' · ON LINE':' · OFF LINE')
      el(side).className=step[side]?'on':''
      el(side+'Eye').setAttribute('fill',step[side]?'#8bf8d6':'#685f8e')
      el(side+'Grip').setAttribute('stroke','#9e95c4')
      el(side+'Grip').removeAttribute('transform')
    }
    el('mapText').textContent=el('round').textContent+'. '+el('left').textContent+'. '+el('right').textContent
    for (const btn of controls){
      btn.disabled=false
      btn.className=''
    }
    if(focus)el('question').focus({preventScroll:true})
  }
  function start(i,focus=true){
    track=i
    route=routes[i]+'X'
    index=0
    points=0
    poses=[{x:0,y:0,a:0}]
    for(const letter of route)poses.push(path(poses.at(-1),letter))
    const x=poses.map(pt=>pt.x),y=poses.map(pt=>pt.y)
    const minX=Math.min(...x)-43,minY=Math.min(...y)-43
    el('map').setAttribute('viewBox',[minX,minY,Math.max(...x)-minX+43,Math.max(...y)-minY+43].join(' '))
    for(const id of ['edge','road','dots'])el(id).setAttribute('d',trace(4))
    el('target').setAttribute('transform','translate('+xy(poses[4])+')')
    el('intro').textContent='You’re the robot’s brain. Make five motor calls.'
    show(focus)
  }
  function pick(btn){
    if(locked||index>=5)return
    locked=true
    const step=steps[route[index]]
    const bits=(step.left?2:0)+(step.right?1:0)
    const hit=Number(btn.dataset.choice)===bits
    const answer=controls.find(x=>Number(x.dataset.choice)===bits)
    if(hit)points++
    else btn.className='wrong'
    for(const b of controls)b.disabled=true
    answer.className='right'
    el('points').textContent=points+' correct'
    el('verdict').textContent=(hit?'Correct. ':'Correction. ')+answer.firstChild.textContent+'.'
    el('why').textContent=step.why
    el('next').textContent=index===4?'See my score →':'Next call →'
    el('response').hidden=false
    el('verdict').focus({preventScroll:true})
    if(el('next').getBoundingClientRect().bottom>window.innerHeight)el('next').scrollIntoView({block:'nearest'})
    animate(bits)
  }
  function next(){
    if(!locked||index>=5)return
    if(++index<5){show(true);el('stage').scrollIntoView({block:'nearest'});return}
    clear()
    el('play').hidden=true
    el('end').hidden=false
    el('round').textContent='Track '+(track+1)+' · Finish'
    el('mapText').textContent='Robot stopped at the end of track '+(track+1)
    el('score').textContent=points+'/5 · '+(points===5?'Clean run!':'You reached the line’s end.')
    el('summary').textContent='Each sensor controls the opposite wheel. Can a friend match your score on track '+(track+1)+'?'
    el('score').focus()
  }
  function sameTrack(){return root+'#lap-'+(track+1)}
  async function send(score){
    clear()
    const token=rev
    const url=sameTrack()
    const text='I got '+points+'/5 on track '+(track+1)+' in One Wheel Run. Can you steer the robot?'
    if(score&&navigator.share){
      try{await navigator.share({title:'One Wheel Run',text,url});return}
      catch(e){if(e.name==='AbortError'||token!==rev)return}
    }
    const message=score?text+' '+url:url
    try{
      await navigator.clipboard.writeText(message)
      if(token===rev)el('note').textContent='Copied. Your friend starts on the same track.'
    }catch{
      if(token!==rev)return
      el('manual').hidden=false
      el('manual').value=message
      el('manual').select()
      el('note').textContent='Select and copy the link.'
    }
  }
  function parse(){
    const n=location.hash.match(/^#lap-([1-9]|1[0-2])$/)
    return n?Number(n[1])-1:0
  }
  let timer
  const generic=el('week').textContent
  function availability(){
    clearTimeout(timer)
    const now=new Date()
    const day=now.getFullYear()*10000+(now.getMonth()+1)*100+now.getDate()
    const upcoming=day>=20261219&&day<20261221
    const featured=day>=20261221&&day<20270104
    el('reminder').hidden=!upcoming
    el('week').textContent=upcoming||featured?
      'Version 1.2.0 schedules this mission for Dec 21, 2026 through Jan 3, 2027, by local date. '+(featured?'Check for “Free this week” in the app and select “Open free mission” if shown.':'Check “Free this week” in the app when the week starts.'):generic
    if(Number.isFinite(day)){
      const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
      timer=setTimeout(availability,Math.max(1000,midnight-now+120))
    }
  }
  // The Short solves track 1. The channel link opens a fresh route.
  // Only the store buttons and their QR codes carry this campaign label.
  // sameTrack() builds player shares from the untagged canonical URL.
  if(location.search==='?from=youtube-track2'){
    if(!location.hash)history.replaceState(null,'','#lap-2')
    for(const store of document.querySelectorAll('#cta a.store')){
      const ios=store.hostname==='apps.apple.com'
      store.href=ios?'https://apps.apple.com/app/apple-store/id6819515995?pt=128392373&ct=cq_yt_lap2&mt=8':
        'https://play.google.com/store/apps/details?id=com.blackravenai.circuitquest&referrer=utm_source%3Dyoutube%26utm_medium%3Dprofile%26utm_campaign%3Dcq_yt_lap2'
      store.querySelector('img').src=ios?'yt-ios.png':'yt-play.png'
    }
  }
  if(el('build'))el('build').onclick=()=>{
    // A hash link here would reset the completed track.
    el('mission').focus({preventScroll:true})
    el('cta').scrollIntoView({block:'start'})
  }
  controls.forEach(btn=>btn.onclick=()=>pick(btn))
  el('next').onclick=next
  el('copy').onclick=()=>send(false)
  el('rematch').onclick=()=>send(true)
  el('retry').onclick=()=>start(track)
  el('change').onclick=()=>{
    const n=(track+1)%routes.length
    history.replaceState(null,'','#lap-'+(n+1))
    start(n)
  }
  window.addEventListener('hashchange',()=>start(parse()))
  window.addEventListener('pageshow',availability)
  document.addEventListener('visibilitychange',availability)
  availability()
  start(parse(),false)
  el('game').hidden=false
  el('fallback').hidden=true
})()
