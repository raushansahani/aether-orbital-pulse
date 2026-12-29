// AETHER // Orbital Pulse — Complete Game Engine & Renderer
// Responsive HiDPI Canvas2D, Touch + Mouse + Keyboard, Zero Dependencies

(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const audio = new window.AetherAudio();

  // DOM references
  const hud = document.getElementById("hud");
  const bottomHud = document.getElementById("bottomHud");
  const scoreVal = document.getElementById("scoreVal");
  const comboBadge = document.getElementById("comboBadge");
  const comboVal = document.getElementById("comboVal");
  const comboFill = document.getElementById("comboFill");
  const wavePill = document.getElementById("wavePill");
  const waveProgressTrack = document.getElementById("waveProgressTrack");
  const waveProgressFill = document.getElementById("waveProgressFill");
  const shieldPill = document.getElementById("shieldPill");
  const overdrivePill = document.getElementById("overdrivePill");
  const bossBarWrap = document.getElementById("bossBarWrap");
  const bossBarFill = document.getElementById("bossBarFill");
  const livesWrap = document.getElementById("livesWrap");
  const dashFill = document.getElementById("dashFill");
  const fluxFill = document.getElementById("fluxFill");
  const touchDashBtn = document.getElementById("touchDashBtn");

  const titleOverlay = document.getElementById("titleOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const bestScoreTitle = document.getElementById("bestScoreTitle");
  const goScore = document.getElementById("goScore");
  const goBest = document.getElementById("goBest");
  const goWave = document.getElementById("goWave");
  const goCombo = document.getElementById("goCombo");
  const goEyebrow = document.getElementById("goEyebrow");
  const goHeading = document.getElementById("goHeading");

  const modeArcade = document.getElementById("modeArcade");
  const modeZen = document.getElementById("modeZen");
  const startBtn = document.getElementById("startBtn");
  const muteBtn = document.getElementById("muteBtn");
  const iconSoundOn = document.getElementById("iconSoundOn");
  const iconSoundOff = document.getElementById("iconSoundOff");
  const pauseBtn = document.getElementById("pauseBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartPauseBtn = document.getElementById("restartPauseBtn");
  const menuPauseBtn = document.getElementById("menuPauseBtn");
  const retryBtn = document.getElementById("retryBtn");
  const shareBtn = document.getElementById("shareBtn");
  const menuOverBtn = document.getElementById("menuOverBtn");

  // Color palettes that morph with wave progression
  const PALETTES = [
    { bg1: "#050916", bg2: "#0a1730", a: "#00f0ff", b: "#ff3b8d", c: "#ffd166" },
    { bg1: "#09061a", bg2: "#1c1038", a: "#7bf4ff", b: "#c084fc", c: "#ff6b9d" },
    { bg1: "#14070e", bg2: "#2c111e", a: "#ffd166", b: "#ff4d6d", c: "#00f0ff" },
    { bg1: "#041214", bg2: "#0a2a2e", a: "#34f5c5", b: "#38bdf8", c: "#f472b6" },
    { bg1: "#10081c", bg2: "#28123d", a: "#f0abfc", b: "#fb7185", c: "#67e8f9" }
  ];

  // Utility math
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  const rand = (min, max) => min + Math.random() * (max - min);
  const haptic = (ms) => {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  };

  // Screen sizing
  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);
  let arenaRadius = Math.min(W, H) * 0.48;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    arenaRadius = Math.max(240, Math.min(W, H) * 0.46);
  }
  window.addEventListener("resize", resize);
  resize();

  // Touch detection
  const isTouchDevice = () =>
    window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window || navigator.maxTouchPoints > 0;

  // Game state
  let mode = "arcade"; // "arcade" | "zen"
  let state = "title"; // "title" | "playing" | "paused" | "gameover"
  let bestScore = 0;
  try {
    bestScore = parseInt(localStorage.getItem("aether_best") || "0", 10) || 0;
  } catch (_) {}
  bestScoreTitle.textContent = bestScore.toLocaleString();

  // Sync mute icon
  function syncMuteUI() {
    iconSoundOn.classList.toggle("hidden", audio.muted);
    iconSoundOff.classList.toggle("hidden", !audio.muted);
  }
  syncMuteUI();

  // Entities & pools
  let stars = [];
  let particles = [];
  let rings = [];
  let texts = [];
  let enemies = [];
  let orbs = [];
  let bombs = [];
  let pylons = [];
  let powerups = [];
  let boss = null;

  // Score & pacing
  let score = 0;
  let wave = 1;
  let waveKills = 0;
  let waveTarget = 10;
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let time = 0;
  let hitstop = 0;
  let shake = 0;
  let chromaPulse = 0;
  let spawnTimer = 0;
  let bombTimer = 4;
  let pylonTimer = 9;
  let powerupTimer = 11;
  let zenChimeIdx = 0;
  let dashBannerTimer = 0;

  // Player
  const player = {
    x: W / 2,
    y: H / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 13,
    lives: 3,
    maxLives: 3,
    invuln: 0,
    dashCharge: 100,
    dashTime: 0,
    dashDirX: 0,
    dashDirY: -1,
    flux: 100,
    shield: false,
    overdrive: 0,
    charging: false,
    chargeTime: 0,
    trail: []
  };

  // Input state
  const keys = {};
  const pointer = {
    active: false,
    x: W / 2,
    y: H / 2,
    originX: W / 2,
    originY: H / 2,
    isTouch: false,
    touchId: null,
    lastTapTime: 0,
    down: false
  };

  function initStars() {
    stars = [];
    const count = Math.min(130, Math.floor((W * H) / 9000) + 55);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        z: rand(0.25, 1.0),
        size: rand(0.7, 2.2),
        twinkle: rand(0, Math.PI * 2)
      });
    }
  }
  initStars();

  function currentPalette() {
    return PALETTES[(wave - 1) % PALETTES.length];
  }

  function renderLives() {
    if (mode === "zen") {
      livesWrap.innerHTML = `<span class="wave-pill" style="padding:3px 10px;font-size:10px;color:#34f5c5;border-color:rgba(52,245,197,0.45)">∞ ZEN</span>`;
      return;
    }
    let html = "";
    for (let i = 0; i < player.maxLives; i++) {
      html += `<span class="life-pip${i >= player.lives ? " lost" : ""}"></span>`;
    }
    livesWrap.innerHTML = html;
  }

  function spawnParticles(x, y, color, count = 12, speed = 220, size = 3.2) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(speed * 0.25, speed);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(0.28, 0.7),
        maxLife: 0.7,
        color,
        size: rand(size * 0.5, size * 1.4)
      });
    }
    if (particles.length > 340) particles.splice(0, particles.length - 340);
  }

  function spawnRing(x, y, color, startR = 12, endR = 130, duration = 0.42, lineWidth = 4) {
    rings.push({ x, y, color, r: startR, endR, life: duration, maxLife: duration, lineWidth });
  }

  function spawnText(x, y, text, color = "#fff", size = 15) {
    texts.push({ x, y, vy: -52, text, color, size, life: 0.85, maxLife: 0.85 });
  }

  function addScore(base, x, y, label = null) {
    const mult = player.overdrive > 0 ? 2 : 1;
    const gained = Math.round(base * combo * mult);
    score += gained;
    if (x !== undefined && y !== undefined) {
      spawnText(x, y, label || `+${gained}`, player.overdrive > 0 ? "#ffd166" : combo >= 5 ? "#ffd166" : "#7bf4ff", combo >= 8 ? 18 : 14);
    }
  }

  function bumpCombo(amount = 1) {
    combo = Math.min(16, combo + amount);
    if (combo > maxCombo) maxCombo = combo;
    comboTimer = 3.4;
  }

  function resetGame() {
    score = 0;
    wave = 1;
    waveKills = 0;
    waveTarget = 10;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    hitstop = 0;
    shake = 0;
    chromaPulse = 0;
    spawnTimer = 0.35;
    bombTimer = 3.5;
    pylonTimer = 8;
    powerupTimer = 10;
    dashBannerTimer = 0;

    enemies = [];
    orbs = [];
    bombs = [];
    pylons = [];
    powerups = [];
    particles = [];
    rings = [];
    texts = [];
    boss = null;

    player.x = W / 2;
    player.y = H / 2;
    player.vx = 0;
    player.vy = 0;
    player.angle = -Math.PI / 2;
    player.lives = player.maxLives;
    player.invuln = 1.4;
    player.dashCharge = 100;
    player.dashTime = 0;
    player.flux = 100;
    player.shield = false;
    player.overdrive = 0;
    player.charging = false;
    player.chargeTime = 0;
    player.trail = [];

    bossBarWrap.classList.add("hidden");
    wavePill.textContent = mode === "zen" ? "ZEN FLOW" : "WAVE 1";
    waveProgressTrack.classList.toggle("hidden", mode === "zen");
    waveProgressFill.style.width = "0%";
    renderLives();
    updateHUD();

    // Seed welcoming entities
    if (mode === "zen") {
      for (let i = 0; i < 8; i++) spawnZenCrystal();
    } else {
      for (let i = 0; i < 4; i++) spawnEnemy();
      spawnBomb();
    }
  }

  function startGame() {
    audio.unlock();
    resetGame();
    state = "playing";
    titleOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    bottomHud.classList.remove("hidden");
    touchDashBtn.classList.toggle("hidden", !isTouchDevice());
    audio.playWaveUp();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseOverlay.classList.remove("hidden");
    } else if (state === "paused") {
      state = "playing";
      pauseOverlay.classList.add("hidden");
    }
  }

  function showMenu() {
    state = "title";
    titleOverlay.classList.remove("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    hud.classList.add("hidden");
    bottomHud.classList.add("hidden");
    touchDashBtn.classList.add("hidden");
    bestScoreTitle.textContent = bestScore.toLocaleString();
  }

  function triggerGameOver() {
    state = "gameover";
    audio.playPlayerHit();
    haptic([60, 40, 120]);
    if (score > bestScore) {
      bestScore = score;
      try { localStorage.setItem("aether_best", String(bestScore)); } catch (_) {}
      goEyebrow.textContent = "NEW RECORD";
      goHeading.textContent = "LEGENDARY";
    } else {
      goEyebrow.textContent = "TRANSMISSION LOST";
      goHeading.textContent = "SHATTERED";
    }
    goScore.textContent = score.toLocaleString();
    goBest.textContent = bestScore.toLocaleString();
    goWave.textContent = String(wave);
    goCombo.textContent = `x${maxCombo}`;
    gameOverOverlay.classList.remove("hidden");
    touchDashBtn.classList.add("hidden");
  }

  // Spawners
  function spawnOutsidePoint(pad = 36) {
    const side = Math.floor(Math.random() * 4);
    if (side === 0) return { x: rand(0, W), y: -pad };
    if (side === 1) return { x: W + pad, y: rand(0, H) };
    if (side === 2) return { x: rand(0, W), y: H + pad };
    return { x: -pad, y: rand(0, H) };
  }

  function spawnEnemy(forcedType = null) {
    const p = spawnOutsidePoint(34);
    const pal = currentPalette();
    let type = forcedType;
    if (!type) {
      const r = Math.random();
      if (wave >= 2 && r > 0.72) type = "lancer";
      else if (wave >= 3 && r > 0.54) type = "orbiter";
      else type = "shard";
    }
    enemies.push({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      angle: 0,
      type,
      radius: type === "lancer" ? 15 : type === "orbiter" ? 17 : 12,
      speed: (type === "lancer" ? 155 : type === "orbiter" ? 105 : 118) + wave * 9,
      hp: type === "orbiter" ? 2 : 1,
      color: type === "lancer" ? "#ff5c7c" : type === "orbiter" ? "#c084fc" : pal.b,
      spin: rand(-4, 4),
      grazed: false
    });
  }

  function spawnZenCrystal() {
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    enemies.push({
      x: rand(60, W - 60),
      y: rand(80, H - 80),
      vx: rand(-26, 26),
      vy: rand(-26, 26),
      angle: rand(0, Math.PI * 2),
      type: "zen",
      radius: rand(14, 22),
      speed: 24,
      hp: 1,
      color: Math.random() > 0.5 ? pal.a : pal.c,
      spin: rand(-1.5, 1.5),
      grazed: false
    });
  }

  function spawnBomb() {
    if (bombs.length >= 3) return;
    bombs.push({
      x: rand(75, W - 75),
      y: rand(100, H - 110),
      vx: rand(-14, 14),
      vy: rand(-14, 14),
      radius: 18,
      pulse: rand(0, Math.PI * 2),
      life: 16
    });
  }

  function spawnPylon() {
    if (pylons.length >= 2) return;
    const x = clamp(rand(110, W - 110), 90, W - 90);
    const y = clamp(rand(130, H - 130), 110, H - 110);
    if (dist(x, y, player.x, player.y) < 120) return;
    pylons.push({
      x,
      y,
      angle: rand(0, Math.PI),
      spin: (Math.random() > 0.5 ? 1 : -1) * rand(0.55, 0.95),
      length: Math.min(180, arenaRadius * 0.62),
      life: 10.5,
      warmup: 1.4
    });
  }

  function spawnBoss() {
    const coreCount = 5 + Math.min(3, Math.floor(wave / 5));
    const cores = [];
    for (let i = 0; i < coreCount; i++) {
      cores.push({ angle: (i / coreCount) * Math.PI * 2, alive: true });
    }
    boss = {
      x: W / 2,
      y: -90,
      targetY: H * 0.3,
      angle: 0,
      radius: 56,
      orbitR: 72,
      hp: coreCount,
      maxHp: coreCount,
      cores,
      shootTimer: 2.2
    };
    bossBarWrap.classList.remove("hidden");
    bossBarFill.style.width = "100%";
    spawnText(W / 2, H * 0.32, "THE MONOLITH", "#ff7ba9", 24);
    audio.playWaveUp();
  }

  function spawnOrb(x, y, color = "#ffd166", count = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(40, 120);
      orbs.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        radius: 6,
        color,
        life: 9
      });
    }
  }

  function spawnPowerup(x = null, y = null) {
    if (powerups.length >= 2) return;
    const kinds = ["shield", "overdrive", "nova"];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    powerups.push({
      x: x ?? rand(90, W - 90),
      y: y ?? rand(120, H - 120),
      kind,
      radius: 14,
      pulse: rand(0, Math.PI * 2),
      life: 14
    });
  }

  function applyPowerup(p) {
    audio.playPowerup(p.kind);
    haptic([20, 15, 30]);
    if (p.kind === "shield") {
      player.shield = true;
      spawnRing(player.x, player.y, "#34f5c5", 12, 86, 0.4, 4);
      spawnText(p.x, p.y - 18, "SHIELD ONLINE", "#7dffe0", 17);
    } else if (p.kind === "overdrive") {
      player.overdrive = 5.5;
      player.dashCharge = 100;
      player.flux = 100;
      spawnRing(player.x, player.y, "#ffd166", 12, 110, 0.48, 5);
      spawnText(p.x, p.y - 18, "OVERDRIVE x2!", "#ffd166", 19);
    } else {
      // NOVA radial shockwave
      const novaR = 320;
      spawnRing(player.x, player.y, "#00f0ff", 18, novaR, 0.55, 8);
      spawnParticles(player.x, player.y, "#00f0ff", 32, 420, 3.8);
      shake = Math.max(shake, 16);
      chromaPulse = 0.8;
      let cleared = 0;
      for (let i = enemies.length - 1; i >= 0; i--) {
        if (dist(player.x, player.y, enemies[i].x, enemies[i].y) <= novaR) {
          killEnemy(i, true);
          cleared++;
        }
      }
      spawnText(p.x, p.y - 18, cleared > 0 ? `NOVA x${cleared}!` : "NOVA BLAST", "#7bf4ff", 20);
    }
  }

  // Dash mechanics
  function beginCharge() {
    if (state !== "playing") return;
    if (player.dashCharge < 28) return;
    if (!player.charging) {
      player.charging = true;
      player.chargeTime = 0;
      audio.playCharge();
    }
  }

  function releaseDash() {
    if (!player.charging || state !== "playing") {
      player.charging = false;
      return;
    }
    player.charging = false;
    if (player.dashCharge < 25) return;

    // Direction: toward aim pointer if moving mouse, else keyboard/velocity
    let dx = 0;
    let dy = 0;
    if (pointer.active && !pointer.isTouch) {
      dx = pointer.x - player.x;
      dy = pointer.y - player.y;
    } else if (pointer.isTouch && pointer.active) {
      dx = pointer.x - pointer.originX;
      dy = pointer.y - pointer.originY;
    }
    if (Math.hypot(dx, dy) < 10) {
      const kx = (keys["ArrowRight"] || keys["KeyD"] ? 1 : 0) - (keys["ArrowLeft"] || keys["KeyA"] ? 1 : 0);
      const ky = (keys["ArrowDown"] || keys["KeyS"] ? 1 : 0) - (keys["ArrowUp"] || keys["KeyW"] ? 1 : 0);
      if (kx || ky) {
        dx = kx;
        dy = ky;
      } else if (Math.hypot(player.vx, player.vy) > 10) {
        dx = player.vx;
        dy = player.vy;
      } else {
        dx = Math.cos(player.angle);
        dy = Math.sin(player.angle);
      }
    }
    const len = Math.hypot(dx, dy) || 1;
    player.dashDirX = dx / len;
    player.dashDirY = dy / len;
    player.angle = Math.atan2(player.dashDirY, player.dashDirX);
    const boost = clamp(0.2 + player.chargeTime * 0.14, 0.2, 0.34);
    player.dashTime = boost;
    if (player.overdrive <= 0) {
      player.dashCharge = Math.max(0, player.dashCharge - 34);
    }
    player.vx = player.dashDirX * (player.overdrive > 0 ? 1160 : 1020);
    player.vy = player.dashDirY * (player.overdrive > 0 ? 1160 : 1020);

    shake = Math.max(shake, 8);
    spawnRing(player.x, player.y, "#00f0ff", 10, 72, 0.25, 3);
    spawnParticles(player.x, player.y, "#7bf4ff", 12, 240, 2.8);
    audio.playDash();
    haptic(18);
  }

  function instantDash() {
    if (state !== "playing" || player.dashCharge < 28) return;
    player.charging = true;
    player.chargeTime = 0.08;
    releaseDash();
  }

  function detonateBomb(bomb) {
    audio.playSingularityBoom();
    haptic([35, 25, 70]);
    hitstop = Math.max(hitstop, 0.065);
    shake = Math.max(shake, 22);
    chromaPulse = 1.0;

    const blastR = 235;
    spawnRing(bomb.x, bomb.y, "#ffd166", 16, blastR, 0.55, 8);
    spawnRing(bomb.x, bomb.y, "#ff3b8d", 10, blastR * 0.72, 0.42, 4);
    spawnParticles(bomb.x, bomb.y, "#ffd166", 34, 420, 4.2);
    spawnParticles(bomb.x, bomb.y, "#ff3b8d", 22, 320, 3.4);

    let chainKills = 0;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (dist(bomb.x, bomb.y, e.x, e.y) <= blastR) {
        killEnemy(i, true);
        chainKills++;
      }
    }
    if (chainKills > 0) {
      spawnText(bomb.x, bomb.y - 26, `SINGULARITY x${chainKills}!`, "#ffd166", 20);
      addScore(chainKills * 120, bomb.x, bomb.y + 8);
    } else {
      spawnText(bomb.x, bomb.y - 18, "DETONATION", "#ffd166", 16);
    }
    player.dashCharge = Math.min(100, player.dashCharge + 38);
  }

  function killEnemy(index, fromBlast = false) {
    const e = enemies[index];
    if (!e) return;
    enemies.splice(index, 1);

    spawnParticles(e.x, e.y, e.color, 14, 290, 3.3);
    spawnRing(e.x, e.y, e.color, 8, 56, 0.28, 3);

    if (mode === "zen") {
      audio.playZenChime(zenChimeIdx++);
      spawnOrb(e.x, e.y, e.color, 2);
      addScore(50, e.x, e.y);
      bumpCombo(1);
      setTimeout(() => { if (mode === "zen") spawnZenCrystal(); }, 300);
      return;
    }

    audio.playKill(combo);
    bumpCombo(1);
    addScore(e.type === "orbiter" ? 180 : e.type === "lancer" ? 140 : 100, e.x, e.y);
    spawnOrb(e.x, e.y, "#ffd166", e.type === "orbiter" ? 2 : 1);
    player.dashCharge = Math.min(100, player.dashCharge + (fromBlast ? 10 : 22));
    player.flux = Math.min(100, player.flux + 6);
    waveKills++;
    if (!fromBlast) {
      hitstop = Math.max(hitstop, 0.028);
      shake = Math.max(shake, 9);
      haptic(16);
    }

    // Check wave progression
    if (!boss && waveKills >= waveTarget) {
      advanceWave();
    }
  }

  function advanceWave() {
    wave++;
    waveKills = 0;
    waveTarget = 9 + wave * 4;
    wavePill.textContent = `WAVE ${wave}`;
    audio.playWaveUp();
    spawnRing(W / 2, H / 2, currentPalette().a, 24, Math.max(W, H) * 0.65, 0.85, 5);
    spawnText(W / 2, H * 0.26, `WAVE ${wave}`, currentPalette().a, 26);

    if (wave % 5 === 0) {
      spawnBoss();
    } else {
      spawnBomb();
    }
  }

  function damagePlayer() {
    if (mode === "zen" || player.invuln > 0 || player.dashTime > 0) return;
    if (player.shield) {
      player.shield = false;
      player.invuln = 1.25;
      shake = 12;
      spawnRing(player.x, player.y, "#34f5c5", 14, 175, 0.45, 6);
      spawnParticles(player.x, player.y, "#34f5c5", 24, 340, 3.6);
      spawnText(player.x, player.y - 24, "SHIELD BROKEN", "#7dffe0", 16);
      audio.playBossHit();
      haptic([30, 20, 40]);
      enemies.forEach((e) => {
        const dx = e.x - player.x;
        const dy = e.y - player.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 220) {
          e.vx += (dx / d) * 380;
          e.vy += (dy / d) * 380;
        }
      });
      return;
    }
    player.lives--;
    player.invuln = 2.0;
    combo = 1;
    comboTimer = 0;
    shake = 20;
    chromaPulse = 0.9;
    hitstop = 0.07;
    spawnRing(player.x, player.y, "#ff3b8d", 10, 150, 0.48, 6);
    spawnParticles(player.x, player.y, "#ff3b8d", 26, 360, 4);
    audio.playPlayerHit();
    haptic([50, 30, 80]);
    renderLives();

    // Push nearby enemies away for fair recovery
    enemies.forEach((e) => {
      const dx = e.x - player.x;
      const dy = e.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 200) {
        e.vx += (dx / d) * 320;
        e.vy += (dy / d) * 320;
      }
    });

    if (player.lives <= 0) {
      triggerGameOver();
    }
  }

  // Event listeners
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      e.preventDefault();
      if (state === "title") startGame();
      else if (state === "gameover") startGame();
      else if (state === "playing" && !e.repeat) beginCharge();
    } else if (e.code === "Escape" || e.code === "KeyP") {
      if (state === "playing" || state === "paused") togglePause();
    } else if (e.code === "KeyM") {
      audio.toggleMute();
      syncMuteUI();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
    if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      releaseDash();
    }
  });

  // Mouse controls
  canvas.addEventListener("pointerdown", (e) => {
    audio.unlock();
    if (e.pointerType === "touch") {
      if (pointer.touchId === null) {
        pointer.touchId = e.pointerId;
        pointer.isTouch = true;
        pointer.active = true;
        pointer.originX = e.clientX;
        pointer.originY = e.clientY;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        const now = performance.now();
        if (now - pointer.lastTapTime < 260 && state === "playing") {
          instantDash();
        }
        pointer.lastTapTime = now;
      }
    } else {
      pointer.isTouch = false;
      pointer.active = true;
      pointer.down = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (state === "playing") beginCharge();
    }
  });

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") {
      if (e.pointerId === pointer.touchId) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
      }
    } else {
      pointer.active = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }
  });

  window.addEventListener("pointerup", (e) => {
    if (e.pointerType === "touch") {
      if (e.pointerId === pointer.touchId) {
        pointer.touchId = null;
        pointer.active = false;
      }
    } else {
      pointer.down = false;
      releaseDash();
    }
  });

  window.addEventListener("pointercancel", () => {
    pointer.touchId = null;
    pointer.active = false;
    pointer.down = false;
    player.charging = false;
  });

  // Dedicated mobile dash button
  touchDashBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    audio.unlock();
    touchDashBtn.classList.add("active");
    beginCharge();
  });
  const endTouchDash = (e) => {
    e.preventDefault();
    e.stopPropagation();
    touchDashBtn.classList.remove("active");
    releaseDash();
  };
  touchDashBtn.addEventListener("pointerup", endTouchDash);
  touchDashBtn.addEventListener("pointercancel", endTouchDash);

  // UI Buttons
  modeArcade.addEventListener("click", () => {
    mode = "arcade";
    modeArcade.classList.add("active");
    modeZen.classList.remove("active");
    modeArcade.setAttribute("aria-selected", "true");
    modeZen.setAttribute("aria-selected", "false");
  });

  modeZen.addEventListener("click", () => {
    mode = "zen";
    modeZen.classList.add("active");
    modeArcade.classList.remove("active");
    modeZen.setAttribute("aria-selected", "true");
    modeArcade.setAttribute("aria-selected", "false");
  });

  startBtn.addEventListener("click", startGame);
  retryBtn.addEventListener("click", startGame);
  shareBtn.addEventListener("click", async () => {
    const shareText = `I scored ${score.toLocaleString()} points (Wave ${wave}, Max Combo x${maxCombo}) in AETHER // Orbital Pulse! Can you beat me?`;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "AETHER // Orbital Pulse", text: shareText, url: shareUrl });
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      const prev = shareBtn.textContent;
      shareBtn.textContent = "SCORE COPIED!";
      setTimeout(() => { shareBtn.textContent = prev; }, 1800);
    } catch (_) {
      shareBtn.textContent = "COPY UNAVAILABLE";
    }
  });
  restartPauseBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", togglePause);
  resumeBtn.addEventListener("click", togglePause);
  menuPauseBtn.addEventListener("click", showMenu);
  menuOverBtn.addEventListener("click", showMenu);
  muteBtn.addEventListener("click", () => {
    audio.unlock();
    audio.toggleMute();
    syncMuteUI();
  });

  // Update simulation
  function update(rawDt) {
    if (state === "paused") return;
    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - rawDt);
      return;
    }

    // Bullet time while charging dash
    let timeScale = 1.0;
    if (state === "playing" && player.charging && player.flux > 0) {
      timeScale = 0.28;
      player.flux = Math.max(0, player.flux - rawDt * 42);
      player.chargeTime += rawDt;
    } else if (state === "playing") {
      player.flux = Math.min(100, player.flux + rawDt * 24);
    }

    const dt = rawDt * timeScale;
    time += dt;
    shake = Math.max(0, shake - rawDt * 42);
    chromaPulse = Math.max(0, chromaPulse - rawDt * 2.8);

    // Subtle ambient drone intensity
    audio.setDroneIntensity(state === "playing" ? Math.min(1, 0.25 + combo * 0.05) : 0.08);

    // Title screen background live animation
    if (state === "title" || state === "gameover") {
      player.x = W / 2 + Math.cos(time * 0.65) * Math.min(160, W * 0.22);
      player.y = H / 2 + Math.sin(time * 1.1) * Math.min(95, H * 0.16);
      player.angle = Math.atan2(Math.cos(time * 1.1) * 1.1, -Math.sin(time * 0.65) * 0.65);
      player.trail.push({ x: player.x, y: player.y, dash: false });
      if (player.trail.length > 24) player.trail.shift();
      updateParticles(dt);
      return;
    }

    // Combo decay
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
        comboTimer = 0;
      }
    }

    // Dash charge passive regen & overdrive timer
    if (player.overdrive > 0) {
      player.overdrive = Math.max(0, player.overdrive - rawDt);
      player.dashCharge = 100;
    } else {
      player.dashCharge = Math.min(100, player.dashCharge + rawDt * (player.dashTime > 0 ? 0 : 18));
    }
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - rawDt);

    // Player movement
    if (player.dashTime > 0) {
      player.dashTime -= rawDt;
      player.x += player.vx * rawDt;
      player.y += player.vy * rawDt;
      player.vx *= 0.96;
      player.vy *= 0.96;
    } else {
      const accel = 1850;
      let moveX = 0;
      let moveY = 0;
      if (keys["ArrowLeft"] || keys["KeyA"]) moveX -= 1;
      if (keys["ArrowRight"] || keys["KeyD"]) moveX += 1;
      if (keys["ArrowUp"] || keys["KeyW"]) moveY -= 1;
      if (keys["ArrowDown"] || keys["KeyS"]) moveY += 1;

      if (moveX || moveY) {
        const len = Math.hypot(moveX, moveY);
        player.vx += (moveX / len) * accel * rawDt;
        player.vy += (moveY / len) * accel * rawDt;
        player.angle = Math.atan2(moveY, moveX);
      } else if (pointer.isTouch && pointer.active) {
        const dx = pointer.x - pointer.originX;
        const dy = pointer.y - pointer.originY;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const strength = clamp(d / 64, 0, 1);
          const nx = dx / d;
          const ny = dy / d;
          player.vx += nx * 2100 * strength * rawDt;
          player.vy += ny * 2100 * strength * rawDt;
          player.angle = Math.atan2(ny, nx);
        }
      } else if (pointer.active && !pointer.isTouch) {
        const dx = pointer.x - player.x;
        const dy = pointer.y - player.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          const targetSp = Math.min(480, d * 5.2);
          player.vx = lerp(player.vx, (dx / d) * targetSp, rawDt * 11);
          player.vy = lerp(player.vy, (dy / d) * targetSp, rawDt * 11);
          player.angle = Math.atan2(dy, dx);
        }
      }

      player.vx *= Math.pow(0.06, rawDt);
      player.vy *= Math.pow(0.06, rawDt);
      player.x += player.vx * rawDt;
      player.y += player.vy * rawDt;
    }

    // Soft arena wrap/bounce
    const margin = 18;
    if (player.x < margin) { player.x = margin; player.vx = Math.abs(player.vx) * 0.5; }
    if (player.x > W - margin) { player.x = W - margin; player.vx = -Math.abs(player.vx) * 0.5; }
    if (player.y < margin + 36) { player.y = margin + 36; player.vy = Math.abs(player.vy) * 0.5; }
    if (player.y > H - margin) { player.y = H - margin; player.vy = -Math.abs(player.vy) * 0.5; }

    // Trail
    player.trail.push({ x: player.x, y: player.y, dash: player.dashTime > 0 });
    const maxTrail = player.dashTime > 0 ? 28 : 16;
    while (player.trail.length > maxTrail) player.trail.shift();

    // Spawning
    if (mode === "arcade") {
      spawnTimer -= dt;
      if (spawnTimer <= 0 && !boss) {
        spawnEnemy();
        spawnTimer = Math.max(0.42, 1.48 - wave * 0.09);
      }
      bombTimer -= dt;
      if (bombTimer <= 0) {
        spawnBomb();
        bombTimer = rand(6.5, 10);
      }
      powerupTimer -= dt;
      if (powerupTimer <= 0) {
        spawnPowerup();
        powerupTimer = rand(12, 18);
      }
      if (wave >= 2) {
        pylonTimer -= dt;
        if (pylonTimer <= 0) {
          spawnPylon();
          pylonTimer = rand(9.5, 14);
        }
      }
    } else if (enemies.length < 10) {
      spawnZenCrystal();
    }

    // Update Singularity Bombs
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.pulse += dt * 4;
      b.life -= dt;
      if (b.x < 40 || b.x > W - 40) b.vx *= -1;
      if (b.y < 80 || b.y > H - 60) b.vy *= -1;
      if (b.life <= 0) {
        bombs.splice(i, 1);
        continue;
      }
      if (player.dashTime > 0 && dist(player.x, player.y, b.x, b.y) < b.radius + player.radius + 14) {
        bombs.splice(i, 1);
        detonateBomb(b);
      }
    }

    // Update Pylons (rotating laser hazards)
    for (let i = pylons.length - 1; i >= 0; i--) {
      const p = pylons[i];
      p.life -= dt;
      if (p.warmup > 0) p.warmup -= dt;
      else p.angle += p.spin * dt;
      if (p.life <= 0) {
        pylons.splice(i, 1);
        continue;
      }
      if (p.warmup <= 0 && mode === "arcade") {
        // Point-to-segment distance check
        const x1 = p.x - Math.cos(p.angle) * p.length;
        const y1 = p.y - Math.sin(p.angle) * p.length;
        const x2 = p.x + Math.cos(p.angle) * p.length;
        const y2 = p.y + Math.sin(p.angle) * p.length;
        const segLen2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
        const t = clamp(((player.x - x1) * (x2 - x1) + (player.y - y1) * (y2 - y1)) / segLen2, 0, 1);
        const cx = x1 + t * (x2 - x1);
        const cy = y1 + t * (y2 - y1);
        const d = dist(player.x, player.y, cx, cy);
        if (d < player.radius + 4) {
          if (player.dashTime > 0) {
            // Graze dash bonus!
            if (Math.random() < 0.25) {
              audio.playGraze();
              addScore(25, player.x, player.y - 12, "PHASE!");
            }
          } else {
            damagePlayer();
          }
        }
      }
    }

    // Update Boss (The Monolith)
    if (boss) {
      boss.y = lerp(boss.y, boss.targetY, dt * 1.4);
      boss.x = W / 2 + Math.sin(time * 0.65) * Math.min(180, W * 0.22);
      boss.angle += dt * 0.85;
      boss.shootTimer -= dt;
      if (boss.shootTimer <= 0) {
        boss.shootTimer = 2.6;
        spawnEnemy("shard");
      }

      // Check core collisions
      boss.cores.forEach((c) => {
        if (!c.alive) return;
        const a = boss.angle + c.angle;
        const cx = boss.x + Math.cos(a) * boss.orbitR;
        const cy = boss.y + Math.sin(a) * boss.orbitR;
        const d = dist(player.x, player.y, cx, cy);
        if (player.dashTime > 0 && d < 20 + player.radius + 8) {
          c.alive = false;
          boss.hp--;
          bossBarFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
          audio.playBossHit();
          spawnParticles(cx, cy, "#ff3b8d", 22, 340, 3.8);
          spawnRing(cx, cy, "#ffd166", 10, 88, 0.35, 5);
          shake = 14;
          hitstop = 0.05;
          player.dashCharge = Math.min(100, player.dashCharge + 40);
          addScore(400, cx, cy, "CORE SHATTER!");
          bumpCombo(2);
          if (boss.hp <= 0) {
            audio.playBossShatter();
            spawnRing(boss.x, boss.y, "#ffd166", 24, 340, 0.8, 10);
            spawnParticles(boss.x, boss.y, "#ffd166", 60, 480, 4.5);
            spawnParticles(boss.x, boss.y, "#ff3b8d", 40, 380, 3.8);
            addScore(1500, boss.x, boss.y, "MONOLITH DESTROYED");
            chromaPulse = 1.0;
            shake = 26;
            boss = null;
            bossBarWrap.classList.add("hidden");
            waveKills = 0;
            advanceWave();
          }
        } else if (d < 16 + player.radius && player.dashTime <= 0) {
          damagePlayer();
        }
      });
    }

    // Update Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.type === "zen") {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.angle += e.spin * dt;
        if (e.x < 30 || e.x > W - 30) e.vx *= -1;
        if (e.y < 70 || e.y > H - 40) e.vy *= -1;
      } else {
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        const desiredX = (dx / d) * e.speed;
        const desiredY = (dy / d) * e.speed;
        if (e.type === "orbiter") {
          e.vx = lerp(e.vx, desiredX + (-dy / d) * 65, dt * 3.5);
          e.vy = lerp(e.vy, desiredY + (dx / d) * 65, dt * 3.5);
        } else {
          e.vx = lerp(e.vx, desiredX, dt * (e.type === "lancer" ? 2.4 : 4.2));
          e.vy = lerp(e.vy, desiredY, dt * (e.type === "lancer" ? 2.4 : 4.2));
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.angle = Math.atan2(e.vy, e.vx);
      }

      const dPlayer = dist(player.x, player.y, e.x, e.y);
      if (player.dashTime > 0 && dPlayer < player.radius + e.radius + 14) {
        if (e.hp > 1) {
          e.hp--;
          e.vx *= -1.8;
          e.vy *= -1.8;
          spawnParticles(e.x, e.y, e.color, 10, 220, 3);
          audio.playBossHit();
          addScore(60, e.x, e.y, "CRACK!");
        } else {
          killEnemy(i, false);
        }
      } else if (e.type === "zen" && dPlayer < player.radius + e.radius + 6) {
        killEnemy(i, false);
      } else if (mode === "arcade" && dPlayer < player.radius + e.radius - 2) {
        damagePlayer();
      } else if (mode === "arcade" && !e.grazed && dPlayer < player.radius + e.radius + 26) {
        e.grazed = true;
        audio.playGraze();
        player.dashCharge = Math.min(100, player.dashCharge + 6);
        addScore(20, e.x, e.y - 12, "GRAZE");
      }
    }

    // Update Power-Ups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      pu.life -= dt;
      pu.pulse += dt * 4.5;
      if (pu.life <= 0) {
        powerups.splice(i, 1);
        continue;
      }
      if (dist(player.x, player.y, pu.x, pu.y) < player.radius + pu.radius + 10) {
        powerups.splice(i, 1);
        applyPowerup(pu);
      }
    }

    // Update Flux Orbs
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.life -= dt;
      if (o.life <= 0) {
        orbs.splice(i, 1);
        continue;
      }
      const dx = player.x - o.x;
      const dy = player.y - o.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 170) {
        const pull = (1 - d / 170) * 620;
        o.vx += (dx / d) * pull * dt;
        o.vy += (dy / d) * pull * dt;
      }
      o.vx *= Math.pow(0.18, dt);
      o.vy *= Math.pow(0.18, dt);
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (d < player.radius + 14) {
        orbs.splice(i, 1);
        addScore(45);
        player.dashCharge = Math.min(100, player.dashCharge + 10);
        player.flux = Math.min(100, player.flux + 10);
        audio.playPickup(combo);
      }
    }

    updateParticles(rawDt);
    updateHUD();
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.r = lerp(r.r, r.endR, Math.min(1, t * 0.35 + dt * 5));
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const t = texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.96;
    }
  }

  function updateHUD() {
    scoreVal.textContent = score.toLocaleString();
    if (combo > 1) {
      comboBadge.classList.remove("hidden");
      comboVal.textContent = `x${combo}`;
      comboFill.style.transform = `scaleX(${clamp(comboTimer / 3.4, 0, 1)})`;
    } else {
      comboBadge.classList.add("hidden");
    }
    dashFill.style.transform = `scaleX(${clamp(player.dashCharge / 100, 0, 1)})`;
    fluxFill.style.transform = `scaleX(${clamp(player.flux / 100, 0, 1)})`;
    touchDashBtn.classList.toggle("depleted", player.dashCharge < 28);
    if (mode === "arcade") {
      waveProgressFill.style.width = `${clamp((waveKills / waveTarget) * 100, 0, 100)}%`;
    }
    shieldPill.classList.toggle("hidden", !player.shield);
    if (player.overdrive > 0) {
      overdrivePill.classList.remove("hidden");
      overdrivePill.textContent = `OVERDRIVE ${player.overdrive.toFixed(1)}s`;
    } else {
      overdrivePill.classList.add("hidden");
    }
  }

  // Rendering pipeline
  function render() {
    const pal = currentPalette();
    ctx.save();

    // Screen shake offset
    if (shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Cosmic nebula background
    const bgGrad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, Math.max(W, H) * 0.72);
    bgGrad.addColorStop(0, pal.bg2);
    bgGrad.addColorStop(1, pal.bg1);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-30, -30, W + 60, H + 60);

    // Breathing parallax nebula clouds
    const neb1 = ctx.createRadialGradient(
      W * 0.28 + Math.sin(time * 0.18) * 70,
      H * 0.34 + Math.cos(time * 0.14) * 45,
      20,
      W * 0.28,
      H * 0.34,
      Math.max(W, H) * 0.42
    );
    neb1.addColorStop(0, "rgba(0, 240, 255, 0.08)");
    neb1.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, W, H);

    const neb2 = ctx.createRadialGradient(
      W * 0.74 + Math.cos(time * 0.15) * 60,
      H * 0.68 + Math.sin(time * 0.19) * 50,
      20,
      W * 0.74,
      H * 0.68,
      Math.max(W, H) * 0.44
    );
    neb2.addColorStop(0, "rgba(255, 59, 141, 0.075)");
    neb2.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, W, H);

    // Subtle polar grid
    ctx.strokeStyle = "rgba(120, 210, 255, 0.055)";
    ctx.lineWidth = 1;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, (arenaRadius * r) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Parallax starfield
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const ox = (player.x - W / 2) * 0.03 * s.z;
      const oy = (player.y - H / 2) * 0.03 * s.z;
      const sx = (s.x - ox + W) % W;
      const sy = (s.y - oy + H) % H;
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2 + s.twinkle));
      ctx.fillStyle = `rgba(215, 240, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Additive glow layer for entities
    ctx.globalCompositeOperation = "lighter";

    // Pylons
    for (const p of pylons) {
      const x1 = p.x - Math.cos(p.angle) * p.length;
      const y1 = p.y - Math.sin(p.angle) * p.length;
      const x2 = p.x + Math.cos(p.angle) * p.length;
      const y2 = p.y + Math.sin(p.angle) * p.length;
      if (p.warmup > 0) {
        ctx.strokeStyle = "rgba(255, 80, 120, 0.32)";
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = "#ff4d6d";
        ctx.setLineDash([]);
        ctx.lineWidth = 4;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Singularity Bombs
    for (const b of bombs) {
      const r = b.radius + Math.sin(b.pulse) * 3;
      const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, r * 2.2);
      g.addColorStop(0, "rgba(255, 209, 102, 0.95)");
      g.addColorStop(0.45, "rgba(255, 59, 141, 0.45)");
      g.addColorStop(1, "rgba(255, 59, 141, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r * 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Warp streaks during bullet time or dash
    if (state === "playing" && (player.dashTime > 0 || player.charging || player.overdrive > 0)) {
      const intensity = player.dashTime > 0 ? 0.28 : player.overdrive > 0 ? 0.14 : 0.12;
      ctx.strokeStyle = player.overdrive > 0 ? `rgba(255, 209, 102, ${intensity})` : `rgba(0, 240, 255, ${intensity})`;
      ctx.lineWidth = 1.6;
      const cx = W / 2;
      const cy = H / 2;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + time * 0.9;
        const r1 = 120 + ((time * 420 + i * 73) % 240);
        const r2 = r1 + (player.dashTime > 0 ? 78 : 34);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
    }

    // Power-Ups
    for (const pu of powerups) {
      const pr = pu.radius + Math.sin(pu.pulse) * 2.5;
      const col = pu.kind === "shield" ? "#34f5c5" : pu.kind === "overdrive" ? "#ffd166" : "#00f0ff";
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, pr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, pr * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "800 9px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillStyle = "#fff";
      ctx.fillText(pu.kind === "shield" ? "SHD" : pu.kind === "overdrive" ? "OVR" : "NVA", pu.x, pu.y - pr - 9);
    }

    // Orbs
    for (const o of orbs) {
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Boss (The Monolith)
    if (boss) {
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.rotate(-boss.angle * 0.5);
      ctx.strokeStyle = "#ff7ba9";
      ctx.lineWidth = 3;
      ctx.strokeRect(-26, -26, 52, 52);
      ctx.rotate(boss.angle);
      ctx.strokeStyle = "#ffd166";
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.restore();

      boss.cores.forEach((c) => {
        if (!c.alive) return;
        const a = boss.angle + c.angle;
        const cx = boss.x + Math.cos(a) * boss.orbitR;
        const cy = boss.y + Math.sin(a) * boss.orbitR;
        ctx.fillStyle = "#ff3b8d";
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Enemies
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.angle);
      ctx.fillStyle = e.color;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.4;
      if (e.type === "shard" || e.type === "zen") {
        ctx.beginPath();
        ctx.moveTo(e.radius * 1.2, 0);
        ctx.lineTo(0, -e.radius * 0.85);
        ctx.lineTo(-e.radius * 0.9, 0);
        ctx.lineTo(0, e.radius * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.type === "lancer") {
        ctx.beginPath();
        ctx.moveTo(e.radius * 1.5, 0);
        ctx.lineTo(-e.radius, -e.radius * 0.72);
        ctx.lineTo(-e.radius * 0.45, 0);
        ctx.lineTo(-e.radius, e.radius * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Orbiter hexagon
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          const px = Math.cos(a) * e.radius;
          const py = Math.sin(a) * e.radius;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Player ribbon trail
    if (player.trail.length > 2) {
      for (let i = 1; i < player.trail.length; i++) {
        const prev = player.trail[i - 1];
        const curr = player.trail[i];
        const t = i / player.trail.length;
        ctx.strokeStyle = curr.dash
          ? `rgba(255, 255, 255, ${(t * 0.85).toFixed(2)})`
          : player.overdrive > 0
            ? `rgba(255, 209, 102, ${(t * 0.78).toFixed(2)})`
            : `rgba(0, 240, 255, ${(t * 0.65).toFixed(2)})`;
        ctx.lineWidth = t * (curr.dash ? 18 : 10);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
    }

    // Aim trajectory while charging
    if (player.charging && state === "playing") {
      let dx = pointer.active && !pointer.isTouch ? pointer.x - player.x : Math.cos(player.angle);
      let dy = pointer.active && !pointer.isTouch ? pointer.y - player.y : Math.sin(player.angle);
      if (pointer.isTouch && pointer.active) {
        dx = pointer.x - pointer.originX;
        dy = pointer.y - pointer.originY;
      }
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len;
      const ny = dy / len;
      ctx.strokeStyle = "rgba(0, 240, 255, 0.85)";
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      ctx.lineTo(player.x + nx * 190, player.y + ny * 190);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Player core
    const blink = player.invuln > 0 && Math.floor(time * 16) % 2 === 0;
    if (!blink) {
      if (player.shield) {
        ctx.strokeStyle = "rgba(52, 245, 197, 0.82)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 26 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (player.overdrive > 0) {
        ctx.strokeStyle = "rgba(255, 209, 102, 0.75)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(player.x, player.y, 30, time * 2.5, time * 2.5 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const aura = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, player.dashTime > 0 ? 52 : 34);
      aura.addColorStop(0, "rgba(255, 255, 255, 0.9)");
      aura.addColorStop(0.4, player.overdrive > 0 ? "rgba(255, 209, 102, 0.65)" : player.dashTime > 0 ? "rgba(0, 240, 255, 0.75)" : "rgba(0, 240, 255, 0.45)");
      aura.addColorStop(1, "rgba(0, 240, 255, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.dashTime > 0 ? 52 : 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.angle);
      ctx.fillStyle = player.dashTime > 0 ? "#ffffff" : "#00f0ff";
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-11, -11);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-11, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(2, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shockwave rings
    for (const r of rings) {
      const alpha = clamp(r.life / r.maxLife, 0, 1);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = r.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Particles
    for (const p of particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // Floating touch thumbstick indicator
    if (pointer.isTouch && pointer.active && state === "playing") {
      ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pointer.originX, pointer.originY, 44, 0, Math.PI * 2);
      ctx.stroke();

      const dx = pointer.x - pointer.originX;
      const dy = pointer.y - pointer.originY;
      const d = Math.hypot(dx, dy);
      const clamped = Math.min(d, 44);
      const tx = pointer.originX + (d > 0 ? (dx / d) * clamped : 0);
      const ty = pointer.originY + (d > 0 ? (dy / d) * clamped : 0);
      ctx.fillStyle = "rgba(0, 240, 255, 0.55)";
      ctx.beginPath();
      ctx.arc(tx, ty, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Off-screen danger arrows
    if (state === "playing" && mode === "arcade") {
      const pad = 22;
      for (const e of enemies) {
        if (e.x >= 0 && e.x <= W && e.y >= 0 && e.y <= H) continue;
        const angle = Math.atan2(e.y - H / 2, e.x - W / 2);
        const ix = clamp(e.x, pad, W - pad);
        const iy = clamp(e.y, pad + 38, H - pad);
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(angle);
        ctx.fillStyle = "rgba(255, 59, 141, 0.85)";
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Floating score texts
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const t of texts) {
      const alpha = clamp(t.life / t.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${t.size}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    // Chromatic flash on big detonations
    if (chromaPulse > 0.01) {
      ctx.fillStyle = `rgba(0, 240, 255, ${(chromaPulse * 0.14).toFixed(3)})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }

    ctx.restore();
  }

  // Main RAF loop
  let last = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(rawDt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
