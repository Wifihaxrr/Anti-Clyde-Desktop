const { app, BrowserWindow, Tray, Menu, screen, ipcMain, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

// Allow Clyde's gentle greeting meow & purrs to play smoothly without autoplay blocks on Mac & Windows 10
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let overlayWin = null;
let tray = null;
let cursorTimer = null;
let hitRegions = [];
let forceInteractive = false;
let isIgnoringMouse = true;
let activeDisplayId = null;

const settingsPath = path.join(app.getPath('userData'), 'clyde-settings.json');

const DEFAULT_SETTINGS = {
  settingsVersion: 2,
  size: 195,           // Base display size in px (145=Small, 195=Medium, 245=Large, 300=XL)
  soundEnabled: true,
  volume: 0.72,
  roamMode: 'full',    // 'full' | 'bottom' | 'follow' | 'chase_cursor' | 'cozy'
  layDownChance: 90,   // % of the time Clyde lays down & lounges (True Clyde default: 90%!)
  walkPace: 'slow',    // 'slow' (big-cat stroll) | 'normal' | 'brisk'
  runFrequency: 'off', // 'off' (True Clyde — only runs for mouse/laser/zoomies) | 'rare' | 'often'
  autoMouse: false,    // Surprise live mouse visits (off by default so Clyde stays chill until you release one)
  openAtLogin: false,
  stats: {
    purrPopsFed: 0,
    snacksFed: 0,
    petsGiven: 0,
    buttPatsGiven: 0,
    meowsHeard: 0,
    miceCaught: 0,
  },
};

function loadSettings() {
  try {
    if (fs.existsSync(settingsPath)) {
      const parsed = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
      const merged = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        stats: { ...DEFAULT_SETTINGS.stats, ...(parsed.stats || {}) },
      };
      // One-time upgrade from v1/v2.0 -> v2.1 big-cat cozy defaults while keeping user stats & size/volume!
      if ((parsed.settingsVersion || 1) < 2) {
        merged.settingsVersion = 2;
        merged.layDownChance = 90;
        merged.walkPace = 'slow';
        merged.runFrequency = 'off';
        merged.autoMouse = false;
        saveSettings(merged);
      }
      return merged;
    }
  } catch (_) {}
  return { ...DEFAULT_SETTINGS, stats: { ...DEFAULT_SETTINGS.stats } };
}

function saveSettings(next) {
  try {
    fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
    fs.writeFileSync(settingsPath, JSON.stringify(next, null, 2), 'utf8');
  } catch (_) {}
}

let currentSettings = loadSettings();

function getTargetDisplay() {
  const displays = screen.getAllDisplays();
  if (activeDisplayId != null) {
    const found = displays.find((d) => d.id === activeDisplayId);
    if (found) return found;
  }
  const primary = screen.getPrimaryDisplay();
  activeDisplayId = primary.id;
  return primary;
}

function positionWindowOnDisplay(display) {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  const b = display.bounds;
  overlayWin.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height }, false);
  overlayWin.webContents.send('display-metrics', {
    bounds: display.bounds,
    workArea: display.workArea,
    scaleFactor: display.scaleFactor,
  });
}

function setMouseIgnore(ignore) {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  if (isIgnoringMouse === ignore) return;
  isIgnoringMouse = ignore;
  if (ignore) {
    overlayWin.setIgnoreMouseEvents(true, { forward: true });
  } else {
    overlayWin.setIgnoreMouseEvents(false);
  }
}

function pointInAnyRegion(x, y) {
  for (let i = 0; i < hitRegions.length; i++) {
    const r = hitRegions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return true;
    }
  }
  return false;
}

function startCursorTracking() {
  if (cursorTimer) clearInterval(cursorTimer);
  cursorTimer = setInterval(() => {
    if (!overlayWin || overlayWin.isDestroyed()) return;
    try {
      const pt = screen.getCursorScreenPoint();
      const wb = overlayWin.getBounds();
      const localX = pt.x - wb.x;
      const localY = pt.y - wb.y;
      const insideWindow = localX >= 0 && localY >= 0 && localX <= wb.width && localY <= wb.height;

      if (forceInteractive) {
        setMouseIgnore(false);
      } else if (insideWindow && pointInAnyRegion(localX, localY)) {
        setMouseIgnore(false);
      } else {
        setMouseIgnore(true);
      }

      if (insideWindow) {
        overlayWin.webContents.send('global-cursor', { x: localX, y: localY });
      }
    } catch (_) {}
  }, 28); // ~35Hz reliable hit-testing on both macOS and Windows 10
}

