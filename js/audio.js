/**
 * Chronicles of Aethelgard - Web Audio Procedural Synthesizer
 * Zero external audio files required! Synthesizes 8-bit/16-bit SFX & BGM on the fly.
 */

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.bgmGain = null;
        this.isMuted = false;
        this.volume = 0.6;
        this.currentTrack = null;
        this.bgmTimer = null;
        this.stepNote = 0;
        this.initOnUserGesture();
    }

    init() {
        if (this.ctx) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
            
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
            this.sfxGain.connect(this.masterGain);

            this.bgmGain = this.ctx.createGain();
            this.bgmGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
            this.bgmGain.connect(this.masterGain);
            // Map music may be requested before the first user gesture.
            if (this.currentTrack) {
                const track = this.currentTrack;
                this.currentTrack = null;
                this.playBGM(track);
            }
        } catch (e) {
            console.warn("AudioContext not supported or blocked", e);
        }
    }

    initOnUserGesture() {
        const unlock = () => {
            this.init();
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            window.removeEventListener('keydown', unlock);
            window.removeEventListener('mousedown', unlock);
            window.removeEventListener('touchstart', unlock);
        };
        window.addEventListener('keydown', unlock);
        window.addEventListener('mousedown', unlock);
        window.addEventListener('touchstart', unlock);
    }

    setMute(mute) {
        this.isMuted = mute;
        if (!mute && this.currentTrack && !this.bgmTimer && this.ctx) {
            const track = this.currentTrack;
            this.currentTrack = null;
            this.playBGM(track);
        }
        if (!this.masterGain) return;
        this.masterGain.gain.setValueAtTime(mute ? 0 : this.volume, this.ctx.currentTime);
    }

    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
        if (this.masterGain && !this.isMuted) {
            this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
        }
    }

    // --- SOUND EFFECTS SYNTHESIZERS ---

    playSFX(type) {
        if (!this.ctx || this.isMuted) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const now = this.ctx.currentTime;

        switch (type) {
            case 'click': {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.linearRampToValueAtTime(0, now + 0.04);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now);
                osc.stop(now + 0.05);
                break;
            }

            case 'step': {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(110, now);
                osc.frequency.linearRampToValueAtTime(60, now + 0.05);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.linearRampToValueAtTime(0, now + 0.05);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now);
                osc.stop(now + 0.06);
                break;
            }

            case 'slash': {
                // White noise burst with bandpass sweep
                const bufferSize = this.ctx.sampleRate * 0.12;
                const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = Math.random() * 2 - 1;
                }
                const noise = this.ctx.createBufferSource();
                noise.buffer = buffer;
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(1800, now);
                filter.frequency.exponentialRampToValueAtTime(400, now + 0.12);
                filter.Q.value = 3;

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.5, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.sfxGain);
                noise.start(now);
                break;
            }

            case 'hit': {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
                gain.gain.setValueAtTime(0.6, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now);
                osc.stop(now + 0.16);
                break;
            }

            case 'crit': {
                // Heavy hit + impact chord
                this.playSFX('hit');
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(320, now);
                osc.frequency.exponentialRampToValueAtTime(60, now + 0.25);
                gain.gain.setValueAtTime(0.5, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now);
                osc.stop(now + 0.26);
                break;
            }

            case 'magic': {
                // Shimmering arpeggio
                const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
                freqs.forEach((freq, idx) => {
                    const t = now + idx * 0.05;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, t);
                    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.18);
                    gain.gain.setValueAtTime(0.25, t);
                    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.18);
                    osc.connect(gain);
                    gain.connect(this.sfxGain);
                    osc.start(t);
                    osc.stop(t + 0.2);
                });
                break;
            }

            case 'heal': {
                const freqs = [392.00, 493.88, 587.33, 783.99]; // G4, B4, D5, G5
                freqs.forEach((freq, idx) => {
                    const t = now + idx * 0.07;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, t);
                    gain.gain.setValueAtTime(0.3, t);
                    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.28);
                    osc.connect(gain);
                    gain.connect(this.sfxGain);
                    osc.start(t);
                    osc.stop(t + 0.3);
                });
                break;
            }

            case 'coin': {
                const osc1 = this.ctx.createOscillator();
                const osc2 = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc1.type = 'sine';
                osc2.type = 'sine';
                osc1.frequency.setValueAtTime(987.77, now); // B5
                osc1.frequency.setValueAtTime(1318.51, now + 0.08); // E6
                osc2.frequency.setValueAtTime(1975.53, now + 0.08); // B6
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.linearRampToValueAtTime(0.35, now + 0.08);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(this.sfxGain);
                osc1.start(now);
                osc1.stop(now + 0.36);
                osc2.start(now + 0.08);
                osc2.stop(now + 0.36);
                break;
            }

            case 'chest': {
                const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
                notes.forEach((freq, idx) => {
                    const t = now + idx * 0.1;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(freq, t);
                    gain.gain.setValueAtTime(0.25, t);
                    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.22);
                    osc.connect(gain);
                    gain.connect(this.sfxGain);
                    osc.start(t);
                    osc.stop(t + 0.23);
                });
                break;
            }

            case 'levelup': {
                const notes = [392.00, 523.25, 659.25, 783.99, 1046.50]; // G4, C5, E5, G5, C6
                notes.forEach((freq, idx) => {
                    const t = now + idx * 0.12;
                    const dur = idx === notes.length - 1 ? 0.6 : 0.18;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, t);
                    gain.gain.setValueAtTime(0.35, t);
                    gain.gain.exponentialRampToValueAtTime(0.005, t + dur);
                    osc.connect(gain);
                    gain.connect(this.sfxGain);
                    osc.start(t);
                    osc.stop(t + dur + 0.02);
                });
                break;
            }

            case 'flee': {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(150, now + 0.3);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                osc.start(now);
                osc.stop(now + 0.32);
                break;
            }

            case 'gameover': {
                const notes = [329.63, 311.13, 293.66, 277.18]; // E4, Eb4, D4, C#4
                notes.forEach((freq, idx) => {
                    const t = now + idx * 0.28;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(freq, t);
                    gain.gain.setValueAtTime(0.3, t);
                    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
                    osc.connect(gain);
                    gain.connect(this.sfxGain);
                    osc.start(t);
                    osc.stop(t + 0.42);
                });
                break;
            }

            case 'victory': {
                const notes = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.50];
                const timings = [0, 0.12, 0.24, 0.36, 0.52, 0.75];
                notes.forEach((freq, idx) => {
                    const t = now + timings[idx];
                    const dur = idx === notes.length - 1 ? 0.7 : 0.14;
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(freq, t);
                    gain.gain.setValueAtTime(0.3, t);
                    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);
                    osc.connect(gain);
                    gain.connect(this.sfxGain);
                    osc.start(t);
                    osc.stop(t + dur + 0.02);
                });
                break;
            }
        }
    }

    // --- PROCEDURAL BACKGROUND CHIPTUNE MUSIC ---

    playBGM(trackName) {
        if (this.currentTrack === trackName) return;
        this.stopBGM();
        this.currentTrack = trackName;
        if (!this.ctx || this.isMuted) return;

        // Pattern definition for tracks
        // [melodyFreq, bassFreq, stepDuration]
        const tracks = {
            village: {
                tempo: 120,
                // G major / E minor gentle pastoral melody
                notes: [
                    { m: 392.00, b: 196.00 }, // G4, G3
                    { m: 440.00, b: 196.00 }, // A4
                    { m: 493.88, b: 246.94 }, // B4, B3
                    { m: 587.33, b: 246.94 }, // D5
                    { m: 523.25, b: 261.63 }, // C5, C4
                    { m: 493.88, b: 261.63 }, // B4
                    { m: 440.00, b: 220.00 }, // A4, A3
                    { m: 392.00, b: 196.00 }, // G4, G3
                    { m: 329.63, b: 164.81 }, // E4, E3
                    { m: 392.00, b: 164.81 }, // G4
                    { m: 440.00, b: 220.00 }, // A4, A3
                    { m: 493.88, b: 246.94 }, // B4, B3
                    { m: 440.00, b: 220.00 }, // A4
                    { m: 392.00, b: 196.00 }, // G4
                    { m: 392.00, b: 196.00 }, // G4
                    { m: 0,      b: 196.00 }
                ]
            },
            forest: {
                tempo: 130,
                // D Dorian / Celtic exploration vibe
                notes: [
                    { m: 293.66, b: 146.83 }, // D4, D3
                    { m: 329.63, b: 146.83 }, // E4
                    { m: 349.23, b: 174.61 }, // F4, F3
                    { m: 392.00, b: 174.61 }, // G4
                    { m: 440.00, b: 220.00 }, // A4, A3
                    { m: 523.25, b: 220.00 }, // C5
                    { m: 440.00, b: 196.00 }, // A4, G3
                    { m: 392.00, b: 174.61 }, // G4, F3
                    { m: 349.23, b: 146.83 }, // F4, D3
                    { m: 392.00, b: 146.83 }, // G4
                    { m: 440.00, b: 220.00 }, // A4
                    { m: 349.23, b: 174.61 }, // F4
                    { m: 329.63, b: 146.83 }, // E4
                    { m: 293.66, b: 146.83 }, // D4
                    { m: 261.63, b: 130.81 }, // C4, C3
                    { m: 293.66, b: 146.83 }  // D4
                ]
            },
            dungeon: {
                tempo: 100,
                // Mysterious C minor arpeggiated ambient drone
                notes: [
                    { m: 261.63, b: 65.41 },  // C4, C2
                    { m: 311.13, b: 65.41 },  // Eb4
                    { m: 392.00, b: 65.41 },  // G4
                    { m: 466.16, b: 65.41 },  // Bb4
                    { m: 246.94, b: 61.74 },  // B3, B1
                    { m: 293.66, b: 61.74 },  // D4
                    { m: 392.00, b: 61.74 },  // G4
                    { m: 440.00, b: 61.74 },  // A4
                    { m: 207.65, b: 51.91 },  // Ab3, Ab1
                    { m: 261.63, b: 51.91 },  // C4
                    { m: 311.13, b: 51.91 },  // Eb4
                    { m: 392.00, b: 51.91 },  // G4
                    { m: 196.00, b: 49.00 },  // G3, G1
                    { m: 246.94, b: 49.00 },  // B3
                    { m: 293.66, b: 49.00 },  // D4
                    { m: 392.00, b: 49.00 }   // G4
                ]
            },
            battle: {
                tempo: 145,
                // Driving, high energy battle cadence in A minor
                notes: [
                    { m: 440.00, b: 110.00 }, // A4, A2
                    { m: 0,      b: 110.00 },
                    { m: 523.25, b: 110.00 }, // C5
                    { m: 440.00, b: 130.81 }, // A4, C3
                    { m: 587.33, b: 146.83 }, // D5, D3
                    { m: 523.25, b: 146.83 }, // C5
                    { m: 493.88, b: 123.47 }, // B4, B2
                    { m: 440.00, b: 110.00 }, // A4, A2
                    { m: 659.25, b: 164.81 }, // E5, E3
                    { m: 587.33, b: 146.83 }, // D5, D3
                    { m: 523.25, b: 130.81 }, // C5, C3
                    { m: 493.88, b: 123.47 }, // B4, B2
                    { m: 440.00, b: 110.00 }, // A4, A2
                    { m: 493.88, b: 110.00 }, // B4
                    { m: 523.25, b: 130.81 }, // C5
                    { m: 587.33, b: 146.83 }  // D5
                ]
            },
            boss: {
                tempo: 155,
                // Dramatic chromatic tension in D minor
                notes: [
                    { m: 293.66, b: 73.42 },  // D4, D2
                    { m: 349.23, b: 73.42 },  // F4
                    { m: 440.00, b: 73.42 },  // A4
                    { m: 554.37, b: 69.30 },  // C#5, C#2
                    { m: 587.33, b: 73.42 },  // D5
                    { m: 554.37, b: 69.30 },  // C#5
                    { m: 523.25, b: 65.41 },  // C5, C2
                    { m: 493.88, b: 61.74 },  // B4, B1
                    { m: 466.16, b: 58.27 },  // Bb4, Bb1
                    { m: 440.00, b: 55.00 },  // A4, A1
                    { m: 415.30, b: 51.91 },  // G#4, G#1
                    { m: 440.00, b: 55.00 },  // A4
                    { m: 493.88, b: 61.74 },  // B4
                    { m: 523.25, b: 65.41 },  // C5
                    { m: 554.37, b: 69.30 },  // C#5
                    { m: 587.33, b: 73.42 }   // D5
                ]
            }
        };

        const currentSong = tracks[trackName];
        if (!currentSong) return;

        const stepTime = (60 / currentSong.tempo) / 2; // eighth notes
        this.stepNote = 0;

        const playNextStep = () => {
            if (!this.ctx || this.isMuted || this.currentTrack !== trackName) return;
            const now = this.ctx.currentTime;
            const noteObj = currentSong.notes[this.stepNote % currentSong.notes.length];

            // Melody voice (Square wave for retro NES vibe)
            if (noteObj.m > 0) {
                const oscM = this.ctx.createOscillator();
                const gainM = this.ctx.createGain();
                oscM.type = 'square';
                oscM.frequency.setValueAtTime(noteObj.m, now);
                gainM.gain.setValueAtTime(0.08, now);
                gainM.gain.exponentialRampToValueAtTime(0.005, now + stepTime * 0.9);
                oscM.connect(gainM);
                gainM.connect(this.bgmGain);
                oscM.start(now);
                oscM.stop(now + stepTime);
            }

            // Bass voice (Warm triangle wave)
            if (noteObj.b > 0) {
                const oscB = this.ctx.createOscillator();
                const gainB = this.ctx.createGain();
                oscB.type = 'triangle';
                oscB.frequency.setValueAtTime(noteObj.b, now);
                gainB.gain.setValueAtTime(0.18, now);
                gainB.gain.linearRampToValueAtTime(0.08, now + stepTime * 0.9);
                oscB.connect(gainB);
                gainB.connect(this.bgmGain);
                oscB.start(now);
                oscB.stop(now + stepTime);
            }

            this.stepNote++;
            this.bgmTimer = setTimeout(playNextStep, stepTime * 1000);
        };

        playNextStep();
    }

    stopBGM() {
        if (this.bgmTimer) {
            clearTimeout(this.bgmTimer);
            this.bgmTimer = null;
        }
        this.currentTrack = null;
    }
}

// Global audio engine instance
const audio = new SoundEngine();
