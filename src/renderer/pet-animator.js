export const FRAMES_PER_DIRECTION = 4;

export const PET_SKINS = [
  {
    id: 'default',
    label: 'miao',
    idleFrame: '../../generated-sprites/miao-flower/idle.png',
    walkFramePattern: '../../generated-sprites/miao-flower/{direction}/{direction}_{frame}.png',
    dragFramePattern: '../../generated-sprites/miao-flower/drag/drag_{frame}.png',
    fallFrame: '../../generated-sprites/miao-flower/fall/fall_1.png',
    landFramePattern: '../../generated-sprites/miao-flower/land/land_{frame}.png'
  },
  {
    id: 'miao2',
    label: 'miao',
    idleFrame: '../../generated-sprites/miao2/idle.png',
    walkFramePattern: '../../generated-sprites/miao2/{direction}/{direction}_{frame}.png',
    dragFramePattern: '../../generated-sprites/miao2/drag/drag_{frame}.png',
    fallFrame: '../../generated-sprites/miao2/fall/fall_1.png',
    landFramePattern: '../../generated-sprites/miao2/land/land_{frame}.png'
  }
];

const ACTION_FRAME_COUNTS = {
  idle: 1,
  walk: FRAMES_PER_DIRECTION,
  drag: 5,
  fall: 1,
  land: 2
};

let activeSkin = PET_SKINS[0];

export function getFrameCountForAction(action) {
  return ACTION_FRAME_COUNTS[action] ?? FRAMES_PER_DIRECTION;
}

export function setActiveSkin(skinId) {
  activeSkin = PET_SKINS.find((skin) => skin.id === skinId) || PET_SKINS[0];
  return activeSkin;
}

export function getActiveSkin() {
  return activeSkin;
}

export function getNextSkinId(currentSkinId) {
  const currentIndex = PET_SKINS.findIndex((skin) => skin.id === currentSkinId);
  const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % PET_SKINS.length;
  return PET_SKINS[nextIndex].id;
}

function fillPattern(pattern, direction, normalizedFrame) {
  return pattern
    .replaceAll('{direction}', direction)
    .replaceAll('{frame}', String(normalizedFrame));
}

export function resolveSkinActionFrame(skin, action, direction, frameIndex) {
  const normalizedFrame = (Math.abs(frameIndex) % getFrameCountForAction(action)) + 1;

  if (action === 'walk') {
    return fillPattern(skin.walkFramePattern, direction, normalizedFrame);
  }

  if (action === 'idle') {
    return skin.idleFrame;
  }

  if (action === 'drag' && skin.dragFramePattern) {
    return fillPattern(skin.dragFramePattern, direction, normalizedFrame);
  }

  if (action === 'fall' && skin.fallFrame) {
    return skin.fallFrame;
  }

  if (action === 'land' && skin.landFramePattern) {
    return fillPattern(skin.landFramePattern, direction, normalizedFrame);
  }

  return skin.idleFrame;
}

export function getActionFramePath(action, direction, frameIndex) {
  return resolveSkinActionFrame(activeSkin, action, direction, frameIndex);
}

export function getFramePath(direction, frameIndex) {
  return getActionFramePath('walk', direction, frameIndex);
}
