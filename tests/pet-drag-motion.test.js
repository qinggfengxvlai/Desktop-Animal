import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DRAG_MAX_ROTATION_DEGREES,
  DRAG_NEAR_SPEED,
  DRAG_POSE_HOLD_MS,
  FALL_MAX_DROP_Y,
  createDragMotion,
  getDragPoseIndex,
  getDragRotation,
  releaseDragMotion,
  resolveFallingEdge,
  stepFallingMotion,
  updateDragMotion
} from '../src/renderer/pet-drag-motion.js';

test('drag pose follows the body lag direction across five velocity bands', () => {
  assert.equal(getDragPoseIndex(700), 0);
  assert.equal(DRAG_NEAR_SPEED, 150);
  assert.equal(getDragPoseIndex(150), 1);
  assert.equal(getDragPoseIndex(149), 2);
  assert.equal(getDragPoseIndex(0), 2);
  assert.equal(getDragPoseIndex(-149), 2);
  assert.equal(getDragPoseIndex(-150), 3);
  assert.equal(getDragPoseIndex(-700), 4);
});

test('drag rotation is continuous and limited to eleven degrees', () => {
  assert.equal(getDragRotation(0), 0);
  assert.equal(getDragRotation(149), 0);
  assert.equal(getDragRotation(150), 0);
  assert.equal(getDragRotation(-149), 0);
  assert.equal(getDragRotation(-150), 0);
  assert.ok(getDragRotation(151) > 0);
  assert.ok(getDragRotation(-151) < 0);
  assert.equal(getDragRotation(700), DRAG_MAX_ROTATION_DEGREES);
  assert.equal(getDragRotation(-700), -DRAG_MAX_ROTATION_DEGREES);
  assert.equal(getDragRotation(5000), DRAG_MAX_ROTATION_DEGREES);
});

test('drag motion smooths pointer velocity and reports window delta', () => {
  const initial = createDragMotion({ x: 100, y: 100 }, 1000);
  const result = updateDragMotion(initial, { x: 120, y: 110 }, 1020);

  assert.deepEqual(result.delta, { x: 20, y: 10 });
  assert.equal(result.motion.velocityX, 250);
  assert.equal(result.motion.velocityY, 125);
  assert.equal(result.poseIndex, 2);
});

test('a sudden velocity spike does not switch the drag model', () => {
  const initial = createDragMotion({ x: 100, y: 100 }, 1000);
  const spike = updateDragMotion(initial, { x: 120, y: 100 }, 1020);
  const settled = updateDragMotion(spike.motion, { x: 120, y: 100 }, 1040);

  assert.equal(DRAG_POSE_HOLD_MS, 50);
  assert.equal(spike.poseIndex, 2);
  assert.equal(spike.rotation, 0);
  assert.equal(settled.poseIndex, 2);
});

test('sustained velocity switches the drag model after the hold time', () => {
  let motion = createDragMotion({ x: 0, y: 0 }, 0);
  let result;

  for (let index = 1; index <= 4; index += 1) {
    result = updateDragMotion(motion, { x: index * 8, y: 0 }, index * 20);
    motion = result.motion;
  }
  assert.equal(result.poseIndex, 2);

  result = updateDragMotion(motion, { x: 40, y: 0 }, 100);
  assert.equal(result.poseIndex, 1);
});

test('release velocity is limited before falling begins', () => {
  const released = releaseDragMotion({ velocityX: 4000, velocityY: -2000 });

  assert.deepEqual(released, { velocityX: 700, velocityY: -500, releaseOffsetY: 0 });
});

test('falling applies gravity and caps downward speed', () => {
  const first = stepFallingMotion({ velocityX: 100, velocityY: 0 }, 0.1);
  assert.deepEqual(first.delta, { x: 10, y: 16 });
  assert.deepEqual(first.motion, { velocityX: 100, velocityY: 160, releaseOffsetY: 16 });
  assert.equal(first.landed, false);

  const capped = stepFallingMotion({
    velocityX: 0,
    velocityY: 890,
    releaseOffsetY: -100
  }, 0.1);
  assert.equal(capped.motion.velocityY, 900);
});

test('only a downward vertical collision lands the pet', () => {
  assert.deepEqual(
    resolveFallingEdge({ velocityX: 200, velocityY: 400 }, { vertical: true }),
    { landed: true, motion: { velocityX: 200, velocityY: 0 } }
  );
  assert.deepEqual(
    resolveFallingEdge({ velocityX: 200, velocityY: -100 }, { vertical: true }),
    { landed: false, motion: { velocityX: 200, velocityY: 0 } }
  );
  assert.deepEqual(
    resolveFallingEdge({ velocityX: 200, velocityY: 300 }, { horizontal: true }),
    { landed: false, motion: { velocityX: 0, velocityY: 300 } }
  );
});

test('falling lands near the mouse release height', () => {
  const result = stepFallingMotion({
    velocityX: 0,
    velocityY: 100,
    releaseOffsetY: FALL_MAX_DROP_Y - 2
  }, 0.1);

  assert.equal(result.landed, true);
  assert.deepEqual(result.delta, { x: 0, y: 2 });
  assert.deepEqual(result.motion, {
    velocityX: 0,
    velocityY: 0,
    releaseOffsetY: FALL_MAX_DROP_Y
  });
});
