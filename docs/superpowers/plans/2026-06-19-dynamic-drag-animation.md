# Dynamic Drag Animation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add velocity-responsive dragging, inertial falling, and soft landing animations that work for every registered desktop-pet skin.

**Architecture:** Keep drag physics in a DOM-free `pet-drag-motion.js` module, keep skin-specific paths in `pet-animator.js`, and let `pet-controller.js` coordinate pointer events and the existing Electron movement IPC. Every skin uses the same optional action contract; skins without drag assets fall back to their own idle image.

**Tech Stack:** Electron 42, browser ES modules, Node.js built-in test runner, RGBA PNG sprite assets, `generate2dsprite`, CSS transforms.

**Repository note:** This workspace currently has no `.git` directory. Each commit step below conditionally commits if Git is initialized; otherwise it prints a deliberate skip message without changing files.

---

## File Map

- Create `src/renderer/pet-drag-motion.js`: pure drag velocity, pose selection, release limits, gravity, and collision decisions.
- Create `tests/pet-drag-motion.test.js`: behavioral tests for every pure function.
- Modify `src/renderer/pet-animator.js`: optional drag/fall/land paths and action counts.
- Modify `tests/pet-animator.test.js`: path resolution and old-skin fallback tests.
- Modify `src/renderer/pet-controller.js`: drag, fall, and landing state orchestration.
- Modify `src/renderer/styles.css`: action sizing and collar transform origin.
- Modify `tests/pet-controller.test.js`: controller wiring and fallback assertions.
- Create `tests/skin-action-assets.test.js`: dynamically validate action assets for every configured skin.
- Create `scripts/validate-skin-action-assets.js`: reusable PNG dimension, alpha, and file-contract validator.
- Create or replace assets under `generated-sprites/miao-flower/{drag,fall,land}` and `generated-sprites/miao2/{drag,fall,land}`.
- Modify `docs/feature-design.md`: keep implementation status and resource contract aligned with delivered behavior.

---

### Task 1: Pure Drag Motion Model

**Files:**
- Create: `tests/pet-drag-motion.test.js`
- Create: `src/renderer/pet-drag-motion.js`

- [ ] **Step 1: Write failing pose-selection and rotation tests**

Create `tests/pet-drag-motion.test.js` with these initial tests:

```js
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DRAG_MAX_ROTATION_DEGREES,
  getDragPoseIndex,
  getDragRotation
} from '../src/renderer/pet-drag-motion.js';

test('drag pose follows the body lag direction across five velocity bands', () => {
  assert.equal(getDragPoseIndex(700), 0);
  assert.equal(getDragPoseIndex(200), 1);
  assert.equal(getDragPoseIndex(0), 2);
  assert.equal(getDragPoseIndex(-200), 3);
  assert.equal(getDragPoseIndex(-700), 4);
});

test('drag rotation is continuous and limited to eleven degrees', () => {
  assert.equal(getDragRotation(0), 0);
  assert.equal(getDragRotation(700), DRAG_MAX_ROTATION_DEGREES);
  assert.equal(getDragRotation(-700), -DRAG_MAX_ROTATION_DEGREES);
  assert.equal(getDragRotation(5000), DRAG_MAX_ROTATION_DEGREES);
});
```

- [ ] **Step 2: Run the tests and verify RED**

Run:

```powershell
node --test tests/pet-drag-motion.test.js
```

Expected: FAIL because `src/renderer/pet-drag-motion.js` does not exist.

- [ ] **Step 3: Implement velocity bands and rotation limits**

Create `src/renderer/pet-drag-motion.js` with:

```js
export const DRAG_MAX_ROTATION_DEGREES = 11;
export const DRAG_NEAR_SPEED = 150;
export const DRAG_FAR_SPEED = 500;

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function getDragPoseIndex(velocityX) {
  if (velocityX >= DRAG_FAR_SPEED) return 0;
  if (velocityX >= DRAG_NEAR_SPEED) return 1;
  if (velocityX <= -DRAG_FAR_SPEED) return 4;
  if (velocityX <= -DRAG_NEAR_SPEED) return 3;
  return 2;
}

export function getDragRotation(velocityX) {
  return clamp(
    (Number(velocityX) / 700) * DRAG_MAX_ROTATION_DEGREES,
    -DRAG_MAX_ROTATION_DEGREES,
    DRAG_MAX_ROTATION_DEGREES
  );
}
```

