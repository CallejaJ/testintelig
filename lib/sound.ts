// Countdown beeps synthesized with the Web Audio API: no audio files, no dependencies.
// Browsers only allow sound after a user gesture, so `unlockAudio` runs on the start click.

const KEY = "testintelig:sound";
let ctx: AudioContext | null = null;

export function soundEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
}

export function unlockAudio(): void {
  if (typeof window === "undefined" || !("AudioContext" in window)) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

function tone(freq: number, start: number, duration: number, volume: number): void {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** A short tick for each of the last seconds, rising in pitch, and a two-note chime when time runs out. */
export function countdownBeep(secondsLeft: number): void {
  if (!ctx || ctx.state !== "running" || !soundEnabled()) return;
  const now = ctx.currentTime;
  if (secondsLeft > 0) tone(660 + (5 - secondsLeft) * 60, now, 0.09, 0.08);
  else {
    tone(523, now, 0.18, 0.12);
    tone(392, now + 0.16, 0.3, 0.12);
  }
}
