import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const mainSource = fs.readFileSync('src/main.js', 'utf8');
const iconPath = 'assets/icons/tray-paw.ico';

test('tray uses the dedicated open-source paw icon', () => {
  assert.match(
    mainSource,
    /path\.join\(\s*path\.dirname\(__dirname\),\s*'assets',\s*'icons',\s*'tray-paw\.ico'\s*\)/
  );
  const icon = fs.readFileSync(iconPath);
  assert.deepEqual([...icon.subarray(0, 4)], [0, 0, 1, 0]);
  assert.ok(icon.readUInt16LE(4) >= 8, 'ICO should contain at least eight sizes');
});
