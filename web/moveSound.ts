const SOUND_KEY = "chessai.moveSounds";
const SOUND_VOLUME = 0.82;

function storedPreference(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

let enabled = storedPreference();
let moveAudio: HTMLAudioElement | null = null;
let captureAudio: HTMLAudioElement | null = null;

function getSounds(): [HTMLAudioElement, HTMLAudioElement] | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") return null;
  if (!moveAudio) {
    moveAudio = new Audio("/assets/sounds/move.mp3");
    moveAudio.preload = "auto";
    moveAudio.volume = SOUND_VOLUME;
  }
  if (!captureAudio) {
    captureAudio = new Audio("/assets/sounds/capture.mp3");
    captureAudio.preload = "auto";
    captureAudio.volume = SOUND_VOLUME;
  }
  return [moveAudio, captureAudio];
}

export function moveSoundsEnabled(): boolean {
  return enabled;
}

/** Preload the local audio files after a real user gesture. */
export function prepareMoveSound(): void {
  if (!enabled) return;
  const sounds = getSounds();
  if (!sounds) return;
  for (const sound of sounds) {
    sound.load();
  }
}

export function setMoveSoundsEnabled(value: boolean): void {
  enabled = value;
  try {
    localStorage.setItem(SOUND_KEY, value ? "on" : "off");
  } catch {
    // The preference still applies for this session when storage is unavailable.
  }
  if (value) prepareMoveSound();
}

/** Play the bundled board sound, restarting it cleanly for rapid moves. */
export function playMoveSound(capture = false): void {
  if (!enabled) return;
  const sounds = getSounds();
  if (!sounds) return;
  const sound = capture ? sounds[1] : sounds[0];
  try {
    sound.pause();
    sound.currentTime = 0;
    sound.volume = SOUND_VOLUME;
    void sound.play().catch(() => undefined);
  } catch {
    // A playback failure must never interrupt a legal chess move.
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", prepareMoveSound, { passive: true });
  window.addEventListener("touchstart", prepareMoveSound, { passive: true });
  window.addEventListener("keydown", prepareMoveSound);
}
