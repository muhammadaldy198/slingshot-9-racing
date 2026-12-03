// audio.js — tiny synthesized engine, gate chimes and countdown beeps.
// No audio files: everything is oscillators, started on first input.

let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function startAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 720;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function setEngine(speedPct, racing) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedPct * 210, t, 0.06);
  engineGain.gain.setTargetAtTime(muted || !racing ? 0 : 0.028 + speedPct * 0.03, t, 0.09);
}

export function beep(freq, seconds = 0.14, gain = 0.09) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = "square"; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(g).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + seconds);
}

export function gateChime(kind) {
  if (kind === "sling") { beep(660, 0.1); setTimeout(() => beep(990, 0.16), 70); }
  else if (kind === "grip") beep(520, 0.12);
  else if (kind === "miss") beep(180, 0.18, 0.06);
}

export function toggleMute() { muted = !muted; return muted; }
