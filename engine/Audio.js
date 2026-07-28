// ============================================
// Afro Penalty Cup — Web Audio API Manager
// ============================================

export class Audio {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.musicGain = null;
        this.initialized = false;
        this.muted = false;
        this._volume = 0.7;
        this._musicVolume = 0.5;
    }

    /** Initialize audio context (must be called from user gesture) */
    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.connect(this.ctx.destination);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.connect(this.masterGain);
            this.sfxGain.gain.value = this._volume;

            this.musicGain = this.ctx.createGain();
            this.musicGain.connect(this.masterGain);
            this.musicGain.gain.value = this._musicVolume;

            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    set volume(v) {
        this._volume = v;
        if (this.sfxGain) this.sfxGain.gain.value = v;
    }
    get volume() { return this._volume; }

    set musicVolume(v) {
        this._musicVolume = v;
        if (this.musicGain) this.musicGain.gain.value = v;
    }
    get musicVolume() { return this._musicVolume; }

    toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain) {
            this.masterGain.gain.value = this.muted ? 0 : 1;
        }
        return this.muted;
    }

    // ---- Procedural Sound Effects ----

    /** Kick sound — sharp attack with thud */
    kick(power = 0.8) {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;

        // Thud (low freq burst)
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200 * power, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.15);
        gain.gain.setValueAtTime(0.6 * power, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.2);

        // Impact noise
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.08, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.15));
        }
        const noise = this.ctx.createBufferSource();
        const noiseGain = this.ctx.createGain();
        noise.buffer = buf;
        noiseGain.gain.setValueAtTime(0.4 * power, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        noise.connect(noiseGain);
        noiseGain.connect(this.sfxGain);
        noise.start(t);
    }

    /** Whistle sound */
    whistle(duration = 0.8) {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2800, t);
        osc.frequency.setValueAtTime(3200, t + duration * 0.3);
        osc.frequency.setValueAtTime(2600, t + duration * 0.7);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.25, t + 0.05);
        gain.gain.setValueAtTime(0.25, t + duration - 0.1);
        gain.gain.linearRampToValueAtTime(0, t + duration);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + duration);
    }

    /** Short whistle chirp */
    chirp() {
        this.whistle(0.3);
    }

    /** Goal celebration sound — rising tone + crowd burst */
    goal() {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;

        // Rising celebration tone
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.linearRampToValueAtTime(800, t + 0.3);
        osc.frequency.setValueAtTime(800, t + 0.3);
        osc.frequency.linearRampToValueAtTime(600, t + 0.8);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.linearRampToValueAtTime(0.25, t + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 1.2);

        // Crowd burst
        this._crowdBurst(0.8, 1.5);
    }

    /** Save sound — low thud + crowd reaction */
    save() {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;

        // Glove thud
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.2);
        gain.gain.setValueAtTime(0.5, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.25);

        this._crowdBurst(0.5, 1.0);
    }

    /** Post hit — metallic ring */
    postHit() {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;

        for (const freq of [1200, 2400, 3600]) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.15, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
            osc.connect(gain);
            gain.connect(this.sfxGain);
            osc.start(t);
            osc.stop(t + 0.6);
        }
    }

    /** Net rustle */
    netHit() {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.3, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.3)) * 0.3;
        }
        const noise = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        noise.buffer = buf;
        filter.type = 'bandpass';
        filter.frequency.value = 3000;
        filter.Q.value = 2;
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        noise.start(t);
    }

    /** Button click */
    click() {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 800;
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.06);
    }

    /** Hover sound */
    hover() {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 600;
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.04);
    }

    /** Crowd ambient — looping noise */
    startCrowdAmbient() {
        if (!this.initialized || this._crowdNode) return;
        const bufSize = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.1;
            // Add slow wave
            data[i] += Math.sin(i / (this.ctx.sampleRate * 0.8)) * 0.03;
        }
        this._crowdNode = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        this._crowdNode.buffer = buf;
        this._crowdNode.loop = true;
        filter.type = 'lowpass';
        filter.frequency.value = 800;
        gain.gain.value = 0.15;
        this._crowdNode.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        this._crowdNode.start();
        this._crowdGain = gain;
    }

    stopCrowdAmbient() {
        if (this._crowdNode) {
            this._crowdNode.stop();
            this._crowdNode = null;
            this._crowdGain = null;
        }
    }

    /** Crowd burst — momentary cheer */
    _crowdBurst(vol = 0.6, dur = 1.0) {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;
        const bufSize = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            const env = Math.exp(-i / (bufSize * 0.4));
            data[i] = (Math.random() * 2 - 1) * env;
        }
        const noise = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        noise.buffer = buf;
        filter.type = 'bandpass';
        filter.frequency.value = 1500;
        filter.Q.value = 0.5;
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        noise.start(t);
    }

    /** Miss groan */
    miss() {
        if (!this.initialized) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.linearRampToValueAtTime(200, t + 0.5);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.6);

        // Crowd groan
        const bufSize = Math.floor(this.ctx.sampleRate * 0.8);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.3)) * 0.3;
        }
        const noise = this.ctx.createBufferSource();
        const nGain = this.ctx.createGain();
        noise.buffer = buf;
        nGain.gain.setValueAtTime(0.3, t);
        nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
        noise.connect(nGain);
        nGain.connect(this.sfxGain);
        noise.start(t);
    }
}
