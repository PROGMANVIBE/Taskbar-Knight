/**
 * Lightweight Web Audio API retro 16-bit sound synthesizer.
 * Zero external audio assets; respects mute state and browser autoplay rules.
 */

class SoundFxEngine {
  private ctx: AudioContext | null = null;
  public muted = true;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    delay = 0
  ) {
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
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSlash(isCrit = false) {
    if (isCrit) {
      this.playTone(540, 0.09, 'sawtooth', 0.05, 920);
      this.playTone(880, 0.12, 'triangle', 0.05, 440, 0.03);
    } else {
      this.playTone(320, 0.07, 'square', 0.03, 140);
    }
  }

  playSmite() {
    // 1. High metallic blade-trail slash
    this.playTone(680, 0.08, 'sawtooth', 0.045, 290, 0);
    // 2. Crackling descending thunderbolt strike
    this.playTone(1380, 0.11, 'square', 0.055, 220, 0.02);
    this.playTone(980, 0.14, 'sawtooth', 0.045, 160, 0.05);
    // 3. Impact blast rumble on the enemy
    this.playTone(145, 0.24, 'triangle', 0.07, 46, 0.04);
  }

  playSpecialWave() {
    this.playSmite();
  }

  playForge() {
    this.playTone(740, 0.07, 'square', 0.05, 580, 0);
    this.playTone(1046.5, 0.14, 'triangle', 0.06, 1318.5, 0.06);
  }

  playChest() {
    this.playTone(523.25, 0.1, 'triangle', 0.06, undefined, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.06, undefined, 0.08);
    this.playTone(783.99, 0.16, 'triangle', 0.07, undefined, 0.16);
  }

  playLevelUp() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.14, 'triangle', 0.06, undefined, idx * 0.07);
    });
  }

  playStageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.16, 'sine', 0.06, undefined, idx * 0.09);
    });
  }

  playDeath() {
    this.playTone(260, 0.18, 'sawtooth', 0.045, 110, 0);
    this.playTone(180, 0.25, 'sawtooth', 0.04, 70, 0.14);
  }

  playBossHit(isSignature = false) {
    if (isSignature) {
      this.playTone(135, 0.22, 'sawtooth', 0.065, 48, 0);
      this.playTone(95, 0.28, 'triangle', 0.07, 36, 0.04);
    } else {
      this.playTone(150, 0.14, 'sawtooth', 0.05, 65, 0);
      this.playTone(110, 0.16, 'triangle', 0.045, 52, 0.02);
    }
  }

  playBossVictory() {
    const notes = [392.0, 493.88, 587.33, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.07, undefined, idx * 0.09);
    });
  }

  playClick() {
    this.playTone(620, 0.04, 'sine', 0.035, 740);
  }
}

export const soundFx = new SoundFxEngine();
