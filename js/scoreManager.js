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
export default class ScoreManager {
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

    const lvlInfo = this.getLevelInfo();
    localStorage.setItem(p + 'playerLevel', lvlInfo.level.toString());
    localStorage.setItem(p + 'playerXP', this.totalScore.toString());
    localStorage.setItem(p + 'gamesPlayed', this.totalGamesPlayed.toString());
    localStorage.setItem(p + 'lastLevelReward', (this.lastLevelReward || 0).toString());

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

    // sync با account.js: XP رو با کلید user_[email]_xp هم ذخیره کن
    if (this._userEmail) {
      localStorage.setItem(`user_${this._userEmail}_xp`, this.totalScore.toString());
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
