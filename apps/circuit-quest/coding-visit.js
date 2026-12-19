(() => {
  // Offer a coding puzzle to readers arriving from coding-game directories.
  // Use only a fixed store campaign. No cookies or per-visitor identifiers.
  if (!document.referrer) return;
  let source;
  try { source = new URL(document.referrer); } catch { return; }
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
  if (!listicle && !breakpoint && !(syntax && (landing || puzzle))) return;
  const campaign = listicle ? "cq_listicle" : syntax ? "cq_syntax_arcade" : "cq_breakpoint";
  const via = listicle ? "listicle" : syntax ? "syntax" : "breakpoint";

  if (listicle) {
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
