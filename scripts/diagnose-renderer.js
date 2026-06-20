import { app, BrowserWindow } from 'electron';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPetWindowOptions } from '../src/window-options.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

app.whenReady().then(async () => {
  const window = new BrowserWindow(
    createPetWindowOptions(path.join(rootDir, 'src', 'preload.js'))
  );

  await window.loadFile(path.join(rootDir, 'src', 'renderer', 'index.html'));
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const diagnostics = await window.webContents.executeJavaScript(`
    (() => {
      const pet = document.querySelector('#pet');
      const stage = document.querySelector('#stage');
      const petRect = pet.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const petStyle = getComputedStyle(pet);
      return {
        petSrc: pet.src,
        naturalWidth: pet.naturalWidth,
        naturalHeight: pet.naturalHeight,
        complete: pet.complete,
        petRect: { x: petRect.x, y: petRect.y, width: petRect.width, height: petRect.height },
        stageRect: { x: stageRect.x, y: stageRect.y, width: stageRect.width, height: stageRect.height },
        transform: petStyle.transform,
        opacity: petStyle.opacity,
        display: petStyle.display,
        visibility: petStyle.visibility
      };
    })()
  `);

  const capture = await window.webContents.capturePage();
  const capturePath = path.join(rootDir, 'output', 'diagnostic_capture.png');
  await writeFile(capturePath, capture.toPNG());

  console.log(JSON.stringify({ diagnostics, capturePath }, null, 2));
  app.quit();
});
