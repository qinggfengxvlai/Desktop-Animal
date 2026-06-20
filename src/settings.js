import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_SETTINGS = {
  idleSeconds: 5,
  walkSeconds: 180,
  directionChangeSeconds: 8,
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

const SETTING_LIMITS = {
  idleSeconds: { min: 1, max: 3600 },
  walkSeconds: { min: 1, max: 3600 },
  directionChangeSeconds: { min: 1, max: 600 },
  speedMultiplier: { min: 0.25, max: 3 },
  idleSpeechSeconds: { min: 5, max: 3600 },
  drinkReminderMinutes: { min: 1, max: 720 },
  sedentaryReminderMinutes: { min: 1, max: 720 },
  pomodoroWorkMinutes: { min: 1, max: 180 },
  pomodoroBreakMinutes: { min: 1, max: 60 }
};

const AVAILABLE_SKINS = new Set(['default', 'miao2']);

function getSettingsPath(settingsDir) {
  return path.join(settingsDir, 'settings.json');
}

function normalizeNumber(value, fallback, limits) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(Math.max(number, limits.min), limits.max);
}

function normalizeBoolean(value, fallback) {
  if (typeof value === 'boolean') {
    return value;
  }

  return fallback;
}

function normalizeSkinId(value) {
  if (AVAILABLE_SKINS.has(value)) {
    return value;
  }

  return DEFAULT_SETTINGS.skinId;
}

export function normalizeSettings(settings = {}) {
  return {
    idleSeconds: normalizeNumber(
      settings.idleSeconds,
      DEFAULT_SETTINGS.idleSeconds,
      SETTING_LIMITS.idleSeconds
    ),
    walkSeconds: normalizeNumber(
      settings.walkSeconds,
      DEFAULT_SETTINGS.walkSeconds,
      SETTING_LIMITS.walkSeconds
    ),
    directionChangeSeconds: normalizeNumber(
      settings.directionChangeSeconds,
      DEFAULT_SETTINGS.directionChangeSeconds,
      SETTING_LIMITS.directionChangeSeconds
    ),
    speedMultiplier: normalizeNumber(
      settings.speedMultiplier,
      DEFAULT_SETTINGS.speedMultiplier,
      SETTING_LIMITS.speedMultiplier
    ),
    idleSpeechSeconds: normalizeNumber(
      settings.idleSpeechSeconds,
      DEFAULT_SETTINGS.idleSpeechSeconds,
      SETTING_LIMITS.idleSpeechSeconds
    ),
    drinkReminderEnabled: normalizeBoolean(
      settings.drinkReminderEnabled,
      DEFAULT_SETTINGS.drinkReminderEnabled
    ),
    drinkReminderMinutes: normalizeNumber(
      settings.drinkReminderMinutes,
      DEFAULT_SETTINGS.drinkReminderMinutes,
      SETTING_LIMITS.drinkReminderMinutes
    ),
    sedentaryReminderEnabled: normalizeBoolean(
      settings.sedentaryReminderEnabled,
      DEFAULT_SETTINGS.sedentaryReminderEnabled
    ),
    sedentaryReminderMinutes: normalizeNumber(
      settings.sedentaryReminderMinutes,
      DEFAULT_SETTINGS.sedentaryReminderMinutes,
      SETTING_LIMITS.sedentaryReminderMinutes
    ),
    pomodoroWorkMinutes: normalizeNumber(
      settings.pomodoroWorkMinutes,
      DEFAULT_SETTINGS.pomodoroWorkMinutes,
      SETTING_LIMITS.pomodoroWorkMinutes
    ),
    pomodoroBreakMinutes: normalizeNumber(
      settings.pomodoroBreakMinutes,
      DEFAULT_SETTINGS.pomodoroBreakMinutes,
      SETTING_LIMITS.pomodoroBreakMinutes
    ),
    skinId: normalizeSkinId(settings.skinId)
  };
}

export function loadSettings(settingsDir) {
  const settingsPath = getSettingsPath(settingsDir);

  if (!fs.existsSync(settingsPath)) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const savedSettings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
    return normalizeSettings({ ...DEFAULT_SETTINGS, ...savedSettings });
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settingsDir, settings) {
  const normalizedSettings = normalizeSettings({ ...DEFAULT_SETTINGS, ...settings });
  fs.mkdirSync(settingsDir, { recursive: true });
  fs.writeFileSync(
    getSettingsPath(settingsDir),
    `${JSON.stringify(normalizedSettings, null, 2)}\n`,
    'utf8'
  );
  return normalizedSettings;
}
