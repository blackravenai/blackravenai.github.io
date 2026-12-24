(() => {
  'use strict'
  const el = id => document.getElementById(id)
  // All three Detective examples use a single label. Never include answers or coordinates.
  if (location.search === '?via=detective') {
    for (const link of document.querySelectorAll('.stores a')) {
      link.href = link.href.replace('cq_beep_test', 'cq_beep_case')
      const image = link.querySelector('img')
      image.src = 'case-' + image.getAttribute('src')
    }
  }
  // Loan-kit cards carry a shared campaign label. No pair, answer or lock ID goes to a store.
  const paper = location.search === '?via=paper'
  if (paper) {
    for (const a of document.querySelectorAll('.stores a')) {
      a.href = a.href.replace('cq_beep_test', 'cq_paper_probe')
    }
    // Standard desktop QR codes have the ordinary tester label.
    for (const tag of document.querySelectorAll('.stores .scan')) tag.remove()
    el('paper-check').hidden = false
    el('paper-link').href = '../../warm-ups/three-beeps/'
    el('paper-link').textContent = 'Play all eight cards →'
  }
  const letters = 'abcdefghij'
  const numbers = [9, 10, 11, 12]
  const examples = [['e9', 'f9'], ['a10', 'e10'], ['d11', 'd12'], ['f12', 'j12'], ['c10', 'h10'], ['b11', 'd11']]
  const pins = new Map()
  const textMode = el('text-mode')
  const fields = [el('address-a'), el('address-b')]
  const rows = el('connections')
  const strip = address => (letters.indexOf(address[0]) < 5 ? 'a' : 'f') + address.slice(1)
  const ends = address => {
    const part = strip(address)
    return part + '–' + (part[0] === 'a' ? 'e' : 'j') + part.slice(1)
  }
  const hole = i => i >= 0 && i < 40
  let pair, guessing, probe, index = 0, audio, version = 0
  const activePair = () => pair.join(' + ')
  const connected = () => strip(pair[0]) === strip(pair[1])
  const newPair = () => {
    version++
    el('manual').hidden = true
    el('manual').value = ''
    el('feedback').textContent = textMode.checked
      ? 'Shares this pair in text mode with the answer hidden.'
      : 'Your friend gets the pair without the answer.'
  }
  function playTone() {
    if (!el('sound').checked || !connected()) return
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)()
      if (audio.state === 'suspended') audio.resume().catch(() => {})
      const source = audio.createOscillator(), level = audio.createGain(), at = audio.currentTime
      source.type = 'sine'
      source.frequency.value = 890
      level.gain.setValueAtTime(0, at)
      level.gain.linearRampToValueAtTime(0.065, at + 0.012)
      level.gain.setValueAtTime(0.065, at + 0.14)
      level.gain.linearRampToValueAtTime(0, at + 0.18)
      source.connect(level).connect(audio.destination)
      source.start(at)
      source.stop(at + 0.19)
    } catch {
      el('sound').checked = false
      el('sound').disabled = true
      el('sound').parentElement.append(' unavailable')
    }
  }
  function showAddresses() {
    const on = textMode.checked
    el('bench').classList.toggle('by-address', on)
    el('addresses').hidden = !on
    el('board').hidden = on
    el('explore').hidden = on || guessing
    const reading = el('reading')
    rows.replaceChildren()
    rows.hidden = !on || guessing
    reading.removeAttribute('tabindex')
    reading.removeAttribute('aria-describedby')
    if (!on) return
    fields.forEach((field, i) => {
      for (const option of field.options) option.disabled = option.value === pair[1-i]
      field.value = pair[i]
    })
    if (guessing) return
    // Group the occupied strips, with every hole named explicitly after the guess.
    for (const [i, address] of pair.entries()) {
      if (i === 1 && connected()) break
      const names = [...pins.keys()].filter(name => strip(name) === strip(address))
      const item = document.createElement('li')
      const title = document.createElement('strong')
      title.textContent = connected() ? 'Both probes' : 'Probe ' + 'AB'[i]
      item.append(title, connected() ? ' touch' : ' touches', ' the strip connecting ' + names.join(', ') + '.')
      rows.append(item)
    }
    reading.tabIndex = -1
    reading.setAttribute('aria-describedby', 'why connections')
  }
  function markPins() {
    showAddresses()
    for (const [name, pin] of pins) {
      const here = pair.indexOf(name)
      const side = pair.findIndex(v => strip(v) === strip(name))
      const badge = here === -1 ? '' : 'AB'[here]
      if (badge) pin.dataset.probe = badge
      else delete pin.dataset.probe
      if (!guessing && side !== -1) pin.dataset.band = connected() ? 'joined' : 'AB'[side]
      else delete pin.dataset.band
      pin.setAttribute('aria-label', name + (badge ? ', probe ' + badge : '') +
        (!guessing && side !== -1 ? ', on strip ' + ends(name) : ''))
      pin.disabled = guessing
      pin.tabIndex = name === pair[probe] ? 0 : -1
    }
    el('pair').textContent = activePair()
    for (const [i, id] of ['a', 'b'].entries()) {
      el(id).textContent = id.toUpperCase() + ' · ' + pair[i]
      el(id).setAttribute('aria-pressed', String(probe === i))
    }
    el('board-guide').textContent = guessing ? 'Choose Beep or Silence to reveal the strips.' :
      'Tap a hole to move ' + 'AB'[probe] + '. Or use arrow keys and Enter.'
    el('tip').textContent = 'Moving ' + 'AB'[probe] + '. Select the other probe to switch.'
  }
  // Match the whole opening pair. Two walkthroughs start at e9 and take different paths.
  const readings = {
    'j11-e11': {
      stops: ['e11', 'g11', 'g10'],
      hints: [
        'Leave A at j11. Move B across the gap, still on 11.',
        'What changes if B moves just one hole left?',
        'Only g11 shared the strip with j11. The gap blocks e11, while g10 has a different number.'
      ]
    },
    'a11-g11': {
      stops: ['g11', 'e11', 'e10'],
      hints: [
        'Keep the number 11. What happens if B crosses the gap?',
        'Move B just one hole sideways. Will the meter still beep?',
        'Only e11 shared a strip with a11. The gap separated g11, and e10 was one strip over.'
      ]
    },
    'e9-f9': {
      stops: ['f9', 'a9', 'e10'],
      hints: [
        'Now try a9. Could a hole four spaces away be connected?',
        'What if B sits right beside e9 but the number changes?',
        'Only a9 shared the strip. Both neighbors were silent. The metal underneath matters more than distance.'
      ]
    },
    'e9-e12': {
      stops: ['e12', 'a9', 'f9'],
      hints: [
        'Those are the two holes for the resistor in Blink. Leave A at e9. Will moving B farther away to a9 make the meter beep?',
        'Now move B to f9, right beside e9. Both holes have the number 9. Is that enough?',
        'Only a9 beeped. It already connects to e9. Blink uses e9 and e12 so the resistor can bridge two different strips.'
      ],
      blink: true
    },
    'a9-e9': {
      stops: ['e9', 'f9', 'a10'],
      hints: [
        'Move B one hole from e9 to f9. Does the strip reach across the gap?',
        'Bring B back to the same side as A. Will the neighbor at a10 beep?',
        'Only e9 beeped. It shares a strip with a9. The gap separates f9, and a10 sits on the next strip.'
      ],
      blink: true
    },
    'a11-e11': {
      stops: ['e11', 'g11', 'a12'],
      hints: [
        'The loose leg reached the right strip. Keep 11 and cross the gap to g11. Will it still beep?',
        'Try a12, right next to a11. Do neighbors on this side always connect?',
        'Only e11 beeped. The gap cuts off g11. The number puts a12 on a different strip.'
      ]
    }
  }
  const replay = el('see-blink')
  const defaultLink = replay.getAttribute('href'), defaultLabel = replay.textContent
  let trial = -1, lesson
  function refreshTrial() {
    el('trial').hidden = trial < 0
    el('compare').hidden = trial < 0 || guessing
    replay.hidden = trial !== 2 || guessing
    el('trace').hidden = trial < 0
    el('trace').replaceChildren()
    if (trial < 0) return
    const { stops, hints, blink } = lesson
    replay.href = blink ? '../blink/?t=5.2&via=meter' : defaultLink
    replay.textContent = blink ? 'See the resistor at e9 and e12 in Blink →' : defaultLabel
    el('trial').textContent = 'Reading ' + (trial + 1) + ' of 3 · A stays at ' + pair[0]
    // Keep future readings hidden, including when sharing an unsolved pair.
    stops.forEach((name, i) => {
      const row = document.createElement('li')
      const revealed = i < trial || (i === trial && !guessing)
      const result = revealed ? (strip(pair[0]) === strip(name) ? 'Beep' : 'Silent') : '?'
      row.textContent = i > trial ? 'Step ' + (i + 1) : name + ' · ' + result
      if (i === trial) row.setAttribute('aria-current', 'step')
      el('trace').append(row)
    })
    el('compare-hint').textContent = hints[trial]
    el('compare-next').textContent = trial < stops.length - 1
      ? 'Move B to ' + stops[trial + 1] + ' and predict →' : 'Try the three readings again'
  }
  function askReading(step) {
    ask([pair[0], lesson.stops[step]], step)
    el('yes').focus()
  }
  function followReading(which, name) {
    // Moving B to the suggested hole should ask the same question as the button.
    if (which !== 1 || guessing || trial < 0 || lesson.stops[trial + 1] !== name) return false
    askReading(trial + 1)
    return true
  }
  el('compare-next').addEventListener('click', () => {
    if (trial < 0 || guessing) return
    askReading((trial + 1) % lesson.stops.length)
  })
  function ask(next, step = -1) {
    trial = step
    pair = [...next]
    if (paper) el('paper-win').hidden = true
    guessing = true
    refreshTrial()
    probe = 1
    newPair()
    markPins()
    el('guess').hidden = false
    el('explore').hidden = true
    el('reading').textContent = '?'
    el('why').textContent = 'Are ' + pair[0] + ' and ' + pair[1] + ' connected under the plastic?'
  }
  function reveal(answer) {
    const first = guessing
    if (paper) el('paper-win').hidden = false
    guessing = false
    refreshTrial()
    el('guess').hidden = true
    el('explore').hidden = false
    markPins()
    const verdict = first ? (answer === connected() ? 'You got it. ' : 'Here’s why. ') : ''
    el('reading').textContent = connected() ? 'BEEP' : 'SILENCE'
    const crossed = strip(pair[0])[0] !== strip(pair[1])[0]
    const why = connected() ? 'Both probes touch the same strip, ' + ends(pair[0]) + '.' :
      (crossed ? 'The center gap separates ' : 'Different numbers put the probes on different strips, ') +
      ends(pair[0]) + ' and ' + ends(pair[1]) + '.'
    el('why').textContent = verdict + why
    playTone()
    if (first) el(textMode.checked ? 'reading' : 'b').focus({preventScroll:true})
  }
  function choose(name) {
    if (guessing) return
    const hit = pair.indexOf(name)
    if (hit !== -1) {
      probe = hit
      markPins()
      el('tip').textContent = 'Probe ' + 'AB'[probe] + ' selected. Tap an empty hole to move it.'
      return
    }
    if (followReading(probe, name)) return
    trial = -1
    pair[probe] = name
    newPair()
    reveal()
  }
  for (const [row, letter] of [...letters].entries()) {
    if (letter === 'f') {
      const gap = document.createElement('div')
      gap.className = 'trench'
      gap.setAttribute('aria-hidden', 'true')
      el('pins').append(gap)
    }
    const line = document.createElement('div')
    line.className = 'pinrow'
    const label = document.createElement('span')
    label.textContent = letter
    label.setAttribute('aria-hidden', 'true')
    line.append(label)
    for (const [column, number] of numbers.entries()) {
      const name = letter + number
      const pin = document.createElement('button')
      pin.type = 'button'
      pin.className = 'pin' + ('af'.includes(letter) ? ' start' : 'ej'.includes(letter) ? ' end' : '')
      pin.title = name
      pin.addEventListener('click', () => choose(name))
      pin.addEventListener('keydown', event => {
        const delta = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-4, ArrowDown:4}[event.key]
        if (!delta) return
        event.preventDefault()
        const target = row * 4 + column + delta
        if (!hole(target) || column === 3 && delta === 1 || column === 0 && delta === -1) return
        const next = pins.get(letters[Math.floor(target / 4)] + numbers[target % 4])
        for (const button of pins.values()) button.tabIndex = button === next ? 0 : -1
        next.focus()
      })
      pins.set(name, pin)
      line.append(pin)
    }
    el('pins').append(line)
  }
  for (const [i, field] of fields.entries()) {
    for (const name of pins.keys()) field.add(new Option(name, name))
    field.addEventListener('change', () => {
      const next = [...pair]
      if (!pins.has(field.value) || field.value === next[1-i]) {
        field.value = pair[i]
        return
      }
      if (followReading(i, field.value)) return
      next[i] = field.value
      ask(next)
    })
  }
  textMode.addEventListener('change', () => {
    newPair()
    showAddresses()
  })
  el('yes').addEventListener('click', () => reveal(true))
  el('no').addEventListener('click', () => reveal(false))
  for (const [i,id] of ['a','b'].entries()) {
    el(id).addEventListener('click', () => {probe = i; markPins()})
  }
  el('example').addEventListener('click', () => {
    do {index = (index + 1) % examples.length} while (examples[index].join('+') === pair.join('+'))
    ask(examples[index])
    el('yes').focus({preventScroll:true})
  })
  el('copy').addEventListener('click', async () => {
    const stamp = version
    const link = document.querySelector('link[rel=canonical]').href +
      (textMode.checked ? '#text-' : '#') + pair.join('-')
    try {
      await navigator.clipboard.writeText(link)
      if (stamp === version) el('feedback').textContent = 'Copied ' + activePair() + ' with the answer hidden.'
    } catch {
      if (stamp !== version) return
      el('feedback').textContent = 'Select and copy this puzzle link.'
      el('manual').value = link
      el('manual').hidden = false
      el('manual').select()
    }
  })
  function readPuzzle() {
    if (location.hash === '#more' && pair) return
    const incoming = location.hash.slice(1).split('-')
    const isText = incoming[0] === 'text'
    if (isText) incoming.shift()
    const valid = incoming.length === 2 && incoming[0] !== incoming[1] && incoming.every(v => pins.has(v))
    textMode.checked = valid && isText
    index = Math.max(0, examples.findIndex(x => x.join('-') === incoming.join('-')))
    const first = valid ? incoming : examples[0]
    lesson = (valid || !location.hash) && readings[first.join('-')]
    ask(first, lesson ? 0 : -1)
  }
  window.addEventListener('hashchange', readPuzzle)
  readPuzzle()
  document.querySelector('.tester').hidden = false
  el('challenge').hidden = false
})()