- [ ] **Step 4: Run the tests and verify GREEN**

Run `node --test tests/pet-drag-motion.test.js`.

Expected: 2 tests pass.

- [ ] **Step 5: Add failing velocity smoothing and release tests**

Append tests that exercise real state transitions:

```js
import {
  createDragMotion,
  releaseDragMotion,
  updateDragMotion
} from '../src/renderer/pet-drag-motion.js';

test('drag motion smooths pointer velocity and reports window delta', () => {
  const initial = createDragMotion({ x: 100, y: 100 }, 1000);
  const result = updateDragMotion(initial, { x: 120, y: 110 }, 1020);

  assert.deepEqual(result.delta, { x: 20, y: 10 });
  assert.equal(result.motion.velocityX, 250);
  assert.equal(result.motion.velocityY, 125);
  assert.equal(result.poseIndex, 1);
});

test('release velocity is limited before falling begins', () => {
  const released = releaseDragMotion({ velocityX: 4000, velocityY: -2000 });

  assert.deepEqual(released, { velocityX: 700, velocityY: -500 });
});
```

- [ ] **Step 6: Verify the new tests fail for missing exports**

Run `node --test tests/pet-drag-motion.test.js`.

Expected: FAIL because `createDragMotion`, `updateDragMotion`, and `releaseDragMotion` are not exported.

- [ ] **Step 7: Implement smoothing and release limits**

Add:

```js
const VELOCITY_SMOOTHING = 0.25;
const RELEASE_MAX_X = 700;
const RELEASE_MIN_Y = -500;
const RELEASE_MAX_Y = 500;

export function createDragMotion(point, timestamp) {
  return {
    lastX: Number(point.x),
    lastY: Number(point.y),
    lastTimestamp: Number(timestamp),
    velocityX: 0,
    velocityY: 0
  };
}

export function updateDragMotion(motion, point, timestamp) {
  const delta = {
    x: Number(point.x) - motion.lastX,
    y: Number(point.y) - motion.lastY
  };
  const elapsedSeconds = Math.max((Number(timestamp) - motion.lastTimestamp) / 1000, 0.001);
  const instantX = delta.x / elapsedSeconds;
  const instantY = delta.y / elapsedSeconds;
  const velocityX = motion.velocityX + (instantX - motion.velocityX) * VELOCITY_SMOOTHING;
  const velocityY = motion.velocityY + (instantY - motion.velocityY) * VELOCITY_SMOOTHING;
  const nextMotion = {
    lastX: Number(point.x),
    lastY: Number(point.y),
    lastTimestamp: Number(timestamp),
    velocityX,
    velocityY
  };

  return {
    motion: nextMotion,
    delta,
    poseIndex: getDragPoseIndex(velocityX),
    rotation: getDragRotation(velocityX)
  };
}

export function releaseDragMotion(motion) {
  return {
    velocityX: clamp(Number(motion.velocityX || 0), -RELEASE_MAX_X, RELEASE_MAX_X),
    velocityY: clamp(Number(motion.velocityY || 0), RELEASE_MIN_Y, RELEASE_MAX_Y)
  };
}
```

- [ ] **Step 8: Add failing gravity and collision tests**

Append:

```js
import {
  resolveFallingEdge,
  stepFallingMotion
} from '../src/renderer/pet-drag-motion.js';

test('falling applies gravity and caps downward speed', () => {
  const first = stepFallingMotion({ velocityX: 100, velocityY: 0 }, 0.1);
  assert.deepEqual(first.delta, { x: 10, y: 16 });
  assert.deepEqual(first.motion, { velocityX: 100, velocityY: 160 });

  const capped = stepFallingMotion({ velocityX: 0, velocityY: 890 }, 0.1);
  assert.equal(capped.motion.velocityY, 900);
});

test('only a downward vertical collision lands the pet', () => {
  assert.deepEqual(
    resolveFallingEdge({ velocityX: 200, velocityY: 400 }, { vertical: true }),
    { landed: true, motion: { velocityX: 200, velocityY: 0 } }
  );
  assert.deepEqual(
    resolveFallingEdge({ velocityX: 200, velocityY: -100 }, { vertical: true }),
    { landed: false, motion: { velocityX: 200, velocityY: 0 } }
  );
  assert.deepEqual(
    resolveFallingEdge({ velocityX: 200, velocityY: 300 }, { horizontal: true }),
    { landed: false, motion: { velocityX: 0, velocityY: 300 } }
  );
});
```

