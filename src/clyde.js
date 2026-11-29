// Anti-Clyde Desktop v2.0 — Fluid Feline Animation, Dual-Layer Crossfade & Live Mouse-Catching Engine
// Honors Clyde (age 5) with 60 realistic poses, torso-locked 8-frame walk cycles,
// live scurrying mouse hunting & catching, Bonkers Purr Pops, snacks, and real cat sounds.

(() => {
  const api = window.clydeAPI;
  const POSES = window.CLYDE_POSES;
  const POSE_MAP = window.CLYDE_POSE_MAP;
  const TREATS = window.CLYDE_TREATS;
  const MOUSE_FRAMES = window.CLYDE_MOUSE_FRAMES;
  const audio = new window.ClydeAudio();

  // DOM Elements
  const clydeWrap = document.getElementById('clyde-wrapper');
  const spriteStack = document.getElementById('clyde-sprite-stack');
  const spriteA = document.getElementById('clyde-sprite-a');
  const spriteB = document.getElementById('clyde-sprite-b');
  const clydeShadow = document.getElementById('clyde-shadow');
  const clydeBubble = document.getElementById('clyde-bubble');
  const quickTrigger = document.getElementById('clyde-quick-trigger');
  const matsLayer = document.getElementById('mats-layer');
  const itemsLayer = document.getElementById('items-layer');
  const particlesLayer = document.getElementById('particles-layer');
  const itemControlsLayer = document.getElementById('item-controls-layer');
  const liveMouseEl = document.getElementById('live-mouse');
  const liveMouseImg = document.getElementById('live-mouse-img');
  const heldPurrPopEl = document.getElementById('held-purrpop');
  const heldPurrPopStick = document.getElementById('held-purrpop-stick');
  const heldPurrPopMeat = document.getElementById('held-purrpop-meat');
  const purrPopFill = document.getElementById('purrpop-progress-fill');
  const laserDotEl = document.getElementById('laser-dot');
  const toolBanner = document.getElementById('tool-banner');
  const toolBannerText = document.getElementById('tool-banner-text');
  const toolBannerStop = document.getElementById('tool-banner-stop');
  const careDock = document.getElementById('care-dock');
  const dockCloseBtn = document.getElementById('dock-close-btn');
  const dockMoodLabel = document.getElementById('dock-mood-label');
  const galleryModal = document.getElementById('pose-gallery-modal');
  const galleryTabs = document.getElementById('gallery-tabs');
  const galleryGrid = document.getElementById('gallery-grid');
  const galleryCloseBtn = document.getElementById('gallery-close-btn');
  const settingsModal = document.getElementById('settings-modal');
  const settingsCloseBtn = document.getElementById('settings-close-btn');
  const setLaydownRange = document.getElementById('set-laydown-range');
  const setLaydownVal = document.getElementById('set-laydown-val');
  const laydownPresets = document.getElementById('laydown-presets');
  const setWalkPace = document.getElementById('set-walk-pace');
  const setRunFreq = document.getElementById('set-run-freq');
  const setRoamMode = document.getElementById('set-roam-mode');
  const setSize = document.getElementById('set-size');
  const setVolume = document.getElementById('set-volume');
  const setVolumeVal = document.getElementById('set-volume-val');
  const setSoundEnabled = document.getElementById('set-sound-enabled');
  const setAutoMouse = document.getElementById('set-auto-mouse');
  const setOpenLogin = document.getElementById('set-open-login');

  // Preload all 60 pose PNGs + mouse frames + treats so crossfade is 100% instant & zero-flicker
  for (const p of POSES) {
    const img = new Image();
    img.src = `../assets/poses/${p.id}.png`;
  }
  for (const t of Object.values(TREATS)) {
    for (const src of [t.file, t.stickFile, t.meatFile, t.emptyFile, t.foodFile]) {
      if (!src) continue;
      const img = new Image();
      img.src = src;
    }
  }
  for (const arr of Object.values(MOUSE_FRAMES)) {
    for (const src of arr) {
      const img = new Image();
      img.src = src;
    }
  }

  let settings = {
    size: 195,
    soundEnabled: true,
    volume: 0.72,
    roamMode: 'full',
    layDownChance: 90,
    walkPace: 'slow',
    runFrequency: 'off',
    autoMouse: false,
    openAtLogin: false,
    stats: { purrPopsFed: 0, snacksFed: 0, petsGiven: 0, buttPatsGiven: 0, meowsHeard: 0, miceCaught: 0 },
  };

  let screenW = window.innerWidth;
  let screenH = window.innerHeight;

  const cursor = { x: screenW * 0.5, y: screenH * 0.5, lastX: 0, lastY: 0, speed: 0 };

  // Hand tool: null | { type: 'purrpop', flavor, def, licksLeft, licksTotal, lastLickAt } | { type: 'laser' }
  let activeTool = null;

  // World items (Green Wet Food Plate, Crunchy Treats, Salmon Bites, Green Turf Mat)
  let nextItemId = 1;
  const worldItems = [];

  // Live Scurrying Mouse State
  const liveMouse = {
    active: false,
    x: -100,
    y: -100,
    vx: 0,
    vy: 0,
    facingRight: true,
    targetX: 0,
    targetY: 0,
    pauseTimer: 0,
    strideDist: 0,
    frameIdx: 0,
    fleeTime: 0,
    stamina: 1.0, // Slowly tires during a thrilling chase so Clyde reliably catches it!
    lastSqueakAt: 0,
    spawnedAt: 0,
  };

  // Dual-layer smooth crossfade state
  let activeLayer = 'a'; // 'a' or 'b'
  let currentPoseId = 'idle_sit';
  let displaySize = 195;

  // Clyde's live physics & behavior state
  const clyde = {
    x: Math.round(screenW * 0.70),
    y: Math.round(screenH - 36),
    vx: 0,
    vy: 0,
    facingRight: true,
    // Organic curved path state (Quadratic Bezier)
    pathStartX: 0,
    pathStartY: 0,
    pathCtrlX: 0,
    pathCtrlY: 0,
    pathEndX: 0,
    pathEndY: 0,
    pathT: 1,
    pathLen: 1,
    pathSpeed: 120,
    currentSpeed: 0,
    strideDist: 0,
    // Parabolic pounce arc
    pounceStartX: 0,
    pounceStartY: 0,
    pounceEndX: 0,
    pounceEndY: 0,
    pounceT: 0,
    pounceDur: 0.46,
    pounceArcH: 62,
    pounceTarget: 'mouse', // 'mouse' | 'cursor'
    airHeight: 0,
    // State machine
    state: 'idle', // idle | walk | zoomies | hunt_spot | hunt_stalk | hunt_wiggle | hunt_chase | hunt_pounce | mouse_caught_pin | mouse_caught_carry | eat_purrpop | eat_item | belly | pet | nap | stretch | groom | peek | drag | showcase
    stateTimer: 4.5,
    animClock: 0,
    breathPhase: 0,
    petEnergy: 0,
    lastPetAt: 0,
    patBounce: 0,          // Springy recoil animation whenever Clyde gets a butt pat!
    autoPatBeatsLeft: 0,   // Rhythmic auto butt-bongo pats when triggered from Care Dock / Tray!
    lastAutoPatAt: 0,
    scratchKind: 'head',   // 'butt' | 'head'
    isDragging: false,
    dragOffX: 0,
    dragOffY: 0,
    activeItemId: null,
    bubbleTimeout: null,
    lastRandomMeowAt: performance.now(),
    lastAutoMouseAt: performance.now(),
    catnipBoostUntil: 0,
    cursorCatchCooldownUntil: 0,
  };

  let dockOpen = false;
  let galleryOpen = false;
  let settingsOpen = false;
  let activeGalleryCat = 'All';
  let lastHitSync = 0;

  function getWalkSpeed() {
    if (settings.walkPace === 'brisk') return 160;
    if (settings.walkPace === 'normal') return 120;
    return 82; // True Clyde big-cat relaxed stroll!
  }

  function getRunSpeed() {
    if (settings.walkPace === 'brisk') return 320;
    if (settings.walkPace === 'normal') return 260;
    return 210; // Big cat easy bound
  }

  // === LOCKED ANIMATION CYCLES (Zero Mixed-Sheet Jumping, Zero Ghosting!) ===
  const WALK_RIGHT_CYCLE = [
    'walk_r_1', 'walk_r_2', 'walk_r_3', 'walk_r_4',
    'walk_r_5', 'walk_r_6', 'walk_r_7', 'walk_r_8',
  ];
  const WALK_LEFT_CYCLE = [
    'walk_l_1', 'walk_l_2', 'walk_l_3', 'walk_l_4',
    'walk_l_5', 'walk_l_6', 'walk_l_7', 'walk_l_8',
  ];
  // Pure same-sheet locked sprint cycles (NEVER mix mismatched scales!)
  const SPRINT_RIGHT_CYCLE = ['sprint_r_1', 'sprint_r_3', 'sprint_r_2', 'sprint_r_4'];
  const SPRINT_LEFT_CYCLE = WALK_LEFT_CYCLE;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function getTargetSpriteSize() {
    const pose = POSE_MAP[currentPoseId] || POSES[0];
    return Math.round(settings.size * (pose.scale || 1.0));
  }

  function getClydeMouthScreenPos() {
    const pose = POSE_MAP[currentPoseId] || POSES[0];
    const sz = displaySize;
    const left = clyde.x - sz / 2;
    const top = clyde.y - sz - clyde.airHeight;
    const [mx, my] = pose.mouth || [0.62, 0.25];
    return { x: left + sz * mx, y: top + sz * my };
  }

  // Crisp photographic frame switcher — ZERO translucent double-exposure ghosting!
  function setPose(poseId) {
    if (!POSE_MAP[poseId]) return;
    if (currentPoseId === poseId) return;
    currentPoseId = poseId;
    displaySize = getTargetSpriteSize();

    spriteA.style.transition = 'none';
    spriteA.style.opacity = '1';
    spriteA.src = `../assets/poses/${poseId}.png`;
    spriteB.style.transition = 'none';
    spriteB.style.opacity = '0';

    // Hug speech bubble & quick paw button right above Clyde's actual ears for EVERY pose!
    const topPct = POSE_MAP[poseId].topPct ?? 3;
    clydeBubble.style.bottom = `${clamp(100 - topPct + 2, 48, 102)}%`;
    quickTrigger.style.top = `${clamp(topPct + 2, 4, 52)}%`;
  }

  function showBubble(text, ms = 2400) {
    clydeBubble.textContent = text;
    clydeBubble.classList.add('visible');
    if (clyde.bubbleTimeout) clearTimeout(clyde.bubbleTimeout);
    clyde.bubbleTimeout = setTimeout(() => clydeBubble.classList.remove('visible'), ms);
  }

  function spawnParticle(x, y, html, opts = {}) {
    const el = document.createElement('div');
    el.className = `particle ${opts.className || ''}`;
    el.innerHTML = html;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.fontSize = `${opts.size || 18}px`;
    el.style.setProperty('--dx', `${opts.dx ?? (Math.random() - 0.5) * 44}px`);
    el.style.setProperty('--dy', `${opts.dy ?? -(36 + Math.random() * 44)}px`);
    el.style.setProperty('--dur', `${opts.dur || 1.25}s`);
    particlesLayer.appendChild(el);
    setTimeout(() => el.remove(), (opts.dur || 1.25) * 1000 + 80);
  }

  function spawnHearts(x, y, count = 2) {
    const icons = ['🧡', '💛', '✨', '💕'];
    for (let i = 0; i < count; i++) {
      spawnParticle(
        x + (Math.random() - 0.5) * 34,
        y + (Math.random() - 0.5) * 20,
        pick(icons),
        { size: 15 + Math.random() * 8, dur: 1.1 + Math.random() * 0.5 }
      );
    }
  }

  function spawnCrumbs(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      spawnParticle(
        x + (Math.random() - 0.5) * 18,
        y + (Math.random() - 0.5) * 12,
        '',
        {
          className: 'crumb-particle',
          dx: (Math.random() - 0.5) * 52,
          dy: 20 + Math.random() * 40,
          dur: 0.7 + Math.random() * 0.35,
        }
      );
    }
  }

  function persistStats() {
    document.getElementById('stat-purrpops').textContent = `🍭 ${settings.stats.purrPopsFed || 0}`;
    document.getElementById('stat-snacks').textContent = `🍽️ ${settings.stats.snacksFed || 0}`;
    document.getElementById('stat-mice').textContent = `🐭 ${settings.stats.miceCaught || 0}`;
    document.getElementById('stat-buttpats').textContent = `🖐️ ${settings.stats.buttPatsGiven || 0}`;
    document.getElementById('stat-pets').textContent = `💛 ${settings.stats.petsGiven || 0}`;
    api.saveSettingsPartial({ stats: settings.stats });
  }

  function updateMoodLabel(text) {
    dockMoodLabel.textContent = text;
  }

  // === ORGANIC CURVED PATH PLANNER ===
  function planCurvedPath(destX, destY, speed = 135) {
    const padX = Math.max(95, settings.size * 0.58);
    const sx = clyde.x;
    const sy = clyde.y;
    const ex = clamp(destX, padX, screenW - padX);
    const ey = clamp(destY, Math.max(125, settings.size * 0.75), screenH - 12);

    const dx = ex - sx;
    const dy = ey - sy;
    const len = Math.max(1, Math.hypot(dx, dy));

    // Gentle organic feline curve (never robotic ruler-straight!)
    const perpX = -dy / len;
    const perpY = dx / len;
    const curveAmp = clamp(len * 0.16, 12, 115) * (Math.random() < 0.5 ? 1 : -1);
    const cx = clamp((sx + ex) * 0.5 + perpX * curveAmp, padX, screenW - padX);
    const cy = clamp((sy + ey) * 0.5 + perpY * curveAmp, 120, screenH - 12);

    clyde.pathStartX = sx;
    clyde.pathStartY = sy;
    clyde.pathCtrlX = cx;
    clyde.pathCtrlY = cy;
    clyde.pathEndX = ex;
    clyde.pathEndY = ey;
    clyde.pathT = 0;
    clyde.pathLen = len * 1.06;
    clyde.pathSpeed = speed;
  }

  function evalBezier(t) {
    const u = 1 - t;
    return {
      x: u * u * clyde.pathStartX + 2 * u * t * clyde.pathCtrlX + t * t * clyde.pathEndX,
      y: u * u * clyde.pathStartY + 2 * u * t * clyde.pathCtrlY + t * t * clyde.pathEndY,
    };
  }

  // Distance-locked stride frame selector — ZERO foot sliding, ZERO mixed-sheet jumps!
  function updateLocomotionPose(vx, vy, stepDistPx, fast = false) {
    if (Math.abs(vx) > 6) {
      clyde.facingRight = vx > 0;
    }

    const strideLen = fast ? settings.size * 1.15 : settings.size * 0.92;
    clyde.strideDist += stepDistPx;

    const ax = Math.abs(vx);
    const ay = Math.abs(vy);

    if (fast) {
      const cycle = clyde.facingRight ? SPRINT_RIGHT_CYCLE : SPRINT_LEFT_CYCLE;
      const idx = Math.floor((clyde.strideDist / strideLen) * cycle.length) % cycle.length;
      setPose(cycle[idx]);
      return;
    }

    // Walking steeply downward toward the viewer
    if (vy > ax * 1.55 && vy > 25) {
      const idx = Math.floor((clyde.strideDist / (strideLen * 0.65)) * 2) % 2;
      setPose(idx === 0 ? 'walk_down_1' : 'walk_down_2');
      return;
    }

    // Walking steeply upward across screen (glancing back over shoulder)
    if (vy < -ax * 1.45 && vy < -25) {
      setPose(clyde.facingRight ? 'walk_up_r' : 'walk_up_l');
      return;
    }

    // Pure locked 8-frame feline lateral walk cycle!
    const cycle = clyde.facingRight ? WALK_RIGHT_CYCLE : WALK_LEFT_CYCLE;
    const idx = Math.floor((clyde.strideDist / strideLen) * cycle.length) % cycle.length;
    setPose(cycle[idx]);
  }

  // === LIVE SCURRYING MOUSE SYSTEM (CHASE & CATCH!) ===
  function releaseLiveMouse(fromClick = true) {
    closeCareDock();
    stopActiveTool(true);

    // Spawn the live mouse 420–720px away from Clyde (always in clear view even on 4K/ultrawide screens!)
    const goLeft = clyde.x > screenW * 0.48;
    const offsetDist = 440 + Math.random() * 260;
    liveMouse.active = true;
    liveMouse.x = clamp(clyde.x + (goLeft ? -offsetDist : offsetDist), 90, screenW - 90);
    liveMouse.y = clamp(clyde.y - 60 + (Math.random() - 0.5) * 200, 150, screenH - 70);
    liveMouse.facingRight = !goLeft;
    liveMouse.vx = (goLeft ? 1 : -1) * 180;
    liveMouse.vy = (Math.random() - 0.5) * 80;
    liveMouse.targetX = clamp(liveMouse.x + (goLeft ? 160 : -160), 110, screenW - 110);
    liveMouse.targetY = clamp(liveMouse.y + (Math.random() - 0.5) * 140, 140, screenH - 65);
    liveMouse.pauseTimer = 0.4;
    liveMouse.strideDist = 0;
    liveMouse.frameIdx = 0;
    liveMouse.fleeTime = 0;
    liveMouse.stamina = 1.0;
    liveMouse.spawnedAt = performance.now();

    liveMouseEl.classList.add('active');
    liveMouseEl.style.transform = `translate3d(${Math.round(liveMouse.x - 36)}px, ${Math.round(liveMouse.y - 60)}px, 0)`;
    liveMouseImg.src = liveMouse.facingRight ? MOUSE_FRAMES.right[0] : MOUSE_FRAMES.left[0];

    audio.playMouseSqueak(false);

    // Clyde immediately spots the mouse and launches into his 6-stage realistic hunt!
    clyde.state = 'hunt_spot';
    clyde.stateTimer = 0.55;
    clyde.animClock = 0;
    clyde.currentSpeed = 0;
    setPose('idle_sit');
    audio.playHuntChirp();
    showBubble(fromClick ? 'Ooh!! A mouse!! 🐭👀' : 'Wait... a sneaky mouse!! 🐭👀', 2000);
    updateMoodLabel('Spotted a live mouse — locking on!');
  }

  function hideLiveMouse() {
    liveMouse.active = false;
    liveMouseEl.classList.remove('active');
  }

  function updateLiveMouse(dt, now) {
    if (!liveMouse.active) return;

    const dClyde = dist(liveMouse.x, liveMouse.y, clyde.x, clyde.y - 18);
    const elapsed = (now - liveMouse.spawnedAt) / 1000;

    // Mouse gradually tires after ~4.5s of evading so Clyde ALWAYS catches it cleanly!
    if (clyde.state === 'hunt_chase') {
      liveMouse.fleeTime += dt;
      liveMouse.stamina = clamp(1.0 - liveMouse.fleeTime / 6.2, 0.38, 1.0);
    }

    // Danger sense: if Clyde gets close or sprints, mouse squeaks and bolts away!
    if (dClyde < 270 && (clyde.state === 'hunt_chase' || clyde.state === 'hunt_pounce' || dClyde < 170)) {
      liveMouse.pauseTimer = 0;
      if (now - liveMouse.lastSqueakAt > 2400 && Math.random() < 0.08) {
        liveMouse.lastSqueakAt = now;
        audio.playMouseSqueak(false);
      }

      // Compute evasion vector away from Clyde + gentle steering away from walls
      let awayX = liveMouse.x - clyde.x;
      let awayY = liveMouse.y - (clyde.y - 18);
      const len = Math.max(1, Math.hypot(awayX, awayY));
      awayX /= len;
      awayY /= len;

      // Wall repulsion so mouse curves along desktop instead of sticking in a corner
      const margin = 120;
      if (liveMouse.x < margin) awayX += 1.3;
      if (liveMouse.x > screenW - margin) awayX -= 1.3;
      if (liveMouse.y < margin + 40) awayY += 1.3;
      if (liveMouse.y > screenH - 90) awayY -= 1.3;

      // Slight zigzag juke!
      const juke = Math.sin(now * 0.0065) * 0.45;
      const steerX = awayX - awayY * juke;
      const steerY = awayY + awayX * juke;
      const sl = Math.max(1, Math.hypot(steerX, steerY));

      const fleeSpeed = (210 + 130 * liveMouse.stamina) * (clyde.state === 'hunt_pounce' ? 0.45 : 1.0);
      liveMouse.vx = lerp(liveMouse.vx, (steerX / sl) * fleeSpeed, clamp(dt * 7.5, 0, 1));
      liveMouse.vy = lerp(liveMouse.vy, (steerY / sl) * fleeSpeed, clamp(dt * 7.5, 0, 1));
    } else if (liveMouse.pauseTimer > 0) {
      // Pausing and twitching nose while Clyde stealth-stalks!
      liveMouse.pauseTimer -= dt;
      liveMouse.vx *= Math.pow(0.03, dt);
      liveMouse.vy *= Math.pow(0.03, dt);
    } else {
      // Casual darting to a random desktop spot
      const dx = liveMouse.targetX - liveMouse.x;
      const dy = liveMouse.targetY - liveMouse.y;
      const d = Math.hypot(dx, dy);
      if (d < 28) {
        liveMouse.pauseTimer = 0.7 + Math.random() * 0.9;
        liveMouse.targetX = clamp(100 + Math.random() * (screenW - 200), 90, screenW - 90);
        liveMouse.targetY = clamp(150 + Math.random() * (screenH - 230), 130, screenH - 65);
      } else {
        const sp = 215;
        liveMouse.vx = lerp(liveMouse.vx, (dx / d) * sp, clamp(dt * 6, 0, 1));
        liveMouse.vy = lerp(liveMouse.vy, (dy / d) * sp, clamp(dt * 6, 0, 1));
      }
    }

    const ox = liveMouse.x;
    const oy = liveMouse.y;
    liveMouse.x = clamp(liveMouse.x + liveMouse.vx * dt, 44, screenW - 44);
    liveMouse.y = clamp(liveMouse.y + liveMouse.vy * dt, 110, screenH - 42);
    const step = dist(ox, oy, liveMouse.x, liveMouse.y);

    if (Math.abs(liveMouse.vx) > 8) {
      liveMouse.facingRight = liveMouse.vx > 0;
    }

    liveMouse.strideDist += step;
    const frames = liveMouse.facingRight ? MOUSE_FRAMES.right : MOUSE_FRAMES.left;
    const fIdx = step > 0.6 ? Math.floor(liveMouse.strideDist / 26) % frames.length : 1;
    if (liveMouseImg.getAttribute('data-src') !== frames[fIdx]) {
      liveMouseImg.setAttribute('data-src', frames[fIdx]);
      liveMouseImg.src = frames[fIdx];
    }

    const tilt = clamp(liveMouse.vy * 0.035, -10, 10) * (liveMouse.facingRight ? 1 : -1);
    liveMouseEl.style.transform = `translate3d(${Math.round(liveMouse.x - 36)}px, ${Math.round(liveMouse.y - 60)}px, 0) rotate(${tilt.toFixed(1)}deg)`;

    // Safety cap: if chase somehow ran > 14s, slow mouse so Clyde finishes the catch cleanly
    if (elapsed > 14 && clyde.state === 'hunt_chase') {
      liveMouse.stamina = 0.25;
    }
  }

  // Clicking the live mouse makes it squeak and dart!
  liveMouseEl.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    audio.playMouseSqueak(false);
    liveMouse.targetX = clamp(120 + Math.random() * (screenW - 240), 90, screenW - 90);
    liveMouse.targetY = clamp(150 + Math.random() * (screenH - 230), 130, screenH - 65);
    liveMouse.pauseTimer = 0;
  });

  // === WORLD ITEMS (Green Wet Food Plate, Crunchy Treats, Salmon, Green Turf Mat) ===
  function positionItemRemoveBtn(item) {
    if (!item || !item.rmBtn) return;
    item.rmBtn.style.left = `${Math.round(item.x + item.width * 0.44)}px`;
    item.rmBtn.style.top = `${Math.round(item.y - item.height * 0.36)}px`;
  }

  function sendClydeToEatItem(item) {
    if (!item || !item.def.edible || item.bitesLeft <= 0) return;
    clyde.activeItemId = item.id;
    const eatX = clamp(item.x - Math.round(settings.size * 0.28), 75, screenW - 75);
    const eatY = clamp(item.y + Math.round(settings.size * 0.14), 120, screenH - 12);
    const dNow = dist(clyde.x, clyde.y, eatX, eatY);
    if (dNow < 72) {
      clyde.x = eatX;
      clyde.y = eatY;
      clyde.state = 'eat_item';
      clyde.animClock = 0;
      clyde.stateTimer = 25;
      audio.startPurr(0.6, 'happy');
      updateMoodLabel(`Eating off ${item.def.name}!`);
    } else {
      clyde.state = 'walk';
      clyde.animClock = 0;
      clyde.stateTimer = 20;
      planCurvedPath(eatX, eatY, getWalkSpeed() + 28);
      updateMoodLabel(`Strolling over to ${item.def.name}`);
    }
  }

  function spawnWorldItem(kind, x, y) {
    if (kind === 'mouse') {
      releaseLiveMouse(true);
      return null;
    }
    const def = TREATS[kind];
    if (!def) return null;

    if (kind === 'turf') {
      const existing = worldItems.find((it) => it.kind === 'turf');
      if (existing) {
        existing.x = x ?? clamp(clyde.x + 120, 140, screenW - 140);
        existing.y = y ?? clamp(clyde.y, 160, screenH - 70);
        existing.el.style.left = `${existing.x}px`;
        existing.el.style.top = `${existing.y}px`;
        positionItemRemoveBtn(existing);
        audio.playSoftPop();
        showBubble('My favorite green turf mat! 🌿', 2200);
        return existing;
      }
    }

    // Place plate/snacks cleanly right in front of Clyde (slightly to his right so his nose dips right in!)
    const posX = x ?? clamp(clyde.x + (clyde.x > screenW - 220 ? -135 : 135), 95, screenW - 95);
    const posY = y ?? clamp(clyde.y - 14, 130, screenH - 58);

    const el = document.createElement('div');
    el.className = `world-item ${def.mat ? 'mat-item' : ''}`;
    el.style.width = `${def.width}px`;
    el.style.height = `${def.height}px`;
    el.style.left = `${posX}px`;
    el.style.top = `${posY}px`;
    el.title = `${def.name} — Drag to move · Click × or Right-Click to remove`;

    let foodEl = null;
    if (def.emptyFile && def.foodFile) {
      // Layered Green Wet Food Plate: gleaming empty green plate + separate wet food pile that shrinks off the plate!
      const baseImg = document.createElement('img');
      baseImg.className = 'plate-base';
      baseImg.src = def.emptyFile;
      baseImg.alt = def.name;
      el.appendChild(baseImg);

      foodEl = document.createElement('img');
      foodEl.className = 'plate-food';
      foodEl.src = def.foodFile;
      foodEl.alt = 'Wet Food';
      el.appendChild(foodEl);
    } else {
      const img = document.createElement('img');
      img.src = def.file;
      img.alt = def.name;
      el.appendChild(img);
    }

    // Always-on-top remove button in #item-controls-layer (z-index 48 — NEVER blocked by Clyde!)
    const rmBtn = document.createElement('button');
    rmBtn.className = 'item-remove-float';
    rmBtn.textContent = '×';
    rmBtn.title = `Remove ${def.name}`;
    itemControlsLayer.appendChild(rmBtn);

    const item = {
      id: nextItemId++,
      kind,
      def,
      x: posX,
      y: posY,
      width: def.width,
      height: def.height,
      bitesLeft: def.bitesTotal || 0,
      bitesTotal: def.bitesTotal || 0,
      el,
      foodEl,
      rmBtn,
      dragging: false,
      autoRemoveTimer: null,
    };
    positionItemRemoveBtn(item);

    rmBtn.addEventListener('mousedown', (e) => e.stopPropagation());
    rmBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.playSoftPop();
      removeWorldItem(item.id);
    });

    // Right-click any plate, snack, or mat to remove it instantly!
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.playSoftPop();
      removeWorldItem(item.id);
    });

    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      item.dragging = true;
      let moved = false;
      const startX = e.clientX, startY = e.clientY;
      const offX = e.clientX - item.x;
      const offY = e.clientY - item.y;
      const onMove = (me) => {
        if (Math.hypot(me.clientX - startX, me.clientY - startY) > 5) moved = true;
        item.x = clamp(me.clientX - offX, 40, screenW - 40);
        item.y = clamp(me.clientY - offY, 40, screenH - 30);
        el.style.left = `${item.x}px`;
        el.style.top = `${item.y}px`;
        positionItemRemoveBtn(item);
      };
      const onUp = () => {
        item.dragging = false;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (moved && item.def.edible && item.bitesLeft > 0) {
          // If the user dragged the plate/snack somewhere new, Clyde immediately walks to the new spot!
          sendClydeToEatItem(item);
        } else if (!moved && item.def.eatType === 'bowl' && item.bitesLeft <= 0) {
          // Clicking an empty clean green plate refills it with fresh wet food!
          if (item.autoRemoveTimer) { clearTimeout(item.autoRemoveTimer); item.autoRemoveTimer = null; }
          item.bitesLeft = item.bitesTotal;
          if (item.foodEl) {
            item.foodEl.style.opacity = '1';
            item.foodEl.style.transform = 'scale(1)';
          }
          audio.playSoftPop();
          showBubble('Ooh, refills!! 🍽️🧡', 2000);
          sendClydeToEatItem(item);
        }
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    (def.mat ? matsLayer : itemsLayer).appendChild(el);
    worldItems.push(item);
    audio.playSoftPop();

    if (def.edible) {
      audio.playMeow('beg');
      showBubble(kind === 'wetfood' ? 'Wet food on my green plate!! 🍽️' : 'Yummy snacks!! 🐾', 2400);
      sendClydeToEatItem(item);
    } else if (def.mat) {
      showBubble('Oooh, my green turf mat! 🌿', 2200);
      clyde.state = 'walk';
      clyde.animClock = 0;
      clyde.stateTimer = 16;
      planCurvedPath(item.x, item.y + 24, getWalkSpeed());
      updateMoodLabel('Heading over to lay on his green turf mat');
    }

    return item;
  }

  function removeWorldItem(id) {
    const idx = worldItems.findIndex((it) => it.id === id);
    if (idx === -1) return;
    const [item] = worldItems.splice(idx, 1);
    if (item.autoRemoveTimer) clearTimeout(item.autoRemoveTimer);
    if (item.rmBtn) item.rmBtn.remove();
    item.el.remove();
    if (clyde.activeItemId === id) {
      clyde.activeItemId = null;
      if (clyde.state === 'eat_item') {
        audio.stopPurr(0.6);
        enterIdle(4);
      }
    }
    syncHitRegions();
  }

  function clearWorldItems() {
    while (worldItems.length > 0) {
      const it = worldItems.pop();
      if (it.autoRemoveTimer) clearTimeout(it.autoRemoveTimer);
      if (it.rmBtn) it.rmBtn.remove();
      it.el.remove();
    }
    hideLiveMouse();
    clyde.activeItemId = null;
    if (clyde.state === 'eat_item') {
      audio.stopPurr(0.6);
      enterIdle(4);
    }
    syncHitRegions();
  }

  // === HAND TOOLS: BONKERS PURR POPS & LASER POINTER ===
  function startPurrPop(flavor = 'chicken') {
    stopActiveTool(true);
    closeCareDock();
    const def = TREATS[`purrpop_${flavor}`] || TREATS.purrpop_chicken;

    activeTool = {
      type: 'purrpop',
      flavor,
      def,
      licksLeft: def.licksTotal,
      licksTotal: def.licksTotal,
      lastLickAt: 0,
      finishing: false,
    };

    heldPurrPopStick.src = def.stickFile;
    heldPurrPopMeat.src = def.meatFile;
    heldPurrPopMeat.style.opacity = '1';
    heldPurrPopMeat.style.transform = 'scale(1)';
    purrPopFill.style.width = '100%';
    heldPurrPopEl.classList.add('active');
    heldPurrPopEl.style.left = `${cursor.x}px`;
    heldPurrPopEl.style.top = `${cursor.y}px`;

    toolBannerText.textContent = `🍭 Holding ${def.name} — Hold the meat near Clyde's face (or click near him) so he eats it off the stick!`;
    toolBanner.classList.add('visible');
    api.setForceInteractive(true);

    audio.playMeow('beg');
    showBubble(`Ooh!! A ${def.name}!! 🍭`, 2600);
    clyde.state = 'eat_purrpop';
    clyde.stateTimer = 60;
    updateMoodLabel(`Licking his ${def.name} off the stick!`);
  }

  function toggleLaser() {
    if (activeTool && activeTool.type === 'laser') {
      stopActiveTool();
      return;
    }
    stopActiveTool(true);
    closeCareDock();
    activeTool = { type: 'laser' };
    laserDotEl.classList.add('active');
    laserDotEl.style.left = `${cursor.x}px`;
    laserDotEl.style.top = `${cursor.y}px`;
    toolBannerText.textContent = '🔴 Laser Pointer Active — Wave it anywhere across your screen!';
    toolBanner.classList.add('visible');
    api.setForceInteractive(true);
    audio.playHuntChirp();
    showBubble('Red dot!! 🔴⚡', 1800);
    clyde.state = 'zoomies';
    clyde.stateTimer = 60;
    updateMoodLabel('Chasing the laser dot!');
  }

  function stopActiveTool(silent = false) {
    if (!activeTool) return;
    activeTool = null;
    heldPurrPopEl.classList.remove('active');
    laserDotEl.classList.remove('active');
    toolBanner.classList.remove('visible');
    api.setForceInteractive(false);
    audio.stopPurr(0.7);
    if (!silent && (clyde.state === 'eat_purrpop' || clyde.state === 'zoomies')) {
      enterIdle(5);
    }
  }

  toolBannerStop.addEventListener('click', (e) => {
    e.stopPropagation();
    stopActiveTool();
  });

  // === CLYDE BEHAVIOR TRANSITIONS ===
  const LAY_DOWN_POSES = [
    'loaf_awake',
    'real_splay_lounge',
    'real_lounge_sun',
    'nap_curled',
    'real_nap_toebeans',
    'belly_up_sweet',
  ];

  function startLayDown(duration = null, showMsg = false) {
    clyde.state = 'nap';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.currentSpeed = 0;
    clyde.airHeight = 0;
    // Long, peaceful big-cat lounging sessions (18–34 seconds!)
    clyde.stateTimer = duration ?? (18 + Math.random() * 16);
    clyde.animClock = 0;
    const pose = pick(LAY_DOWN_POSES);
    setPose(pose);
    if (pose === 'nap_curled' || pose === 'real_nap_toebeans') {
      audio.startPurr(0.28, 'soft');
      updateMoodLabel('Curled up napping peacefully 💤');
    } else if (pose === 'belly_up_sweet') {
      audio.startPurr(0.32, 'cozy');
      updateMoodLabel('Lounging belly-up like a big cozy boy 💛');
    } else {
      audio.stopPurr(0.9);
      updateMoodLabel('Laying down relaxing on your screen 🧡');
    }
    if (showMsg) {
      showBubble(pick(['Time to lay down... 💤', 'Big cozy loaf 🧡', 'Just lounging here 🐾']), 2200);
    }
  }

  function enterIdle(duration = null) {
    clyde.state = 'idle';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.currentSpeed = 0;
    clyde.airHeight = 0;
    clyde.stateTimer = duration ?? (4.5 + Math.random() * 4.5);
    clyde.animClock = 0;
    const layRatio = clamp((settings.layDownChance ?? 90) / 100, 0.1, 0.95);
    if (Math.random() < layRatio) {
      setPose(pick(['loaf_awake', 'real_splay_lounge', 'real_lounge_sun', 'idle_slowblink']));
      updateMoodLabel('Relaxing cozily on your screen');
    } else {
      setPose(pick(['idle_sit', 'idle_tilt', 'idle_slowblink', 'loaf_awake', 'real_sit_tailout']));
      updateMoodLabel('Watching over you lovingly');
    }
    audio.stopPurr(0.9);
  }

  function startRoamWalk(destX = null, destY = null, fast = false) {
    const padX = Math.max(95, settings.size * 0.58);
    const topBound = settings.roamMode === 'bottom' ? screenH - 18 : Math.max(150, settings.size * 0.9);
    const botBound = screenH - 14;

    if (destX == null || destY == null) {
      const turf = worldItems.find((it) => it.kind === 'turf');
      if (turf && Math.random() < 0.35) {
        destX = turf.x + (Math.random() - 0.5) * 36;
        destY = turf.y + 24;
      } else {
        for (let tries = 0; tries < 8; tries++) {
          const ang = Math.random() * Math.PI * 2;
          const rDist = 220 + Math.random() * 460;
          const rx = clamp(clyde.x + Math.cos(ang) * rDist, padX, screenW - padX);
          const ry =
            settings.roamMode === 'bottom'
              ? botBound - Math.random() * 14
              : clamp(clyde.y + Math.sin(ang) * rDist * 0.65, topBound, botBound);
          if (dist(clyde.x, clyde.y, rx, ry) > 180 || tries === 7) {
            destX = rx;
            destY = ry;
            break;
          }
        }
      }
    }

    const baseWalk = getWalkSpeed();
    planCurvedPath(destX, destY, fast ? getRunSpeed() : baseWalk + Math.random() * 14);
    clyde.state = fast ? 'zoomies' : 'walk';
    clyde.stateTimer = fast ? 5.5 : 18;
    clyde.animClock = 0;
    updateMoodLabel(fast ? 'Having playful zoomies!' : 'Taking a calm big-cat stroll');
  }

  function startStretch() {
    closeCareDock();
    clyde.state = 'stretch';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.currentSpeed = 0;
    clyde.stateTimer = 3.2;
    clyde.animClock = 0;
    setPose('stretch_front');
    audio.startPurr(0.45, 'cozy');
    showBubble('Biiig stretch!! 🐾', 2200);
    updateMoodLabel('Doing a big luxurious stretch');
  }

  function startGroom() {
    clyde.state = 'groom';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.currentSpeed = 0;
    clyde.stateTimer = 4.2;
    clyde.animClock = 0;
    setPose('groom_paw');
    audio.startPurr(0.42, 'soft');
    updateMoodLabel('Grooming his white paw cleanly');
  }

  // Detect whether a screen point (x, y) is over Clyde's rear/rump/tail-base vs his head/chin!
  function isPointOnClydeButt(x, y) {
    const sz = displaySize;
    const left = clyde.x - sz / 2;
    const rx = (x - left) / sz; // 0 = far left, 1 = far right
    const pose = POSE_MAP[currentPoseId] || POSES[0];
    const [mx] = pose.mouth || [0.62, 0.25];
    // Whichever side is OPPOSITE Clyde's mouth/face is his plump rear & tail-base!
    if (mx >= 0.5) {
      // Head is on the right side -> rump / tail-base is on the LEFT half (rx < 0.50)!
      return rx < 0.50;
    } else {
      // Head is on the left side -> rump / tail-base is on the RIGHT half (rx > 0.50)!
      return rx > 0.50;
    }
  }

  function deliverSingleButtPat(px = null, py = null) {
    audio.preload();
    audio.playButtPat();
    audio.startPurr(0.92, 'deep');

    clyde.state = 'butt_pat';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.currentSpeed = 0;
    clyde.stateTimer = Math.max(clyde.stateTimer, 4.2);
    clyde.lastPetAt = performance.now();
    clyde.patBounce = 1.0;

    // Classic cat "elevator butt"!! Alternates arched question-mark tail & high-rump stretch!
    const useElevator = (settings.stats.buttPatsGiven || 0) % 3 === 1;
    setPose(useElevator ? 'stretch_front' : 'pet_lean_arch');

    const fx = px ?? (clyde.x - displaySize * 0.16);
    const fy = py ?? (clyde.y - displaySize * 0.45);
    spawnParticle(fx, fy, pick(['🖐️', '🧡', '✨', '💛']), {
      size: 18,
      dx: (Math.random() - 0.5) * 32,
      dy: -42,
      dur: 0.95,
    });
    spawnHearts(clyde.x, clyde.y - displaySize * 0.65, 2);

    settings.stats.buttPatsGiven = (settings.stats.buttPatsGiven || 0) + 1;
    persistStats();

    if (settings.stats.buttPatsGiven % 4 === 1) {
      audio.playMeow('sweet');
    }
    const msgs = [
      'Ooh YES!! Butt pats!! 🖐️🧡',
      'Elevator butt!! Right by my tail!! 🐾💛',
      'More butt bongos please!! 🥁🧡',
      'Best butt scratches ever!! 💕',
    ];
    showBubble(pick(msgs), 2200);
    updateMoodLabel('Purring loudly for butt pats & scratches!! 🧡');
  }

  function startButtPatsSession() {
    closeCareDock();
    clyde.autoPatBeatsLeft = 7; // Rhythmic 7-beat gentle big-cat butt-bongo session!
    clyde.lastAutoPatAt = 0;
    deliverSingleButtPat();
  }

  function startBellyRubs() {
    closeCareDock();
    clyde.state = 'belly';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.currentSpeed = 0;
    clyde.stateTimer = 10.5;
    clyde.animClock = 0;
    setPose('belly_up_sweet');
    audio.startPurr(0.82, 'deep');
    spawnHearts(clyde.x, clyde.y - displaySize * 0.55, 4);
    showBubble('Belly rubs please!! 💛', 2400);
    settings.stats.petsGiven += 1;
    persistStats();
    updateMoodLabel('Flopped belly-up purring happily!');
  }

  function startNap() {
    closeCareDock();
    startLayDown(22 + Math.random() * 14, true);
  }

  function startPeekBottom() {
    clyde.state = 'peek';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.currentSpeed = 0;
    clyde.y = screenH + 4;
    clyde.stateTimer = 6.2;
    clyde.animClock = 0;
    setPose(pick(['peek_alert', 'peek_tilt']));
    audio.playMeow('sweet');
    showBubble('Peekaboo! 🐾', 2000);
    updateMoodLabel('Peeking up from the bottom of your screen!');
  }

  function startZoomies() {
    closeCareDock();
    audio.playHuntChirp();
    showBubble('Zoomies!! ⚡🐾', 1800);
    startRoamWalk(null, null, true);
  }

  function callClydeToCursor() {
    closeCareDock();
    audio.playMeow('sweet');
    settings.stats.meowsHeard += 1;
    persistStats();
    showBubble('Coming!! 🧡', 2000);
    const tx = clamp(cursor.x, 95, screenW - 95);
    const ty = clamp(cursor.y + settings.size * 0.35, 140, screenH - 14);
    // Big cat walks calmly over when called (no frantic sprinting unless runFrequency === 'often')
    startRoamWalk(tx, ty, settings.runFrequency === 'often' && dist(clyde.x, clyde.y, tx, ty) > 550);
  }

  function launchPounce(targetX, targetY, targetKind = 'mouse') {
    clyde.state = 'hunt_pounce';
    clyde.pounceStartX = clyde.x;
    clyde.pounceStartY = clyde.y;
    clyde.pounceEndX = clamp(targetX, 75, screenW - 75);
    clyde.pounceEndY = clamp(targetY + 14, 120, screenH - 14);
    clyde.pounceT = 0;
    clyde.pounceDur = 0.44;
    clyde.pounceArcH = 68;
    clyde.pounceTarget = targetKind;
    clyde.facingRight = targetX >= clyde.x;
    setPose(clyde.facingRight ? 'sprint_r_4' : 'run_l_1', 40);
    audio.playHuntChirp();
  }

  function chooseNextAutonomousBehavior() {
    // 1. Live mouse active? Go hunt it!
    if (liveMouse.active) {
      clyde.state = 'hunt_stalk';
      clyde.stateTimer = 2.0;
      clyde.animClock = 0;
      return;
    }

    // 2. Uneaten food on screen? Go eat it!
    const edible = worldItems.find((it) => it.def.edible && it.bitesLeft > 0);
    if (edible) {
      clyde.activeItemId = edible.id;
      startRoamWalk(edible.x - 56, edible.y + 18, false);
      return;
    }

    // 3. Occasional surprise live mouse visit (ONLY if enabled in Settings!)
    const now = performance.now();
    if (
      settings.autoMouse === true &&
      settings.roamMode !== 'cozy' &&
      now - clyde.lastAutoMouseAt > 110000 &&
      Math.random() < 0.25
    ) {
      clyde.lastAutoMouseAt = now;
      releaseLiveMouse(false);
      return;
    }

    // 4. On green turf mat -> extra love for laying down & sprawling!
    const turf = worldItems.find((it) => it.kind === 'turf');
    if (turf && dist(clyde.x, clyde.y, turf.x, turf.y + 20) < 95 && Math.random() < 0.88) {
      startLayDown(22 + Math.random() * 14, false);
      updateMoodLabel('Lounging on his green turf mat 🌿');
      return;
    }

    if (settings.roamMode === 'cozy') {
      const r = Math.random();
      if (r < 0.84) startLayDown();
      else if (r < 0.93) startGroom();
      else startStretch();
      return;
    }

    if (settings.roamMode === 'follow') {
      if (dist(clyde.x, clyde.y, cursor.x, cursor.y + 60) > 155) {
        startRoamWalk(cursor.x, cursor.y + 60, false);
      } else {
        startLayDown(8 + Math.random() * 6, false);
      }
      return;
    }

    if (settings.roamMode === 'chase_cursor') {
      if (now > clyde.cursorCatchCooldownUntil && dist(clyde.x, clyde.y, cursor.x, cursor.y + 30) > 95) {
        clyde.state = 'hunt_stalk';
        clyde.stateTimer = 1.4;
        clyde.animClock = 0;
        updateMoodLabel('Stalking your mouse cursor! 🖱️');
        return;
      }
      startLayDown(5, false);
      return;
    }

    // === USER-CUSTOMIZABLE LAY-DOWN PERCENTAGE (Default: 90% True Clyde!) ===
    const layRatio = clamp((settings.layDownChance ?? 90) / 100, 0.1, 0.95);
    if (Math.random() < layRatio) {
      // Laying down / lounging! (Mostly loaf, curled sleep, sun-lounge, splay, belly-up)
      if (Math.random() < 0.16) {
        startBellyRubs();
      } else {
        startLayDown(18 + Math.random() * 16, false);
      }
      return;
    }

    // Active slice (10% of the time by default — calm stroll, groom, stretch, rare peek; running respects runFrequency!)
    const runChance =
      settings.runFrequency === 'often' ? 0.24 :
      settings.runFrequency === 'rare' ? 0.07 : 0.0;

    const actRoll = Math.random();
    if (actRoll < runChance) {
      startZoomies();
    } else if (actRoll < 0.68) {
      startRoamWalk(null, null, false);
    } else if (actRoll < 0.82) {
      startGroom();
    } else if (actRoll < 0.92) {
      startStretch();
    } else {
      startPeekBottom();
    }
  }

  // === MAIN ANIMATION LOOP (60fps Fluid Physics & Crossfade) ===
  let lastFrameTime = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    clyde.animClock += dt;
    clyde.breathPhase += dt * 2.0;

    // Keep displaySize exact per pose (zero scale-drift mismatch!)
    displaySize = getTargetSpriteSize();

    // Update live scurrying mouse if active
    updateLiveMouse(dt, now);

    // Occasional gentle ambient meow
    if (
      settings.soundEnabled &&
      (clyde.state === 'idle' || clyde.state === 'walk') &&
      now - clyde.lastRandomMeowAt > 52000 &&
      Math.random() < 0.004
    ) {
      clyde.lastRandomMeowAt = now;
      audio.playMeow('sweet');
      if (clyde.state === 'idle') {
        setPose('idle_meow', 90);
        setTimeout(() => {
          if (clyde.state === 'idle') setPose('idle_sit', 110);
        }, 1100);
      }
    }

    // Always check if there is fresh uneaten food on a plate/floor whenever Clyde is resting or idle!
    if (
      (clyde.state === 'idle' || clyde.state === 'nap') &&
      !activeTool &&
      !clyde.isDragging &&
      !liveMouse.active
    ) {
      const freshFood = worldItems.find((it) => it.def.edible && it.bitesLeft > 0 && !it.dragging);
      if (freshFood && clyde.animClock > 1.0) {
        sendClydeToEatItem(freshFood);
      }
    }

    // === STATE EXECUTION ===
    if (clyde.isDragging) {
      setPose('belly_up_rub_bliss', 90);
      clyde.airHeight = 0;
    } else if (activeTool && activeTool.type === 'purrpop') {
      updatePurrPopInteraction(dt, now);
    } else if (activeTool && activeTool.type === 'laser') {
      updateLaserChase(dt);
    } else if (clyde.state === 'showcase') {
      clyde.stateTimer -= dt;
      if (clyde.stateTimer <= 0) enterIdle(5);
    } else if (clyde.state === 'hunt_spot') {
      clyde.stateTimer -= dt;
      if (clyde.stateTimer <= 0) {
        clyde.state = 'hunt_stalk';
        clyde.stateTimer = 1.6 + Math.random() * 0.8;
        clyde.animClock = 0;
        setPose('hunt_stalk', 110);
        updateMoodLabel('Crouching low — stalking the mouse...');
      }
    } else if (clyde.state === 'hunt_stalk') {
      updateHuntStalk(dt);
    } else if (clyde.state === 'hunt_wiggle') {
      clyde.stateTimer -= dt;
      setPose(clyde.facingRight ? 'hunt_stalk' : 'hunt_wiggle');
      if (clyde.stateTimer <= 0) {
        clyde.state = 'hunt_chase';
        clyde.stateTimer = 14;
        clyde.animClock = 0;
        if (liveMouse.active) audio.playMouseSqueak(false);
        showBubble('Pounce time!! ⚡🐭', 1400);
        updateMoodLabel('Sprinting after the mouse!!');
      }
    } else if (clyde.state === 'hunt_chase') {
      updateHuntChase(dt);
    } else if (clyde.state === 'hunt_pounce') {
      updateHuntPounce(dt);
    } else if (clyde.state === 'mouse_caught_pin') {
      clyde.stateTimer -= dt;
      setPose('mouse_caught_pin', 100);
      if (Math.random() < dt * 1.4) {
        spawnHearts(clyde.x, clyde.y - displaySize * 0.68, 1);
      }
      if (clyde.stateTimer <= 0) {
        // Proudly pick up the mouse in his mouth and trot over to show it off to you!
        clyde.state = 'mouse_caught_carry';
        clyde.animClock = 0;
        clyde.stateTimer = 4.6;
        const giftX = clamp(cursor.x + (clyde.x > cursor.x ? 90 : -90), 110, screenW - 110);
        const giftY = clamp(cursor.y + 80, 150, screenH - 20);
        planCurvedPath(giftX, giftY, 138);
        setPose('mouse_caught_carry', 110);
        showBubble('Bringing my catch to you!! 🐭🧡', 2800);
        updateMoodLabel('Proudly carrying his caught mouse to you!');
      }
    } else if (clyde.state === 'mouse_caught_carry') {
      updateMouseVictoryCarry(dt);
    } else if (clyde.state === 'butt_pat') {
      clyde.stateTimer -= dt;
      // Deliver rhythmic gentle butt-bongo pats if triggered from the Care Dock / Tray!
      if (clyde.autoPatBeatsLeft > 0 && now - clyde.lastAutoPatAt > 360) {
        clyde.lastAutoPatAt = now;
        clyde.autoPatBeatsLeft -= 1;
        deliverSingleButtPat();
      }
      if (clyde.stateTimer <= 0 && clyde.autoPatBeatsLeft <= 0) {
        audio.stopPurr(1.0);
        // After good butt pats, big boy Clyde happily flops down to lounge!
        startLayDown(20 + Math.random() * 14, false);
      }
    } else if (clyde.state === 'pet') {
      clyde.stateTimer -= dt;
      if (clyde.scratchKind === 'butt') {
        const buttCycle = ['pet_lean_arch', 'stretch_front'];
        setPose(buttCycle[Math.floor(clyde.animClock / 1.8) % buttCycle.length]);
      } else {
        const headCycle = ['pet_purr_melt', 'pet_lean_arch'];
        setPose(headCycle[Math.floor(clyde.animClock / 1.5) % headCycle.length]);
      }
      if (now - clyde.lastPetAt > 1500 && clyde.stateTimer <= 0) {
        audio.stopPurr(0.85);
        if ((settings.layDownChance ?? 90) >= 60) startLayDown(18 + Math.random() * 14, false);
        else enterIdle(5);
      }
    } else if (clyde.state === 'belly') {
      clyde.stateTimer -= dt;
      setPose(Math.floor(clyde.animClock / 1.7) % 2 === 0 ? 'belly_up_sweet' : 'belly_up_rub_bliss', 160);
      if (Math.random() < dt * 0.9) spawnHearts(clyde.x, clyde.y - displaySize * 0.55, 1);
      if (clyde.stateTimer <= 0) {
        audio.stopPurr(0.8);
        startStretch();
      }
    } else if (clyde.state === 'stretch') {
      clyde.stateTimer -= dt;
      if (clyde.stateTimer <= 0) {
        audio.stopPurr(0.7);
        enterIdle(4);
      }
    } else if (clyde.state === 'groom') {
      clyde.stateTimer -= dt;
      if (Math.random() < dt * 1.1) audio.playLick();
      if (clyde.stateTimer <= 0) {
        audio.stopPurr(0.7);
        enterIdle(4.5);
      }
    } else if (clyde.state === 'nap') {
      clyde.stateTimer -= dt;
      // Gently shift between comfy big-cat laying poses every ~9 seconds so lounging feels alive!
      if (clyde.animClock > 9.0) {
        clyde.animClock = 0;
        const nextLay = pick(LAY_DOWN_POSES);
        setPose(nextLay);
        if (nextLay === 'nap_curled' || nextLay === 'real_nap_toebeans') {
          audio.startPurr(0.26, 'soft');
        } else {
          audio.stopPurr(0.9);
        }
      }
      const isSleepingPose = currentPoseId === 'nap_curled' || currentPoseId === 'real_nap_toebeans';
      if (isSleepingPose && Math.random() < dt * 0.55) {
        spawnParticle(clyde.x + 28, clyde.y - displaySize * 0.56, '💤', {
          size: 14, dx: 18, dy: -46, dur: 1.9,
        });
      }
      if (clyde.stateTimer <= 0) {
        audio.stopPurr(0.9);
        // Decide right away whether to stay laying down (90% default) or stretch & stroll!
        const layRatio = clamp((settings.layDownChance ?? 90) / 100, 0.1, 0.95);
        if (Math.random() < layRatio) {
          startLayDown(18 + Math.random() * 16, false);
        } else {
          startStretch();
        }
      }
    } else if (clyde.state === 'peek') {
      clyde.stateTimer -= dt;
      const peekCycle = ['peek_alert', 'peek_tilt', 'peek_meow', 'peek_bliss'];
      setPose(peekCycle[Math.floor(clyde.animClock / 1.55) % peekCycle.length], 130);
      if (clyde.stateTimer <= 0) {
        clyde.y = screenH - 18;
        startRoamWalk(null, screenH - 140, false);
      }
    } else if (clyde.state === 'eat_item') {
      updateEatItem(dt, now);
    } else if (clyde.state === 'walk' || clyde.state === 'zoomies') {
      updateCurvedWalk(dt);
    } else {
      // Idle
      clyde.stateTimer -= dt;
      if (clyde.animClock > 2.8) {
        clyde.animClock = 0;
        setPose(pick(['idle_sit', 'idle_tilt', 'idle_slowblink', 'loaf_awake', 'paw_wave_beg']), 140);
      }
      if (settings.roamMode === 'follow' && dist(clyde.x, clyde.y, cursor.x, cursor.y + 60) > 145) {
        startRoamWalk(cursor.x, cursor.y + 60, false);
      } else if (
        settings.roamMode === 'chase_cursor' &&
        now > clyde.cursorCatchCooldownUntil &&
        dist(clyde.x, clyde.y, cursor.x, cursor.y + 30) > 105
      ) {
        clyde.state = 'hunt_stalk';
        clyde.stateTimer = 1.1;
        clyde.animClock = 0;
      } else if (clyde.stateTimer <= 0) {
        chooseNextAutonomousBehavior();
      }
    }

    renderClydeTransform(now);

    if (now - lastHitSync > 40) {
      lastHitSync = now;
      syncHitRegions();
    }

    requestAnimationFrame(tick);
  }

  function updateCurvedWalk(dt) {
    const fast = clyde.state === 'zoomies' || performance.now() < clyde.catnipBoostUntil;
    const remainingDist = (1 - clyde.pathT) * clyde.pathLen;

    // Smooth ease-in acceleration & ease-out deceleration!
    let desiredSpeed = fast ? getRunSpeed() : clyde.pathSpeed;
    if (remainingDist < 75) {
      desiredSpeed = Math.max(36, desiredSpeed * (remainingDist / 75));
    }
    clyde.currentSpeed = lerp(clyde.currentSpeed, desiredSpeed, clamp(dt * 6.5, 0, 1));

    const prevX = clyde.x;
    const prevY = clyde.y;
    const stepT = (clyde.currentSpeed * dt) / Math.max(1, clyde.pathLen);
    clyde.pathT = Math.min(1, clyde.pathT + stepT);

    const pt = evalBezier(clyde.pathT);
    clyde.x = clamp(pt.x, 65, screenW - 65);
    clyde.y = clamp(pt.y, 110, screenH - 10);
    clyde.vx = (clyde.x - prevX) / Math.max(0.001, dt);
    clyde.vy = (clyde.y - prevY) / Math.max(0.001, dt);
    const moved = dist(prevX, prevY, clyde.x, clyde.y);

    updateLocomotionPose(clyde.vx, clyde.vy, moved, fast);
    clyde.stateTimer -= dt;

    if (clyde.pathT >= 0.995 || clyde.stateTimer <= 0) {
      clyde.currentSpeed = 0;
      if (clyde.activeItemId != null) {
        const it = worldItems.find((w) => w.id === clyde.activeItemId);
        if (it && it.def.edible && it.bitesLeft > 0) {
          clyde.state = 'eat_item';
          clyde.animClock = 0;
          clyde.stateTimer = 20;
          audio.startPurr(0.55, 'happy');
          updateMoodLabel(`Enjoying ${it.def.name}!`);
          return;
        }
      }
      if (clyde.state === 'zoomies' && clyde.stateTimer > 1.8) {
        startRoamWalk(null, null, true);
        return;
      }
      enterIdle();
    }
  }

  function updateHuntStalk(dt) {
    const isMouse = liveMouse.active;
    const tx = isMouse ? liveMouse.x : cursor.x;
    const ty = isMouse ? liveMouse.y + 12 : cursor.y + 30;
    const dx = tx - clyde.x;
    const dy = ty - clyde.y;
    const d = Math.hypot(dx, dy);

    // Face directly toward the mouse without mirroring Clyde's signature lip spot!
    clyde.facingRight = dx >= 0;
    setPose(clyde.facingRight ? 'hunt_stalk' : 'hunt_wiggle');
    if (d > 140) {
      const stalkSpeed = 68;
      clyde.vx = (dx / d) * stalkSpeed;
      clyde.vy = (dy / d) * stalkSpeed;
      clyde.x = clamp(clyde.x + clyde.vx * dt, 70, screenW - 70);
      clyde.y = clamp(clyde.y + clyde.vy * dt, 115, screenH - 12);
    } else {
      clyde.vx = 0;
      clyde.vy = 0;
    }

    clyde.stateTimer -= dt;
    if (clyde.stateTimer <= 0 || d < 190) {
      clyde.state = 'hunt_wiggle';
      clyde.stateTimer = 0.82;
      clyde.animClock = 0;
      clyde.vx = 0;
      clyde.vy = 0;
      setPose(clyde.facingRight ? 'hunt_stalk' : 'hunt_wiggle');
      updateMoodLabel('Butt-wiggling — about to pounce!!');
    }
  }

  function updateHuntChase(dt) {
    const isMouse = liveMouse.active;
    if (!isMouse && settings.roamMode !== 'chase_cursor') {
      enterIdle(4);
      return;
    }

    // Predictive lead intercept so Clyde cuts off the fleeing mouse like a real predator!
    const leadX = isMouse ? liveMouse.x + liveMouse.vx * 0.18 : cursor.x;
    const leadY = isMouse ? liveMouse.y + liveMouse.vy * 0.18 + 14 : cursor.y + 30;
    const rawDist = isMouse
      ? dist(clyde.x, clyde.y, liveMouse.x, liveMouse.y + 12)
      : dist(clyde.x, clyde.y, cursor.x, cursor.y + 30);

    // Close enough -> LAUNCH AIRBORNE POUNCE TO CATCH IT!!
    if (rawDist < 155) {
      launchPounce(isMouse ? liveMouse.x : cursor.x, isMouse ? liveMouse.y : cursor.y, isMouse ? 'mouse' : 'cursor');
      return;
    }

    const dx = leadX - clyde.x;
    const dy = leadY - clyde.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    const sprintSpeed = isMouse ? 445 : 335;
    clyde.vx = lerp(clyde.vx, (dx / d) * sprintSpeed, clamp(dt * 10, 0, 1));
    clyde.vy = lerp(clyde.vy, (dy / d) * sprintSpeed, clamp(dt * 10, 0, 1));

    const ox = clyde.x;
    const oy = clyde.y;
    clyde.x = clamp(clyde.x + clyde.vx * dt, 65, screenW - 65);
    clyde.y = clamp(clyde.y + clyde.vy * dt, 110, screenH - 12);
    const moved = dist(ox, oy, clyde.x, clyde.y);

    updateLocomotionPose(clyde.vx, clyde.vy, moved, true);
    clyde.stateTimer -= dt;
    if (clyde.stateTimer <= 0) {
      if (isMouse) launchPounce(liveMouse.x, liveMouse.y, 'mouse');
      else enterIdle(4);
    }
  }

  function updateHuntPounce(dt) {
    clyde.pounceT = Math.min(1, clyde.pounceT + dt / clyde.pounceDur);
    // Home slightly onto live mouse during first half of leap so catch feels crisp & accurate!
    if (clyde.pounceTarget === 'mouse' && liveMouse.active && clyde.pounceT < 0.72) {
      clyde.pounceEndX = lerp(clyde.pounceEndX, liveMouse.x, clamp(dt * 12, 0, 1));
      clyde.pounceEndY = lerp(clyde.pounceEndY, liveMouse.y + 14, clamp(dt * 12, 0, 1));
    }

    // Ease-out horizontal + smooth parabolic arc vertically!
    const ease = 1 - Math.pow(1 - clyde.pounceT, 2);
    clyde.x = lerp(clyde.pounceStartX, clyde.pounceEndX, ease);
    clyde.y = lerp(clyde.pounceStartY, clyde.pounceEndY, ease);
    clyde.airHeight = Math.sin(clyde.pounceT * Math.PI) * clyde.pounceArcH;

    if (clyde.pounceT >= 1) {
      clyde.airHeight = 0;
      clyde.vx = 0;
      clyde.vy = 0;

      if (clyde.pounceTarget === 'mouse' && liveMouse.active) {
        // CAUGHT THE MOUSE!!
        hideLiveMouse();
        audio.playMouseSqueak(true);
        setTimeout(() => audio.playMeow('sweet'), 240);
        audio.startPurr(0.85, 'happy');
        spawnHearts(clyde.x, clyde.y - displaySize * 0.65, 6);
        spawnParticle(clyde.x, clyde.y - displaySize * 0.85, '🏆', { size: 22, dy: -55, dur: 1.6 });

        settings.stats.miceCaught = (settings.stats.miceCaught || 0) + 1;
        persistStats();

        clyde.state = 'mouse_caught_pin';
        clyde.stateTimer = 2.7;
        clyde.animClock = 0;
        setPose('mouse_caught_pin', 75);
        showBubble('I caught the mouse!! 🐭🏆', 2700);
        updateMoodLabel('Caught the mouse under his paw!! 🏆');
      } else {
        // Tagged the user's computer mouse cursor!
        clyde.cursorCatchCooldownUntil = performance.now() + 6500;
        audio.playMeow('chirp');
        spawnHearts(clyde.x, clyde.y - displaySize * 0.65, 4);
        setPose('paw_wave_beg', 80);
        showBubble('Got your mouse cursor!! 🐾🧡', 2200);
        clyde.state = 'idle';
        clyde.stateTimer = 3.5;
        updateMoodLabel('Playfully tagged your cursor!');
      }
    }
  }

  function updateMouseVictoryCarry(dt) {
    const prevX = clyde.x;
    const prevY = clyde.y;
    const stepT = (clyde.pathSpeed * dt) / Math.max(1, clyde.pathLen);
    clyde.pathT = Math.min(1, clyde.pathT + stepT);
    const pt = evalBezier(clyde.pathT);
    clyde.x = clamp(pt.x, 75, screenW - 75);
    clyde.y = clamp(pt.y, 120, screenH - 12);
    clyde.vx = (clyde.x - prevX) / Math.max(0.001, dt);
    clyde.vy = (clyde.y - prevY) / Math.max(0.001, dt);
    clyde.stateTimer -= dt;

    setPose('mouse_caught_carry', 90);
    if (Math.random() < dt * 1.1) {
      spawnHearts(clyde.x, clyde.y - displaySize * 0.72, 1);
    }

    if (clyde.pathT >= 0.99 || clyde.stateTimer <= 0) {
      clyde.vx = 0;
      clyde.vy = 0;
      audio.playMeow('sweet');
      showBubble('A gift for you!! 🧡🐾', 2600);
      startGroom();
    }
  }

  function takePurrPopBite(now) {
    if (!activeTool || activeTool.type !== 'purrpop' || activeTool.finishing) return;
    activeTool.lastLickAt = now;
    activeTool.licksLeft = Math.max(0, activeTool.licksLeft - 1);
    audio.playLick();
    spawnCrumbs(cursor.x, cursor.y, 4);
    const mouth = getClydeMouthScreenPos();
    if (activeTool.licksLeft % 2 === 0) spawnHearts(mouth.x, mouth.y - 16, 2);

    const ratio = activeTool.licksLeft / activeTool.licksTotal;
    purrPopFill.style.width = `${Math.round(ratio * 100)}%`;

    if (activeTool.licksLeft > 0) {
      // Meat chunk visibly shrinks right off the bare white stick on EVERY bite!
      const meatScale = 0.24 + ratio * 0.76;
      heldPurrPopMeat.style.transform = `scale(${meatScale.toFixed(3)}) rotate(${(Math.random() - 0.5) * 14}deg)`;
    } else {
      // Meat is 100% EATEN OFF THE STICK — leave ONLY the clean bare white lollipop stick briefly!
      activeTool.finishing = true;
      toolBanner.classList.remove('visible');
      heldPurrPopMeat.style.transform = 'scale(0.05)';
      heldPurrPopMeat.style.opacity = '0';

      const wasCatnip = activeTool.flavor === 'catnip';
      settings.stats.purrPopsFed = (settings.stats.purrPopsFed || 0) + 1;
      persistStats();
      setPose('purrpop_lip_lick');
      audio.playMeow('sweet');
      spawnHearts(clyde.x, clyde.y - displaySize * 0.65, 6);
      showBubble(
        wasCatnip ? 'Ate it right off the stick!! 🌿⚡' : 'Licked the Purr Pop stick clean!! 🍭🧡',
        3000
      );
      updateMoodLabel('Licked the Purr Pop right off the stick! 🧡');

      setTimeout(() => {
        stopActiveTool(true);
        if (wasCatnip) {
          clyde.catnipBoostUntil = performance.now() + 9000;
          startZoomies();
        } else {
          startGroom();
        }
      }, 950);
    }
  }

  function updatePurrPopInteraction(dt, now) {
    if (!activeTool || activeTool.type !== 'purrpop') return;
    if (activeTool.finishing) {
      setPose('purrpop_lip_lick');
      return;
    }

    const mouth = getClydeMouthScreenPos();
    const headCenterX = clyde.x;
    const headCenterY = clyde.y - displaySize * 0.62;
    const dMouth = dist(cursor.x, cursor.y, mouth.x, mouth.y);
    const dHead = dist(cursor.x, cursor.y, headCenterX, headCenterY);
    const desiredX = clamp(cursor.x - settings.size * 0.12, 75, screenW - 75);
    const desiredY = clamp(cursor.y + settings.size * 0.68, 125, screenH - 12);
    const dWalk = dist(clyde.x, clyde.y, desiredX, desiredY);

    const reachRadius = Math.max(135, displaySize * 0.68);
    // Eat whenever the meat is near Clyde's face/head OR Clyde walked right up to it (even near bottom edge!)
    const inEatingRange = dMouth < reachRadius || dHead < reachRadius || dWalk <= 46;

    if (inEatingRange) {
      clyde.vx = 0;
      clyde.vy = 0;
      audio.startPurr(0.78, 'happy');

      // If held low near the floor, crouch to lick it; at face height or higher, sit up licking!
      const heldLow = cursor.y > clyde.y - displaySize * 0.34;
      if (heldLow) {
        setPose(Math.floor(clyde.animClock / 0.32) % 2 === 0 ? 'eat_bowl_1' : 'eat_bowl_2');
      } else {
        const lickFrames = [
          'purrpop_sniff', 'purrpop_lick_1', 'purrpop_lick_bliss',
          'purrpop_lick_2', 'purrpop_lick_scrunch', 'purrpop_lick_1', 'purrpop_lick_bliss',
        ];
        setPose(lickFrames[Math.floor(clyde.animClock / 0.26) % lickFrames.length]);
      }

      if (now - activeTool.lastLickAt > 420) {
        takePurrPopBite(now);
      }
    } else {
      audio.stopPurr(0.4);
      // Calm big-cat stroll right over to the Purr Pop!
      const speed = getWalkSpeed() + 34;
      const dx = desiredX - clyde.x;
      const dy = desiredY - clyde.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      clyde.vx = lerp(clyde.vx, (dx / d) * speed, clamp(dt * 8, 0, 1));
      clyde.vy = lerp(clyde.vy, (dy / d) * speed, clamp(dt * 8, 0, 1));
      const ox = clyde.x, oy = clyde.y;
      clyde.x = clamp(clyde.x + clyde.vx * dt, 70, screenW - 70);
      clyde.y = clamp(clyde.y + clyde.vy * dt, 115, screenH - 12);
      updateLocomotionPose(clyde.vx, clyde.vy, dist(ox, oy, clyde.x, clyde.y), false);
    }
  }

  function updateLaserChase(dt) {
    const tx = clamp(cursor.x, 70, screenW - 70);
    const ty = clamp(cursor.y + settings.size * 0.22, 115, screenH - 10);
    const dx = tx - clyde.x;
    const dy = ty - clyde.y;
    const d = Math.hypot(dx, dy);

    if (d > 48) {
      const speed = Math.min(395, 165 + d * 0.6);
      clyde.vx = lerp(clyde.vx, (dx / d) * speed, clamp(dt * 9, 0, 1));
      clyde.vy = lerp(clyde.vy, (dy / d) * speed, clamp(dt * 9, 0, 1));
      const ox = clyde.x, oy = clyde.y;
      clyde.x = clamp(clyde.x + clyde.vx * dt, 65, screenW - 65);
      clyde.y = clamp(clyde.y + clyde.vy * dt, 105, screenH - 10);
      updateLocomotionPose(clyde.vx, clyde.vy, dist(ox, oy, clyde.x, clyde.y), d > 135);
    } else {
      clyde.vx = 0;
      clyde.vy = 0;
      setPose(Math.floor(clyde.animClock / 0.34) % 2 === 0 ? 'paw_wave_beg' : 'hunt_stalk');
    }
  }

  let lastBiteAt = 0;
  function updateEatItem(dt, now) {
    const it = worldItems.find((w) => w.id === clyde.activeItemId);
    if (!it || it.bitesLeft <= 0) {
      audio.stopPurr(0.7);
      startGroom();
      return;
    }

    // If user drags plate away while Clyde is eating, follow it cleanly!
    const idealX = clamp(it.x - Math.round(settings.size * 0.28), 75, screenW - 75);
    const idealY = clamp(it.y + Math.round(settings.size * 0.14), 120, screenH - 12);
    if (!it.dragging && dist(clyde.x, clyde.y, idealX, idealY) > 95) {
      sendClydeToEatItem(it);
      return;
    }
    // Gently snuggle Clyde's nose right over the plate food
    clyde.x = lerp(clyde.x, idealX, clamp(dt * 5, 0, 1));
    clyde.y = lerp(clyde.y, idealY, clamp(dt * 5, 0, 1));

    const isBowl = it.def.eatType === 'bowl';
    if (isBowl) {
      setPose(Math.floor(clyde.animClock / 0.40) % 2 === 0 ? 'eat_bowl_1' : 'eat_bowl_2');
    } else {
      const snackCycle = ['eat_bowl_1', 'eat_crunch', 'eat_crunch', 'purrpop_lip_lick'];
      setPose(snackCycle[Math.floor(clyde.animClock / 0.50) % snackCycle.length]);
    }

    if (now - lastBiteAt > 560) {
      lastBiteAt = now;
      it.bitesLeft = Math.max(0, it.bitesLeft - 1);
      if (isBowl) audio.playLick();
      else audio.playCrunch();
      spawnCrumbs(it.x, it.y - 6, 4);
      if (it.bitesLeft % 2 === 0) spawnHearts(clyde.x, clyde.y - displaySize * 0.55, 1);

      const remain = it.bitesLeft / it.bitesTotal;
      if (isBowl && it.foodEl) {
        // Visually EAT THE WET FOOD RIGHT OFF THE GREEN PLATE bite-by-bite!
        if (it.bitesLeft > 0) {
          const s = 0.22 + remain * 0.78;
          it.foodEl.style.transform = `scale(${s.toFixed(3)})`;
          it.foodEl.style.opacity = `${(0.55 + remain * 0.45).toFixed(2)}`;
        } else {
          it.foodEl.style.transform = 'scale(0.05)';
          it.foodEl.style.opacity = '0';
        }
      } else if (!isBowl) {
        it.el.style.transform = `translate(-50%, -50%) scale(${(0.35 + remain * 0.65).toFixed(3)})`;
      }

      if (it.bitesLeft <= 0) {
        settings.stats.snacksFed = (settings.stats.snacksFed || 0) + 1;
        persistStats();
        audio.stopPurr(0.8);
        audio.playMeow('sweet');
        setPose('purrpop_lip_lick');
        spawnHearts(clyde.x, clyde.y - displaySize * 0.65, 5);
        spawnParticle(it.x, it.y - 16, '✨', { size: 20, dy: -36, dur: 1.3 });
        showBubble(isBowl ? 'Licked my green plate clean!! 🧡✨' : 'Ate every crunchy bite!! 🐾', 2800);
        updateMoodLabel('Full & happy tummy!');
        clyde.activeItemId = null;

        if (isBowl) {
          // Leave clean empty green plate visible briefly (click × / right-click to remove, or click plate to refill!), then auto-clear cleanly!
          it.el.title = 'Empty Green Plate — Click to refill · Click × or Right-Click to remove';
          const plateId = it.id;
          it.autoRemoveTimer = setTimeout(() => {
            const target = worldItems.find((w) => w.id === plateId);
            if (target && target.bitesLeft <= 0) {
              target.el.style.opacity = '0';
              if (target.rmBtn) target.rmBtn.style.opacity = '0';
              setTimeout(() => removeWorldItem(plateId), 420);
            }
          }, 7000);
        } else {
          removeWorldItem(it.id);
        }

        setTimeout(() => {
          if (clyde.state === 'eat_item' || clyde.state === 'idle') startGroom();
        }, 1200);
      }
    }
  }

  // Smooth lifelike feline transform (NO cartoon frog-hopping!)
  function renderClydeTransform(now) {
    const sz = Math.round(displaySize);
    clydeWrap.style.width = `${sz}px`;
    clydeWrap.style.height = `${sz}px`;

    const pose = POSE_MAP[currentPoseId] || POSES[0];
    const sw = pose.shadowW || 0;
    if (sw <= 0) {
      clydeShadow.style.opacity = '0';
    } else {
      const airFactor = clamp(1 - clyde.airHeight / 130, 0.35, 1);
      clydeShadow.style.opacity = clyde.isDragging ? '0.16' : (0.95 * airFactor).toFixed(2);
      clydeShadow.style.width = `${Math.round(sz * sw * airFactor)}px`;
    }

    const left = Math.round(clyde.x - sz / 2);
    const top = Math.round(clyde.y - sz);
    clydeWrap.style.transform = `translate3d(${left}px, ${top}px, 0)`;

    let scaleX = 1;
    let scaleY = 1;
    let offsetX = 0;
    let offsetY = -clyde.airHeight;
    let tiltDeg = 0;

    if (clyde.isDragging) {
      tiltDeg = clamp(clyde.vx * 0.035, -9, 9);
      scaleY = 1.03;
    } else if (clyde.state === 'hunt_pounce') {
      // Natural airborne leap pitch (tilts up on ascent, dips gently on landing!)
      tiltDeg = (0.5 - clyde.pounceT) * 18 * (clyde.facingRight ? -1 : 1);
    } else if (clyde.state === 'hunt_wiggle') {
      // Iconic adorable cat butt-wiggle shimmy!
      offsetX = Math.sin(now * 0.042) * 4.2;
      tiltDeg = Math.sin(now * 0.042) * 2.4;
      scaleY = 0.98 + Math.abs(Math.sin(now * 0.042)) * 0.02;
    } else if (clyde.state === 'walk' || clyde.state === 'mouse_caught_carry') {
      // Head-steady feline stride — tiny 1.3px natural shoulder cadence (NO cartoon bounce!)
      const stridePhase = (clyde.strideDist / (settings.size * 0.44)) * Math.PI * 2;
      offsetY += Math.sin(stridePhase) * 1.3;
      tiltDeg = clamp(clyde.vy * 0.012, -2.5, 2.5) * (clyde.facingRight ? 1 : -1);
    } else if (clyde.state === 'zoomies' || clyde.state === 'hunt_chase') {
      const stridePhase = (clyde.strideDist / (settings.size * 0.55)) * Math.PI * 2;
      offsetY += -Math.abs(Math.sin(stridePhase)) * 5.0;
      tiltDeg = clamp(clyde.vy * 0.018, -4.5, 4.5) * (clyde.facingRight ? 1 : -1);
    } else if (clyde.state === 'nap' || clyde.state === 'belly') {
      const b = Math.sin(clyde.breathPhase * 0.72);
      scaleX = 1 + b * 0.014;
      scaleY = 1 - b * 0.013;
    } else if (clyde.state === 'stretch') {
      const s = Math.sin(Math.min(Math.PI, (clyde.animClock / 3.2) * Math.PI));
      scaleX = 1 + s * 0.045;
      scaleY = 1 - s * 0.025;
    } else if (clyde.state === 'butt_pat') {
      // Springy plush big-cat recoil bounce right when patted + happy purr vibration!
      clyde.patBounce = Math.max(0, clyde.patBounce - dt * 5.2);
      const b = Math.sin(clyde.patBounce * Math.PI);
      const purrVib = Math.sin(now * 0.038) * 0.009;
      scaleX = 1 + b * 0.055 + purrVib;
      scaleY = 1 - b * 0.048 - purrVib * 0.6;
      offsetY += b * 4.5;
      tiltDeg = -b * 3.0;
    } else if (clyde.state === 'pet' || clyde.state === 'eat_purrpop') {
      const purrVib = Math.sin(now * 0.032) * 0.007;
      scaleX = 1 + purrVib;
      scaleY = 1 - purrVib * 0.6;
    } else {
      const b = Math.sin(clyde.breathPhase);
      scaleY = 1 + b * 0.009;
    }

    spriteStack.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)}) rotate(${tiltDeg.toFixed(1)}deg)`;
  }

  // === DIRECT INTERACTION WITH CLYDE ===
  let pointerDown = false;
  let pointerMoved = false;
  let downX = 0;
  let downY = 0;
  let lastClickTime = 0;

  clydeWrap.addEventListener('mousedown', (e) => {
    if (e.target === quickTrigger) return;
    if (activeTool) return;
    if (e.button === 2) {
      e.preventDefault();
      openCareDockNearClyde();
      return;
    }
    if (e.button !== 0) return;

    audio.preload();
    pointerDown = true;
    pointerMoved = false;
    downX = e.clientX;
    downY = e.clientY;
    clyde.dragOffX = e.clientX - clyde.x;
    clyde.dragOffY = e.clientY - clyde.y;
  });

  window.addEventListener('mousemove', (e) => {
    handleCursorPosition(e.clientX, e.clientY);
    if (!pointerDown) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) {
      if (!clyde.isDragging) {
        clyde.isDragging = true;
        clydeWrap.classList.add('dragging');
        closeCareDock();
        audio.playMeow('chirp');
        showBubble('Wheee! Carrying me 🐾', 1600);
      }
      pointerMoved = true;
      const nx = clamp(e.clientX - clyde.dragOffX, 60, screenW - 60);
      const ny = clamp(e.clientY - clyde.dragOffY, 90, screenH - 6);
      clyde.vx = (nx - clyde.x) * 10;
      clyde.x = nx;
      clyde.y = ny;
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (!pointerDown) return;
    pointerDown = false;
    if (clyde.isDragging) {
      clyde.isDragging = false;
      clydeWrap.classList.remove('dragging');
      if ((settings.layDownChance ?? 90) >= 60) startLayDown(18 + Math.random() * 14, false);
      else enterIdle(5);
      return;
    }
    if (!pointerMoved) {
      const now = performance.now();
      const clickedButt = isPointOnClydeButt(e.clientX, e.clientY);

      if (clickedButt) {
        // Clicking or rapid-tapping Clyde's rear/rump gives him immediate BUTT PATS / Butt Bongos!!
        lastClickTime = 0;
        deliverSingleButtPat(e.clientX, e.clientY);
      } else if (now - lastClickTime < 340) {
        lastClickTime = 0;
        startBellyRubs();
      } else {
        lastClickTime = now;
        audio.playMeow('sweet');
        settings.stats.meowsHeard += 1;
        persistStats();
        setPose(pick(['idle_meow', 'paw_wave_beg', 'idle_tilt']));
        spawnHearts(clyde.x, clyde.y - displaySize * 0.72, 2);
        showBubble(pick(['Meow! 🧡', 'Butt pats please? 🖐️', 'Purr Pop time? 🍭', 'Mrrrp! 💛']), 2000);
        clyde.state = 'idle';
        clyde.stateTimer = 4.5;
      }
    }
  });

  clydeWrap.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (activeTool) { stopActiveTool(); return; }
    openCareDockNearClyde();
  });

  quickTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.preload();
    if (dockOpen) closeCareDock();
    else openCareDockNearClyde();
  });

  window.addEventListener('mousedown', (e) => {
    // Left-clicking near Clyde while holding a Purr Pop gives an instant happy lick/bite!
    if (e.button === 0 && activeTool && activeTool.type === 'purrpop' && !activeTool.finishing) {
      if (e.target.closest('#tool-banner')) return;
      const headDist = dist(e.clientX, e.clientY, clyde.x, clyde.y - displaySize * 0.55);
      if (headDist < Math.max(175, displaySize * 0.9)) {
        setPose('purrpop_lick_bliss');
        takePurrPopBite(performance.now());
      }
    }
  });

  window.addEventListener('contextmenu', (e) => {
    if (activeTool) { e.preventDefault(); stopActiveTool(); }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (settingsOpen) closeSettings();
      else if (galleryOpen) closeGallery();
      else if (activeTool) stopActiveTool();
      else if (dockOpen) closeCareDock();
    }
  });

  function handleCursorPosition(x, y) {
    const dx = x - cursor.x;
    const dy = y - cursor.y;
    cursor.speed = Math.hypot(dx, dy);
    cursor.lastX = cursor.x;
    cursor.lastY = cursor.y;
    cursor.x = x;
    cursor.y = y;

    if (activeTool && activeTool.type === 'purrpop') {
      heldPurrPopEl.style.left = `${x}px`;
      heldPurrPopEl.style.top = `${y}px`;
    } else if (activeTool && activeTool.type === 'laser') {
      laserDotEl.style.left = `${x}px`;
      laserDotEl.style.top = `${y}px`;
    }

    // Gentle petting & scratching detection (differentiates tail-base butt scratches vs head/chin scratches!)
    if (!clyde.isDragging && !activeTool && !galleryOpen && !settingsOpen && cursor.speed > 4 && cursor.speed < 95) {
      const sz = displaySize;
      const insideClyde =
        x >= clyde.x - sz * 0.42 &&
        x <= clyde.x + sz * 0.42 &&
        y >= clyde.y - sz * 0.88 &&
        y <= clyde.y - sz * 0.08;
      if (insideClyde) {
        clyde.petEnergy += cursor.speed;
        const now = performance.now();
        if (clyde.petEnergy > 115) {
          clyde.petEnergy = 0;
          clyde.lastPetAt = now;
          const onButt = isPointOnClydeButt(x, y);
          clyde.scratchKind = onButt ? 'butt' : 'head';
          audio.preload();
          audio.playScratch();
          audio.startPurr(onButt ? 0.90 : 0.80, onButt || clyde.state === 'belly' ? 'deep' : 'cozy');
          spawnHearts(x, y - 10, onButt ? 3 : 2);
          if (onButt) {
            settings.stats.buttPatsGiven = (settings.stats.buttPatsGiven || 0) + 1;
            showBubble(pick(['Ahhh!! Butt scratches!! 💛', 'Right at my tail base!! 🧡', 'Ooh yes, scratch right there! 🐾']), 1800);
          } else {
            settings.stats.petsGiven = (settings.stats.petsGiven || 0) + 1;
            if (Math.random() < 0.35) showBubble(pick(['Sweet chin scratches... 🧡', 'Purrrrr... 💛']), 1600);
          }
          persistStats();
          if (clyde.state !== 'belly') {
            clyde.state = 'pet';
            clyde.stateTimer = 2.8;
            updateMoodLabel(onButt ? 'In heaven from butt scratches!! 🧡' : 'Purring from head & chin scratches! 🧡');
          } else {
            clyde.stateTimer = Math.max(clyde.stateTimer, 4.5);
          }
        }
      }
    }
  }

  // === FLOATING CARE DOCK ===
  function openCareDockNearClyde() {
    dockOpen = true;
    careDock.classList.add('open');
    const dw = 312, dh = 415;
    let left = clyde.x + settings.size * 0.56;
    if (left + dw > screenW - 16) left = clyde.x - settings.size * 0.56 - dw;
    left = clamp(left, 16, screenW - dw - 16);
    const top = clamp(clyde.y - dh * 0.85, 20, screenH - dh - 20);
    careDock.style.left = `${Math.round(left)}px`;
    careDock.style.top = `${Math.round(top)}px`;
    quickTrigger.classList.add('force-show');
    syncHitRegions();
  }

  function closeCareDock() {
    dockOpen = false;
    careDock.classList.remove('open');
    quickTrigger.classList.remove('force-show');
    syncHitRegions();
  }

  dockCloseBtn.addEventListener('click', () => closeCareDock());

  careDock.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    audio.preload();
    const act = btn.getAttribute('data-action');
    if (act === 'purrpop-chicken') startPurrPop('chicken');
    else if (act === 'purrpop-salmon') startPurrPop('salmon');
    else if (act === 'purrpop-catnip') startPurrPop('catnip');
    else if (act === 'release-mouse') releaseLiveMouse(true);
    else if (act === 'spawn-wetfood') { closeCareDock(); spawnWorldItem('wetfood'); }
    else if (act === 'spawn-crunchy') { closeCareDock(); spawnWorldItem('crunchy'); }
    else if (act === 'spawn-salmon') { closeCareDock(); spawnWorldItem('salmon'); }
    else if (act === 'spawn-turf') { closeCareDock(); spawnWorldItem('turf'); }
    else if (act === 'clear-items') { closeCareDock(); clearWorldItems(); showBubble('All plates & mats cleared! 🐾', 1800); }
    else if (act === 'toggle-laser') toggleLaser();
    else if (act === 'butt-pats') startButtPatsSession();
    else if (act === 'belly-rub') startBellyRubs();
    else if (act === 'nap') startNap();
    else if (act === 'stretch') startStretch();
    else if (act === 'open-gallery') openGallery();
    else if (act === 'open-settings') openSettings();
  });

  // === CLYDE SETTINGS MODAL ===
  function syncSettingsUI() {
    const lay = clamp(Number(settings.layDownChance ?? 90), 10, 95);
    setLaydownRange.value = String(lay);
    setLaydownVal.textContent = `${lay}%`;
    for (const pill of laydownPresets.querySelectorAll('.preset-pill')) {
      const pv = Number(pill.getAttribute('data-laydown'));
      pill.classList.toggle('active', Math.abs(pv - lay) <= 5);
    }
    setWalkPace.value = settings.walkPace || 'slow';
    setRunFreq.value = settings.runFrequency || 'off';
    setRoamMode.value = settings.roamMode || 'full';
    setSize.value = String(settings.size || 195);
    const volPct = Math.round((settings.volume ?? 0.72) * 100);
    setVolume.value = String(volPct);
    setVolumeVal.textContent = `${volPct}%`;
    setSoundEnabled.checked = settings.soundEnabled !== false;
    setAutoMouse.checked = settings.autoMouse === true;
    setOpenLogin.checked = settings.openAtLogin === true;
  }

  function pushSettingChange(partial) {
    Object.assign(settings, partial);
    audio.setConfig(settings.soundEnabled, settings.volume);
    displaySize = getTargetSpriteSize();
    syncSettingsUI();
    api.saveSettingsPartial(partial);
  }

  function openSettings() {
    closeCareDock();
    stopActiveTool(true);
    if (galleryOpen) closeGallery();
    settingsOpen = true;
    syncSettingsUI();
    settingsModal.classList.add('open');
    api.setForceInteractive(true);
  }

  function closeSettings() {
    settingsOpen = false;
    settingsModal.classList.remove('open');
    api.setForceInteractive(false);
    syncHitRegions();
  }

  settingsCloseBtn.addEventListener('click', () => closeSettings());
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeSettings();
  });

  setLaydownRange.addEventListener('input', () => {
    pushSettingChange({ layDownChance: Number(setLaydownRange.value) });
  });
  laydownPresets.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-laydown]');
    if (!pill) return;
    pushSettingChange({ layDownChance: Number(pill.getAttribute('data-laydown')) });
  });
  setWalkPace.addEventListener('change', () => pushSettingChange({ walkPace: setWalkPace.value }));
  setRunFreq.addEventListener('change', () => pushSettingChange({ runFrequency: setRunFreq.value }));
  setRoamMode.addEventListener('change', () => pushSettingChange({ roamMode: setRoamMode.value }));
  setSize.addEventListener('change', () => pushSettingChange({ size: Number(setSize.value) }));
  setVolume.addEventListener('input', () => pushSettingChange({ volume: Number(setVolume.value) / 100 }));
  setSoundEnabled.addEventListener('change', () => pushSettingChange({ soundEnabled: setSoundEnabled.checked }));
  setAutoMouse.addEventListener('change', () => pushSettingChange({ autoMouse: setAutoMouse.checked }));
  setOpenLogin.addEventListener('change', () => pushSettingChange({ openAtLogin: setOpenLogin.checked }));

  // === 60-POSE REALISTIC GALLERY ===
  function buildGallery() {
    const cats = ['All', ...Array.from(new Set(POSES.map((p) => p.cat)))];
    galleryTabs.innerHTML = '';
    for (const cat of cats) {
      const btn = document.createElement('button');
      btn.className = `gallery-tab ${cat === activeGalleryCat ? 'active' : ''}`;
      const count = cat === 'All' ? POSES.length : POSES.filter((p) => p.cat === cat).length;
      btn.textContent = `${cat} (${count})`;
      btn.addEventListener('click', () => {
        activeGalleryCat = cat;
        buildGallery();
      });
      galleryTabs.appendChild(btn);
    }

    galleryGrid.innerHTML = '';
    const list = activeGalleryCat === 'All' ? POSES : POSES.filter((p) => p.cat === activeGalleryCat);
    for (const p of list) {
      const tile = document.createElement('button');
      tile.className = 'pose-tile';
      tile.innerHTML = `<img src="../assets/poses/${p.id}.png" alt="${p.label}" loading="lazy" /><span>${p.label}</span>`;
      tile.addEventListener('click', () => {
        audio.preload();
        closeGallery();
        clyde.state = 'showcase';
        clyde.stateTimer = 8.0;
        clyde.airHeight = 0;
        if (p.cat === 'Peeking') clyde.y = screenH + 4;
        else if (clyde.y > screenH - 12) clyde.y = screenH - 36;
        setPose(p.id, 100);
        audio.playMeow('sweet');
        showBubble(`${p.label} 📸`, 2400);
        updateMoodLabel(`Showing pose: ${p.label}`);
      });
      galleryGrid.appendChild(tile);
    }
  }

  function openGallery() {
    closeCareDock();
    stopActiveTool(true);
    galleryOpen = true;
    buildGallery();
    galleryModal.classList.add('open');
    api.setForceInteractive(true);
  }

  function closeGallery() {
    galleryOpen = false;
    galleryModal.classList.remove('open');
    api.setForceInteractive(false);
    syncHitRegions();
  }

  galleryCloseBtn.addEventListener('click', () => closeGallery());
  galleryModal.addEventListener('click', (e) => {
    if (e.target === galleryModal) closeGallery();
  });

  // === HIT-REGION REPORTING ===
  function syncHitRegions() {
    const regions = [];
    const cr = clydeWrap.getBoundingClientRect();
    regions.push({
      x: cr.left + cr.width * 0.08,
      y: cr.top + cr.height * 0.04,
      w: cr.width * 0.84,
      h: cr.height * 0.94,
    });

    if (liveMouse.active) {
      const mr = liveMouseEl.getBoundingClientRect();
      regions.push({ x: mr.left - 8, y: mr.top - 8, w: mr.width + 16, h: mr.height + 16 });
    }

    for (const it of worldItems) {
      const r = it.el.getBoundingClientRect();
      regions.push({ x: r.left - 8, y: r.top - 8, w: r.width + 16, h: r.height + 16 });
      if (it.rmBtn) {
        const rb = it.rmBtn.getBoundingClientRect();
        regions.push({ x: rb.left - 6, y: rb.top - 6, w: rb.width + 12, h: rb.height + 12 });
      }
    }

    if (dockOpen) {
      const r = careDock.getBoundingClientRect();
      regions.push({ x: r.left, y: r.top, w: r.width, h: r.height });
    }

    if (toolBanner.classList.contains('visible')) {
      const r = toolBanner.getBoundingClientRect();
      regions.push({ x: r.left, y: r.top, w: r.width, h: r.height });
    }

    api.updateHitRegions(regions);
  }

  // === IPC EVENTS ===
  function applySettings(next) {
    settings = {
      ...settings,
      ...next,
      stats: { ...settings.stats, ...(next.stats || {}) },
    };
    audio.setConfig(settings.soundEnabled, settings.volume);
    displaySize = getTargetSpriteSize();
    syncSettingsUI();
    document.getElementById('stat-purrpops').textContent = `🍭 ${settings.stats.purrPopsFed || 0}`;
    document.getElementById('stat-snacks').textContent = `🍽️ ${settings.stats.snacksFed || 0}`;
    document.getElementById('stat-mice').textContent = `🐭 ${settings.stats.miceCaught || 0}`;
    document.getElementById('stat-buttpats').textContent = `🖐️ ${settings.stats.buttPatsGiven || 0}`;
    document.getElementById('stat-pets').textContent = `💛 ${settings.stats.petsGiven || 0}`;
  }

  api.onInitSettings((s) => {
    applySettings(s);
    // Start cozy laying down right away if layDownChance is high (True Clyde default 90%!)
    if ((settings.layDownChance ?? 90) >= 60) {
      startLayDown(20 + Math.random() * 14, false);
    }
    audio.preload().then(() => {
      setTimeout(() => {
        audio.playMeow('sweet');
        showBubble("Hi! I'm Clyde 🧡 Right-click me for Purr Pops & Settings!", 4200);
      }, 650);
    });
  });

  api.onSettingsUpdated((s) => applySettings(s));

  api.onDisplayMetrics((m) => {
    screenW = m.bounds.width;
    screenH = m.bounds.height;
    clyde.x = clamp(clyde.x, 80, screenW - 80);
    clyde.y = clamp(clyde.y, 120, screenH - 12);
  });

  api.onGlobalCursor((pt) => handleCursorPosition(pt.x, pt.y));

  api.onAction((action) => {
    audio.preload();
    const { type, payload } = action;
    if (type === 'hold-purrpop') startPurrPop(payload.flavor || 'chicken');
    else if (type === 'release-mouse') releaseLiveMouse(true);
    else if (type === 'spawn-item') spawnWorldItem(payload.kind);
    else if (type === 'clear-items') { clearWorldItems(); showBubble('All tidied up! 🐾', 1600); }
    else if (type === 'toggle-laser') toggleLaser();
    else if (type === 'call-clyde') callClydeToCursor();
    else if (type === 'butt-pats') startButtPatsSession();
    else if (type === 'belly-rub') startBellyRubs();
    else if (type === 'stretch') startStretch();
    else if (type === 'zoomies') startZoomies();
    else if (type === 'nap') startNap();
    else if (type === 'open-gallery') openGallery();
    else if (type === 'open-settings') openSettings();
  });

  // Boot!
  currentPoseId = '';
  setPose('idle_sit');
  displaySize = getTargetSpriteSize();
  clyde.x = Math.round(screenW * 0.72);
  clyde.y = Math.round(screenH - 36);
  requestAnimationFrame(tick);
})();
