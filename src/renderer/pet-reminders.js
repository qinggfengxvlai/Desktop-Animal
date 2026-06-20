const REMINDER_DEFINITIONS = {
  drink: {
    enabledKey: 'drinkReminderEnabled',
    minutesKey: 'drinkReminderMinutes',
    message: '喝点水吧，杯子也在等你'
  },
  sedentary: {
    enabledKey: 'sedentaryReminderEnabled',
    minutesKey: 'sedentaryReminderMinutes',
    message: '起来活动一下，肩颈会感谢你的'
  }
};

export function createReminderState(nowSeconds = 0) {
  return Object.fromEntries(
    Object.keys(REMINDER_DEFINITIONS).map((id) => [id, nowSeconds])
  );
}

export function resetReminder(reminderState, id, nowSeconds) {
  return {
    ...reminderState,
    [id]: nowSeconds
  };
}

export function collectDueReminders(reminderState, settings, nowSeconds) {
  const due = [];
  let nextState = reminderState;

  for (const [id, definition] of Object.entries(REMINDER_DEFINITIONS)) {
    if (!settings[definition.enabledKey]) {
      nextState = resetReminder(nextState, id, nowSeconds);
      continue;
    }

    const elapsedSeconds = nowSeconds - (nextState[id] ?? nowSeconds);
    const intervalSeconds = settings[definition.minutesKey] * 60;

    if (elapsedSeconds >= intervalSeconds) {
      due.push({ id, message: definition.message });
      nextState = resetReminder(nextState, id, nowSeconds);
    }
  }

  return {
    due,
    state: nextState
  };
}
