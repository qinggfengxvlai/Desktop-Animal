import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PET_SKINS } from '../src/renderer/pet-animator.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function toAssetPath(rendererPath) {
  return path.resolve(projectRoot, 'src/renderer', rendererPath);
}

function readPngSize(buffer) {
  assert.equal(buffer.toString('ascii', 1, 4), 'PNG', 'asset must be a PNG');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20)
  };
}

function configuredActionPaths(skin) {
  const paths = [skin.idleFrame];

  if (skin.dragFramePattern) {
    paths.push(...Array.from({ length: 5 }, (_, index) =>
      skin.dragFramePattern.replace('{frame}', String(index + 1))
    ));
  }
  if (skin.fallFrame) {
    paths.push(skin.fallFrame);
  }
  if (skin.landFramePattern) {
    paths.push(...Array.from({ length: 2 }, (_, index) =>
      skin.landFramePattern.replace('{frame}', String(index + 1))
    ));
  }

  return paths;
}

test('every configured skin ships normalized drag, fall, and landing assets', async () => {
  for (const skin of PET_SKINS) {
    for (const rendererPath of configuredActionPaths(skin)) {
      assert.ok(rendererPath, `${skin.id} is missing an action asset pattern`);
      const assetPath = toAssetPath(rendererPath);
      await access(assetPath);
      const size = readPngSize(await readFile(assetPath));
      assert.deepEqual(size, { width: 96, height: 96 }, `${assetPath} must be 96x96`);
    }
  }
});
