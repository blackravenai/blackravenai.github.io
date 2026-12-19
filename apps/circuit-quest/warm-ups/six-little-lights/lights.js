(() => {
  'use strict'
  const el = id => document.getElementById(id)
  const root = document.querySelector('link[rel="canonical"]').href
  const alphabet = 'ABCDEF'
  const bundles = ['222', '312', '132', '42', '33', '2112', '6']
  const rounds = [['222','B'],['312','BC'],['312','BE']]
  const top = el('prompt')
  let layout, broken, mode, step, correct, answered, design, serial = 0

  function rows() {
    let from = 0
    return [...layout].map(n => alphabet.slice(from, from += Number(n)))
  }
  const lost = row => [...row].some(ch => broken.includes(ch))
  const lampsOn = () => rows().filter(row => !lost(row)).join('')
  const phrase = input => input.length === 2 ? input[0] + ' and ' + input[1] : input
  function question() {
    return phrase(broken)+(broken.length===1?' burns':' burn')+' out. How many stay lit?'
  }
  function message(text) {
    el('manual').hidden = true
    el('manual').value = ''
    el('notice').textContent = text
  }
  function mark(letter) {
    if (broken.includes(letter)) broken = broken.replace(letter, '')
    else if (broken.length < 2) broken = [...broken,letter].sort().join('')
    else { message('Two bulbs are marked. Clear one to swap it.'); return }
    serial++
    message('')
    editControls()
    draw()
    el('bulb-'+letter).focus({preventScroll:true})
  }
  const icon = '<svg aria-hidden="true" viewBox="0 0 60 60" focusable="false">'+
    '<circle class="halo" cx="30" cy="30" r="28"/>'+
    '<path class="shell" d="M24 10H36V14H43V21H47V39H43V45H36V49H24V45H17V39H13V21H17V14H24Z"/>'+
    '<path fill="#c8beff" d="M23 5H37V11H23Z"/>'+
    '<path class="mark" d="M39 2H55V7H60V17H55V22H40V17H35V7H39Z" fill="#f989ac" stroke="#29182b" stroke-width="2"/>'+
    '<path class="mark" d="M47 6v8m0 2v3" stroke="#210e2b" stroke-width="3.5"/>'+
    '<path class="broken" d="M22 22l16 16m0-16L22 38" stroke="#ff9caf" stroke-width="4"/>'+
    '</svg>'
  function draw() {
    const board = el('board'), editing = mode === 'edit'
    board.replaceChildren()
    board.style.setProperty('--n',rows().length)
    for (const row of rows()) {
      const group = document.createElement('div')
      group.setAttribute('role','group')
      group.setAttribute('aria-label','Branch from plus to minus through '+[...row].join(', '))
      group.className = 'branch'+(row.length>4?' long':'')+(answered&&lost(row)?' dark':'')
      for (const ch of row) {
        const bulb=document.createElement(editing?'button':'span')
        const chosen=broken.includes(ch)
        const name=ch+(answered?(chosen?' broken':lost(row)?' off':' lit'):(chosen?' marked':''))
        bulb.className='lamp'+(chosen?' marked':'')
        bulb.id='bulb-'+ch
        bulb.setAttribute('aria-label',name)
        bulb.innerHTML=icon+'<b aria-hidden="true">'+ch+'</b>'
        if (editing) {
          bulb.type='button'
          bulb.setAttribute('aria-pressed',String(chosen))
          bulb.addEventListener('click',()=>mark(ch))
        } else bulb.setAttribute('role','img')
        group.append(bulb)
      }
      board.append(group)
    }
    for(const [kind,label] of [['plus','+'],['minus','−']]){
      const side=document.createElement('span')
      side.className='terminal '+kind
      side.textContent=label
      side.setAttribute('aria-hidden','true')
      board.append(side)
    }
    el('legend').textContent=answered?'× broken  ·  dim off  ·  gold on':editing?
      (broken?'Break at '+phrase(broken):'Pick a bulb to break.') :
      'Before the break  ·  ! marks the fault'
  }
  function show(focus=true) {
    serial++
    answered=false
    const editing=mode==='edit'
    el('reveal').hidden=true
    el('choices').hidden=editing
    el('custom').hidden=!editing
    el('round').textContent=editing?'Puzzle maker':mode==='shared'?'Friend challenge':mode==='test'?'Test your puzzle':'Round '+(step+1)+' / 3'
    el('status').textContent=mode==='run'?correct+' correct':''
    el('again').textContent=mode==='run'?'Restart':'Play all three'
    el('design').hidden=editing
    el('design').textContent=mode==='test'?'Back to editor':'Make a puzzle for a friend'
    top.textContent=editing?'Which lights will fail?':question()
    draw()
    if(editing){message('');editControls()}
    if(focus)top.focus()
  }
  function play(focus=true) {
    mode='run'
    ;[layout,broken]=rounds[step]
    show(focus)
  }
  function guess(n) {
    if(answered||mode==='edit')return
    const survivors=lampsOn()
    const hit=n===survivors.length
    answered=true
    if(hit&&mode==='run')correct++
    draw()
    el('choices').hidden=true
    el('reveal').hidden=false
    const result=survivors.length
    el('result').textContent=(hit?'You got it. ':'You picked '+n+'. ')+(result===0?'All six go dark.':result===1?'One stays lit.':result+' stay lit.')
    const count=rows().filter(lost).length
    const explanation=count===1&&broken.length===2?'Both breaks are on the same path. ':
      count===2?'The breaks cut two different paths. ':'One break cuts the whole path. '
    el('reason').textContent=explanation+(result===0?'No complete path remains from + to −.':
      (result===1?'Only '+survivors+' still has ':[...survivors].join(', ')+' still have ')+'a complete path from + to −.')
    if(mode==='run')el('status').textContent=correct+' correct'
    el('next').textContent=mode==='test'?'Edit my puzzle':mode==='shared'?'Send a puzzle back →':step<2?'Next round →':'Make your own →'
    el('design').hidden=!(mode==='run'&&step<2)
    el('result').focus()
  }
  function editControls(){
    el('preview').disabled=el('send').disabled=!broken
  }
  function edit(retain){
    if(retain&&design){[layout,broken]=design}
    else {layout=mode==='shared'?layout:'132';broken=''}
    mode='edit'
    show()
  }
  function start(focus=true){
    correct=0;step=0
    const bits=location.hash.match(/^#try-([1-6]{1,4})-([A-F]{1,2})$/)
    if(bits&&bundles.includes(bits[1])&&new Set(bits[2]).size===bits[2].length){
      mode='shared';layout=bits[1];broken=bits[2]
      show(focus)
    }else play(focus)
  }
  for(let n=0;n<=5;n++){
    const btn=document.createElement('button')
    btn.type='button';btn.textContent=n;btn.dataset.value=n
    btn.setAttribute('aria-label',n+(n===1?' lamp stays lit':' lamps stay lit'))
    btn.addEventListener('click',()=>guess(n))
    el('choices').append(btn)
  }
  el('next').onclick=()=>{
    if(!answered)return
    if(mode==='run'&&step<2){step++;play()}
    else edit(mode==='test')
  }
  el('design').onclick=()=>edit(mode==='test')
  el('again').onclick=()=>{step=correct=0;play()}
  el('shuffle').onclick=()=>{
    layout=bundles[(bundles.indexOf(layout)+1)%bundles.length]
    show(false)
  }
  el('preview').onclick=()=>{
    if(!broken)return
    design=[layout,broken];mode='test';show()
  }
  el('send').onclick=async()=>{
    if(!broken||mode!=='edit')return
    const current=++serial
    const link=root+'#try-'+layout+'-'+broken
    message('')
    try{
      await navigator.clipboard.writeText(link)
      if(current===serial)message('Puzzle link copied. Your friend gets the question first.')
    }catch{
      if(current!==serial)return
      message('Select and copy your puzzle link.')
      el('manual').hidden=false;el('manual').value=link;el('manual').select()
    }
  }
  window.addEventListener('hashchange',()=>start())
  el('game').hidden=false
  el('paper').hidden=true
  start(false)
})()
