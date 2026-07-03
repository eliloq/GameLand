/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * MineEscape Class - Crystal Mine Escape (Maze Adventure Redesign)
 * A fully playable Maze Adventure where the player (🧑‍🚀) moves one step at a time,
 * gathers crystals, dodges mines, accesses power-ups (radar, shield, speed),
 * and escapes through the gate!
 */

import sfx from "./soundManager.js";

export default class MineEscape {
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
