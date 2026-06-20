import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const styles = fs.readFileSync('src/renderer/styles.css', 'utf8');

test('pet image keeps pointer events for custom drag and context menu', () => {
  assert.doesNotMatch(styles, /#stage\s*\{[^}]*-webkit-app-region:\s*drag;/s);
  assert.doesNotMatch(styles, /#pet\s*\{[^}]*-webkit-app-region:\s*drag;/s);
  assert.match(styles, /#stage\s*\{[^}]*-webkit-app-region:\s*no-drag;/s);
  assert.match(styles, /#pet\s*\{[^}]*-webkit-app-region:\s*no-drag;/s);
});

test('idle pet is rendered larger than walking pet', () => {
  assert.match(styles, /--pet-walk-size:\s*156px;/);
  assert.match(styles, /--pet-idle-size:\s*180px;/);
  assert.match(styles, /#pet\.action-walk\s*\{[^}]*width:\s*var\(--pet-walk-size\);/s);
  assert.match(styles, /#pet\.action-idle\s*\{[^}]*width:\s*var\(--pet-idle-size\);/s);
});

test('drag, fall, and landing share a stable action canvas and collar pivot', () => {
  assert.match(styles, /--pet-action-size:\s*180px;/);
  assert.match(styles, /#pet\.action-drag,[\s\S]*#pet\.action-land\s*\{[^}]*width:\s*var\(--pet-action-size\);/s);
  assert.match(styles, /transform-origin:\s*50% 40%;/);
});
