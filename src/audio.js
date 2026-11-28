// Anti-Clyde Desktop — Real Cat Vocalization & Foley Audio Engine
// Uses bundled CC0 / Public Domain real cat meow & purr recordings with organic pitch variation
// plus gentle Web Audio foley for Purr Pop licking, snack crunching, and wet food nibbling.

class ClydeAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.72;
    this.buffers = new Map();
    this.loaded = false;
    this.purrNode = null;
    this.purrGain = null;
    this.purrTargetVol = 0;
    this.lastMeowAt = 0;

    this.manifest = {
      meows: [
        { id: 'meow_sweet', file: 'meow_sweet.ogg', rate: [0.90, 1.02], gain: 0.78 },
        { id: 'meow_pleading', file: 'meow_pleading.ogg', rate: [0.92, 1.04], gain: 0.76 },
        { id: 'meow_impatient', file: 'meow_impatient.ogg', rate: [0.90, 1.02], gain: 0.72 },
        { id: 'meow_chatty', file: 'meow_chatty.ogg', rate: [0.92, 1.05], gain: 0.68 },
        { id: 'meow_soft', file: 'meow_soft.wav', rate: [0.88, 1.00], gain: 0.72 },
        { id: 'meow_short', file: 'meow_short.flac', rate: [0.94, 1.08], gain: 0.75 },
      ],
      purrs: [
        { id: 'purr_deep', file: 'purr_deep.ogg', rate: 0.96, gain: 0.65 },
        { id: 'purr_cozy', file: 'purr_cozy.ogg', rate: 0.98, gain: 0.62 },
        { id: 'purr_happy', file: 'purr_happy.ogg', rate: 1.0, gain: 0.58 },
        { id: 'purr_soft', file: 'purr_soft.ogg', rate: 0.95, gain: 0.60 },
      ],
    };
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async preload() {
    if (this.loaded) return;
    this.loaded = true;
    const ctx = this.ensureContext();
    const all = [...this.manifest.meows, ...this.manifest.purrs];
    await Promise.all(
      all.map(async (entry) => {
        try {
          const raw = await window.clydeAPI.loadSoundBuffer(entry.file);
          if (!raw) return;
          const arrBuf = raw instanceof ArrayBuffer
            ? raw
            : raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
          const buf = await ctx.decodeAudioData(arrBuf);
          this.buffers.set(entry.id, buf);
        } catch (err) {
          console.warn('[ClydeAudio] Could not load', entry.id, err);
        }
      })
    );
    console.log(`[ClydeAudio] Decoded ${this.buffers.size}/${all.length} real cat audio clips`);
  }

  setConfig(enabled, volume) {
    this.enabled = !!enabled;
    this.volume = Math.max(0, Math.min(1, Number(volume) || 0.72));
    if (!this.enabled) {
      this.stopPurr(0.2);
    } else if (this.purrGain && this.ctx) {
      this.purrGain.gain.setTargetAtTime(this.purrTargetVol * this.volume, this.ctx.currentTime, 0.12);
    }
  }

  playMeow(mood = 'any') {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastMeowAt < 650) return;
    this.lastMeowAt = now;

    const ctx = this.ensureContext();
    let pool = this.manifest.meows.filter((m) => this.buffers.has(m.id));
    if (pool.length === 0) {
      this._synthSoftMeow();
      return;
    }

    let chosen = pool[Math.floor(Math.random() * pool.length)];
    if (mood === 'sweet' && this.buffers.has('meow_sweet')) {
      chosen = this.manifest.meows[Math.random() < 0.6 ? 0 : 4];
    } else if (mood === 'beg' && this.buffers.has('meow_pleading')) {
      chosen = this.manifest.meows[Math.random() < 0.65 ? 1 : 2];
    } else if (mood === 'chirp' && this.buffers.has('meow_short')) {
      chosen = this.manifest.meows[5];
    }

    const buf = this.buffers.get(chosen.id);
    if (!buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const [rMin, rMax] = chosen.rate;
    const rate = rMin + Math.random() * (rMax - rMin);
    src.playbackRate.value = rate;

    // Gentle warmth filter so playback sounds intimate & cozy on desktop speakers
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 5400;

    const gain = ctx.createGain();
    const targetGain = chosen.gain * this.volume;
    const t = ctx.currentTime;
    const playDur = Math.min(buf.duration / rate, 2.2);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, targetGain), t + 0.04);
    gain.gain.setValueAtTime(Math.max(0.001, targetGain), t + Math.max(0.08, playDur - 0.16));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + playDur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t, 0, playDur);
  }

  startPurr(intensity = 0.65, style = 'cozy') {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    this.purrTargetVol = intensity;

    if (this.purrNode && this.purrGain) {
      this.purrGain.gain.setTargetAtTime(intensity * this.volume * 0.65, ctx.currentTime, 0.25);
      return;
    }

    const prefId =
      style === 'deep' ? 'purr_deep' :
      style === 'happy' ? 'purr_happy' :
      style === 'soft' ? 'purr_soft' : 'purr_cozy';
    let entry = this.manifest.purrs.find((p) => p.id === prefId && this.buffers.has(p.id));
    if (!entry) {
      entry = this.manifest.purrs.find((p) => this.buffers.has(p.id));
    }
    if (!entry) return;

    const buf = this.buffers.get(entry.id);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = entry.rate + (Math.random() - 0.5) * 0.05;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(entry.gain * intensity * this.volume, ctx.currentTime + 0.45);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.purrNode = src;
    this.purrGain = gain;
  }

  stopPurr(fadeSec = 0.6) {
    if (!this.purrNode || !this.purrGain || !this.ctx) return;
    const node = this.purrNode;
    const gain = this.purrGain;
    this.purrNode = null;
    this.purrGain = null;
    this.purrTargetVol = 0;

    const t = this.ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + fadeSec);
      node.stop(t + fadeSec + 0.05);
    } catch (_) {}
  }

  // Soft wet tongue-lick sound for Bonkers Purr Pops & wet food!
  playLick() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.11);
    const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950 + Math.random() * 350, t);
    bp.frequency.exponentialRampToValueAtTime(2100 + Math.random() * 400, t + 0.09);
    bp.Q.value = 2.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22 * this.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  }

  // Crispy crunch sound for crunchy treats & freeze-dried salmon!
  playCrunch() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    for (let burst = 0; burst < 3; burst++) {
      const offset = burst * (0.055 + Math.random() * 0.03);
      const len = Math.floor(ctx.sampleRate * 0.045);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 1.8);
        ch[i] = (Math.random() * 2 - 1) * decay;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1800 + Math.random() * 1400;
      hp.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.value = (0.28 - burst * 0.05) * this.volume;

      src.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      src.start(t + offset);
    }
  }

  // Soft pop/plop when placing a treat, plate, or mat on the desktop
  playSoftPop() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.07);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 * this.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  // Cute realistic mouse squeak when scurrying away or getting caught by Clyde!
  playMouseSqueak(caught = false) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    const chirps = caught ? 2 : 1;
    for (let i = 0; i < chirps; i++) {
      const start = t + i * 0.095;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const base = caught ? 2500 + i * 320 : 2850 + Math.random() * 450;
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.38, start + 0.035);
      osc.frequency.exponentialRampToValueAtTime(base * 0.85, start + 0.08);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime((caught ? 0.13 : 0.08) * this.volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.09);
    }
  }

  // Soft playful cat hunting ekekek chirp when Clyde locks onto a mouse!
  playHuntChirp() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = t + i * 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620 + Math.random() * 90, start);
      osc.frequency.exponentialRampToValueAtTime(840 + Math.random() * 110, start + 0.045);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1900;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09 * this.volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.06);
    }
  }

  // Warm, plush soft palm "pat-pat" thump sound for big-cat butt pats / cat bongos!
  playButtPat() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const t = ctx.currentTime;

    // Soft low hollow plush thump
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = 118 + Math.random() * 24;
    osc.frequency.setValueAtTime(baseFreq * 1.45, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, t + 0.075);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, t);
    oscGain.gain.linearRampToValueAtTime(0.28 * this.volume, t + 0.008);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);

    // Subtle soft fur-tap transient
    const len = Math.floor(ctx.sampleRate * 0.032);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 680 + Math.random() * 180;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.16 * this.volume;

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(t);
  }

  // Gentle cozy fur-scratching ("scritch-scritch") sound for tail-base & chin scratches!
  playScratch() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.095);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const env = Math.sin(p * Math.PI) * (0.65 + 0.35 * Math.sin(p * Math.PI * 6));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400 + Math.random() * 450, t);
    bp.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 * this.volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  }

  _synthSoftMeow() {
    const ctx = this.ensureContext();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.linearRampToValueAtTime(640, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.45);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18 * this.volume, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.47);
  }
}

window.ClydeAudio = ClydeAudio;
