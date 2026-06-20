import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

test('idle animation assets exist', () => {
  assert.equal(fs.existsSync('淼1.png'), true);
});
