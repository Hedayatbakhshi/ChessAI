const SOUND_KEY = "chessai.moveSounds";

function storedPreference(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

let enabled = storedPreference();
let context: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

export function moveSoundsEnabled(): boolean {
  return enabled;
}

function audioContext(): AudioContext | null {
  if (context) return context;
  if (typeof window === "undefined" || !window.AudioContext) return null;
  try {
    context = new window.AudioContext();
    return context;
  } catch {
    return null;
  }
}

/** Resume audio from a real input event so later engine replies can sound too. */
export function unlockMoveSound(): void {
  if (!enabled) return;
  const audio = audioContext();
  if (audio && audio.state !== "running") void audio.resume().catch(() => undefined);
}

export function setMoveSoundsEnabled(value: boolean): void {
  enabled = value;
  try {
    localStorage.setItem(SOUND_KEY, value ? "on" : "off");
  } catch {
    // The preference still applies for this session when storage is unavailable.
  }
  if (value) unlockMoveSound();
}

/** A quiet, offline wooden tap; captures use a lower, slightly longer knock. */
export function playMoveSound(capture = false): void {
  if (!enabled) return;
  const audio = audioContext();
  if (!audio) return;
  if (audio.state !== "running") void audio.resume().catch(() => undefined);

  const now = audio.currentTime;
  if (!noiseBuffer) {
    noiseBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.08), audio.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let index = 0; index < samples.length; index++) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length);
    }
  }

  const noise = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const noiseGain = audio.createGain();
  noise.buffer = noiseBuffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(capture ? 1450 : 2300, now);
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(capture ? 0.2 : 0.14, now + 0.004);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + (capture ? 0.075 : 0.045));
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(audio.destination);
  noise.start(now);
  noise.stop(now + 0.08);

  const knock = audio.createOscillator();
  const knockGain = audio.createGain();
  knock.type = "triangle";
  knock.frequency.setValueAtTime(capture ? 145 : 205, now);
  knock.frequency.exponentialRampToValueAtTime(capture ? 72 : 105, now + 0.065);
  knockGain.gain.setValueAtTime(0.0001, now);
  knockGain.gain.exponentialRampToValueAtTime(capture ? 0.16 : 0.11, now + 0.003);
  knockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
  knock.connect(knockGain);
  knockGain.connect(audio.destination);
  knock.start(now);
  knock.stop(now + 0.08);
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", unlockMoveSound, { passive: true });
  window.addEventListener("touchstart", unlockMoveSound, { passive: true });
  window.addEventListener("keydown", unlockMoveSound);
}
