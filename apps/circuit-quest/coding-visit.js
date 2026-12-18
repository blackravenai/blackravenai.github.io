(() => {
  // Offer a coding puzzle to readers arriving from the coding-games directory.
  // Use only a fixed store campaign. No cookies or per-visitor identifiers.
  if (!document.referrer) return;
  let source;
  try { source = new URL(document.referrer); } catch { return; }
  const root = "/apps/circuit-quest/";
  const landing = location.pathname === root;
  const puzzle = location.pathname === root + "hold-the-light/";
  const morse = location.pathname === root + "morse/";
  const fromLanding = puzzle && location.search === "?via=breakpoint" &&
    source.origin === location.origin && source.pathname === root;
  if (!(landing || puzzle || morse) || !(source.origin === "https://breakpoint.games" || fromLanding)) return;

  if (landing) {
    const lead = document.querySelector(".hero-copy .lead");
    const link = document.querySelector('.hero-copy a[href="#first-puzzle"]');
    if (lead && link) {
      lead.textContent = "Your LED blinks too fast. Which delay keeps it on for two seconds?";
      link.textContent = "Try the Blink puzzle in your browser →";
      link.href = "hold-the-light/?via=breakpoint";
    }
    const lesson = document.querySelector('a[href="hold-the-light/"]');
    if (lesson) lesson.href = "hold-the-light/?via=breakpoint";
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
    link.href = link.href.replace(label, "cq_breakpoint");
    const code = link.querySelector("img.scan-code");
    if (code) {
      const folder = landing ? "assets/" : "../assets/";
      code.src = folder + (ios ? "scan-breakpoint-ios.png" : "scan-breakpoint-play.png");
    }
  }
})();