- [ ] **Step 9: Verify RED, implement gravity and collision, then verify GREEN**

Implement:

```js
const FALL_GRAVITY = 1600;
const FALL_MAX_Y = 900;

export function stepFallingMotion(motion, deltaSeconds) {
  const velocityY = Math.min(motion.velocityY + FALL_GRAVITY * deltaSeconds, FALL_MAX_Y);
  return {
    motion: { velocityX: motion.velocityX, velocityY },
    delta: { x: motion.velocityX * deltaSeconds, y: velocityY * deltaSeconds }
  };
}

export function resolveFallingEdge(motion, edge) {
  if (edge?.vertical) {
    return {
      landed: motion.velocityY > 0,
      motion: { ...motion, velocityY: 0 }
    };
  }
  if (edge?.horizontal) {
    return {
      landed: false,
      motion: { ...motion, velocityX: 0 }
    };
  }
  return { landed: false, motion };
}
```

Run `node --test tests/pet-drag-motion.test.js`.

Expected: all drag-motion tests pass.

- [ ] **Step 10: Conditional commit**

```powershell
if (Test-Path .git) {
  git add src/renderer/pet-drag-motion.js tests/pet-drag-motion.test.js
  git commit -m "feat: add drag motion physics"
} else {
  Write-Output "SKIP commit: workspace is not a Git repository"
}
```

---

### Task 2: Skin-Agnostic Animation Paths

**Files:**
- Modify: `tests/pet-animator.test.js`
- Modify: `src/renderer/pet-animator.js`

- [ ] **Step 1: Write failing tests for drag, fall, land, and fallback**

Add tests that first use `miao2`, then register the behavior expected from a minimal skin object through an exported resolver:

```js
import { resolveSkinActionFrame } from '../src/renderer/pet-animator.js';

test('skin actions resolve drag, fall, and landing paths', () => {
  setActiveSkin('miao2');
  assert.equal(getFrameCountForAction('drag'), 5);
  assert.equal(getFrameCountForAction('fall'), 1);
  assert.equal(getFrameCountForAction('land'), 2);
  assert.equal(getActionFramePath('drag', 'down', 4), '../../generated-sprites/miao2/drag/drag_5.png');
  assert.equal(getActionFramePath('fall', 'down', 0), '../../generated-sprites/miao2/fall/fall_1.png');
  assert.equal(getActionFramePath('land', 'down', 1), '../../generated-sprites/miao2/land/land_2.png');
  setActiveSkin('default');
});

test('a skin without optional action images falls back to its own idle frame', () => {
  const minimalSkin = {
    id: 'future-skin',
    idleFrame: '../../generated-sprites/future-skin/idle.png',
    walkFramePattern: '../../generated-sprites/future-skin/{direction}/{direction}_{frame}.png'
  };

  assert.equal(resolveSkinActionFrame(minimalSkin, 'drag', 'down', 0), minimalSkin.idleFrame);
  assert.equal(resolveSkinActionFrame(minimalSkin, 'fall', 'down', 0), minimalSkin.idleFrame);
  assert.equal(resolveSkinActionFrame(minimalSkin, 'land', 'down', 0), minimalSkin.idleFrame);
});
```

- [ ] **Step 2: Run animator tests and verify RED**

Run `node --test tests/pet-animator.test.js`.

Expected: FAIL because the new paths and resolver do not exist.

- [ ] **Step 3: Add optional action patterns to every current skin**

For each current `PET_SKINS` entry, add paths based only on its root:

```js
dragFramePattern: '../../generated-sprites/<skin-root>/drag/drag_{frame}.png',
fallFrame: '../../generated-sprites/<skin-root>/fall/fall_1.png',
landFramePattern: '../../generated-sprites/<skin-root>/land/land_{frame}.png'
```

Use `miao-flower` and `miao2` for `<skin-root>` in their existing entries.

- [ ] **Step 4: Implement generic action resolution**

Update counts and add this resolver without skin-ID branches:

