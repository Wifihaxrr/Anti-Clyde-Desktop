const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('clydeAPI', {
  platform: process.platform,
  loadSoundBuffer: (filename) => ipcRenderer.invoke('load-sound-buffer', filename),
  updateHitRegions: (regions) => ipcRenderer.send('update-hit-regions', regions),
  setForceInteractive: (val) => ipcRenderer.send('set-force-interactive', val),
  saveSettingsPartial: (partial) => ipcRenderer.send('update-settings-partial', partial),
  showNativeMenu: () => ipcRenderer.send('show-clyde-menu'),
  quit: () => ipcRenderer.send('quit-app'),
  onInitSettings: (cb) => ipcRenderer.on('init-settings', (_ev, data) => cb(data)),
  onSettingsUpdated: (cb) => ipcRenderer.on('settings-updated', (_ev, data) => cb(data)),
  onDisplayMetrics: (cb) => ipcRenderer.on('display-metrics', (_ev, data) => cb(data)),
  onGlobalCursor: (cb) => ipcRenderer.on('global-cursor', (_ev, pt) => cb(pt)),
  onAction: (cb) => ipcRenderer.on('clyde-action', (_ev, action) => cb(action)),
});
