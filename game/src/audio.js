// audio.js — tiny WebAudio chimes made in code: pickup, craft, bite, dawn. No audio files.

let audioContext = null;

export function ensureAudio() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) audioContext = new AudioCtor();
  }
  if (audioContext && audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function playTone(frequency, durationSeconds, type, gainValue, delaySeconds) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + (delaySeconds || 0);
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type || "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(gainValue || 0.08, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + durationSeconds);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + durationSeconds);
}

export function playPickupSound() {
  playTone(660, 0.12, "sine", 0.07, 0);
  playTone(880, 0.14, "sine", 0.06, 0.07);
}

export function playCraftSound() {
  playTone(392, 0.14, "triangle", 0.09, 0);
  playTone(523, 0.16, "triangle", 0.09, 0.09);
  playTone(659, 0.2, "triangle", 0.08, 0.18);
}

export function playBiteSound() {
  playTone(160, 0.16, "sawtooth", 0.06, 0);
}

export function playShooSound() {
  playTone(980, 0.08, "square", 0.04, 0);
  playTone(740, 0.1, "square", 0.04, 0.05);
}

export function playCompanionWarningSound() {
  playTone(1180, 0.07, "sine", 0.05, 0);
  playTone(1180, 0.07, "sine", 0.05, 0.1);
}

export function playEatSound() {
  playTone(520, 0.1, "triangle", 0.07, 0);
  playTone(700, 0.12, "triangle", 0.07, 0.08);
}

export function playDawnSound() {
  playTone(523, 0.3, "sine", 0.07, 0);
  playTone(659, 0.3, "sine", 0.07, 0.18);
  playTone(784, 0.42, "sine", 0.07, 0.36);
}
