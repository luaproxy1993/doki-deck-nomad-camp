// Continuous Cross-Card Audio Engine for Doki Deck
// Lofi MP3s + Web Audio Pine Rain & Campfire Crackle with smooth indoor/outdoor BiquadFilter transition.

const TRACKS = [
  { name: 'Cold & Rainy', file: './assets/audio/lofi_cold_rainy.mp3' },
  { name: 'Short Walk', file: './assets/audio/lofi_short_walk.mp3' },
  { name: 'Friends Forever', file: './assets/audio/lofi_friends_forever.mp3' },
  { name: 'Just a Dream', file: './assets/audio/lofi_just_a_dream.mp3' },
];

export class SharedDeckAudio {
  constructor() {
    this.trackIndex = 0;
    this.mode = 'rv'; // 'rv' (warm muffled indoor) | 'camp' (crisp open-air outdoor)
    this.levels = { music: 5, rain: 5, fire: 5 }; // 0..8
    this.enabled = true;
    this.isPlaying = false;
    this.userPaused = false;
    this.mediaPlaying = false;
    this.listeners = new Set();

    this.ctx = null;
    this.rainGain = null;
    this.fireGain = null;
    this.ambientFilter = null;
    this.crackleTimer = null;

    this.audioEl = new Audio();
    this.audioEl.preload = 'auto';
    this.audioEl.autoplay = true;
    this.audioEl.muted = false;
    this.audioEl.setAttribute('playsinline', '');
    this.audioEl.loop = false;
    this.audioEl.src = TRACKS[0].file;
    this.audioEl.volume = (this.levels.music / 8) * 0.55;

    this.audioEl.addEventListener('ended', () => {
      if (this.enabled) this.nextTrack(true);
    });
    this.audioEl.addEventListener('playing', () => {
      if (!this.enabled) {
        this.audioEl.pause();
        return;
      }
      this.isPlaying = true;
      this.mediaPlaying = true;
      this.applyLevels();
      this.notify();
    });
    for (const ev of ['pause', 'waiting', 'emptied', 'error']) {
      this.audioEl.addEventListener(ev, () => {
        if (ev === 'pause' && !this.audioEl.paused) return;
        this.mediaPlaying = false;
        if (ev === 'pause' && this.audioEl.paused) this.isPlaying = false;
        this.notify();
      });
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) {
      try { fn(this); } catch {}
    }
  }

