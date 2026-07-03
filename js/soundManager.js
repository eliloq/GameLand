/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * SoundManager Class
 * Synthesizes gaming and UI sound effects using Web Audio API.
 * Provides controls for Master, Music, and Effects volumes with LocalStorage persistence.
 * Implements an ambient synthesizer background music track.
 */
class SoundManager {
  constructor() {
    this.ctx = null;
    
    // Default audio settings
    this.masterVolume = 0.5;
    this.musicVolume = 0.4;
    this.effectsVolume = 0.6;
    this.isMuted = false;

    // Music playback state
    this.musicIntervalId = null;
    this.musicActive = false;
    this.musicGainNode = null;

    this.loadSettings();
  }

  /**
   * Initializes AudioContext lazily to bypass modern browser autostart policies
   */
  initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupMasterNodes();
        
        // Start background music loop if desired
        this.startBackgroundMusic();
      }
    }
    
    // Resume context if suspended
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(e => console.warn('Could not resume audio context:', e));
    }
  }

  /**
   * Builds the Web Audio graph (Master and Sub-mixes)
   */
  setupMasterNodes() {
    if (!this.ctx) return;

    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // Music Volume Gain Node
    this.musicGainNode = this.ctx.createGain();
    this.musicGainNode.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    this.musicGainNode.connect(this.masterGain);

    // SFX/Effects Gain Node
    this.effectsGain = this.ctx.createGain();
    this.effectsGain.gain.setValueAtTime(this.effectsVolume, this.ctx.currentTime);
    this.effectsGain.connect(this.masterGain);
  }

  /**
   * Retrieves volume settings from LocalStorage
   */
  loadSettings() {
    const masterSec = localStorage.getItem('sound_master_volume');
    if (masterSec !== null) this.masterVolume = parseFloat(masterSec);

    const musicSec = localStorage.getItem('sound_music_volume');
    if (musicSec !== null) this.musicVolume = parseFloat(musicSec);

    const fxSec = localStorage.getItem('sound_effects_volume');
    if (fxSec !== null) this.effectsVolume = parseFloat(fxSec);

    const mutedSec = localStorage.getItem('sound_muted');
    if (mutedSec !== null) this.isMuted = mutedSec === 'true';
  }

  /**
   * Saves settings to LocalStorage and updates audio graph parameters
   */
  saveSettings() {
    localStorage.setItem('sound_master_volume', this.masterVolume.toString());
    localStorage.setItem('sound_music_volume', this.musicVolume.toString());
    localStorage.setItem('sound_effects_volume', this.effectsVolume.toString());
    localStorage.setItem('sound_muted', this.isMuted.toString());

    this.syncGainNodes();
  }

  /**
   * Direct synchronization helper for Web Audio gain volumes
   */
  syncGainNodes() {
    if (!this.ctx || !this.masterGain) return;

    // Master Gain
    const targetMaster = this.isMuted ? 0 : this.masterVolume;
    this.masterGain.gain.setTargetAtTime(targetMaster, this.ctx.currentTime, 0.05);

    // Music Level
    if (this.musicGainNode) {
      this.musicGainNode.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.05);
    }

    // Effects Level
    if (this.effectsGain) {
      this.effectsGain.gain.setTargetAtTime(this.effectsVolume, this.ctx.currentTime, 0.05);
    }
  }

  /**
   * Set Master volume level [0..1]
   */
  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, val));
    this.saveSettings();
  }

  /**
   * Set Music volume level [0..1]
   */
  setMusicVolume(val) {
    this.musicVolume = Math.max(0, Math.min(1, val));
    this.saveSettings();
  }

  /**
   * Set Effects Volume [0..1]
   */
  setEffectsVolume(val) {
    this.effectsVolume = Math.max(0, Math.min(1, val));
    this.saveSettings();
  }

  /**
   * Toggles mute state
   */
  toggleMute() {
    this.isMuted = !this.isMuted;
    this.saveSettings();
    return this.isMuted;
  }

  /**
   * Helper to create standard oscillator for swift playbacks
   */
  createOsc(type, freq, duration, gainStart = 0.2, fadeTime = 0.1) {
    this.initContext();
    if (!this.ctx || !this.effectsGain) return null;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    gainNode.gain.setValueAtTime(gainStart, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(this.effectsGain);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);

    return { osc, gainNode };
  }

  /**
   * Noise generator for explosive/percussive SFX
   */
  playNoiseNode(duration, bandpassFreq, gainStart = 0.4) {
    this.initContext();
    if (!this.ctx || !this.effectsGain) return;

    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Fill buffer with random noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    // Filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(bandpassFreq, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.5, this.ctx.currentTime);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(gainStart, this.ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    noiseNode.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.effectsGain);

    noiseNode.start();
    noiseNode.stop(this.ctx.currentTime + duration);
  }

  /* ========================================================================= */
  /*                      CORE SOUND EFFECT SYNTHESIZERS                       */
  /* ========================================================================= */

  /**
   * Whac-A-Mole: Hit Sound 🔨
   * Short descending heavy pitch sweep
   */
  playHit() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // Synth a nice wooden hammer hit
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.15);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(150, now);
    osc2.frequency.linearRampToValueAtTime(40, now + 0.1);

    gainNode.gain.setValueAtTime(0.35, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(this.effectsGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.2);
    osc2.stop(now + 0.2);
  }

  /**
   * General & Whac: Spark Bomb Sound 💣
   * Explosive noise blast + deep warning drop
   */
  playBomb() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Deep sine wave boom
    const boomOsc = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(180, now);
    boomOsc.frequency.exponentialRampToValueAtTime(30, now + 0.4);

    boomGain.gain.setValueAtTime(0.5, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    boomOsc.connect(boomGain);
    boomGain.connect(this.effectsGain);

    boomOsc.start(now);
    boomOsc.stop(now + 0.52);

    // Explosive metal crinkling
    this.playNoiseNode(0.45, 120, 0.4);
  }

  /**
   * Mine Escape: Explosion 💥
   * Full fidelity deep explosive blast
   */
  playExplosion() {
    this.playBomb();
  }

  /**
   * Whac / Mines / Memory Match / Levels: Victory / Completion Sound 🏆🎉
   * Radiant ascending major chord progression in sparkling tones
   */
  playVictory() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const duration = 0.8;

    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major scale arpeggio
    notes.forEach((freq, index) => {
      const noteDelay = index * 0.08;
      setTimeout(() => {
        if (!this.ctx) return;
        const nowLocal = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const subOsc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, nowLocal);
        
        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(freq / 2, nowLocal);

        gainNode.gain.setValueAtTime(0.12, nowLocal);
        gainNode.gain.exponentialRampToValueAtTime(0.001, nowLocal + 0.35);

        osc.connect(gainNode);
        subOsc.connect(gainNode);
        gainNode.connect(this.effectsGain);

        osc.start(nowLocal);
        subOsc.start(nowLocal);
        osc.stop(nowLocal + 0.45);
        subOsc.stop(nowLocal + 0.45);
      }, noteDelay * 1000);
    });
  }

  /**
   * Countdown Sound (10 seconds remaining) ⏰
   * Brief sharp warning beep
   */
  playCountdown() {
    this.createOsc('sine', 950, 0.07, 0.25);
  }

  /**
   * Mine Escape: Coin Collect Sound 💎
   * Classic retro high pitch dual bell chimes
   */
  playCoin() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Double-toned classic bell beep
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    o1.type = 'sine';
    o1.frequency.setValueAtTime(987.77, now); // B5
    o1.frequency.setValueAtTime(1318.51, now + 0.07); // E6

    o2.type = 'sine';
    o2.frequency.setValueAtTime(1318.51, now);
    o2.frequency.setValueAtTime(1975.53, now + 0.07); // B6

    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    o1.connect(g);
    o2.connect(g);
    g.connect(this.effectsGain);

    o1.start(now);
    o2.start(now);
    o1.stop(now + 0.35);
    o2.stop(now + 0.35);
  }

  /**
   * Mine Escape: Level Complete Sound 🏆
   * Glorious sweep upwards
   */
  playLevelComplete() {
    this.playVictory();
  }

  /**
   * Mine Escape: Game Over Sound ❌
   * Melodramatic descending mournful chord slide
   */
  playGameOver() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const baseNotes = [220, 196, 174.61, 146.83]; // A3, G3, F3, D3 descending
    baseNotes.forEach((freq, idx) => {
      setTimeout(() => {
        if (!this.ctx) return;
        const nowL = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const oSub = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        o.type = 'sawtooth';
        o.frequency.setValueAtTime(freq, nowL);
        o.frequency.linearRampToValueAtTime(freq * 0.85, nowL + 0.3);

        oSub.type = 'sine';
        oSub.frequency.setValueAtTime(freq / 2, nowL);

        g.gain.setValueAtTime(0.15, nowL);
        g.gain.exponentialRampToValueAtTime(0.001, nowL + 0.35);

        o.connect(g);
        oSub.connect(g);
        g.connect(this.effectsGain);

        o.start(nowL);
        oSub.start(nowL);
        o.stop(nowL + 0.38);
        oSub.stop(nowL + 0.38);
      }, idx * 110);
    });
  }

  /**
   * Memory match: Card Flip Sound 🃏
   * Quick smooth mid-pitch swish
   */
  playCardFlip() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(350, now + 0.08);

    g.gain.setValueAtTime(0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(g);
    g.connect(this.effectsGain);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  /**
   * Memory match: Match Sound ✅
   * Delightful ringing pleasant chord
   */
  playMatch() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [523.25, 659.25, 987.77]; // C5, E5, B5 (Major 7th harmony bell)
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(g);
      g.connect(this.effectsGain);

      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  /**
   * Memory match: Wrong Pair Sound ❌
   * Short dual discordance buzz
   */
  playWrongPair() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(135, now);
    
    o2.type = 'sawtooth';
    o2.frequency.setValueAtTime(139, now); // 4Hz beat frequency clash

    g.gain.setValueAtTime(0.2, now);
    g.gain.linearRampToValueAtTime(0.001, now + 0.25);

    o1.connect(g);
    o2.connect(g);
    g.connect(this.effectsGain);

    o1.start(now);
    o2.start(now);
    o1.stop(now + 0.26);
    o2.stop(now + 0.26);
  }

  /**
   * Memory Match Completion 🎉
   */
  playCompletion() {
    this.playVictory();
  }

  /**
   * UI: Button Click 🔘
   * Clean short physical switch click
   */
  playButtonClick() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.02);

    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    osc.connect(g);
    g.connect(this.effectsGain);

    osc.start(now);
    osc.stop(now + 0.03);
  }

  /**
   * UI: Achievement Unlock 🏅
   * Sparkly glittering major chord upward roll
   */
  playAchievementUnlock() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Golden upward scale
    const notes = [392.00, 493.88, 587.33, 783.99, 987.77, 1174.66]; // G major arpeggio
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        if (!this.ctx) return;
        const nowL = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        // High frequency bell tone
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, nowL);

        g.gain.setValueAtTime(0.1, nowL);
        g.gain.exponentialRampToValueAtTime(0.001, nowL + 0.4);

        osc.connect(g);
        g.connect(this.effectsGain);

        osc.start(nowL);
        osc.stop(nowL + 0.45);
      }, idx * 60);
    });
  }

  /**
   * UI: Level Up ⭐
   * Epic arcade synthesizer chime fanfare
   */
  playLevelUp() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Big sweep first
    const sweep = this.ctx.createOscillator();
    const sweepG = this.ctx.createGain();
    sweep.type = 'sine';
    sweep.frequency.setValueAtTime(100, now);
    sweep.frequency.exponentialRampToValueAtTime(1200, now + 0.6);
    sweepG.gain.setValueAtTime(0.12, now);
    sweepG.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    sweep.connect(sweepG);
    sweepG.connect(this.effectsGain);
    sweep.start(now);
    sweep.stop(now + 0.65);

    // Dynamic brass chord fanfare keys
    const chords = [261.63, 329.63, 392.00, 523.25]; // C major chord notes
    chords.forEach((freq) => {
      const o = this.ctx.createOscillator();
      const oSub = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq * 2, now + 0.3); // octaves

      oSub.type = 'triangle';
      oSub.frequency.setValueAtTime(freq, now + 0.3);

      g.gain.setValueAtTime(0, now);
      g.gain.setValueAtTime(0.15, now + 0.3); // sudden start
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      o.connect(g);
      oSub.connect(g);
      g.connect(this.effectsGain);

      o.start(now + 0.3);
      oSub.start(now + 0.3);
      o.stop(now + 1.3);
      oSub.stop(now + 1.3);
    });
  }

  /**
   * UI: Reward Claimed 🎁
   * Warm magical sparkly digital sweep
   */
  playRewardClaimed() {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        if (!this.ctx) return;
        const nowL = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, nowL);

        g.gain.setValueAtTime(0.1, nowL);
        g.gain.exponentialRampToValueAtTime(0.001, nowL + 0.2);

        osc.connect(g);
        g.connect(this.effectsGain);

        osc.start(nowL);
        osc.stop(nowL + 0.22);
      }, idx * 45);
    });
  }

  /* ========================================================================= */
  /*                     AMBIENT LEVEL CHORDS SYNTH BACKGROUND                 */
  /* ========================================================================= */

  /**
   * Activates a retro low-frequency synth pad layer as ambient music loop.
   * Generates pleasing soft, swelling sci-fi space chords on interval.
   */
  startBackgroundMusic() {
    if (this.musicActive) return;
    this.musicActive = true;

    const playChordSequence = () => {
      if (!this.musicActive || !this.ctx || !this.musicGainNode) return;
      const now = this.ctx.currentTime;

      // Deep space ambient chords prog:
      // Am9 (A, C, E, G, B) -> Fmaj9 (F, A, C, E, G) -> Cmaj9 (C, E, G, B, D) -> G6/11 (G, B, D, F, A)
      const chordProgs = [
        [110.00, 130.81, 164.81, 196.00, 246.94], // Am9: A2, C3, E3, G3, B3
        [87.31, 110.00, 130.81, 164.81, 196.00],  // Fmaj9: F2, A2, C3, E3, G3
        [130.81, 164.81, 196.00, 246.94, 293.66], // Cmaj9: C3, E3, G3, B3, D4
        [98.00, 123.47, 146.83, 174.61, 220.00]   // G6/11: G2, B2, D3, F3, A3
      ];

      // Select chord cyclically
      this.chordProgIdx = ((this.chordProgIdx || 0) + 1) % chordProgs.length;
      const selectChord = chordProgs[this.chordProgIdx];

      selectChord.forEach((freq) => {
        if (!this.musicActive || !this.ctx || !this.musicGainNode) return;
        const oNode = this.ctx.createOscillator();
        const gNode = this.ctx.createGain();

        oNode.type = 'sine'; // Sine waves are ultra soft and pure drone
        oNode.frequency.setValueAtTime(freq, now);

        // Soft attack & release envelope: 2.5s attack, 2s sustain, 3s release
        const attack = 2.5;
        const sustain = 2.0;
        const release = 3.0;

        gNode.gain.setValueAtTime(0.0, now);
        gNode.gain.linearRampToValueAtTime(0.04, now + attack); // ultra-soft volume
        gNode.gain.setValueAtTime(0.04, now + attack + sustain);
        gNode.gain.exponentialRampToValueAtTime(0.001, now + attack + sustain + release);

        oNode.connect(gNode);
        gNode.connect(this.musicGainNode);

        oNode.start(now);
        oNode.stop(now + attack + sustain + release + 0.1);
      });
    };

    // Initialize progress idx and play immediately
    this.chordProgIdx = 0;
    playChordSequence();

    // Loop chord swells every 7.5 seconds
    this.musicIntervalId = setInterval(() => {
      playChordSequence();
    }, 7500);
  }

  /**
   * Turns off the ambient generator
   */
  stopBackgroundMusic() {
    this.musicActive = false;
    if (this.musicIntervalId) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }

  // Compatibility sound aliases
  playWhacHit() { this.playHit(); }
  playWhacBomb() { this.playBomb(); }
  playWhacVictory() { this.playVictory(); }
  playMinesCoin() { this.playCoin(); }
  playMinesExplosion() { this.playExplosion(); }
  playMinesSuccess() { this.playLevelComplete(); }
  playMinesGameOver() { this.playGameOver(); }
  playMemoryFlip() { this.playCardFlip(); }
  playMemoryMatch() { this.playMatch(); }
  playMemoryWrong() { this.playWrongPair(); }
  playMemoryCompletion() { this.playCompletion(); }
}

// Global Single Instance
const sfx = new SoundManager();
export default sfx;