function createOverlayWindow() {
  const display = getTargetDisplay();
  const { x, y, width, height } = display.bounds;

  overlayWin = new BrowserWindow({
    x,
    y,
    width,
    height,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  if (process.platform === 'darwin') {
    overlayWin.setAlwaysOnTop(true, 'floating', 1);
    overlayWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  } else {
    // Windows 10: screen-saver level keeps Clyde floating cleanly over regular desktop apps
    overlayWin.setAlwaysOnTop(true, 'screen-saver', 1);
  }

  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  isIgnoringMouse = true;

  overlayWin.loadFile(path.join(__dirname, 'index.html'));

  overlayWin.once('ready-to-show', () => {
    positionWindowOnDisplay(display);
    overlayWin.showInactive();
    overlayWin.webContents.send('init-settings', currentSettings);
    startCursorTracking();
  });

  overlayWin.on('closed', () => {
    overlayWin = null;
    if (cursorTimer) {
      clearInterval(cursorTimer);
      cursorTimer = null;
    }
  });
}

function sendAction(type, payload = {}) {
  if (!overlayWin || overlayWin.isDestroyed()) return;
  overlayWin.webContents.send('clyde-action', { type, payload });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const displays = screen.getAllDisplays();
  const displayItems = displays.map((d, idx) => ({
    label: `Monitor ${idx + 1} (${d.bounds.width}×${d.bounds.height})${d.id === screen.getPrimaryDisplay().id ? ' — Primary' : ''}`,
    type: 'radio',
    checked: d.id === activeDisplayId,
    click: () => {
      activeDisplayId = d.id;
      positionWindowOnDisplay(d);
      rebuildTrayMenu();
    },
  }));

  const template = [
    { label: 'Anti-Clyde Desktop  •  In Memory of Clyde 🐾', enabled: false },
    { type: 'separator' },
    {
      label: '🍭 Feed Clyde a Purr Pop',
      submenu: [
        { label: '🍗 Chicky Licks (Chicken Purr Pop)', click: () => sendAction('hold-purrpop', { flavor: 'chicken' }) },
        { label: '🐟 Lip Smackin\' Salmon & Tuna Purr Pop', click: () => sendAction('hold-purrpop', { flavor: 'salmon' }) },
        { label: '🌿 Catnip Blast Purr Pop', click: () => sendAction('hold-purrpop', { flavor: 'catnip' }) },
      ],
    },
    {
      label: '🐭 Release a Live Mouse for Clyde to Catch!',
      click: () => sendAction('release-mouse'),
    },
    {
      label: '🍽️ Give Clyde Snacks & Toys',
      submenu: [
        { label: '🟢 Set Down Green Wet Food Plate', click: () => sendAction('spawn-item', { kind: 'wetfood' }) },
        { label: '🍪 Toss Crunchy Cat Treats', click: () => sendAction('spawn-item', { kind: 'crunchy' }) },
        { label: '🐟 Drop Freeze-Dried Salmon & Minnow', click: () => sendAction('spawn-item', { kind: 'salmon' }) },
        { type: 'separator' },
        { label: '🌿 Place Clyde\'s Green Turf Mat', click: () => sendAction('spawn-item', { kind: 'turf' }) },
        { label: '🔴 Wave Laser Pointer', click: () => sendAction('toggle-laser') },
        { type: 'separator' },
        { label: '🧹 Clear Snacks & Toys', click: () => sendAction('clear-items') },
      ],
    },
    { type: 'separator' },
    { label: '🐱 Call Clyde Here (Meow!)', click: () => sendAction('call-clyde') },
    { label: '🖐️ Give Butt Pats & Tail-Base Scratches!', click: () => sendAction('butt-pats') },
    { label: '💛 Give Belly Rubs', click: () => sendAction('belly-rub') },
    { label: '🐾 Big Stretch & Groom', click: () => sendAction('stretch') },
    { label: '⚡ Zoomies Time!', click: () => sendAction('zoomies') },
    { label: '😴 Cozy Lay Down / Nap', click: () => sendAction('nap') },
    { label: '📸 View All 62 Realistic Poses...', click: () => sendAction('open-gallery') },
    { label: '⚙️ Settings (Lay-Down %, Speed, Running)...', click: () => sendAction('open-settings') },
    { type: 'separator' },
    {
      label: `🛋️ Lay-Down Time (${currentSettings.layDownChance ?? 90}%)`,
      submenu: [
        { label: '💤 True Clyde — 90% Lay Down (Default)', type: 'radio', checked: (currentSettings.layDownChance ?? 90) >= 85, click: () => updateSetting('layDownChance', 90) },
        { label: '😌 Chill Lounger — 70% Lay Down', type: 'radio', checked: (currentSettings.layDownChance ?? 90) >= 60 && (currentSettings.layDownChance ?? 90) < 85, click: () => updateSetting('layDownChance', 70) },
        { label: '🐾 Balanced — 45% Lay Down', type: 'radio', checked: (currentSettings.layDownChance ?? 90) >= 30 && (currentSettings.layDownChance ?? 90) < 60, click: () => updateSetting('layDownChance', 45) },
        { label: '⚡ Active — 15% Lay Down', type: 'radio', checked: (currentSettings.layDownChance ?? 90) < 30, click: () => updateSetting('layDownChance', 15) },
        { type: 'separator' },
        { label: 'Walk Pace: Big-Cat Slow (Default)', type: 'radio', checked: (currentSettings.walkPace || 'slow') === 'slow', click: () => updateSetting('walkPace', 'slow') },
        { label: 'Walk Pace: Normal', type: 'radio', checked: currentSettings.walkPace === 'normal', click: () => updateSetting('walkPace', 'normal') },
        { label: 'Walk Pace: Brisk', type: 'radio', checked: currentSettings.walkPace === 'brisk', click: () => updateSetting('walkPace', 'brisk') },
        { type: 'separator' },
        { label: 'Random Running: Off (True Clyde)', type: 'radio', checked: (currentSettings.runFrequency || 'off') === 'off', click: () => updateSetting('runFrequency', 'off') },
        { label: 'Random Running: Rare', type: 'radio', checked: currentSettings.runFrequency === 'rare', click: () => updateSetting('runFrequency', 'rare') },
        { label: 'Random Running: Often', type: 'radio', checked: currentSettings.runFrequency === 'often', click: () => updateSetting('runFrequency', 'often') },
      ],
    },
    {
      label: '🐾 Roaming & Hunting Style',
      submenu: [
        {
          label: 'Walk All Over Screen (Full Roam)',
          type: 'radio',
          checked: currentSettings.roamMode === 'full',
          click: () => updateSetting('roamMode', 'full'),
        },
        {
          label: 'Hunt & Chase My Mouse Cursor 🖱️',
          type: 'radio',
          checked: currentSettings.roamMode === 'chase_cursor',
          click: () => updateSetting('roamMode', 'chase_cursor'),
        },
        {
          label: 'Bottom Edge & Taskbar Stroll',
          type: 'radio',
          checked: currentSettings.roamMode === 'bottom',
          click: () => updateSetting('roamMode', 'bottom'),
        },
        {
          label: 'Follow My Mouse Gently',
          type: 'radio',
          checked: currentSettings.roamMode === 'follow',
          click: () => updateSetting('roamMode', 'follow'),
        },
        {
          label: 'Cozy Relaxed Stay',
          type: 'radio',
          checked: currentSettings.roamMode === 'cozy',
          click: () => updateSetting('roamMode', 'cozy'),
        },
        { type: 'separator' },
        {
          label: 'Surprise Live Mouse Visits 🐭',
          type: 'checkbox',
          checked: !!currentSettings.autoMouse,
          click: () => updateSetting('autoMouse', !currentSettings.autoMouse),
        },
      ],
    },
    {
      label: '📏 Clyde\'s Size',
      submenu: [
        { label: 'Small', type: 'radio', checked: currentSettings.size === 145, click: () => updateSetting('size', 145) },
        { label: 'Medium (Default)', type: 'radio', checked: currentSettings.size === 195, click: () => updateSetting('size', 195) },
        { label: 'Large', type: 'radio', checked: currentSettings.size === 245, click: () => updateSetting('size', 245) },
        { label: 'Extra Large', type: 'radio', checked: currentSettings.size === 300, click: () => updateSetting('size', 300) },
      ],
    },
    {
      label: '🔊 Cat Sounds & Purring',
      submenu: [
        {
          label: 'Sounds Enabled',
          type: 'checkbox',
          checked: currentSettings.soundEnabled,
          click: () => updateSetting('soundEnabled', !currentSettings.soundEnabled),
        },
        { type: 'separator' },
        { label: 'Soft Volume (35%)', type: 'radio', checked: currentSettings.volume <= 0.4, click: () => updateSetting('volume', 0.35) },
        { label: 'Normal Volume (72%)', type: 'radio', checked: currentSettings.volume > 0.4 && currentSettings.volume <= 0.8, click: () => updateSetting('volume', 0.72) },
        { label: 'Loud Volume (100%)', type: 'radio', checked: currentSettings.volume > 0.8, click: () => updateSetting('volume', 1.0) },
      ],
    },
    ...(displays.length > 1 ? [{ label: '🖥️ Active Monitor', submenu: displayItems }] : []),
    {
      label: '🚀 Start Clyde on Login',
      type: 'checkbox',
      checked: !!currentSettings.openAtLogin,
      click: () => {
        const next = !currentSettings.openAtLogin;
        updateSetting('openAtLogin', next);
        try {
          app.setLoginItemSettings({ openAtLogin: next });
        } catch (_) {}
      },
    },
    { type: 'separator' },
    { label: 'Quit Anti-Clyde Desktop', click: () => app.quit() },
  ];

  tray.setContextMenu(Menu.buildFromTemplate(template));
}

function updateSetting(key, value) {
  currentSettings[key] = value;
  saveSettings(currentSettings);
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.webContents.send('settings-updated', currentSettings);
  }
  rebuildTrayMenu();
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'assets', 'tray_icon.png');
  // Reading via fs buffer works reliably inside packaged app.asar on both Windows 10 and macOS
  let icon = nativeImage.createFromBuffer(fs.readFileSync(iconPath));
  if (process.platform === 'darwin') {
    icon = icon.resize({ width: 20, height: 20 });
  } else {
    icon = icon.resize({ width: 24, height: 24 });
  }
  tray = new Tray(icon);
  tray.setToolTip('Anti-Clyde Desktop — Click for Purr Pops & Snacks');
  rebuildTrayMenu();
  tray.on('click', () => {
    if (process.platform !== 'darwin') {
      tray.popUpContextMenu();
    }
  });
}