```js
const ACTION_FRAME_COUNTS = {
  idle: 1,
  walk: FRAMES_PER_DIRECTION,
  drag: 5,
  fall: 1,
  land: 2
};

function fillPattern(pattern, direction, normalizedFrame) {
  return pattern
    .replaceAll('{direction}', direction)
    .replaceAll('{frame}', String(normalizedFrame));
}

export function resolveSkinActionFrame(skin, action, direction, frameIndex) {
  const normalizedFrame = (Math.abs(frameIndex) % getFrameCountForAction(action)) + 1;

  if (action === 'walk') return fillPattern(skin.walkFramePattern, direction, normalizedFrame);
  if (action === 'idle') return skin.idleFrame;
  if (action === 'drag' && skin.dragFramePattern) {
    return fillPattern(skin.dragFramePattern, direction, normalizedFrame);
  }
  if (action === 'fall' && skin.fallFrame) return skin.fallFrame;
  if (action === 'land' && skin.landFramePattern) {
    return fillPattern(skin.landFramePattern, direction, normalizedFrame);
  }
  return skin.idleFrame;
}

export function getActionFramePath(action, direction, frameIndex) {
  return resolveSkinActionFrame(activeSkin, action, direction, frameIndex);
}
```

- [ ] **Step 5: Run animator and settings tests**

Run:

```powershell
node --test tests/pet-animator.test.js tests/settings.test.js
```

Expected: all tests pass.

- [ ] **Step 6: Conditional commit**

```powershell
if (Test-Path .git) {
  git add src/renderer/pet-animator.js tests/pet-animator.test.js
  git commit -m "feat: add skin-agnostic drag action paths"
} else {
  Write-Output "SKIP commit: workspace is not a Git repository"
}
```

---

### Task 3: Generate and Normalize Action Assets

**Files:**
- Create or replace: `generated-sprites/miao-flower/drag/drag_1.png` through `drag_5.png`
- Create or replace: `generated-sprites/miao-flower/fall/fall_1.png`
- Create or replace: `generated-sprites/miao-flower/land/land_1.png`, `land_2.png`
- Create or replace: `generated-sprites/miao2/drag/drag_1.png` through `drag_5.png`
- Create or replace: `generated-sprites/miao2/fall/fall_1.png`
- Create or replace: `generated-sprites/miao2/land/land_1.png`, `land_2.png`
- Create: `scripts/validate-skin-action-assets.js`
- Create: `tests/skin-action-assets.test.js`

- [ ] **Step 1: Make both skin references visible**

Use `view_image` on:

```text
generated-sprites/miao-flower/idle.png
generated-sprites/miao-flower/down/down_1.png
generated-sprites/miao2/idle.png
generated-sprites/miao2/down/down_1.png
```

Confirm each skin's palette, face, clothing, silhouette, pixel density, and current runtime scale before generation.

- [ ] **Step 2: Generate each skin's drag pose sheet with `generate2dsprite`**

For each skin, call built-in `image_gen` with its idle and accepted walk frame as references. Use a `2x3` six-cell coherent drag-pose sheet with frames: left-far, left-near, center, right-near, right-far, center duplicate. Use this exact action language in both prompts while replacing the identity paragraph with the visible skin details:

```text
Create one coherent six-frame picked-up desktop-pet pose sheet in an exact 2x3 grid. Keep the collar point fixed at the same image-space location in all cells. Frames are body lag left-far, left-near, centered dangling, right-near, right-far, centered dangling duplicate. Feet are off the ground, knees relaxed, hair and clothing trail naturally. Do not draw a cursor, hand, rope, shadow, motion lines, or detached effects. Preserve the exact reference identity, palette, pixel density, proportions, clothing, face, and hair. Full body remains inside the central safe area. Background is exactly flat #FF00FF with no lines, labels, texture, or transparency.
```

Process each raw image with:

```powershell
python "$env:USERPROFILE\.codex\skills\generate2dsprite\scripts\generate2dsprite.py" process `
  --input <raw-sheet-path> --target player --mode drag --output-dir <skin-drag-work-dir> `
  --rows 2 --cols 3 --label-prefix drag --fit-scale 0.92 --align center `
  --shared-scale --component-mode largest --component-padding 6 --duration 120
