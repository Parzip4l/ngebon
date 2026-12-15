export type SfxType =
  | 'click'
  | 'coin'
  | 'harvest'
  | 'plant'
  | 'water'
  | 'build'
  | 'upgrade'
  | 'thunder'
  | 'greet'
  | 'hire'
  | 'iot'
  | 'payroll'
  | 'error';

export interface AudioSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

const STORAGE_KEY = 'ngebon_audio_settings_v1';

function loadSavedAudioSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AudioSettings>;
      return {
        bgmEnabled: parsed.bgmEnabled ?? true,
        sfxEnabled: parsed.sfxEnabled ?? true,
        bgmVolume: typeof parsed.bgmVolume === 'number' ? Math.min(1, Math.max(0, parsed.bgmVolume)) : 0.34,
        sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.min(1, Math.max(0, parsed.sfxVolume)) : 0.65,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    bgmEnabled: true,
    sfxEnabled: true,
    bgmVolume: 0.34,
    sfxVolume: 0.65,
  };
}

class NgebonAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private stepIdx = 0;
  private settings: AudioSettings = loadSavedAudioSettings();
  private listeners = new Set<(s: AudioSettings) => void>();
  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockHandler = () => {
        this.unlock();
        window.removeEventListener('pointerdown', unlockHandler);
        window.removeEventListener('keydown', unlockHandler);
      };
      window.addEventListener('pointerdown', unlockHandler, { passive: true });
      window.addEventListener('keydown', unlockHandler, { passive: true });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyGains();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(
        this.settings.bgmEnabled ? this.settings.bgmVolume * 0.24 : 0,
        now,
        0.08
      );
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(
        this.settings.sfxEnabled ? this.settings.sfxVolume * 0.42 : 0,
        now,
        0.04
      );
    }
  }

  public unlock() {
    if (this.unlocked) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    this.applyGains();
    if (this.settings.bgmEnabled) {
      this.startBgmLoop();
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public subscribe(fn: (s: AudioSettings) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public updateSettings(patch: Partial<AudioSettings>) {
    this.settings = {
      ...this.settings,
      ...patch,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.ensureContext();
    this.applyGains();
    if (this.settings.bgmEnabled && this.unlocked) {
      this.startBgmLoop();
    } else if (!this.settings.bgmEnabled) {
      this.stopBgmLoop();
    }
    this.listeners.forEach((fn) => fn(this.getSettings()));
  }

  private startBgmLoop() {
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    // Relaxing Nusantara Pelog/Slendro-inspired cozy pentatonic loop (16 steps)
    const melodyHz = [
      261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63,
      293.66, 392.0, 440.0, 587.33, 523.25, 440.0, 392.0, 293.66,
    ];
    const bassHz = [130.81, 0, 0, 0, 146.83, 0, 0, 0, 164.81, 0, 0, 0, 130.81, 0, 196.0, 0];

    this.bgmTimer = window.setInterval(() => {
      if (!this.settings.bgmEnabled || !this.ctx || !this.bgmGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const i = this.stepIdx % melodyHz.length;
      this.stepIdx += 1;

      // Warm kalimba / gamelan-marimba pluck
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const filt = this.ctx.createBiquadFilter();
      osc.type = i % 4 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(melodyHz[i], now);
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1400, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(i % 2 === 0 ? 0.34 : 0.22, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 0.62);

      osc.connect(filt);
      filt.connect(env);
      env.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.65);

      // Soft gong / warm acoustic bass pad on phrase beats
      const bFreq = bassHz[i];
      if (bFreq > 0) {
        const bOsc = this.ctx.createOscillator();
        const bEnv = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bEnv.gain.setValueAtTime(0.0001, now);
        bEnv.gain.linearRampToValueAtTime(0.32, now + 0.08);
        bEnv.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);
        bOsc.connect(bEnv);
        bEnv.connect(this.bgmGain);
        bOsc.start(now);
        bOsc.stop(now + 1.5);
      }
    }, 480);
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playSfx(type: SfxType) {
    if (!this.settings.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const tone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      wave: OscillatorType = 'sine',
      vol = 0.5,
      delay = 0
    ) => {
      const t0 = now + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
      }
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(env);
      env.connect(this.sfxGain!);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    switch (type) {
      case 'click':
        tone(520, 420, 0.07, 'triangle', 0.32);
        break;
      case 'coin':
        tone(987.77, 987.77, 0.11, 'sine', 0.45, 0);
        tone(1318.51, 1318.51, 0.24, 'sine', 0.5, 0.07);
        break;
      case 'harvest':
        tone(523.25, 523.25, 0.12, 'triangle', 0.4, 0);
        tone(659.25, 659.25, 0.14, 'triangle', 0.45, 0.06);
        tone(783.99, 783.99, 0.22, 'sine', 0.5, 0.12);
        break;
      case 'plant':
        tone(220, 360, 0.11, 'triangle', 0.42);
        break;
      case 'water':
        tone(460, 740, 0.14, 'sine', 0.35, 0);
        tone(580, 320, 0.12, 'sine', 0.28, 0.08);
        break;
      case 'build':
        tone(180, 110, 0.12, 'square', 0.25, 0);
        tone(392, 523.25, 0.22, 'triangle', 0.45, 0.08);
        break;
      case 'upgrade':
        tone(440, 440, 0.12, 'triangle', 0.42, 0);
        tone(554.37, 554.37, 0.14, 'triangle', 0.45, 0.08);
        tone(659.25, 880, 0.32, 'sine', 0.52, 0.16);
        break;
      case 'greet':
        tone(587.33, 587.33, 0.1, 'sine', 0.38, 0);
        tone(880, 880, 0.18, 'sine', 0.42, 0.08);
        break;
      case 'hire':
        tone(392, 392, 0.11, 'triangle', 0.42, 0);
        tone(523.25, 523.25, 0.13, 'triangle', 0.46, 0.08);
        tone(659.25, 659.25, 0.24, 'sine', 0.5, 0.16);
        break;
      case 'iot':
        tone(880, 1320, 0.12, 'sine', 0.35, 0);
        tone(1174.66, 1760, 0.22, 'triangle', 0.38, 0.09);
        break;
      case 'payroll':
        tone(659.25, 523.25, 0.15, 'triangle', 0.36, 0);
        tone(523.25, 392, 0.22, 'sine', 0.4, 0.1);
        break;
      case 'error':
        tone(240, 180, 0.18, 'sawtooth', 0.24);
        break;
      case 'thunder': {
        // Realistic storm thunder rumble via low-pass filtered noise burst + sub-bass drop
        const dur = 1.65;
        const bufLen = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < bufLen; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.04 * white) / 1.04;
          data[i] = last * 3.5;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(520, now);
        filt.frequency.exponentialRampToValueAtTime(95, now + dur);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.75, now + 0.04);
        env.gain.exponentialRampToValueAtTime(0.28, now + 0.45);
        env.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(filt);
        filt.connect(env);
        env.connect(this.sfxGain);
        noise.start(now);
        noise.stop(now + dur);

        // Deep sub-bass crack
        tone(75, 32, 0.55, 'sine', 0.48, 0);
        break;
      }
    }
  }
}

export const soundEngine = new NgebonAudioEngine();
