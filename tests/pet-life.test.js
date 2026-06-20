import test from 'node:test';
import assert from 'node:assert/strict';

import {
  chooseSpeechLine,
  createPetLifeState,
  createPomodoroState,
  pausePomodoro,
  registerInteraction,
  resetPomodoro,
  startPomodoro,
  updatePomodoro
} from '../src/renderer/pet-life.js';

test('pet life records local affinity and speech lines', () => {
  const nextState = registerInteraction(createPetLifeState(), 'click', 1000);

  assert.equal(nextState.affinity, 2);
  assert.equal(nextState.lastInteractionAt, 1000);
  assert.equal(typeof chooseSpeechLine(nextState, 0), 'string');
});

test('pomodoro cycles from work to break and back', () => {
  const settings = { pomodoroWorkMinutes: 1, pomodoroBreakMinutes: 1 };
  const work = startPomodoro(settings);
  const breakResult = updatePomodoro(work, 60, settings);

  assert.equal(breakResult.completedMode, 'work');
  assert.equal(breakResult.state.mode, 'break');

  const workResult = updatePomodoro(breakResult.state, 60, settings);

  assert.equal(workResult.completedMode, 'break');
  assert.equal(workResult.state.mode, 'work');
});

test('pomodoro pause resumes the previous active mode', () => {
  const settings = { pomodoroWorkMinutes: 25, pomodoroBreakMinutes: 5 };
  const paused = pausePomodoro(startPomodoro(settings));
  const resumed = pausePomodoro(paused);

  assert.equal(paused.mode, 'paused');
  assert.equal(resumed.mode, 'work');
  assert.deepEqual(resetPomodoro(), createPomodoroState());
});
