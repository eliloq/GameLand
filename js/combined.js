// ===== soundManager.js =====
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

// ===== scoreManager.js =====
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * ScoreManager Class
 * Manages total gaming scores, user rank, progress, detailed statistics,
 * daily challenges, achievements, and custom player profile names/avatars.
 * Persists data inside localStorage.
 */
class ScoreManager {
  constructor(userEmail = '') {
    // پیشوند per-user برای جدا بودن امتیاز هر کاربر
    this._userEmail = userEmail;
    this._prefix = userEmail ? `gc_${userEmail}_` : 'gc_guest_';

    this.totalScore = 0;
    this.claimedCoupons = {
      BRONZE5: false,
      SILVER10: false,
      GOLD15: false,
      LEGEND25: false
    };

    // Advanced Profiling and Stats
    this.userName = 'گیمر سایبری';
    this.avatarId = 'fox'; // Default avatar key
    this.totalGamesPlayed = 0;
    this.bestScore = 0;
    this.totalScoreSum = 0; // for average calculations

    // Game Specific Stats
    this.whacHighScore = 0;
    this.minesHighScore = 0;
    this.memoryHighScore = 0;

    // Daily Challenges Progress
    this.dailyWhacSmashed = 0;
    this.dailyMinesCoins = 0;
    this.dailyMemorySuccess = 0;

    // Achievements unlocked states
    this.achievements = {
      firstVictory: false,
      speedRunner: false,
      mineMaster: false,
      memoryKing: false,
      cyberHunter: false,
      comboMaster: false
    };

    this.loadFromLocalStorage();
  }

  /**
   * Adds score directly and saves it.
   * Total score cannot go below 0.
   * @param {number} score 
   */
  addScore(score) {
    // Increase the score earnings by 3.5x to give faster progression and more prizes!
    const boostedScore = score > 0 ? Math.round(score * 3.5) : score;
    this.totalScore += boostedScore;
    if (this.totalScore < 0) {
      this.totalScore = 0;
    }
    this.saveToLocalStorage();
    return this.totalScore;
  }

  /**
   * Returns current total score.
   */
  getTotalScore() {
    return this.totalScore;
  }

  /**
   * Calculates the exact level, XP progression, and percentage values
   * based on the custom Level Scale (Level 1 to Level 8+)
   */
  getLevelInfo() {
    const xp = this.totalScore; // 1 Score = 1 XP
    const levels = [
      { level: 1, min: 0, max: 500 },
      { level: 2, min: 500, max: 1000 },
      { level: 3, min: 1000, max: 2000 },
      { level: 4, min: 2000, max: 3500 },
      { level: 5, min: 3500, max: 5000 },
      { level: 6, min: 5000, max: 7000 },
      { level: 7, min: 7000, max: 10000 },
      { level: 8, min: 10000, max: Infinity }
    ];

    let currentLvl = levels[levels.length - 1];
    for (let i = 0; i < levels.length - 1; i++) {
      if (xp >= levels[i].min && xp < levels[i].max) {
        currentLvl = levels[i];
        break;
      }
    }

    const lvl = currentLvl.level;
    const minVal = currentLvl.min;
    const maxVal = currentLvl.max;
    const range = maxVal === Infinity ? 5000 : (maxVal - minVal);
    const xpInLevel = xp - minVal;
    const progress = maxVal === Infinity ? 100 : (xpInLevel / range) * 100;

    return {
      level: lvl,
      xpInLevel: xpInLevel,
      neededForNext: maxVal === Infinity ? 0 : range,
      levelMin: minVal,
      levelMax: maxVal,
      progress: progress,
      totalXP: xp
    };
  }

  /**
   * Returns the current user title/rank according to the gaming theme.
   */
  getRank() {
    const lvl = this.getLevelInfo().level;
    if (lvl >= 8) return 'افسانه طلایی 👑';
    if (lvl >= 5) return 'نخبه نقره‌ای ⚔️';
    if (lvl >= 3) return 'مبارز برنزی 🛡️';
    return 'سرباز نوآموز 🎮';
  }

  /**
   * Calculates the values required for the experience progress bar in the dashboard.
   */
  getNextRankInfo() {
    const lvlInfo = this.getLevelInfo();
    const lvl = lvlInfo.level;
    const px = lvlInfo.xpInLevel;
    const nd = lvlInfo.neededForNext;

    let rankLabel = '';
    if (lvl < 3) rankLabel = `بتل پس برنز (Level 3 - ۱,۰۰۰ XP)`;
    else if (lvl < 5) rankLabel = `بتل پس نقره (Level 5 - ۳,۵۰۰ XP)`;
    else if (lvl < 8) rankLabel = `بتل پس افسانه‌ای (Level 8 - ۱۰,۰۰۰ XP)`;
    else rankLabel = 'بالاترین رده ممکن بتل پس! 🎉';

    return {
      nextRank: rankLabel,
      min: lvlInfo.levelMin,
      max: lvlInfo.levelMax,
      progress: lvlInfo.progress,
      level: lvl,
      xpInLevel: px,
      neededForNext: nd,
      totalXP: lvlInfo.totalXP
    };
  }

  /**
   * Registers a game match completion and recalculates statistics,
   * daily challenge progress, and achievement triggers.
   */
  recordGameSession(gameId, scoreEarned, successStatus = true) {
    this.totalGamesPlayed += 1;
    this.totalScoreSum += scoreEarned;

    if (scoreEarned > this.bestScore) {
      this.bestScore = scoreEarned;
    }

    // Specific game trackers
    if (gameId === 'whac') {
      if (scoreEarned > this.whacHighScore) this.whacHighScore = scoreEarned;
      const robotsEstimated = Math.max(0, Math.floor(scoreEarned / 10));
      this.dailyWhacSmashed = Math.min(30, this.dailyWhacSmashed + robotsEstimated);
    } else if (gameId === 'mines') {
      if (scoreEarned > this.minesHighScore) this.minesHighScore = scoreEarned;
      // Scored gold is +50, normal spaces +10. Estimate coins
      const coinsEstimated = Math.max(0, Math.floor(scoreEarned / 50));
      this.dailyMinesCoins = Math.min(10, this.dailyMinesCoins + coinsEstimated);
      if (successStatus && scoreEarned >= 200) {
        this.achievements.mineMaster = true;
      }
    } else if (gameId === 'memory') {
      if (scoreEarned > this.memoryHighScore) this.memoryHighScore = scoreEarned;
      if (successStatus) {
        this.dailyMemorySuccess = Math.min(1, this.dailyMemorySuccess + 1);
        this.achievements.memoryKing = true;
      }
    }

    // Evaluate standard achievements
    if (this.totalGamesPlayed >= 1) {
      this.achievements.firstVictory = true; // First game played
    }
    if (scoreEarned >= 150) {
      this.achievements.speedRunner = true; // Obtained a high velocity match score
    }

    this.saveToLocalStorage();
  }

  getAverageScore() {
    if (this.totalGamesPlayed === 0) return 0;
    return Math.round(this.totalScoreSum / this.totalGamesPlayed);
  }

  /**
   * Updates user nickname and profile avatar
   */
  updateProfile(name, avatar) {
    if (name && name.trim()) {
      this.userName = name.trim();
    }
    if (avatar) {
      this.avatarId = avatar;
    }
    this.saveToLocalStorage();
  }

  /**
   * Checks if a new reward is unlocked based on level.
   * If a new coupon is unlocked, it flags it as claimed and returns the reward details.
   */
  checkNewRewards() {
    let reward = null;
    const lvlInfo = this.getLevelInfo();
    const currentLevel = lvlInfo.level;

    if (currentLevel >= 8 && !this.claimedCoupons.LEGEND25) {
      this.claimedCoupons.LEGEND25 = true;
      this.lastLevelReward = 8;
      reward = { tier: 'افسانه‌ای طلایی 👑', code: 'LEGEND25', discount: '۲۵٪', level: 8 };
    } else if (currentLevel >= 6 && !this.claimedCoupons.GOLD15) {
      this.claimedCoupons.GOLD15 = true;
      this.lastLevelReward = 6;
      reward = { tier: 'شوالیه طلایی 🏆', code: 'GOLD15', discount: '۱۵٪', level: 6 };
    } else if (currentLevel >= 4 && !this.claimedCoupons.SILVER10) {
      this.claimedCoupons.SILVER10 = true;
      this.lastLevelReward = 4;
      reward = { tier: 'نخبه نقره‌ای ⚔️', code: 'SILVER10', discount: '۱۰٪', level: 4 };
    } else if (currentLevel >= 2 && !this.claimedCoupons.BRONZE5) {
      this.claimedCoupons.BRONZE5 = true;
      this.lastLevelReward = 2;
      reward = { tier: 'مبارز برنزی 🛡️', code: 'BRONZE5', discount: '۵٪', level: 2 };
    }

    if (reward) {
      this.saveToLocalStorage();
    }
    return reward;
  }

  /**
   * Save configurations to localstorage
   */
  saveToLocalStorage() {
    const p = this._prefix;
    localStorage.setItem(p + 'score', this.totalScore.toString());
    localStorage.setItem(p + 'coupons', JSON.stringify(this.claimedCoupons));
    
    // Explicit requested keys saved exactly:
    const lvlInfo = this.getLevelInfo();
    localStorage.setItem('playerLevel', lvlInfo.level.toString());
    localStorage.setItem('playerXP', this.totalScore.toString());
    localStorage.setItem('totalScore', this.totalScore.toString());
    localStorage.setItem('gamesPlayed', this.totalGamesPlayed.toString());
    localStorage.setItem('lastLevelReward', (this.lastLevelReward || 0).toString());

    // Profiling and complex statistics
    localStorage.setItem(p + 'username', this.userName);
    localStorage.setItem(p + 'avatar', this.avatarId);
    localStorage.setItem(p + 'games_count', this.totalGamesPlayed.toString());
    localStorage.setItem(p + 'best_score', this.bestScore.toString());
    localStorage.setItem(p + 'score_sum', this.totalScoreSum.toString());
    
    localStorage.setItem(p + 'whac_high', this.whacHighScore.toString());
    localStorage.setItem(p + 'mines_high', this.minesHighScore.toString());
    localStorage.setItem(p + 'memory_high', this.memoryHighScore.toString());

    localStorage.setItem(p + 'daily_whac', this.dailyWhacSmashed.toString());
    localStorage.setItem(p + 'daily_mines', this.dailyMinesCoins.toString());
    localStorage.setItem(p + 'daily_memory', this.dailyMemorySuccess.toString());

    localStorage.setItem(p + 'achievements', JSON.stringify(this.achievements));
    // sync با account.js
    if (this._userEmail) {
      localStorage.setItem(`user_${this._userEmail}_xp`, this.totalScore.toString());
      localStorage.setItem(p + 'playerXP', this.totalScore.toString());
      localStorage.setItem(p + 'playerLevel', this.getLevelInfo().level.toString());
    }
  }

  /**
   * Load configurations from localstorage
   */
  loadFromLocalStorage() {
    const p = this._prefix;
    const score = localStorage.getItem(p + 'score');
    if (score !== null) this.totalScore = parseInt(score, 10);

    const coupons = localStorage.getItem(p + 'coupons');
    if (coupons !== null) {
      try {
        const parsed = JSON.parse(coupons);
        this.claimedCoupons = {
          BRONZE5: parsed.BRONZE5 || false,
          SILVER10: parsed.SILVER10 || false,
          GOLD15: parsed.GOLD15 || false,
          LEGEND25: parsed.LEGEND25 || false
        };
      } catch (e) {
        console.error('Error parsing coupons from local storage:', e);
      }
    }

    const lastLvlRew = localStorage.getItem(p + 'lastLevelReward');
    if (lastLvlRew !== null) this.lastLevelReward = parseInt(lastLvlRew, 10);

    const name = localStorage.getItem(p + 'username');
    if (name) this.userName = name;

    const avatar = localStorage.getItem(p + 'avatar');
    if (avatar) this.avatarId = avatar;

    const gamesCount = localStorage.getItem(p + 'games_count');
    if (gamesCount !== null) this.totalGamesPlayed = parseInt(gamesCount, 10);

    const bestSc = localStorage.getItem(p + 'best_score');
    if (bestSc !== null) this.bestScore = parseInt(bestSc, 10);

    const sumSc = localStorage.getItem(p + 'score_sum');
    if (sumSc !== null) this.totalScoreSum = parseInt(sumSc, 10);

    const whacH = localStorage.getItem(p + 'whac_high');
    if (whacH !== null) this.whacHighScore = parseInt(whacH, 10);

    const minesH = localStorage.getItem(p + 'mines_high');
    if (minesH !== null) this.minesHighScore = parseInt(minesH, 10);

    const memoryH = localStorage.getItem(p + 'memory_high');
    if (memoryH !== null) this.memoryHighScore = parseInt(memoryH, 10);

    const dWhac = localStorage.getItem(p + 'daily_whac');
    if (dWhac !== null) this.dailyWhacSmashed = parseInt(dWhac, 10);

    const dMines = localStorage.getItem(p + 'daily_mines');
    if (dMines !== null) this.dailyMinesCoins = parseInt(dMines, 10);

    const dMemory = localStorage.getItem(p + 'daily_memory');
    if (dMemory !== null) this.dailyMemorySuccess = parseInt(dMemory, 10);

    const achs = localStorage.getItem(p + 'achievements');
    if (achs !== null) {
      try {
        this.achievements = { ...this.achievements, ...JSON.parse(achs) };
      } catch (e) {
        console.error('Error parsing achievements:', e);
      }
    }
  }

  /**
   * Reset stats
   */
  reset() {
    this.totalScore = 0;
    this.lastLevelReward = 0;
    this.claimedCoupons = {
      BRONZE5: false,
      SILVER10: false,
      GOLD15: false
    };
    this.userName = 'گیمر سایبری';
    this.avatarId = 'fox';
    this.totalGamesPlayed = 0;
    this.bestScore = 0;
    this.totalScoreSum = 0;
    this.whacHighScore = 0;
    this.minesHighScore = 0;
    this.memoryHighScore = 0;
    this.dailyWhacSmashed = 0;
    this.dailyMinesCoins = 0;
    this.dailyMemorySuccess = 0;
    this.achievements = {
      firstVictory: false,
      speedRunner: false,
      mineMaster: false,
      memoryKing: false,
      cyberHunter: false,
      comboMaster: false
    };
    this.saveToLocalStorage();
  }
}

// ===== memory.js =====
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * GamingMemoryMatch Class - Gaming Gear Memory Match
 * A state-driven cyberpunk memory matrix pairing game featuring combinations,
 * special power-up cards (Reveal Dual & Freeze Clock), timer freezing, and overlays.
 */


class GamingMemoryMatch {
  constructor(containerId, scoreManager, onScoreUpdateCallback) {
    this.container = document.getElementById(containerId);
    this.scoreManager = scoreManager;
    this.onScoreUpdate = onScoreUpdateCallback;

    // Game Configurations
    this.difficulty = localStorage.getItem('game_center_difficulty_memory') || 'hard';
    this.difficultyMultiplier = 1;
    if (this.difficulty === 'medium') this.difficultyMultiplier = 1.5;
    else if (this.difficulty === 'hard') this.difficultyMultiplier = 2;

    this.cardCount = 16;
    if (this.difficulty === 'easy') this.cardCount = 8;
    else if (this.difficulty === 'medium') this.cardCount = 12;

    // States: 'MENU', 'COUNTDOWN', 'PLAYING', 'PAUSED', 'GAME_OVER', 'VICTORY'
    this.gameState = 'MENU';

    // Game Metrics
    this.timer = 60;
    this.moves = 0;
    this.localScore = 0;
    this.activeCombo = 0;
    this.maxComboInSession = 0;
    this.mismatchesInSession = 0; // trackers for Memory King perfect solve

    // Core Matching lists
    this.cards = [];
    this.flippedCardIndices = [];
    this.isBoardLocked = false;
    this.matchedPairsCount = 0;

    // Timer control powerup states
    this.timerFreezeActive = false;
    this.timerFreezeTimeout = null;

    this.assets = [
      { id: 'mouse', name: 'موس گیمینگ', icon: '🖱️' },
      { id: 'keyboard', name: 'کیبورد مکانیکی', icon: '⌨️' },
      { id: 'headset', name: 'هدست استریو', icon: '🎧' },
      { id: 'controller', name: 'دسته بازی پرو', icon: '🎮' },
      { id: 'monitor', name: 'نمایشگر ۴K', icon: '🖥️' },
      { id: 'gpu', name: 'کارت RTX', icon: '📼' },
      { id: 'fan', name: 'خنک‌کننده مایع', icon: '🌀' },
      { id: 'chair', name: 'صندلی گیمینگ', icon: '💺' }
    ];

    this.initLayout();
    this.setState('MENU');
  }

