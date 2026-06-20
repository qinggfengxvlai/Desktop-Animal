import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

test('miao2 skin includes idle and four walk frames per direction', () => {
  const skinRoot = path.join('generated-sprites', 'miao2');

  assert.equal(fs.existsSync(path.join(skinRoot, 'idle.png')), true);

  for (const direction of ['down', 'left', 'right', 'up']) {
    for (let frame = 1; frame <= 4; frame += 1) {
      assert.equal(
        fs.existsSync(path.join(skinRoot, direction, `${direction}_${frame}.png`)),
        true,
        `missing miao2 ${direction} frame ${frame}`
      );
    }
  }
});