```

Use processed frames 1 through 5 as `drag_1.png` through `drag_5.png`. Keep frame 6 only as QC material, not as a runtime file.

- [ ] **Step 3: Generate each skin's falling frame**

Use each skin reference with this prompt:

```text
Create one front-facing pixel-art falling pose for the exact referenced desktop-pet character. The body is airborne and nearly vertical, knees slightly bent, shoes off the ground, long hair and clothing trailing subtly upward. Preserve the exact palette, face, clothing, proportions, pixel density, and runtime scale. No ground, shadow, speed lines, cursor, hand, rope, text, or effects. Center the full body with safe padding on a flat #FF00FF background.
```

Process as a single player asset at `96 x 96`, centered, and save as `fall/fall_1.png`.

- [ ] **Step 4: Generate each skin's landing sheet**

Use a `2x2` body-action sheet with this prompt:

```text
Create a four-frame landing-and-recovery pixel-art sequence for the exact referenced desktop-pet character in an exact 2x2 grid. Frame 1 is peak landing compression with both feet on one baseline and bent knees. Frame 2 begins recovery. Frame 3 rises further. Frame 4 is nearly the accepted idle pose. Keep feet baseline, horizontal center, identity, palette, scale, and pixel density stable. No dust, impact effects, ground, shadows, labels, or detached elements. Full body is contained on a flat #FF00FF background.
```

Process with `rows=2`, `cols=2`, `align=feet`, and shared scale. Save processed frame 1 as `land_1.png` and frame 4 as `land_2.png`.

- [ ] **Step 5: Normalize and visually verify the collar anchor**

For each drag frame, inspect the collar/neck center on the `96 x 96` canvas. Apply transparent-canvas translation only, without redrawing or rescaling, until the collar center is `(48, 27)` within `1 px`. Verify:

```text
drag_1 .. drag_5: same collar position and body height within 10%
fall_1: horizontal center x=48 and at least 4 px top/bottom padding
land_1 .. land_2: same feet baseline and horizontal center
```

Use nearest-neighbor scaling only. Re-run chroma cleanup if any magenta or colored fringe remains.

- [ ] **Step 6: Write the failing dynamic asset test**

Create `tests/skin-action-assets.test.js` that imports `PET_SKINS`, converts each configured renderer path to a project path, and asserts every declared action frame exists and is `96 x 96`:

```js
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { PET_SKINS, getFrameCountForAction, resolveSkinActionFrame } from '../src/renderer/pet-animator.js';

