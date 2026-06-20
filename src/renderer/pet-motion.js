export const DIRECTIONS = ['down', 'left', 'right', 'up'];

export function directionToVelocity(direction, speed) {
  switch (direction) {
    case 'down':
      return { x: 0, y: speed };
    case 'left':
      return { x: -speed, y: 0 };
    case 'right':
      return { x: speed, y: 0 };
    case 'up':
      return { x: 0, y: -speed };
    default:
      return { x: 0, y: 0 };
  }
}

export function clampPosition(position, bounds) {
  const maxX = Math.max(0, bounds.width - bounds.petWidth);
  const maxY = Math.max(0, bounds.height - bounds.petHeight);

  return {
    x: Math.min(Math.max(position.x, 0), maxX),
    y: Math.min(Math.max(position.y, 0), maxY)
  };
}

export function movePet(state, deltaSeconds, bounds) {
  const velocity = directionToVelocity(state.direction, state.speed);
  const unclamped = {
    x: state.x + velocity.x * deltaSeconds,
    y: state.y + velocity.y * deltaSeconds
  };
  const clamped = clampPosition(unclamped, bounds);

  return {
    ...state,
    ...clamped,
    hitBoundary: clamped.x !== unclamped.x || clamped.y !== unclamped.y
  };
}

export function chooseNextDirection(currentDirection, randomValue = Math.random()) {
  const options = DIRECTIONS.filter((direction) => direction !== currentDirection);
  const index = Math.min(options.length - 1, Math.floor(randomValue * options.length));
  return options[index];
}
