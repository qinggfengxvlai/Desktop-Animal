import {
  getActionFramePath,
  getFrameCountForAction,
  getNextSkinId,
  setActiveSkin
} from './pet-animator.js';
import {
  IDLE_BEFORE_WALK_SECONDS,
  WALK_DIRECTION_CHANGE_SECONDS,
  WALK_DURATION_SECONDS,
  WALK_FRAME_SECONDS,
  WALK_SPEED
} from './pet-config.js';
import {
  createPetBehaviorState,
  resetToIdle,
  updatePetBehavior
} from './pet-behavior.js';
import {
  chooseNextDirection,
  directionToVelocity
} from './pet-motion.js';
import {
  chooseSpeechLine,
  createPetLifeState,
  createPomodoroState,
  pausePomodoro,
  registerInteraction,
  resetPomodoro,
  setMood,
  startPomodoro,
  updatePomodoro
} from './pet-life.js';
import {
  collectDueReminders,
  createReminderState
} from './pet-reminders.js';
import {
  createDragMotion,
  releaseDragMotion,
  resolveFallingEdge,
  stepFallingMotion,
  updateDragMotion
} from './pet-drag-motion.js';

const petElement = document.querySelector('#pet');
const stageElement = document.querySelector('#stage');
const speechBubbleElement = document.querySelector('#speech-bubble');
const LAND_FRAME_SECONDS = 0.09;

const DEFAULT_SETTINGS = {
  idleSeconds: IDLE_BEFORE_WALK_SECONDS,
  walkSeconds: WALK_DURATION_SECONDS,
  directionChangeSeconds: WALK_DIRECTION_CHANGE_SECONDS,
  speedMultiplier: 1,
  idleSpeechSeconds: 45,
  drinkReminderEnabled: true,
  drinkReminderMinutes: 60,
  sedentaryReminderEnabled: true,
  sedentaryReminderMinutes: 45,
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
  skinId: 'default'
};

const state = {
  x: 120,
  y: 120,
  action: 'idle',
  direction: 'down',
  ...createPetBehaviorState(),
  speed: WALK_SPEED,
  frameIndex: 0,
  frameTimer: 0,
  dragging: false,
  dragRotation: 0,
  paused: false,
  idleSpeechElapsed: 0
};

let currentSettings = { ...DEFAULT_SETTINGS };
let lifeState = createPetLifeState();
let reminderState = createReminderState(performance.now() / 1000);
let pomodoroState = createPomodoroState();
let lastTimestamp = performance.now();
let lastDiagnosticAction = state.action;
let dragMotion = null;
let fallingMotion = null;
let speechBubbleTimer = null;
let suppressNextClick = false;

function diagnose(message, details = {}) {
  const desktopPet = window.desktopPet;

  if (desktopPet?.diagnose) {
    desktopPet.diagnose(message, details);
  }
}

function getBehaviorTiming() {
  return {
    idleSeconds: currentSettings.idleSeconds,
    walkSeconds: currentSettings.walkSeconds,
    directionChangeSeconds: currentSettings.directionChangeSeconds
  };
}

function getBounds() {
  const stageRect = stageElement.getBoundingClientRect();
  const petRect = petElement.getBoundingClientRect();

  return {
    width: stageRect.width,
    height: stageRect.height,
    petWidth: petRect.width || 156,
    petHeight: petRect.height || 156
  };
}

function centerPet() {
  const bounds = getBounds();

  state.x = (bounds.width - bounds.petWidth) / 2;
  state.y = (bounds.height - bounds.petHeight) / 2;
}

function renderPet() {
  for (const action of ['idle', 'walk', 'drag', 'fall', 'land']) {
    petElement.classList.toggle(`action-${action}`, state.action === action);
  }
  centerPet();
  petElement.src = getActionFramePath(state.action, state.direction, state.frameIndex);
  petElement.style.transform = `translate(${state.x}px, ${state.y}px) rotate(${state.dragRotation}deg)`;
  petElement.classList.toggle('dragging', state.dragging);
}

function handleMissingPetFrame() {
  const fallback = getActionFramePath('idle', 'down', 0);

  if (petElement.getAttribute('src') !== fallback) {
    diagnose('missing-animation-frame', {
      action: state.action,
      failedSource: petElement.getAttribute('src'),
      fallback
    });
    petElement.src = fallback;
  }
}

function hideSpeechBubble() {
  speechBubbleElement.classList.remove('visible');
}

function showSpeechBubble(message = chooseSpeechLine(lifeState)) {
  speechBubbleElement.textContent = message;
  speechBubbleElement.classList.add('visible');

  if (speechBubbleTimer) {
    clearTimeout(speechBubbleTimer);
  }

  speechBubbleTimer = setTimeout(hideSpeechBubble, 3000);
}

function applySettings(settings = {}) {
  currentSettings = {
    ...currentSettings,
    ...settings
  };
  state.speed = WALK_SPEED * Number(currentSettings.speedMultiplier || 1);
  setActiveSkin(currentSettings.skinId);
}

