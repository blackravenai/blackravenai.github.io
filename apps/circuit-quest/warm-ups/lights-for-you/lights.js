(() => {
  "use strict";
  // A bit is a switch, not a light. Each switch changes two neighboring outputs.
  const toggle = (row, i) => row.map((bit, n) => n === i || n === i + 1 ? 1 - bit : bit);
  const all = [1, 1, 1, 1, 1];
  const patterns = [11, 5, 13, 10, 15, 3, 14, 9, 7, 6, 12];
  function solution(index) {
    if (!Number.isInteger(index) || !patterns[index]) throw new Error("Unknown puzzle");
    return [0, 1, 2, 3].filter(i => patterns[index] & (1 << i));
  }
  const initial = index => solution(index).reduce(toggle, all);
  const lit = row => row.every(Boolean);
  // A shortest route uses each required switch exactly once.
  function project(index, order) {
    const canonical = solution(index);
    const sequence = order === undefined ? canonical : Array.from(order, letter => "ABCD".indexOf(letter));
    if (sequence.length !== canonical.length || [...sequence].sort().join() !== canonical.join()) {
      throw new Error("This sequence does not solve the puzzle in the fewest moves");
    }
    const pins = [2, 3, 4, 5, 6];
    const colors = ["red", "yellow", "green", "yellow", "red"];
    function part(ref, partId, col) {
      const slot = col ? {surface:"breadboard",col,row:"e"} : {surface:"free",col:0};
      return {ref,partId,slot,position:[col ? col - 15.5 : 0,0,0]};
    }
    const placements = [part("UNO","arduino-uno"),part("BB","breadboard-half")];
    const connections = [];
    function wire(p,pin,to,end,color) {
      connections.push({from:{p,pin},to:{p:to,pin:end},kind:"wire",color});
    }
    pins.forEach((pin,i) => {
      const r = placements.length;
      placements.push({...part("R"+(i+1),"resistor",4+i*5),value:330});
      placements.push(part("LED"+(i+1),"led-"+colors[i],6+i*5));
      wire(0,"D"+pin,r,"a","#5ac8fa");
      wire(r,"b",r+1,"anode","#ffc93c");
      wire(r+1,"cathode",0,["GND","GND2","GND3"][i%3],"#2b3446");
    });
    let row = initial(index);
    const code = [
      "// Lights for You | Circuit Quest | simulation",
      "// A shortest solution. Read LEDs 1 to 5 from left to right.",
      "const int STEP_MS = 1000;", "", "void setup() {",
      ...pins.map(pin => "  pinMode("+pin+", OUTPUT);"), "}", "", "void loop() {", "  while (true) {"
    ];
    function frame(label) {
      code.push("  // "+label+"   "+row.join(""));
      row.forEach((bit,i) => code.push("  digitalWrite("+pins[i]+", "+(bit ? "HIGH" : "LOW")+");"));
      code.push("  delay(STEP_MS);");
    }
    frame("Start");
    for (const i of sequence) {
      row = toggle(row,i);
      frame("Switch "+"ABCD"[i]);
    }
    code.push("  delay(1000);  // Hold the final frame.","  }","}","");
    return {format:"ohm.build",version:1,catalogVersion:1,build:{
      name:"Lights for You "+(index+1),summary:"Replay a shortest fix in Test → My code. Try changing STEP_MS from 1000 to 500.",
      difficulty:"starter",icon:"bulb",accent:"flux",supplyVoltage:5,simProgram:"none",
      placements,connections,code:code.join("\n"),tags:["led","sequence","timing"],estMinutes:3
    }};
  }
  window.cardLab = {toggle, initial, solution, lit, project, count:patterns.length};
})();
