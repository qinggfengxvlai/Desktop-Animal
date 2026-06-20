import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

import { DIRECTIONS } from '../src/renderer/pet-motion.js';

test('generated walking assets exist for every direction', () => {
  for (const direction of DIRECTIONS) {
    for (let frame = 1; frame <= 4; frame += 1) {
      assert.equal(
        fs.existsSync(
          `generated-sprites/miao-flower/${direction}/${direction}_${frame}.png`
        ),
        true
      );
    }
  }
});
