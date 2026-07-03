/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * GamingMemoryMatch Class - Gaming Gear Memory Match
 * A state-driven cyberpunk memory matrix pairing game featuring combinations,
 * special power-up cards (Reveal Dual & Freeze Clock), timer freezing, and overlays.
 */

import sfx from './soundManager.js';

export default class GamingMemoryMatch {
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
