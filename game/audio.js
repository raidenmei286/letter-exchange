// audio.js — tiny WebAudio synth for The Letter Exchange.
// One job: make the sounds. No audio files: every blip is an oscillator, so
// the game stays fully offline. Sounds start on the first user gesture.

let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = "sine", gain = 0.12) {
  const a = ac();
  if (!a) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = a.currentTime + at;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

export function coinSound() { // a sale: rising coin arpeggio
  tone(880, 0, 0.12, "square", 0.06);
  tone(1174, 0.07, 0.14, "square", 0.06);
  tone(1568, 0.14, 0.22, "square", 0.05);
}

export function buySound() { // a letter joins the rack
  tone(520, 0, 0.07, "triangle", 0.10);
}

export function rejectSound() { // the Exchange says no
  tone(160, 0, 0.16, "sawtooth", 0.07);
  tone(120, 0.08, 0.2, "sawtooth", 0.06);
}

export function bellSound() { // the closing bell of a trading day
  tone(1046, 0, 0.5, "sine", 0.12);
  tone(1318, 0.02, 0.6, "sine", 0.08);
}

export function fanfareSound() { // beating the Owl
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, "triangle", 0.11));
}
