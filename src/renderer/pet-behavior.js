import { chooseNextDirection } from './pet-motion.js';

export function createPetBehaviorState() {
  return {
    action: 'idle',
    direction: 'down',
    elapsedInAction: 0,
    elapsedSinceDirectionChange: 0
  };
}

export function resetToIdle(state) {
  return {
    ...state,
    action: 'idle',
    direction: 'down',
    elapsedInAction: 0,
    elapsedSinceDirectionChange: 0
  };
}

export function updatePetBehavior(state, deltaSeconds, timing, randomValue = Math.random()) {
  const elapsedInAction = state.elapsedInAction + deltaSeconds;

  if (state.action === 'idle' && elapsedInAction >= timing.idleSeconds) {
    return {
      ...state,
      action: 'walk',
      direction: chooseNextDirection('down', randomValue),
      elapsedInAction: 0,
      elapsedSinceDirectionChange: 0
    };
  }

  if (state.action === 'walk' && elapsedInAction >= timing.walkSeconds) {
    return resetToIdle(state);
  }

  if (state.action === 'walk') {
    const elapsedSinceDirectionChange =
      (state.elapsedSinceDirectionChange || 0) + deltaSeconds;

    if (elapsedSinceDirectionChange >= timing.directionChangeSeconds) {
      return {
        ...state,
        direction: chooseNextDirection(state.direction, randomValue),
        elapsedInAction,
        elapsedSinceDirectionChange: 0
      };
    }

    return {
      ...state,
      elapsedInAction,
      elapsedSinceDirectionChange
    };
  }

  return {
    ...state,
    elapsedInAction
  };
}