  /**
   * Builds the comprehensive HTML structure including HUD console, workspace, overrides and overlays.
   */
  initLayout() {
    this.container.innerHTML = `
      <div class="arcade-game-wrapper" id="memory-wrapper-element">
        
        <!-- TOP HUD CONSOLE BAR -->
        <div class="game-hud-bar">
          <div class="game-hud-stats">
            
            <!-- Time clock timer -->
            <div class="hud-stat-box" title="زمان باقی‌مانده فاز همگام‌سازی">
              <span class="hud-stat-lbl">زمان:</span>
              <span class="hud-stat-val text-neon-pink" id="hud-timer-val">60s</span>
            </div>

            <!-- Total moves counters -->
            <div class="hud-stat-box" title="تعداد زوج انتخاب‌های تست شده">
              <span class="hud-stat-lbl">حرکت‌ها:</span>
              <span class="hud-stat-val text-neon-cyan" id="hud-moves-val">0</span>
            </div>

            <!-- Local score counters -->
            <div class="hud-stat-box" title="امتیاز این دست بازی">
              <span class="hud-stat-lbl text-neon-green">XP:</span>
              <span class="hud-stat-val text-neon-green" id="hud-score-val">0</span>
            </div>

            <!-- Live Combo tag -->
            <div class="hud-stat-box" id="hud-combo-box" style="visibility: hidden;">
              <span class="hud-combo-badge" id="hud-combo-val">Combo x0</span>
            </div>

            <!-- Active clock freezer powerup notifications -->
            <div class="hud-stat-box" id="hud-freeze-box" style="display: none; background: rgba(0, 229, 255, 0.15); border-color: rgba(0, 229, 255, 0.25);">
              <span class="hud-stat-val text-neon-cyan" id="hud-freeze-text">⏳ زمان متوقف شد</span>
            </div>

          </div>

          <!-- MANUAL CONSOLE HUD CONTROLLER BUTTONS -->
          <div class="game-hud-controls">
            <button class="btn-hud-control btn-primary-control" id="hud-btn-start">▶ شروع نبرد</button>
            <button class="btn-hud-control" id="hud-btn-pause" disabled>⏸ توقف</button>
            <button class="btn-hud-control btn-danger-control" id="hud-btn-restart" disabled>🔄 شروع مجدد</button>
            <button class="btn-hud-control" id="hud-btn-exit">🚪 خروج</button>
          </div>
        </div>

        <!-- MAIN INTERACTIVE GAMEPLAY WINDOW -->
        <div class="game-content-viewport" style="min-height: 480px;">
          
          <!-- Memory matrix dashboard (becoming interactive in PLAYING) -->
          <div class="w-full h-full p-4 flex flex-col items-center justify-center transition-all duration-300" id="game-workspace">
            <div class="memory-grid" id="memory-interactive-grid" style="grid-gap: 12px; grid-template-columns: repeat(4, 1fr);">
              <!-- Cards will be injected dynamically -->
            </div>
          </div>

          <!-- FULL-SCREEN ABSOLUTE OVERLAY FOR OTHER GAME STATES -->
          <div class="game-state-overlay" id="state-overlay" style="display: none;"></div>

          <!-- COUNTDOWN BIG COUNTER OVERLAY -->
          <div class="countdown-overlay" id="countdown-overlay" style="display: none;">
            <span class="countdown-number" id="countdown-num">3</span>
          </div>

        </div>

        <!-- DECK KEYBOARD INFO -->
        <div class="game-keyboard-sub-bar">
          <span><kbd class="kb-key">Space</kbd> توقف / ادامه بازی</span>
          <span><kbd class="kb-key">R</kbd> شروع مجدد</span>
          <span><kbd class="kb-key">ESC</kbd> خروج به لابی</span>
        </div>

      </div>
    `;

    // Cache top DOM nodes
    this.timerValEl = this.container.querySelector('#hud-timer-val');
    this.movesValEl = this.container.querySelector('#hud-moves-val');
    this.scoreValEl = this.container.querySelector('#hud-score-val');
    this.comboBoxEl = this.container.querySelector('#hud-combo-box');
    this.comboValEl = this.container.querySelector('#hud-combo-val');
    this.freezeBoxEl = this.container.querySelector('#hud-freeze-box');
    this.workspaceEl = this.container.querySelector('#game-workspace');
    this.overlayEl = this.container.querySelector('#state-overlay');
    this.countdownOverlayEl = this.container.querySelector('#countdown-overlay');
    this.countdownNumEl = this.container.querySelector('#countdown-num');

    // Cache Control Buttons
    this.btnStart = this.container.querySelector('#hud-btn-start');
    this.btnPause = this.container.querySelector('#hud-btn-pause');
    this.btnRestart = this.container.querySelector('#hud-btn-restart');
    this.btnExit = this.container.querySelector('#hud-btn-exit');

    // Bind action events of top HUD buttons
    this.btnStart.addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionStartGame();
    });
    this.btnPause.addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionTogglePause();
    });
    this.btnRestart.addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionRequestRestart();
    });
    this.btnExit.addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionRequestExit();
    });

    this.renderPlaceholderGrid();
  }

  /**
   * Renders facedown empty cards previewing layout structure pre-match.
   */
  renderPlaceholderGrid() {
    const grid = this.container.querySelector('#memory-interactive-grid');
    grid.innerHTML = '';
    
    // Set dynamic custom grids for easy, medium and hard layouts
    if (this.difficulty === 'easy') {
      grid.style.gridTemplateColumns = 'repeat(4, 85px)';
    } else if (this.difficulty === 'medium') {
      grid.style.gridTemplateColumns = 'repeat(4, 85px)';
    } else {
      grid.style.gridTemplateColumns = 'repeat(4, 85px)';
    }

    for (let i = 0; i < this.cardCount; i++) {
      const card = document.createElement('div');
      card.className = 'memory-card disabled';
      card.innerHTML = `
        <div class="memory-card-face memory-card-front">
          <div class="memory-card-logo"></div>
        </div>
      `;
      grid.appendChild(card);
    }
  }

  /**
   * Transitions gaming states and toggles button states.
   * @param {string} newState 
   */
  setState(newState) {
    this.gameState = newState;

    // Reset overlay templates and blurs
    this.overlayEl.style.display = 'none';
    this.overlayEl.innerHTML = '';
    this.workspaceEl.classList.remove('active-game-board-blur');
    this.countdownOverlayEl.style.display = 'none';

    if (newState === 'MENU') {
      this.workspaceEl.classList.add('active-game-board-blur');
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnPause.textContent = '⏸ توقف';
      this.btnRestart.disabled = true;

      this.renderMenuOverlay();
    } 
    else if (newState === 'COUNTDOWN') {
      this.workspaceEl.classList.add('active-game-board-blur');
      this.btnStart.disabled = true;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;
    } 
    else if (newState === 'PLAYING') {
      this.btnStart.disabled = true;
      this.btnPause.disabled = false;
      this.btnPause.textContent = '⏸ توقف';
      this.btnRestart.disabled = false;
    } 
    else if (newState === 'PAUSED') {
      this.workspaceEl.classList.add('active-game-board-blur');
      this.btnStart.disabled = true;
      this.btnPause.disabled = false;
      this.btnPause.textContent = '▶ ادامه';
      this.btnRestart.disabled = false;

      this.renderPausedOverlay();
    } 
    else if (newState === 'GAME_OVER') {
      this.workspaceEl.classList.add('active-game-board-blur');
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;

      this.renderGameOverOverlay();
    } 
    else if (newState === 'VICTORY') {
      this.workspaceEl.classList.add('active-game-board-blur');
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;

      this.renderVictoryOverlay();
    }
  }

  // =========================================================================
  //                       STATE OVERLAY RENDERERS
  // =========================================================================

  renderMenuOverlay() {
    this.overlayEl.style.display = 'flex';
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: var(--primary);">
        <div class="overlay-icon">🧠</div>
        <h2 class="overlay-title text-neon-cyan">همگام‌سازی تجهیزات</h2>
        <p class="overlay-desc">
          کارت‌های تجهیزات گیمینگ به هم ریخته‌اند! با پیدا کردن و جفت کردن سریع کارت‌های مشابه، حافظه سیستم را همگام‌سازی کنید. سرعت عمل بالاتر کمبو و امتیاز بیشتری می‌دهد.
        </p>

        <table class="overlay-stats-table" style="margin-bottom: 2rem; border: 1px solid rgba(255,255,255,0.06);">
          <tr>
            <td class="text-neon-green">✅ تطابق موفق جفت‌ها</td>
            <td style="text-align: left; font-weight: 700;">+۵۰ XP (کلاسیک)</td>
          </tr>
          <tr>
            <td class="text-neon-cyan">🔥 زنجیره کمبو فعال</td>
            <td style="text-align: left;">هر جفت پیاپی، کمبو دوبی و پاداش دوبل XP می‌دهد</td>
          </tr>
          <tr>
            <td class="text-neon-pink">❌ عدم تطابق نادرست</td>
            <td style="text-align: left; color:#f87171;">قطع زنجیره کمبو به صفر و مسکوت شدن کارت‌ها</td>
          </tr>
          <tr>
            <td class="text-neon-yellow">👁️ کارت قدرت پیش‌نمایش</td>
            <td style="text-align: left;">برگرداندن موقت تمام کارت‌ها به مدت ۱.۵ ثانیه جهت حفظ موقعیت</td>
          </tr>
          <tr>
            <td class="text-neon-purple">⏳ کارت قدرت انجماد زمان</td>
            <td style="text-align: left;">جلوگیری از کسر ثانیه‌شمار اصلی به مدت ۶ ثانیه</td>
          </tr>
        </table>

        <button class="btn-overlay-action btn-confirm" id="menu-btn-play" style="width: 100%; padding: 0.95rem;">
          🧩 ورود به دیتاسنتر حافظه
        </button>
      </div>
    `;

    this.overlayEl.querySelector('#menu-btn-play').addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionStartGame();
    });
  }

  renderPausedOverlay() {
    this.overlayEl.style.display = 'flex';
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: var(--secondary);">
        <div class="overlay-icon">⏸</div>
        <h2 class="overlay-title text-neon-purple">همگام‌سازی متوقف شد Ledger</h2>
        <p class="overlay-desc">کارت‌ها معلق شده و زمان باقی‌مانده فریز شده است.</p>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="paused-btn-resume">▶ ادامه تطابق</button>
          <button class="btn-overlay-action btn-cancel" id="paused-btn-restart">🔄 شروع مجدد</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#paused-btn-resume').addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionTogglePause();
    });
    this.overlayEl.querySelector('#paused-btn-restart').addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionRequestRestart();
    });
  }

  renderGameOverOverlay() {
    this.overlayEl.style.display = 'flex';
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: #ef4444;">
        <div class="overlay-icon">⏰</div>
        <h1 class="overlay-title text-neon-pink" style="font-size: 2rem;">زمان همگام‌سازی پایان یافت</h1>
        <p class="overlay-desc">ماژول حافظه سیستم قفل شد، شما نتوانستید در زمان مجاز تمام همگام‌سازی‌ها را متصل کنید.</p>

        <table class="overlay-stats-table">
          <tr>
            <td>تعداد زوج کارت همگام شده</td>
            <td class="text-neon-cyan" style="text-align: left;">${this.matchedPairsCount} / ${this.cardCount / 2}</td>
          </tr>
          <tr>
            <td>تعداد کل حرکت‌ها</td>
            <td style="text-align: left;">${this.moves} حرکت</td>
          </tr>
          <tr>
            <td>ارزش نفوذ (Local Score)</td>
            <td class="text-neon-cyan" style="text-align: left;">${this.localScore} XP</td>
          </tr>
        </table>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="gameover-btn-retry">🔄 تلاش دوباره</button>
          <button class="btn-overlay-action btn-cancel" id="gameover-btn-lobby">🚪 بازگشت به لابی</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#gameover-btn-retry').addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionRestartImmediately();
    });
    this.overlayEl.querySelector('#gameover-btn-lobby').addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionExitToLobby();
    });
  }

  renderVictoryOverlay() {
    this.overlayEl.style.display = 'flex';
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: var(--success);">
        <div class="overlay-icon">🏆</div>
        <h1 class="overlay-title text-neon-green" style="font-size: 2rem;">تطبیق تجهیزات موفقیت‌آمیز!</h1>
        <p class="overlay-desc">بسیار خیره‌کننده! تمامی کارت‌ها با موفقیت رمزگشایی و با شبکه ستاد کنترل جفت شدند!</p>

        <table class="overlay-stats-table">
          <tr>
            <td>تعداد حرکات (کارایی بالا)</td>
            <td style="text-align: left;">${this.moves} حرکت</td>
          </tr>
          <tr>
            <td>زمان ذخیره شده نهایی</td>
            <td style="font-weight: 700; text-align: left;">${this.timer} ثانیه</td>
          </tr>
          <tr>
            <td>مجموع پاداش دریافتی (XP)</td>
            <td class="text-neon-green" style="text-align: left; font-weight: 800;">+${this.localScore} XP</td>
          </tr>
        </table>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="victory-btn-again">🔄 همگام‌سازی مجدد</button>
          <button class="btn-overlay-action btn-cancel" id="victory-btn-lobby">🚪 خروج به لابی</button>
        </div>
      </div>
    `;

    this.overlayEl.querySelector('#victory-btn-again').addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionRestartImmediately();
    });
    this.overlayEl.querySelector('#victory-btn-lobby').addEventListener('click', () => {
      sfx.playButtonClick();
      this.actionExitToLobby();
    });
  }

  // =========================================================================
  //                         GAME CONTROL PANEL METHODS
  // =========================================================================

  actionStartGame() {
    if (this.gameState !== 'MENU' && this.gameState !== 'GAME_OVER' && this.gameState !== 'VICTORY') return;
    this.startCountdown();
  }

  actionTogglePause() {
    if (this.gameState === 'PLAYING') {
      this.freezeTimersAndCards();
      this.setState('PAUSED');
    } else if (this.gameState === 'PAUSED') {
      this.resumeTimersAndCards();
      this.setState('PLAYING');
    }
  }

  actionRequestRestart() {
    const backupState = this.gameState;
    if (this.gameState === 'PLAYING') {
      this.freezeTimersAndCards();
    }

    const confirmOverlay = document.createElement('div');
    confirmOverlay.className = 'confirmation-suboverlay';
    confirmOverlay.innerHTML = `
      <div class="overlay-card" style="border-color: var(--secondary); max-width: 400px;">
        <div class="overlay-icon">🔄</div>
        <h3 class="overlay-title">تنظیم همگام‌سازی مجدد</h3>
        <p class="overlay-desc">آیا مطمئن هستید که می‌خواهید فرآیند تطبیق پورت‌ها را مجدداً بارگذاری کنید؟ تمام ماژول‌ها دوباره بر می‌گردند.</p>
        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="confirm-restart-yes">بله، جفت‌سازی مجدد</button>
          <button class="btn-overlay-action btn-cancel" id="confirm-restart-no">خیر، لغو لود</button>
        </div>
      </div>
    `;
    this.container.querySelector('#memory-wrapper-element').appendChild(confirmOverlay);

    confirmOverlay.querySelector('#confirm-restart-yes').addEventListener('click', () => {
      sfx.playButtonClick();
      confirmOverlay.remove();
      this.actionRestartImmediately();
    });

    confirmOverlay.querySelector('#confirm-restart-no').addEventListener('click', () => {
      sfx.playButtonClick();
      confirmOverlay.remove();
      if (backupState === 'PLAYING') {
        this.resumeTimersAndCards();
        this.setState('PLAYING');
      }
    });
  }

  actionRequestExit() {
    const backupState = this.gameState;
    if (this.gameState === 'PLAYING') {
      this.freezeTimersAndCards();
    }

    const confirmOverlay = document.createElement('div');
    confirmOverlay.className = 'confirmation-suboverlay';
    confirmOverlay.innerHTML = `
      <div class="overlay-card" style="border-color: #f87171; max-width: 400px;">
        <div class="overlay-icon">🚪</div>
        <h3 class="overlay-title">بستن همگام‌ساز حافظه</h3>
        <p class="overlay-desc">آیا می‌خواهید دست فعلی نبرد شبکه حافظه را ترک کنید؟ فرآیند ذخیره نخواهد شد.</p>
        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="confirm-exit-yes" style="background:#ef4444; box-shadow:0 4px 10px rgba(239, 68, 68,0.4);">خروج قطعی</button>
          <button class="btn-overlay-action btn-cancel" id="confirm-exit-no">ادامه فرآیند همگام‌سازی</button>
        </div>
      </div>
    `;
    this.container.querySelector('#memory-wrapper-element').appendChild(confirmOverlay);

    confirmOverlay.querySelector('#confirm-exit-yes').addEventListener('click', () => {
      sfx.playButtonClick();
      confirmOverlay.remove();
      this.actionExitToLobby();
    });

    confirmOverlay.querySelector('#confirm-exit-no').addEventListener('click', () => {
      sfx.playButtonClick();
      confirmOverlay.remove();
      if (backupState === 'PLAYING') {
        this.resumeTimersAndCards();
        this.setState('PLAYING');
      }
    });
  }

  actionRestartImmediately() {
    this.clearAllActiveTimers();
    this.flippedCardIndices = [];
    this.cards = [];
    this.isBoardLocked = false;
    
    this.timer = 60;
    this.moves = 0;
    this.localScore = 0;
    this.activeCombo = 0;
    this.maxComboInSession = 0;
    this.matchedPairsCount = 0;
    this.mismatchesInSession = 0;

    this.timerFreezeActive = false;
    this.freezeBoxEl.style.display = 'none';

    this.timerValEl.textContent = '60s';
    this.movesValEl.textContent = '0';
    this.scoreValEl.textContent = '0';
    this.comboBoxEl.style.visibility = 'hidden';

    this.startCountdown();
  }

  actionExitToLobby() {
    this.clearAllActiveTimers();
    const backBtn = document.getElementById('back-lobby-btn');
    if (backBtn) backBtn.click();
  }

  // =========================================================================
  //                       COUNTDOWN & CARD GENERATIONS
  // =========================================================================

  startCountdown() {
    this.setState('COUNTDOWN');
    this.countdownOverlayEl.style.display = 'flex';
    this.countdownNumEl.textContent = '3';
    sfx.playCountdown();

    let count = 3;
    const interval = setInterval(() => {
      count--;
      if (count === 3) {
        this.countdownNumEl.textContent = '3';
        sfx.playCountdown();
      } else if (count === 2) {
        this.countdownNumEl.textContent = '2';
        sfx.playCountdown();
      } else if (count === 1) {
        this.countdownNumEl.textContent = '1';
        sfx.playCountdown();
      } else if (count === 0) {
        this.countdownNumEl.textContent = 'شروع!';
        this.countdownNumEl.style.color = 'var(--success)';
        sfx.playAchievementUnlock();
      } else {
        clearInterval(interval);
        this.countdownOverlayEl.style.display = 'none';
        this.countdownNumEl.style.color = 'var(--primary)';
        
        // Load active playing
        this.setState('PLAYING');
        this.setupMemoryModuleBoard();
      }
    }, 850);
  }

  setupMemoryModuleBoard() {
    this.clearAllActiveTimers();

    // Symmetrical pairs generation
    const pairCount = this.cardCount / 2;
    
    // Choose standard gears assets
    const selectedAssets = this.assets.slice(0, pairCount - 1); // Save 1 slot for special Power Card!
    
    // We double the selected assets to form pairs
    const doubleCards = [];
    selectedAssets.forEach(item => {
      doubleCards.push({ ...item, isPower: false });
      doubleCards.push({ ...item, isPower: false });
    });

    // Let's add 2 Power Cards to complete the cardCount!
    // Power 1: Eye Card (پیش‌نمایش)
    doubleCards.push({ id: 'power_eye', name: 'رادار حافظه', icon: '👁️', isPower: true, powerType: 'eye' });
    doubleCards.push({ id: 'power_eye', name: 'رادار حافظه', icon: '👁️', isPower: true, powerType: 'eye' }); // pair for complete slot symmetry
    
    // If we still have slots left (e.g. Card count is 16, assets were 7 pairs (14 cards), power_eye pair is 16 cards!)
    // If cardCount is 12: 5 assets pairs = 10, power_eye pair = 12. Extremely perfect!
    // If cardCount is 8: 3 asset pairs = 6, power_eye pair = 8. Excellent!
    
    // Let's also replace one asset with an hourglass power pair if difficulty is Medium or Hard!
    if (this.cardCount >= 12) {
      // Replace card indices
      doubleCards[0] = { id: 'power_hourglass', name: 'انجماد زمان', icon: '⏳', isPower: true, powerType: 'hourglass' };
      doubleCards[1] = { id: 'power_hourglass', name: 'انجماد زمان', icon: '⏳', isPower: true, powerType: 'hourglass' };
    }

    // Build unique cards array
    const mappedCards = doubleCards.map((item, idx) => ({
      ...item,
      uniqueId: idx,
      isFlipped: false,
      isMatched: false
    }));

    // Random shuffle
    this.cards = this.shuffle(mappedCards);
    this.renderActiveGrid();

    // Start principal countdown clock tick timer
    this.beginClockTimer();
  }

  shuffle(array) {
    let m = array.length, t, i;
    while (m) {
      i = Math.floor(Math.random() * m--);
      t = array[m];
      array[m] = array[i];
      array[i] = t;
    }
    return array;
  }

  beginClockTimer() {
    this.gameInterval = setInterval(() => {
      if (this.gameState !== 'PLAYING') return;

      if (!this.timerFreezeActive) {
        this.timer--;
        this.timerValEl.textContent = `${this.timer}s`;

        if (this.timer <= 10 && this.timer > 0) {
          sfx.playCountdown();
        }

        if (this.timer <= 0) {
          this.terminateMatchWithTimeout();
        }
      }
    }, 1000);
  }

  renderActiveGrid() {
    const grid = this.container.querySelector('#memory-interactive-grid');
    grid.innerHTML = '';

    // Responsive widths config
    if (this.cardCount === 8) {
      grid.style.gridTemplateColumns = 'repeat(4, 85px)';
    } else if (this.cardCount === 12) {
      grid.style.gridTemplateColumns = 'repeat(4, 85px)';
    } else {
      grid.style.gridTemplateColumns = 'repeat(4, 90px)';
    }

    this.cards.forEach((card, idx) => {
      const el = document.createElement('div');
      el.className = 'memory-card';
      el.id = `memory-interactive-card-${idx}`;
      el.innerHTML = `
        <div class="memory-card-face memory-card-front">
          <div class="memory-card-logo"></div>
        </div>
        <div class="memory-card-face memory-card-back" style="background: rgba(15,22,46,0.95); border-color: rgba(255,255,255,0.08);">
          <span class="memory-card-icon" style="font-size:1.8rem;">${card.icon}</span>
          <span class="memory-card-label" style="font-size:0.65rem; font-weight: 800; margin-top:2px;">${card.name}</span>
        </div>
      `;

      el.addEventListener('click', () => this.handleCardInteraction(idx));
      grid.appendChild(el);
    });
  }

  // =========================================================================
  //                       INTERACTIVE CARD FLIPPING
  // =========================================================================

  handleCardInteraction(index) {
    if (this.gameState !== 'PLAYING' || this.isBoardLocked) return;

    const card = this.cards[index];
    if (this.flippedCardIndices.includes(index) || card.isMatched) return;

    const el = document.getElementById(`memory-interactive-card-${index}`);
    if (!el) return;

    el.classList.add('flipped');
    sfx.playCardFlip();
    this.flippedCardIndices.push(index);

    if (this.flippedCardIndices.length === 2) {
      this.moves++;
      this.movesValEl.textContent = this.moves;
      this.evaluateFlippedPair();
    }
  }

  evaluateFlippedPair() {
    this.isBoardLocked = true;

    const idx1 = this.flippedCardIndices[0];
    const idx2 = this.flippedCardIndices[1];
    const card1 = this.cards[idx1];
    const card2 = this.cards[idx2];

    const el1 = document.getElementById(`memory-interactive-card-${idx1}`);
    const el2 = document.getElementById(`memory-interactive-card-${idx2}`);

    if (card1.id === card2.id) {
      // SUCCESSFUL MATCH!
      card1.isMatched = true;
      card2.isMatched = true;
      this.matchedPairsCount++;
      sfx.playMatch();

      setTimeout(() => {
        el1.classList.remove('flipped');
        el2.classList.remove('flipped');
        el1.classList.add('matched');
        el2.classList.add('matched');
      }, 100);

      this.incrementCombo();

      // Check if it is a Power Card matchup!
      if (card1.isPower) {
        if (card1.powerType === 'eye') {
          sfx.playAchievementUnlock();
          this.activateEyeReveal();
          this.createFloatingText('چشم پیش‌نمایش فعال شد! 👁️', 'golden', el1.getBoundingClientRect().left, el1.getBoundingClientRect().top);
        } else if (card1.powerType === 'hourglass') {
          sfx.playRewardClaimed();
          this.activateTimerFreeze();
          this.createFloatingText('انجماد زمان فعال شد! ⏳', 'golden', el1.getBoundingClientRect().left, el1.getBoundingClientRect().top);
        }
      }

      // Add scores and payout
      let addedXP = 50;
      
      // Multipliers based on difficulty
      let finalXP = Math.round(addedXP * this.difficultyMultiplier);

      // Multipliers based on combos
      if (this.activeCombo >= 5) {
        finalXP = Math.round(finalXP * 2);
      } else if (this.activeCombo >= 2) {
        finalXP = Math.round(finalXP * 1.5);
      }

      this.localScore += finalXP;
      this.scoreValEl.textContent = this.localScore;

      this.scoreManager.addScore(finalXP);
      this.onScoreUpdate();

      this.flippedCardIndices = [];
      this.isBoardLocked = false;

      // Check level win
      if (this.matchedPairsCount === this.cardCount / 2) {
        this.terminateMatchWithSuccess();
      }
    } else {
      // MISMATCH BREAKS THE CONBO
      this.breakCombo();
      this.mismatchesInSession++;
      sfx.playWrongPair();

      setTimeout(() => {
        el1.classList.remove('flipped');
        el2.classList.remove('flipped');
        this.flippedCardIndices = [];
        this.isBoardLocked = false;
      }, 950);
    }
  }

  // =========================================================================
  //                         COMBO & REWARDS MODULE
  // =========================================================================

  incrementCombo() {
    this.activeCombo++;
    if (this.activeCombo > this.maxComboInSession) {
      this.maxComboInSession = this.activeCombo;
    }

    this.comboBoxEl.style.visibility = 'visible';
    this.comboValEl.textContent = `Combo x${this.activeCombo}`;
  }

  breakCombo() {
    if (this.activeCombo > 0) {
      this.activeCombo = 0;
      this.comboBoxEl.style.visibility = 'hidden';
      this.createFloatingText('کمبو شکست! ❌', 'minus', window.innerWidth / 2, window.innerHeight / 2);
    }
  }

  activateEyeReveal() {
    this.isBoardLocked = true;
    
    // Flip all non-matched cards up temporarily
    this.cards.forEach((card, idx) => {
      if (!card.isMatched) {
        const el = document.getElementById(`memory-interactive-card-${idx}`);
        if (el) el.classList.add('flipped');
      }
    });

    // Flip face-down again after 1.5 seconds
    setTimeout(() => {
      this.cards.forEach((card, idx) => {
        if (!card.isMatched) {
          const el = document.getElementById(`memory-interactive-card-${idx}`);
          if (el) el.classList.remove('flipped');
        }
      });
      this.isBoardLocked = false;
    }, 1500);
  }

  activateTimerFreeze() {
    this.timerFreezeActive = true;
    this.freezeBoxEl.style.display = 'block';

    clearTimeout(this.timerFreezeTimeout);
    this.timerFreezeTimeout = setTimeout(() => {
      this.timerFreezeActive = false;
      this.freezeBoxEl.style.display = 'none';
    }, 6000); // 6 seconds timer freeze duration
  }

  // =========================================================================
  //                       HELPERS & OVERLAYS
  // =========================================================================

  createFloatingText(text, className, x, y) {
    const el = document.createElement('div');
    el.className = `floating-score ${className}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.zIndex = '500';
    document.body.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 850);
  }

  freezeTimersAndCards() {
    clearInterval(this.gameInterval);
    this.isBoardLocked = true;
  }

  resumeTimersAndCards() {
    this.isBoardLocked = false;
    this.beginClockTimer();
  }

  clearAllActiveTimers() {
    clearInterval(this.gameInterval);
    clearTimeout(this.timerFreezeTimeout);
  }

  terminateMatchWithTimeout() {
    this.clearAllActiveTimers();
    sfx.playGameOver();
    this.revealAllCardsOnBoard();
    this.setState('GAME_OVER');

    const reward = this.scoreManager.checkNewRewards();

    const event = new CustomEvent('gameFinished', {
      detail: {
        gameName: 'Memory Match',
        scoreEarned: this.localScore,
        success: false,
        reward: reward
      }
    });
    window.dispatchEvent(event);
  }

  terminateMatchWithSuccess() {
    this.clearAllActiveTimers();
    sfx.playMemoryCompletion();

    // Efficiency clearance score bonus: remaining timer value * 5
    const clearanceBonus = Math.round(this.timer * 5 * this.difficultyMultiplier);
    this.localScore += clearanceBonus;
    this.scoreValEl.textContent = this.localScore;

    this.scoreManager.addScore(clearanceBonus);
    this.scoreManager.dailyMemorySuccess = Math.min(1, this.scoreManager.dailyMemorySuccess + 1);
    this.onScoreUpdate();

    // Unlock Memory King achievement if solved with 0 mismatches
    if (this.mismatchesInSession === 0 && !this.scoreManager.achievements.memoryKing) {
      this.scoreManager.achievements.memoryKing = true;
      this.scoreManager.saveToLocalStorage();
      sfx.playLevelUp();
      this.createFloatingText('دست‌آورد سلطان حافظه باز شد! 👑', 'golden', window.innerWidth / 2, window.innerHeight / 3);
    }

    this.setState('VICTORY');

    const reward = this.scoreManager.checkNewRewards();

    const event = new CustomEvent('gameFinished', {
      detail: {
        gameName: 'Memory Match',
        scoreEarned: this.localScore,
        success: true,
        reward: reward
      }
    });
    window.dispatchEvent(event);
  }

  revealAllCardsOnBoard() {
    this.cards.forEach((card, idx) => {
      const el = document.getElementById(`memory-interactive-card-${idx}`);
      if (el) el.classList.add('flipped');
    });
  }

  // =========================================================================
  //                  KEYBOARD TELEMETRY ROUTING OVERRIDES
  // =========================================================================

  onSpacePressed() {
    this.actionTogglePause();
  }

  onRPressed() {
    this.actionRequestRestart();
  }

  onEscPressed() {
    this.actionRequestExit();
  }
}

// ===== mines.js =====
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MineEscape Class - Crystal Mine Escape (Maze Adventure Redesign)
 * A fully playable Maze Adventure where the player (🧑‍🚀) moves one step at a time,
 * gathers crystals, dodges mines, accesses power-ups (radar, shield, speed),
 * and escapes through the gate!
 */


class MineEscape {
  constructor(containerId, scoreManager, onScoreUpdateCallback) {
    this.container = document.getElementById(containerId);
    this.scoreManager = scoreManager;
    this.onScoreUpdate = onScoreUpdateCallback;

    // Game Configurations
    this.difficulty =
      localStorage.getItem("game_center_difficulty_mines") || "medium";
    this.difficultyMultiplier = 1;
    if (this.difficulty === "medium") this.difficultyMultiplier = 1.5;
    else if (this.difficulty === "hard") this.difficultyMultiplier = 2;

    // States: 'MENU', 'COUNTDOWN', 'PLAYING', 'PAUSED', 'GAME_OVER', 'VICTORY'
    this.gameState = "MENU";

    // Game Metrics
    this.level = 1;
    this.lives = 3;
    this.localScore = 0;
    this.crystalsCollected = 0;
    this.crystalsRequired = 5;

    // Grid Coordinates
    this.rows = 10;
    this.cols = 10;
    this.playerRow = 0;
    this.playerCol = 0;
    this.exitRow = 9;
    this.exitCol = 9;

    this.gridData = []; // holds metadata of cells

    // Powerup states
    this.shieldActive = false;
    this.speedBoostActive = false;
    this.speedBoostTimer = null;

    // Timing
    this.timeRemaining = 120;
    this.timerInterval = null;
    this.lastMoveTime = 0;

    this.initLayout();

    // Bind Keyboard event listener
    this.boundHandleKeyDown = this.handleKeyDown.bind(this);
    window.addEventListener("keydown", this.boundHandleKeyDown);

    this.setState("MENU");
  }

  /**
   * Builds the adventure-themed Iranian/Persian UI HUD bar and display panels.
   */
  initLayout() {
    this.container.innerHTML = `
      <div class="arcade-game-wrapper" id="mines-wrapper-element">
        
        <!-- TOP HUD CONSOLE BAR -->
        <div class="game-hud-bar">
          <div class="game-hud-stats">
            
            <!-- Stage Level indicator -->
            <div class="hud-stat-box" title="مرحله فعلی بازی">
              <span class="hud-stat-lbl">🎯 مرحله:</span>
              <span class="hud-stat-val text-neon-purple" id="hud-level-val">1</span>
            </div>

            <!-- Crystals collected indicator -->
            <div class="hud-stat-box" title="کریستال‌های جمع‌آوری شده">
              <span class="hud-stat-lbl">💎 کریستال:</span>
              <span class="hud-stat-val text-neon-cyan" id="hud-coins-val">0 / 5</span>
            </div>

            <!-- Health Lives gauges -->
            <div class="hud-stat-box" title="جان‌های باقی‌مانده">
              <span class="hud-stat-lbl">❤️ جان:</span>
              <div class="hud-lives text-neon-pink" id="hud-lives-val">❤️❤️❤️❤️</div>
            </div>

            <!-- Level Timer -->
            <div class="hud-stat-box" title="زمان باقی‌مانده">
              <span class="hud-stat-lbl">⏱️ زمان:</span>
              <span class="hud-stat-val text-neon-yellow" id="hud-timer-val">120</span>
            </div>

            <!-- Local Score Counter -->
            <div class="hud-stat-box" title="امتیاز کسب شده">
              <span class="hud-stat-lbl text-neon-green">⭐ امتیاز:</span>
              <span class="hud-stat-val text-neon-green" id="hud-score-val">0</span>
            </div>

            <!-- Active Shield Badge -->
            <div class="hud-stat-box" id="hud-shield-box" style="display: none; background: rgba(56, 189, 248, 0.15); border-color: rgba(56, 189, 248, 0.25);">
              <span class="hud-stat-val text-neon-cyan" id="hud-shield-text">🛡️ سپر فعال</span>
            </div>

            <!-- Active Speed Badge -->
            <div class="hud-stat-box" id="hud-speed-box" style="display: none; background: rgba(245, 158, 11, 0.15); border-color: rgba(245, 158, 11, 0.25);">
              <span class="hud-stat-val text-neon-yellow" id="hud-speed-text">⚡ سرعت فعال</span>
            </div>

          </div>

          <!-- MANUAL CONSOLE HUD CONTROLLER BUTTONS -->
          <div class="game-hud-controls">
            <button class="btn-hud-control btn-primary-control" id="hud-btn-start">▶ شروع نبرد</button>
            <button class="btn-hud-control" id="hud-btn-pause" disabled>⏸ توقف</button>
            <button class="btn-hud-control btn-danger-control" id="hud-btn-restart" disabled>🔄 مجدد</button>
            <button class="btn-hud-control" id="hud-btn-exit">🚪 خروج</button>
          </div>
        </div>

        <!-- MAIN INTERACTIVE GAMEPLAY WINDOW -->
        <div class="game-content-viewport">
          
          <!-- Holey Grid Workspace (Becomes active in PLAYING) -->
          <div class="w-full h-full p-4 flex flex-col items-center justify-center transition-all duration-300" id="game-workspace">
            <div class="mines-grid" id="mines-interactive-grid">
              <!-- Grid cells will be injected dynamically -->
            </div>
          </div>

          <!-- FULL-SCREEN ABSOLUTE OVERLAY FOR OTHER GAME STATES -->
          <div class="game-state-overlay" id="state-overlay" style="display: none;"></div>

          <!-- COUNTDOWN BIG COUNTER OVERLAY -->
          <div class="countdown-overlay" id="countdown-overlay" style="display: none;">
            <span class="countdown-number" id="countdown-num">3</span>
          </div>

        </div>

        <!-- DECK KEYBOARD INFO -->
        <div class="game-keyboard-sub-bar">
          <span><kbd class="kb-key">▲▼◀▶</kbd> / <kbd class="kb-key">W A S D</kbd> حرکت فضانورد 🧑‍🚀</span>
          <span><kbd class="kb-key">Space</kbd> توقف بازی</span>
          <span><kbd class="kb-key">R</kbd> شروع مجدد</span>
          <span><kbd class="kb-key">ESC</kbd> خروج از بازی</span>
        </div>

      </div>
    `;

    // Cache top DOM nodes
    this.levelValEl = this.container.querySelector("#hud-level-val");
    this.coinsValEl = this.container.querySelector("#hud-coins-val");
    this.livesValEl = this.container.querySelector("#hud-lives-val");
    this.scoreValEl = this.container.querySelector("#hud-score-val");
    this.timerValEl = this.container.querySelector("#hud-timer-val");
    this.shieldBoxEl = this.container.querySelector("#hud-shield-box");
    this.speedBoxEl = this.container.querySelector("#hud-speed-box");
    this.workspaceEl = this.container.querySelector("#game-workspace");
    this.overlayEl = this.container.querySelector("#state-overlay");
    this.countdownOverlayEl =
      this.container.querySelector("#countdown-overlay");
    this.countdownNumEl = this.container.querySelector("#countdown-num");

    // Cache Control Buttons
    this.btnStart = this.container.querySelector("#hud-btn-start");
    this.btnPause = this.container.querySelector("#hud-btn-pause");
    this.btnRestart = this.container.querySelector("#hud-btn-restart");
    this.btnExit = this.container.querySelector("#hud-btn-exit");

    // Bind action events of top HUD buttons
    this.btnStart.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionStartGame();
    });
    this.btnPause.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionTogglePause();
    });
    this.btnRestart.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionRequestRestart();
    });
    this.btnExit.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionRequestExit();
    });

    this.renderPlaceholderGrid();
  }

  /**
   * Renders blank grid placeholder nodes for aesthetic preview.
   */
  renderPlaceholderGrid() {
    const grid = this.container.querySelector("#mines-interactive-grid");
    if (!grid) return;
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = "repeat(10, 1fr)";
    for (let i = 0; i < 100; i++) {
      const p = document.createElement("div");
      p.className = "mines-cell disabled";
      grid.appendChild(p);
    }
  }

  /**
   * Transitions gameplay viewports and resets HUD button attributes.
   * @param {string} newState
   */
  setState(newState) {
    this.gameState = newState;

    // Reset layout
    this.overlayEl.style.display = "none";
    this.overlayEl.innerHTML = "";
    this.workspaceEl.classList.remove("active-game-board-blur");
    this.countdownOverlayEl.style.display = "none";

    if (newState === "MENU") {
      this.stopTimer();
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnPause.textContent = "⏸ توقف";
      this.btnRestart.disabled = true;

      this.renderMenuOverlay();
    } else if (newState === "COUNTDOWN") {
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = true;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;
    } else if (newState === "PLAYING") {
      this.btnStart.disabled = true;
      this.btnPause.disabled = false;
      this.btnPause.textContent = "⏸ توقف";
      this.btnRestart.disabled = false;
    } else if (newState === "PAUSED") {
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = true;
      this.btnPause.disabled = false;
      this.btnPause.textContent = "▶ ادامه";
      this.btnRestart.disabled = false;

      this.renderPausedOverlay();
    } else if (newState === "GAME_OVER") {
      this.stopTimer();
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;

      this.renderGameOverOverlay();
    } else if (newState === "VICTORY") {
      this.stopTimer();
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;

      this.renderVictoryOverlay();
    }
  }

  renderMenuOverlay() {
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-color: var(--secondary);">
        <div class="overlay-icon">🚀</div>
        <h2 class="overlay-title text-neon-purple">فرار از میدان مین دیتاسنتر</h2>
        <p class="overlay-desc">
          به بازی مهیج ماجراجویی معدن خوش آمدید! شما یک فضانورد در یک معدن مرموز و پر از بمب هستید. به اندازه کافی کریستال جمع کنید و خود را به دروازه خروج برسانید.
        </p>

        <table class="overlay-stats-table" style="margin-bottom: 2rem; border: 1px solid rgba(255,255,255,0.06);">
          <tr>
            <td class="text-neon-cyan">🧑‍🚀 حرکت فضانورد</td>
            <td style="text-align: left; font-weight: 700;">Arrow Keys / WASD</td>
          </tr>
          <tr>
            <td class="text-neon-cyan">💎 کریستال ارزشمند</td>
            <td style="text-align: left; font-weight: 700;">جمع‌آوری برای باز کردن خروجی (+۵۰ XP)</td>
          </tr>
          <tr>
            <td style="color:#f87171;">💣 مین‌های مخفی</td>
            <td style="text-align: left; color:#f87171;">برخورد با مین‌ها موجب کسر جان می‌شود.</td>
          </tr>
          <tr>
            <td class="text-neon-cyan">🛡️ آیتم سپر فیزیکی</td>
            <td style="text-align: left;">یک بار دفع انفجار مین</td>
          </tr>
          <tr>
            <td class="text-neon-purple">🛰️ آیتم ردیاب رادار</td>
            <td style="text-align: left;">هایلایت کردن نزدیک‌ترین کانون کریستال</td>
          </tr>
          <tr>
            <td class="text-neon-yellow">⚡ آیتم سرعت مفرط</td>
            <td style="text-align: left;">افزایش سرعت جابجایی تند و تیز فضانورد</td>
          </tr>
        </table>

        <button class="btn-overlay-action btn-confirm" id="menu-btn-play" style="width: 100%; padding: 0.95rem;">
          🛰️ ورود به بخش استخراج و نجات
        </button>
      </div>
    `;

    this.overlayEl
      .querySelector("#menu-btn-play")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionStartGame();
      });
  }

  renderPausedOverlay() {
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-color: var(--secondary);">
        <div class="overlay-icon">⏸</div>
        <h2 class="overlay-title text-neon-purple">فرآیند متوقف شد</h2>
        <p class="overlay-desc">کلید Space را جهت ادامه نفوذ و نجات هارد دیسک فشار دهید.</p>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="paused-btn-resume">▶ ادامه نجات</button>
          <button class="btn-overlay-action btn-cancel" id="paused-btn-restart">🔄 شروع مجدد</button>
        </div>
      </div>
    `;

    this.overlayEl
      .querySelector("#paused-btn-resume")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionTogglePause();
      });
    this.overlayEl
      .querySelector("#paused-btn-restart")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionRequestRestart();
      });
  }

  renderGameOverOverlay() {
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-color: #ef4444;">
        <div class="overlay-icon">💀</div>
        <h1 class="overlay-title text-neon-pink" style="font-size: 2rem;">عملیات ناموفق!</h1>
        <p class="overlay-desc">جان شما به پایان رسید یا زمان استخراج هوا کات شد!</p>

        <table class="overlay-stats-table">
          <tr>
            <td>آخرین مرحله بقا</td>
            <td style="text-align: left;">مرحله ${this.level}</td>
          </tr>
          <tr>
            <td>مجموع امتیاز کل (XP)</td>
            <td class="text-neon-cyan" style="text-align: left;">${this.localScore} XP</td>
          </tr>
          <tr>
            <td>کریستال‌های به دست آمده</td>
            <td class="text-neon-cyan" style="text-align: left;">${this.crystalsCollected} کریستال</td>
          </tr>
        </table>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="gameover-btn-retry">🔄 تلاش مجدد</button>
          <button class="btn-overlay-action btn-cancel" id="gameover-btn-lobby">🚪 بازگشت به بازی</button>
        </div>
      </div>
    `;

    this.overlayEl
      .querySelector("#gameover-btn-retry")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionRestartImmediately();
      });
    this.overlayEl
      .querySelector("#gameover-btn-lobby")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionExitToLobby();
      });
  }

  renderVictoryOverlay() {
    const timeBonus = Math.min(100, this.timeRemaining);
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-color: var(--success);">
        <div class="overlay-icon">🏆</div>
        <h1 class="overlay-title text-neon-green" style="font-size: 2rem;">مرحله با موفقیت فتح شد!</h1>
        <p class="overlay-desc">آفرین! شما تمامی کریستال‌های موردنیاز را برداشت کردید و با موفقیت به پورتال خروجی رسیدید.</p>

        <table class="overlay-stats-table">
          <tr>
            <td>مرحله تکمیل‌شده</td>
            <td style="text-align: left; font-weight: 700;">مرحله ${this.level}</td>
          </tr>
          <tr>
            <td>امتیاز به دست آمده</td>
            <td class="text-neon-green" style="text-align: left; font-weight: 800;">+200 XP</td>
          </tr>
          <tr>
            <td>پاداش زمانی حاصله</td>
            <td class="text-neon-yellow" style="text-align: left;">+${timeBonus} XP</td>
          </tr>
          <tr>
            <td>کل امتیاز دیسک</td>
            <td class="text-neon-green" style="text-align: left; font-weight: 800;">${this.localScore} XP</td>
          </tr>
        </table>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="victory-btn-next">👾 مرحله بعد</button>
          <button class="btn-overlay-action btn-cancel" id="victory-btn-lobby">🚪 بازگشت به خانه</button>
        </div>
      </div>
    `;

    this.overlayEl
      .querySelector("#victory-btn-next")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.startNextLevelAction();
      });
    this.overlayEl
      .querySelector("#victory-btn-lobby")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionExitToLobby();
      });
  }

  // =========================================================================
  //                         GAME CONTROL PANEL METHODS
  // =========================================================================

  actionStartGame() {
    if (
      this.gameState !== "MENU" &&
      this.gameState !== "GAME_OVER" &&
      this.gameState !== "VICTORY"
    )
      return;
    this.startCountdown();
  }

  actionTogglePause() {
    if (this.gameState === "PLAYING") {
      this.setState("PAUSED");
      this.stopTimer();
    } else if (this.gameState === "PAUSED") {
      this.setState("PLAYING");
      this.startTimer();
    }
  }

  actionRequestRestart() {
    const backupState = this.gameState;
    if (this.gameState === "PLAYING") {
      this.gameState = "PAUSED";
      this.stopTimer();
    }

    const confirmOverlay = document.createElement("div");
    confirmOverlay.className = "confirmation-suboverlay";
    confirmOverlay.innerHTML = `
      <div class="overlay-card" style="border-color: var(--secondary); max-width: 400px;">
        <div class="overlay-icon">🔄</div>
        <h3 class="overlay-title">تایید راه‌اندازی</h3>
        <p class="overlay-desc">آیا مطمئن هستید که می‌خواهید بازی فرار از معدن را از نو راه‌اندازی کنید؟</p>
        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="confirm-restart-yes">بله، مجدداً</button>
          <button class="btn-overlay-action btn-cancel" id="confirm-restart-no">خیر، لگو</button>
        </div>
      </div>
    `;
    this.container
      .querySelector("#mines-wrapper-element")
      .appendChild(confirmOverlay);

    confirmOverlay
      .querySelector("#confirm-restart-yes")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        this.actionRestartImmediately();
      });

    confirmOverlay
      .querySelector("#confirm-restart-no")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        if (backupState === "PLAYING") {
          this.gameState = "PLAYING";
          this.setState("PLAYING");
          this.startTimer();
        }
      });
  }

  actionRequestExit() {
    const backupState = this.gameState;
    if (this.gameState === "PLAYING") {
      this.gameState = "PAUSED";
      this.stopTimer();
    }

    const confirmOverlay = document.createElement("div");
    confirmOverlay.className = "confirmation-suboverlay";
    confirmOverlay.innerHTML = `
      <div class="overlay-card" style="border-color: #f87171; max-width: 400px;">
        <div class="overlay-icon">🚪</div>
        <h3 class="overlay-title">خروج قطعی؟</h3>
        <p class="overlay-desc">آیا مایل به رها کردن ماجراجویی معدن هستید؟ امتیازها ذخیره نخواهند شد.</p>
        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="confirm-exit-yes" style="background:#ef4444; box-shadow:0 4px 10px rgba(239, 68, 68,0.4);">بله، خروج</button>
          <button class="btn-overlay-action btn-cancel" id="confirm-exit-no">خیر، نجات</button>
        </div>
      </div>
    `;
    this.container
      .querySelector("#mines-wrapper-element")
      .appendChild(confirmOverlay);

    confirmOverlay
      .querySelector("#confirm-exit-yes")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        this.actionExitToLobby();
      });

    confirmOverlay
      .querySelector("#confirm-exit-no")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        if (backupState === "PLAYING") {
          this.gameState = "PLAYING";
          this.setState("PLAYING");
          this.startTimer();
        }
      });
  }

  actionRestartImmediately() {
    this.level = 1;
    this.lives = 3;
    this.localScore = 0;
    this.crystalsCollected = 0;
    this.shieldActive = false;
    this.speedBoostActive = false;

    if (this.speedBoostTimer) {
      clearTimeout(this.speedBoostTimer);
    }

    this.levelValEl.textContent = "1";
    this.scoreValEl.textContent = "0";
    this.livesValEl.textContent = "❤️❤️❤️";
    this.coinsValEl.textContent = "0 / 5";
    this.shieldBoxEl.style.display = "none";
    this.speedBoxEl.style.display = "none";

    this.startCountdown();
  }

  actionExitToLobby() {
    this.stopTimer();
    // remove window event listener to prevent leaks
    window.removeEventListener("keydown", this.boundHandleKeyDown);
    const backBtn = document.getElementById("back-lobby-btn");
    if (backBtn) backBtn.click();
  }

  // =========================================================================
  //                       COUNTDOWN & MINE DISTRIBUTION
  // =========================================================================

  startCountdown() {
    this.setState("COUNTDOWN");
    this.countdownOverlayEl.style.display = "flex";
    this.countdownNumEl.textContent = "3";
    sfx.playCountdown();

    let count = 3;
    const interval = setInterval(() => {
      count--;
      if (count === 3) {
        this.countdownNumEl.textContent = "3";
        sfx.playCountdown();
      } else if (count === 2) {
        this.countdownNumEl.textContent = "2";
        sfx.playCountdown();
      } else if (count === 1) {
        this.countdownNumEl.textContent = "1";
        sfx.playCountdown();
      } else if (count === 0) {
        this.countdownNumEl.textContent = "شروع!";
        this.countdownNumEl.style.color = "var(--success)";
        sfx.playAchievementUnlock();
      } else {
        clearInterval(interval);
        this.countdownOverlayEl.style.display = "none";
        this.countdownNumEl.style.color = "var(--primary)";

        // Load active playing
        this.setState("PLAYING");
        this.setupNewAdventureBoard();
      }
    }, 850);
  }

  setupNewAdventureBoard() {
    this.livesValEl.textContent = "❤️".repeat(this.lives);
    this.levelValEl.textContent = this.level;
    this.shieldBoxEl.style.display = this.shieldActive ? "block" : "none";
    this.speedBoxEl.style.display = this.speedBoostActive ? "block" : "none";

    // Grid details configurations
    if (this.level === 1) {
      this.rows = this.cols = 10;
      this.crystalsRequired = 5;
      this.minesCount = 5;
    } else if (this.level === 2) {
      this.rows = this.cols = 12;
      this.crystalsRequired = 7;
      this.minesCount = 8;
    } else {
      this.rows = this.cols = 14;
      this.crystalsRequired = Math.min(15, 10 + (this.level - 3));
      this.minesCount = Math.min(25, 12 + (this.level - 3));
    }

    this.crystalsCollected = 0;
    this.coinsValEl.textContent = `0 / ${this.crystalsRequired}`;

    // Set Level Timer
    this.timeRemaining = 100 + (this.level - 1) * 20;
    if (this.timerValEl) {
      this.timerValEl.textContent = this.timeRemaining;
    }

    this.generateRandomMaze(
      this.rows,
      this.cols,
      this.minesCount,
      this.crystalsRequired,
    );
    this.renderActiveGrid();
    this.startTimer();
  }

  // =========================================================================
  //                       ALGORITHMIC MAZE BUILDER
  // =========================================================================

  /**
   * Generates a 100% reachable pathing grid layout for crystals, escape gates, and shields.
   */
  generateRandomMaze(rows, cols, mineCount, crystalCount) {
    let attempts = 0;
    const getIndex = (r, c) => r * cols + c;

    while (attempts < 200) {
      attempts++;
      const grid = [];

      // 1. Initialize empty tiles
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          grid.push({
            row: r,
            col: c,
            type: "empty",
            isCollected: false,
            isExploded: false,
          });
        }
      }

      // 2. Put random walls (roughly 22% rate)
      // Guarantee spawn area (0,0) and target exit area (rows-1, cols-1) are open
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((r === 0 && c === 0) || (r === rows - 1 && c === cols - 1)) {
            continue;
          }
          if (r + c <= 2) {
            continue; // Spawn buffer zone
          }
          if (Math.random() < 0.22) {
            grid[getIndex(r, c)].type = "wall";
          }
        }
      }

      // 3. BFS Reachability Verification
      const visited = new Set();
      const queue = [[0, 0]];
      visited.add("0,0");
      const reachablePaths = [];

      const directions = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

      while (queue.length > 0) {
        const [cr, cc] = queue.shift();
        reachablePaths.push([cr, cc]);

        for (const [dr, dc] of directions) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const idx = getIndex(nr, nc);
            if (grid[idx].type !== "wall") {
              const key = `${nr},${nc}`;
              if (!visited.has(key)) {
                visited.add(key);
                queue.push([nr, nc]);
              }
            }
          }
        }
      }

      // We need at least 50% of empty squares to be reachable
      const minRequiredReachable = Math.floor(rows * cols * 0.5);
      if (reachablePaths.length < minRequiredReachable) {
        continue; // Unacceptable small/blocked maze
      }

      // Verify the exit coordinate is reachable
      const exitKey = `${rows - 1},${cols - 1}`;
      if (!visited.has(exitKey)) {
        continue; // Exit gets blocked
      }

      // 4. Position Exit Gate
      grid[getIndex(rows - 1, cols - 1)].type = "exit";
      this.exitRow = rows - 1;
      this.exitCol = cols - 1;

      // Extract spawnable empty squares (exclude Player start and Exit gate)
      const spawnCandidates = reachablePaths.filter(([r, c]) => {
        return !((r === 0 && c === 0) || (r === rows - 1 && c === cols - 1));
      });

      // Confirm layout has ample tiles
      if (spawnCandidates.length < crystalCount + mineCount + 3) {
        continue;
      }

      // Shuffle spawnCandidates
      for (let i = spawnCandidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [spawnCandidates[i], spawnCandidates[j]] = [
          spawnCandidates[j],
          spawnCandidates[i],
        ];
      }

      let candIdx = 0;

      // Place Crystals
      for (let i = 0; i < crystalCount; i++) {
        const [r, c] = spawnCandidates[candIdx++];
        grid[getIndex(r, c)].type = "crystal";
      }

      // Place Powerups: 1 Shield (🛡️), 1 Radar (📡), 1 Speed Boost (⚡)
      const powerups = ["shield", "radar", "speed"];
      for (let i = 0; i < powerups.length; i++) {
        const [r, c] = spawnCandidates[candIdx++];
        grid[getIndex(r, c)].type = powerups[i];
      }

      // Place Mines (avoiding squares too close to player spawn)
      let placedMines = 0;
      while (placedMines < mineCount && candIdx < spawnCandidates.length) {
        const [mr, mc] = spawnCandidates[candIdx++];
        if (mr + mc <= 2) {
          continue; // keep player spawn highly safe
        }
        grid[getIndex(mr, mc)].type = "mine";
        placedMines++;
      }

      this.gridData = grid;
      this.playerRow = 0;
      this.playerCol = 0;
      return;
    }

    // Hard fallback layout
    this.createHardcodedFallback(rows, cols);
  }

  createHardcodedFallback(rows, cols) {
    const grid = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        grid.push({
          row: r,
          col: c,
          type:
            r + c === rows + cols - 2
              ? "exit"
              : r === 2 && c === 2
                ? "crystal"
                : "empty",
          isCollected: false,
          isExploded: false,
        });
      }
    }
    this.gridData = grid;
    this.playerRow = 0;
    this.playerCol = 0;
    this.exitRow = rows - 1;
    this.exitCol = cols - 1;
  }

  renderActiveGrid() {
    const grid = this.container.querySelector("#mines-interactive-grid");
    if (!grid) return;
    grid.innerHTML = "";

    // Auto scale CSS layout columns depending on level sizes
    grid.style.gridTemplateColumns = `repeat(${this.cols}, 1fr)`;

    this.gridData.forEach((cell, idx) => {
      const el = document.createElement("div");
      el.className = "mines-cell";
      el.id = `mine-interactive-cell-${idx}`;

      // Click to move support for mobile touch bounds (distance = 1)
      el.addEventListener("click", () => {
        if (this.gameState !== "PLAYING") return;
        const dRow = cell.row - this.playerRow;
        const dCol = cell.col - this.playerCol;
        if (Math.abs(dRow) + Math.abs(dCol) === 1 && cell.type !== "wall") {
          this.movePlayer(dRow, dCol);
        }
      });

      // Render aesthetic symbols based on type
      if (cell.row === this.playerRow && cell.col === this.playerCol) {
        el.classList.add("cell-player");
        el.innerHTML = "🧑‍🚀";
      } else if (cell.type === "wall") {
        el.classList.add("cell-wall");
      } else if (cell.type === "crystal") {
        el.classList.add("cell-crystal");
        el.innerHTML = "💎";
      } else if (cell.type === "shield") {
        el.innerHTML = "🛡️";
      } else if (cell.type === "radar") {
        el.innerHTML = "📡";
      } else if (cell.type === "speed") {
        el.innerHTML = "⚡";
      } else if (cell.type === "exit") {
        el.classList.add("cell-exit");
        if (this.crystalsCollected >= this.crystalsRequired) {
          el.classList.add("active");
        }
        el.innerHTML = "🚪";
      } else if (cell.type === "mine" && cell.isExploded) {
        el.classList.add("cell-mine");
        el.innerHTML = "💥";
      } else {
        el.innerHTML = "";
      }

      grid.appendChild(el);
    });

    this.updatePlayerCells(
      this.playerRow,
      this.playerCol,
      this.playerRow,
      this.playerCol,
    );
  }

  // =========================================================================
  //                       PLAYER MOVEMENT CONTROLS
  // =========================================================================

  handleKeyDown(e) {
    if (!document.getElementById(this.container.id)) {
      // self healing cleanup if user left Mine Escape view
      window.removeEventListener("keydown", this.boundHandleKeyDown);
      return;
    }

    if (this.gameState !== "PLAYING") return;

    let dRow = 0;
    let dCol = 0;

    switch (e.key) {
      case "ArrowUp":
      case "w":
      case "W":
      case "ص":
        dRow = -1;
        break;
      case "ArrowDown":
      case "s":
      case "S":
      case "س":
        dRow = 1;
        break;
      case "ArrowLeft":
      case "a":
      case "A":
      case "ش":
        dCol = -1;
        break;
      case "ArrowRight":
      case "d":
      case "D":
      case "ی":
        dCol = 1;
        break;
      default:
        return; // ignore unrelated shortcuts
    }

    e.preventDefault();

    // Limit moves frequency based on Speed Boost Power-up
    const now = Date.now();
    const cooldown = this.speedBoostActive ? 80 : 160;
    if (now - this.lastMoveTime < cooldown) {
      return;
    }
    this.lastMoveTime = now;

    this.movePlayer(dRow, dCol);
  }

  movePlayer(dRow, dCol) {
    const nextRow = this.playerRow + dRow;
    const nextCol = this.playerCol + dCol;

    if (
      nextRow < 0 ||
      nextRow >= this.rows ||
      nextCol < 0 ||
      nextCol >= this.cols
    ) {
      return; // out of coordinates
    }

    const nextIdx = nextRow * this.cols + nextCol;
    const nextCell = this.gridData[nextIdx];

    if (nextCell.type === "wall") {
      return; // blocked by hard core block
    }

    // Relocate player coordinates
    const prevRow = this.playerRow;
    const prevCol = this.playerCol;
    this.playerRow = nextRow;
    this.playerCol = nextCol;

    // Trigger visual slide swaps
    this.updatePlayerCells(prevRow, prevCol, nextRow, nextCol);

    // Process space events
    this.processCellLanding(nextCell, nextIdx);
  }

  updatePlayerCells(pRow, pCol, nRow, nCol) {
    const prevIdx = pRow * this.cols + pCol;
    const nextIdx = nRow * this.cols + nCol;

    const prevEl = document.getElementById(`mine-interactive-cell-${prevIdx}`);
    const nextEl = document.getElementById(`mine-interactive-cell-${nextIdx}`);

    if (prevEl) {
      prevEl.classList.remove("cell-player", "boosted");
      prevEl.innerHTML = "";

      const prevCellData = this.gridData[prevIdx];
      if (prevCellData.type === "exit") {
        prevEl.classList.add("cell-exit");
        if (this.crystalsCollected >= this.crystalsRequired) {
          prevEl.classList.add("active");
        }
        prevEl.innerHTML = "🚪";
      } else if (prevCellData.type === "crystal" && prevCellData.isCollected) {
        prevEl.innerHTML = "•";
        prevEl.style.color = "rgba(255, 255, 255, 0.15)";
      }
    }

    if (nextEl) {
      nextEl.classList.add("cell-player");
      if (this.speedBoostActive) {
        nextEl.classList.add("boosted");
      }
      nextEl.innerHTML = "🧑‍🚀";

      if (this.shieldActive) {
        const bubble = document.createElement("div");
        bubble.className = "player-shield-bubble";
        nextEl.appendChild(bubble);
      }
    }
  }

  processCellLanding(cell, idx) {
    const el = document.getElementById(`mine-interactive-cell-${idx}`);

    // CRYSTALS
    if (cell.type === "crystal" && !cell.isCollected) {
      cell.isCollected = true;
      this.crystalsCollected++;
      this.coinsValEl.textContent = `${this.crystalsCollected} / ${this.crystalsRequired}`;

      const addedXP = Math.round(50 * this.difficultyMultiplier);
      this.localScore += addedXP;
      this.scoreValEl.textContent = this.localScore;
      this.scoreManager.addScore(addedXP);
      this.onScoreUpdate();

      sfx.playCoin();
      if (el) {
        this.triggerCoinFx(el);
        this.createFloatingText(
          "+50 XP 💎",
          "golden",
          el.getBoundingClientRect().left,
          el.getBoundingClientRect().top,
        );
      }

      if (this.crystalsCollected >= this.crystalsRequired) {
        this.openExitGate();
      }
    }

    // MINES
    else if (cell.type === "mine" && !cell.isExploded) {
      cell.isExploded = true;
      sfx.playExplosion();

      // Shake active grid
      const grid = this.container.querySelector("#mines-interactive-grid");
      if (grid) {
        grid.style.animation = "none";
        void grid.offsetWidth;
        grid.style.animation = "shake-grid 0.5s ease-in-out";
      }

      if (this.shieldActive) {
        this.shieldActive = false;
        this.shieldBoxEl.style.display = "none";
        if (el) {
          this.createFloatingText(
            "محافظت سپر! 🛡️",
            "plus",
            el.getBoundingClientRect().left,
            el.getBoundingClientRect().top,
          );
        }
        this.updatePlayerCells(
          this.playerRow,
          this.playerCol,
          this.playerRow,
          this.playerCol,
        );
      } else {
        this.lives--;
        this.livesValEl.textContent = "❤️".repeat(this.lives);
        if (el) {
          this.createFloatingText(
            "-۱ جان! 💔",
            "minus",
            el.getBoundingClientRect().left,
            el.getBoundingClientRect().top,
          );
        }

        if (this.lives <= 0) {
          this.terminateMatchByExplosion();
          return;
        }
      }

      if (el) {
        el.classList.add("cell-mine");
        el.innerHTML = "💥";
        setTimeout(() => {
          if (this.playerRow === cell.row && this.playerCol === cell.col) {
            el.innerHTML = "🧑‍🚀";
          } else {
            el.innerHTML = "";
          }
        }, 800);
      }
    }

    // SHIELDS
    else if (cell.type === "shield" && !cell.isCollected) {
      cell.isCollected = true;
      this.shieldActive = true;
      this.shieldBoxEl.style.display = "block";
      sfx.playAchievementUnlock();
      if (el) {
        this.createFloatingText(
          "سپر محافظ فعال! 🛡️",
          "golden",
          el.getBoundingClientRect().left,
          el.getBoundingClientRect().top,
        );
      }
      this.updatePlayerCells(
        this.playerRow,
        this.playerCol,
        this.playerRow,
        this.playerCol,
      );
    }

    // RADAR
    else if (cell.type === "radar" && !cell.isCollected) {
      cell.isCollected = true;
      sfx.playRewardClaimed();
      this.triggerRadarScan();
      if (el) {
        this.createFloatingText(
          "ردیاب فعال! 📡",
          "golden",
          el.getBoundingClientRect().left,
          el.getBoundingClientRect().top,
        );
      }
    }

    // SPEED BOOST
    else if (cell.type === "speed" && !cell.isCollected) {
      cell.isCollected = true;
      this.speedBoostActive = true;
      this.speedBoxEl.style.display = "block";
      sfx.playRewardClaimed();
      if (el) {
        this.createFloatingText(
          "سرعت فعال شد! ⚡",
          "golden",
          el.getBoundingClientRect().left,
          el.getBoundingClientRect().top,
        );
      }

      this.updatePlayerCells(
        this.playerRow,
        this.playerCol,
        this.playerRow,
        this.playerCol,
      );

      if (this.speedBoostTimer) {
        clearTimeout(this.speedBoostTimer);
      }
      this.speedBoostTimer = setTimeout(() => {
        this.speedBoostActive = false;
        this.speedBoxEl.style.display = "none";
        this.updatePlayerCells(
          this.playerRow,
          this.playerCol,
          this.playerRow,
          this.playerCol,
        );
      }, 7000);
    }

    // EXIT DOOR
    else if (cell.type === "exit") {
      if (this.crystalsCollected >= this.crystalsRequired) {
        this.terminateMatchWithSuccess();
      } else {
        if (el) {
          this.createFloatingText(
            `کریستال‌های کافی ندارید! (موردنیاز: ${this.crystalsRequired}) 💎`,
            "minus",
            el.getBoundingClientRect().left,
            el.getBoundingClientRect().top,
          );
        }
      }
    }
  }

  openExitGate() {
    const exitIdx = this.exitRow * this.cols + this.exitCol;
    const el = document.getElementById(`mine-interactive-cell-${exitIdx}`);
    if (el) {
      el.classList.add("active");
      this.createFloatingText(
        "دروازه خروج باز شد! 🚪🔓",
        "golden",
        el.getBoundingClientRect().left,
        el.getBoundingClientRect().top,
      );
      sfx.playLevelUp();
    }
  }

  triggerRadarScan() {
    // Locate nearest uncollected crystal and highlight it dynamically
    let nearestCrystal = null;
    let minDist = Infinity;

    this.gridData.forEach((cell) => {
      if (cell.type === "crystal" && !cell.isCollected) {
        const dist =
          Math.abs(cell.row - this.playerRow) +
          Math.abs(cell.col - this.playerCol);
        if (dist < minDist) {
          minDist = dist;
          nearestCrystal = cell;
        }
      }
    });

    if (nearestCrystal) {
      const idx = nearestCrystal.row * this.cols + nearestCrystal.col;
      const el = document.getElementById(`mine-interactive-cell-${idx}`);
      if (el) {
        el.classList.add("radar-highlight");
        setTimeout(() => {
          el.classList.remove("radar-highlight");
        }, 5000);
      }
    }
  }

  // =========================================================================
  //                       TIMING CONSOLE ENGINE
  // =========================================================================

  startTimer() {
    this.stopTimer();
    this.timerInterval = setInterval(() => {
      if (this.gameState !== "PLAYING") return;
      this.timeRemaining--;

      if (this.timerValEl) {
        this.timerValEl.textContent = this.timeRemaining;
        if (this.timeRemaining <= 15) {
          this.timerValEl.className = "hud-stat-val text-neon-pink";
        } else {
          this.timerValEl.className = "hud-stat-val text-neon-yellow";
        }
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.terminateMatchByTimeout();
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  terminateMatchByTimeout() {
    sfx.playGameOver();
    this.revealMinesOnLoss();
    this.setState("GAME_OVER");

    const reward = this.scoreManager.checkNewRewards();
    const event = new CustomEvent("gameFinished", {
      detail: {
        gameName: "Mine Escape",
        scoreEarned: this.localScore,
        success: false,
        reward: reward,
      },
    });
    window.dispatchEvent(event);
  }

  // =========================================================================
  //                       HELPERS & FLOATING ELEMENTS
  // =========================================================================

  createFloatingText(text, className, x, y) {
    const el = document.createElement("div");
    el.className = `floating-score ${className}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.zIndex = "500";
    document.body.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 850);
  }

  triggerCoinFx(cell) {
    const rect = cell.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const fx = document.createElement("div");
    fx.className = "coin-fly-fx";
    fx.style.left = `${x}px`;
    fx.style.top = `${y}px`;
    document.body.appendChild(fx);

    setTimeout(() => {
      fx.remove();
    }, 800);
  }

  terminateMatchByExplosion() {
    sfx.playGameOver();
    this.revealMinesOnLoss();
    this.setState("GAME_OVER");

    const reward = this.scoreManager.checkNewRewards();
    const event = new CustomEvent("gameFinished", {
      detail: {
        gameName: "Mine Escape",
        scoreEarned: this.localScore,
        success: false,
        reward: reward,
      },
    });
    window.dispatchEvent(event);
  }

  terminateMatchWithSuccess() {
    this.stopTimer();
    sfx.playLevelComplete();

    // Stage completed rewards
    const clearBonus = 200;
    const timeBonus = Math.min(100, this.timeRemaining); // timing bonus
    const totalAwarded = Math.round(
      (clearBonus + timeBonus) * this.difficultyMultiplier,
    );

    this.localScore += totalAwarded;
    this.scoreValEl.textContent = this.localScore;

    this.scoreManager.addScore(totalAwarded);
    this.scoreManager.dailyMinesCoins = Math.min(
      10,
      this.scoreManager.dailyMinesCoins + 1,
    );
    this.onScoreUpdate();

    // Sultan Achievements
    if (!this.scoreManager.achievements.mineMaster) {
      this.scoreManager.achievements.mineMaster = true;
      this.scoreManager.saveToLocalStorage();
      sfx.playLevelUp();
      this.createFloatingText(
        "دست‌آورد سلطان لوله‌های فرعی باز شد! 🌋",
        "golden",
        window.innerWidth / 2,
        window.innerHeight / 3,
      );
    }

    this.setState("VICTORY");

    const reward = this.scoreManager.checkNewRewards();
    const event = new CustomEvent("gameFinished", {
      detail: {
        gameName: "Mine Escape",
        scoreEarned: this.localScore,
        success: true,
        reward: reward,
      },
    });
    window.dispatchEvent(event);
  }

  startNextLevelAction() {
    this.level++;
    this.setState("PLAYING");
    this.setupNewAdventureBoard();
  }

  revealMinesOnLoss() {
    this.gridData.forEach((cell, idx) => {
      const el = document.getElementById(`mine-interactive-cell-${idx}`);
      if (!el) return;

      if (cell.type === "mine") {
        el.classList.add("cell-mine");
        el.innerHTML = "💣";
      } else if (cell.type === "crystal" && !cell.isCollected) {
        el.innerHTML = "💎";
        el.style.opacity = "0.55";
      }
    });
  }

  // =========================================================================
  //                  KEYBOARD TELEMETRY ROUTING OVERRIDES
  // =========================================================================

  onSpacePressed() {
    this.actionTogglePause();
  }

  onRPressed() {
    this.actionRequestRestart();
  }

  onEscPressed() {
    this.actionRequestExit();
  }
}