async function persistSettings(partialSettings) {
  const nextSettings = {
    ...currentSettings,
    ...partialSettings
  };

  if (window.desktopPet?.saveSettings) {
    applySettings(await window.desktopPet.saveSettings(nextSettings));
    return;
  }

  applySettings(nextSettings);
}

function updateAnimation(deltaSeconds) {
  if (state.action === 'drag' || state.action === 'fall') {
    return;
  }

  state.frameTimer += deltaSeconds;

  const frameSeconds = state.action === 'land' ? LAND_FRAME_SECONDS : WALK_FRAME_SECONDS;

  if (state.frameTimer >= frameSeconds) {
    if (state.action === 'land' && state.frameIndex + 1 >= getFrameCountForAction('land')) {
      setIdle();
      return;
    }

    state.frameIndex = (state.frameIndex + 1) % getFrameCountForAction(state.action);
    state.frameTimer = 0;
  }
}

function startWalking(direction = chooseNextDirection('down')) {
  Object.assign(state, {
    action: 'walk',
    direction,
    elapsedInAction: 0,
    elapsedSinceDirectionChange: 0,
    frameIndex: 0,
    frameTimer: 0,
    idleSpeechElapsed: 0
  });
}

function setIdle() {
  Object.assign(state, resetToIdle(state), {
    frameIndex: 0,
    frameTimer: 0,
    dragRotation: 0,
    idleSpeechElapsed: 0
  });
  fallingMotion = null;
}

function startLanding() {
  fallingMotion = null;
  Object.assign(state, {
    action: 'land',
    frameIndex: 0,
    frameTimer: 0,
    dragRotation: 0
  });
}

function reverseDirectionForEdge(edge) {
  if (edge?.horizontal) {
    state.direction = state.direction === 'left' ? 'right' : 'left';
  }

  if (edge?.vertical) {
    state.direction = state.direction === 'up' ? 'down' : 'up';
  }

  state.elapsedSinceDirectionChange = 0;
}

function updateIdleSpeech(deltaSeconds) {
  if (state.action !== 'idle' || state.dragging) {
    state.idleSpeechElapsed = 0;
    return;
  }

  state.idleSpeechElapsed += deltaSeconds;

  if (state.idleSpeechElapsed >= currentSettings.idleSpeechSeconds) {
    showSpeechBubble();
    state.idleSpeechElapsed = 0;
  }
}

function updateReminders(nowSeconds) {
  const result = collectDueReminders(reminderState, currentSettings, nowSeconds);
  reminderState = result.state;

  for (const reminder of result.due) {
    lifeState = registerInteraction(lifeState, 'reminder');
    showSpeechBubble(reminder.message);
  }
}

function updatePomodoroTimer(deltaSeconds) {
  const result = updatePomodoro(pomodoroState, deltaSeconds, currentSettings);
  pomodoroState = result.state;

  if (result.completedMode === 'work') {
    lifeState = setMood(lifeState, 'happy');
    showSpeechBubble('番茄钟完成，休息一下吧');
  }

  if (result.completedMode === 'break') {
    lifeState = setMood(lifeState, 'focused');
    showSpeechBubble('休息结束，继续加油');
  }
}

async function handleMenuCommand(command) {
  switch (command?.type) {
    case 'toggle-pause':
      state.paused = !state.paused;
      if (state.paused) {
        setIdle();
      }
      break;
    case 'toggle-action':
      state.paused = false;
      if (state.action === 'walk') {
        setIdle();
      } else {
        startWalking();
      }
      break;
    case 'set-speed':
      await persistSettings({ speedMultiplier: Number(command.multiplier || 1) });
      showSpeechBubble('速度已调整');
      break;
    case 'toggle-reminder': {
      const key = command.reminder === 'drink'
        ? 'drinkReminderEnabled'
        : 'sedentaryReminderEnabled';
      await persistSettings({ [key]: !currentSettings[key] });
      showSpeechBubble('提醒状态已更新');
      break;
    }
    case 'pomodoro-start':
      pomodoroState = startPomodoro(currentSettings);
      lifeState = setMood(lifeState, 'focused');
      showSpeechBubble('番茄钟开始');
      break;
    case 'pomodoro-pause':
      pomodoroState = pausePomodoro(pomodoroState);
      showSpeechBubble('番茄钟状态已更新');
      break;
    case 'pomodoro-reset':
      pomodoroState = resetPomodoro();
      showSpeechBubble('番茄钟已重置');
      break;
    case 'cycle-skin': {
      const skinId = getNextSkinId(currentSettings.skinId);
      await persistSettings({ skinId });
      showSpeechBubble('皮肤已切换');
      break;
    }
    default:
      return;
  }

  renderPet();
}

