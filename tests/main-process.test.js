import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const mainSource = fs.readFileSync('src/main.js', 'utf8');

test('main process keeps pet always on top and opens a context menu', () => {
  assert.match(mainSource, /ready-to-show/);
  assert.match(mainSource, /showInactive\(\)/);
  assert.match(mainSource, /moveTop\(\)/);
  assert.match(mainSource, /getCursorScreenPoint\(\)/);
  assert.match(mainSource, /getDisplayNearestPoint/);
  assert.match(mainSource, /ipcMain/);
  assert.match(mainSource, /preload\.cjs/);
  assert.match(mainSource, /desktop-pet:move-by/);
  assert.match(mainSource, /programmaticMoveSuppressUntil/);
  assert.match(mainSource, /Date\.now\(\) < programmaticMoveSuppressUntil/);
  assert.match(mainSource, /Menu\.buildFromTemplate/);
  assert.match(mainSource, /desktop-pet:open-menu/);
  assert.match(mainSource, /petContextMenu\.popup/);
  assert.match(mainSource, /desktop-pet:menu-command/);
  assert.match(mainSource, /toggle-pause/);
  assert.match(mainSource, /toggle-action/);
  assert.match(mainSource, /set-speed/);
  assert.match(mainSource, /toggle-reminder/);
  assert.match(mainSource, /pomodoro-start/);
  assert.match(mainSource, /cycle-skin/);
  assert.match(mainSource, /app\.quit/);
  assert.doesNotMatch(mainSource, /webContents\.on\('context-menu'/);
});

test('main process supports renderer-driven window dragging', () => {
  assert.match(mainSource, /desktop-pet:drag-window-by/);
  assert.match(mainSource, /mainWindow\.setBounds/);
  assert.match(mainSource, /desktop-pet:edge-hit/);
});

test('main process creates a tray control menu', () => {
  assert.match(mainSource, /Tray/);
  assert.match(mainSource, /createPetTray/);
  assert.match(mainSource, /tray\.setToolTip/);
  assert.match(mainSource, /tray\.setContextMenu/);
  assert.match(mainSource, /toggle-visibility/);
  assert.match(mainSource, /mainWindow\.hide\(\)/);
  assert.match(mainSource, /mainWindow\.showInactive\(\)/);
});

test('tray and pet context menus expose the same feature commands', () => {
  for (const command of [
    'toggle-pause',
    'toggle-action',
    'set-speed',
    'cycle-skin',
    'toggle-reminder',
    'pomodoro-start',
    'pomodoro-pause',
    'pomodoro-reset'
  ]) {
    const occurrences = mainSource.match(new RegExp(command, 'g')) || [];
    assert.ok(occurrences.length >= 2, `${command} should exist in both menus`);
  }
});

test('main process persists user settings through IPC', () => {
  assert.match(mainSource, /loadSettings/);
  assert.match(mainSource, /saveSettings/);
  assert.match(mainSource, /desktop-pet:get-settings/);
  assert.match(mainSource, /desktop-pet:save-settings/);
});

test('main process writes diagnostics to user data logs', () => {
  assert.match(mainSource, /desktop-pet\.log/);
  assert.match(mainSource, /writeDiagnostic/);
  assert.match(mainSource, /settings save failed/);
});
