import test from 'node:test';
import assert from 'node:assert/strict';

import { DIRECTIONS } from '../src/renderer/pet-motion.js';
import {
  FRAMES_PER_DIRECTION,
  PET_SKINS,
  getActionFramePath,
  getActiveSkin,
  getFrameCountForAction,
  getFramePath,
  getNextSkinId,
  resolveSkinActionFrame,
  setActiveSkin
} from '../src/renderer/pet-animator.js';

test('getFramePath returns a generated sprite filename for a direction', () => {
  assert.equal(
    getFramePath('left', 0),
    '../../generated-sprites/miao-flower/left/left_1.png'
  );
  assert.equal(
    getFramePath('left', 3),
    '../../generated-sprites/miao-flower/left/left_4.png'
  );
});

test('getFramePath loops frame indexes within four generated walk frames', () => {
  assert.equal(FRAMES_PER_DIRECTION, 4);
  assert.equal(getFramePath('right', 4), '../../generated-sprites/miao-flower/right/right_1.png');
  assert.equal(getFramePath('right', 5), '../../generated-sprites/miao-flower/right/right_2.png');
});

test('getFramePath supports all movement directions', () => {
  for (const direction of DIRECTIONS) {
    assert.match(
      getFramePath(direction, 0),
      new RegExp(`miao-flower/${direction}/${direction}_1\\.png$`)
    );
  }
});

test('getActionFramePath supports idle animations', () => {
  assert.equal(getFrameCountForAction('idle'), 1);
  assert.equal(getActionFramePath('idle', 'down', 0), '../../generated-sprites/miao-flower/idle.png');
  assert.equal(getActionFramePath('idle', 'down', 4), '../../generated-sprites/miao-flower/idle.png');
});

test('skin selection falls back to the default skin', () => {
  assert.equal(PET_SKINS[0].id, 'default');
  assert.equal(setActiveSkin('missing').id, 'default');
  assert.equal(getActiveSkin().id, 'default');
});

test('miao2 skin provides idle and directional walk frames', () => {
  assert.equal(setActiveSkin('miao2').id, 'miao2');
  assert.equal(
    getActionFramePath('idle', 'down', 0),
    '../../generated-sprites/miao2/idle.png'
  );
  assert.equal(
    getActionFramePath('walk', 'up', 3),
    '../../generated-sprites/miao2/up/up_4.png'
  );
  assert.equal(getNextSkinId('miao2'), 'default');
  setActiveSkin('default');
});

test('skin actions resolve drag, fall, and landing paths', () => {
  setActiveSkin('miao2');
  assert.equal(getFrameCountForAction('drag'), 5);
  assert.equal(getFrameCountForAction('fall'), 1);
  assert.equal(getFrameCountForAction('land'), 2);
  assert.equal(
    getActionFramePath('drag', 'down', 4),
    '../../generated-sprites/miao2/drag/drag_5.png'
  );
  assert.equal(
    getActionFramePath('fall', 'down', 0),
    '../../generated-sprites/miao2/fall/fall_1.png'
  );
  assert.equal(
    getActionFramePath('land', 'down', 1),
    '../../generated-sprites/miao2/land/land_2.png'
  );
  setActiveSkin('default');
});

test('a skin without optional action images falls back to its own idle frame', () => {
  const minimalSkin = {
    id: 'future-skin',
    idleFrame: '../../generated-sprites/future-skin/idle.png',
    walkFramePattern: '../../generated-sprites/future-skin/{direction}/{direction}_{frame}.png'
  };

  assert.equal(resolveSkinActionFrame(minimalSkin, 'drag', 'down', 0), minimalSkin.idleFrame);
  assert.equal(resolveSkinActionFrame(minimalSkin, 'fall', 'down', 0), minimalSkin.idleFrame);
  assert.equal(resolveSkinActionFrame(minimalSkin, 'land', 'down', 0), minimalSkin.idleFrame);
});
