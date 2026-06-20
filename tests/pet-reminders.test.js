import test from 'node:test';
import assert from 'node:assert/strict';

import {
  collectDueReminders,
  createReminderState
} from '../src/renderer/pet-reminders.js';

test('reminders trigger after configured intervals', () => {
  const state = createReminderState(0);
  const settings = {
    drinkReminderEnabled: true,
    drinkReminderMinutes: 1,
    sedentaryReminderEnabled: true,
    sedentaryReminderMinutes: 2
  };

  const first = collectDueReminders(state, settings, 61);
  assert.deepEqual(first.due.map((reminder) => reminder.id), ['drink']);

  const second = collectDueReminders(first.state, settings, 121);
  assert.deepEqual(second.due.map((reminder) => reminder.id), ['drink', 'sedentary']);
});

test('disabled reminders reset without triggering', () => {
  const state = createReminderState(0);
  const settings = {
    drinkReminderEnabled: false,
    drinkReminderMinutes: 1,
    sedentaryReminderEnabled: false,
    sedentaryReminderMinutes: 1
  };

  const result = collectDueReminders(state, settings, 3600);

  assert.deepEqual(result.due, []);
  assert.equal(result.state.drink, 3600);
  assert.equal(result.state.sedentary, 3600);
});
