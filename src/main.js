import { app, BrowserWindow, ipcMain, Menu, screen, Tray } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSettings, saveSettings } from './settings.js';
import { createPetWindowOptions, getCenteredPetWindowBounds } from './window-options.js';
import { createWindowMovementAccumulator } from './window-movement.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let programmaticMoveSuppressUntil = 0;
let tray = null;
let settingsWindow = null;
let currentSettings = null;
let diagnosticsPath = null;

function sendPetMenuCommand(mainWindow, command) {
  if (!mainWindow.isDestroyed()) {
    mainWindow.webContents.send('desktop-pet:menu-command', command);
  }
}

function toggleWindowVisibility(mainWindow) {
  if (mainWindow.isDestroyed()) {
    return;
  }

  if (mainWindow.isVisible()) {
    mainWindow.hide();
    return;
  }

  mainWindow.showInactive();
  mainWindow.moveTop();
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) {
      settingsWindow.restore();
    }
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 420,
    height: 680,
    minWidth: 360,
    minHeight: 520,
    show: false,
    resizable: true,
    autoHideMenuBar: true,
    title: '\u684c\u9762\u5ba0\u7269\u8bbe\u7f6e',
    backgroundColor: '#f5f6f7',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
  settingsWindow.once('ready-to-show', () => {
    settingsWindow?.show();
    settingsWindow?.focus();
  });
  settingsWindow.loadFile(path.join(__dirname, 'renderer', 'settings.html'));
}
function createPetContextMenu(mainWindow) {
  const sendMenuCommand = (command) => {
    sendPetMenuCommand(mainWindow, command);
  };

  return Menu.buildFromTemplate([
    {
      label: '\u6253\u5f00\u8bbe\u7f6e',
      click: () => openSettingsWindow()
    },
    {
      label: '\u6682\u505c/\u7ee7\u7eed',
      click: () => sendMenuCommand({ type: 'toggle-pause' })
    },
    {
      label: '\u5207\u6362\u5f85\u673a/\u6563\u6b65',
      click: () => sendMenuCommand({ type: 'toggle-action' })
    },
    { type: 'separator' },
    {
      label: '\u901f\u5ea6',
      submenu: [
        {
          label: '\u6162\u901f',
          click: () => sendMenuCommand({ type: 'set-speed', multiplier: 0.5 })
        },
        {
          label: '\u6b63\u5e38',
          click: () => sendMenuCommand({ type: 'set-speed', multiplier: 1 })
        },
        {
          label: '\u5feb\u901f',
          click: () => sendMenuCommand({ type: 'set-speed', multiplier: 1.5 })
        }
      ]
    },
    {
      label: '\u6362\u80a4',
      click: () => sendMenuCommand({ type: 'cycle-skin' })
    },
    { type: 'separator' },
    {
      label: '\u559d\u6c34\u63d0\u9192\u5f00/\u5173',
      click: () => sendMenuCommand({ type: 'toggle-reminder', reminder: 'drink' })
    },
    {
      label: '\u4e45\u5750\u63d0\u9192\u5f00/\u5173',
      click: () => sendMenuCommand({ type: 'toggle-reminder', reminder: 'sedentary' })
    },
    {
      label: '\u756a\u8304\u949f',
      submenu: [
        {
          label: '\u5f00\u59cb',
          click: () => sendMenuCommand({ type: 'pomodoro-start' })
        },
        {
          label: '\u6682\u505c/\u7ee7\u7eed',
          click: () => sendMenuCommand({ type: 'pomodoro-pause' })
        },
        {
          label: '\u91cd\u7f6e',
          click: () => sendMenuCommand({ type: 'pomodoro-reset' })
        }
      ]
    },
    { type: 'separator' },
    {
      label: '\u9000\u51fa',
      click: () => app.quit()
    }
  ]);
}