// ===== whac.js =====
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * WhacAMole Class - Cyber Whac-A-Mole
 * A state-driven cyberpunk whac-a-mole game featuring combos, power-ups,
 * multiple enemy levels, visual countdowns, keyboard shortcuts, and overlays.
 */


class WhacAMole {
  constructor(containerId, scoreManager, onScoreUpdateCallback) {
    this.container = document.getElementById(containerId);
    this.scoreManager = scoreManager;
    this.onScoreUpdate = onScoreUpdateCallback;

    // Game Configurations
    this.difficulty =
      localStorage.getItem("game_center_difficulty_whac") || "easy";
    this.difficultyMultiplier = 1;
    if (this.difficulty === "medium") this.difficultyMultiplier = 1.5;
    else if (this.difficulty === "hard") this.difficultyMultiplier = 2;

    // States: 'MENU', 'COUNTDOWN', 'PLAYING', 'PAUSED', 'GAME_OVER', 'VICTORY'
    this.gameState = "MENU";

    // Game Metrics
    this.timer = 30;
    this.localScore = 0;
    this.activeCombo = 0;
    this.maxComboInSession = 0;

    // Power-up States
    this.doubleScoreActive = false;
    this.doubleScoreTimeout = null;
    this.timeFreezeActive = false;
    this.timeFreezeTimeout = null;

    // Spawning & Timers
    this.gameIntervalId = null;
    this.spawnTimeouts = [];
    this.occupiedHoles = new Set();
    this.holes = [];
    this.targets = [];

    this.initLayout();
    this.setState("MENU");
  }

