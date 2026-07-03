/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import ScoreManager from './scoreManager.js';
import WhacAMole from './whac.js';
import MineEscape from './mines.js';
import GamingMemoryMatch from './memory.js';
import sfx from './soundManager.js';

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
  new App();
});
