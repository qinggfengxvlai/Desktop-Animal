const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopPet', {
  moveBy(delta) {
    ipcRenderer.send('desktop-pet:move-by', delta);
  },
  dragWindowBy(delta) {
    ipcRenderer.send('desktop-pet:drag-window-by', delta);
  },
  openContextMenu() {
    ipcRenderer.send('desktop-pet:open-menu');
  },
  getSettings() {
    return ipcRenderer.invoke('desktop-pet:get-settings');
  },
  saveSettings(settings) {
    return ipcRenderer.invoke('desktop-pet:save-settings', settings);
  },
  diagnose(message, details) {
    ipcRenderer.send('desktop-pet:diagnostic', { message, details });
  },
  onSettingsChanged(callback) {
    const listener = (event, settings) => callback(settings);
    ipcRenderer.on('desktop-pet:settings-changed', listener);

    return () => {
      ipcRenderer.removeListener('desktop-pet:settings-changed', listener);
    };
  },  onMenuCommand(callback) {
    const listener = (event, command) => callback(command);
    ipcRenderer.on('desktop-pet:menu-command', listener);

    return () => {
      ipcRenderer.removeListener('desktop-pet:menu-command', listener);
    };
  },
  onDragged(callback) {
    const listener = () => callback();
    ipcRenderer.on('desktop-pet:dragged', listener);

    return () => {
      ipcRenderer.removeListener('desktop-pet:dragged', listener);
    };
  },
  onEdgeHit(callback) {
    const listener = (event, edge) => callback(edge);
    ipcRenderer.on('desktop-pet:edge-hit', listener);

    return () => {
      ipcRenderer.removeListener('desktop-pet:edge-hit', listener);
    };
  }
});
