import test from 'node:test';
import assert from 'node:assert/strict';

import { PET_WINDOW_SIZE, createPetWindowOptions } from '../src/window-options.js';

test('pet window options create a small transparent frameless window', () => {
  const options = createPetWindowOptions('C:\\demo\\preload.js');

  assert.deepEqual(PET_WINDOW_SIZE, { width: 180, height: 180 });
  assert.equal(options.width, 180);
  assert.equal(options.height, 180);
  assert.equal(options.resizable, false);
  assert.equal(options.frame, false);
  assert.equal(options.transparent, true);
  assert.equal(options.alwaysOnTop, true);
  assert.equal(options.show, false);
  assert.equal(options.backgroundColor, '#00000000');
  assert.equal(options.hasShadow, false);
});

test('pet window position centers inside the primary work area', async () => {
  const { getCenteredPetWindowBounds } = await import('../src/window-options.js');

  assert.deepEqual(
    getCenteredPetWindowBounds({
      workArea: { x: 100, y: 50, width: 1000, height: 800 }
    }),
    { x: 510, y: 360, width: 180, height: 180 }
  );
});

test('pet window options keep renderer isolation enabled', () => {
  const options = createPetWindowOptions('C:\\demo\\preload.js');

  assert.equal(options.webPreferences.preload, 'C:\\demo\\preload.js');
  assert.equal(options.webPreferences.contextIsolation, true);
  assert.equal(options.webPreferences.nodeIntegration, false);
});
