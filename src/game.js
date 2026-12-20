/* STARBREAKER — Core 2D Arena Shooter Engine */
(function () {
  const { LEVELS, UPGRADES, SoundEngine } = window.Starbreaker;

  const WORLD_W = 1280;
  const WORLD_H = 740;
  const ARENA_PAD = 28;
  const TAU = Math.PI * 2;

  const STORAGE_KEY = 'starbreaker_save_v1';

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const rand = (min, max) => min + Math.random() * (max - min);
  const distSq = (ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    return dx * dx + dy * dy;
  };
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

  const WEAPON_META = {
    blaster: { label: 'BLASTER', color: '#38bdf8', rate: 0.145, speed: 780, damage: 22 },
    twin: { label: 'TWIN PULSE', color: '#34d399', rate: 0.1, speed: 840, damage: 18 },
    spread: { label: 'SCATTER SHOT', color: '#fbbf24', rate: 0.24, speed: 740, damage: 17 },
    plasma: { label: 'PLASMA LANCE', color: '#f472b6', rate: 0.26, speed: 920, damage: 46 },
  };

  const ENEMY_DEFS = {
    scout: { hp: 46, r: 15, speed: 145, score: 120, color: '#38bdf8' },
    swarmer: { hp: 26, r: 11, speed: 235, score: 80, color: '#fb923c' },
    turret: { hp: 96, r: 20, speed: 0, score: 220, color: '#facc15' },
    splitter: { hp: 72, r: 19, speed: 125, score: 180, color: '#fb7185' },
    heavy: { hp: 195, r: 25, speed: 82, score: 380, color: '#818cf8' },
    blinker: { hp: 80, r: 16, speed: 160, score: 260, color: '#2dd4bf' },
    sniper: { hp: 70, r: 16, speed: 95, score: 280, color: '#f43f5e' },
    bomber: { hp: 130, r: 21, speed: 105, score: 320, color: '#e879f9' },
  };

  class StarbreakerGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.sound = new SoundEngine();

      this.ui = {
        hud: document.getElementById('hud'),
        hpText: document.getElementById('hpText'),
        hpFill: document.getElementById('hpFill'),
        shieldText: document.getElementById('shieldText'),
        shieldFill: document.getElementById('shieldFill'),
        weaponPill: document.getElementById('weaponPill'),
        bombPill: document.getElementById('bombPill'),
        dashPill: document.getElementById('dashPill'),
        levelBadge: document.getElementById('levelBadge'),
        levelTitle: document.getElementById('levelTitle'),
        waveStatus: document.getElementById('waveStatus'),
        bossBarWrap: document.getElementById('bossBarWrap'),
        bossName: document.getElementById('bossName'),
        bossFill: document.getElementById('bossFill'),
        scoreText: document.getElementById('scoreText'),
        comboWrap: document.getElementById('comboWrap'),
        comboText: document.getElementById('comboText'),
        comboFill: document.getElementById('comboFill'),
        enemiesLeft: document.getElementById('enemiesLeft'),
        banner: document.getElementById('banner'),
        bannerSub: document.getElementById('bannerSub'),
        bannerMain: document.getElementById('bannerMain'),
        titleOverlay: document.getElementById('titleOverlay'),
        pauseOverlay: document.getElementById('pauseOverlay'),
        upgradeOverlay: document.getElementById('upgradeOverlay'),
        gameOverOverlay: document.getElementById('gameOverOverlay'),
        victoryOverlay: document.getElementById('victoryOverlay'),
        levelGrid: document.getElementById('levelGrid'),
        bestScoreLabel: document.getElementById('bestScoreLabel'),
        playBtn: document.getElementById('playBtn'),
        titleMuteBtn: document.getElementById('titleMuteBtn'),
        muteBtn: document.getElementById('muteBtn'),
        pauseBtn: document.getElementById('pauseBtn'),
        resumeBtn: document.getElementById('resumeBtn'),
        restartLevelBtn: document.getElementById('restartLevelBtn'),
        pauseMenuBtn: document.getElementById('pauseMenuBtn'),
        upgradeGrid: document.getElementById('upgradeGrid'),
        clearEyebrow: document.getElementById('clearEyebrow'),
        clearStatsRow: document.getElementById('clearStatsRow'),
        retryBtn: document.getElementById('retryBtn'),
        gameOverMenuBtn: document.getElementById('gameOverMenuBtn'),
        gameOverStats: document.getElementById('gameOverStats'),
        playAgainBtn: document.getElementById('playAgainBtn'),
        victoryMenuBtn: document.getElementById('victoryMenuBtn'),
        victoryStats: document.getElementById('victoryStats'),
        victoryGrade: document.getElementById('victoryGrade'),
      };

      this.save = this.loadSave();
      this.selectedLevelIndex = 0;
      this.levelIndex = 0;
      this.state = 'title'; // title | playing | paused | upgrade | gameover | victory

      // Viewport transform
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      // Input state
      this.keys = new Set();
      this.mouse = { x: WORLD_W / 2, y: WORLD_H / 2, screenX: 0, screenY: 0, down: false };
      this.autoFire = false;

      // Visual & simulation state
      this.stars = this.createStars(140);
      this.time = 0;
      this.shakeMag = 0;
      this.hitStop = 0;
      this.bannerTimer = null;

      // Gameplay collections
      this.player = null;
      this.bullets = [];
      this.enemyBullets = [];
      this.enemies = [];
      this.particles = [];
      this.floatTexts = [];
      this.pickups = [];
      this.obstacles = [];
      this.hazards = [];
      this.empWaves = [];
      this.afterimages = [];
      this.boss = null;

      // Wave / progression state
      this.waveIndex = 0;
      this.waveDelay = 0;
      this.bossWarningTimer = 0;
      this.bossSpawned = false;
      this.levelClearTimer = 0;
      this.hazardCooldown = 6;
      this.score = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.maxCombo = 1;
      this.shotsFired = 0;
      this.shotsHit = 0;
      this.kills = 0;
      this.runTime = 0;

      this.lastFrame = performance.now();
      this.bindEvents();
      this.handleResize();
      this.syncMuteUI();
      this.renderLevelSelect();
      this.loop(this.lastFrame);
    }

    loadSave() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            bestScore: Number(parsed.bestScore) || 0,
            unlockedLevel: clamp(Number(parsed.unlockedLevel) || 1, 1, LEVELS.length),
          };
        }
      } catch (_) {}
      return { bestScore: 0, unlockedLevel: 1 };
    }

    persistSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
      } catch (_) {}
    }

    createStars(count) {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          size: rand(0.8, 2.6),
          layer: Math.random() < 0.65 ? 0 : Math.random() < 0.85 ? 1 : 2,
          alpha: rand(0.28, 0.9),
          twinkle: rand(0, TAU),
        });
      }
      return arr;
    }

    bindEvents() {
      window.addEventListener('resize', () => this.handleResize());

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
          e.preventDefault();
        }
        this.keys.add(code);

        if (this.state === 'playing') {
          if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
            this.tryDash();
          } else if (code === 'KeyE') {
            this.tryEmp();
          } else if (code === 'KeyF') {
            this.autoFire = !this.autoFire;
            this.spawnText(
              this.player.x,
              this.player.y - 34,
              this.autoFire ? 'AUTO-FIRE ON' : 'AUTO-FIRE OFF',
              this.autoFire ? '#34d399' : '#94a3b8'
            );
          } else if (code === 'Escape' || code === 'KeyP') {
            this.pauseGame();
          } else if (code === 'KeyM') {
            this.toggleMute();
          }
        } else if (this.state === 'paused' && (code === 'Escape' || code === 'KeyP')) {
          this.resumeGame();
        } else if (code === 'KeyM') {
          this.toggleMute();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.screenX = e.clientX - rect.left;
        this.mouse.screenY = e.clientY - rect.top;
        this.mouse.x = (this.mouse.screenX - this.offsetX) / this.scale;
        this.mouse.y = (this.mouse.screenY - this.offsetY) / this.scale;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        this.sound.ensure();
        if (e.button === 0) {
          this.mouse.down = true;
        } else if (e.button === 2 && this.state === 'playing') {
          this.tryEmp();
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouse.down = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      // UI Buttons
      this.ui.playBtn.addEventListener('click', () => {
        this.sound.ensure();
        this.sound.playSelect();
        this.startNewRun(this.selectedLevelIndex);
      });

      this.ui.titleMuteBtn.addEventListener('click', () => this.toggleMute());
      this.ui.muteBtn.addEventListener('click', () => this.toggleMute());
      this.ui.pauseBtn.addEventListener('click', () => {
        if (this.state === 'playing') this.pauseGame();
        else if (this.state === 'paused') this.resumeGame();
      });
      this.ui.resumeBtn.addEventListener('click', () => this.resumeGame());
      this.ui.restartLevelBtn.addEventListener('click', () => this.restartCurrentLevel());
      this.ui.pauseMenuBtn.addEventListener('click', () => this.returnToTitle());
      this.ui.retryBtn.addEventListener('click', () => this.restartCurrentLevel());
      this.ui.gameOverMenuBtn.addEventListener('click', () => this.returnToTitle());
      this.ui.playAgainBtn.addEventListener('click', () => this.startNewRun(0));
      this.ui.victoryMenuBtn.addEventListener('click', () => this.returnToTitle());
    }

    handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      this.canvas.width = Math.floor(this.viewW * dpr);
      this.canvas.height = Math.floor(this.viewH * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scaleX = this.viewW / WORLD_W;
      const scaleY = this.viewH / WORLD_H;
      this.scale = Math.min(scaleX, scaleY) * 0.98;
      this.offsetX = (this.viewW - WORLD_W * this.scale) * 0.5;
      this.offsetY = (this.viewH - WORLD_H * this.scale) * 0.5;
    }

    toggleMute() {
      this.sound.toggleMute();
      this.syncMuteUI();
    }

    syncMuteUI() {
      const muted = this.sound.muted;
      this.ui.muteBtn.textContent = muted ? '🔇' : '🔊';
      this.ui.titleMuteBtn.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    }

    renderLevelSelect() {
      this.ui.bestScoreLabel.textContent = `BEST: ${this.save.bestScore.toLocaleString()}`;
      this.ui.levelGrid.innerHTML = '';

      LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.save.unlockedLevel;
        const btn = document.createElement('button');
        btn.className = 'level-card';
        if (!unlocked) btn.classList.add('locked');
        if (idx === this.selectedLevelIndex) btn.classList.add('selected');
        btn.style.setProperty('--card-accent', lvl.accent);

        btn.innerHTML = `
          <div class="level-card-num">${unlocked ? lvl.code : 'LOCKED'}</div>
          <div class="level-card-name">${lvl.name}</div>
          <div class="level-card-meta">${unlocked ? `${lvl.waves.length} WAVES + BOSS` : `CLEAR S0${lvl.id - 1}`}</div>
        `;

        if (unlocked) {
          btn.addEventListener('click', () => {
            this.selectedLevelIndex = idx;
            this.sound.playSelect();
            this.renderLevelSelect();
          });
        }
        this.ui.levelGrid.appendChild(btn);
      });
    }

    createFreshPlayer() {
      return {
        x: WORLD_W / 2,
        y: WORLD_H / 2 + 120,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        radius: 16,
        hp: 100,
        maxHp: 100,
        shield: 50,
        maxShield: 50,
        shieldDelay: 0,
        shieldRegenMult: 1,
        baseSpeed: 295,
        speedMult: 1,
        fireCooldown: 0,
        fireRateMult: 1,
        bulletSpeedMult: 1,
        damageMult: 1,
        extraProjectiles: 0,
        pierce: 0,
        critChance: 0.08,
        missileLevel: 0,
        missileTimer: 1.2,
        weapon: 'blaster',
        weaponTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashCooldownMult: 1,
        dashDirX: 0,
        dashDirY: -1,
        dashNova: false,
        invuln: 0,
        bombs: 2,
        maxBombs: 5,
        hitFlash: 0,
        recoil: 0,
        muzzleFlash: 0,
      };
    }

    startNewRun(startIdx = 0) {
      this.score = 0;
      this.combo = 1;
      this.comboTimer = 0;
      this.maxCombo = 1;
      this.shotsFired = 0;
      this.shotsHit = 0;
      this.kills = 0;
      this.runTime = 0;
      this.sectorSnapshot = { score: 0, kills: 0, shotsFired: 0, shotsHit: 0 };
      this.player = this.createFreshPlayer();
      this.loadLevel(startIdx);
    }

    restartCurrentLevel() {
      // Restore player HP/shield/bombs generously without losing earned upgrades
      if (!this.player) this.player = this.createFreshPlayer();
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
      this.player.bombs = Math.max(2, this.player.bombs);
      this.player.weapon = 'blaster';
      this.player.weaponTimer = 0;
      this.player.invuln = 1.4;
      this.combo = 1;
      this.comboTimer = 0;
      if (this.sectorSnapshot) {
        this.score = this.sectorSnapshot.score;
        this.kills = this.sectorSnapshot.kills;
        this.shotsFired = this.sectorSnapshot.shotsFired;
        this.shotsHit = this.sectorSnapshot.shotsHit;
      }
      this.loadLevel(this.levelIndex);
    }

    loadLevel(index) {
      this.levelIndex = clamp(index, 0, LEVELS.length - 1);
      const lvl = LEVELS[this.levelIndex];

      this.bullets = [];
      this.enemyBullets = [];
      this.enemies = [];
      this.particles = [];
      this.floatTexts = [];
      this.pickups = [];
      this.hazards = [];
      this.empWaves = [];
      this.afterimages = [];
      this.boss = null;
      this.bossSpawned = false;
      this.bossWarningTimer = 0;
      this.levelClearTimer = 0;
      this.waveIndex = 0;
      this.waveDelay = 1.1;
      this.hazardCooldown = lvl.id >= 4 ? 5.5 : 7.0;

      // Reset player position safely near center-bottom
      this.player.x = WORLD_W * 0.5;
      this.player.y = WORLD_H * 0.72;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.invuln = 1.2;
      this.player.shield = this.player.maxShield;

      // Build obstacles from ratios
      this.obstacles = lvl.arenaObstacles.map((o) => ({
        x: WORLD_W * o.rx,
        y: WORLD_H * o.ry,
        r: o.r,
        destructible: Boolean(o.destructible),
        hp: o.hp || 100,
        maxHp: o.hp || 100,
        hitFlash: 0,
      }));

      // Push player out if overlapping center rock
      if (this.obstacles.some((o) => dist(this.player.x, this.player.y, o.x, o.y) < o.r + 44)) {
        this.player.y = WORLD_H - 96;
      }

      // Overlays
      this.hideAllOverlays();
      this.ui.hud.classList.remove('hidden');
      this.ui.bossBarWrap.classList.add('hidden');
      this.ui.levelBadge.textContent = lvl.code;
      this.ui.levelBadge.style.color = lvl.accent;
      this.ui.levelTitle.textContent = lvl.name;
      this.state = 'playing';
      this.canvas.classList.add('playing-cursor');

      this.showBanner(lvl.code, lvl.name);
      this.updateHUD();
    }

    hideAllOverlays() {
      this.ui.titleOverlay.classList.add('hidden');
      this.ui.pauseOverlay.classList.add('hidden');
      this.ui.upgradeOverlay.classList.add('hidden');
      this.ui.gameOverOverlay.classList.add('hidden');
      this.ui.victoryOverlay.classList.add('hidden');
    }

    pauseGame() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      this.canvas.classList.remove('playing-cursor');
      this.mouse.down = false;
      this.ui.pauseOverlay.classList.remove('hidden');
    }

    resumeGame() {
      if (this.state !== 'paused') return;
      this.state = 'playing';
      this.canvas.classList.add('playing-cursor');
      this.ui.pauseOverlay.classList.add('hidden');
      this.lastFrame = performance.now();
    }

    returnToTitle() {
      this.state = 'title';
      this.canvas.classList.remove('playing-cursor');
      this.mouse.down = false;
      this.hideAllOverlays();
      this.ui.hud.classList.add('hidden');
      this.ui.titleOverlay.classList.remove('hidden');
      this.renderLevelSelect();
    }

    showBanner(sub, main) {
      this.ui.bannerSub.textContent = sub;
      this.ui.bannerMain.textContent = main;
      this.ui.banner.classList.remove('hidden');
      // Restart CSS animation
      void this.ui.banner.offsetWidth;
      this.ui.banner.style.animation = 'none';
      void this.ui.banner.offsetWidth;
      this.ui.banner.style.animation = '';
      clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => {
        this.ui.banner.classList.add('hidden');
      }, 1900);
    }

    /* ---------------- Actions ---------------- */

    tryDash() {
      const p = this.player;
      if (p.dashCooldown > 0 || p.dashTimer > 0) return;

      let dx = 0;
      let dy = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;

      if (dx === 0 && dy === 0) {
        dx = Math.cos(p.angle);
        dy = Math.sin(p.angle);
      } else {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
      }

      p.dashDirX = dx;
      p.dashDirY = dy;
      p.dashTimer = 0.16;
      p.dashCooldown = 1.45 * p.dashCooldownMult;
      p.invuln = Math.max(p.invuln, 0.28);
      this.sound.playDash();
      this.addShake(4);

      if (p.dashNova) {
        this.empWaves.push({ x: p.x, y: p.y, r: 10, maxR: 150, alpha: 0.9, color: '#a78bfa', damage: 50, clearBullets: true });
        this.damageEnemiesInRadius(p.x, p.y, 150, 50);
      }

      this.burst(p.x, p.y, '#38bdf8', 14, 180, 0.35);
    }

    tryEmp() {
      const p = this.player;
      if (p.bombs <= 0) return;
      p.bombs -= 1;
      this.sound.playEmp();
      this.addShake(14);
      this.hitStop = 0.05;

      this.empWaves.push({
        x: p.x,
        y: p.y,
        r: 18,
        maxR: 760,
        alpha: 1,
        color: '#38bdf8',
        damage: 140,
        clearBullets: true,
      });

      this.enemyBullets = [];
      this.damageEnemiesInRadius(p.x, p.y, 760, 140);
      this.spawnText(p.x, p.y - 36, 'EMP SHOCKWAVE!', '#7dd3fc');
      this.burst(p.x, p.y, '#a855f7', 32, 340, 0.55);
    }

    damageEnemiesInRadius(x, y, radius, damage) {
      for (const e of this.enemies) {
        if (dist(x, y, e.x, e.y) <= radius) {
          this.damageEnemy(e, damage, false);
          e.stunTimer = Math.max(e.stunTimer || 0, 0.45);
        }
      }
      if (this.boss && dist(x, y, this.boss.x, this.boss.y) <= radius + this.boss.radius) {
        this.damageBoss(damage * 1.15, false);
      }
    }

    firePlayerWeapon() {
      const p = this.player;
      const meta = WEAPON_META[p.weapon] || WEAPON_META.blaster;
      p.fireCooldown = meta.rate / p.fireRateMult;
      p.recoil = 5;
      p.muzzleFlash = 0.06;

      let count = 1 + p.extraProjectiles;
      let spreadAngle = 0.075;
      if (p.weapon === 'spread') {
        count += 2;
        spreadAngle = 0.13;
      } else if (p.weapon === 'twin') {
        count += 1;
        spreadAngle = 0.055;
      }

      const muzzleDist = p.radius + 8;
      const mx = p.x + Math.cos(p.angle) * muzzleDist;
      const my = p.y + Math.sin(p.angle) * muzzleDist;
      const baseDmg = meta.damage * p.damageMult;
      const speed = meta.speed * p.bulletSpeedMult;

      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : (i - (count - 1) / 2) * spreadAngle;
        const a = p.angle + offset + rand(-0.015, 0.015);
        const isCrit = Math.random() < p.critChance;
        this.bullets.push({
          x: mx,
          y: my,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          r: p.weapon === 'plasma' ? 7 : 4.5,
          damage: isCrit ? baseDmg * 2 : baseDmg,
          crit: isCrit,
          color: isCrit ? '#fde047' : meta.color,
          pierce: p.pierce + (p.weapon === 'plasma' ? 1 : 0),
          hitIds: new Set(),
          homing: false,
          life: 1.8,
        });
        this.shotsFired += 1;
      }

      this.sound.playShoot(p.weapon);
      this.burst(mx, my, meta.color, 3, 120, 0.12);
    }

    fireHomingMissile() {
      const p = this.player;
      const count = p.missileLevel;
      for (let i = 0; i < count; i++) {
        const a = p.angle + (i - (count - 1) / 2) * 0.65 + (count === 1 ? (Math.random() < 0.5 ? -0.45 : 0.45) : 0);
        this.bullets.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 380,
          vy: Math.sin(a) * 380,
          r: 6,
          damage: 38 * p.damageMult,
          crit: false,
          color: '#f472b6',
          pierce: 0,
          hitIds: new Set(),
          homing: true,
          life: 3.4,
        });
      }
      this.sound.tone('sine', 300, 680, 0.12, 0.04);
    }

    /* ---------------- Spawning ---------------- */

    spawnWave(wave) {
      this.showBanner(`WAVE ${this.waveIndex + 1} / ${LEVELS[this.levelIndex].waves.length}`, wave.label);
      this.sound.playSelect();

      const levelScale = 1 + this.levelIndex * 0.12;
      for (const group of wave.spawns) {
        for (let i = 0; i < group.count; i++) {
          const pos = this.findSafeSpawnPos();
          this.spawnEnemy(group.type, pos.x, pos.y, levelScale);
        }
      }
    }

    findSafeSpawnPos() {
      for (let attempt = 0; attempt < 25; attempt++) {
        const edge = Math.floor(Math.random() * 4);
        let x, y;
        if (edge === 0) {
          x = rand(70, WORLD_W - 70);
          y = 64;
        } else if (edge === 1) {
          x = rand(70, WORLD_W - 70);
          y = WORLD_H - 64;
        } else if (edge === 2) {
          x = 64;
          y = rand(70, WORLD_H - 70);
        } else {
          x = WORLD_W - 64;
          y = rand(70, WORLD_H - 70);
        }

        if (dist(x, y, this.player.x, this.player.y) > 220) {
          const blocked = this.obstacles.some((o) => dist(x, y, o.x, o.y) < o.r + 36);
          if (!blocked) return { x, y };
        }
      }
      return { x: WORLD_W * 0.5, y: 74 };
    }

    spawnEnemy(type, x, y, hpScale = 1) {
      const def = ENEMY_DEFS[type];
      if (!def) return;
      const e = {
        id: Math.random(),
        type,
        x,
        y,
        vx: 0,
        vy: 0,
        r: def.r,
        hp: Math.round(def.hp * hpScale),
        maxHp: Math.round(def.hp * hpScale),
        speed: def.speed,
        score: def.score,
        color: def.color,
        angle: angleTo(x, y, this.player.x, this.player.y),
        fireTimer: rand(0.9, 2.2),
        stateTimer: rand(1.5, 3.0),
        aimTimer: 0,
        aimAngle: 0,
        hitFlash: 0,
        stunTimer: 0,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        spawnAnim: 0.45,
      };
      this.enemies.push(e);
      this.burst(x, y, def.color, 8, 90, 0.3);
    }

    spawnBoss() {
      const cfg = LEVELS[this.levelIndex].boss;
      this.bossSpawned = true;
      this.boss = {
        ...cfg,
        x: WORLD_W / 2,
        y: 120,
        vx: 0,
        vy: 0,
        hp: cfg.maxHp,
        angle: Math.PI / 2,
        spin: 0,
        phase: 1,
        attackTimer: 1.5,
        patternIndex: 0,
        dashTimer: 0,
        dashDirX: 0,
        dashDirY: 0,
        laserActive: 0,
        laserWarn: 0,
        laserAngle: 0,
        hitFlash: 0,
        telegraphPos: null,
      };
      this.ui.bossBarWrap.classList.remove('hidden');
      this.ui.bossName.textContent = cfg.name;
      this.burst(this.boss.x, this.boss.y, cfg.accent, 36, 260, 0.65);
      this.addShake(12);
    }

    spawnPickup(x, y) {
      const roll = Math.random();
      if (roll > 0.24) return;
      let kind = 'heal';
      const sub = Math.random();
      if (sub < 0.26) kind = 'heal';
      else if (sub < 0.44) kind = 'shield';
      else if (sub < 0.56) kind = 'emp';
      else if (sub < 0.72) kind = 'spread';
      else if (sub < 0.87) kind = 'twin';
      else kind = 'plasma';

      this.pickups.push({
        x: clamp(x, 60, WORLD_W - 60),
        y: clamp(y, 60, WORLD_H - 60),
        kind,
        r: 13,
        life: 11,
        bob: rand(0, TAU),
      });
    }

    spawnEnemyBullet(x, y, angle, speed, r = 6, color = '#fb7185', damage = 14) {
      this.enemyBullets.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r,
        color,
        damage,
        life: 4.5,
      });
    }

    burst(x, y, color, count = 10, maxSpeed = 160, life = 0.4) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const sp = rand(maxSpeed * 0.25, maxSpeed);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: rand(2, 5),
          color,
          life: rand(life * 0.5, life),
          maxLife: life,
        });
      }
    }

    spawnText(x, y, text, color = '#fff', size = 14) {
      this.floatTexts.push({ x, y, vy: -48, text, color, size, life: 0.9, maxLife: 0.9 });
    }

    addShake(mag) {
      this.shakeMag = Math.max(this.shakeMag, mag);
    }

    /* ---------------- Damage & Death ---------------- */

    damagePlayer(amount) {
      const p = this.player;
      if (p.invuln > 0 || this.state !== 'playing') return;

      p.shieldDelay = 3.2;
      p.hitFlash = 0.16;
      p.invuln = 0.42;
      this.combo = 1;
      this.comboTimer = 0;

      if (p.shield > 0) {
        const absorbed = Math.min(p.shield, amount);
        p.shield -= absorbed;
        const remainder = amount - absorbed;
        p.hp = Math.max(0, p.hp - remainder);
        this.sound.playPlayerHit(remainder <= 0);
        this.addShake(remainder > 0 ? 11 : 6);
        this.burst(p.x, p.y, remainder > 0 ? '#f43f5e' : '#38bdf8', 14, 190, 0.35);
      } else {
        p.hp = Math.max(0, p.hp - amount);
        this.sound.playPlayerHit(false);
        this.addShake(12);
        this.burst(p.x, p.y, '#f43f5e', 18, 220, 0.4);
      }

      if (p.hp <= 0) {
        this.triggerGameOver();
      }
    }

    damageEnemy(e, amount, crit = false) {
      if (e.hp <= 0) return;
      e.hp -= amount;
      e.hitFlash = 0.08;
      this.sound.playHit(crit);
      this.spawnText(
        e.x + rand(-10, 10),
        e.y - e.r - 4,
        `${Math.round(amount)}`,
        crit ? '#fde047' : '#e2e8f0',
        crit ? 16 : 12
      );

      if (e.hp <= 0) {
        this.killEnemy(e);
      }
    }

    killEnemy(e) {
      this.kills += 1;
      this.combo = Math.min(12, this.combo + 1);
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.comboTimer = 3.8;
      const pts = e.score * this.combo;
      this.score += pts;

      this.sound.playExplosion(e.type === 'heavy' || e.type === 'bomber' ? 'lg' : 'sm');
      this.addShake(e.type === 'heavy' ? 7 : 4);
      this.burst(e.x, e.y, e.color, e.type === 'heavy' ? 24 : 15, 220, 0.48);
      this.spawnText(e.x, e.y, `+${pts}`, '#fbbf24', 13);
      this.spawnPickup(e.x, e.y);

      if (e.type === 'splitter') {
        for (let i = 0; i < 2; i++) {
          const a = rand(0, TAU);
          this.spawnEnemy('swarmer', e.x + Math.cos(a) * 16, e.y + Math.sin(a) * 16, 0.9);
        }
      }
    }

    damageBoss(amount, crit = false) {
      const b = this.boss;
      if (!b || b.hp <= 0) return;
      b.hp -= amount;
      b.hitFlash = 0.06;
      this.sound.playHit(crit);

      if (crit) {
        this.spawnText(b.x + rand(-24, 24), b.y - b.radius, `${Math.round(amount)}!`, '#fde047', 16);
      }

      // Phase checks
      const ratio = b.hp / b.maxHp;
      if (b.id === 'overlord') {
        if (b.phase === 1 && ratio <= 0.66) {
          b.phase = 2;
          this.onBossPhaseChange('PHASE 2 — OVERDRIVE');
        } else if (b.phase === 2 && ratio <= 0.33) {
          b.phase = 3;
          this.onBossPhaseChange('PHASE 3 — APEX NOVA');
        }
      } else if (b.phase === 1 && ratio <= 0.5) {
        b.phase = 2;
        this.onBossPhaseChange('ENRAGED!');
      }

      if (b.hp <= 0) {
        this.killBoss();
      }
    }

    onBossPhaseChange(label) {
      const b = this.boss;
      this.enemyBullets = [];
      this.addShake(15);
      this.hitStop = 0.06;
      this.sound.playWarning();
      this.burst(b.x, b.y, b.accent, 34, 300, 0.65);
      this.spawnText(b.x, b.y - b.radius - 16, label, '#fda4af', 18);
      if (b.id === 'overlord' || b.id === 'driller') {
        this.spawnEnemy('swarmer', b.x - 90, b.y + 40, 1.1);
        this.spawnEnemy('swarmer', b.x + 90, b.y + 40, 1.1);
      }
    }

    killBoss() {
      const b = this.boss;
      this.boss = null;
      this.ui.bossBarWrap.classList.add('hidden');
      this.enemyBullets = [];
      this.enemies = [];
      this.hazards = [];
      this.score += b.score * this.combo;
      this.kills += 1;
      this.hitStop = 0.09;
      this.addShake(22);
      this.sound.playExplosion('boss');
      this.burst(b.x, b.y, b.color, 55, 360, 0.9);
      this.burst(b.x, b.y, '#fde047', 40, 290, 0.75);
      this.spawnText(b.x, b.y, `+${(b.score * this.combo).toLocaleString()}`, '#fde047', 24);
      this.levelClearTimer = 2.0;

      // Unlock next level
      const nextUnlock = Math.min(LEVELS.length, this.levelIndex + 2);
      if (nextUnlock > this.save.unlockedLevel) {
        this.save.unlockedLevel = nextUnlock;
      }
      if (this.score > this.save.bestScore) {
        this.save.bestScore = this.score;
      }
      this.persistSave();
    }

    triggerGameOver() {
      this.state = 'gameover';
      this.canvas.classList.remove('playing-cursor');
      this.mouse.down = false;
      this.sound.playExplosion('boss');
      this.burst(this.player.x, this.player.y, '#f43f5e', 45, 290, 0.75);
      if (this.score > this.save.bestScore) {
        this.save.bestScore = this.score;
        this.persistSave();
      }

      const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
      this.ui.gameOverStats.innerHTML = this.renderStatsTiles([
        ['SCORE', this.score.toLocaleString()],
        ['SECTOR', LEVELS[this.levelIndex].code],
        ['HOSTILES', this.kills],
        ['ACCURACY', `${acc}%`],
      ]);
      this.ui.gameOverOverlay.classList.remove('hidden');
    }

    openUpgradeScreen() {
      this.state = 'upgrade';
      this.canvas.classList.remove('playing-cursor');
      this.mouse.down = false;
      this.sound.playLevelClear();
      const lvl = LEVELS[this.levelIndex];
      this.ui.clearEyebrow.textContent = `${lvl.code} CLEARED — ${lvl.name}`;

      const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
      this.ui.clearStatsRow.innerHTML = `
        <span>SCORE <strong>${this.score.toLocaleString()}</strong></span>
        <span>KILLS <strong>${this.kills}</strong></span>
        <span>MAX COMBO <strong>x${this.maxCombo}</strong></span>
        <span>ACCURACY <strong>${acc}%</strong></span>
      `;

      // Pick 3 unique random upgrades
      const pool = [...UPGRADES];
      const picks = [];
      for (let i = 0; i < 3 && pool.length > 0; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        picks.push(pool.splice(idx, 1)[0]);
      }

      this.ui.upgradeGrid.innerHTML = '';
      for (const up of picks) {
        const card = document.createElement('button');
        card.className = 'upgrade-card';
        card.style.setProperty('--up-color', up.color);
        card.innerHTML = `
          <div class="upgrade-icon">${up.icon}</div>
          <div class="upgrade-tag">${up.tag}</div>
          <div class="upgrade-name">${up.name}</div>
          <div class="upgrade-desc">${up.desc}</div>
        `;
        card.addEventListener('click', () => {
          this.sound.playPickup();
          up.apply(this.player);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);
          this.player.shield = this.player.maxShield;
          this.sectorSnapshot = {
            score: this.score,
            kills: this.kills,
            shotsFired: this.shotsFired,
            shotsHit: this.shotsHit,
          };
          this.loadLevel(this.levelIndex + 1);
        });
        this.ui.upgradeGrid.appendChild(card);
      }

      this.ui.upgradeOverlay.classList.remove('hidden');
    }

    triggerVictory() {
      this.state = 'victory';
      this.canvas.classList.remove('playing-cursor');
      this.mouse.down = false;
      this.sound.playVictory();
      if (this.score > this.save.bestScore) {
        this.save.bestScore = this.score;
      }
      this.save.unlockedLevel = LEVELS.length;
      this.persistSave();

      const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
      let grade = 'B';
      if (this.score >= 55000 || (acc >= 55 && this.maxCombo >= 8)) grade = 'S';
      else if (this.score >= 32000 || acc >= 40) grade = 'A';
      else if (this.score < 16000) grade = 'C';

      const mins = Math.floor(this.runTime / 60);
      const secs = Math.floor(this.runTime % 60).toString().padStart(2, '0');
      this.ui.victoryGrade.textContent = grade;
      this.ui.victoryStats.innerHTML = this.renderStatsTiles([
        ['FINAL SCORE', this.score.toLocaleString()],
        ['TIME', `${mins}:${secs}`],
        ['ACCURACY', `${acc}%`],
        ['MAX COMBO', `x${this.maxCombo}`],
      ]);
      this.ui.victoryOverlay.classList.remove('hidden');
    }

    renderStatsTiles(items) {
      return items
        .map(
          ([label, val]) => `
        <div class="stat-tile">
          <div class="stat-tile-label">${label}</div>
          <div class="stat-tile-val">${val}</div>
        </div>`
        )
        .join('');
    }

    /* ---------------- Update Loop ---------------- */

    loop(now) {
      const rawDt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.time += rawDt;

      // Always drift stars for alive background
      this.updateStars(rawDt);

      if (this.state === 'playing') {
        if (this.hitStop > 0) {
          this.hitStop -= rawDt;
        } else {
          this.updateGame(rawDt);
        }
      } else {
        this.shakeMag = Math.max(0, this.shakeMag - rawDt * 30);
      }

      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }

    updateStars(dt) {
      for (const s of this.stars) {
        const speed = s.layer === 0 ? 10 : s.layer === 1 ? 24 : 46;
        s.y += speed * dt;
        if (s.y > WORLD_H) {
          s.y = -4;
          s.x = Math.random() * WORLD_W;
        }
      }
    }

    updateGame(dt) {
      this.runTime += dt;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 36);

      if (this.combo > 1) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 1;
          this.comboTimer = 0;
        }
      }

      this.updatePlayer(dt);
      this.updateWaveLogic(dt);
      this.updateHazards(dt);
      this.updateEnemies(dt);
      if (this.boss) this.updateBoss(dt);
      this.updateBullets(dt);
      this.updateEnemyBullets(dt);
      this.updatePickups(dt);
      this.updateEmpWaves(dt);
      this.updateParticles(dt);
      this.updateHUD();
    }

    updatePlayer(dt) {
      const p = this.player;
      p.invuln = Math.max(0, p.invuln - dt);
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      p.fireCooldown = Math.max(0, p.fireCooldown - dt);
      p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      p.recoil = Math.max(0, p.recoil - dt * 32);
      p.muzzleFlash = Math.max(0, p.muzzleFlash - dt);

      if (p.weaponTimer > 0) {
        p.weaponTimer -= dt;
        if (p.weaponTimer <= 0) {
          p.weapon = 'blaster';
        }
      }

      // Shield recharge
      if (p.shieldDelay > 0) {
        p.shieldDelay -= dt;
      } else if (p.shield < p.maxShield) {
        p.shield = Math.min(p.maxShield, p.shield + 14 * p.shieldRegenMult * dt);
      }

      // Movement
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        const dashSpeed = 860;
        p.vx = p.dashDirX * dashSpeed;
        p.vy = p.dashDirY * dashSpeed;
        this.afterimages.push({ x: p.x, y: p.y, angle: p.angle, alpha: 0.55 });
      } else {
        let ix = 0;
        let iy = 0;
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy += 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;

        if (ix !== 0 || iy !== 0) {
          const len = Math.hypot(ix, iy);
          ix /= len;
          iy /= len;
        }
        const targetVx = ix * p.baseSpeed * p.speedMult;
        const targetVy = iy * p.baseSpeed * p.speedMult;
        const lerp = 1 - Math.exp(-15 * dt);
        p.vx += (targetVx - p.vx) * lerp;
        p.vy += (targetVy - p.vy) * lerp;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Clamp to arena
      p.x = clamp(p.x, ARENA_PAD + p.radius, WORLD_W - ARENA_PAD - p.radius);
      p.y = clamp(p.y, ARENA_PAD + p.radius, WORLD_H - ARENA_PAD - p.radius);
      this.resolveObstacles(p);

      // Aim at mouse
      p.angle = angleTo(p.x, p.y, this.mouse.x, this.mouse.y);

      // Shoot
      if ((this.mouse.down || this.autoFire) && p.fireCooldown <= 0) {
        this.firePlayerWeapon();
      }

      // Homing missile pod
      if (p.missileLevel > 0 && (this.enemies.length > 0 || this.boss)) {
        p.missileTimer -= dt;
        if (p.missileTimer <= 0) {
          p.missileTimer = 1.45;
          this.fireHomingMissile();
        }
      }

      // Update thruster trail when moving
      if (Math.hypot(p.vx, p.vy) > 60 && Math.random() < 0.65) {
        this.particles.push({
          x: p.x - Math.cos(p.angle) * 16 + rand(-4, 4),
          y: p.y - Math.sin(p.angle) * 16 + rand(-4, 4),
          vx: -p.vx * 0.25 + rand(-25, 25),
          vy: -p.vy * 0.25 + rand(-25, 25),
          size: rand(2.5, 4.5),
          color: p.dashTimer > 0 ? '#a5f3fc' : '#38bdf8',
          life: 0.22,
          maxLife: 0.22,
        });
      }

      // Fade afterimages
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].alpha -= dt * 2.6;
        if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
      }
    }

    resolveObstacles(entity) {
      for (const o of this.obstacles) {
        const dx = entity.x - o.x;
        const dy = entity.y - o.y;
        const d = Math.hypot(dx, dy);
        const minDist = entity.radius + o.r;
        if (d < minDist && d > 0.001) {
          const push = minDist - d;
          entity.x += (dx / d) * push;
          entity.y += (dy / d) * push;
        }
      }
    }

    updateWaveLogic(dt) {
      const lvl = LEVELS[this.levelIndex];

      if (this.levelClearTimer > 0) {
        this.levelClearTimer -= dt;
        if (this.levelClearTimer <= 0) {
          if (this.levelIndex < LEVELS.length - 1) {
            this.openUpgradeScreen();
          } else {
            this.triggerVictory();
          }
        }
        return;
      }

      if (this.bossWarningTimer > 0) {
        this.bossWarningTimer -= dt;
        if (this.bossWarningTimer <= 0 && !this.bossSpawned) {
          this.spawnBoss();
        }
        return;
      }

      if (this.enemies.length === 0 && !this.boss) {
        if (this.waveIndex < lvl.waves.length) {
          this.waveDelay -= dt;
          if (this.waveDelay <= 0) {
            this.spawnWave(lvl.waves[this.waveIndex]);
            this.waveIndex += 1;
            this.waveDelay = 1.6;
          }
        } else if (!this.bossSpawned) {
          this.bossWarningTimer = 2.0;
          this.sound.playWarning();
          this.showBanner('WARNING — DREADNOUGHT', lvl.boss.name);
        }
      }
    }

    updateHazards(dt) {
      const lvl = LEVELS[this.levelIndex];
      if (!lvl.hazardType || this.levelClearTimer > 0) return;

      this.hazardCooldown -= dt;
      if (this.hazardCooldown <= 0 && (this.enemies.length > 0 || this.boss)) {
        this.hazardCooldown = lvl.id === 5 ? 5.2 : 6.4;
        const horizontal = Math.random() < 0.5;
        const pos = horizontal ? rand(130, WORLD_H - 130) : rand(160, WORLD_W - 160);
        this.hazards.push({
          type: lvl.hazardType,
          horizontal,
          pos,
          width: lvl.hazardType === 'solarFlare' ? 54 : 30,
          warn: 1.35,
          active: 0.72,
        });
      }

      const p = this.player;
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const h = this.hazards[i];
        if (h.warn > 0) {
          h.warn -= dt;
          if (h.warn <= 0) {
            this.sound.tone('sawtooth', 180, 90, 0.28, 0.06);
            this.addShake(5);
          }
        } else {
          h.active -= dt;
          const hit = h.horizontal
            ? Math.abs(p.y - h.pos) < h.width * 0.5 + p.radius * 0.65
            : Math.abs(p.x - h.pos) < h.width * 0.5 + p.radius * 0.65;
          if (hit) this.damagePlayer(18);
          if (h.active <= 0) this.hazards.splice(i, 1);
        }
      }
    }

    updateEnemies(dt) {
      const p = this.player;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.hp <= 0) {
          this.enemies.splice(i, 1);
          continue;
        }
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.spawnAnim > 0) e.spawnAnim = Math.max(0, e.spawnAnim - dt);
        if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          continue;
        }

        const toP = angleTo(e.x, e.y, p.x, p.y);
        const d = dist(e.x, e.y, p.x, p.y);
        e.angle = toP;

        // Movement by type
        if (e.type === 'swarmer') {
          e.vx = Math.cos(toP) * e.speed;
          e.vy = Math.sin(toP) * e.speed;
        } else if (e.type === 'scout') {
          const approach = d > 250 ? 1 : d < 150 ? -0.7 : 0;
          const strafe = toP + (Math.PI / 2) * e.strafeDir;
          e.vx = (Math.cos(toP) * approach + Math.cos(strafe) * 0.85) * e.speed;
          e.vy = (Math.sin(toP) * approach + Math.sin(strafe) * 0.85) * e.speed;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = rand(1.4, 2.2);
            this.spawnEnemyBullet(e.x, e.y, toP, 330, 5.5, '#38bdf8', 11);
          }
        } else if (e.type === 'turret') {
          e.vx = 0;
          e.vy = 0;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = 2.0;
            for (const off of [-0.22, 0, 0.22]) {
              this.spawnEnemyBullet(e.x, e.y, toP + off, 290, 6, '#facc15', 12);
            }
          }
        } else if (e.type === 'splitter') {
          e.vx = Math.cos(toP) * e.speed;
          e.vy = Math.sin(toP) * e.speed;
        } else if (e.type === 'heavy') {
          e.vx = Math.cos(toP) * e.speed;
          e.vy = Math.sin(toP) * e.speed;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = 2.1;
            for (let k = -2; k <= 2; k++) {
              this.spawnEnemyBullet(e.x, e.y, toP + k * 0.14, 300, 6.5, '#a5b4fc', 14);
            }
          }
        } else if (e.type === 'blinker') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.stateTimer = rand(2.4, 3.6);
            this.burst(e.x, e.y, '#2dd4bf', 10, 110, 0.3);
            const blinkA = rand(0, TAU);
            const blinkR = rand(190, 310);
            e.x = clamp(p.x + Math.cos(blinkA) * blinkR, 70, WORLD_W - 70);
            e.y = clamp(p.y + Math.sin(blinkA) * blinkR, 70, WORLD_H - 70);
            this.burst(e.x, e.y, '#2dd4bf', 12, 130, 0.35);
            e.fireTimer = 0.55;
          }
          e.vx = Math.cos(toP + Math.PI / 2) * e.speed * 0.6;
          e.vy = Math.sin(toP + Math.PI / 2) * e.speed * 0.6;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = 1.6;
            this.spawnEnemyBullet(e.x, e.y, toP - 0.1, 380, 5.5, '#2dd4bf', 12);
            this.spawnEnemyBullet(e.x, e.y, toP + 0.1, 380, 5.5, '#2dd4bf', 12);
          }
        } else if (e.type === 'sniper') {
          const keep = d < 320 ? -0.9 : d > 480 ? 0.6 : 0;
          e.vx = Math.cos(toP) * keep * e.speed;
          e.vy = Math.sin(toP) * keep * e.speed;
          if (e.aimTimer > 0) {
            e.aimTimer -= dt;
            e.vx = 0;
            e.vy = 0;
            if (e.aimTimer <= 0) {
              this.spawnEnemyBullet(e.x, e.y, e.aimAngle, 690, 6.5, '#fb7185', 20);
              this.sound.tone('sawtooth', 920, 260, 0.12, 0.045);
              e.fireTimer = 2.6;
            }
          } else {
            e.fireTimer -= dt;
            if (e.fireTimer <= 0) {
              e.aimTimer = 0.9;
              e.aimAngle = toP;
            }
          }
        } else if (e.type === 'bomber') {
          const strafe = toP + (Math.PI / 2) * e.strafeDir;
          e.vx = Math.cos(strafe) * e.speed * 0.75 + Math.cos(toP) * (d > 290 ? 45 : -30);
          e.vy = Math.sin(strafe) * e.speed * 0.75 + Math.sin(toP) * (d > 290 ? 45 : -30);
          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            e.fireTimer = 2.8;
            const ring = 10;
            for (let k = 0; k < ring; k++) {
              this.spawnEnemyBullet(e.x, e.y, (TAU / ring) * k + e.angle, 225, 6.5, '#e879f9', 14);
            }
          }
        }

        // Soft separation from other enemies
        for (let j = 0; j < this.enemies.length; j++) {
          if (i === j) continue;
          const other = this.enemies[j];
          const dx = e.x - other.x;
          const dy = e.y - other.y;
          const minD = e.r + other.r + 6;
          const dsq = dx * dx + dy * dy;
          if (dsq < minD * minD && dsq > 0.01) {
            const distVal = Math.sqrt(dsq);
            const push = (minD - distVal) * 2.5;
            e.vx += (dx / distVal) * push;
            e.vy += (dy / distVal) * push;
          }
        }

        e.x = clamp(e.x + e.vx * dt, ARENA_PAD + e.r, WORLD_W - ARENA_PAD - e.r);
        e.y = clamp(e.y + e.vy * dt, ARENA_PAD + e.r, WORLD_H - ARENA_PAD - e.r);

        // Obstacles
        for (const o of this.obstacles) {
          const dx = e.x - o.x;
          const dy = e.y - o.y;
          const dd = Math.hypot(dx, dy);
          const md = e.r + o.r;
          if (dd < md && dd > 0.01) {
            e.x += (dx / dd) * (md - dd);
            e.y += (dy / dd) * (md - dd);
          }
        }

        // Contact damage with player
        if (d < e.r + p.radius) {
          this.damagePlayer(16);
        }
      }
    }

    updateBoss(dt) {
      const b = this.boss;
      const p = this.player;
      b.hitFlash = Math.max(0, b.hitFlash - dt);
      b.spin += dt * (b.phase === 3 ? 3.2 : b.phase === 2 ? 2.1 : 1.3);
      const toP = angleTo(b.x, b.y, p.x, p.y);
      b.angle = toP;

      // Active dash movement
      if (b.dashTimer > 0) {
        b.dashTimer -= dt;
        b.x += b.dashDirX * 520 * dt;
        b.y += b.dashDirY * 520 * dt;
        this.particles.push({
          x: b.x + rand(-20, 20),
          y: b.y + rand(-20, 20),
          vx: 0,
          vy: 0,
          size: 8,
          color: b.accent,
          life: 0.25,
          maxLife: 0.25,
        });
      } else {
        // Orbit / chase gently around upper-mid arena
        const desiredX = p.x + Math.cos(this.time * 0.7) * 210;
        const desiredY = clamp(p.y * 0.45 + 110, 120, WORLD_H - 180);
        const moveA = angleTo(b.x, b.y, desiredX, desiredY);
        const distTarget = dist(b.x, b.y, desiredX, desiredY);
        const moveSpd = Math.min(b.speed * (b.phase === 3 ? 1.3 : 1), distTarget * 1.4);
        b.x += Math.cos(moveA) * moveSpd * dt;
        b.y += Math.sin(moveA) * moveSpd * dt;
      }

      b.x = clamp(b.x, ARENA_PAD + b.radius + 10, WORLD_W - ARENA_PAD - b.radius - 10);
      b.y = clamp(b.y, ARENA_PAD + b.radius + 10, WORLD_H - ARENA_PAD - b.radius - 10);

      // Sweeping beam attack (Matrix / Overlord)
      if (b.laserWarn > 0) {
        b.laserWarn -= dt;
        if (b.laserWarn <= 0) {
          b.laserActive = 0.7;
          this.sound.tone('sawtooth', 260, 110, 0.45, 0.08);
          this.addShake(8);
        }
      } else if (b.laserActive > 0) {
        b.laserActive -= dt;
        b.laserAngle += dt * 0.55;
        // Distance from point to beam line
        for (let k = 0; k < 2; k++) {
          const ang = b.laserAngle + k * Math.PI * 0.5;
          const lx = Math.cos(ang);
          const ly = Math.sin(ang);
          const px = p.x - b.x;
          const py = p.y - b.y;
          const perp = Math.abs(px * -ly + py * lx);
          if (perp < 16 + p.radius * 0.55) {
            this.damagePlayer(18);
          }
        }
      }

      // Pattern scheduler
      b.attackTimer -= dt;
      if (b.attackTimer <= 0) {
        const pat = b.patternIndex % 3;
        b.patternIndex += 1;

        if (b.id === 'gatekeeper') {
          if (pat === 0) {
            for (let k = 0; k < 14; k++) {
              this.spawnEnemyBullet(b.x, b.y, b.spin + (TAU / 14) * k, 240, 7, b.color, 13);
            }
            b.attackTimer = b.phase === 2 ? 1.1 : 1.45;
          } else if (pat === 1) {
            for (let k = -2; k <= 2; k++) {
              this.spawnEnemyBullet(b.x, b.y, toP + k * 0.16, 360, 7, b.accent, 14);
            }
            b.attackTimer = b.phase === 2 ? 0.95 : 1.3;
          } else {
            b.dashTimer = 0.36;
            b.dashDirX = Math.cos(toP);
            b.dashDirY = Math.sin(toP);
            this.addShake(6);
            b.attackTimer = 1.4;
          }
        } else if (b.id === 'driller') {
          if (pat === 0) {
            const count = b.phase === 2 ? 18 : 12;
            for (let k = 0; k < count; k++) {
              this.spawnEnemyBullet(b.x, b.y, b.spin + (TAU / count) * k, 230, 8, '#f59e0b', 15);
            }
            b.attackTimer = 1.15;
          } else if (pat === 1) {
            for (let k = -3; k <= 3; k++) {
              this.spawnEnemyBullet(b.x, b.y, toP + k * 0.13, 330, 7, '#ef4444', 15);
            }
            b.attackTimer = 1.05;
          } else {
            if (this.enemies.length < 4) {
              this.spawnEnemy('swarmer', b.x - 50, b.y, 1.0);
              this.spawnEnemy('swarmer', b.x + 50, b.y, 1.0);
            }
            b.attackTimer = 1.6;
          }
        } else if (b.id === 'matrix') {
          if (pat === 0) {
            this.burst(b.x, b.y, b.color, 18, 180, 0.4);
            b.x = clamp(rand(220, WORLD_W - 220), 140, WORLD_W - 140);
            b.y = clamp(rand(130, WORLD_H - 220), 130, WORLD_H - 180);
            this.burst(b.x, b.y, b.accent, 22, 220, 0.45);
            for (let k = 0; k < 12; k++) {
              this.spawnEnemyBullet(b.x, b.y, (TAU / 12) * k + b.spin, 260, 6.5, b.accent, 14);
            }
            b.attackTimer = 1.25;
          } else if (pat === 1) {
            b.laserWarn = 0.9;
            b.laserAngle = toP + 0.3;
            b.attackTimer = 2.0;
          } else {
            for (let k = -2; k <= 2; k++) {
              this.spawnEnemyBullet(b.x, b.y, toP + k * 0.12, 410, 6.5, '#34d399', 14);
            }
            b.attackTimer = 1.0;
          }
        } else if (b.id === 'helios') {
          if (pat === 0) {
            const rings = b.phase === 2 ? 22 : 16;
            for (let k = 0; k < rings; k++) {
              this.spawnEnemyBullet(b.x, b.y, b.spin + (TAU / rings) * k, 250, 7.5, '#fbbf24', 16);
            }
            b.attackTimer = b.phase === 2 ? 0.9 : 1.25;
          } else if (pat === 1) {
            for (let k = 0; k < 16; k++) {
              this.spawnEnemyBullet(b.x, b.y, -b.spin + (TAU / 16) * k, 290, 7, '#f43f5e', 16);
            }
            b.attackTimer = 0.95;
          } else {
            b.dashTimer = 0.38;
            b.dashDirX = Math.cos(toP);
            b.dashDirY = Math.sin(toP);
            for (let k = -2; k <= 2; k++) {
              this.spawnEnemyBullet(b.x, b.y, toP + k * 0.18, 370, 7, '#fb923c', 16);
            }
            b.attackTimer = 1.3;
          }
        } else {
          // OVERLORD-X (Final Boss)
          if (pat === 0) {
            const count = b.phase === 3 ? 26 : b.phase === 2 ? 20 : 16;
            for (let k = 0; k < count; k++) {
              this.spawnEnemyBullet(b.x, b.y, b.spin + (TAU / count) * k, 260, 7.5, b.phase === 3 ? '#f43f5e' : '#c084fc', 17);
            }
            b.attackTimer = b.phase === 3 ? 0.8 : 1.15;
          } else if (pat === 1) {
            if (b.phase >= 2) {
              b.laserWarn = 0.85;
              b.laserAngle = toP + 0.25;
              b.attackTimer = 1.85;
            } else {
              for (let k = -3; k <= 3; k++) {
                this.spawnEnemyBullet(b.x, b.y, toP + k * 0.14, 390, 7, '#f472b6', 16);
              }
              b.attackTimer = 1.0;
            }
          } else {
            if (b.phase >= 2) {
              b.dashTimer = 0.34;
              b.dashDirX = Math.cos(toP);
              b.dashDirY = Math.sin(toP);
            }
            for (let k = -3; k <= 3; k++) {
              this.spawnEnemyBullet(b.x, b.y, toP + k * 0.16, 420, 7, '#f472b6', 16);
            }
            if (b.phase === 3 && this.enemies.length < 4) {
              this.spawnEnemy('blinker', b.x - 80, b.y + 40, 1.0);
            }
            b.attackTimer = b.phase === 3 ? 0.95 : 1.3;
          }
        }
      }

      if (dist(b.x, b.y, p.x, p.y) < b.radius + p.radius) {
        this.damagePlayer(22);
      }
    }

    updateBullets(dt) {
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.life -= dt;
        if (b.life <= 0) {
          this.bullets.splice(i, 1);
          continue;
        }

        // Homing steering
        if (b.homing) {
          let target = this.boss;
          let bestD = target ? dist(b.x, b.y, target.x, target.y) : Infinity;
          for (const e of this.enemies) {
            const d = dist(b.x, b.y, e.x, e.y);
            if (d < bestD) {
              bestD = d;
              target = e;
            }
          }
          if (target) {
            const desired = angleTo(b.x, b.y, target.x, target.y);
            const cur = Math.atan2(b.vy, b.vx);
            let diff = desired - cur;
            while (diff > Math.PI) diff -= TAU;
            while (diff < -Math.PI) diff += TAU;
            const next = cur + clamp(diff, -5.5 * dt, 5.5 * dt);
            const spd = Math.min(590, Math.hypot(b.vx, b.vy) + 260 * dt);
            b.vx = Math.cos(next) * spd;
            b.vy = Math.sin(next) * spd;
          }
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Arena wall check
        if (b.x < ARENA_PAD || b.x > WORLD_W - ARENA_PAD || b.y < ARENA_PAD || b.y > WORLD_H - ARENA_PAD) {
          this.burst(b.x, b.y, b.color, 3, 70, 0.16);
          this.bullets.splice(i, 1);
          continue;
        }

        // Obstacles
        let hitObs = false;
        for (let oi = this.obstacles.length - 1; oi >= 0; oi--) {
          const o = this.obstacles[oi];
          if (distSq(b.x, b.y, o.x, o.y) < (b.r + o.r) * (b.r + o.r)) {
            hitObs = true;
            this.burst(b.x, b.y, b.color, 4, 80, 0.18);
            if (o.destructible) {
              o.hp -= b.damage;
              o.hitFlash = 0.08;
              if (o.hp <= 0) {
                this.sound.playExplosion('sm');
                this.burst(o.x, o.y, '#fb923c', 18, 190, 0.45);
                this.obstacles.splice(oi, 1);
              }
            }
            break;
          }
        }
        if (hitObs) {
          this.bullets.splice(i, 1);
          continue;
        }

        // Hit boss
        if (this.boss && !b.hitIds.has('boss')) {
          if (distSq(b.x, b.y, this.boss.x, this.boss.y) < (b.r + this.boss.radius) * (b.r + this.boss.radius)) {
            b.hitIds.add('boss');
            this.shotsHit += 1;
            this.damageBoss(b.damage, b.crit);
            this.burst(b.x, b.y, b.color, 5, 110, 0.2);
            if (b.pierce <= 0) {
              this.bullets.splice(i, 1);
              continue;
            }
            b.pierce -= 1;
          }
        }

        // Hit enemies
        let removed = false;
        for (const e of this.enemies) {
          if (e.hp <= 0 || b.hitIds.has(e.id)) continue;
          if (distSq(b.x, b.y, e.x, e.y) < (b.r + e.r) * (b.r + e.r)) {
            b.hitIds.add(e.id);
            this.shotsHit += 1;
            this.damageEnemy(e, b.damage, b.crit);
            this.burst(b.x, b.y, b.color, 5, 110, 0.2);
            if (b.pierce <= 0) {
              this.bullets.splice(i, 1);
              removed = true;
              break;
            }
            b.pierce -= 1;
          }
        }
        if (removed) continue;
      }
    }

    updateEnemyBullets(dt) {
      const p = this.player;
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (
          b.life <= 0 ||
          b.x < ARENA_PAD ||
          b.x > WORLD_W - ARENA_PAD ||
          b.y < ARENA_PAD ||
          b.y > WORLD_H - ARENA_PAD
        ) {
          this.enemyBullets.splice(i, 1);
          continue;
        }

        let hitObs = false;
        for (const o of this.obstacles) {
          if (distSq(b.x, b.y, o.x, o.y) < (b.r + o.r) * (b.r + o.r)) {
            hitObs = true;
            this.burst(b.x, b.y, b.color, 3, 60, 0.16);
            break;
          }
        }
        if (hitObs) {
          this.enemyBullets.splice(i, 1);
          continue;
        }

        if (distSq(b.x, b.y, p.x, p.y) < (b.r + p.radius * 0.72) * (b.r + p.radius * 0.72)) {
          this.enemyBullets.splice(i, 1);
          this.damagePlayer(b.damage);
        }
      }
    }

    updatePickups(dt) {
      const p = this.player;
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        pk.life -= dt;
        pk.bob += dt * 4.5;
        if (pk.life <= 0) {
          this.pickups.splice(i, 1);
          continue;
        }

        const d = dist(pk.x, pk.y, p.x, p.y);
        // Gentle magnetic pull when near
        if (d < 120) {
          const a = angleTo(pk.x, pk.y, p.x, p.y);
          pk.x += Math.cos(a) * 280 * dt;
          pk.y += Math.sin(a) * 280 * dt;
        }

        if (d < p.radius + pk.r + 6) {
          this.sound.playPickup();
          if (pk.kind === 'heal') {
            p.hp = Math.min(p.maxHp, p.hp + 28);
            this.spawnText(pk.x, pk.y, '+28 HULL', '#34d399', 14);
          } else if (pk.kind === 'shield') {
            p.shield = p.maxShield;
            this.spawnText(pk.x, pk.y, 'SHIELD FULL', '#38bdf8', 14);
          } else if (pk.kind === 'emp') {
            p.bombs = Math.min(p.maxBombs, p.bombs + 1);
            this.spawnText(pk.x, pk.y, '+1 EMP', '#c084fc', 14);
          } else {
            p.weapon = pk.kind;
            p.weaponTimer = 14;
            this.spawnText(pk.x, pk.y, `${WEAPON_META[pk.kind].label}!`, WEAPON_META[pk.kind].color, 15);
          }
          this.burst(pk.x, pk.y, '#fde047', 10, 140, 0.35);
          this.pickups.splice(i, 1);
        }
      }
    }

    updateEmpWaves(dt) {
      for (let i = this.empWaves.length - 1; i >= 0; i--) {
        const w = this.empWaves[i];
        w.r += 1180 * dt;
        w.alpha = Math.max(0, 1 - w.r / w.maxR);
        if (w.r >= w.maxR) this.empWaves.splice(i, 1);
      }
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.25, dt);
        pt.vy *= Math.pow(0.25, dt);
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.life -= dt;
        ft.y += ft.vy * dt;
        ft.vy *= Math.pow(0.35, dt);
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      for (const o of this.obstacles) {
        if (o.hitFlash > 0) o.hitFlash -= dt;
      }
    }

    updateHUD() {
      const p = this.player;
      const lvl = LEVELS[this.levelIndex];
      this.ui.hpText.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
      this.ui.hpFill.style.width = `${clamp((p.hp / p.maxHp) * 100, 0, 100)}%`;
      this.ui.shieldText.textContent = `${Math.ceil(p.shield)} / ${p.maxShield}`;
      this.ui.shieldFill.style.width = `${clamp((p.shield / p.maxShield) * 100, 0, 100)}%`;

      const wm = WEAPON_META[p.weapon] || WEAPON_META.blaster;
      this.ui.weaponPill.textContent =
        p.weaponTimer > 0 ? `${wm.label} ${Math.ceil(p.weaponTimer)}s` : wm.label;
      this.ui.weaponPill.style.borderColor = wm.color;
      this.ui.weaponPill.style.color = wm.color;

      this.ui.bombPill.textContent = `EMP [E] x${p.bombs}`;
      this.ui.dashPill.textContent =
        p.dashCooldown > 0 ? `DASH ${p.dashCooldown.toFixed(1)}s` : 'DASH READY';
      this.ui.dashPill.classList.toggle('pill-cooldown', p.dashCooldown > 0);

      if (this.boss) {
        this.ui.waveStatus.textContent = 'BOSS ENGAGED';
        this.ui.bossFill.style.width = `${clamp((this.boss.hp / this.boss.maxHp) * 100, 0, 100)}%`;
      } else if (this.bossWarningTimer > 0) {
        this.ui.waveStatus.textContent = 'INCOMING BOSS...';
      } else if (this.levelClearTimer > 0) {
        this.ui.waveStatus.textContent = 'SECTOR CLEAR!';
      } else {
        this.ui.waveStatus.textContent = `WAVE ${Math.max(1, this.waveIndex)} / ${lvl.waves.length}`;
      }

      this.ui.scoreText.textContent = this.score.toLocaleString();
      if (this.combo > 1) {
        this.ui.comboWrap.classList.remove('hidden');
        this.ui.comboText.textContent = `x${this.combo}`;
        this.ui.comboFill.style.width = `${clamp((this.comboTimer / 3.8) * 100, 0, 100)}%`;
      } else {
        this.ui.comboWrap.classList.add('hidden');
      }

      const hostiles = this.enemies.length + (this.boss ? 1 : 0);
      this.ui.enemiesLeft.textContent = `HOSTILES: ${hostiles}`;
    }

    /* ---------------- Rendering ---------------- */

    render() {
      const ctx = this.ctx;
      const lvl = LEVELS[this.state === 'title' ? this.selectedLevelIndex : this.levelIndex];
      const theme = lvl.theme;

      // Full viewport deep backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, this.viewH);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // Nebula glows in viewport space
      ctx.save();
      const nebA = ctx.createRadialGradient(
        this.viewW * 0.2,
        this.viewH * 0.25,
        20,
        this.viewW * 0.2,
        this.viewH * 0.25,
        Math.max(this.viewW, this.viewH) * 0.55
      );
      nebA.addColorStop(0, theme.nebulaA);
      nebA.addColorStop(1, 'transparent');
      ctx.fillStyle = nebA;
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      const nebB = ctx.createRadialGradient(
        this.viewW * 0.82,
        this.viewH * 0.78,
        20,
        this.viewW * 0.82,
        this.viewH * 0.78,
        Math.max(this.viewW, this.viewH) * 0.5
      );
      nebB.addColorStop(0, theme.nebulaB);
      nebB.addColorStop(1, 'transparent');
      ctx.fillStyle = nebB;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();

      // World transform + camera shake
      const shakeX = this.shakeMag > 0.2 ? rand(-this.shakeMag, this.shakeMag) : 0;
      const shakeY = this.shakeMag > 0.2 ? rand(-this.shakeMag, this.shakeMag) : 0;

      ctx.save();
      ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
      ctx.scale(this.scale, this.scale);

      // Arena stars
      this.renderStars(ctx, theme.starColor);

      // Arena tactical grid
      this.renderArenaGrid(ctx, theme);

      if (this.state === 'title') {
        this.renderAttractScene(ctx, lvl);
      } else {
        this.renderHazards(ctx);
        this.renderObstacles(ctx, theme);
        this.renderPickups(ctx);
        this.renderEmpWaves(ctx);
        this.renderParticles(ctx);
        this.renderAfterimages(ctx);
        this.renderEnemyBullets(ctx);
        this.renderEnemies(ctx);
        if (this.boss) this.renderBoss(ctx);
        this.renderBullets(ctx);
        if (this.player) this.renderPlayer(ctx);
        this.renderFloatTexts(ctx);
        if (this.state === 'playing') this.renderReticle(ctx);
      }

      ctx.restore();
    }

    renderStars(ctx, color) {
      ctx.fillStyle = color;
      for (const s of this.stars) {
        const twinkle = 0.75 + 0.25 * Math.sin(this.time * 2.5 + s.twinkle);
        ctx.globalAlpha = s.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    renderArenaGrid(ctx, theme) {
      const step = 64;
      ctx.strokeStyle = theme.gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = ARENA_PAD; x <= WORLD_W - ARENA_PAD; x += step) {
        ctx.moveTo(x, ARENA_PAD);
        ctx.lineTo(x, WORLD_H - ARENA_PAD);
      }
      for (let y = ARENA_PAD; y <= WORLD_H - ARENA_PAD; y += step) {
        ctx.moveTo(ARENA_PAD, y);
        ctx.lineTo(WORLD_W - ARENA_PAD, y);
      }
      ctx.stroke();

      // Arena border frame
      ctx.save();
      ctx.strokeStyle = theme.borderColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = theme.borderColor;
      ctx.shadowBlur = 16;
      ctx.strokeRect(ARENA_PAD, ARENA_PAD, WORLD_W - ARENA_PAD * 2, WORLD_H - ARENA_PAD * 2);
      ctx.restore();
    }

    renderAttractScene(ctx, lvl) {
      // Decorative preview obstacles
      for (const o of lvl.arenaObstacles) {
        const x = WORLD_W * o.rx;
        const y = WORLD_H * o.ry;
        ctx.save();
        ctx.fillStyle = lvl.theme.obstacleFill;
        ctx.strokeStyle = lvl.theme.obstacleStroke;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        this.drawHex(ctx, x, y, o.r);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Gently patrolling silhouette ship
      const px = WORLD_W * 0.5 + Math.cos(this.time * 0.55) * 280;
      const py = WORLD_H * 0.5 + Math.sin(this.time * 1.1) * 110;
      const ang = Math.atan2(Math.cos(this.time * 1.1) * 110 * 1.1, -Math.sin(this.time * 0.55) * 280 * 0.55);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.shadowColor = lvl.accent;
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-14, -13);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, 13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    renderObstacles(ctx, theme) {
      for (const o of this.obstacles) {
        ctx.save();
        ctx.fillStyle = o.hitFlash > 0 ? '#fde047' : theme.obstacleFill;
        ctx.strokeStyle = o.destructible ? '#fb923c' : theme.obstacleStroke;
        ctx.lineWidth = o.destructible ? 2.5 : 2;
        ctx.shadowColor = theme.obstacleStroke;
        ctx.shadowBlur = 10;
        this.drawHex(ctx, o.x, o.y, o.r);
        ctx.fill();
        ctx.stroke();

        // Inner bevel
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.2;
        this.drawHex(ctx, o.x, o.y, o.r * 0.62);
        ctx.stroke();

        if (o.destructible && o.hp < o.maxHp) {
          const frac = clamp(o.hp / o.maxHp, 0, 1);
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(o.x - 18, o.y + o.r + 6, 36, 4);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(o.x - 18, o.y + o.r + 6, 36 * frac, 4);
        }
        ctx.restore();
      }
    }

    renderHazards(ctx) {
      for (const h of this.hazards) {
        ctx.save();
        const isWarn = h.warn > 0;
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(this.time * 18));
        if (h.horizontal) {
          const y = h.pos - h.width / 2;
          if (isWarn) {
            ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + pulse * 0.14})`;
            ctx.fillRect(ARENA_PAD, y, WORLD_W - ARENA_PAD * 2, h.width);
            ctx.strokeStyle = '#fb7185';
            ctx.setLineDash([12, 10]);
            ctx.lineWidth = 2;
            ctx.strokeRect(ARENA_PAD, y, WORLD_W - ARENA_PAD * 2, h.width);
          } else {
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 24;
            ctx.fillStyle = h.type === 'solarFlare' ? 'rgba(251, 146, 60, 0.85)' : 'rgba(52, 211, 153, 0.85)';
            ctx.fillRect(ARENA_PAD, y, WORLD_W - ARENA_PAD * 2, h.width);
            ctx.fillStyle = '#fff';
            ctx.fillRect(ARENA_PAD, h.pos - 5, WORLD_W - ARENA_PAD * 2, 10);
          }
        } else {
          const x = h.pos - h.width / 2;
          if (isWarn) {
            ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + pulse * 0.14})`;
            ctx.fillRect(x, ARENA_PAD, h.width, WORLD_H - ARENA_PAD * 2);
            ctx.strokeStyle = '#fb7185';
            ctx.setLineDash([12, 10]);
            ctx.lineWidth = 2;
            ctx.strokeRect(x, ARENA_PAD, h.width, WORLD_H - ARENA_PAD * 2);
          } else {
            ctx.shadowColor = '#f43f5e';
            ctx.shadowBlur = 24;
            ctx.fillStyle = h.type === 'solarFlare' ? 'rgba(251, 146, 60, 0.85)' : 'rgba(52, 211, 153, 0.85)';
            ctx.fillRect(x, ARENA_PAD, h.width, WORLD_H - ARENA_PAD * 2);
            ctx.fillStyle = '#fff';
            ctx.fillRect(h.pos - 5, ARENA_PAD, 10, WORLD_H - ARENA_PAD * 2);
          }
        }
        ctx.restore();
      }
    }

    renderPickups(ctx) {
      const icons = {
        heal: { c: '#34d399', t: '+' },
        shield: { c: '#38bdf8', t: 'S' },
        emp: { c: '#c084fc', t: 'E' },
        spread: { c: '#fbbf24', t: 'W' },
        twin: { c: '#34d399', t: '2' },
        plasma: { c: '#f472b6', t: 'P' },
      };
      for (const pk of this.pickups) {
        const meta = icons[pk.kind] || icons.heal;
        const y = pk.y + Math.sin(pk.bob) * 3.5;
        ctx.save();
        if (pk.life < 3 && Math.floor(this.time * 12) % 2 === 0) ctx.globalAlpha = 0.4;
        ctx.shadowColor = meta.c;
        ctx.shadowBlur = 16;
        ctx.fillStyle = 'rgba(10, 16, 32, 0.9)';
        ctx.strokeStyle = meta.c;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pk.x, y, pk.r, 0, TAU);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = meta.c;
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.t, pk.x, y + 0.5);
        ctx.restore();
      }
    }

    renderEmpWaves(ctx) {
      for (const w of this.empWaves) {
        ctx.save();
        ctx.globalAlpha = w.alpha;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 8 * w.alpha + 2;
        ctx.shadowColor = w.color;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }

    renderAfterimages(ctx) {
      for (const a of this.afterimages) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.angle);
        ctx.globalAlpha = a.alpha * 0.55;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-13, -12);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-13, 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    renderPlayer(ctx) {
      const p = this.player;
      ctx.save();
      if (p.invuln > 0 && Math.floor(this.time * 18) % 2 === 0 && p.dashTimer <= 0) {
        ctx.globalAlpha = 0.55;
      }

      // Shield halo
      if (p.shield > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 7, 0, TAU);
        ctx.stroke();
      }

      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      const kick = -p.recoil;

      // Engine glow
      ctx.fillStyle = p.dashTimer > 0 ? '#a5f3fc' : '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(-10 + kick, -5);
      ctx.lineTo(-22 - rand(2, 9) + kick, 0);
      ctx.lineTo(-10 + kick, 5);
      ctx.closePath();
      ctx.fill();

      // Ship hull
      ctx.fillStyle = p.hitFlash > 0 ? '#fff' : '#e0f2fe';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(21 + kick, 0);
      ctx.lineTo(-12 + kick, -14);
      ctx.lineTo(-6 + kick, -5);
      ctx.lineTo(-12 + kick, 0);
      ctx.lineTo(-6 + kick, 5);
      ctx.lineTo(-12 + kick, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit core
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.ellipse(4 + kick, 0, 6, 3.2, 0, 0, TAU);
      ctx.fill();

      // Muzzle flash
      if (p.muzzleFlash > 0) {
        ctx.fillStyle = '#fff';
        ctx.shadowColor = WEAPON_META[p.weapon].color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(24 + kick, 0, 7, 0, TAU);
        ctx.fill();
      }

      ctx.restore();
    }

    renderEnemies(ctx) {
      for (const e of this.enemies) {
        // Sniper laser telegraph line
        if (e.type === 'sniper' && e.aimTimer > 0) {
          ctx.save();
          ctx.strokeStyle = `rgba(251, 113, 133, ${0.4 + (1 - e.aimTimer / 0.9) * 0.55})`;
          ctx.lineWidth = 1.5 + (1 - e.aimTimer / 0.9) * 2;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + Math.cos(e.aimAngle) * 1200, e.y + Math.sin(e.aimAngle) * 1200);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(e.x, e.y);
        if (e.spawnAnim > 0) {
          const s = 1 - e.spawnAnim * 1.2;
          ctx.scale(s, s);
        }
        ctx.rotate(e.angle);

        const fill = e.hitFlash > 0 ? '#ffffff' : e.color;
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;

        if (e.type === 'scout' || e.type === 'blinker') {
          ctx.beginPath();
          ctx.moveTo(e.r + 3, 0);
          ctx.lineTo(-e.r, -e.r * 0.78);
          ctx.lineTo(-e.r * 0.45, 0);
          ctx.lineTo(-e.r, e.r * 0.78);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (e.type === 'swarmer') {
          ctx.beginPath();
          ctx.moveTo(e.r + 2, 0);
          ctx.lineTo(-e.r * 0.8, -e.r * 0.7);
          ctx.lineTo(-e.r * 0.8, e.r * 0.7);
          ctx.closePath();
          ctx.fill();
        } else if (e.type === 'turret') {
          this.drawHex(ctx, 0, 0, e.r);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, -5, e.r + 5, 10);
        } else if (e.type === 'splitter') {
          ctx.rotate(this.time * 1.8);
          ctx.beginPath();
          ctx.moveTo(0, -e.r);
          ctx.lineTo(e.r, 0);
          ctx.lineTo(0, e.r);
          ctx.lineTo(-e.r, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (e.type === 'heavy') {
          this.drawHex(ctx, 0, 0, e.r);
          ctx.fill();
          ctx.stroke();
          // Front shield arc
          ctx.strokeStyle = '#c7d2fe';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, e.r + 5, -0.9, 0.9);
          ctx.stroke();
        } else if (e.type === 'sniper') {
          ctx.beginPath();
          ctx.moveTo(e.r + 9, 0);
          ctx.lineTo(-e.r, -e.r * 0.55);
          ctx.lineTo(-e.r * 0.6, 0);
          ctx.lineTo(-e.r, e.r * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // bomber
          ctx.beginPath();
          ctx.arc(0, 0, e.r, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(0, 0, e.r * 0.36, 0, TAU);
          ctx.fill();
        }

        ctx.restore();

        // Compact HP bar when damaged
        if (e.hp < e.maxHp) {
          const w = e.r * 2;
          const frac = clamp(e.hp / e.maxHp, 0, 1);
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(e.x - w / 2, e.y - e.r - 10, w, 4);
          ctx.fillStyle = e.color;
          ctx.fillRect(e.x - w / 2, e.y - e.r - 10, w * frac, 4);
        }
      }
    }

    renderBoss(ctx) {
      const b = this.boss;

      // Laser warning / beam
      if (b.laserWarn > 0 || b.laserActive > 0) {
        ctx.save();
        for (let k = 0; k < 2; k++) {
          const ang = b.laserAngle + k * Math.PI * 0.5;
          ctx.beginPath();
          ctx.moveTo(b.x - Math.cos(ang) * 1400, b.y - Math.sin(ang) * 1400);
          ctx.lineTo(b.x + Math.cos(ang) * 1400, b.y + Math.sin(ang) * 1400);
          if (b.laserWarn > 0) {
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
            ctx.lineWidth = 4;
            ctx.setLineDash([16, 12]);
            ctx.stroke();
          } else {
            ctx.strokeStyle = b.accent;
            ctx.lineWidth = 26;
            ctx.shadowColor = b.accent;
            ctx.shadowBlur = 24;
            ctx.stroke();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 9;
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(b.x, b.y);

      // Outer rotating ring
      ctx.save();
      ctx.rotate(b.spin);
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 4;
      ctx.shadowColor = b.accent;
      ctx.shadowBlur = 22;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, b.radius + 14, 0, TAU);
      ctx.stroke();
      ctx.restore();

      // Hull octagon/hex
      ctx.rotate(-b.spin * 0.45);
      ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.color;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 26;
      this.drawHex(ctx, 0, 0, b.radius, 8);
      ctx.fill();
      ctx.stroke();

      // Inner pulsing core
      ctx.fillStyle = b.phase >= 2 ? '#fde047' : b.accent;
      const coreR = b.radius * (0.36 + 0.06 * Math.sin(this.time * 8));
      ctx.beginPath();
      ctx.arc(0, 0, coreR, 0, TAU);
      ctx.fill();

      ctx.restore();
    }

    renderBullets(ctx) {
      for (const b of this.bullets) {
        ctx.save();
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;
        const ang = Math.atan2(b.vy, b.vx);
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        if (b.homing) {
          ctx.beginPath();
          ctx.moveTo(9, 0);
          ctx.lineTo(-6, -5);
          ctx.lineTo(-3, 0);
          ctx.lineTo(-6, 5);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.roundRect(-b.r * 1.9, -b.r * 0.62, b.r * 3.8, b.r * 1.24, b.r);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    renderEnemyBullets(ctx) {
      for (const b of this.enemyBullets) {
        ctx.save();
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.42, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    renderParticles(ctx) {
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    renderFloatTexts(ctx) {
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
        ctx.font = `800 ${ft.size}px "Cascadia Mono", Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 6;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }

    renderReticle(ctx) {
      const mx = this.mouse.x;
      const my = this.mouse.y;
      const p = this.player;
      const r = 11 + p.recoil * 1.1;

      ctx.save();
      ctx.translate(mx, my);
      ctx.strokeStyle = this.mouse.down || this.autoFire ? '#fde047' : '#e0f2fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r - 5, 0);
      ctx.lineTo(-r + 3, 0);
      ctx.moveTo(r - 3, 0);
      ctx.lineTo(r + 5, 0);
      ctx.moveTo(0, -r - 5);
      ctx.lineTo(0, -r + 3);
      ctx.moveTo(0, r - 3);
      ctx.lineTo(0, r + 5);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, TAU);
      ctx.fill();

      // Dash cooldown ring around crosshair
      if (p.dashCooldown > 0) {
        const frac = 1 - p.dashCooldown / (1.45 * p.dashCooldownMult);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r + 8, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(frac, 0, 1));
        ctx.stroke();
      }
      ctx.restore();
    }

    drawHex(ctx, x, y, r, sides = 6) {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (TAU / sides) * i - Math.PI / 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.starbreakerGame = new StarbreakerGame();
  });
})();
