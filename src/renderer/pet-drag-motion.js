export const DRAG_MAX_ROTATION_DEGREES = 11;
export const DRAG_NEAR_SPEED = 150;
export const DRAG_FAR_SPEED = 500;
export const DRAG_POSE_HOLD_MS = 50;
export const FALL_MAX_DROP_Y = 72;

const VELOCITY_SMOOTHING = 0.25;
const RELEASE_MAX_X = 700;
const RELEASE_MIN_Y = -500;
const RELEASE_MAX_Y = 500;
const FALL_GRAVITY = 1600;
const FALL_MAX_Y = 900;

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function getDragPoseIndex(velocityX) {
  if (velocityX >= DRAG_FAR_SPEED) return 0;
  if (velocityX >= DRAG_NEAR_SPEED) return 1;
  if (velocityX <= -DRAG_FAR_SPEED) return 4;
  if (velocityX <= -DRAG_NEAR_SPEED) return 3;
  return 2;
}

export function getDragRotation(velocityX) {
  const velocity = Number(velocityX);
  const magnitude = Math.abs(velocity);

  if (magnitude <= DRAG_NEAR_SPEED) {
    return 0;
  }

  const rotationRatio = clamp(
    (magnitude - DRAG_NEAR_SPEED) / (RELEASE_MAX_X - DRAG_NEAR_SPEED),
    0,
    1
  );

  return Math.sign(velocity) * rotationRatio * DRAG_MAX_ROTATION_DEGREES;
}

function confirmDragPose(motion, candidatePose, timestamp) {
  const currentPose = Number.isInteger(motion.poseIndex) ? motion.poseIndex : 2;

  if (candidatePose === 2) {
    return { poseIndex: 2, pendingPose: null, pendingPoseSince: null };
  }

  if (candidatePose === currentPose) {
    return { poseIndex: currentPose, pendingPose: null, pendingPoseSince: null };
  }

  if (motion.pendingPose !== candidatePose) {
    return {
      poseIndex: currentPose,
      pendingPose: candidatePose,
      pendingPoseSince: Number(timestamp)
    };
  }

  if (Number(timestamp) - motion.pendingPoseSince >= DRAG_POSE_HOLD_MS) {
    return { poseIndex: candidatePose, pendingPose: null, pendingPoseSince: null };
  }

  return {
    poseIndex: currentPose,
    pendingPose: motion.pendingPose,
    pendingPoseSince: motion.pendingPoseSince
  };
}

export function createDragMotion(point, timestamp) {
  return {
    lastX: Number(point.x),
    lastY: Number(point.y),
    lastTimestamp: Number(timestamp),
    velocityX: 0,
    velocityY: 0,
    poseIndex: 2,
    pendingPose: null,
    pendingPoseSince: null
  };
}

export function updateDragMotion(motion, point, timestamp) {
  const delta = {
    x: Number(point.x) - motion.lastX,
    y: Number(point.y) - motion.lastY
  };
  const elapsedSeconds = Math.max((Number(timestamp) - motion.lastTimestamp) / 1000, 0.001);
  const instantX = delta.x / elapsedSeconds;
  const instantY = delta.y / elapsedSeconds;
  const velocityX = motion.velocityX + (instantX - motion.velocityX) * VELOCITY_SMOOTHING;
  const velocityY = motion.velocityY + (instantY - motion.velocityY) * VELOCITY_SMOOTHING;
  const pose = confirmDragPose(motion, getDragPoseIndex(velocityX), timestamp);
  const nextMotion = {
    lastX: Number(point.x),
    lastY: Number(point.y),
    lastTimestamp: Number(timestamp),
    velocityX,
    velocityY,
    ...pose
  };

  return {
    motion: nextMotion,
    delta,
    poseIndex: pose.poseIndex,
    rotation: pose.poseIndex === 2 ? 0 : getDragRotation(velocityX)
  };
}

export function releaseDragMotion(motion) {
  return {
    velocityX: clamp(Number(motion.velocityX || 0), -RELEASE_MAX_X, RELEASE_MAX_X),
    velocityY: clamp(Number(motion.velocityY || 0), RELEASE_MIN_Y, RELEASE_MAX_Y),
    releaseOffsetY: 0
  };
}

export function stepFallingMotion(motion, deltaSeconds) {
  const velocityY = Math.min(motion.velocityY + FALL_GRAVITY * deltaSeconds, FALL_MAX_Y);
  const releaseOffsetY = Number(motion.releaseOffsetY || 0);
  const requestedDeltaY = velocityY * deltaSeconds;
  const nextOffsetY = releaseOffsetY + requestedDeltaY;

  if (nextOffsetY >= FALL_MAX_DROP_Y) {
    return {
      landed: true,
      motion: {
        velocityX: motion.velocityX,
        velocityY: 0,
        releaseOffsetY: FALL_MAX_DROP_Y
      },
      delta: {
        x: motion.velocityX * deltaSeconds,
        y: Math.max(0, FALL_MAX_DROP_Y - releaseOffsetY)
      }
    };
  }

  return {
    landed: false,
    motion: { velocityX: motion.velocityX, velocityY, releaseOffsetY: nextOffsetY },
    delta: { x: motion.velocityX * deltaSeconds, y: requestedDeltaY }
  };
}

export function resolveFallingEdge(motion, edge) {
  if (edge?.vertical) {
    return {
      landed: motion.velocityY > 0,
      motion: { ...motion, velocityY: 0 }
    };
  }

  if (edge?.horizontal) {
    return {
      landed: false,
      motion: { ...motion, velocityX: 0 }
    };
  }

  return { landed: false, motion };
}