function tick(timestamp) {
  const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  if (state.dragging && dragMotion) {
    const settledDrag = updateDragMotion(
      dragMotion,
      { x: dragMotion.lastX, y: dragMotion.lastY },
      timestamp
    );
    dragMotion = settledDrag.motion;
    state.frameIndex = settledDrag.poseIndex;
    state.dragRotation = settledDrag.rotation;
  }

  if (!state.paused && (state.action === 'idle' || state.action === 'walk')) {
    Object.assign(state, updatePetBehavior(state, deltaSeconds, getBehaviorTiming()));
  }

  if (state.action !== lastDiagnosticAction) {
    diagnose('action-change', {
      action: state.action,
      direction: state.direction,
      hasDesktopPet: Boolean(window.desktopPet)
    });
    lastDiagnosticAction = state.action;
  }

  if (!state.paused && state.action === 'walk') {
    const velocity = directionToVelocity(state.direction, state.speed);
    const desktopPet = window.desktopPet;

    if (desktopPet) {
      desktopPet.moveBy({
        x: velocity.x * deltaSeconds,
        y: velocity.y * deltaSeconds
      });
    }
  }

  if (!state.paused && state.action === 'fall' && fallingMotion) {
    const fallStep = stepFallingMotion(fallingMotion, deltaSeconds);
    fallingMotion = fallStep.motion;
    window.desktopPet?.moveBy(fallStep.delta);
    if (fallStep.landed) {
      startLanding();
    }
  }

  updateAnimation(deltaSeconds);
  updateIdleSpeech(deltaSeconds);
  updateReminders(timestamp / 1000);
  updatePomodoroTimer(deltaSeconds);
  renderPet();
  requestAnimationFrame(tick);
}

function startDrag(event) {
  if (event.button !== 0) {
    return;
  }

  event.preventDefault();
  state.dragging = true;
  dragMotion = createDragMotion({
    x: event.screenX,
    y: event.screenY
  }, event.timeStamp);
  fallingMotion = null;
  petElement.setPointerCapture?.(event.pointerId);
  Object.assign(state, {
    action: 'drag',
    frameIndex: 2,
    frameTimer: 0,
    dragRotation: 0
  });
  showSpeechBubble('抱起来啦');
  renderPet();
}

function moveDrag(event) {
  event.preventDefault();

  if (!state.dragging || !dragMotion) {
    return;
  }

  const nextPosition = {
    x: event.screenX,
    y: event.screenY
  };
  const dragStep = updateDragMotion(dragMotion, nextPosition, event.timeStamp);
  dragMotion = dragStep.motion;
  const desktopPet = window.desktopPet;

  if (desktopPet) {
    desktopPet.dragWindowBy(dragStep.delta);
  }

  if (
    Math.abs(dragStep.delta.x) > 1 ||
    Math.abs(dragStep.delta.y) > 1
  ) {
    suppressNextClick = true;
  }

  state.frameIndex = dragStep.poseIndex;
  state.dragRotation = dragStep.rotation;
  renderPet();
}

function endDrag(event) {
  if (!state.dragging) {
    return;
  }

  state.dragging = false;
  fallingMotion = releaseDragMotion(dragMotion || { velocityX: 0, velocityY: 0 });
  dragMotion = null;
  Object.assign(state, {
    action: 'fall',
    frameIndex: 0,
    frameTimer: 0,
    dragRotation: 0
  });
  lifeState = registerInteraction(lifeState, 'drag');
  petElement.releasePointerCapture?.(event.pointerId);
  showSpeechBubble('放好啦');
  renderPet();
}

function openContextMenu(event) {
  event.preventDefault();
  event.stopPropagation();
  const desktopPet = window.desktopPet;

  if (desktopPet) {
    desktopPet.openContextMenu();
  }
}

function handlePetClick(event) {
  if (suppressNextClick) {
    suppressNextClick = false;
    return;
  }

  event.preventDefault();
  lifeState = registerInteraction(lifeState, 'click');
  showSpeechBubble();
}

async function init() {
  renderPet();
  const desktopPet = window.desktopPet;

  if (desktopPet?.getSettings) {
    applySettings(await desktopPet.getSettings());
    renderPet();
  }

  diagnose('init', {
    hasDesktopPet: Boolean(window.desktopPet),
    idleSeconds: currentSettings.idleSeconds,
    walkSeconds: currentSettings.walkSeconds
  });

  petElement.addEventListener('pointerdown', startDrag);
  petElement.addEventListener('error', handleMissingPetFrame);
  petElement.addEventListener('pointermove', moveDrag);
  petElement.addEventListener('pointerup', endDrag);
  petElement.addEventListener('pointercancel', endDrag);
  petElement.addEventListener('contextmenu', openContextMenu);
  petElement.addEventListener('click', handlePetClick);

  if (desktopPet) {
    desktopPet.onMenuCommand(handleMenuCommand);
    desktopPet.onSettingsChanged(applySettings);

    desktopPet.onDragged(() => {
      setIdle();
      renderPet();
    });

    desktopPet.onEdgeHit((edge) => {
      if (state.action === 'fall' && fallingMotion) {
        const result = resolveFallingEdge(fallingMotion, edge);
        fallingMotion = result.motion;
        if (result.landed) {
          startLanding();
        }
        renderPet();
        return;
      }

      reverseDirectionForEdge(edge);
      renderPet();
    });
  }

  requestAnimationFrame(tick);
}

init();