  /**
   * Builds the comprehensive HTML structure including HUD console, workspace, overrides and overlays.
   */
  initLayout() {
    this.container.innerHTML = `
      <div class="arcade-game-wrapper" id="whac-wrapper-element">
        
        <!-- TOP HUD CONSOLE BAR -->
        <div class="game-hud-bar">
          <div class="game-hud-stats">
            
            <!-- Local Score Counter -->
            <div class="hud-stat-box" title="امتیاز کسب شده در این بازی">
              <span class="hud-stat-lbl text-neon-cyan">XP:</span>
              <span class="hud-stat-val text-neon-cyan" id="hud-score-val">0</span>
            </div>

            <!-- Time Clock Timer -->
            <div class="hud-stat-box" title="زمان باقی‌مانده">
              <span class="hud-stat-lbl">زمان:</span>
              <span class="hud-stat-val text-neon-pink" id="hud-timer-val">30s</span>
            </div>

            <!-- Combo Badge Overlay -->
            <div class="hud-stat-box" id="hud-combo-box" style="visibility: hidden;">
              <span class="hud-combo-badge" id="hud-combo-val">Combo x0</span>
            </div>

            <!-- Active Power Up notifier -->
            <div class="hud-stat-box" id="hud-powerup-box" style="display: none; background: rgba(0, 255, 136, 0.15); border-color: rgba(0, 255, 136, 0.25);">
              <span class="hud-stat-val text-neon-green" id="hud-powerup-text">⚡ ۲x امتیاز</span>
            </div>

          </div>

          <!-- MANUAL CONSOLE HUD CONTROLLER BUTTONS -->
          <div class="game-hud-controls">
            <button class="btn-hud-control btn-primary-control" id="hud-btn-start">▶ شروع نبرد</button>
            <button class="btn-hud-control" id="hud-btn-pause" disabled>⏸ توقف</button>
            <button class="btn-hud-control btn-danger-control" id="hud-btn-restart" disabled>🔄 شروع مجدد</button>
            <button class="btn-hud-control" id="hud-btn-exit">🚪 خروج</button>
          </div>
        </div>

        <!-- MAIN INTERACTIVE GAMEPLAY WINDOW -->
        <div class="game-content-viewport">
          
          <!-- Holey Grid Workspace (Becomes active in PLAYING) -->
          <div class="w-full h-full p-4 flex flex-col items-center justify-center transition-all duration-300" id="game-workspace">
            <div class="whac-grid" id="whac-interactive-grid" style="grid-gap: 15px; grid-template-columns: repeat(3, 100px); @media (min-width: 640px) { grid-template-columns: repeat(3, 130px); }">
              <!-- 9 cyber grids will be injected below -->
            </div>
          </div>

          <!-- FULL-SCREEN ABSOLUTE OVERLAY FOR OTHER GAME STATES -->
          <div class="game-state-overlay" id="state-overlay" style="display: none;"></div>

          <!-- COUNTDOWN BIG COUNTER OVERLAY -->
          <div class="countdown-overlay" id="countdown-overlay" style="display: none;">
            <span class="countdown-number" id="countdown-num">3</span>
          </div>

        </div>

        <!-- DECK KEYBOARD INFO -->
        <div class="game-keyboard-sub-bar">
          <span><kbd class="kb-key">Space</kbd> توقف / ادامه بازی</span>
          <span><kbd class="kb-key">R</kbd> شروع مجدد</span>
          <span><kbd class="kb-key">ESC</kbd> خروج به لابی</span>
        </div>

      </div>
    `;

    // Cache top DOM nodes
    this.scoreValEl = this.container.querySelector("#hud-score-val");
    this.timerValEl = this.container.querySelector("#hud-timer-val");
    this.comboBoxEl = this.container.querySelector("#hud-combo-box");
    this.comboValEl = this.container.querySelector("#hud-combo-val");
    this.powerupBoxEl = this.container.querySelector("#hud-powerup-box");
    this.powerupTextEl = this.container.querySelector("#hud-powerup-text");
    this.workspaceEl = this.container.querySelector("#game-workspace");
    this.overlayEl = this.container.querySelector("#state-overlay");
    this.countdownOverlayEl =
      this.container.querySelector("#countdown-overlay");
    this.countdownNumEl = this.container.querySelector("#countdown-num");

    // Cache Control Buttons
    this.btnStart = this.container.querySelector("#hud-btn-start");
    this.btnPause = this.container.querySelector("#hud-btn-pause");
    this.btnRestart = this.container.querySelector("#hud-btn-restart");
    this.btnExit = this.container.querySelector("#hud-btn-exit");

    // Build the grid holes
    const grid = this.container.querySelector("#whac-interactive-grid");
    grid.innerHTML = "";
    this.holes = [];
    this.targets = [];

    for (let i = 0; i < 9; i++) {
      const hole = document.createElement("div");
      hole.className = "whac-hole";
      hole.id = `whac-cyber-hole-${i}`;

      const target = document.createElement("div");
      target.className = "whac-target";
      target.id = `whac-cyber-target-${i}`;
      target.innerHTML = `
        <div class="whac-target-inner">
          <div class="cyber-fuse" style="display: none;"></div>
          <div class="cyber-fuse-spark" style="display: none;"></div>
          <div class="cyber-visor">
            <div class="cyber-visor-glow"></div>
          </div>
          <div class="cyber-details" style="font-size: 0.65rem; font-weight: 800; bottom: 4px;">INIT</div>
        </div>
      `;

      hole.appendChild(target);
      grid.appendChild(hole);

      this.holes.push(hole);
      this.targets.push(target);

      // Support mouse and touch actions
      target.addEventListener("mousedown", (e) => this.handleHit(i, e));
      target.addEventListener(
        "touchstart",
        (e) => {
          e.preventDefault();
          this.handleHit(i, e);
        },
        { passive: false },
      );
    }

    // Bind action events of top HUD buttons
    this.btnStart.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionStartGame();
    });
    this.btnPause.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionTogglePause();
    });
    this.btnRestart.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionRequestRestart();
    });
    this.btnExit.addEventListener("click", () => {
      sfx.playButtonClick();
      this.actionRequestExit();
    });
  }

  /**
   * Transitions the visual gameplay layouts and overrides buttons states.
   * @param {string} newState
   */
  setState(newState) {
    this.gameState = newState;

    // Reset overlay layout and workspace blur
    this.overlayEl.style.display = "none";
    this.overlayEl.innerHTML = "";
    this.workspaceEl.classList.remove("active-game-board-blur");
    this.countdownOverlayEl.style.display = "none";

    // HUD controls states
    if (newState === "MENU") {
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnPause.textContent = "⏸ توقف";
      this.btnRestart.disabled = true;

      this.renderMenuOverlay();
    } else if (newState === "COUNTDOWN") {
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = true;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;
    } else if (newState === "PLAYING") {
      this.btnStart.disabled = true;
      this.btnPause.disabled = false;
      this.btnPause.textContent = "⏸ توقف";
      this.btnRestart.disabled = false;
    } else if (newState === "PAUSED") {
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = true;
      this.btnPause.disabled = false;
      this.btnPause.textContent = "▶ ادامه";
      this.btnRestart.disabled = false;

      this.renderPausedOverlay();
    } else if (newState === "GAME_OVER") {
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;

      this.renderGameOverOverlay();
    } else if (newState === "VICTORY") {
      this.workspaceEl.classList.add("active-game-board-blur");
      this.btnStart.disabled = false;
      this.btnPause.disabled = true;
      this.btnRestart.disabled = true;

      this.renderVictoryOverlay();
    }
  }

  // =========================================================================
  //                       STATE OVERLAY RENDERERS
  // =========================================================================

  renderMenuOverlay() {
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: var(--primary);">
        <div class="overlay-icon">👾</div>
        <h2 class="overlay-title text-neon-cyan">ربات‌کوب سایبری</h2>
        <p class="overlay-desc">
          ربات‌های مخرب در حال نابودی شبکه مرکزی هستند! با کلیک روی ربات‌ها، آن‌ها را قبل از ناپدید شدن شکار کنید. مواظب بمب‌های دفاعی باشید تا امتیازتان کم نشود.
        </p>

        <table class="overlay-stats-table" style="margin-bottom: 2rem; border: 1px solid rgba(255,255,255,0.06);">
          <tr>
            <td class="text-neon-green">👾 ربات معمولی</td>
            <td style="text-align: left;">+۱۰ امتیاز</td>
          </tr>
          <tr>
            <td class="text-neon-cyan">🤖 ربات سریع امنیتی</td>
            <td style="text-align: left;">+۲۰ امتیاز (سریع)</td>
          </tr>
          <tr>
            <td class="text-neon-yellow">💀 ابررایانه یا بأس</td>
            <td style="text-align: left;">+۵۰ امتیاز (بسیار نادر)</td>
          </tr>
          <tr>
            <td class="text-neon-pink">💣 بمب نفوذی سیستم</td>
            <td style="text-align: left; color:#ef4444;">-۲۰ امتیاز و ریست کمبو</td>
          </tr>
          <tr>
            <td style="color: #a855f7;">⚡/❄ پاورآپ‌ها (ستاره/یخ)</td>
            <td style="text-align: left; color: #a855f7;">۲ برابر کردن امتیاز / انجماد زمان</td>
          </tr>
        </table>

        <button class="btn-overlay-action btn-confirm" id="menu-btn-play" style="width: 100%; padding: 0.9rem;">
          🚀 ورود به نبرد شبکه
        </button>
      </div>
    `;

    this.overlayEl
      .querySelector("#menu-btn-play")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionStartGame();
      });
  }

  renderPausedOverlay() {
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: var(--secondary);">
        <div class="overlay-icon">⏸</div>
        <h2 class="overlay-title text-neon-purple">نبرد متوقف شد</h2>
        <p class="overlay-desc">سیستم در حالت آماده‌باش قرار دارد. تمامی فرآیندها به صورت تعلیق درآمده‌اند.</p>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="paused-btn-resume">▶ ادامه نبرد</button>
          <button class="btn-overlay-action btn-cancel" id="paused-btn-restart">🔄 شروع مجدد</button>
        </div>
      </div>
    `;

    this.overlayEl
      .querySelector("#paused-btn-resume")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionTogglePause();
      });
    this.overlayEl
      .querySelector("#paused-btn-restart")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionRequestRestart();
      });
  }

  renderGameOverOverlay() {
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: #ef4444;">
        <div class="overlay-icon">💀</div>
        <h1 class="overlay-title text-neon-pink" style="font-size: 2rem;">ماموریت شکست خورد</h1>
        <p class="overlay-desc">سطح پیشرفت امنیتی و دفاعی شما برای پایان مناسب کافی نبود. رکوردهای جدیدتری ثبت کنید.</p>

        <table class="overlay-stats-table">
          <tr>
            <td>امتیاز به دست آمده</td>
            <td class="text-neon-cyan" style="text-align: left;">${this.localScore} XP</td>
          </tr>
          <tr>
            <td>بهترین زنجیره کمبو</td>
            <td class="text-neon-yellow" style="text-align: left;">${this.maxComboInSession}x</td>
          </tr>
          <tr>
            <td>درجه سختی عملیات</td>
            <td style="text-align: left;">${this.difficulty === "easy" ? "آسان" : this.difficulty === "medium" ? "متوسط" : "سخت"}</td>
          </tr>
        </table>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="gameover-btn-retry">🔄 تلاش دوباره</button>
          <button class="btn-overlay-action btn-cancel" id="gameover-btn-lobby">🚪 خروج به لابی</button>
        </div>
      </div>
    `;

    this.overlayEl
      .querySelector("#gameover-btn-retry")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionRestartImmediately();
      });
    this.overlayEl
      .querySelector("#gameover-btn-lobby")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionExitToLobby();
      });
  }

  renderVictoryOverlay() {
    this.overlayEl.style.display = "flex";
    this.overlayEl.innerHTML = `
      <div class="overlay-card" style="border-borderColor: var(--success);">
        <div class="overlay-icon">🏆</div>
        <h1 class="overlay-title text-neon-green" style="font-size: 2rem;">ماموریت با موفقیت انجام شد!</h1>
        <p class="overlay-desc">سیستم‌های میزبان با مبارزه فعال شما با موفقیت از فعالیت ربات‌های جاسوس پاکسازی شدند!</p>

        <table class="overlay-stats-table">
          <tr>
            <td>تجربه دریافتی (XP)</td>
            <td class="text-neon-green" style="text-align: left; font-weight: 800;">+${this.localScore} XP</td>
          </tr>
          <tr>
            <td>بزرگ‌ترین کمبو زنجیره‌ای</td>
            <td class="text-neon-yellow" style="text-align: left;">${this.maxComboInSession}x</td>
          </tr>
          <tr>
            <td>دستاورد قفل‌گشایی شده</td>
            <td style="text-align: left; color: var(--success);">تکمیل مبارزه سایبری دیتاسنتر 💎</td>
          </tr>
        </table>

        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="victory-btn-again">🔄 بازی مجدد</button>
          <button class="btn-overlay-action btn-cancel" id="victory-btn-lobby">🚪 بازگشت به لابی</button>
        </div>
      </div>
    `;

    this.overlayEl
      .querySelector("#victory-btn-again")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionRestartImmediately();
      });
    this.overlayEl
      .querySelector("#victory-btn-lobby")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        this.actionExitToLobby();
      });
  }

  // =========================================================================
  //                         GAME CONTROL PANEL METHODS
  // =========================================================================

  actionStartGame() {
    if (
      this.gameState !== "MENU" &&
      this.gameState !== "GAME_OVER" &&
      this.gameState !== "VICTORY"
    )
      return;
    this.startCountdown();
  }

  actionTogglePause() {
    if (this.gameState === "PLAYING") {
      this.freezeTimersAndTargets();
      this.setState("PAUSED");
    } else if (this.gameState === "PAUSED") {
      this.resumeTimersAndTargets();
      this.setState("PLAYING");
    }
  }

  actionRequestRestart() {
    const backupState = this.gameState;

    // Freeze playing features if in-match
    if (this.gameState === "PLAYING") {
      this.freezeTimersAndTargets();
    }

    // Spawn confirmation inner box
    const confirmOverlay = document.createElement("div");
    confirmOverlay.className = "confirmation-suboverlay";
    confirmOverlay.innerHTML = `
      <div class="overlay-card" style="border-color: var(--secondary); max-width: 400px;">
        <div class="overlay-icon">🔄</div>
        <h3 class="overlay-title">تایید بازی مجدد</h3>
        <p class="overlay-desc">آیا از شروع مجدد بازی مطمئن هستید؟ امتیاز و کمبوی فعلی ریست خواهند شد!</p>
        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="confirm-restart-yes">بله، شروع از ابتدا</button>
          <button class="btn-overlay-action btn-cancel" id="confirm-restart-no">خیر، ادامه بازی</button>
        </div>
      </div>
    `;
    this.container
      .querySelector("#whac-wrapper-element")
      .appendChild(confirmOverlay);

    confirmOverlay
      .querySelector("#confirm-restart-yes")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        this.actionRestartImmediately();
      });

    confirmOverlay
      .querySelector("#confirm-restart-no")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        if (backupState === "PLAYING") {
          this.resumeTimersAndTargets();
          this.setState("PLAYING");
        }
      });
  }

  actionRequestExit() {
    const backupState = this.gameState;

    // Freeze processes
    if (this.gameState === "PLAYING") {
      this.freezeTimersAndTargets();
    }

    const confirmOverlay = document.createElement("div");
    confirmOverlay.className = "confirmation-suboverlay";
    confirmOverlay.innerHTML = `
      <div class="overlay-card" style="border-color: #f87171; max-width: 400px;">
        <div class="overlay-icon">🚪</div>
        <h3 class="overlay-title">خروج به لابی</h3>
        <p class="overlay-desc">آیا می‌خواهید از بازی خارج شوید؟ رکوردهای این دست ذخیره نخواهند شد.</p>
        <div class="overlay-actions">
          <button class="btn-overlay-action btn-confirm" id="confirm-exit-yes" style="background: #ef4444; box-shadow: 0 4px 10px rgba(239, 68, 68, 0.45);">خروج قطعی</button>
          <button class="btn-overlay-action btn-cancel" id="confirm-exit-no">ادامه نبرد سایبری</button>
        </div>
      </div>
    `;
    this.container
      .querySelector("#whac-wrapper-element")
      .appendChild(confirmOverlay);

    confirmOverlay
      .querySelector("#confirm-exit-yes")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        this.actionExitToLobby();
      });

    confirmOverlay
      .querySelector("#confirm-exit-no")
      .addEventListener("click", () => {
        sfx.playButtonClick();
        confirmOverlay.remove();
        if (backupState === "PLAYING") {
          this.resumeTimersAndTargets();
          this.setState("PLAYING");
        }
      });
  }

  actionRestartImmediately() {
    this.clearAllActiveTimers();
    this.occupiedHoles.clear();
    this.targets.forEach((t) =>
      t.classList.remove(
        "up",
        "hit",
        "target-normal",
        "target-golden",
        "target-bomb",
        "target-score-boost",
        "target-time-freeze",
      ),
    );

    // Clean powers
    this.doubleScoreActive = false;
    this.timeFreezeActive = false;
    this.powerupBoxEl.style.display = "none";

    this.localScore = 0;
    this.activeCombo = 0;
    this.maxComboInSession = 0;
    this.timer = 30;

    this.scoreValEl.textContent = "0";
    this.timerValEl.textContent = "30s";
    this.comboBoxEl.style.visibility = "hidden";

    this.startCountdown();
  }

  actionExitToLobby() {
    this.clearAllActiveTimers();
    // Use click interface for return back button
    const backBtn = document.getElementById("back-lobby-btn");
    if (backBtn) backBtn.click();
  }

  // =========================================================================
  //                       COUNTDOWN & TIMING METHODS
  // =========================================================================

  startCountdown() {
    this.setState("COUNTDOWN");
    this.countdownOverlayEl.style.display = "flex";
    this.countdownNumEl.textContent = "3";
    sfx.playCountdown();

    let count = 3;
    const interval = setInterval(() => {
      count--;
      if (count === 3) {
        this.countdownNumEl.textContent = "3";
        sfx.playCountdown();
      } else if (count === 2) {
        this.countdownNumEl.textContent = "2";
        sfx.playCountdown();
      } else if (count === 1) {
        this.countdownNumEl.textContent = "1";
        sfx.playCountdown();
      } else if (count === 0) {
        this.countdownNumEl.textContent = "شروع!";
        this.countdownNumEl.style.color = "var(--success)";
        sfx.playAchievementUnlock(); // energetic start chime
      } else {
        clearInterval(interval);
        this.countdownOverlayEl.style.display = "none";
        this.countdownNumEl.style.color = "var(--primary)";
        // Start playing!
        this.gameState = "PLAYING";
        this.setState("PLAYING");
        this.beginMatchTimer();
      }
    }, 850);
  }

  beginMatchTimer() {
    this.clearAllActiveTimers();

    this.gameIntervalId = setInterval(() => {
      if (this.gameState !== "PLAYING") return;

      // Decrement if Time Freeze is not actively locking countdown
      if (!this.timeFreezeActive) {
        this.timer--;
        this.timerValEl.textContent = `${this.timer}s`;

        if (this.timer <= 10 && this.timer > 0) {
          sfx.playCountdown(); // countdown warning chimings
        }

        if (this.timer <= 0) {
          this.terminateMatch();
        }
      }
    }, 1000);

    // Initial triggers of robot spawning loop
    this.tickSpawning();
  }

  /**
   * Safe spawning cycle looping.
   */
  tickSpawning() {
    if (this.gameState !== "PLAYING") return;

    let delay = Math.random() * 300 + 400; // standard medium
    if (this.difficulty === "easy") {
      delay = Math.random() * 450 + 750;
    } else if (this.difficulty === "hard") {
      delay = Math.random() * 200 + 200;
    }

    // Slow down spawning if frozen
    if (this.timeFreezeActive) {
      delay *= 2;
    }

    const t = setTimeout(() => {
      if (this.gameState === "PLAYING") {
        this.spawnSingleCyberTarget();
      }
      this.tickSpawning();
    }, delay);

    this.spawnTimeouts.push(t);
  }

  /**
   * Spawns multiple types of cybersecurity enemies and powerups
   */
  spawnSingleCyberTarget() {
    if (this.gameState !== "PLAYING") return;

    const vacantList = [];
    for (let i = 0; i < 9; i++) {
      if (!this.occupiedHoles.has(i)) vacantList.push(i);
    }

    if (vacantList.length === 0) return;

    // Select random vacant hole
    const holeIndex = vacantList[Math.floor(Math.random() * vacantList.length)];
    this.occupiedHoles.add(holeIndex);

    const target = this.targets[holeIndex];
    const details = target.querySelector(".cyber-details");
    const fuse = target.querySelector(".cyber-fuse");
    const spark = target.querySelector(".cyber-fuse-spark");

    // Choose target type probabilities
    // Standard: 50% Normal Alien, 20% Robot, 12% Bomb, 10% Boss, 4% Score Boost Power, 4% Time Freeze Power
    const roll = Math.random() * 100;
    let type = "normal";

    target.className = "whac-target"; // reset classes
    fuse.style.display = "none";
    spark.style.display = "none";

    if (roll < 45) {
      type = "normal";
      target.classList.add("target-normal");
      details.innerHTML = "👾 نفوذی معمولی";
    } else if (roll < 70) {
      type = "robot";
      target.classList.add("target-golden"); // shares asset visual wrapper
      details.innerHTML = "🤖 ربات مخرب";
    } else if (roll < 82) {
      type = "bomb";
      target.classList.add("target-bomb");
      details.innerHTML = "💣 بمب امنیتی";
      fuse.style.display = "block";
      spark.style.display = "block";
    } else if (roll < 92) {
      type = "boss";
      target.classList.add("target-normal"); // alternate boss styles later
      target.style.filter = "hue-rotate(90deg)"; // neon green/purple shade swap
      details.innerHTML = "💀 هسته کینه‌توز [BOSS]";
    } else if (roll < 96) {
      type = "power_score";
      target.classList.add("target-golden");
      target.style.filter = "hue-rotate(240deg)"; // bright cyan/green shift
      details.innerHTML = "⚡ امتیاز دوبل";
    } else {
      type = "power_freeze";
      target.classList.add("target-golden");
      target.style.filter = "hue-rotate(180deg)"; // freezing neon sky blue shift
      details.innerHTML = "❄️ انجماد زمان";
    }

    target.dataset.type = type;
    target.dataset.hit = "false";
    target.classList.add("up");

    // Float persistence timings
    let duration = 1500;
    if (type === "robot") duration = 1000;
    if (type === "boss") duration = 800; // Boss disappears extremely fast
    if (type === "power_score" || type === "power_freeze") duration = 1100;

    // Difficulty scaling factor
    if (this.difficulty === "easy") duration *= 1.4;
    else if (this.difficulty === "hard") duration *= 0.7;

    // Double duration if frozen
    if (this.timeFreezeActive) {
      duration *= 2.5;
    }

    const t = setTimeout(() => {
      // Clean target filters if it was never clicked
      if (target.style.filter) target.style.filter = "";

      if (target.classList.contains("up") && target.dataset.hit === "false") {
        target.classList.remove("up");

        // Breaking escape condition: letting active robots or boss escape resets / breaks the combo!
        if (type === "normal" || type === "robot" || type === "boss") {
          this.breakCombo();
        }

        setTimeout(() => {
          this.occupiedHoles.delete(holeIndex);
        }, 220);
      } else {
        this.occupiedHoles.delete(holeIndex);
      }
    }, duration);

    this.spawnTimeouts.push(t);
  }

  // =========================================================================
  //                           MATCHPLAY INTERACTION HANDLERS
  // =========================================================================

  handleHit(index, e) {
    if (this.gameState !== "PLAYING") return;

    const target = this.targets[index];
    if (!target.classList.contains("up") || target.dataset.hit === "true")
      return;

    target.dataset.hit = "true";
    target.classList.add("hit");
    target.classList.remove("up");

    // Clear filter styling shifts
    if (target.style.filter) target.style.filter = "";

    const type = target.dataset.type;
    let baseScore = 0;
    let label = "";
    let labelClass = "plus";

    // 1. Process score addition and trigger unique SFX
    if (type === "normal") {
      baseScore = 10;
      sfx.playHit();
      this.incrementCombo();
      this.trackCumulativeKill();
    } else if (type === "robot") {
      baseScore = 20;
      sfx.playHit();
      this.incrementCombo();
      this.trackCumulativeKill();
    } else if (type === "boss") {
      baseScore = 50;
      sfx.playMatch(); // bigger smash chime
      this.incrementCombo();
      this.trackCumulativeKill();
    } else if (type === "bomb") {
      baseScore = -20;
      sfx.playExplosion();
      this.breakCombo();

      // Cyber workspace shake layout
      this.workspaceEl.classList.remove("shake");
      void this.workspaceEl.offsetWidth;
      this.workspaceEl.classList.add("shake");
    } else if (type === "power_score") {
      sfx.playRewardClaimed();
      this.activateScoreBoost();
      this.createFloatingText(
        "امتیاز دوبل فعال شد! ⚡",
        "golden",
        e.clientX || e.touches[0].clientX,
        e.clientY || e.touches[0].clientY,
      );
    } else if (type === "power_freeze") {
      sfx.playAchievementUnlock();
      this.activateTimeFreeze();
      this.createFloatingText(
        "زمان منجمد شد! ❄️",
        "golden",
        e.clientX || e.touches[0].clientX,
        e.clientY || e.touches[0].clientY,
      );
    }

    // Calculate actual score with multipliers
    if (baseScore !== 0) {
      let finalDiff = Math.round(baseScore * this.difficultyMultiplier);

      // Apply active power-up score boost (2x)
      if (this.doubleScoreActive && finalDiff > 0) {
        finalDiff *= 2;
      }

      // Apply combo multiplier
      // Combo 5-9: 1.5x score, Combo 10+: 2x score
      if (finalDiff > 0) {
        if (this.activeCombo >= 10) {
          finalDiff *= 2;
        } else if (this.activeCombo >= 5) {
          finalDiff = Math.round(finalDiff * 1.5);
        }
      }

      this.localScore += finalDiff;
      if (this.localScore < 0) this.localScore = 0;

      this.scoreValEl.textContent = this.localScore;

      // Persist directly to ScoreManager database
      this.scoreManager.addScore(finalDiff);
      this.onScoreUpdate();

      // Show floating text
      const x =
        e.clientX ||
        (e.touches && e.touches[i]
          ? e.touches[0].clientX
          : window.innerWidth / 2);
      const y =
        e.clientY ||
        (e.touches && e.touches[i]
          ? e.touches[0].clientY
          : window.innerHeight / 2);

      if (finalDiff >= 0) {
        label = `+${finalDiff}`;
        labelClass = type === "boss" ? "golden" : "plus";
      } else {
        label = `${finalDiff}`;
        labelClass = "minus";
      }
      this.createFloatingText(label, labelClass, x, y);
    }

    setTimeout(() => {
      target.classList.remove("hit");
      this.occupiedHoles.delete(index);
    }, 200);
  }

  // =========================================================================
  //                         COMBO & REWARDS MODULE
  // =========================================================================

  incrementCombo() {
    this.activeCombo++;
    if (this.activeCombo > this.maxComboInSession) {
      this.maxComboInSession = this.activeCombo;
    }

    this.comboBoxEl.style.visibility = "visible";
    this.comboValEl.textContent = `Combo x${this.activeCombo}`;

    // Unlock Combo Master achievement at x10 combo
    if (this.activeCombo >= 10 && !this.scoreManager.achievements.comboMaster) {
      this.scoreManager.achievements.comboMaster = true;
      this.scoreManager.saveToLocalStorage();
      sfx.playLevelUp();
      this.createFloatingText(
        "دست‌آورد استاد کمبو باز شد! 🔥",
        "golden",
        window.innerWidth / 2,
        window.innerHeight / 3,
      );
    }
  }

  breakCombo() {
    if (this.activeCombo > 0) {
      this.activeCombo = 0;
      this.comboValEl.textContent = "Combo x0";
      this.comboBoxEl.style.visibility = "hidden";
      this.createFloatingText(
        "کمبو شکست! ❌",
        "minus",
        window.innerWidth / 2,
        window.innerHeight / 2,
      );
    }
  }

  trackCumulativeKill() {
    // Cumulative kills tracking
    const currKills = parseInt(
      localStorage.getItem("game_center_whac_total_kills") || "0",
      10,
    );
    const newKills = currKills + 1;
    localStorage.setItem("game_center_whac_total_kills", newKills.toString());

    if (newKills >= 100 && !this.scoreManager.achievements.cyberHunter) {
      this.scoreManager.achievements.cyberHunter = true;
      this.scoreManager.saveToLocalStorage();
      sfx.playLevelUp();
      this.createFloatingText(
        "دست‌آورد شکارچی سایبری باز شد! 👾",
        "golden",
        window.innerWidth / 2,
        window.innerHeight / 3,
      );
    }
  }

  activateScoreBoost() {
    this.doubleScoreActive = true;
    this.powerupBoxEl.style.display = "block";
    this.powerupTextEl.textContent = "⚡ امتیاز ۲x";

    clearTimeout(this.doubleScoreTimeout);
    this.doubleScoreTimeout = setTimeout(() => {
      this.doubleScoreActive = false;
      this.powerupBoxEl.style.display = "none";
    }, 10000); // 10 seconds duration
  }

  activateTimeFreeze() {
    this.timeFreezeActive = true;
    this.powerupBoxEl.style.display = "block";
    this.powerupTextEl.textContent = "❄️ زمان منجمد";

    // Add blue workspace tint class or styling
    this.container.querySelector("#whac-interactive-grid").style.boxShadow =
      "inset 0 0 25px rgba(0,229,255,0.4)";

    clearTimeout(this.timeFreezeTimeout);
    this.timeFreezeTimeout = setTimeout(() => {
      this.timeFreezeActive = false;
      this.powerupBoxEl.style.display = "none";
      this.container.querySelector("#whac-interactive-grid").style.boxShadow =
        "";
    }, 5000); // 5 seconds duration
  }

  // =========================================================================
  //                       HELPERS & FREEZE RECOVERY
  // =========================================================================

  createFloatingText(text, className, x, y) {
    const el = document.createElement("div");
    el.className = `floating-score ${className}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.zIndex = "500";
    document.body.appendChild(el);

    setTimeout(() => {
      el.remove();
    }, 850);
  }

  freezeTimersAndTargets() {
    // Freeze intervals
    clearInterval(this.gameIntervalId);
    this.spawnTimeouts.forEach((t) => clearTimeout(t));
    this.spawnTimeouts = [];

    // Make target divs non-clickable
    this.workspaceEl.style.pointerEvents = "none";
  }

  resumeTimersAndTargets() {
    this.workspaceEl.style.pointerEvents = "auto";
    this.beginMatchTimer();
  }

  clearAllActiveTimers() {
    clearInterval(this.gameIntervalId);
    this.spawnTimeouts.forEach((t) => clearTimeout(t));
    this.spawnTimeouts = [];

    clearTimeout(this.doubleScoreTimeout);
    clearTimeout(this.timeFreezeTimeout);
  }

  terminateMatch() {
    this.clearAllActiveTimers();
    this.occupiedHoles.clear();
    this.workspaceEl.classList.remove("active-game-board-blur");
    this.targets.forEach((t) => t.classList.remove("up", "hit"));

    // Success if local score is >= 150 points
    const isSuccess = this.localScore >= 150;

    if (isSuccess) {
      sfx.playWhacVictory();
      this.setState("VICTORY");
    } else {
      sfx.playGameOver();
      this.setState("GAME_OVER");
    }

    // Auto rewards checks
    const rewardFound = this.scoreManager.checkNewRewards();

    // Trigger ScoreManager historical updates
    const event = new CustomEvent("gameFinished", {
      detail: {
        gameName: "Cyber Whac-A-Mole",
        scoreEarned: this.localScore,
        success: isSuccess,
        reward: rewardFound,
      },
    });
    window.dispatchEvent(event);
  }

  // =========================================================================
  //                  KEYBOARD TELEMETRY ROUTING OVERRIDES
  // =========================================================================

  onSpacePressed() {
    this.actionTogglePause();
  }

  onRPressed() {
    this.actionRequestRestart();
  }

  onEscPressed() {
    this.actionRequestExit();
  }
}

