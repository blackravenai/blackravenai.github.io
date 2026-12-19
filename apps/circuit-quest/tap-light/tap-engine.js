(() => {
  "use strict";
  function wire(p, pin, q, target, color) {
    return {from: {p, pin}, to: {p: q, pin: target}, color, kind: "wire"};
  }
  function part(ref, partId, col) {
    const slot = col ? {surface: "breadboard", col, row: "e"} : {surface: "free", col: 0};
    return {ref, partId, slot, position: [col ? col - 15.5 : 0, 0, 0]};
  }
  function build(gaps) {
    const ms = Array.isArray(gaps) && gaps.length === 3 && [gaps[0], gaps[1], gaps[2]];
    if (!ms || !ms.every(n => Number.isInteger(n) && n >= 400 && n <= 1600 && n % 50 === 0)) {
      throw new TypeError("Use three tap intervals from 400 to 1600 ms in steps of 50 ms.");
    }
    const code = [
      "// Tap Light | Circuit Quest",
      "// Watch LED1 in the app or the built-in L light on an Uno R3.",
      "const int LED = 13;",
      "const int FLASH_MS = 150;",
      "",
      "void setup() {",
      "  pinMode(LED, OUTPUT);",
      "}",
      "",
      "// Each gap goes from the start of one flash to the start of the next.",
      "void tap(int gapMs) {",
      "  digitalWrite(LED, HIGH);",
      "  delay(FLASH_MS);",
      "  digitalWrite(LED, LOW);",
      "  delay(gapMs - FLASH_MS);  // Rest for the part left after the flash.",
      "}",
      "",
      "void loop() {",
      "  while (true) {",
      ...ms.map(n => "    tap(" + n + ");"),
      "    tap(FLASH_MS + 2000);  // Keep the light off for two seconds.",
      "  }",
      "}",
      ""
    ].join("\n");
    return {
      format: "ohm.build", version: 1, catalogVersion: 1,
      build: {
        name: "Tap Light",
        summary: "In Test, choose My code and run the simulation. Watch the red LED repeat your four taps. Try changing the first interval to 1000 ms.",
        difficulty: "starter", icon: "bulb", accent: "flux", supplyVoltage: 5,
        simProgram: "blink",
        placements: [
          part("UNO", "arduino-uno"), part("BB", "breadboard-half"),
          {...part("R1", "resistor", 10), value: 220}, part("LED1", "led-red", 12)
        ],
        connections: [
          wire(0, "D13", 2, "a", "#5ac8fa"),
          wire(2, "b", 3, "anode", "#ffc93c"),
          wire(3, "cathode", 0, "GND", "#2b3446")
        ],
        code, tags: ["timing", "led", "rhythm"], estMinutes: 3
      }
    };
  }
  const api = {build};
  if (typeof window !== "undefined") window.TapCode = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
