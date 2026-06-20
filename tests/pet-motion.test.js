import test from 'node:test';
import assert from 'node:assert/strict';

import {
  chooseNextDirection,
  clampPosition,
  directionToVelocity,
  movePet
} from '../src/renderer/pet-motion.js';

test('directionToVelocity maps each direction to a signed velocity', () => {
  assert.deepEqual(directionToVelocity('down', 80), { x: 0, y: 80 });
  assert.deepEqual(directionToVelocity('left', 80), { x: -80, y: 0 });
  assert.deepEqual(directionToVelocity('right', 80), { x: 80, y: 0 });
  assert.deepEqual(directionToVelocity('up', 80), { x: 0, y: -80 });
});

test('clampPosition keeps pet inside bounds', () => {
  const bounds = { width: 300, height: 240, petWidth: 80, petHeight: 90 };

  assert.deepEqual(clampPosition({ x: -20, y: 300 }, bounds), { x: 0, y: 150 });
  assert.deepEqual(clampPosition({ x: 120, y: 60 }, bounds), { x: 120, y: 60 });
});

test('movePet advances in the current direction and clamps at edges', () => {
  const bounds = { width: 300, height: 240, petWidth: 80, petHeight: 90 };
  const state = { x: 250, y: 40, direction: 'right', speed: 100 };

  const next = movePet(state, 1, bounds);

  assert.equal(next.x, 220);
  assert.equal(next.y, 40);
  assert.equal(next.hitBoundary, true);
});

test('chooseNextDirection returns a valid direction different from current when possible', () => {
  assert.equal(chooseNextDirection('down', 0), 'left');
  assert.equal(chooseNextDirection('down', 0.51), 'right');
  assert.equal(chooseNextDirection('down', 0.99), 'up');
});
