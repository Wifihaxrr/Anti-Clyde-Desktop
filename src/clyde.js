// Anti-Clyde Desktop — Lifelike Full-Screen Desktop Companion Engine
// Honors Clyde (age 5) with 50 realistic poses, Purr Pops, snacks, real cat sounds,
// full-screen 2D/3D roaming, petting, belly rubs, and toys on macOS & Windows 10.

(() => {
  const api = window.clydeAPI;
  const POSES = window.CLYDE_POSES;
  const POSE_MAP = window.CLYDE_POSE_MAP;
  const TREATS = window.CLYDE_TREATS;
  const audio = new window.ClydeAudio();

  // DOM elements
  const clydeWrap = document.getElementById('clyde-wrapper');
  const clydeImg = document.getElementById('clyde-sprite');
  const clydeShadow = document.getElementById('clyde-shadow');
  const clydeBubble = document.getElementById('clyde-bubble');
  const quickTrigger = document.getElementById('clyde-quick-trigger');
  const matsLayer = document.getElementById('mats-layer');
  const itemsLayer = document.getElementById('items-layer');
  const particlesLayer = document.getElementById('particles-layer');
  const heldPurrPopEl = document.getElementById('held-purrpop');
  const heldPurrPopImg = document.getElementById('held-purrpop-img');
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

  // Preload all 50 pose images so frame switching is 100% instant & flicker-free
  const preloadedImages = new Map();
  for (const p of POSES) {
    const img = new Image();
    img.src = `../assets/poses/${p.id}.png`;
    preloadedImages.set(p.id, img);
  }
  for (const t of Object.values(TREATS)) {
    const img = new Image();
    img.src = t.file;
  }

  let settings = {
    size: 185,
    soundEnabled: true,
    volume: 0.72,
    roamMode: 'full',
    stats: { purrPopsFed: 0, snacksFed: 0, petsGiven: 0, meowsHeard: 0 },
  };

  let screenW = window.innerWidth;
  let screenH = window.innerHeight;
  let workArea = { x: 0, y: 0, width: screenW, height: screenH };

  // Global cursor state (updated by Electron main process at ~35Hz + DOM mousemove)
  const cursor = { x: screenW * 0.5, y: screenH * 0.5, lastX: 0, lastY: 0, speed: 0 };

  // Active hand tool: null | { type: 'purrpop', flavor, licksLeft, licksTotal, lastLickAt } | { type: 'laser' }
  let activeTool = null;

  // World items placed on screen (green wet food plate, crunchy treats, salmon, catnip mouse, turf mat)
  let nextItemId = 1;
  const worldItems = []; // { id, kind, x, y, vx, vy, width, height, bitesLeft, bitesTotal, el }

  // Clyde's live physics & behavior state
  const clyde = {
    x: screenW * 0.65,
    y: screenH - 110,
    vx: 0,
    vy: 0,
    targetX: null,
    targetY: null,
    poseId: 'idle_sit',
    state: 'idle', // idle | walk | zoomies | eat_purrpop | eat_item | belly | pet | nap | peek | play_mouse | drag | showcase
    stateTimer: 4.5,
    animClock: 0,
    frameIdx: 0,
    breathPhase: 0,
    petEnergy: 0,
    lastPetAt: 0,
    isDragging: false,
    dragOffX: 0,
    dragOffY: 0,
    activeItemId: null,
    bubbleTimeout: null,
    lastRandomMeowAt: performance.now(),
    catnipBoostUntil: 0,
  };

  let dockOpen = false;
  let galleryOpen = false;
  let activeGalleryCat = 'All';
  let lastHitSync = 0;

  // Helpers
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function getSpriteSize() {
    const pose = POSE_MAP[clyde.poseId] || POSES[0];
    return Math.round(settings.size * (pose.scale || 1.0));
  }

  function getClydeMouthScreenPos() {
    const pose = POSE_MAP[clyde.poseId] || POSES[0];
    const sz = getSpriteSize();
    const left = clyde.x - sz / 2;
    const top = clyde.y - sz;
    const [mx, my] = pose.mouth || [0.62, 0.25];
    return { x: left + sz * mx, y: top + sz * my };
  }

  function setPose(poseId) {
    if (!POSE_MAP[poseId]) return;
    if (clyde.poseId !== poseId) {
      clyde.poseId = poseId;
      clydeImg.src = `../assets/poses/${poseId}.png`;
    }
    const pose = POSE_MAP[poseId];
    const sz = getSpriteSize();
    clydeWrap.style.width = `${sz}px`;
    clydeWrap.style.height = `${sz}px`;
    const sw = pose.shadowW || 0;
    if (sw <= 0 || clyde.isDragging) {
      clydeShadow.style.opacity = clyde.isDragging ? '0.18' : '0';
      clydeShadow.style.width = `${Math.round(sz * 0.42)}px`;
    } else {
      clydeShadow.style.opacity = '1';
      clydeShadow.style.width = `${Math.round(sz * sw)}px`;
    }
  }

  function showBubble(text, ms = 2400) {
    clydeBubble.textContent = text;
    clydeBubble.classList.add('visible');
    if (clyde.bubbleTimeout) clearTimeout(clyde.bubbleTimeout);
    clyde.bubbleTimeout = setTimeout(() => {
      clydeBubble.classList.remove('visible');
    }, ms);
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
    const hearts = ['🧡', '💛', '✨', '💕'];
    for (let i = 0; i < count; i++) {
      spawnParticle(
        x + (Math.random() - 0.5) * 34,
        y + (Math.random() - 0.5) * 20,
        pick(hearts),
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
    document.getElementById('stat-purrpops').textContent = `🍭 ${settings.stats.purrPopsFed} Purr Pops`;
    document.getElementById('stat-snacks').textContent = `🍽️ ${settings.stats.snacksFed} Snacks`;
    document.getElementById('stat-pets').textContent = `💛 ${settings.stats.petsGiven} Pets`;
    api.saveSettingsPartial({ stats: settings.stats });
  }

  function updateMoodLabel(text) {
    dockMoodLabel.textContent = text;
  }

  // === WORLD ITEMS (Green Wet Food Plate, Crunchy Treats, Salmon, Catnip Mouse, Green Turf Mat) ===
  function spawnWorldItem(kind, x, y) {
    const def = TREATS[kind];
    if (!def) return null;

    // Limit turf mats to 1 (move existing mat cleanly instead of stacking)
    if (kind === 'turf') {
      const existing = worldItems.find((it) => it.kind === 'turf');
      if (existing) {
        existing.x = x ?? clamp(clyde.x + 110, 140, screenW - 140);
        existing.y = y ?? clamp(clyde.y, 160, screenH - 70);
        existing.el.style.left = `${existing.x}px`;
        existing.el.style.top = `${existing.y}px`;
        audio.playSoftPop();
        showBubble('My green turf mat! 🌿', 2200);
        return existing;
      }
    }

    const posX = x ?? clamp(clyde.x + (clyde.x > screenW * 0.5 ? -135 : 135), 95, screenW - 95);
    const posY = y ?? clamp(clyde.y - 8, 120, screenH - 55);

    const el = document.createElement('div');
    el.className = `world-item ${def.mat ? 'mat-item' : ''}`;
    el.style.width = `${def.width}px`;
    el.style.height = `${def.height}px`;
    el.style.left = `${posX}px`;
    el.style.top = `${posY}px`;
    el.title = `${def.name} — Drag to move, or hover × to clear`;

    const img = document.createElement('img');
    img.src = def.file;
    img.alt = def.name;
    el.appendChild(img);

    const rmBtn = document.createElement('button');
    rmBtn.className = 'item-remove-btn';
    rmBtn.textContent = '×';
    rmBtn.title = 'Remove';
    el.appendChild(rmBtn);

    const item = {
      id: nextItemId++,
      kind,
      def,
      x: posX,
      y: posY,
      vx: kind === 'mouse' ? (Math.random() < 0.5 ? -260 : 260) : 0,
      vy: kind === 'mouse' ? -(120 + Math.random() * 140) : 0,
      width: def.width,
      height: def.height,
      bitesLeft: def.bitesTotal || 0,
      bitesTotal: def.bitesTotal || 0,
      el,
      dragging: false,
    };

    rmBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeWorldItem(item.id);
    });

    // Make every placed plate, treat, mouse, and mat draggable across the screen!
    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target === rmBtn) return;
      e.stopPropagation();
      item.dragging = true;
      item.vx = 0;
      item.vy = 0;
      const offX = e.clientX - item.x;
      const offY = e.clientY - item.y;
      const onMove = (me) => {
        item.x = clamp(me.clientX - offX, 40, screenW - 40);
        item.y = clamp(me.clientY - offY, 40, screenH - 30);
        el.style.left = `${item.x}px`;
        el.style.top = `${item.y}px`;
      };
      const onUp = () => {
        item.dragging = false;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });

    (def.mat ? matsLayer : itemsLayer).appendChild(el);
    worldItems.push(item);
    audio.playSoftPop();

    // Clyde immediately notices food or toys!
    if (def.edible) {
      audio.playMeow('beg');
      showBubble(kind === 'wetfood' ? 'Wet food on my green plate!! 🍽️' : 'Yummy snacks!! 🐾', 2400);
      clyde.activeItemId = item.id;
      clyde.state = 'walk';
      clyde.targetX = clamp(item.x - 52, 80, screenW - 80);
      clyde.targetY = clamp(item.y + 16, 110, screenH - 20);
      clyde.stateTimer = 14;
      updateMoodLabel(`Trotting over to ${def.name}`);
    } else if (def.toy) {
      audio.playMeow('chirp');
      showBubble('Mousey!! 🐭', 2000);
      clyde.activeItemId = item.id;
      clyde.state = 'play_mouse';
      clyde.stateTimer = 14;
      updateMoodLabel('Hunting his catnip mouse!');
    } else if (def.mat) {
      showBubble('Oooh, my turf rug! 🌿', 2200);
      clyde.state = 'walk';
      clyde.targetX = item.x;
      clyde.targetY = item.y + 26;
      clyde.stateTimer = 12;
      updateMoodLabel('Heading to lounge on his green turf mat');
    }

    return item;
  }

  function removeWorldItem(id) {
    const idx = worldItems.findIndex((it) => it.id === id);
    if (idx === -1) return;
    const [item] = worldItems.splice(idx, 1);
    item.el.remove();
    if (clyde.activeItemId === id) {
      clyde.activeItemId = null;
    }
  }

  function clearWorldItems() {
    while (worldItems.length > 0) {
      const it = worldItems.pop();
      it.el.remove();
    }
    clyde.activeItemId = null;
  }

  // === HAND TOOLS: BONKERS PURR POPS & LASER POINTER ===
  function startPurrPop(flavor = 'chicken') {
    stopActiveTool(true);
    closeCareDock();
    const key = `purrpop_${flavor}`;
    const def = TREATS[key] || TREATS.purrpop_chicken;

    activeTool = {
      type: 'purrpop',
      flavor,
      def,
      licksLeft: def.licksTotal,
      licksTotal: def.licksTotal,
      lastLickAt: 0,
    };

    heldPurrPopImg.src = def.file;
    heldPurrPopImg.style.transform = 'scale(1)';
    purrPopFill.style.width = '100%';
    heldPurrPopEl.classList.add('active');
    heldPurrPopEl.style.left = `${cursor.x}px`;
    heldPurrPopEl.style.top = `${cursor.y}px`;

    toolBannerText.textContent = `🍭 Holding ${def.name} — Bring it right to Clyde's nose so he can lick it!`;
    toolBanner.classList.add('visible');
    api.setForceInteractive(true);

    audio.playMeow('beg');
    showBubble(`Ooh!! A ${def.name}!! 🍭`, 2600);
    clyde.state = 'eat_purrpop';
    clyde.stateTimer = 45;
    updateMoodLabel(`Licking his ${def.name}!`);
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
    toolBannerText.textContent = '🔴 Laser Pointer Active — Move your mouse all over the screen!';
    toolBanner.classList.add('visible');
    api.setForceInteractive(true);
    audio.playMeow('chirp');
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

  // === CLYDE STATE MACHINE ===
  function enterIdle(duration = null) {
    clyde.state = 'idle';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.targetX = null;
    clyde.targetY = null;
    clyde.stateTimer = duration ?? (4.5 + Math.random() * 5.5);
    clyde.animClock = 0;
    const idleChoices = ['idle_sit', 'idle_tilt', 'idle_slowblink', 'real_sit_tailout', 'paw_wave_beg'];
    setPose(pick(idleChoices));
    audio.stopPurr(0.9);
    updateMoodLabel('Watching over you lovingly');
  }

  function startRoamWalk(destX = null, destY = null, fast = false) {
    const padX = Math.max(90, settings.size * 0.55);
    const topBound = settings.roamMode === 'bottom' ? screenH - 18 : Math.max(150, settings.size * 0.9);
    const botBound = screenH - 12;

    if (destX == null || destY == null) {
      // Occasionally walk right onto his green turf mat if placed!
      const turf = worldItems.find((it) => it.kind === 'turf');
      if (turf && Math.random() < 0.24) {
        destX = turf.x + (Math.random() - 0.5) * 40;
        destY = turf.y + 24;
      } else {
        destX = padX + Math.random() * Math.max(40, screenW - padX * 2);
        destY =
          settings.roamMode === 'bottom'
            ? botBound - Math.random() * 14
            : topBound + Math.random() * Math.max(40, botBound - topBound);
      }
    }

    clyde.targetX = clamp(destX, padX, screenW - padX);
    clyde.targetY = clamp(destY, Math.max(120, settings.size * 0.7), screenH - 10);
    clyde.state = fast ? 'zoomies' : 'walk';
    clyde.stateTimer = fast ? 6.5 : 11;
    clyde.animClock = 0;
    updateMoodLabel(fast ? 'Having playful zoomies!' : 'Strolling across your screen');
  }

  function startBellyRubs() {
    closeCareDock();
    clyde.state = 'belly';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.stateTimer = 8.5;
    clyde.animClock = 0;
    setPose('belly_up_sweet');
    audio.startPurr(0.82, 'deep');
    spawnHearts(clyde.x, clyde.y - settings.size * 0.55, 4);
    showBubble('Belly rubs please!! 💛', 2400);
    settings.stats.petsGiven += 1;
    persistStats();
    updateMoodLabel('Flopped belly-up purring happily!');
  }

  function startNap() {
    closeCareDock();
    clyde.state = 'nap';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.stateTimer = 14 + Math.random() * 10;
    clyde.animClock = 0;
    const napPoses = ['real_nap_toebeans', 'real_lounge_sun', 'real_splay_lounge', 'idle_slowblink'];
    setPose(pick(napPoses));
    audio.startPurr(0.32, 'soft');
    showBubble('Cozy catnap... 💤', 2200);
    updateMoodLabel('Taking a warm cozy nap');
  }

  function startPeekBottom() {
    clyde.state = 'peek';
    clyde.vx = 0;
    clyde.vy = 0;
    clyde.y = screenH + 4;
    clyde.stateTimer = 6.5;
    clyde.animClock = 0;
    setPose(pick(['peek_alert', 'peek_tilt']));
    audio.playMeow('sweet');
    showBubble('Peekaboo! 🐾', 2000);
    updateMoodLabel('Peeking up from the bottom of your screen!');
  }

  function startZoomies() {
    closeCareDock();
    audio.playMeow('chirp');
    showBubble('Zoomies!! ⚡🐾', 1800);
    startRoamWalk(null, null, true);
  }

  function callClydeToCursor() {
    closeCareDock();
    audio.playMeow('sweet');
    settings.stats.meowsHeard += 1;
    persistStats();
    showBubble('Coming!! 🧡', 2000);
    const tx = clamp(cursor.x, 90, screenW - 90);
    const ty = clamp(cursor.y + settings.size * 0.35, 140, screenH - 14);
    startRoamWalk(tx, ty, dist(clyde.x, clyde.y, tx, ty) > 420);
  }

  function chooseNextAutonomousBehavior() {
    // Check if there is an uneaten snack/plate on screen first!
    const edible = worldItems.find((it) => it.def.edible && it.bitesLeft > 0);
    if (edible) {
      clyde.activeItemId = edible.id;
      startRoamWalk(edible.x - 52, edible.y + 16, false);
      return;
    }

    // Check if on his green turf mat — extra chance to sprawl or nap!
    const turf = worldItems.find((it) => it.kind === 'turf');
    if (turf && dist(clyde.x, clyde.y, turf.x, turf.y + 20) < 95 && Math.random() < 0.65) {
      const matPoses = ['real_splay_lounge', 'real_lounge_sun', 'belly_up_sweet', 'real_nap_toebeans'];
      clyde.state = 'nap';
      clyde.stateTimer = 11 + Math.random() * 8;
      setPose(pick(matPoses));
      audio.startPurr(0.36, 'cozy');
      updateMoodLabel('Lounging on his green turf mat 🌿');
      return;
    }

    if (settings.roamMode === 'cozy') {
      const r = Math.random();
      if (r < 0.45) enterIdle(7);
      else if (r < 0.72) startNap();
      else if (r < 0.90) startBellyRubs();
      else startRoamWalk(clyde.x + (Math.random() - 0.5) * 180, clyde.y + (Math.random() - 0.5) * 80, false);
      return;
    }

    if (settings.roamMode === 'follow') {
      if (dist(clyde.x, clyde.y, cursor.x, cursor.y + 60) > 130) {
        startRoamWalk(cursor.x, cursor.y + 60, false);
      } else {
        enterIdle(3.5);
      }
      return;
    }

    // Full-screen free roam & bottom stroll mix
    const roll = Math.random();
    if (roll < 0.48) {
      startRoamWalk(null, null, false);
    } else if (roll < 0.62) {
      enterIdle(5 + Math.random() * 4);
    } else if (roll < 0.74) {
      startNap();
    } else if (roll < 0.83) {
      startBellyRubs();
    } else if (roll < 0.92) {
      startPeekBottom();
    } else {
      startZoomies();
    }
  }

  // Pick direction-authentic walking frame (NEVER mirrors Clyde's right lip spot!)
  function pickWalkPose(vx, vy, stepIdx, fast) {
    const ax = Math.abs(vx);
    const ay = Math.abs(vy);

    if (fast) {
      if (vx >= 0) {
        const rightRun = ['run_r_1', 'leap_pounce_r', 'run_r_2', 'walk_r_2'];
        return rightRun[stepIdx % rightRun.length];
      } else {
        const leftRun = ['run_l_1', 'walk_l_2', 'walk_l_4', 'walk_l_5'];
        return leftRun[stepIdx % leftRun.length];
      }
    }

    // Walking straight downward toward viewer
    if (vy > ax * 1.05) {
      const downCycle = ['walk_down_1', 'walk_down_2', 'walk_down_1', 'real_walk_step'];
      return downCycle[stepIdx % downCycle.length];
    }

    // Walking diagonally upward across the screen (glancing sweetly over shoulder)
    if (vy < -ax * 0.75) {
      if (vx >= 0) {
        return stepIdx % 3 === 0 ? 'walk_r_5' : 'walk_up_r';
      } else {
        return stepIdx % 3 === 0 ? 'walk_l_1' : 'walk_up_l';
      }
    }

    // Walking right vs left
    if (vx >= 0) {
      const rightCycle = ['walk_r_1', 'walk_r_2', 'walk_r_3', 'walk_r_4', 'walk_r_5', 'walk_r_6', 'walk_r_7', 'walk_r_3'];
      return rightCycle[stepIdx % rightCycle.length];
    } else {
      const leftCycle = ['walk_l_1', 'walk_l_2', 'walk_l_3', 'walk_l_4', 'walk_l_5', 'walk_l_2'];
      return leftCycle[stepIdx % leftCycle.length];
    }
  }

  // === MAIN ANIMATION LOOP ===
  let lastFrameTime = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    clyde.animClock += dt;
    clyde.breathPhase += dt * 2.1;

    // Update catnip mouse physics if tossed
    for (const item of worldItems) {
      if (item.kind === 'mouse' && !item.dragging) {
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.vx *= Math.pow(0.24, dt);
        item.vy *= Math.pow(0.24, dt);
        if (item.x < 50) { item.x = 50; item.vx = Math.abs(item.vx) * 0.75; }
        if (item.x > screenW - 50) { item.x = screenW - 50; item.vx = -Math.abs(item.vx) * 0.75; }
        if (item.y < 80) { item.y = 80; item.vy = Math.abs(item.vy) * 0.75; }
        if (item.y > screenH - 40) { item.y = screenH - 40; item.vy = -Math.abs(item.vy) * 0.75; }
        item.el.style.left = `${item.x}px`;
        item.el.style.top = `${item.y}px`;
      }
    }

    // Occasional gentle ambient meow when awake and hanging out
    if (
      settings.soundEnabled &&
      (clyde.state === 'idle' || clyde.state === 'walk') &&
      now - clyde.lastRandomMeowAt > 48000 &&
      Math.random() < 0.004
    ) {
      clyde.lastRandomMeowAt = now;
      audio.playMeow('sweet');
      if (clyde.state === 'idle') {
        setPose('idle_meow');
        setTimeout(() => {
          if (clyde.state === 'idle') setPose('idle_sit');
        }, 1100);
      }
    }

    // State updates
    if (clyde.isDragging) {
      setPose('belly_up_rub_bliss');
    } else if (activeTool && activeTool.type === 'purrpop') {
      updatePurrPopInteraction(dt, now);
    } else if (activeTool && activeTool.type === 'laser') {
      updateLaserChase(dt);
    } else if (clyde.state === 'showcase') {
      // Holding user-selected pose from the 50-Pose Gallery
      clyde.stateTimer -= dt;
      if (clyde.stateTimer <= 0) enterIdle(5);
    } else if (clyde.state === 'pet') {
      clyde.stateTimer -= dt;
      const petCycle = ['pet_lean_arch', 'pet_purr_melt'];
      setPose(petCycle[Math.floor(clyde.animClock / 1.4) % petCycle.length]);
      if (now - clyde.lastPetAt > 1400 && clyde.stateTimer <= 0) {
        audio.stopPurr(0.8);
        enterIdle(5);
      }
    } else if (clyde.state === 'belly') {
      clyde.stateTimer -= dt;
      const bellyFrames = ['belly_up_sweet', 'belly_up_rub_bliss'];
      setPose(bellyFrames[Math.floor(clyde.animClock / 1.6) % bellyFrames.length]);
      if (Math.random() < dt * 0.9) {
        spawnHearts(clyde.x, clyde.y - settings.size * 0.65, 1);
      }
      if (clyde.stateTimer <= 0) {
        audio.stopPurr(0.8);
        enterIdle(5);
      }
    } else if (clyde.state === 'nap') {
      clyde.stateTimer -= dt;
      if (Math.random() < dt * 0.65) {
        spawnParticle(clyde.x + 28, clyde.y - settings.size * 0.62, '💤', {
          size: 14,
          dx: 18,
          dy: -48,
          dur: 1.9,
        });
      }
      if (clyde.stateTimer <= 0) {
        audio.stopPurr(0.9);
        enterIdle(4);
      }
    } else if (clyde.state === 'peek') {
      clyde.stateTimer -= dt;
      const peekCycle = ['peek_alert', 'peek_tilt', 'peek_meow', 'peek_bliss'];
      const pIdx = Math.floor(clyde.animClock / 1.55) % peekCycle.length;
      setPose(peekCycle[pIdx]);
      if (clyde.stateTimer <= 0) {
        clyde.y = screenH - 18;
        startRoamWalk(null, screenH - 120, false);
      }
    } else if (clyde.state === 'eat_item') {
      updateEatItem(dt, now);
    } else if (clyde.state === 'play_mouse') {
      updateMousePlay(dt);
    } else if (clyde.state === 'walk' || clyde.state === 'zoomies') {
      updateWalkState(dt);
    } else {
      // Idle
      clyde.stateTimer -= dt;
      if (clyde.animClock > 2.4) {
        clyde.animClock = 0;
        const idleVariety = ['idle_sit', 'idle_tilt', 'idle_slowblink', 'real_sit_tailout', 'paw_wave_beg'];
        setPose(pick(idleVariety));
      }
      // In follow-cursor mode, move toward cursor when far
      if (settings.roamMode === 'follow' && dist(clyde.x, clyde.y, cursor.x, cursor.y + 60) > 150) {
        startRoamWalk(cursor.x, cursor.y + 60, false);
      } else if (clyde.stateTimer <= 0) {
        chooseNextAutonomousBehavior();
      }
    }

    renderClydeTransform(now);

    // Push live hit-test rectangles to Electron main process for rock-solid click-through
    if (now - lastHitSync > 40) {
      lastHitSync = now;
      syncHitRegions();
    }

    requestAnimationFrame(tick);
  }

  function updateWalkState(dt) {
    const fast = clyde.state === 'zoomies' || performance.now() < clyde.catnipBoostUntil;
    const speed = fast ? 310 : 122;

    if (clyde.targetX == null || clyde.targetY == null) {
      enterIdle();
      return;
    }

    const dx = clyde.targetX - clyde.x;
    const dy = clyde.targetY - clyde.y;
    const d = Math.hypot(dx, dy);

    if (d < 14) {
      // Arrived! Check if we walked to an edible item!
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
      // If zoomies, do 1-2 extra playful dashes!
      if (clyde.state === 'zoomies' && clyde.stateTimer > 1.8) {
        startRoamWalk(null, null, true);
        return;
      }
      enterIdle();
      return;
    }

    clyde.vx = (dx / d) * speed;
    clyde.vy = (dy / d) * speed;
    clyde.x = clamp(clyde.x + clyde.vx * dt, 65, screenW - 65);
    clyde.y = clamp(clyde.y + clyde.vy * dt, 100, screenH - 8);
    clyde.stateTimer -= dt;

    const frameRate = fast ? 0.14 : 0.21;
    const stepIdx = Math.floor(clyde.animClock / frameRate);
    setPose(pickWalkPose(clyde.vx, clyde.vy, stepIdx, fast));

    if (clyde.stateTimer <= 0) {
      enterIdle();
    }
  }

  function updatePurrPopInteraction(dt, now) {
    const mouth = getClydeMouthScreenPos();
    const dMouth = dist(cursor.x, cursor.y, mouth.x, mouth.y);
    const desiredX = clamp(cursor.x - settings.size * 0.14, 75, screenW - 75);
    const desiredY = clamp(cursor.y + settings.size * 0.72, 130, screenH - 12);
    const dWalk = dist(clyde.x, clyde.y, desiredX, desiredY);

    if (dMouth < Math.max(82, settings.size * 0.46)) {
      // Right at Clyde's nose — LICKING THE PURR POP!!
      clyde.vx = 0;
      clyde.vy = 0;
      audio.startPurr(0.75, 'happy');

      const lickFrames = [
        'purrpop_sniff',
        'purrpop_lick_1',
        'purrpop_lick_bliss',
        'purrpop_lick_2',
        'purrpop_lick_scrunch',
        'purrpop_lick_1',
        'purrpop_lick_bliss',
      ];
      const fIdx = Math.floor(clyde.animClock / 0.28) % lickFrames.length;
      setPose(lickFrames[fIdx]);

      if (now - activeTool.lastLickAt > 440) {
        activeTool.lastLickAt = now;
        activeTool.licksLeft -= 1;
        audio.playLick();
        spawnCrumbs(cursor.x, cursor.y, 3);
        if (activeTool.licksLeft % 2 === 0) {
          spawnHearts(mouth.x, mouth.y - 18, 2);
        }

        // Visually nibble down the Purr Pop!
        const ratio = Math.max(0.22, activeTool.licksLeft / activeTool.licksTotal);
        purrPopFill.style.width = `${Math.round((activeTool.licksLeft / activeTool.licksTotal) * 100)}%`;
        heldPurrPopImg.style.transform = `scale(${0.62 + ratio * 0.38}) rotate(${(Math.random() - 0.5) * 10}deg)`;

        if (activeTool.licksLeft <= 0) {
          // Finished the Purr Pop!!
          const wasCatnip = activeTool.flavor === 'catnip';
          settings.stats.purrPopsFed += 1;
          persistStats();
          stopActiveTool(true);
          setPose('purrpop_lip_lick');
          audio.playMeow('sweet');
          spawnHearts(clyde.x, clyde.y - settings.size * 0.65, 6);
          showBubble(
            wasCatnip ? 'Best Catnip Purr Pop ever!! 🌿⚡' : 'Mmm!! Best Purr Pop ever!! 🧡🍭',
            3000
          );
          if (wasCatnip) {
            clyde.catnipBoostUntil = performance.now() + 9000;
            setTimeout(() => startZoomies(), 1400);
          } else {
            clyde.state = 'idle';
            clyde.stateTimer = 4.5;
            setTimeout(() => {
              if (clyde.state === 'idle') setPose('purrpop_lip_lick_alert');
            }, 900);
          }
          updateMoodLabel('So happy after his Purr Pop! 🧡');
        }
      }
    } else if (dWalk > 28) {
      // Clyde eagerly trots right over to your Purr Pop anywhere on screen!
      audio.stopPurr(0.4);
      const speed = 195;
      const dx = desiredX - clyde.x;
      const dy = desiredY - clyde.y;
      const d = Math.hypot(dx, dy);
      clyde.vx = (dx / d) * speed;
      clyde.vy = (dy / d) * speed;
      clyde.x = clamp(clyde.x + clyde.vx * dt, 70, screenW - 70);
      clyde.y = clamp(clyde.y + clyde.vy * dt, 110, screenH - 10);
      const stepIdx = Math.floor(clyde.animClock / 0.16);
      setPose(pickWalkPose(clyde.vx, clyde.vy, stepIdx, d > 260));
    } else {
      // Sitting right under the Purr Pop, sniffing eagerly upward!
      setPose(Math.floor(clyde.animClock / 0.9) % 2 === 0 ? 'purrpop_sniff' : 'paw_wave_beg');
    }
  }

  function updateLaserChase(dt) {
    const tx = clamp(cursor.x, 70, screenW - 70);
    const ty = clamp(cursor.y + settings.size * 0.22, 115, screenH - 10);
    const dx = tx - clyde.x;
    const dy = ty - clyde.y;
    const d = Math.hypot(dx, dy);

    if (d > 42) {
      const speed = Math.min(390, 180 + d * 0.55);
      clyde.vx = (dx / d) * speed;
      clyde.vy = (dy / d) * speed;
      clyde.x = clamp(clyde.x + clyde.vx * dt, 65, screenW - 65);
      clyde.y = clamp(clyde.y + clyde.vy * dt, 105, screenH - 8);
      const stepIdx = Math.floor(clyde.animClock / 0.13);
      setPose(pickWalkPose(clyde.vx, clyde.vy, stepIdx, d > 110));
    } else {
      clyde.vx = 0;
      clyde.vy = 0;
      setPose(Math.floor(clyde.animClock / 0.25) % 2 === 0 ? 'paw_wave_beg' : 'leap_pounce_r');
    }
  }

  let lastBiteAt = 0;
  function updateEatItem(dt, now) {
    const it = worldItems.find((w) => w.id === clyde.activeItemId);
    if (!it || it.bitesLeft <= 0) {
      audio.stopPurr(0.7);
      enterIdle(4);
      return;
    }

    const isBowl = it.def.eatType === 'bowl';
    if (isBowl) {
      setPose(Math.floor(clyde.animClock / 0.42) % 2 === 0 ? 'eat_bowl_1' : 'eat_bowl_2');
    } else {
      const snackCycle = ['real_sniff_floor', 'eat_crunch', 'eat_crunch', 'purrpop_lip_lick'];
      setPose(snackCycle[Math.floor(clyde.animClock / 0.55) % snackCycle.length]);
    }

    if (now - lastBiteAt > 580) {
      lastBiteAt = now;
      it.bitesLeft -= 1;
      if (isBowl) audio.playLick();
      else audio.playCrunch();
      spawnCrumbs(it.x, it.y - 8, 3);
      if (it.bitesLeft % 2 === 0) spawnHearts(clyde.x, clyde.y - settings.size * 0.6, 1);

      const remain = Math.max(0.25, it.bitesLeft / it.bitesTotal);
      if (!isBowl) {
        it.el.style.transform = `translate(-50%, -50%) scale(${0.55 + remain * 0.45})`;
      } else {
        it.el.style.opacity = `${0.5 + remain * 0.5}`;
      }

      if (it.bitesLeft <= 0) {
        removeWorldItem(it.id);
        settings.stats.snacksFed += 1;
        persistStats();
        audio.stopPurr(0.8);
        audio.playMeow('sweet');
        setPose('purrpop_lip_lick');
        spawnHearts(clyde.x, clyde.y - settings.size * 0.65, 5);
        showBubble(isBowl ? 'Clean plate!! Thank you!! 🧡' : 'Crunchy & delicious!! 🐾', 2600);
        clyde.state = 'idle';
        clyde.stateTimer = 4.5;
        setTimeout(() => {
          if (clyde.state === 'idle') setPose('paw_wave_beg');
        }, 1200);
        updateMoodLabel('Full & happy tummy!');
      }
    }
  }

  function updateMousePlay(dt) {
    const toy = worldItems.find((w) => w.id === clyde.activeItemId && w.def.toy);
    if (!toy) {
      enterIdle(4);
      return;
    }
    const d = dist(clyde.x, clyde.y, toy.x, toy.y + 18);
    clyde.stateTimer -= dt;
    if (d > 58) {
      const speed = 265;
      const dx = toy.x - clyde.x;
      const dy = toy.y + 18 - clyde.y;
      clyde.vx = (dx / d) * speed;
      clyde.vy = (dy / d) * speed;
      clyde.x = clamp(clyde.x + clyde.vx * dt, 70, screenW - 70);
      clyde.y = clamp(clyde.y + clyde.vy * dt, 110, screenH - 10);
      setPose(pickWalkPose(clyde.vx, clyde.vy, Math.floor(clyde.animClock / 0.14), true));
    } else {
      // Bat the mouse across the screen!
      setPose('paw_wave_beg');
      const ang = Math.random() * Math.PI * 2;
      toy.vx = Math.cos(ang) * (240 + Math.random() * 180);
      toy.vy = Math.sin(ang) * (180 + Math.random() * 140);
      audio.playSoftPop();
      spawnHearts(toy.x, toy.y, 1);
    }
    if (clyde.stateTimer <= 0) {
      clyde.activeItemId = null;
      enterIdle(5);
    }
  }

  function renderClydeTransform(now) {
    const sz = getSpriteSize();
    const left = Math.round(clyde.x - sz / 2);
    const top = Math.round(clyde.y - sz);
    clydeWrap.style.transform = `translate3d(${left}px, ${top}px, 0)`;

    // Subtle lifelike breathing, soft walk bob, or gentle swing when carried!
    let scaleX = 1;
    let scaleY = 1;
    let bobY = 0;
    let tiltDeg = 0;

    if (clyde.isDragging) {
      tiltDeg = clamp(clyde.vx * 0.04, -10, 10);
      scaleY = 1.03;
    } else if (clyde.state === 'walk' || clyde.state === 'zoomies' || clyde.state === 'play_mouse') {
      const freq = clyde.state === 'zoomies' ? 14 : 9.5;
      bobY = -Math.abs(Math.sin(clyde.animClock * freq)) * (clyde.state === 'zoomies' ? 11 : 4.5);
      if (clyde.poseId === 'leap_pounce_r') bobY -= 14;
    } else if (clyde.state === 'nap' || clyde.state === 'belly') {
      const b = Math.sin(clyde.breathPhase * 0.75);
      scaleX = 1 + b * 0.015;
      scaleY = 1 - b * 0.014;
    } else if (clyde.state === 'pet' || clyde.state === 'eat_purrpop') {
      const purrVib = Math.sin(now * 0.032) * 0.008;
      scaleX = 1 + purrVib;
      scaleY = 1 - purrVib * 0.7;
    } else {
      const b = Math.sin(clyde.breathPhase);
      scaleY = 1 + b * 0.011;
    }

    clydeImg.style.transform = `translate3d(0, ${bobY.toFixed(1)}px, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)}) rotate(${tiltDeg.toFixed(1)}deg)`;
  }

  // === DIRECT INTERACTION WITH CLYDE (Click, Double-Click, Petting, Drag, Right-Click) ===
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
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved > 8) {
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

  window.addEventListener('mouseup', () => {
    if (!pointerDown) return;
    pointerDown = false;
    if (clyde.isDragging) {
      clyde.isDragging = false;
      clydeWrap.classList.remove('dragging');
      enterIdle(5);
      return;
    }
    if (!pointerMoved) {
      const now = performance.now();
      if (now - lastClickTime < 340) {
        // Double-click -> Belly Rubs!!
        lastClickTime = 0;
        startBellyRubs();
      } else {
        lastClickTime = now;
        audio.playMeow('sweet');
        settings.stats.meowsHeard += 1;
        persistStats();
        const reactPoses = ['idle_meow', 'paw_wave_beg', 'idle_tilt'];
        setPose(pick(reactPoses));
        spawnHearts(clyde.x, clyde.y - settings.size * 0.72, 2);
        const greetings = ['Meow! 🧡', 'Hi!! 🐾', 'Purr Pop time? 🍭', 'Mrrrp! 💛'];
        showBubble(pick(greetings), 1900);
        clyde.state = 'idle';
        clyde.stateTimer = 4.5;
      }
    }
  });

  clydeWrap.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (activeTool) {
      stopActiveTool();
      return;
    }
    openCareDockNearClyde();
  });

  quickTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.preload();
    if (dockOpen) closeCareDock();
    else openCareDockNearClyde();
  });

  // Global right-click or Escape puts away active Purr Pop / Laser
  window.addEventListener('contextmenu', (e) => {
    if (activeTool) {
      e.preventDefault();
      stopActiveTool();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (galleryOpen) closeGallery();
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

    // Gentle petting detection: stroking mouse over Clyde's body makes him lean in & purr!
    if (!clyde.isDragging && !activeTool && !galleryOpen && cursor.speed > 4 && cursor.speed < 95) {
      const sz = getSpriteSize();
      const insideClyde =
        x >= clyde.x - sz * 0.42 &&
        x <= clyde.x + sz * 0.42 &&
        y >= clyde.y - sz * 0.88 &&
        y <= clyde.y - sz * 0.08;
      if (insideClyde) {
        clyde.petEnergy += cursor.speed;
        const now = performance.now();
        if (clyde.petEnergy > 140) {
          clyde.petEnergy = 0;
          clyde.lastPetAt = now;
          audio.preload();
          audio.startPurr(0.8, clyde.state === 'belly' ? 'deep' : 'cozy');
          spawnHearts(x, y - 10, 2);
          settings.stats.petsGiven += 1;
          persistStats();
          if (clyde.state !== 'belly') {
            clyde.state = 'pet';
            clyde.stateTimer = 2.4;
            updateMoodLabel('Purring from your pets! 🧡');
          } else {
            clyde.stateTimer = Math.max(clyde.stateTimer, 4.0);
          }
        }
      }
    }
  }

  // === FLOATING CARE DOCK ===
  function openCareDockNearClyde() {
    dockOpen = true;
    careDock.classList.add('open');
    const dw = 312;
    const dh = 410;
    let left = clyde.x + settings.size * 0.52;
    if (left + dw > screenW - 16) left = clyde.x - settings.size * 0.52 - dw;
    left = clamp(left, 16, screenW - dw - 16);
    let top = clyde.y - dh * 0.85;
    top = clamp(top, 20, screenH - dh - 20);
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
    else if (act === 'spawn-wetfood') { closeCareDock(); spawnWorldItem('wetfood'); }
    else if (act === 'spawn-crunchy') { closeCareDock(); spawnWorldItem('crunchy'); }
    else if (act === 'spawn-salmon') { closeCareDock(); spawnWorldItem('salmon'); }
    else if (act === 'spawn-mouse') { closeCareDock(); spawnWorldItem('mouse'); }
    else if (act === 'spawn-turf') { closeCareDock(); spawnWorldItem('turf'); }
    else if (act === 'toggle-laser') toggleLaser();
    else if (act === 'belly-rub') startBellyRubs();
    else if (act === 'zoomies') startZoomies();
    else if (act === 'open-gallery') openGallery();
  });

  // === 50-POSE SHOWCASE GALLERY ===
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
        if (p.cat === 'Peeking') {
          clyde.y = screenH + 4;
        } else if (clyde.y > screenH - 12) {
          clyde.y = screenH - 36;
        }
        setPose(p.id);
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

  // === HIT-REGION REPORTING FOR CROSS-PLATFORM CLICK-THROUGH ===
  function syncHitRegions() {
    const regions = [];
    const cr = clydeWrap.getBoundingClientRect();
    // Generous hitbox around Clyde & his hover trigger
    regions.push({
      x: cr.left + cr.width * 0.08,
      y: cr.top + cr.height * 0.04,
      w: cr.width * 0.84,
      h: cr.height * 0.94,
    });

    for (const it of worldItems) {
      const r = it.el.getBoundingClientRect();
      regions.push({ x: r.left - 8, y: r.top - 8, w: r.width + 16, h: r.height + 16 });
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

  // === IPC EVENTS FROM ELECTRON MAIN PROCESS ===
  function applySettings(next) {
    settings = {
      ...settings,
      ...next,
      stats: { ...settings.stats, ...(next.stats || {}) },
    };
    audio.setConfig(settings.soundEnabled, settings.volume);
    setPose(clyde.poseId);
    document.getElementById('stat-purrpops').textContent = `🍭 ${settings.stats.purrPopsFed} Purr Pops`;
    document.getElementById('stat-snacks').textContent = `🍽️ ${settings.stats.snacksFed} Snacks`;
    document.getElementById('stat-pets').textContent = `💛 ${settings.stats.petsGiven} Pets`;
  }

  api.onInitSettings((s) => {
    applySettings(s);
    audio.preload().then(() => {
      setTimeout(() => {
        audio.playMeow('sweet');
        showBubble("Hi! I'm Clyde 🧡 Right-click me for Purr Pops!", 4200);
      }, 650);
    });
  });

  api.onSettingsUpdated((s) => applySettings(s));

  api.onDisplayMetrics((m) => {
    screenW = m.bounds.width;
    screenH = m.bounds.height;
    workArea = m.workArea;
    clyde.x = clamp(clyde.x, 80, screenW - 80);
    clyde.y = clamp(clyde.y, 120, screenH - 12);
  });

  api.onGlobalCursor((pt) => {
    handleCursorPosition(pt.x, pt.y);
  });

  api.onAction((action) => {
    audio.preload();
    const { type, payload } = action;
    if (type === 'hold-purrpop') startPurrPop(payload.flavor || 'chicken');
    else if (type === 'spawn-item') spawnWorldItem(payload.kind);
    else if (type === 'clear-items') { clearWorldItems(); showBubble('All tidied up! 🐾', 1600); }
    else if (type === 'toggle-laser') toggleLaser();
    else if (type === 'call-clyde') callClydeToCursor();
    else if (type === 'belly-rub') startBellyRubs();
    else if (type === 'zoomies') startZoomies();
    else if (type === 'nap') startNap();
    else if (type === 'open-gallery') openGallery();
  });

  // Boot!
  setPose('idle_sit');
  clyde.x = Math.round(screenW * 0.72);
  clyde.y = Math.round(screenH - 36);
  requestAnimationFrame(tick);
})();
