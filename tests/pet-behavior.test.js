import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createPetBehaviorState,
  updatePetBehavior,
  resetToIdle
} from '../src/renderer/pet-behavior.js';

const timing = {
  idleSeconds: 300,
  walkSeconds: 180,
  directionChangeSeconds: 8
};

test('pet starts in idle mode', () => {
  assert.deepEqual(createPetBehaviorState(), {
    action: 'idle',
    direction: 'down',
    elapsedInAction: 0,
    elapsedSinceDirectionChange: 0
  });
});

test('pet switches from idle to walking after the configured idle interval', () => {
  const state = createPetBehaviorState();

  const next = updatePetBehavior(state, 300, timing, 0);

  assert.equal(next.action, 'walk');
  assert.equal(next.direction, 'left');
  assert.equal(next.elapsedInAction, 0);
});

test('pet switches from walking to idle after the configured walk interval', () => {
  const state = {
    action: 'walk',
    direction: 'right',
    elapsedInAction: 179
  };

  const next = updatePetBehavior(state, 1, timing, 0);

  assert.equal(next.action, 'idle');
  assert.equal(next.direction, 'down');
  assert.equal(next.elapsedInAction, 0);
});

test('dragging resets the pet to idle immediately', () => {
  const state = {
    action: 'walk',
    direction: 'up',
    elapsedInAction: 40
  };

  assert.deepEqual(resetToIdle(state), {
    action: 'idle',
    direction: 'down',
    elapsedInAction: 0,
    elapsedSinceDirectionChange: 0
  });
});

test('walking pet changes direction at the configured interval', () => {
  const state = {
    action: 'walk',
    direction: 'left',
    elapsedInAction: 40,
    elapsedSinceDirectionChange: 7.5
  };

  const next = updatePetBehavior(state, 0.5, timing, 0.99);

  assert.equal(next.action, 'walk');
  assert.equal(next.direction, 'up');
  assert.equal(next.elapsedInAction, 40.5);
  assert.equal(next.elapsedSinceDirectionChange, 0);
});
