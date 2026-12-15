class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    endFreq?: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCorrect(): void {
    const jitter = 0.96 + Math.random() * 0.08;
    this.playTone(523.25 * jitter, 0.11, 'triangle', 0.14, undefined, 0);
    this.playTone(659.25 * jitter, 0.12, 'triangle', 0.14, undefined, 0.08);
    this.playTone(783.99 * jitter, 0.18, 'triangle', 0.16, undefined, 0.16);
  }

  public playWrong(): void {
    this.playTone(210, 0.16, 'sawtooth', 0.1, 155, 0);
    this.playTone(165, 0.22, 'sawtooth', 0.1, 120, 0.12);
  }

  public playBuzz(team: 1 | 2): void {
    const base = team === 1 ? 440 : 554.37;
    this.playTone(base, 0.14, 'square', 0.11, base * 1.15, 0);
  }

  public playGrab(): void {
    this.playTone(320, 0.09, 'triangle', 0.15, 680, 0);
  }

  public playHorn(): void {
    this.playTone(392, 0.12, 'sawtooth', 0.08, undefined, 0);
    this.playTone(493.88, 0.14, 'sawtooth', 0.08, undefined, 0.05);
  }

  public playBump(): void {
    this.playTone(130, 0.18, 'sawtooth', 0.15, 55, 0);
  }

  public playTick(): void {
    this.playTone(880, 0.04, 'sine', 0.05);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.15, undefined, idx * 0.1);
    });
  }
}

export const soundFx = new SoundEngine();
