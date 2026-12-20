(() => {
  // Match the opening example to the directory that linked to it.
  // Use only a fixed store campaign. No cookies or per-visitor identifiers.
  const preview = location.search === "?try=repair";
  if (!document.referrer && !preview) return;
  let source;
  try { source = new URL(document.referrer || location.href); } catch { return; }
  const root = "/apps/circuit-quest/";
  const landing = location.pathname === root;
  const puzzle = location.pathname === root + "hold-the-light/";
  const morse = location.pathname === root + "morse/";
  if (!(landing || puzzle || morse)) return;

  // A lab link keeps its source only when followed from this app page.
  // A copied link from another site cannot set the campaign by itself.
  const fromLanding = puzzle && source.origin === location.origin && source.pathname === root;
  const syntax = source.origin === "https://www.syntaxarcade.games" ||
    (fromLanding && location.search === "?via=syntax");
  const breakpoint = source.origin === "https://breakpoint.games" ||
    (fromLanding && location.search === "?via=breakpoint");
  const listicle = landing && source.origin === "https://listicle.fulinlabs.com";
  const inquirer = landing && source.origin === "https://appinquirer.com";
  // An explicit demo keeps ordinary store links. Leave deep links and tagged visits alone.
  const review = landing && !location.search && !location.hash && source.origin === "https://iapp4me.com";
  const repair = review || (landing && preview);
  if (!repair && !inquirer && !listicle && !breakpoint && !(syntax && (landing || puzzle))) return;
  const campaign = review ? "cq_iapp4me" : inquirer ? "cq_appinquirer" : listicle ? "cq_listicle" : syntax ? "cq_syntax_arcade" : "cq_breakpoint";
  const via = review ? "iapp4me" : inquirer ? "inquirer" : listicle ? "listicle" : syntax ? "syntax" : "breakpoint";

  if (repair) {
    const hero = document.querySelector(".hero-copy");
    const template = document.getElementById("repair-choice");
    const shot = document.querySelector(".hero-shot");
    const reel = document.getElementById("repair-recording");
    if (!hero || !template || !shot || !reel) return;
    const pick = template.content.firstElementChild.cloneNode(true);
    const buttons = pick.querySelectorAll("button");
    const status = pick.querySelector('[role="status"]');
    buttons.forEach((button, index) => {
      button.addEventListener("click", () => {
        for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
        status.textContent = index === 1
          ? "It lights up! The LED was backwards. Now the meter reads 9.1 mA."
          : "Still dark. A bigger resistor limits current. It can’t turn a backwards LED around. Try the other move.";
      });
    });
    hero.querySelector(".eyebrow").textContent = "Repair Shop";
    const title = hero.querySelector("h1");
    title.replaceChildren("It never", document.createElement("br"), document.createElement("span"));
    title.lastElementChild.textContent = "lit.";
    hero.querySelector(".lead").replaceWith(pick);
    hero.querySelector(".hero-detail").textContent = "The next LED flashes once, then dies. Open Hub → Playground → Repair Shop in Circuit Quest to find out why.";
    const jump = hero.querySelector('a[href="#hunt"]');
    jump.href = "#repair-replay";
    jump.textContent = "Watch the 7-second fix ↓";
    const play = hero.querySelector('a[href="#first-puzzle"]');
    play.href = "repair-shop/one-move.html";
    play.textContent = "Take the two-part meter challenge →";
    shot.replaceChildren(reel.content.cloneNode(true));
    if (!review) return;
  } else if (inquirer) {
    // App Inquirer leads with Bug Hunt. Reuse the exact two turns in the public replay.
    const hero = document.querySelector(".hero-copy");
    const template = document.getElementById("combo-choice");
    const shot = document.querySelector(".hero-shot");
    const reel = document.getElementById("combo-recording");
    if (hero && template && shot && reel) {
      const pick = template.content.firstElementChild.cloneNode(true);
      const buttons = pick.querySelectorAll("button");
      const status = pick.querySelector('[role="status"]');
      for (const button of buttons) {
        button.addEventListener("click", () => {
          for (const other of buttons) {
            other.setAttribute("aria-pressed", String(other === button));
          }
          const result = button.textContent === "50" ? "You called it!" : "The hit shows 50.";
          status.textContent = result + " Blind Build starts at 45. The streak adds 10%, so 49.5 rounds to 50.";
        });
      }
      hero.querySelector(".eyebrow").textContent = "Bug Hunt";
      const title = hero.querySelector("h1");
      title.replaceChildren("Same LED.", document.createElement("br"), document.createElement("span"));
      title.lastElementChild.textContent = "Double hit?";
      hero.querySelector(".lead").replaceWith(pick);
      hero.querySelector(".hero-detail").textContent = "Try Bug Hunt free. No kit or account needed.";
      const jump = hero.querySelector('a[href="#hunt"]');
      jump.href = "#combo-replay";
      jump.textContent = "Watch both hits in 12 seconds ↓";
      const play = hero.querySelector('a[href="#first-puzzle"]');
      play.href = "resistor-challenge/#blind";
      play.textContent = "Wire the winning move in your browser →";
      shot.replaceChildren(reel.content.cloneNode(true));
    }
  } else if (listicle) {
    const warmup = document.querySelector('.hero-copy a[href="#first-puzzle"]');
    if (warmup) {
      warmup.href = "stop-on-gold/pass-the-blink/?duel=spark";
      warmup.textContent = "Can you read three flashes that look like one? →";
    }
  } else if (landing) {
    const lead = document.querySelector(".hero-copy .lead");
    const link = document.querySelector('.hero-copy a[href="#first-puzzle"]');
    const target = "hold-the-light/?via=" + via;
    if (lead && link) {
      const template = document.getElementById("blink-choice");
      if (syntax && template) {
        // A short prediction using the same HIGH and LOW pair as Hold the Light.
        const pick = template.content.firstElementChild.cloneNode(true);
        const buttons = pick.querySelectorAll("button");
        const status = pick.querySelector('[role="status"]');
        buttons.forEach((button, index) => {
          button.addEventListener("click", () => {
            buttons.forEach((other) => {
              const chosen = other === button;
              other.setAttribute("aria-pressed", String(chosen));
              other.querySelector("code").textContent = chosen ? "delay(2000)" : "delay(500)";
            });
            pick.dataset.hold = index === 0 ? "on" : "off";
            status.textContent = index === 0
              ? "You got it. Two seconds of light, then ½ second of darkness."
              : "Now it stays dark for two seconds. Try the delay after HIGH.";
          });
        });
        lead.replaceWith(pick);
        link.textContent = "Try both delays in the Blink puzzle →";
      } else {
        lead.textContent = "Your LED blinks too fast. Which delay keeps it on for two seconds?";
        link.textContent = "Try the Blink puzzle in your browser →";
      }
      link.href = target;
    }
    const lesson = document.querySelector('a[href="hold-the-light/"]');
    if (lesson) lesson.href = target;
  }

  const label = landing ? "cq_owned_landing" : morse ? "cq_morse" : "cq_tweak_light";
  for (const link of document.links) {
    if (!link.href.includes(label)) continue;
    const url = new URL(link.href);
    const ios = url.origin === "https://apps.apple.com" &&
      url.pathname === "/app/apple-store/id6819515995" && url.searchParams.get("ct") === label;
    const play = url.origin === "https://play.google.com" &&
      url.pathname === "/store/apps/details" && url.searchParams.get("id") === "com.blackravenai.circuitquest" &&
      new URLSearchParams(url.searchParams.get("referrer")).get("utm_campaign") === label;
    if (!ios && !play) continue;
    link.href = link.href.replace(label, campaign);
    const code = link.querySelector("img.scan-code");
    if (code) {
      const folder = landing ? "assets/" : "../assets/";
      code.src = folder + "scan-" + via + (ios ? "-ios.png" : "-play.png");
    }
  }
})();
