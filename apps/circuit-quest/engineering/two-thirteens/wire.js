(() => {
 'use strict'
 const el = id => document.getElementById(id)
 const picks = [...el('picks').querySelectorAll('button')]
 const still = el('diagram')
 let step = 0, locked = false, points = 0
 function draw(focus) {
  locked = false
  el('stage').textContent = step ? '02 / 02 · The spare hole' : '01 / 02 · Spot the difference'
  el('prompt').textContent = step ? 'Move the ground wire from d13. Where will the LED still blink?' : 'Which label points to a breadboard hole?'
  const labels = step ? [['c13','One row up'],['f13','Across the gap']] : [['D13','Capital D'],['d13','Lowercase d']]
  for (const [i,b] of picks.entries()) {
   b.disabled = false
   b.removeAttribute('aria-pressed')
   b.firstElementChild.textContent = labels[i][0]
   b.lastElementChild.textContent = labels[i][1]
  }
  el('again').hidden = true
  el('hint').hidden = !step
  el('feedback').textContent = el('explain').textContent = ''
  el('picks').hidden = false
  still.toggleAttribute('hidden', !step)
  still.dataset.lit = 'no'
  el('lead').setAttribute('d','M199 76H226')
  el('desc').textContent = 'Ground at d13. The short LED leg is at e13. Choose c13 or f13 for ground.'
  if (focus) el('prompt').focus()
 }
 function vote(i) {
  if (locked) return
  locked = true
  const correct = i === (step ? 0 : 1)
  if (correct) points++
  picks.forEach((b,n) => { b.setAttribute('aria-pressed',String(i===n)); b.disabled = true })
  if (!step) {
   el('feedback').textContent = correct ? 'Right. The little d is a row.' : 'Look at the letter. The hole is d13.'
   el('explain').textContent = 'D13 is a digital pin on the Uno. Lowercase d13 is a breadboard address. The black wire joins d13 to ground, one hole above the short LED leg.'
  } else {
   still.dataset.lit = correct ? 'yes' : 'no'
   el('lead').setAttribute('d', correct ? 'M199 50H226' : 'M199 162H226')
   el('desc').textContent = correct ? 'Ground at c13. The shared strip reaches e13. The LED can blink.' : 'Ground at f13. The gap breaks the connection. The LED stays dark.'
   el('feedback').textContent = (correct ? 'c13 keeps the blink.' : 'f13 leaves the LED dark.') + '  ·  ' + points + ' / 2'
   el('explain').textContent = 'c13, d13 and e13 share a metal strip. The center gap cuts f13 off from the short leg. The column number alone can fool you.'
  }
  el('again').textContent = step ? 'Play again ↺' : 'Move the wire →'
  el('again').hidden = false
 }
 picks.forEach((b,i) => b.onclick = () => vote(i))
 el('again').onclick = () => {
  if (!locked) return
  step = 1-step
  if (!step) points = 0
  draw(true)
 }
 const url = document.querySelector('link[rel=canonical]').href
 const text = 'One light, two 13s. Is D13 or d13 the breadboard hole?'
 el('send').hidden = false
 el('send').onclick = async () => {
  el('manual').hidden = true
  el('notice').textContent = ''
  try {
   if (navigator.share) { await navigator.share({title:'One light. Two 13s.',text,url}); return }
   await navigator.clipboard.writeText(text+'\n'+url)
   el('notice').textContent = 'Challenge copied.'
  } catch(e) {
   if (e.name === 'AbortError') return
   el('manual').value = text+'\n'+url
   el('manual').hidden = false
   el('manual').select()
   el('notice').textContent = 'Copy the selected challenge.'
  }
 }
 draw(false)
})()
