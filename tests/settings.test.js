import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings
} from '../src/settings.js';

test('loadSettings returns defaults when settings file is missing', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-pet-settings-'));
  const settings = loadSettings(tempDir);

  assert.deepEqual(settings, DEFAULT_SETTINGS);
});

test('loadSettings merges persisted values with defaults', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-pet-settings-'));
  fs.writeFileSync(
    path.join(tempDir, 'settings.json'),
    JSON.stringify({ idleSeconds: 12, speedMultiplier: 1.5 }),
    'utf8'
  );

  const settings = loadSettings(tempDir);

  assert.equal(settings.idleSeconds, 12);
  assert.equal(settings.speedMultiplier, 1.5);
  assert.equal(settings.walkSeconds, DEFAULT_SETTINGS.walkSeconds);
});

test('saveSettings persists normalized settings', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-pet-settings-'));
  const settings = saveSettings(tempDir, { idleSeconds: 20, speedMultiplier: 0.5 });
  const written = JSON.parse(fs.readFileSync(path.join(tempDir, 'settings.json'), 'utf8'));

  assert.equal(settings.idleSeconds, 20);
  assert.equal(written.speedMultiplier, 0.5);
  assert.equal(written.walkSeconds, DEFAULT_SETTINGS.walkSeconds);
});

test('settings normalize reminders, pomodoro, and skin values', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-pet-settings-'));
  const settings = saveSettings(tempDir, {
    idleSpeechSeconds: -1,
    drinkReminderEnabled: false,
    drinkReminderMinutes: 9999,
    sedentaryReminderEnabled: false,
    sedentaryReminderMinutes: 0,
    pomodoroWorkMinutes: 500,
    pomodoroBreakMinutes: -4,
    skinId: 'missing'
  });

  assert.equal(settings.idleSpeechSeconds, 5);
  assert.equal(settings.drinkReminderEnabled, false);
  assert.equal(settings.drinkReminderMinutes, 720);
  assert.equal(settings.sedentaryReminderEnabled, false);
  assert.equal(settings.sedentaryReminderMinutes, 1);
  assert.equal(settings.pomodoroWorkMinutes, 180);
  assert.equal(settings.pomodoroBreakMinutes, 1);
  assert.equal(settings.skinId, DEFAULT_SETTINGS.skinId);
});

test('settings accept the miao2 skin', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-pet-settings-'));
  const settings = saveSettings(tempDir, { skinId: 'miao2' });

  assert.equal(settings.skinId, 'miao2');
});
