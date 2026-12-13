class QuizAudio {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playCorrect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.001, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.24);
    });
  }

  playIncorrect() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(170, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playComplete() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.001, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.06 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.42);
    });
  }

  /**
   * 2JZ-GTE Twin-Turbo spool sweep + iconic blow-off valve flutter ("stu-tu-tu")
   */
  playEngineRev() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(1950, now + 0.46);
    filter.frequency.exponentialRampToValueAtTime(780, now + 0.78);
    filter.connect(ctx.destination);

    // Inline-6 deep exhaust growl + harmonic whine
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const turboWhine = ctx.createOscillator();
    const gain = ctx.createGain();
    const whineGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    turboWhine.type = 'sine';

    osc1.frequency.setValueAtTime(76, now);
    osc1.frequency.exponentialRampToValueAtTime(220, now + 0.44);
    osc1.frequency.exponentialRampToValueAtTime(115, now + 0.78);

    osc2.frequency.setValueAtTime(152, now);
    osc2.frequency.exponentialRampToValueAtTime(440, now + 0.44);
    osc2.frequency.exponentialRampToValueAtTime(230, now + 0.78);

    turboWhine.frequency.setValueAtTime(920, now);
    turboWhine.frequency.exponentialRampToValueAtTime(2800, now + 0.45);
    turboWhine.frequency.exponentialRampToValueAtTime(1450, now + 0.74);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.12);
    gain.gain.setValueAtTime(0.045, now + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    // 3-pulse blow-off flutter at 0.46s, 0.56s, 0.65s
    whineGain.gain.setValueAtTime(0.001, now);
    whineGain.gain.exponentialRampToValueAtTime(0.022, now + 0.42);
    whineGain.gain.setValueAtTime(0.005, now + 0.47);
    whineGain.gain.exponentialRampToValueAtTime(0.024, now + 0.51);
    whineGain.gain.setValueAtTime(0.004, now + 0.56);
    whineGain.gain.exponentialRampToValueAtTime(0.016, now + 0.6);
    whineGain.gain.exponentialRampToValueAtTime(0.001, now + 0.74);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(filter);

    turboWhine.connect(whineGain);
    whineGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    turboWhine.start(now);
    osc1.stop(now + 0.82);
    osc2.stop(now + 0.82);
    turboWhine.stop(now + 0.76);
  }
}

export const quizAudio = new QuizAudio();