// ===== app.js =====
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */


class App {
  constructor() {
    // خواندن ایمیل کاربر لاگین‌شده برای per-user score
    const _lu = (() => { try { return JSON.parse(localStorage.getItem('currentUser')); } catch(e) { return null; } })();
    const _email = (_lu && _lu.email) ? _lu.email : '';
    this.scoreManager = new ScoreManager(_email);
    this.activeGameInstance = null;
    this.activeGameId = null;

    // Supported avatar cycles
    this.avatars = [
      { id: 'fox', emoji: '🦊' },
      { id: 'robo', emoji: '👾' },
      { id: 'reaper', emoji: '💀' },
      { id: 'neko', emoji: '🐱' },
      { id: 'dragon', emoji: '🐲' },
      { id: 'turbo', emoji: '⚡' }
    ];

    this.initElements();
    this.bindEvents();
    this.bindSoundEvents();
    this.bindDifficultyPickers();
    // اگه کاربر به level کافی رسیده، کوپون‌هاش رو ثبت کن
    this.scoreManager.checkNewRewards();
    this.initDashboard();
  }

  /**
   * Caches critical DOM references including statistical counters and bento models
   */
  initElements() {
    // Views
    this.lobbyView = document.getElementById('lobby-view');
    this.arcadeView = document.getElementById('arcade-view');

    // Dashboard HUD Stats
    this.totalScoreEl = document.getElementById('total-score-display');
    this.currentRankEl = document.getElementById('current-rank-display');
    this.xpProgFill = document.getElementById('xp-progress-fill');
    this.xpMinEl = document.getElementById('xp-min-val');
    this.xpMaxEl = document.getElementById('xp-max-val');
    this.xpNextRankEl = document.getElementById('xp-next-rank-label');

    // Level & XP precise indicators
    this.hudLevelText = document.getElementById('hud-level-text');
    this.levelXpDisplay = document.getElementById('level-xp-display');
    this.levelXpNeeded = document.getElementById('level-xp-needed');
    this.totalXpDisplay = document.getElementById('total-xp-display');

    // Profile extra indicators
    this.profileLevelEl = document.getElementById('profile-level');
    this.profileTotalXpEl = document.getElementById('profile-total-xp');
    this.profileHighestLevelEl = document.getElementById('profile-highest-level');
    this.profileAvgScoreEl = document.getElementById('profile-avg-score');

    // Level Modal Up
    this.levelModalContainer = document.getElementById('level-modal-container');
    this.levelModalNum = document.getElementById('level-modal-num');
    this.levelModalDismiss = document.getElementById('level-modal-dismiss-btn');

    // Volume controllers
    this.volMaster = document.getElementById('volume-master');
    this.volMusic = document.getElementById('volume-music');
    this.volEffects = document.getElementById('volume-effects');
    this.btnMute = document.getElementById('btn-sound-mute');
    this.valMaster = document.getElementById('val-master');
    this.valMusic = document.getElementById('val-music');
    this.valEffects = document.getElementById('val-effects');
    this.muteIconSym = document.getElementById('mute-icon-sym');
    this.muteTextStr = document.getElementById('mute-text-str');

    // Circular progress gauge
    this.cirProgressFill = document.getElementById('cir-progress-fill');
    this.cirRankBadge = document.getElementById('cir-rank-badge');

    // Player profile inputs and interactive details
    this.profileNameInput = document.getElementById('username-input-field');
    this.profileTierDisplay = document.getElementById('profile-tier-display');
    this.avatarDisplayEmoji = document.getElementById('avatar-display-emoji');
    this.avatarCycleBtn = document.getElementById('avatar-cycle-btn');
    this.profileGamesCount = document.getElementById('profile-games-count');
    this.profileBestRecord = document.getElementById('profile-best-record');

    // Level Tier Grid Trackers
    this.rankTierRecruit = document.getElementById('rank-tier-recruit');
    this.rankTierBronze = document.getElementById('rank-tier-bronze');
    this.rankTierSilver = document.getElementById('rank-tier-silver');
    this.rankTierLegendary = document.getElementById('rank-tier-legendary');

    this.tierStatusRecruit = document.getElementById('tier-status-recruit');
    this.tierStatusBronze = document.getElementById('tier-status-bronze');
    this.tierStatusSilver = document.getElementById('tier-status-silver');
    this.tierStatusLegendary = document.getElementById('tier-status-legendary');

    // Daily Challenges widgets
    this.dailyWhacFill = document.getElementById('daily-whac-fill');
    this.dailyWhacText = document.getElementById('daily-whac-text');
    this.dailyMinesFill = document.getElementById('daily-mines-fill');
    this.dailyMinesText = document.getElementById('daily-mines-text');
    this.dailyMemoryFill = document.getElementById('daily-memory-fill');
    this.dailyMemoryText = document.getElementById('daily-memory-text');

    // Achievements cards
    this.achBadgeFirst = document.getElementById('ach-badge-first');
    this.achLblFirst = document.getElementById('ach-lbl-first');
    this.achBadgeSpeed = document.getElementById('ach-badge-speed');
    this.achLblSpeed = document.getElementById('ach-lbl-speed');
    this.achBadgeMines = document.getElementById('ach-badge-mines');
    this.achLblMines = document.getElementById('ach-lbl-mines');
    this.achBadgeMemory = document.getElementById('ach-badge-memory');
    this.achLblMemory = document.getElementById('ach-lbl-memory');
    this.achBadgeHunter = document.getElementById('ach-badge-hunter');
    this.achLblHunter = document.getElementById('ach-lbl-hunter');
    this.achBadgeCombo = document.getElementById('ach-badge-combo');
    this.achLblCombo = document.getElementById('ach-lbl-combo');

    // Detailed Stats dashboard
    this.statsTotalGames = document.getElementById('stats-total-games');
    this.statsBestScore = document.getElementById('stats-best-score');
    this.statsAvgScore = document.getElementById('stats-avg-score');
    this.statsWhacHigh = document.getElementById('stats-whac-high');
    this.statsMinesHigh = document.getElementById('stats-mines-high');
    this.statsMemoryHigh = document.getElementById('stats-memory-high');
    this.resetStatsBtn = document.getElementById('reset-stats-btn');

    // Rewards Tickets
    this.bronzeTicket = document.getElementById('ticket-bronze');
    this.silverTicket = document.getElementById('ticket-silver');
    this.goldTicket = document.getElementById('ticket-gold');
    this.legendTicket = document.getElementById('ticket-legend');

    // Arcade shell elements
    this.backLobbyBtn = document.getElementById('back-lobby-btn');
    this.arcadeGameTitle = document.getElementById('arcade-game-title');
    this.arcadeGameContainer = document.getElementById('arcade-game-container');

    // Gifting Glowing Claim Modal
    this.modalContainer = document.getElementById('glowing-modal-container');
    this.modal = document.getElementById('glowing-modal');
    this.modalConfetti = document.getElementById('modal-confetti');
    this.modalTitle = document.getElementById('modal-title');
    this.modalDesc = document.getElementById('modal-desc');
    this.modalCouponCode = document.getElementById('modal-coupon-code');
    this.modalCouponBtn = document.getElementById('modal-coupon-btn');
    this.modalDismissBtn = document.getElementById('modal-dismiss-btn');
  }

