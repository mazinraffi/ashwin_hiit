let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx || audioCtx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playToneAt(
  ctx: AudioContext,
  frequency: number,
  duration: number,
  startTime: number,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  // 10 ms attack then exponential decay to silence
  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(0.4, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.start(startTime);
  osc.stop(startTime + duration);
}

/** Create / resume the AudioContext on a user gesture so autoplay policy is satisfied. */
export function initAudio(): void {
  getAudioContext();
}

/** Sharp 880 Hz tone – played the instant High ends (High -> Low). */
export function playHighEndBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playToneAt(ctx, 880, 0.35, ctx.currentTime);
}

/** Softer 550 Hz tone – played the instant Low ends (Low -> next High). */
export function playLowEndBeep(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playToneAt(ctx, 550, 0.4, ctx.currentTime);
}

/** Two ascending tones – played only on full workout completion. */
export function playCompletionSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  playToneAt(ctx, 660, 0.3, ctx.currentTime);
  playToneAt(ctx, 880, 0.5, ctx.currentTime + 0.32);
}
