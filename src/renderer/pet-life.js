const MOODS = {
  happy: 'happy',
  calm: 'calm',
  focused: 'focused'
};

const DEFAULT_LIFE_STATE = {
  mood: MOODS.calm,
  affinity: 0,
  lastInteractionAt: 0,
  pomodoroState: 'idle'
};

const SPEECH_BY_MOOD = {
  happy: [
    '今天也很开心见到你',
    '贴贴成功，能量加一',
    '我会乖乖陪着你'
  ],
  calm: [
    '我在这里陪你',
    '记得喝水哦',
    '要不要休息一下'
  ],
  focused: [
    '专注时间开始啦',
    '慢慢来，也是在前进',
    '先完成眼前这一小步'
  ]
};

export function createPetLifeState() {
  return { ...DEFAULT_LIFE_STATE };
}

export function registerInteraction(lifeState, type, now = Date.now()) {
  const affinityDelta = type === 'drag' ? 1 : 2;
  const nextAffinity = Math.min(999, Math.max(0, lifeState.affinity + affinityDelta));

  return {
    ...lifeState,
    affinity: nextAffinity,
    lastInteractionAt: now,
    mood: nextAffinity >= 20 ? MOODS.happy : MOODS.calm
  };
}

export function setMood(lifeState, mood) {
  return {
    ...lifeState,
    mood: Object.values(MOODS).includes(mood) ? mood : lifeState.mood
  };
}

export function chooseSpeechLine(lifeState, randomValue = Math.random()) {
  const lines = SPEECH_BY_MOOD[lifeState.mood] || SPEECH_BY_MOOD.calm;
  const index = Math.min(lines.length - 1, Math.floor(randomValue * lines.length));
  return lines[index];
}

export function createPomodoroState() {
  return {
    mode: 'idle',
    remainingSeconds: 0,
    completedWorkSessions: 0
  };
}

export function startPomodoro(settings) {
  return {
    mode: 'work',
    remainingSeconds: Math.round(settings.pomodoroWorkMinutes * 60),
    completedWorkSessions: 0
  };
}

export function pausePomodoro(pomodoroState) {
  if (pomodoroState.mode === 'idle') {
    return pomodoroState;
  }

  if (pomodoroState.mode === 'paused') {
    return {
      ...pomodoroState,
      mode: pomodoroState.pausedFrom || 'work',
      pausedFrom: undefined
    };
  }

  return {
    ...pomodoroState,
    mode: 'paused',
    pausedFrom: pomodoroState.mode
  };
}

export function resetPomodoro() {
  return createPomodoroState();
}

export function updatePomodoro(pomodoroState, deltaSeconds, settings) {
  if (!['work', 'break'].includes(pomodoroState.mode)) {
    return { state: pomodoroState, completedMode: null };
  }

  const remainingSeconds = Math.max(0, pomodoroState.remainingSeconds - deltaSeconds);
  if (remainingSeconds > 0) {
    return {
      state: {
        ...pomodoroState,
        remainingSeconds
      },
      completedMode: null
    };
  }

  if (pomodoroState.mode === 'work') {
    return {
      state: {
        mode: 'break',
        remainingSeconds: Math.round(settings.pomodoroBreakMinutes * 60),
        completedWorkSessions: pomodoroState.completedWorkSessions + 1
      },
      completedMode: 'work'
    };
  }

  return {
    state: {
      mode: 'work',
      remainingSeconds: Math.round(settings.pomodoroWorkMinutes * 60),
      completedWorkSessions: pomodoroState.completedWorkSessions
    },
    completedMode: 'break'
  };
}
