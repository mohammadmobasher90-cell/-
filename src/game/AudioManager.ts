import { GameSettings, WeatherKind } from './types';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private musicNoteIdx = 0;
  private ambientNode: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private currentWeather: WeatherKind = 'clear';
  private settings: GameSettings;

  constructor(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public updateSettings(settings: GameSettings): void {
    const wasMusic = this.settings.musicEnabled;
    const wasAmb = this.settings.ambientEnabled ?? true;
    this.settings = { ...settings };
    if (this.settings.musicEnabled && !wasMusic) {
      this.startAmbient();
    } else if (!this.settings.musicEnabled && wasMusic) {
      this.stopAmbient();
    }
    const nowAmb = this.settings.ambientEnabled ?? true;
    if (nowAmb !== wasAmb) {
      this.syncWeatherAmbience();
    }
  }

  public setWeatherAmbience(weather: WeatherKind): void {
    if (this.currentWeather === weather) return;
    this.currentWeather = weather;
    this.syncWeatherAmbience();
  }

  private syncWeatherAmbience(): void {
    if (!this.ctx || !this.ambientGain || !this.ambientFilter) return;
    const enabled = (this.settings.ambientEnabled ?? true) && this.settings.sfxEnabled;
    const targetVol = !enabled
      ? 0.0001
      : this.currentWeather === 'rain'
      ? this.settings.sfxVolume * 0.032
      : this.currentWeather === 'snow' || this.currentWeather === 'fog'
      ? this.settings.sfxVolume * 0.022
      : this.settings.sfxVolume * 0.008;
    const freq =
      this.currentWeather === 'rain' ? 1400 : this.currentWeather === 'snow' ? 620 : this.currentWeather === 'fog' ? 380 : 280;
    const now = this.ctx.currentTime;
    this.ambientFilter.frequency.setTargetAtTime(freq, now, 0.6);
    this.ambientGain.gain.setTargetAtTime(Math.max(0.0001, targetVol), now, 0.6);
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.settings.musicEnabled && this.musicTimer === null) {
      this.startAmbient();
    }
    if (!this.ambientNode && this.ctx) {
      try {
        const sampleCount = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < sampleCount; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.04 * white) / 1.04;
          data[i] = last * 3.2;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        const gain = this.ctx.createGain();
        gain.gain.value = 0.0001;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start();
        this.ambientNode = src;
        this.ambientFilter = filter;
        this.ambientGain = gain;
        this.syncWeatherAmbience();
      } catch {
        // Ignore audio node failures on restricted browsers
      }
    }
  }

  public startAmbient(): void {
    if (this.musicTimer !== null || !this.settings.musicEnabled) return;
    // Soft uplifting aviation chord arpeggio pad (very subtle)
    const chords = [
      [196.0, 246.94, 293.66, 392.0], // Gmaj
      [174.61, 220.0, 261.63, 349.23], // Fmaj
      [164.81, 196.0, 246.94, 329.63], // Em
      [146.83, 220.0, 261.63, 329.63], // Dm7
    ];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.settings.musicEnabled) return;
      const chord = chords[this.musicNoteIdx % chords.length];
      this.musicNoteIdx++;
      const now = this.ctx.currentTime;
      const vol = this.settings.musicVolume * 0.045;
      chord.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.14);
        gain.gain.setValueAtTime(0.0001, now + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(vol, now + i * 0.14 + 0.5);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 3.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 3.4);
      });
    }, 3600);
  }

  public stopAmbient(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volumeScale = 1
  ): void {
    if (!this.settings.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    const peak = Math.max(0.001, this.settings.sfxVolume * 0.14 * volumeScale);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private playNoiseBurst(duration: number, filterFreq: number, volumeScale = 1): void {
    if (!this.settings.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(filterFreq * 0.35, this.ctx.currentTime + duration);

    const gain = this.ctx.createGain();
    const peak = Math.max(0.001, this.settings.sfxVolume * 0.11 * volumeScale);
    gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(peak, this.ctx.currentTime + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  public playClick(): void {
    this.playTone(620, 740, 0.06, 'triangle', 0.45);
  }

  public playAtcChime(): void {
    this.playTone(784, 784, 0.14, 'sine', 0.55);
    window.setTimeout(() => this.playTone(1046.5, 1046.5, 0.22, 'sine', 0.45), 110);
  }

  public playAssign(): void {
    this.playTone(523.25, 659.25, 0.11, 'triangle', 0.55);
  }

  public playLanding(): void {
    this.playNoiseBurst(0.85, 520, 0.85);
    this.playTone(160, 78, 0.55, 'sawtooth', 0.18);
  }

  public playTakeoff(): void {
    this.playNoiseBurst(1.15, 900, 0.7);
    this.playTone(110, 290, 0.9, 'sawtooth', 0.16);
  }

  public playCash(): void {
    this.playTone(880, 880, 0.1, 'triangle', 0.5);
    window.setTimeout(() => this.playTone(1174.66, 1174.66, 0.12, 'triangle', 0.5), 75);
    window.setTimeout(() => this.playTone(1567.98, 1567.98, 0.26, 'sine', 0.55), 150);
  }

  public playMission(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, f, 0.24, 'triangle', 0.65), idx * 90);
    });
  }

  public playUpgrade(): void {
    [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, f * 1.01, 0.26, 'sine', 0.65), idx * 70);
    });
  }

  public playLevelUp(): void {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, f, 0.32, 'triangle', 0.72), idx * 80);
    });
  }

  public playEventAlert(): void {
    this.playTone(698.46, 880, 0.18, 'triangle', 0.65);
    window.setTimeout(() => this.playTone(698.46, 1046.5, 0.24, 'triangle', 0.65), 160);
  }

  public playStreak(): void {
    this.playTone(987.77, 1318.5, 0.16, 'sine', 0.55);
  }

  public playCollectTick(): void {
    this.playTone(1046.5, 1396.9, 0.075, 'triangle', 0.36);
  }

  public playRadioChatter(): void {
    if (!this.settings.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    // Authentic subtle ATC VHF squelch chirp + soft bandpass radio hiss
    this.playTone(1760, 1240, 0.045, 'square', 0.1);
    const now = this.ctx.currentTime;
    const dur = 0.22;
    const sampleCount = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const mod = 0.55 + 0.45 * Math.sin(i * 0.018);
      data[i] = (Math.random() * 2 - 1) * mod;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1480;
    filter.Q.value = 2.6;
    const gain = this.ctx.createGain();
    const peak = Math.max(0.001, this.settings.sfxVolume * 0.048);
    gain.gain.setValueAtTime(0.0001, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now + 0.03);
    window.setTimeout(() => this.playTone(1180, 1520, 0.035, 'square', 0.08), 265);
  }

  public dispose(): void {
    this.stopAmbient();
    if (this.ambientNode) {
      try {
        this.ambientNode.stop();
      } catch {
        // already stopped
      }
      this.ambientNode = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
