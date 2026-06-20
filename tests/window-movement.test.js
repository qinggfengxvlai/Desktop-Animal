import test from 'node:test';
import assert from 'node:assert/strict';
import { createWindowMovementAccumulator } from '../src/window-movement.js';

test('window movement accumulates subpixel deltas into real desktop movement', () => {
  const movement = createWindowMovementAccumulator();

  assert.deepEqual(movement.consume({ x: 0.25, y: 0 }), { x: 0, y: 0 });
  assert.deepEqual(movement.consume({ x: 0.25, y: 0 }), { x: 0, y: 0 });
  assert.deepEqual(movement.consume({ x: 0.25, y: 0 }), { x: 0, y: 0 });
  assert.deepEqual(movement.consume({ x: 0.25, y: 0 }), { x: 1, y: 0 });
});

test('window movement preserves negative subpixel deltas', () => {
  const movement = createWindowMovementAccumulator();

  assert.deepEqual(movement.consume({ x: 0, y: -0.4 }), { x: 0, y: 0 });
  assert.deepEqual(movement.consume({ x: 0, y: -0.4 }), { x: 0, y: 0 });
  assert.deepEqual(movement.consume({ x: 0, y: -0.4 }), { x: 0, y: -1 });
});
