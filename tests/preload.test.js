import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const preloadSource = fs.readFileSync('src/preload.cjs', 'utf8');

test('preload exposes desktop pet movement and drag events', () => {
  assert.match(preloadSource, /require\('electron'\)/);
  assert.match(preloadSource, /contextBridge/);
  assert.match(preloadSource, /desktopPet/);
  assert.match(preloadSource, /moveBy/);
  assert.match(preloadSource, /dragWindowBy/);
  assert.match(preloadSource, /desktop-pet:drag-window-by/);
  assert.match(preloadSource, /openContextMenu/);
  assert.match(preloadSource, /desktop-pet:open-menu/);
  assert.match(preloadSource, /getSettings/);
  assert.match(preloadSource, /desktop-pet:get-settings/);
  assert.match(preloadSource, /saveSettings/);
  assert.match(preloadSource, /desktop-pet:save-settings/);
  assert.match(preloadSource, /onSettingsChanged/);
  assert.match(preloadSource, /desktop-pet:settings-changed/);
  assert.match(preloadSource, /onMenuCommand/);
  assert.match(preloadSource, /desktop-pet:menu-command/);
  assert.match(preloadSource, /onDragged/);
  assert.match(preloadSource, /onEdgeHit/);
  assert.match(preloadSource, /desktop-pet:edge-hit/);
});
