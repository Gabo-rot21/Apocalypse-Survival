import { RegionId, TimePhase, WeatherType } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private volume = 0.45;
  private musicEnabled = true;
  private sfxEnabled = true;
  private stepCooldown = 0;

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);
    this.startAmbientLoop();
  }

  configure(volume: number, musicEnabled: boolean, sfxEnabled: boolean) {
    this.volume = volume;
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.05);
    }
  }

  private currentMood: { region: RegionId; phase: TimePhase; weather: WeatherType } = {
    region: 'forest',
    phase: 'morning',
    weather: 'clear',
  };

  setEnvironment(region: RegionId, phase: TimePhase, weather: WeatherType) {
    this.currentMood = { region, phase, weather };
  }

  private startAmbientLoop() {
    if (this.ambientTimer !== null) return;
    this.ambientTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || !this.musicEnabled || this.ctx.state !== 'running') return;
      this.playAmbientChord();
    }, 5200);
  }

  private playAmbientChord() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const baseFreqs: Record<RegionId, number[]> = {
      forest: [110, 164.81, 196],
      city: [98, 146.83, 174.61],
      desert: [130.81, 164.81, 220],
      snow: [146.83, 220, 261.63],
      industrial: [82.41, 123.47, 155.56],
      contaminated: [73.42, 110, 138.59],
    };
    const notes = baseFreqs[this.currentMood.region] || baseFreqs.forest;
    const pick = notes[Math.floor(Math.random() * notes.length)];
    const shift = this.currentMood.phase === 'night' ? 0.5 : 1;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pick * shift, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.currentMood.phase === 'night' ? 380 : 540, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 1.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 4.9);

    // Subtle weather wind/rain texture
    if (this.currentMood.weather === 'rain' || this.currentMood.weather === 'storm' || this.currentMood.weather === 'wind') {
      this.playNoiseBurst(2.8, this.currentMood.weather === 'storm' ? 0.045 : 0.025, 650);
    }
  }

  private playNoiseBurst(duration: number, amp: number, freq: number) {
    if (!this.ctx || !this.masterGain) return;
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  playFootstep(dt: number, sprinting: boolean) {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    this.stepCooldown -= dt;
    if (this.stepCooldown > 0) return;
    this.stepCooldown = sprinting ? 0.24 : 0.36;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.06);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playHit(material: 'wood' | 'stone' | 'metal' | 'flesh' | 'leaf') {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const map = {
      wood: { f1: 220, f2: 85, type: 'triangle' as OscillatorType, dur: 0.11 },
      stone: { f1: 520, f2: 180, type: 'square' as OscillatorType, dur: 0.09 },
      metal: { f1: 780, f2: 390, type: 'sawtooth' as OscillatorType, dur: 0.14 },
      flesh: { f1: 160, f2: 60, type: 'sine' as OscillatorType, dur: 0.12 },
      leaf: { f1: 310, f2: 150, type: 'sine' as OscillatorType, dur: 0.08 },
    }[material];

    osc.type = map.type;
    osc.frequency.setValueAtTime(map.f1, now);
    osc.frequency.exponentialRampToValueAtTime(map.f2, now + map.dur);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + map.dur);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + map.dur + 0.01);
  }

  playUi(kind: 'click' | 'craft' | 'build' | 'level' | 'hurt' | 'event' | 'thunder') {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (kind === 'thunder') {
      this.playNoiseBurst(1.6, 0.22, 140);
      return;
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (kind === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.055);
    } else if (kind === 'craft' || kind === 'build') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'craft' ? 440 : 280, now);
      osc.frequency.setValueAtTime(kind === 'craft' ? 660 : 420, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (kind === 'level' || kind === 'event') {
      const notes = kind === 'level' ? [440, 554.37, 659.25] : [330, 392, 493.88];
      notes.forEach((f, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + idx * 0.08);
        g.gain.setValueAtTime(0.09, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.26);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.28);
      });
    } else if (kind === 'hurt') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }
  }

  playAnimal(kind: string) {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    const base = kind === 'wolf' ? 280 : kind === 'boar' ? 130 : 190;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.24);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }
}

export const soundEngine = new SoundEngine();
