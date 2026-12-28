class SoundService {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.08,
    delaySec = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playNotificationChime(enabled: boolean) {
    if (!enabled) return;
    this.playTone(660, 0.16, 'triangle', 0.06, 0);
    this.playTone(880, 0.22, 'sine', 0.05, 0.08);
  }

  playLevelUpFanfare(enabled: boolean) {
    if (!enabled) return;
    this.playTone(523.25, 0.18, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.08, 0.1);
    this.playTone(783.99, 0.22, 'triangle', 0.08, 0.2);
    this.playTone(1046.5, 0.42, 'sine', 0.09, 0.3);
  }

  playLimitBreakAlert(enabled: boolean) {
    if (!enabled) return;
    this.playTone(220, 0.28, 'sawtooth', 0.04, 0);
    this.playTone(440, 0.22, 'triangle', 0.07, 0.12);
    this.playTone(880, 0.35, 'sine', 0.08, 0.24);
    this.playTone(1174.66, 0.5, 'triangle', 0.08, 0.36);
  }

  playPomodoroComplete(enabled: boolean) {
    if (!enabled) return;
    this.playTone(587.33, 0.25, 'sine', 0.08, 0);
    this.playTone(880, 0.38, 'sine', 0.08, 0.16);
  }
}

export const soundService = new SoundService();

export function playSwordSlash(enabled: boolean, comboStep = 1) {
  if (!enabled) return;
  const base = comboStep === 3 ? 520 : comboStep === 2 ? 420 : 340;
  soundService['playTone'](base, 0.08, 'sawtooth', 0.04, 0);
  soundService['playTone'](base * 1.5, 0.06, 'triangle', 0.03, 0.025);
}

export function playSkillCast(enabled: boolean, hotkey = 1) {
  if (!enabled) return;
  const base = 360 + hotkey * 95;
  soundService['playTone'](base, 0.14, 'triangle', 0.065, 0);
  soundService['playTone'](base * 1.45, 0.2, 'sine', 0.055, 0.06);
}

export function playCritHit(enabled: boolean) {
  if (!enabled) return;
  soundService['playTone'](880, 0.09, 'square', 0.04, 0);
  soundService['playTone'](1320, 0.14, 'triangle', 0.055, 0.03);
}

export function playDash(enabled: boolean) {
  if (!enabled) return;
  soundService['playTone'](280, 0.1, 'triangle', 0.04, 0);
  soundService['playTone'](620, 0.09, 'sine', 0.035, 0.03);
}

export function playTelegraphWarning(enabled: boolean) {
  if (!enabled) return;
  soundService['playTone'](220, 0.12, 'sawtooth', 0.03, 0);
}

export function playPhase2Roar(enabled: boolean) {
  if (!enabled) return;
  soundService['playTone'](110, 0.35, 'sawtooth', 0.06, 0);
  soundService['playTone'](165, 0.35, 'sawtooth', 0.05, 0.12);
  soundService['playTone'](440, 0.28, 'triangle', 0.05, 0.22);
}

export function playPlayerHit(enabled: boolean) {
  if (!enabled) return;
  soundService['playTone'](140, 0.14, 'sawtooth', 0.06, 0);
}

export function playVictoryFanfare(enabled: boolean) {
  if (!enabled) return;
  soundService['playTone'](523.25, 0.16, 'triangle', 0.07, 0);
  soundService['playTone'](659.25, 0.16, 'triangle', 0.07, 0.11);
  soundService['playTone'](783.99, 0.18, 'triangle', 0.07, 0.22);
  soundService['playTone'](1046.5, 0.45, 'sine', 0.085, 0.34);
}

export function playRealityHonorChime(enabled: boolean, isSRank = false) {
  if (!enabled) return;
  soundService['playTone'](587.33, 0.14, 'triangle', 0.065, 0);
  soundService['playTone'](739.99, 0.15, 'triangle', 0.07, 0.09);
  soundService['playTone'](880.0, 0.18, 'sine', 0.075, 0.18);
  soundService['playTone'](isSRank ? 1174.66 : 1046.5, 0.42, 'sine', 0.085, 0.27);
  if (isSRank) {
    soundService['playTone'](1479.98, 0.48, 'triangle', 0.06, 0.36);
  }
}
