export const SOUNDS = [
  { id: "none", label: "No sound" },
  { id: "chime", label: "Chime" },
  { id: "ding", label: "Ding" },
  { id: "click", label: "Click" },
  { id: "pop", label: "Pop" },
  { id: "whoosh", label: "Whoosh" },
  { id: "laser", label: "Laser" },
];

export const SOUND_IDS = SOUNDS.map((s) => s.id);

let audio = null;

function context() {
  if (typeof window === "undefined") return null;
  if (!audio) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      audio = new Ctor();
    } catch {
      return null;
    }
  }
  if (audio.state === "suspended") void audio.resume().catch(() => {});
  return audio;
}

function tone(ctx, { type = "sine", from, to, start = 0, length, volume = 0.18 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to && to !== from) osc.frequency.exponentialRampToValueAtTime(to, t0 + length);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

function noise(ctx, { length, from, to, volume = 0.2 }) {
  const frames = Math.max(1, Math.floor(ctx.sampleRate * length));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let k = 0; k < frames; k += 1) data[k] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  const t0 = ctx.currentTime;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(to, t0 + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

const LENGTH_MS = { chime: 900, ding: 900, click: 120, pop: 220, whoosh: 650, laser: 380 };

export function soundLength(id) {
  return LENGTH_MS[id] ?? 0;
}

export function playSound(id) {
  if (!SOUND_IDS.includes(id) || id === "none") return 0;
  const ctx = context();
  if (!ctx) return 0;
  try {
    if (id === "chime") {
      tone(ctx, { from: 880, length: 0.6 });
      tone(ctx, { from: 1318, start: 0.18, length: 0.7 });
    } else if (id === "ding") {
      tone(ctx, { from: 1046, length: 0.8, volume: 0.22 });
    } else if (id === "click") {
      noise(ctx, { length: 0.04, from: 4000, to: 3000, volume: 0.3 });
    } else if (id === "pop") {
      tone(ctx, { from: 520, to: 120, length: 0.14, volume: 0.3 });
    } else if (id === "whoosh") {
      noise(ctx, { length: 0.55, from: 300, to: 3500, volume: 0.25 });
    } else {
      tone(ctx, { type: "sawtooth", from: 1800, to: 200, length: 0.3, volume: 0.1 });
    }
  } catch {
    return 0;
  }
  return soundLength(id);
}

export function startSound(id, loop) {
  const first = playSound(id);
  if (!loop || first === 0) return () => {};
  const timer = window.setInterval(() => playSound(id), first + 150);
  return () => window.clearInterval(timer);
}
