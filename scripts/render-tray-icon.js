import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require('sharp');

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const svgPath = path.join(rootDir, 'assets', 'icons', 'tray-paw.svg');
const pngPath = path.join(rootDir, 'assets', 'icons', 'tray-paw-256.png');

await sharp(svgPath, { density: 96 })
  .resize(256, 256, { fit: 'contain' })
  .png()
  .toFile(pngPath);
