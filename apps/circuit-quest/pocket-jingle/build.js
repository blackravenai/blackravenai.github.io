// Six digit IDs map to an octave of C major pentatonic, with C at both ends.
(() => {
  "use strict";
  const pitch = [262, 294, 330, 392, 440, 523];
  const note = ["C4", "D4", "E4", "G4", "A4", "C5"];
  function wire(p, pin, q, target, color) {
    return {from: {p, pin}, to: {p: q, pin: target}, color, kind: "wire"};
  }
  function part(ref, partId, col) {
    const slot = col ? {surface: "breadboard", col, row: "e"} : {surface: "free", col: 0};
    return {ref, partId, slot, position: [col ? col - 15.5 : 0, 0, 0]};
  }
  window.jingleBuild = sequence => {
    if (typeof sequence !== "string" || sequence.length !== 6 || /[^1-6]/.test(sequence)) {
      throw new TypeError("Choose exactly six notes, each from 1 through 6.");
    }
    const lines = [...sequence].map(id =>
      "    playNote(" + pitch[id-1] + ");  // " + note[id-1]
    );
    const code = [
      "// Pocket Jingle | Six notes, six flashes",
      "// Try changing GAP_MS from 80 to 160.",
      "const int PIEZO = 8;",
      "const int LIGHT = 12;",
      "const int NOTE_MS = 240;",
      "const int GAP_MS = 80;",
      "",
      "void setup() {",
      "  pinMode(PIEZO, OUTPUT);",
      "  pinMode(LIGHT, OUTPUT);",
      "}",
      "",
      "void playNote(int hz) {",
      "  tone(PIEZO, hz);",
      "  digitalWrite(LIGHT, HIGH);",
      "  delay(NOTE_MS);",
      "  noTone(PIEZO);",
      "  digitalWrite(LIGHT, LOW);",
      "  delay(GAP_MS);",
      "}",
      "",
      "void loop() {",
      "  while (true) {",
      ...lines,
      "    delay(1000);  // Pause before the next phrase.",
      "  }",
      "}",
      ""
    ].join("\n");
    return {
      format: "ohm.build", version: 1, catalogVersion: 1,
      build: {
        name: "Pocket Jingle " + sequence,
        summary: "Watch LED1 flash once per note in Test → My code. Change GAP_MS from 80 to 160. What happens to the space between flashes?",
        difficulty: "starter", icon: "bulb", accent: "flux", supplyVoltage: 5,
        simProgram: "none",
        placements: [
          part("UNO", "arduino-uno"), part("BB", "breadboard-half"),
          {...part("R1", "resistor", 11), value: 220},
          part("LED1", "led-red", 14), part("BUZ1", "buzzer-passive", 21)
        ],
        connections: [
          wire(0, "D12", 2, "a", "#5ac8fa"),
          wire(2, "b", 3, "anode", "#ffc93c"),
          wire(3, "cathode", 0, "GND", "#2b3446"),
          wire(0, "D8", 4, "a", "#5ac8fa"),
          wire(4, "b", 0, "GND2", "#2b3446")
        ],
        code, tags: ["music", "buzzer", "led"], estMinutes: 3
      }
    };
  };
})();
