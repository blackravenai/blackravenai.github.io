// Three taps | Circuit Quest
// Switch from D2 to GND. Use the Uno's built-in LED on D13.
// The third press lights it. A fourth press starts a fresh round.
const int BUTTON = 2;
const int LED = 13;
const int NEED = 3;  // consecutive samples, including releases
const int GOAL = 3;
int stable = HIGH;
int streak = 0;
int score = 0;

void setup() {
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  digitalWrite(LED, LOW);
}

void loop() {
  int sample = digitalRead(BUTTON);
  if (sample == stable) {
    streak = 0;
  } else {
    streak = streak + 1;
    if (streak >= NEED) {
      stable = sample;
      streak = 0;
      if (stable == LOW) {
        if (score == GOAL) {
          score = 0;
        }
        score = score + 1;
        if (score == GOAL) {
          digitalWrite(LED, HIGH);
        } else {
          digitalWrite(LED, LOW);
        }
      }
    }
  }
  delay(10);
}
