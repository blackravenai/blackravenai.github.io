// Keep the regular replay intact when someone shares a video timestamp.
(() => {
  'use strict'
  const params = new URLSearchParams(location.search)
  if (params.get('via') !== 'meter' || params.get('t') !== '5.2') return
  document.getElementById('film-intro').hidden = true
  document.getElementById('from-meter').hidden = false
  for (const link of document.querySelectorAll('#build .store')) {
    link.href = link.href.replace('cq_blink_replay', 'cq_meter_blink')
    const img = link.querySelector('img')
    img.src = img.getAttribute('src').replace('film-', 'meter-')
  }
})()
