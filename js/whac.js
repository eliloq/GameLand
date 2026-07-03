/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * WhacAMole Class - Cyber Whac-A-Mole
 * A state-driven cyberpunk whac-a-mole game featuring combos, power-ups,
 * multiple enemy levels, visual countdowns, keyboard shortcuts, and overlays.
 */

import sfx from "./soundManager.js";

export default class WhacAMole {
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