  getTrackName() {
    return TRACKS[this.trackIndex].name;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.enabled && this.ctx.state !== 'closed') {
        try {
          const r = this.ctx.resume();
          if (r) r.then(() => this.notify()).catch(() => {});
        } catch {}
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    this.ctx.onstatechange = () => this.notify();
    try {
      const r = this.ctx.resume();
      if (r) r.then(() => this.notify()).catch(() => {});
    } catch {}

    // Shared indoor/outdoor lowpass filter for seamless card transition
    this.ambientFilter = this.ctx.createBiquadFilter();
    this.ambientFilter.type = 'lowpass';
    this.ambientFilter.frequency.value = this.mode === 'rv' ? 1450 : 11500;
    this.ambientFilter.Q.value = 0.65;
    this.ambientFilter.connect(this.ctx.destination);

    // 1. Pine rain bed (pink noise)
    const rainLen = this.ctx.sampleRate * 3;
    const rainBuf = this.ctx.createBuffer(1, rainLen, this.ctx.sampleRate);
    const rd = rainBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < rainLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      rd[i] = (b0 + b1 + b2 + w * 0.16) * 0.34;
    }
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;
    const rainBP = this.ctx.createBiquadFilter();
    rainBP.type = 'bandpass';
    rainBP.frequency.value = 1750;
    rainBP.Q.value = 0.55;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainBP).connect(this.rainGain).connect(this.ambientFilter);
    rainSrc.start();

    // 2. Campfire warm rumble
    const fireBuf = this.ctx.createBuffer(1, rainLen, this.ctx.sampleRate);
    const fd = fireBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < rainLen; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.045 * w) / 1.045;
      fd[i] = last * 3.1;
    }
    const fireSrc = this.ctx.createBufferSource();
    fireSrc.buffer = fireBuf;
    fireSrc.loop = true;
    const fireLP = this.ctx.createBiquadFilter();
    fireLP.type = 'lowpass';
    fireLP.frequency.value = 260;
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    fireSrc.connect(fireLP).connect(this.fireGain).connect(this.ambientFilter);
    fireSrc.start();

    this.scheduleCrackle();
    this.applyLevels();
  }

  scheduleCrackle() {
    if (this.crackleTimer) clearTimeout(this.crackleTimer);
    const delay = 220 + Math.random() * 680;
    this.crackleTimer = setTimeout(() => {
      if (this.enabled && this.ctx && this.ctx.state === 'running' && this.levels.fire > 0) {
        const now = this.ctx.currentTime;
        const dur = 0.015 + Math.random() * 0.028;
        const len = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800 + Math.random() * 1400;
        const g = this.ctx.createGain();
        const modeScale = this.mode === 'rv' ? 0.22 : 1.0;
        g.gain.value = (this.levels.fire / 8) * modeScale * (0.045 + Math.random() * 0.065);
        src.connect(hp).connect(g).connect(this.ambientFilter);
        src.start(now);
      }
      this.scheduleCrackle();
    }, delay);
  }

  // Smooth indoor <-> outdoor filter transition without interrupting playback
  setEnvironment(mode) {
    if (mode !== 'rv' && mode !== 'camp') return;
    this.mode = mode;
    if (this.ctx && this.ambientFilter) {
      const now = this.ctx.currentTime;
      const targetFreq = mode === 'rv' ? 1450 : 11500;
      try {
        this.ambientFilter.frequency.cancelScheduledValues(now);
        this.ambientFilter.frequency.setValueAtTime(Math.max(200, this.ambientFilter.frequency.value), now);
        this.ambientFilter.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.42);
      } catch {
        this.ambientFilter.frequency.value = targetFreq;
      }
    }
    this.applyLevels();
    this.notify();
  }

  playDoorTransition() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {}
  }

  applyLevels() {
    const on = this.enabled ? 1 : 0;
    this.audioEl.volume = on * (this.levels.music / 8) * 0.55;
    if (this.ctx && this.rainGain && this.fireGain) {
      const now = this.ctx.currentTime;
      const rainScale = this.mode === 'rv' ? 0.14 : 0.22;
      const fireScale = this.mode === 'rv' ? 0.05 : 0.22;
      this.rainGain.gain.setTargetAtTime(on * (this.levels.rain / 8) * rainScale, now, 0.12);
      this.fireGain.gain.setTargetAtTime(on * (this.levels.fire / 8) * fireScale, now, 0.12);
    }
  }

  start({ fromUserGesture = false } = {}) {
    if (this.userPaused && !fromUserGesture) return false;
    this.enabled = true;
    this.userPaused = false;
    this.ensureContext();
    this.applyLevels();
    if (this.audioEl.paused || !this.mediaPlaying) {
      const p = this.audioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this.isPlaying = true;
          this.mediaPlaying = true;
          this.notify();
        }).catch(() => {
          this.notify();
        });
      }
    }
    this.notify();
    return true;
  }

  togglePlay() {
    if (this.enabled && (this.isPlaying || !this.audioEl.paused)) {
      this.enabled = false;
      this.userPaused = true;
      this.isPlaying = false;
      this.audioEl.pause();
      this.applyLevels();
      this.notify();
      return false;
    }
    return this.start({ fromUserGesture: true });
  }

  setLevel(key, value) {
    if (!(key in this.levels)) return;
    this.levels[key] = Math.max(0, Math.min(8, value));
    if (this.levels[key] > 0 && !this.enabled) {
      this.start({ fromUserGesture: true });
    } else {
      this.applyLevels();
      this.notify();
    }
  }

  nextTrack(auto = false) {
    this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
    this.audioEl.src = TRACKS[this.trackIndex].file;
    if (this.enabled || !auto) {
      this.start({ fromUserGesture: !auto });
    }
    this.notify();
  }

  prevTrack() {
    this.trackIndex = (this.trackIndex - 1 + TRACKS.length) % TRACKS.length;
    this.audioEl.src = TRACKS[this.trackIndex].file;
    this.start({ fromUserGesture: true });
    this.notify();
  }

  getDebugState() {
    return {
      enabled: this.enabled,
      mode: this.mode,
      isPlaying: this.isPlaying,
      mediaPlaying: this.mediaPlaying,
      audioPaused: this.audioEl.paused,
      audioCurrentTime: Number(this.audioEl.currentTime.toFixed(2)),
      ctxState: this.ctx ? this.ctx.state : 'uninitialized',
      filterFreq: this.ambientFilter ? Math.round(this.ambientFilter.frequency.value) : null,
      track: this.getTrackName(),
      levels: { ...this.levels },
    };
  }
}

export const sharedAudio = new SharedDeckAudio();
