export function createWindowMovementAccumulator() {
  let remainderX = 0;
  let remainderY = 0;

  return {
    consume(delta) {
      remainderX += Number(delta?.x || 0);
      remainderY += Number(delta?.y || 0);

      const x = Math.trunc(remainderX) || 0;
      const y = Math.trunc(remainderY) || 0;

      remainderX -= x;
      remainderY -= y;

      return { x, y };
    }
  };
}
