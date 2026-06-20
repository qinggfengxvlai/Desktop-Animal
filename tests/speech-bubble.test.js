import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const html = fs.readFileSync('src/renderer/index.html', 'utf8');
const styles = fs.readFileSync('src/renderer/styles.css', 'utf8');
const controllerSource = fs.readFileSync('src/renderer/pet-controller.js', 'utf8');

test('renderer includes a speech bubble element', () => {
  assert.match(html, /id="speech-bubble"/);
  assert.match(html, /aria-live="polite"/);
});

test('speech bubble has visible and hidden states', () => {
  assert.match(styles, /#speech-bubble\s*\{/);
  assert.match(styles, /#speech-bubble\.visible\s*\{/);
  assert.match(styles, /pointer-events:\s*none;/);
});

test('pet click shows a timed random speech bubble', () => {
  assert.match(controllerSource, /chooseSpeechLine/);
  assert.match(controllerSource, /showSpeechBubble/);
  assert.match(controllerSource, /hideSpeechBubble/);
  assert.match(controllerSource, /speechBubbleElement\.textContent/);
  assert.match(controllerSource, /setTimeout/);
  assert.match(controllerSource, /click/);
});

test('idle speech is configurable and only runs while idle', () => {
  assert.match(controllerSource, /idleSpeechSeconds/);
  assert.match(controllerSource, /updateIdleSpeech/);
  assert.match(controllerSource, /state\.action !== 'idle'/);
  assert.match(controllerSource, /state\.dragging/);
});
