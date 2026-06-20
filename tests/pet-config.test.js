import test from 'node:test';
import assert from 'node:assert/strict';

import {
  IDLE_BEFORE_WALK_SECONDS,
  WALK_FRAME_SECONDS,
  WALK_DIRECTION_CHANGE_SECONDS,
  WALK_DURATION_SECONDS,
  WALK_SPEED,
  WALK_STRIDE_PIXELS
} from '../src/renderer/pet-config.js';

test('walk tuning slows movement and step cadence by half while keeping stride aligned', () => {
  assert.equal(WALK_SPEED, 35);
  assert.equal(WALK_FRAME_SECONDS, 0.32);
  assert.equal(WALK_STRIDE_PIXELS, 11.2);
  assert.equal(Number((WALK_SPEED * WALK_FRAME_SECONDS).toFixed(1)), WALK_STRIDE_PIXELS);
});

test('behavior intervals are configurable constants', () => {
  assert.equal(IDLE_BEFORE_WALK_SECONDS, 5);
  assert.equal(WALK_DURATION_SECONDS, 180);
  assert.equal(WALK_DIRECTION_CHANGE_SECONDS, 8);
});