function createPetTray(mainWindow) {
  const iconPath = path.join(
    path.dirname(__dirname),
    'assets',
    'icons',
    'tray-paw.ico'
  );
  tray = new Tray(iconPath);
  tray.setToolTip('\u684c\u9762\u5ba0\u7269');
  tray.setContextMenu(Menu.buildFromTemplate([
    {
      id: 'toggle-visibility',
      label: '\u663e\u793a/\u9690\u85cf',
      click: () => toggleWindowVisibility(mainWindow)
    },
    {
      label: '\u6253\u5f00\u8bbe\u7f6e',
      click: () => openSettingsWindow()
    },
    {
      label: '\u6682\u505c/\u7ee7\u7eed',
      click: () => sendPetMenuCommand(mainWindow, { type: 'toggle-pause' })
    },
    {
      label: '\u5207\u6362\u5f85\u673a/\u6563\u6b65',
      click: () => sendPetMenuCommand(mainWindow, { type: 'toggle-action' })
    },
    {
      label: '\u901f\u5ea6',
      submenu: [
        {
          label: '\u6162\u901f',
          click: () => sendPetMenuCommand(mainWindow, { type: 'set-speed', multiplier: 0.5 })
        },
        {
          label: '\u6b63\u5e38',
          click: () => sendPetMenuCommand(mainWindow, { type: 'set-speed', multiplier: 1 })
        },
        {
          label: '\u5feb\u901f',
          click: () => sendPetMenuCommand(mainWindow, { type: 'set-speed', multiplier: 1.5 })
        }
      ]
    },
    {
      label: '\u6362\u80a4',
      click: () => sendPetMenuCommand(mainWindow, { type: 'cycle-skin' })
    },
    { type: 'separator' },
    {
      label: '\u559d\u6c34\u63d0\u9192\u5f00/\u5173',
      click: () => sendPetMenuCommand(mainWindow, { type: 'toggle-reminder', reminder: 'drink' })
    },
    {
      label: '\u4e45\u5750\u63d0\u9192\u5f00/\u5173',
      click: () => sendPetMenuCommand(mainWindow, { type: 'toggle-reminder', reminder: 'sedentary' })
    },
    {
      label: '\u756a\u8304\u949f',
      submenu: [
        {
          label: '\u5f00\u59cb',
          click: () => sendPetMenuCommand(mainWindow, { type: 'pomodoro-start' })
        },
        {
          label: '\u6682\u505c/\u7ee7\u7eed',
          click: () => sendPetMenuCommand(mainWindow, { type: 'pomodoro-pause' })
        },
        {
          label: '\u91cd\u7f6e',
          click: () => sendPetMenuCommand(mainWindow, { type: 'pomodoro-reset' })
        }
      ]
    },
    { type: 'separator' },
    {
      label: '\u9000\u51fa',
      click: () => app.quit()
    }
  ]));
  tray.on('click', () => toggleWindowVisibility(mainWindow));

  return tray;
}

function writeDiagnostic(message, details = {}) {
  if (!diagnosticsPath) {
    return;
  }

  try {
    fs.appendFileSync(
      diagnosticsPath,
      `${new Date().toISOString()} ${message} ${JSON.stringify(details)}\n`,
      'utf8'
    );
  } catch {
    // Diagnostics must never break the pet window.
  }
}

function clampWindowBoundsToDisplay(bounds, display) {
  const { workArea } = display;
  const maxX = workArea.x + workArea.width - bounds.width;
  const maxY = workArea.y + workArea.height - bounds.height;

  return {
    ...bounds,
    x: Math.min(Math.max(bounds.x, workArea.x), maxX),
    y: Math.min(Math.max(bounds.y, workArea.y), maxY)
  };
}

