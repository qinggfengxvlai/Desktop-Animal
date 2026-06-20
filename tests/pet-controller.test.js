import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const controllerSource = fs.readFileSync('src/renderer/pet-controller.js', 'utf8');

test('pet controller defaults to idle animation', () => {
  assert.match(controllerSource, /action:\s*'idle'/);
  assert.match(controllerSource, /direction:\s*'down'/);
  assert.match(controllerSource, /getActionFramePath\(state\.action,\s*state\.direction,\s*state\.frameIndex\)/);
  assert.match(controllerSource, /action-\$\{action\}/);
});

test('pet controller wires idle-walk behavior and desktop movement', () => {
  assert.match(controllerSource, /updatePetBehavior/);
  assert.match(controllerSource, /IDLE_BEFORE_WALK_SECONDS/);
  assert.match(controllerSource, /WALK_DURATION_SECONDS/);
  assert.match(controllerSource, /desktopPet\.moveBy/);
  assert.match(controllerSource, /desktopPet\.getSettings/);
  assert.match(controllerSource, /desktopPet\.saveSettings/);
  assert.match(controllerSource, /applySettings/);
  assert.match(controllerSource, /desktopPet\.dragWindowBy/);
  assert.match(controllerSource, /desktopPet\.openContextMenu/);
  assert.match(controllerSource, /desktopPet\.onMenuCommand/);
  assert.match(controllerSource, /contextmenu/);
  assert.match(controllerSource, /toggle-pause/);
  assert.match(controllerSource, /toggle-action/);
  assert.match(controllerSource, /set-speed/);
  assert.match(controllerSource, /desktopPet\.onDragged/);
  assert.match(controllerSource, /desktopPet\.onEdgeHit/);
  assert.match(controllerSource, /resetToIdle/);
});

test('pet controller wires local-first feature commands', () => {
  assert.match(controllerSource, /toggle-reminder/);
  assert.match(controllerSource, /pomodoro-start/);
  assert.match(controllerSource, /cycle-skin/);
  assert.match(controllerSource, /reverseDirectionForEdge/);
  assert.match(controllerSource, /updateIdleSpeech/);
  assert.match(controllerSource, /updateReminders/);
  assert.match(controllerSource, /updatePomodoroTimer/);
  assert.match(controllerSource, /registerInteraction/);
});

test('pet controller runs drag, inherited fall, and landing states', () => {
  assert.match(controllerSource, /createDragMotion/);
  assert.match(controllerSource, /updateDragMotion/);
  assert.match(controllerSource, /releaseDragMotion/);
  assert.match(controllerSource, /stepFallingMotion/);
  assert.match(controllerSource, /resolveFallingEdge/);
  assert.match(controllerSource, /action:\s*'drag'/);
  assert.match(controllerSource, /action:\s*'fall'/);
  assert.match(controllerSource, /action:\s*'land'/);
  assert.match(controllerSource, /dragRotation/);
  assert.match(controllerSource, /desktopPet\?\.moveBy\(fallStep\.delta\)/);
  assert.match(controllerSource, /handleMissingPetFrame/);
  assert.match(controllerSource, /addEventListener\('error',\s*handleMissingPetFrame\)/);
  assert.match(controllerSource, /LAND_FRAME_SECONDS\s*=\s*0\.09/);
  assert.match(controllerSource, /x:\s*dragMotion\.lastX/);
  assert.match(controllerSource, /if\s*\(fallStep\.landed\)\s*\{\s*startLanding\(\);/s);
});