// Safe IPC sound loader (reads bundled CC0 cat sounds directly from assets/sounds — works in app.asar on Mac & Win10)
const soundsDir = path.join(__dirname, '..', 'assets', 'sounds');
ipcMain.handle('load-sound-buffer', (_ev, filename) => {
  const safeName = path.basename(String(filename || ''));
  const fullPath = path.join(soundsDir, safeName);
  if (!fullPath.startsWith(soundsDir) || !fs.existsSync(fullPath)) {
    return null;
  }
  const buf = fs.readFileSync(fullPath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
});

// IPC handlers from renderer
ipcMain.on('update-hit-regions', (_ev, regions) => {
  if (Array.isArray(regions)) {
    hitRegions = regions;
  }
});

ipcMain.on('set-force-interactive', (_ev, val) => {
  forceInteractive = !!val;
  if (forceInteractive) {
    setMouseIgnore(false);
  }
});

ipcMain.on('update-settings-partial', (_ev, partial) => {
  if (!partial || typeof partial !== 'object') return;
  if (partial.stats) {
    currentSettings.stats = { ...currentSettings.stats, ...partial.stats };
    delete partial.stats;
  }
  if (typeof partial.openAtLogin === 'boolean') {
    try {
      app.setLoginItemSettings({ openAtLogin: partial.openAtLogin });
    } catch (_) {}
  }
  Object.assign(currentSettings, partial);
  saveSettings(currentSettings);
  rebuildTrayMenu();
});

ipcMain.on('show-clyde-menu', () => {
  if (!tray) return;
  tray.popUpContextMenu();
});

ipcMain.on('quit-app', () => {
  app.quit();
});

app.whenReady().then(() => {
  if (process.platform === 'darwin' && app.dock) {
    // Keep Dock uncluttered while Menu Bar tray icon stays always accessible
    app.dock.hide();
  }
  createOverlayWindow();
  createTray();

  screen.on('display-metrics-changed', () => {
    positionWindowOnDisplay(getTargetDisplay());
    rebuildTrayMenu();
  });
  screen.on('display-added', () => rebuildTrayMenu());
  screen.on('display-removed', () => {
    positionWindowOnDisplay(getTargetDisplay());
    rebuildTrayMenu();
  });
});

app.on('second-instance', () => {
  sendAction('call-clyde');
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
