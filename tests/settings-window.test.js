import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const mainSource = fs.readFileSync('src/main.js', 'utf8');
const petHtml = fs.readFileSync('src/renderer/index.html', 'utf8');
const petController = fs.readFileSync('src/renderer/pet-controller.js', 'utf8');

test('settings open in one independent BrowserWindow', () => {
  assert.match(mainSource, /let settingsWindow\s*=\s*null/);
  assert.match(mainSource, /function openSettingsWindow\(\)/);
  assert.match(mainSource, /settingsWindow\.loadFile\(path\.join\(__dirname, 'renderer', 'settings\.html'\)\)/);
  assert.match(mainSource, /settingsWindow\.focus\(\)/);
  assert.match(mainSource, /settingsWindow\.on\('closed'/);
});

test('pet renderer contains no embedded settings form', () => {
  assert.doesNotMatch(petHtml, /settings-panel|settings-form/);
  assert.doesNotMatch(petController, /settingsPanelElement|settingsFormElement|openSettingsPanel/);
});

test('settings have a dedicated renderer and synchronize back to the pet', () => {
  const html = fs.readFileSync('src/renderer/settings.html', 'utf8');
  const controller = fs.readFileSync('src/renderer/settings-controller.js', 'utf8');
  assert.match(html, /id="settings-form"/);
  assert.match(html, /settings-controller\.js/);
  assert.match(controller, /desktopPet\.getSettings/);
  assert.match(controller, /desktopPet\.saveSettings/);
  assert.match(mainSource, /desktop-pet:settings-changed/);
  assert.match(petController, /desktopPet\.onSettingsChanged\(applySettings\)/);
});
