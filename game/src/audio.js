// Tiny synthesised sounds — no audio files. Everything is an oscillator
// through a gain envelope, started only after the player's first input, so
// the game never tries to play before a gesture.
export function createAudio() {
  return { context: null, enabled: true };
}

function ensureContext(audio) {
  if (!audio.enabled) return null;
  if (!audio.context) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) { audio.enabled = false; return null; }
      audio.context = new Ctor();
    } catch {
      audio.enabled = false;
      return null;
    }
  }
  if (audio.context.state === "suspended") {
    audio.context.resume().catch(() => {});
  }
  return audio.context;
}

function blip(audio, frequency, duration, type, volume) {
  const ctx = ensureContext(audio);
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

export function playScan(audio) {
  blip(audio, 880, 0.35, "sine", 0.12);
  setTimeout(() => blip(audio, 1320, 0.3, "sine", 0.08), 90);
}

export function playReveal(audio) {
  blip(audio, 660, 0.18, "triangle", 0.1);
  setTimeout(() => blip(audio, 990, 0.22, "triangle", 0.1), 80);
}

export function playDiscovery(audio) {
  [523, 659, 784].forEach((f, i) => {
    setTimeout(() => blip(audio, f, 0.4, "sine", 0.12), i * 110);
  });
}

export function playThud(audio) {
  blip(audio, 90, 0.25, "sawtooth", 0.14);
}

export function playLowFuel(audio) {
  blip(audio, 220, 0.3, "square", 0.06);
}