function projectPath(rendererPath) {
  return rendererPath.replace(/^\.\.\/\.\.\//, '');
}

function readPngSize(filePath) {
  const data = fs.readFileSync(filePath);
  assert.equal(data.toString('ascii', 1, 4), 'PNG');
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
}

test('every configured skin action asset exists at runtime size', () => {
  for (const skin of PET_SKINS) {
    for (const action of ['drag', 'fall', 'land']) {
      for (let frame = 0; frame < getFrameCountForAction(action); frame += 1) {
        const filePath = projectPath(resolveSkinActionFrame(skin, action, 'down', frame));
        assert.equal(fs.existsSync(filePath), true, `missing ${skin.id} ${action} frame ${frame + 1}`);
        assert.deepEqual(readPngSize(filePath), { width: 96, height: 96 });
      }
    }
  }
});
```

Run the test before final file placement to verify it fails on missing assets, then place the accepted assets and run it again.

- [ ] **Step 7: Add a reusable binary-alpha validator**

Create `scripts/validate-skin-action-assets.js` using the bundled Python/Pillow runtime or Node PNG decoding already available in the workspace. It must exit nonzero and print the exact file when any runtime asset has dimensions other than `96 x 96`, an alpha value outside `{0,255}`, an opaque bounding box touching an edge, or a missing file. Invoke it from the asset test with `child_process.execFileSync` so CI checks the same rules.

- [ ] **Step 8: Run asset and animator tests**

Run:

```powershell
node --test tests/skin-action-assets.test.js tests/pet-animator.test.js
```

Expected: all tests pass and the validator prints no violations.

- [ ] **Step 9: Conditional commit**

```powershell
if (Test-Path .git) {
  git add generated-sprites/miao-flower generated-sprites/miao2 scripts/validate-skin-action-assets.js tests/skin-action-assets.test.js
  git commit -m "feat: add drag fall and landing assets"
} else {
  Write-Output "SKIP commit: workspace is not a Git repository"
}
```

---

### Task 4: Controller State Machine

**Files:**
- Modify: `tests/pet-controller.test.js`
- Modify: `src/renderer/pet-controller.js`

- [ ] **Step 1: Write failing controller wiring assertions**

Add assertions for the approved state transitions and pure-function imports:

```js
test('pet controller wires dynamic dragging, falling, and landing', () => {
  assert.match(controllerSource, /createDragMotion/);
  assert.match(controllerSource, /updateDragMotion/);
  assert.match(controllerSource, /releaseDragMotion/);
  assert.match(controllerSource, /stepFallingMotion/);
  assert.match(controllerSource, /resolveFallingEdge/);
  assert.match(controllerSource, /action:\s*'drag'/);
  assert.match(controllerSource, /action:\s*'fall'/);
  assert.match(controllerSource, /action:\s*'land'/);
  assert.match(controllerSource, /desktopPet\.dragWindowBy/);
  assert.match(controllerSource, /desktopPet\.moveBy/);
  assert.match(controllerSource, /dragRotation/);
});
```

- [ ] **Step 2: Run controller tests and verify RED**

Run `node --test tests/pet-controller.test.js`.

Expected: FAIL because drag physics is not wired.

- [ ] **Step 3: Import drag functions and extend state**

Import all Task 1 functions. Extend state with:

```js
dragMotion: null,
fallMotion: null,
dragRotation: 0,
landingElapsed: 0
```

Keep `dragging` for pointer capture compatibility.

- [ ] **Step 4: Enter and update the drag state**

In `startDrag`, replace the idle reset with:

```js
state.dragging = true;
state.action = 'drag';
state.frameIndex = 2;
state.frameTimer = 0;
state.dragRotation = 0;
state.dragMotion = createDragMotion(
  { x: event.screenX, y: event.screenY },
  event.timeStamp
);
state.fallMotion = null;
```

In `moveDrag`, call `updateDragMotion`, persist its returned motion, set `state.frameIndex` to `poseIndex`, set `state.dragRotation`, and send the returned `delta` through `dragWindowBy`.

- [ ] **Step 5: Release into falling rather than idle**

In `endDrag`, after pointer release:

```js
state.dragging = false;
state.action = 'fall';
state.frameIndex = 0;
state.frameTimer = 0;
state.dragRotation = 0;
state.fallMotion = releaseDragMotion(state.dragMotion || { velocityX: 0, velocityY: 0 });
state.dragMotion = null;
state.landingElapsed = 0;
```

Do not call `setIdle()` here.

- [ ] **Step 6: Advance falling and landing in `tick`**

Before ordinary behavior updates:

```js
if (state.action === 'fall' && state.fallMotion) {
  const falling = stepFallingMotion(state.fallMotion, deltaSeconds);
  state.fallMotion = falling.motion;
  window.desktopPet?.moveBy(falling.delta);
} else if (state.action === 'land') {
  state.landingElapsed += deltaSeconds;
  state.frameIndex = Math.min(1, Math.floor(state.landingElapsed / 0.09));
  if (state.landingElapsed >= 0.18) setIdle();
} else if (!state.paused && !state.dragging) {
  Object.assign(state, updatePetBehavior(state, deltaSeconds, getBehaviorTiming()));
}
```

Skip ordinary `updateAnimation` for `drag`, `fall`, and `land`; drag frames are velocity-selected and landing timing is explicit.

- [ ] **Step 7: Resolve falling edge events**

In `desktopPet.onEdgeHit`, branch only on action, never on skin ID:

```js
if (state.action === 'fall' && state.fallMotion) {
  const collision = resolveFallingEdge(state.fallMotion, edge);
  state.fallMotion = collision.motion;
  if (collision.landed) {
    state.action = 'land';
    state.frameIndex = 0;
    state.frameTimer = 0;
    state.landingElapsed = 0;
  }
} else {
  reverseDirectionForEdge(edge);
}
```

- [ ] **Step 8: Pause unrelated behavior during transient actions**

Update idle speech, reminders, automatic behavior, and direction changes so they run only for `idle` and `walk`. Preserve elapsed reminder state rather than firing reminders during drag/fall/land.

- [ ] **Step 9: Run focused tests**

Run:

```powershell
node --test tests/pet-controller.test.js tests/pet-drag-motion.test.js tests/pet-behavior.test.js
```

Expected: all tests pass.

- [ ] **Step 10: Conditional commit**

```powershell
if (Test-Path .git) {
  git add src/renderer/pet-controller.js tests/pet-controller.test.js
  git commit -m "feat: add drag fall landing state machine"
} else {
  Write-Output "SKIP commit: workspace is not a Git repository"
}
```

---

### Task 5: Rendering, Collar Pivot, and Missing-Image Fallback

**Files:**
- Modify: `src/renderer/styles.css`
- Modify: `src/renderer/pet-controller.js`
- Modify: `tests/pet-style.test.js`
- Modify: `tests/pet-controller.test.js`

- [ ] **Step 1: Write failing style and fallback tests**

Add these source-level assertions:

```js
assert.match(stylesSource, /#pet\.action-drag/);
assert.match(stylesSource, /#pet\.action-fall/);
assert.match(stylesSource, /#pet\.action-land/);
assert.match(stylesSource, /transform-origin:\s*50% 28%/);
assert.match(controllerSource, /petElement\.addEventListener\('error'/);
assert.match(controllerSource, /getActiveSkin\(\)\.idleFrame/);
```

- [ ] **Step 2: Run style and controller tests and verify RED**

Run `node --test tests/pet-style.test.js tests/pet-controller.test.js`.

Expected: FAIL on missing action classes, pivot, and fallback.

- [ ] **Step 3: Add transient action sizing and pivot CSS**

Add:

```css
#pet.action-drag,
#pet.action-fall,
#pet.action-land {
  width: var(--pet-idle-size);
  height: var(--pet-idle-size);
}

#pet.action-drag {
  transform-origin: 50% 28%;
}
```

- [ ] **Step 4: Render all action classes and rotation**

In `renderPet`, toggle `action-drag`, `action-fall`, and `action-land`. Build one transform string:

```js
const rotation = state.action === 'drag' ? state.dragRotation : 0;
petElement.style.transform = `translate(${state.x}px, ${state.y}px) rotate(${rotation}deg)`;
```

- [ ] **Step 5: Add current-skin idle fallback**

Import `getActiveSkin`. Register one image error handler during initialization:

```js
petElement.addEventListener('error', () => {
  const fallback = getActiveSkin().idleFrame;
  if (!petElement.getAttribute('src')?.endsWith(fallback.replace('../../', ''))) {
    diagnose('sprite-load-failed', { src: petElement.getAttribute('src'), fallback });
    petElement.src = fallback;
  }
});
```

Implement the guard by comparing resolved URLs if the browser normalizes `src`; the fallback must never reference another skin.

- [ ] **Step 6: Run focused tests**

Run `node --test tests/pet-style.test.js tests/pet-controller.test.js tests/pet-animator.test.js`.

Expected: all tests pass.

- [ ] **Step 7: Conditional commit**

```powershell
if (Test-Path .git) {
  git add src/renderer/styles.css src/renderer/pet-controller.js tests/pet-style.test.js tests/pet-controller.test.js
  git commit -m "feat: render dynamic drag actions"
} else {
  Write-Output "SKIP commit: workspace is not a Git repository"
}
```

---

### Task 6: Documentation and Full Verification

**Files:**
- Modify: `docs/feature-design.md`
- Verify: all files from Tasks 1-5

- [ ] **Step 1: Mark the delivered behavior in the design documentation**

Add a concise implementation note under “拖动动作扩展” recording:

```text
运行时根据平滑鼠标速度选择五个拖动姿势，以领口为旋转中心；松手后进入受限惯性下落，并在屏幕底边播放两帧落地动画。所有已注册皮肤共享该状态机，缺少可选动作图片时回退到自身 idle.png。
```

- [ ] **Step 2: Run the complete automated suite**

Run:

```powershell
npm test
```

Expected: every test passes with zero failures.

- [ ] **Step 3: Start the Electron app for manual verification**

Run:

```powershell
npm start
```

Verify both skins through the context-menu skin cycle:

1. Press and hold the pet, then move slowly left and right: near poses appear.
2. Move quickly left and right: far poses appear without flicker.
3. Stop while holding: pose returns to `drag_3`.
4. Release while moving: the pet inherits limited momentum and falls.
5. Release near every screen edge: the pet remains in the work area.
6. Confirm two-frame landing and return to idle.
7. Switch skins and repeat without code-path differences.

- [ ] **Step 4: Inspect runtime diagnostics**

Confirm the app log contains no `sprite-load-failed`, unhandled exceptions, or missing-path errors during the manual run. If a deliberate missing-asset check is performed, confirm it logs once and displays that skin's own idle frame.

- [ ] **Step 5: Stop the Electron process and rerun tests**

Close the app normally, then run `npm test` again.

Expected: all tests still pass.

- [ ] **Step 6: Conditional final commit**

```powershell
if (Test-Path .git) {
  git add docs/feature-design.md
  git commit -m "docs: record dynamic drag behavior"
} else {
  Write-Output "SKIP commit: workspace is not a Git repository"
}
```