  /**
   * Binds user events and interactive listeners
   */
  bindEvents() {
    // Game Launcher buttons
    document.querySelectorAll('[data-launch-game]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        sfx.playButtonClick();
        const gameId = btn.getAttribute('data-launch-game');
        this.launchGame(gameId);
      });
    });

    // Exit Game button
    this.backLobbyBtn.addEventListener('click', () => {
      sfx.playButtonClick();
      this.closeGameAndReturnToLobby();
    });

    // Custom finished broadcast listener
    window.addEventListener('gameFinished', (e) => {
      const detail = e.detail;
      this.handleGameFinished(detail);
    });

    // Copy actions in unlocked dashboard tickets
    document.querySelectorAll('.ticket-copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.playButtonClick();
        const isLocked = btn.classList.contains('locked-btn');
        if (isLocked) return;
        const code = btn.getAttribute('data-code');
        this.copyToClipboard(code);
      });
    });

    // Avatar cyclist triggering
    if (this.avatarCycleBtn) {
      this.avatarCycleBtn.addEventListener('click', () => {
        sfx.playButtonClick();
        this.cycleAvatar();
      });
    }

    // Changing Name Action
    if (this.profileNameInput) {
      this.profileNameInput.addEventListener('change', () => {
        this.saveUserProfile();
      });
      this.profileNameInput.addEventListener('blur', () => {
        this.saveUserProfile();
      });
    }

    // Reset combat statistics records
    if (this.resetStatsBtn) {
      this.resetStatsBtn.addEventListener('click', () => {
        sfx.playButtonClick();
        if (confirm('آیا مطمئن هستید که می‌خواهید تمام امتیازات، آمارها، کدهای تخفیف و رکوردهای جنگی خود را بازنشانی کنید؟')) {
          this.scoreManager.reset();
          this.initDashboard();
          this.showToast('پایگاه داده رکوردهای جنگی با موفقیت بازنشانی شد! 🔄');
        }
      });
    }

    // Modal Copy button
    this.modalCouponBtn.addEventListener('click', () => {
      sfx.playButtonClick();
      const code = this.modalCouponCode.textContent;
      this.copyToClipboard(code);
    });

    // Modal Dismiss
    this.modalDismissBtn.addEventListener('click', () => {
      sfx.playButtonClick();
      this.modalContainer.classList.remove('visible');
    });

    // Level-up Modal Dismiss
    if (this.levelModalDismiss) {
      this.levelModalDismiss.addEventListener('click', () => {
        sfx.playButtonClick();
        if (this.levelModalContainer) {
          this.levelModalContainer.classList.remove('visible');
        }
      });
    }

    // Universal Keyboard Shortcuts: Space (Pause/Resume), R (Restart), Escape (Exit)
    window.addEventListener('keydown', (e) => {
      if (!this.activeGameInstance) return;

      // Ignore shortcuts if the user is typing in the profile name field
      if (document.activeElement && document.activeElement.id === 'username-input-field') {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (typeof this.activeGameInstance.onSpacePressed === 'function') {
          this.activeGameInstance.onSpacePressed();
        }
      } else if (e.key === 'r' || e.key === 'R' || e.key === 'ق') {
        e.preventDefault();
        if (typeof this.activeGameInstance.onRPressed === 'function') {
          this.activeGameInstance.onRPressed();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (typeof this.activeGameInstance.onEscPressed === 'function') {
          this.activeGameInstance.onEscPressed();
        }
      }
    });

    // Toggle floating sound settings popover
    const soundTrigger = document.getElementById('floating-sound-trigger');
    const soundPopover = document.getElementById('floating-sound-popover');
    if (soundTrigger && soundPopover) {
      soundTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        soundPopover.classList.toggle('visible');
        sfx.playButtonClick();
      });
      document.addEventListener('click', (e) => {
        if (!soundPopover.contains(e.target) && e.target !== soundTrigger) {
          soundPopover.classList.remove('visible');
        }
      });
    }
  }

  bindSoundEvents() {
    if (!this.volMaster) return;

    // Load initial sliders values from sfx
    this.volMaster.value = sfx.masterVolume;
    this.volMusic.value = sfx.musicVolume;
    this.volEffects.value = sfx.effectsVolume;

    this.valMaster.textContent = `${Math.round(sfx.masterVolume * 100)}%`;
    this.valMusic.textContent = `${Math.round(sfx.musicVolume * 100)}%`;
    this.valEffects.textContent = `${Math.round(sfx.effectsVolume * 100)}%`;

    const updateMuteButtonUI = () => {
      if (sfx.isMuted) {
        this.btnMute.style.background = 'rgba(255, 0, 110, 0.25)';
        this.btnMute.style.borderColor = 'var(--secondary)';
        this.muteIconSym.textContent = '🔇';
        this.muteTextStr.textContent = 'صدا قطع است';
      } else {
        this.btnMute.style.background = 'rgba(255, 0, 110, 0.1)';
        this.btnMute.style.borderColor = 'rgba(255, 0, 110, 0.25)';
        this.muteIconSym.textContent = '🔊';
        this.muteTextStr.textContent = 'قطع افکت‌ها و موسیقی';
      }
    };
    updateMuteButtonUI();

    // Volume Sliders Input
    this.volMaster.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      sfx.setMasterVolume(val);
      this.valMaster.textContent = `${Math.round(val * 100)}%`;
    });

    this.volMusic.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      sfx.setMusicVolume(val);
      this.valMusic.textContent = `${Math.round(val * 100)}%`;
    });

    this.volEffects.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      sfx.setEffectsVolume(val);
      this.valEffects.textContent = `${Math.round(val * 100)}%`;
    });

    // Mute button click
    this.btnMute.addEventListener('click', () => {
      sfx.toggleMute();
      sfx.playButtonClick();
      updateMuteButtonUI();
    });

    // Trigger audio context on click
    document.addEventListener('click', () => {
      sfx.initContext();
    }, { once: true });
  }

  showLevelUpModal(newLevel) {
    if (this.levelModalNum) {
      this.levelModalNum.textContent = `Level ${newLevel}`;
    }
    if (this.levelModalContainer) {
      this.levelModalContainer.classList.add('visible');
    }
    sfx.playLevelUp();
  }

  /**
   * Cylcles the avatars array on click and updates visuals with CSS feedback
   */
  cycleAvatar() {
    const currentId = this.scoreManager.avatarId;
    let currentIndex = this.avatars.findIndex(av => av.id === currentId);
    if (currentIndex === -1) currentIndex = 0;

    const nextIndex = (currentIndex + 1) % this.avatars.length;
    const nextAvatar = this.avatars[nextIndex];

    this.scoreManager.updateProfile(this.scoreManager.userName, nextAvatar.id);
    
    // Animate display cycle
    if (this.avatarDisplayEmoji) {
      this.avatarDisplayEmoji.textContent = nextAvatar.emoji;
      this.avatarDisplayEmoji.classList.remove('pop-anim');
      void this.avatarDisplayEmoji.offsetWidth; // Trigger reflow for animation restart
      this.avatarDisplayEmoji.classList.add('pop-anim');
    }

    this.showToast(`آواتار جنگی شما با موفقیت تغییر کرد! 🎉`);
  }

  /**
   * Persists editable username changes to localStorage
   */
  saveUserProfile() {
    const freshName = this.profileNameInput.value;
    this.scoreManager.updateProfile(freshName, this.scoreManager.avatarId);
  }

  /**
   * Synchronises current total score changes onto UI gauges, progress panels,
   * detailed metrics, achievements and timelines.
   */
  initDashboard() {
    const total = this.scoreManager.getTotalScore();
    const rank = this.scoreManager.getRank();
    const nextRankInfo = this.scoreManager.getNextRankInfo();

    // XP Gauge Details
    if (this.hudLevelText) this.hudLevelText.textContent = `⭐ LEVEL ${nextRankInfo.level}`;
    if (this.levelXpDisplay) this.levelXpDisplay.textContent = Math.round(nextRankInfo.xpInLevel);
    if (this.levelXpNeeded) this.levelXpNeeded.textContent = nextRankInfo.neededForNext === 0 ? 'MAX' : nextRankInfo.neededForNext;
    if (this.totalXpDisplay) this.totalXpDisplay.textContent = `مجموع تجربه: ${total.toLocaleString('fa-IR')} XP`;

    // Set textual scoreboard counters
    if (this.totalScoreEl) this.totalScoreEl.textContent = total;
    if (this.currentRankEl) this.currentRankEl.textContent = rank;

    // Set XP Level gauges
    if (this.xpProgFill) this.xpProgFill.style.width = `${nextRankInfo.progress}%`;
    if (this.xpMinEl) this.xpMinEl.textContent = '0';
    if (this.xpMaxEl) this.xpMaxEl.textContent = nextRankInfo.neededForNext === 0 ? 'MAX' : nextRankInfo.neededForNext;
    if (this.xpNextRankEl) this.xpNextRankEl.textContent = nextRankInfo.nextRank;

    // Circular progress stroke calculation
    if (this.cirProgressFill) {
      const radius = 45;
      const circumference = 2 * Math.PI * radius;
      this.cirProgressFill.style.strokeDasharray = `${circumference}`;
      const offset = circumference - (nextRankInfo.progress / 100) * circumference;
      this.cirProgressFill.style.strokeDashoffset = `${offset}`;
    }

    // Rank badge selection inside circular container
    if (this.cirRankBadge) {
      if (nextRankInfo.level >= 8) this.cirRankBadge.textContent = '👑';
      else if (nextRankInfo.level >= 5) this.cirRankBadge.textContent = '🥈';
      else if (nextRankInfo.level >= 3) this.cirRankBadge.textContent = '🥉';
      else this.cirRankBadge.textContent = '🎮';
    }

    // Synchronize User Profile stats card (Section 2)
    if (this.profileNameInput) this.profileNameInput.value = this.scoreManager.userName;
    if (this.profileTierDisplay) this.profileTierDisplay.textContent = rank;
    if (this.avatarDisplayEmoji) {
      const activeAv = this.avatars.find(av => av.id === this.scoreManager.avatarId) || this.avatars[0];
      this.avatarDisplayEmoji.textContent = activeAv.emoji;
    }

    // Load explicit profile indicators
    if (this.profileLevelEl) this.profileLevelEl.textContent = `Level ${nextRankInfo.level}`;
    if (this.profileTotalXpEl) this.profileTotalXpEl.textContent = `${total.toLocaleString('fa-IR')} XP`;
    
    // Highest level reached (retrieve highest from historical)
    let highestLvl = parseInt(localStorage.getItem('game_center_highest_level') || '1', 10);
    if (nextRankInfo.level > highestLvl) {
      highestLvl = nextRankInfo.level;
      localStorage.setItem('game_center_highest_level', highestLvl.toString());
    }
    if (this.profileHighestLevelEl) this.profileHighestLevelEl.textContent = `Level ${highestLvl}`;
    if (this.profileGamesCount) this.profileGamesCount.textContent = this.scoreManager.totalGamesPlayed.toLocaleString('fa-IR');
    if (this.profileBestRecord) this.profileBestRecord.textContent = `${this.scoreManager.bestScore.toLocaleString('fa-IR')} XP`;
    if (this.profileAvgScoreEl) this.profileAvgScoreEl.textContent = `${this.scoreManager.getAverageScore().toLocaleString('fa-IR')} XP`;

    // Timeline steps visualization (Section 3)
    this.updateTimelineTracks(total);

    // Daily contracts updating (Section 5)
    this.updateDailyContracts();

    // Achievements badges status synchronizing (Section 6)
    this.updateAchievementsModule();

    // Statistics database update (Section 8)
    this.updateTacticalDatabase();

    // Refresh rewards display cabinet of tickets
    this.refreshRewardsCabinet(total);
  }

  /**
   * Evaluates active level tier cards in Section 3
   */
  updateTimelineTracks(totalScore) {
    if (!this.rankTierRecruit) return;

    // Level 1-2: Always active
    this.rankTierRecruit.classList.add('active-tier');
    if (this.tierStatusRecruit) this.tierStatusRecruit.innerHTML = 'فعال ●';

    // Level 3-4 (Bronze): active at 1000+ XP
    if (this.rankTierBronze) {
      if (totalScore >= 1000) {
        this.rankTierBronze.classList.add('active-tier');
        if (this.tierStatusBronze) this.tierStatusBronze.innerHTML = 'فعال ●';
      } else {
        this.rankTierBronze.classList.remove('active-tier');
        if (this.tierStatusBronze) this.tierStatusBronze.innerHTML = 'قفل 🔒';
      }
    }

    // Level 5-7 (Silver): active at 3500+ XP
    if (this.rankTierSilver) {
      if (totalScore >= 3500) {
        this.rankTierSilver.classList.add('active-tier');
        if (this.tierStatusSilver) this.tierStatusSilver.innerHTML = 'فعال ●';
      } else {
        this.rankTierSilver.classList.remove('active-tier');
        if (this.tierStatusSilver) this.tierStatusSilver.innerHTML = 'قفل 🔒';
      }
    }

    // Level 8+ (Legendary): active at 10000+ XP
    if (this.rankTierLegendary) {
      if (totalScore >= 10000) {
        this.rankTierLegendary.classList.add('active-tier');
        if (this.tierStatusLegendary) this.tierStatusLegendary.innerHTML = 'فعال ●';
      } else {
        this.rankTierLegendary.classList.remove('active-tier');
        if (this.tierStatusLegendary) this.tierStatusLegendary.innerHTML = 'قفل 🔒';
      }
    }
  }

  /**
   * Refreshes contractual linear bar graphs and values for day tasks (Section 5)
   */
  updateDailyContracts() {
    // Contract 1: Cyber Whac Robots smash 30
    if (this.dailyWhacFill) {
      const val = this.scoreManager.dailyWhacSmashed;
      const pct = Math.min(100, (val / 30) * 100);
      this.dailyWhacFill.style.width = `${pct}%`;
      this.dailyWhacText.textContent = `${val.toLocaleString('fa-IR')} / ۳۰`;
      if (pct >= 100) this.dailyWhacFill.parentElement.classList.add('completed-contract');
    }

    // Contract 2: Mine escape coins 10
    if (this.dailyMinesFill) {
      const val = this.scoreManager.dailyMinesCoins;
      const pct = Math.min(100, (val / 10) * 100);
      this.dailyMinesFill.style.width = `${pct}%`;
      this.dailyMinesText.textContent = `${val.toLocaleString('fa-IR')} / ۱۰`;
      if (pct >= 100) this.dailyMinesFill.parentElement.classList.add('completed-contract');
    }

    // Contract 3: Memory match completes
    if (this.dailyMemoryFill) {
      const val = this.scoreManager.dailyMemorySuccess;
      const pct = val >= 1 ? 100 : 0;
      this.dailyMemoryFill.style.width = `${pct}%`;
      this.dailyMemoryText.textContent = `${val.toLocaleString('fa-IR')} / ۱`;
      if (pct >= 100) this.dailyMemoryFill.parentElement.classList.add('completed-contract');
    }
  }

  /**
   * Updates unlocked visual styles in Section 6
   */
  updateAchievementsModule() {
    const achs = this.scoreManager.achievements;

    // Achievement 1: First Victory
    if (this.achBadgeFirst) {
      if (achs.firstVictory) {
        this.achBadgeFirst.classList.remove('locked');
        this.achLblFirst.textContent = 'آزاد شده 🟢';
      } else {
        this.achBadgeFirst.classList.add('locked');
        this.achLblFirst.textContent = 'قفل 🔒';
      }
    }

    // Achievement 2: Speed Runner
    if (this.achBadgeSpeed) {
      if (achs.speedRunner) {
        this.achBadgeSpeed.classList.remove('locked');
        this.achLblSpeed.textContent = 'آزاد شده 🟢';
      } else {
        this.achBadgeSpeed.classList.add('locked');
        this.achLblSpeed.textContent = 'قفل 🔒';
      }
    }

    // Achievement 3: Mine Master
    if (this.achBadgeMines) {
      if (achs.mineMaster) {
        this.achBadgeMines.classList.remove('locked');
        this.achLblMines.textContent = 'آزاد شده 🟢';
      } else {
        this.achBadgeMines.classList.add('locked');
        this.achLblMines.textContent = 'قفل 🔒';
      }
    }

    // Achievement 4: Memory King
    if (this.achBadgeMemory) {
       if (achs.memoryKing) {
         this.achBadgeMemory.classList.remove('locked');
         this.achLblMemory.textContent = 'آزاد شده 🟢';
       } else {
         this.achBadgeMemory.classList.add('locked');
         this.achLblMemory.textContent = 'قفل 🔒';
       }
    }

    // Achievement 5: Cyber Hunter
    if (this.achBadgeHunter) {
       if (achs.cyberHunter) {
         this.achBadgeHunter.classList.remove('locked');
         this.achLblHunter.textContent = 'آزاد شده 🟢';
       } else {
         this.achBadgeHunter.classList.add('locked');
         this.achLblHunter.textContent = 'قفل 🔒';
       }
    }

    // Achievement 6: Combo Master
    if (this.achBadgeCombo) {
       if (achs.comboMaster) {
         this.achBadgeCombo.classList.remove('locked');
         this.achLblCombo.textContent = 'آزاد شده 🟢';
       } else {
         this.achBadgeCombo.classList.add('locked');
         this.achLblCombo.textContent = 'قفل 🔒';
       }
    }
  }

  /**
   * Refreshes stats panels list grids (Section 8)
   */
  updateTacticalDatabase() {
    if (this.statsTotalGames) this.statsTotalGames.textContent = this.scoreManager.totalGamesPlayed.toLocaleString('fa-IR');
    if (this.statsBestScore) this.statsBestScore.textContent = `${this.scoreManager.bestScore.toLocaleString('fa-IR')} XP`;
    if (this.statsAvgScore) this.statsAvgScore.textContent = `${this.scoreManager.getAverageScore().toLocaleString('fa-IR')} XP`;
    if (this.statsWhacHigh) this.statsWhacHigh.textContent = `${this.scoreManager.whacHighScore.toLocaleString('fa-IR')} XP`;
    if (this.statsMinesHigh) this.statsMinesHigh.textContent = `${this.scoreManager.minesHighScore.toLocaleString('fa-IR')} XP`;
    if (this.statsMemoryHigh) this.statsMemoryHigh.textContent = `${this.scoreManager.memoryHighScore.toLocaleString('fa-IR')} XP`;
  }

  /**
   * Toggles the unlocking status visual decorations of coupons inside the Battle Pass vault (Section 7)
   */
  refreshRewardsCabinet(totalScore) {
    if (!this.bronzeTicket || !this.silverTicket || !this.goldTicket) return;

    // Reset ticket designs first
    this.bronzeTicket.classList.remove('unlocked-pass');
    this.silverTicket.classList.remove('unlocked-pass');
    this.goldTicket.classList.remove('unlocked-pass');
    if (this.legendTicket) {
      this.legendTicket.classList.remove('unlocked-pass');
    }

    const bBtn = this.bronzeTicket.querySelector('.ticket-copy-btn');
    const sBtn = this.silverTicket.querySelector('.ticket-copy-btn');
    const gBtn = this.goldTicket.querySelector('.ticket-copy-btn');
    const lBtn = this.legendTicket ? this.legendTicket.querySelector('.ticket-copy-btn') : null;

    bBtn.classList.add('locked-btn'); bBtn.innerHTML = 'قفل 🔒';
    sBtn.classList.add('locked-btn'); sBtn.innerHTML = 'قفل 🔒';
    gBtn.classList.add('locked-btn'); gBtn.innerHTML = 'قفل 🔒';
    if (lBtn) {
      lBtn.classList.add('locked-btn'); lBtn.innerHTML = 'قفل 🔒';
    }

    // Evaluations based on level
    const currentLevel = this.scoreManager.getLevelInfo().level;

    if (currentLevel >= 8) {
      this.bronzeTicket.classList.add('unlocked-pass');
      bBtn.classList.remove('locked-btn'); bBtn.innerHTML = 'دریافت کد 🎁';

      this.silverTicket.classList.add('unlocked-pass');
      sBtn.classList.remove('locked-btn'); sBtn.innerHTML = 'دریافت کد 🎁';

      this.goldTicket.classList.add('unlocked-pass');
      gBtn.classList.remove('locked-btn'); gBtn.innerHTML = 'دریافت کد 🎁';

      if (this.legendTicket && lBtn) {
        this.legendTicket.classList.add('unlocked-pass');
        lBtn.classList.remove('locked-btn'); lBtn.innerHTML = 'دریافت کد ۲۵٪ 🎁';
      }
    } else if (currentLevel >= 6) {
      this.bronzeTicket.classList.add('unlocked-pass');
      bBtn.classList.remove('locked-btn'); bBtn.innerHTML = 'دریافت کد 🎁';

      this.silverTicket.classList.add('unlocked-pass');
      sBtn.classList.remove('locked-btn'); sBtn.innerHTML = 'دریافت کد 🎁';

      this.goldTicket.classList.add('unlocked-pass');
      gBtn.classList.remove('locked-btn'); gBtn.innerHTML = 'دریافت کد 🎁';
    } else if (currentLevel >= 4) {
      this.bronzeTicket.classList.add('unlocked-pass');
      bBtn.classList.remove('locked-btn'); bBtn.innerHTML = 'دریافت کد 🎁';

      this.silverTicket.classList.add('unlocked-pass');
      sBtn.classList.remove('locked-btn'); sBtn.innerHTML = 'دریافت کد 🎁';
    } else if (currentLevel >= 2) {
      this.bronzeTicket.classList.add('unlocked-pass');
      bBtn.classList.remove('locked-btn'); bBtn.innerHTML = 'دریافت کد 🎁';
    }
  }

  /**
   * Router loading appropriate game instance
   */
  launchGame(gameId) {
    this.activeGameId = gameId;
    this.lobbyView.style.display = 'none';
    this.arcadeView.style.display = 'block';
    document.body.classList.add('arcade-active');

    // Reset mount node container
    this.arcadeGameContainer.innerHTML = '';

    // Route logic
    if (gameId === 'whac') {
      this.arcadeGameTitle.innerHTML = 'ربات‌کوب سایبری // <span class="text-neon-cyan">بازرسی سیستم‌های مرکزی</span>';
      this.activeGameInstance = new WhacAMole(
        'arcade-game-container', 
        this.scoreManager, 
        () => this.initDashboard()
      );
    } else if (gameId === 'mines') {
      this.arcadeGameTitle.innerHTML = 'فرار از میدان مین // <span class="text-neon-pink">عملیات نجات شبکه‌ای</span>';
      this.activeGameInstance = new MineEscape(
        'arcade-game-container', 
        this.scoreManager, 
        () => this.initDashboard()
      );
    } else if (gameId === 'memory') {
      this.arcadeGameTitle.innerHTML = 'همگام‌سازی تجهیزات // <span class="text-neon-purple font-sans">MEMORY GEARS SECURE</span>';
      this.activeGameInstance = new GamingMemoryMatch(
        'arcade-game-container', 
        this.scoreManager, 
        () => this.initDashboard()
      );
    }
  }

  /**
   * Stops active clocks inside games and unmounts views
   */
  closeGameAndReturnToLobby() {
    if (this.activeGameInstance) {
      // Safely call cleanup helper methods inside instances if they are active
      if (this.activeGameId === 'whac' && this.activeGameInstance.isPlaying) {
        this.activeGameInstance.endGame();
      } else if (this.activeGameId === 'mines') {
        this.activeGameInstance.isPlaying = false;
      } else if (this.activeGameId === 'memory' && this.activeGameInstance.isPlaying) {
        this.activeGameInstance.endGame(false);
      }
    }

    this.activeGameInstance = null;
    this.activeGameId = null;

    this.arcadeView.style.display = 'none';
    this.lobbyView.style.display = 'block';
    document.body.classList.remove('arcade-active');
    this.initDashboard(); // refresh indicators on lobby focus
  }

  /**
   * Event dispatcher for game completion notifications
   */
  handleGameFinished(detail) {
    const levelBefore = this.scoreManager.getLevelInfo().level;

    // Record this session in local stats database
    const gameKey = detail.gameName === 'Memory Match' ? 'memory' :
                    detail.gameName === 'Mine Escape' ? 'mines' : 'whac';
    this.scoreManager.recordGameSession(gameKey, detail.scoreEarned, detail.success);

    const levelAfter = this.scoreManager.getLevelInfo().level;

    this.initDashboard(); // refresh dashboard with recorded scores and animations

    // Check level up first!
    if (levelAfter > levelBefore) {
      setTimeout(() => {
        this.showLevelUpModal(levelAfter);
      }, 700);
    } else {
      // If we didn't level up, play appropriate victory chime or failure explosion
      if (detail.success) {
        if (gameKey === 'whac') sfx.playWhacVictory();
        else if (gameKey === 'mines') sfx.playMinesSuccess();
        else if (gameKey === 'memory') sfx.playMemoryCompletion();
      } else {
        if (gameKey === 'mines') sfx.playMinesGameOver();
      }
    }

    // Check if new discount code rewards were unlocked
    if (detail.reward) {
      setTimeout(() => {
        this.showRewardUnlockedModal(detail.reward);
        sfx.playRewardClaimed();
      }, levelAfter > levelBefore ? 2500 : 700);
    }
  }

  /**
   * Renders the modal with glowing neon designs based on level claimed
   */
  showRewardUnlockedModal(reward) {
    // Set matching classes
    this.modal.className = 'glowing-modal animate-bounce-in';
    
    if (reward.code === 'GOLD15') {
      this.modal.classList.add('gold-modal');
      this.modalConfetti.textContent = '👑';
    } else if (reward.code === 'SILVER10') {
      this.modal.classList.add('silver-modal');
      this.modalConfetti.textContent = '⚔️';
    } else {
      this.modal.classList.add('bronze-modal');
      this.modalConfetti.textContent = '🛡️';
    }

    this.modalTitle.textContent = `قفل سطح تخفیف ${reward.tier} با موفقیت باز شد!`;
    this.modalDesc.textContent = `با تلاش خارق‌العاده و ثبت رکوردهای درخشان در شبیه‌سازهای آرکید، شما توانستید به دایره بازیکنان برتر این سطح دست یابید. این کد تخفیف با ارزش مربوط به بتل‌پاس هم‌اکنون در صندوق هدیه شما در دسترس است!`;
    this.modalCouponCode.textContent = reward.code;

    this.modalContainer.classList.add('visible');
  }

  /**
   * Copies string, pops a Toast and plays micro clicks
   */
  copyToClipboard(str) {
    navigator.clipboard.writeText(str)
      .then(() => {
        this.showToast(`کد تخفیف ${str} در حافظه کپی شد! 📋`);
      })
      .catch((err) => {
        console.error('Error in copy:', err);
      });
  }

  /**
   * Temporary toast alert messages in bottom corner
   */
  showToast(message) {
    const existing = document.querySelector('.toast-copied-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-copied-notification';
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 2500);
  }

  /**
   * Initialises the difficulty pickers on lobby launch, binds action controls,
   * updates LocalStorage configurations, and synchronises Persian HUD displays.
   */
  bindDifficultyPickers() {
    const gameKeys = ['whac', 'mines', 'memory'];

    gameKeys.forEach(gameKey => {
      // 1. Resolve stored or default difficulty
      let savedDiff = localStorage.getItem(`game_center_difficulty_${gameKey}`);
      if (!savedDiff) {
        // Safe default configurations
        if (gameKey === 'whac') savedDiff = 'easy';
        else if (gameKey === 'mines') savedDiff = 'medium';
        else savedDiff = 'hard';
        localStorage.setItem(`game_center_difficulty_${gameKey}`, savedDiff);
      }

      // 2. Synchronise visual classes of seg buttons
      this.syncDifficultyControlUI(gameKey, savedDiff);

      // 3. Attach click events to segment buttons inside this group
      const pickerEl = document.getElementById(`diff-picker-${gameKey}`);
      if (pickerEl) {
        const buttons = pickerEl.querySelectorAll('.diff-segment-btn');
        buttons.forEach(btn => {
          btn.addEventListener('click', (e) => {
            const chosenDiff = btn.getAttribute('data-difficulty');
            localStorage.setItem(`game_center_difficulty_${gameKey}`, chosenDiff);
            this.syncDifficultyControlUI(gameKey, chosenDiff);
            this.showToast(`درجه سختی بازیِ جدید روی ${chosenDiff === 'easy' ? '🟢 آسان' : chosenDiff === 'medium' ? '🟡 متوسط' : '🔴 سخت'} تنظیم شد!`);
          });
        });
      }
    });
  }

  /**
   * Refreshes active segment styles and updates Persian metadata labels on cards
   */
  syncDifficultyControlUI(gameKey, difficulty) {
    const pickerEl = document.getElementById(`diff-picker-${gameKey}`);
    if (pickerEl) {
      const buttons = pickerEl.querySelectorAll('.diff-segment-btn');
      buttons.forEach(btn => {
        if (btn.getAttribute('data-difficulty') === difficulty) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Update Persian metadata badge labels on dashboard Lobby Cards
    const tagEl = document.getElementById(`tag-diff-${gameKey}`);
    if (tagEl) {
      if (difficulty === 'easy') {
        tagEl.className = 'difficulty-tag diff-easy';
        tagEl.textContent = 'سختی: آسان 🟢';
      } else if (difficulty === 'medium') {
        tagEl.className = 'difficulty-tag diff-medium';
        tagEl.textContent = 'سختی: متوسط 🟡';
      } else if (difficulty === 'hard') {
        tagEl.className = 'difficulty-tag diff-hard';
        tagEl.textContent = 'سختی: سخت 🔴';
      }
    }

    // Dynamic points update under meta label tags
    const metaPoints = document.getElementById(`meta-${gameKey}-points`);

    if (gameKey === 'whac' && metaPoints) {
      const val = difficulty === 'easy' ? 'ربات ۱۰+ (ضریب x1)' : difficulty === 'medium' ? 'ربات ۱۵+ (ضریب x1.5)' : 'ربات ۲۰+ (ضریب x2)';
      metaPoints.textContent = `💎 ${val}`;
    } else if (gameKey === 'mines' && metaPoints) {
      const val = difficulty === 'easy' ? '۵ مین (ساده)' : difficulty === 'medium' ? '۱۰ مین (استاندارد)' : '۱۵ مین (خطرناک)';
      metaPoints.textContent = `💎 ${val}`;
    } else if (gameKey === 'memory' && metaPoints) {
      const val = difficulty === 'easy' ? '۸ کارت (۴ جفت)' : difficulty === 'medium' ? '۱۲ کارت (۶ جفت)' : '۱۶ کارت (۸ جفت)';
      metaPoints.textContent = `💎 ${val}`;
    }
  }
}

// Instantiate on loaded DOM tree
document.addEventListener('DOMContentLoaded', () => {
  // Guard: کاربر باید لاگین باشد تا بتواند بازی کند
  const _currentUser = (() => { try { return JSON.parse(localStorage.getItem('currentUser')); } catch(e) { return null; } })();
  if (!_currentUser || !_currentUser.email) {
    // نمایش پیام و ریدایرکت به صفحه لاگین
    document.body.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;background:#0d0d1a;color:#fff;font-family:sans-serif;gap:20px;direction:rtl">' +
      '<div style="font-size:48px">🔒</div>' +
      '<h2 style="margin:0;font-size:24px">برای بازی باید وارد حساب کاربری شوید</h2>' +
      '<p style="margin:0;opacity:.7">در حال انتقال به صفحه ورود...</p>' +
      '</div>';
    setTimeout(() => { window.location.href = 'login.html'; }, 1800);
    return;
  }
  new App();
});
