// ============================================
// SHADOW STRIKE - Audio Manager
// Procedural audio generation using Web Audio API
// ============================================

class AudioManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.volume = 0.7;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.volume;
            this.masterGain.connect(this.ctx.destination);
            this.initialized = true;
        } catch (e) {
            console.warn('Audio not available:', e);
        }
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.masterGain) {
            this.masterGain.gain.value = vol;
        }
    }

    // Sniper rifle shot - deep, powerful boom with echo
    playShot() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        // Initial crack/transient
        const crack = this.ctx.createOscillator();
        const crackGain = this.ctx.createGain();
        crack.type = 'sawtooth';
        crack.frequency.setValueAtTime(800, now);
        crack.frequency.exponentialRampToValueAtTime(80, now + 0.08);
        crackGain.gain.setValueAtTime(0.6, now);
        crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        crack.connect(crackGain);
        crackGain.connect(this.masterGain);
        crack.start(now);
        crack.stop(now + 0.15);

        // Deep boom
        const boom = this.ctx.createOscillator();
        const boomGain = this.ctx.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(120, now);
        boom.frequency.exponentialRampToValueAtTime(30, now + 0.4);
        boomGain.gain.setValueAtTime(0.5, now);
        boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        boom.connect(boomGain);
        boomGain.connect(this.masterGain);
        boom.start(now);
        boom.stop(now + 0.5);

        // Noise burst for realism
        const bufferSize = this.ctx.sampleRate * 0.3;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            noiseData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.05));
        }
        const noise = this.ctx.createBufferSource();
        const noiseGain = this.ctx.createGain();
        const noiseFilter = this.ctx.createBiquadFilter();
        noise.buffer = noiseBuffer;
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(3000, now);
        noiseFilter.frequency.exponentialRampToValueAtTime(200, now + 0.3);
        noiseGain.gain.setValueAtTime(0.4, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.masterGain);
        noise.start(now);

        // Echo / reverb tail
        for (let i = 1; i <= 3; i++) {
            const echo = this.ctx.createOscillator();
            const echoGain = this.ctx.createGain();
            echo.type = 'sine';
            echo.frequency.setValueAtTime(60 + i * 10, now + i * 0.15);
            echo.frequency.exponentialRampToValueAtTime(20, now + i * 0.15 + 0.4);
            echoGain.gain.setValueAtTime(0.15 / i, now + i * 0.15);
            echoGain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.4);
            echo.connect(echoGain);
            echoGain.connect(this.masterGain);
            echo.start(now + i * 0.15);
            echo.stop(now + i * 0.15 + 0.5);
        }
    }

    // Pistol shot - lighter and quicker
    playPistolShot() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.1);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.12);

        // Noise
        const bufferSize = this.ctx.sampleRate * 0.1;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            noiseData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.02));
        }
        const noise = this.ctx.createBufferSource();
        const noiseGain = this.ctx.createGain();
        noise.buffer = noiseBuffer;
        noiseGain.gain.setValueAtTime(0.3, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        noise.connect(noiseGain);
        noiseGain.connect(this.masterGain);
        noise.start(now);
    }

    // Bullet impact
    playImpact() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * 0.15;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.02));
        }
        const source = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        source.buffer = buffer;
        filter.type = 'bandpass';
        filter.frequency.value = 2000;
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start(now);
    }

    // Hit marker sound
    playHitMarker() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1800, now);
        osc.frequency.setValueAtTime(2200, now + 0.03);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
    }

    // Headshot sound (higher pitch, more satisfying)
    playHeadshot() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        
        // Double ding
        [0, 0.06].forEach((delay, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(2400 + i * 400, now + delay);
            gain.gain.setValueAtTime(0.2, now + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.12);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + delay);
            osc.stop(now + delay + 0.12);
        });
    }

    // Bolt action cycling
    playBoltAction() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        // Metal click up
        const click1 = this.ctx.createOscillator();
        const g1 = this.ctx.createGain();
        click1.type = 'triangle';
        click1.frequency.setValueAtTime(3000, now + 0.2);
        click1.frequency.exponentialRampToValueAtTime(800, now + 0.24);
        g1.gain.setValueAtTime(0.12, now + 0.2);
        g1.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        click1.connect(g1);
        g1.connect(this.masterGain);
        click1.start(now + 0.2);
        click1.stop(now + 0.26);

        // Slide
        const bufferSize = this.ctx.sampleRate * 0.15;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.03 * Math.sin(i / 20);
        }
        const src = this.ctx.createBufferSource();
        const g2 = this.ctx.createGain();
        src.buffer = buffer;
        g2.gain.setValueAtTime(0.15, now + 0.3);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        src.connect(g2);
        g2.connect(this.masterGain);
        src.start(now + 0.3);

        // Click down
        const click2 = this.ctx.createOscillator();
        const g3 = this.ctx.createGain();
        click2.type = 'triangle';
        click2.frequency.setValueAtTime(2500, now + 0.5);
        click2.frequency.exponentialRampToValueAtTime(600, now + 0.54);
        g3.gain.setValueAtTime(0.12, now + 0.5);
        g3.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
        click2.connect(g3);
        g3.connect(this.masterGain);
        click2.start(now + 0.5);
        click2.stop(now + 0.56);
    }

    // Reload magazine
    playReload() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        // Mag out
        const out = this.ctx.createOscillator();
        const g1 = this.ctx.createGain();
        out.type = 'triangle';
        out.frequency.setValueAtTime(1200, now);
        out.frequency.exponentialRampToValueAtTime(400, now + 0.08);
        g1.gain.setValueAtTime(0.1, now);
        g1.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        out.connect(g1);
        g1.connect(this.masterGain);
        out.start(now);
        out.stop(now + 0.1);

        // Mag in
        const inOsc = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        inOsc.type = 'triangle';
        inOsc.frequency.setValueAtTime(600, now + 0.8);
        inOsc.frequency.setValueAtTime(2000, now + 0.82);
        g2.gain.setValueAtTime(0.12, now + 0.8);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        inOsc.connect(g2);
        g2.connect(this.masterGain);
        inOsc.start(now + 0.8);
        inOsc.stop(now + 0.9);
    }

    // Empty click
    playEmpty() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1500, now);
        osc.frequency.exponentialRampToValueAtTime(400, now + 0.03);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.05);
    }

    // Enemy death sound
    playEnemyDeath() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.3);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.3);
    }

    // Footstep
    playFootstep() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * 0.08;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.08 * Math.exp(-i / (this.ctx.sampleRate * 0.015));
        }
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        src.buffer = buffer;
        filter.type = 'lowpass';
        filter.frequency.value = 500 + Math.random() * 300;
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);
    }

    // Scope zoom sound
    playScopeZoom() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.12);
    }

    // Player hurt
    playHurt() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const bufferSize = this.ctx.sampleRate * 0.2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.04));
        }
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        src.buffer = buffer;
        filter.type = 'lowpass';
        filter.frequency.value = 800;
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);
    }

    // ---- Zombie sounds ----

    // Zombie death - wet crunch/splatter
    playZombieDeath() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        // Wet crunch
        const bufferSize = this.ctx.sampleRate * 0.4;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const t = i / this.ctx.sampleRate;
            data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 8) * 0.5
                     + Math.sin(t * 150) * Math.exp(-t * 12) * 0.3;
        }
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        src.buffer = buffer;
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2000, now);
        filter.frequency.exponentialRampToValueAtTime(300, now + 0.3);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);

        // Low thud
        const thud = this.ctx.createOscillator();
        const thudGain = this.ctx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(100, now);
        thud.frequency.exponentialRampToValueAtTime(30, now + 0.3);
        thudGain.gain.setValueAtTime(0.2, now);
        thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        thud.connect(thudGain);
        thudGain.connect(this.masterGain);
        thud.start(now);
        thud.stop(now + 0.35);
    }

    // Zombie alert - growl when spotting player
    playZombieAlert() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc2.type = 'square';
        osc.frequency.setValueAtTime(120, now);
        osc.frequency.linearRampToValueAtTime(200, now + 0.15);
        osc.frequency.linearRampToValueAtTime(80, now + 0.5);
        osc2.frequency.setValueAtTime(123, now);
        osc2.frequency.linearRampToValueAtTime(205, now + 0.15);
        osc2.frequency.linearRampToValueAtTime(82, now + 0.5);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 400;
        filter.Q.value = 3;

        osc.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc2.start(now);
        osc.stop(now + 0.5);
        osc2.stop(now + 0.5);
    }

    // Zombie groan - ambient idle sound
    playZombieGroan() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        const duration = 0.8 + Math.random() * 0.6;
        const baseFreq = 60 + Math.random() * 40;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.linearRampToValueAtTime(baseFreq + 20, now + duration * 0.3);
        osc.frequency.linearRampToValueAtTime(baseFreq - 10, now + duration);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(300, now);
        filter.frequency.linearRampToValueAtTime(500, now + duration * 0.4);
        filter.frequency.linearRampToValueAtTime(250, now + duration);
        filter.Q.value = 5;

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.1);
        gain.gain.setValueAtTime(0.06, now + duration * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + duration);
    }

    // Zombie attack - snarl + bite
    playZombieAttack() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        // Snarl
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(250, now + 0.05);
        osc.frequency.linearRampToValueAtTime(60, now + 0.25);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 500;
        filter.Q.value = 2;

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.3);

        // Bite snap
        const bufferSize = this.ctx.sampleRate * 0.08;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.01));
        }
        const src = this.ctx.createBufferSource();
        const snapGain = this.ctx.createGain();
        src.buffer = buffer;
        snapGain.gain.setValueAtTime(0.2, now + 0.1);
        snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        src.connect(snapGain);
        snapGain.connect(this.masterGain);
        src.start(now + 0.1);
    }

    // Spitter zombie projectile
    playZombieSpit() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        const bufferSize = this.ctx.sampleRate * 0.3;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const t = i / this.ctx.sampleRate;
            data[i] = (Math.random() * 2 - 1) * 0.2 * Math.sin(t * 80) * Math.exp(-t * 5);
        }
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        src.buffer = buffer;
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, now);
        filter.frequency.exponentialRampToValueAtTime(300, now + 0.3);
        filter.Q.value = 2;
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);

        // Wet sound overlay
        const osc = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.25);
        og.gain.setValueAtTime(0.05, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(og);
        og.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.25);
    }

    // Boss zombie roar - deep, resonant, terrifying
    playZombieBossRoar() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        // Deep base roar
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc1.type = 'sawtooth';
        osc2.type = 'square';
        osc1.frequency.setValueAtTime(60, now);
        osc1.frequency.linearRampToValueAtTime(150, now + 0.2);
        osc1.frequency.linearRampToValueAtTime(40, now + 1.2);
        osc2.frequency.setValueAtTime(63, now);
        osc2.frequency.linearRampToValueAtTime(155, now + 0.2);
        osc2.frequency.linearRampToValueAtTime(42, now + 1.2);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.15);
        gain.gain.setValueAtTime(0.2, now + 0.6);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, now);
        filter.frequency.linearRampToValueAtTime(300, now + 1.0);
        filter.Q.value = 4;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.2);
        osc2.stop(now + 1.2);

        // Distortion noise layer
        const bufferSize = this.ctx.sampleRate * 1.0;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const t = i / this.ctx.sampleRate;
            data[i] = (Math.random() * 2 - 1) * 0.1 * Math.sin(t * 20) *
                      (t < 0.3 ? t / 0.3 : Math.exp(-(t - 0.3) * 3));
        }
        const src = this.ctx.createBufferSource();
        const noiseGain = this.ctx.createGain();
        const noiseFilter = this.ctx.createBiquadFilter();
        src.buffer = buffer;
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.value = 200;
        noiseFilter.Q.value = 2;
        noiseGain.gain.setValueAtTime(0.12, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
        src.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.masterGain);
        src.start(now);
    }

    // Power-up pickup
    playPowerUp() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.08);
            gain.gain.setValueAtTime(0.12, now + i * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.15);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + i * 0.08);
            osc.stop(now + i * 0.08 + 0.15);
        });
    }

    // Upgrade purchase
    playUpgrade() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.2);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.3);

        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1600, now + 0.15);
        gain2.gain.setValueAtTime(0.1, now + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc2.connect(gain2);
        gain2.connect(this.masterGain);
        osc2.start(now + 0.15);
        osc2.stop(now + 0.4);
    }

    // Combo milestone
    playComboMilestone() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        [880, 1320, 1760].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.05);
            gain.gain.setValueAtTime(0.1, now + i * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.2);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + i * 0.05);
            osc.stop(now + i * 0.05 + 0.2);
        });
    }

    // Ambient wind
    startAmbient() {
        if (!this.initialized) return;
        this._ambientLoop();
    }

    _ambientLoop() {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;
        const duration = 4;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            const t = i / this.ctx.sampleRate;
            data[i] = (Math.random() * 2 - 1) * 0.015 * (0.5 + 0.5 * Math.sin(t * 0.3));
        }
        
        const src = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        src.buffer = buffer;
        filter.type = 'lowpass';
        filter.frequency.value = 200;
        gain.gain.value = 0.3;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        src.start(now);
        src.onended = () => this._ambientLoop();
    }
}

const audioManager = new AudioManager();