function createWindow() {
  const settingsDir = app.getPath('userData');
  diagnosticsPath = path.join(settingsDir, 'desktop-pet.log');
  currentSettings = loadSettings(settingsDir);
  const mainWindow = new BrowserWindow(
    createPetWindowOptions(path.join(__dirname, 'preload.cjs'))
  );
  const windowMovement = createWindowMovementAccumulator();

  const cursorDisplay = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  mainWindow.setBounds(getCenteredPetWindowBounds(cursorDisplay));
  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  const petContextMenu = createPetContextMenu(mainWindow);
  createPetTray(mainWindow);

  ipcMain.removeAllListeners('desktop-pet:move-by');
  ipcMain.removeAllListeners('desktop-pet:drag-window-by');
  ipcMain.removeAllListeners('desktop-pet:open-menu');
  ipcMain.removeAllListeners('desktop-pet:diagnostic');
  ipcMain.removeHandler('desktop-pet:get-settings');
  ipcMain.removeHandler('desktop-pet:save-settings');
  ipcMain.handle('desktop-pet:get-settings', () => currentSettings);
  ipcMain.handle('desktop-pet:save-settings', (event, settings) => {
    const fromPetWindow = !mainWindow.isDestroyed() && event.sender === mainWindow.webContents;
    const fromSettingsWindow = settingsWindow
      && !settingsWindow.isDestroyed()
      && event.sender === settingsWindow.webContents;

    if (!fromPetWindow && !fromSettingsWindow) {
      return currentSettings;
    }

    try {
      currentSettings = saveSettings(settingsDir, {
        ...currentSettings,
        ...settings
      });
    } catch (error) {
      writeDiagnostic('settings save failed', { message: error.message });
    }

    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('desktop-pet:settings-changed', currentSettings);
    }
    if (settingsWindow && !settingsWindow.isDestroyed() && event.sender !== settingsWindow.webContents) {
      settingsWindow.webContents.send('desktop-pet:settings-changed', currentSettings);
    }

    return currentSettings;
  });

  ipcMain.on('desktop-pet:diagnostic', (event, payload) => {
    if (event.sender !== mainWindow.webContents || mainWindow.isDestroyed()) {
      return;
    }

    writeDiagnostic(`renderer:${payload?.message || 'unknown'}`, payload?.details);
  });

  ipcMain.on('desktop-pet:move-by', (event, delta) => {
    if (event.sender !== mainWindow.webContents || mainWindow.isDestroyed()) {
      writeDiagnostic('move-by rejected', {
        sameSender: event.sender === mainWindow.webContents,
        destroyed: mainWindow.isDestroyed()
      });
      return;
    }

    const movement = windowMovement.consume(delta);
    writeDiagnostic('move-by received', { delta, movement });

    if (movement.x === 0 && movement.y === 0) {
      return;
    }

    const bounds = mainWindow.getBounds();
    const nextBounds = {
      ...bounds,
      x: bounds.x + movement.x,
      y: bounds.y + movement.y
    };
    const display = screen.getDisplayNearestPoint({
      x: bounds.x + bounds.width / 2,
      y: bounds.y + bounds.height / 2
    });

    programmaticMoveSuppressUntil = Date.now() + 250;
    const clampedBounds = clampWindowBoundsToDisplay(nextBounds, display);
    mainWindow.setBounds(clampedBounds);

    if (clampedBounds.x !== nextBounds.x || clampedBounds.y !== nextBounds.y) {
      mainWindow.webContents.send('desktop-pet:edge-hit', {
        horizontal: clampedBounds.x !== nextBounds.x,
        vertical: clampedBounds.y !== nextBounds.y
      });
    }

    writeDiagnostic('set-bounds completed', {
      before: bounds,
      requested: nextBounds,
      after: mainWindow.getBounds()
    });
  });

  ipcMain.on('desktop-pet:drag-window-by', (event, delta) => {
    if (event.sender !== mainWindow.webContents || mainWindow.isDestroyed()) {
      return;
    }

    const bounds = mainWindow.getBounds();
    const nextBounds = {
      ...bounds,
      x: bounds.x + Math.round(Number(delta?.x || 0)),
      y: bounds.y + Math.round(Number(delta?.y || 0))
    };
    const display = screen.getDisplayNearestPoint({
      x: bounds.x + bounds.width / 2,
      y: bounds.y + bounds.height / 2
    });

    programmaticMoveSuppressUntil = Date.now() + 250;
    mainWindow.setBounds(clampWindowBoundsToDisplay(nextBounds, display));
  });

  ipcMain.on('desktop-pet:open-menu', (event) => {
    if (event.sender !== mainWindow.webContents || mainWindow.isDestroyed()) {
      return;
    }

    petContextMenu.popup({ window: mainWindow });
  });

  mainWindow.on('move', () => {
    if (Date.now() < programmaticMoveSuppressUntil) {
      return;
    }

    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('desktop-pet:dragged');
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.showInactive();
    mainWindow.moveTop();

    if (process.env.DESKTOP_PET_PROBE_MOVE === '1') {
      setTimeout(() => {
        const before = mainWindow.getBounds();
        mainWindow.setPosition(before.x + 80, before.y);
        writeDiagnostic('probe move completed', {
          before,
          after: mainWindow.getBounds()
        });
      }, 1000);
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
