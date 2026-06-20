const form = document.querySelector('#settings-form');
const statusElement = document.querySelector('#save-status');
const submitButton = form.querySelector('button[type="submit"]');
let currentSettings = {};

function fillForm(settings = {}) {
  currentSettings = { ...currentSettings, ...settings };
  for (const [key, value] of Object.entries(currentSettings)) {
    const input = form.elements.namedItem(key);
    if (!input) continue;
    if (input.type === 'checkbox') input.checked = Boolean(value);
    else input.value = value;
  }
}

function readForm() {
  const data = new FormData(form);
  return {
    idleSeconds: Number(data.get('idleSeconds')),
    walkSeconds: Number(data.get('walkSeconds')),
    directionChangeSeconds: Number(data.get('directionChangeSeconds')),
    speedMultiplier: Number(data.get('speedMultiplier')),
    idleSpeechSeconds: Number(data.get('idleSpeechSeconds')),
    drinkReminderEnabled: data.has('drinkReminderEnabled'),
    drinkReminderMinutes: Number(data.get('drinkReminderMinutes')),
    sedentaryReminderEnabled: data.has('sedentaryReminderEnabled'),
    sedentaryReminderMinutes: Number(data.get('sedentaryReminderMinutes')),
    pomodoroWorkMinutes: Number(data.get('pomodoroWorkMinutes')),
    pomodoroBreakMinutes: Number(data.get('pomodoroBreakMinutes')),
    skinId: currentSettings.skinId
  };
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  statusElement.textContent = '正在保存...';
  try {
    fillForm(await window.desktopPet.saveSettings(readForm()));
    statusElement.textContent = '设置已保存并生效';
  } catch {
    statusElement.textContent = '保存失败，请重试';
  } finally {
    submitButton.disabled = false;
  }
});

async function init() {
  fillForm(await window.desktopPet.getSettings());
  window.desktopPet.onSettingsChanged(fillForm);
}

init();
