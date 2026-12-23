(() => {
  const $ = id => document.getElementById(id);
  const targets = [25,75,40,60,20,80];
  const keys = ['ember','nova','moon','sun','bolt','flare'];
  const goal = new URL(location.href).searchParams.get('goal');
  const relay = keys.includes(goal);
  const canonical = document.querySelector('link[rel="canonical"]').href;
  const slider = $('duty');
  const answers = [...$('vote').querySelectorAll('button')];
  const current = percent => Number((13.6 * percent / 100).toFixed(2)) + ' mA';
  let active = relay ? keys.indexOf(goal) : 0;
  let round = 0;
  const viaClip = !relay && location.search === '?via=clip';
  if (relay || viaClip) {
    for (const platform of ['apple','android']) {
      const link = $(platform).href.replace('cq_led_average',relay?'cq_led_relay':'cq_led_clip');
      $(platform).href = $('qr-'+platform).href = link;
      $('qr-'+platform).querySelector('img').src=(relay?'relay-':'clip-')+platform+'.png';
    }
  }
  function update(){
    const value = Number(slider.value), target = targets[active];
    $('down').disabled = value <= 5;
    $('up').disabled = value >= 95;
    $('onTime').textContent = value * 10 + ' ms on';
    $('offTime').textContent = (100 - value) * 10 + ' ms off';
    slider.setAttribute('aria-valuetext', value + '% on, ' + value * 10 + ' milliseconds');
    $('fill').style.width = value + '%';
    $('fill').style.setProperty('--unit', 500 / value + '%');
    $('avg').textContent = current(value);
    $('math').textContent = '13.6 mA × ' + value + '% ≈ ' + current(value);
    $('hint').textContent = value === target
      ? 'You got it. ' + value * 10 + ' ms on, ' + (100-value) * 10 + ' ms off. The cycle still takes one second.'
      : value > target ? 'Too high. Shorten the light pulse.' : 'Too low. Give the light more time.';
  }
  function play(){
    round++;
    $('lab').hidden = false;
    const t = targets[active];
    $('target').textContent=current(t);
    $('task').textContent = t === 25 ? 'Can you halve the average?' : 'Can you get to ' + current(t) + '?';
    $('status').textContent = '';
    $('manual').hidden = true;
    $('manual').value = '';
    slider.value = 50;
    update();
    $('task').focus({preventScroll:true});
    $('lab').scrollIntoView({block:'nearest'});
  }
  $('vote').hidden = false;
  answers.forEach(b => b.onclick=()=>{
    answers.forEach(el=>el.setAttribute('aria-pressed',String(el === b)));
    $('feedback').textContent = (b.value==='yes' ? 'Exactly. ' : 'It can. ') + 'The meter shows one instant. Over a full second, half at 13.6 mA and half at zero averages about 6.8 mA.';
    if($('lab').hidden) play();
  });
  $('down').onclick = () => {slider.stepDown();update()};
  $('up').onclick = () => {slider.stepUp();update()};
  slider.oninput = update;
  $('again').onclick = () => {active=(active+1)%targets.length;play()};
  $('send').onclick = async() => {
    const attempt = round;
    const url = canonical+'?goal='+keys[active];
    const text = 'One blink per second. Can you get the LED to average ' + current(targets[active]) + ' in Circuit Quest?';
    $('status').textContent = '';
    $('manual').hidden = true;
    if(navigator.share){
      try {await navigator.share({title:'The blinking LED challenge',text,url});return}
      catch(e){if(e.name==='AbortError'||round!==attempt)return}
    }
    try {
      await navigator.clipboard.writeText(text+' '+url);
      if(round === attempt)$('status').textContent='Copied the challenge without the answer.';
    } catch {
      if(round!==attempt)return;
      $('manual').hidden=false;
      $('manual').value=text+' '+url;
      $('manual').focus();
      $('manual').select();
      $('status').textContent='Copy this challenge to send it.';
    }
  };
  $('print').hidden=false;
  $('print').onclick=()=>window.print();
})();
