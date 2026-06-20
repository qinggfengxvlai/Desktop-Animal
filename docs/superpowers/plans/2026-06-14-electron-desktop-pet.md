# Electron Desktop Pet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a lightweight Electron desktop pet prototype with walking animation, random wandering, and drag repositioning.

**Architecture:** Use a minimal Electron app with a plain HTML/CSS/JavaScript renderer. Keep pet motion and animation path selection in pure modules covered by Node tests, while Electron and DOM code remain thin integration layers.

**Tech Stack:** Electron, native HTML/CSS/JavaScript ES modules, Node built-in test runner.

---

## File Structure

- Create `package.json`: npm scripts, Electron dependency, module type.
- Create `src/main.js`: Electron app lifecycle and normal development window.
- Create `src/preload.js`: minimal preload entry for context isolation.
- Create `src/renderer/index.html`: app shell with a pet image.
- Create `src/renderer/styles.css`: viewport, pet sizing, and pixel-art styling.
- Create `src/renderer/pet-motion.js`: pure motion helpers.
- Create `src/renderer/pet-animator.js`: pure animation frame helper.
- Create `src/renderer/pet-controller.js`: runtime controller for wandering and dragging.
- Create `tests/pet-motion.test.js`: motion tests.
- Create `tests/pet-animator.test.js`: animator tests.
- Copy generated sprite PNGs from `output/pixel_walk_frames/` to `assets/sprites/`.

## Task 1: Scaffold Electron Project

**Files:**
- Create: `package.json`
- Create: `src/main.js`
- Create: `src/preload.js`
- Create: `src/renderer/index.html`
- Create: `src/renderer/styles.css`

- [ ] **Step 1: Create project metadata and scripts**

Create `package.json` with:

```json
{
  "name": "desktop-pet-prototype",
  "version": "0.1.0",
  "description": "Lightweight Electron desktop pet prototype.",
  "type": "module",
  "main": "src/main.js",
  "scripts": {
    "start": "electron .",
    "test": "node --test tests/*.test.js"
  },
  "devDependencies": {
    "electron": "^31.7.7"
  }
}
```

- [ ] **Step 2: Create the Electron main process**

Create `src/main.js` with a normal window sized for development and context isolation enabled.

- [ ] **Step 3: Create renderer shell and styles**

Create `src/renderer/index.html` with an image element for the pet and module script loading `pet-controller.js`. Create `src/renderer/styles.css` with pixel rendering, a simple stage background, and fixed pet dimensions.

- [ ] **Step 4: Install dependencies**

Run: `npm install`

Expected: dependencies install and `package-lock.json` is created.

## Task 2: Add Test-Driven Motion Logic

**Files:**
- Create: `tests/pet-motion.test.js`
- Create: `src/renderer/pet-motion.js`

- [ ] **Step 1: Write failing motion tests**

Create tests for `directionToVelocity`, `clampPosition`, `movePet`, and `chooseNextDirection`.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test`

Expected: FAIL because `src/renderer/pet-motion.js` does not exist or exports are missing.

- [ ] **Step 3: Implement minimal motion helpers**

Create `src/renderer/pet-motion.js` exporting:

```js
export const DIRECTIONS = ['down', 'left', 'right', 'up'];
export function directionToVelocity(direction, speed) { ... }
export function clampPosition(position, bounds) { ... }
export function movePet(state, deltaSeconds, bounds) { ... }
export function chooseNextDirection(currentDirection, randomValue = Math.random()) { ... }
```

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test`

Expected: all motion tests pass.

## Task 3: Add Test-Driven Animation Logic

**Files:**
- Create: `tests/pet-animator.test.js`
- Create: `src/renderer/pet-animator.js`

- [ ] **Step 1: Write failing animator tests**

Create tests verifying `getFramePath('left', 0)`, `getFramePath('left', 4)`, and all four directions produce `walk_<direction>_NN.png` paths.

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test`

Expected: FAIL because `src/renderer/pet-animator.js` does not exist or exports are missing.

- [ ] **Step 3: Implement minimal animator helper**

Create `src/renderer/pet-animator.js` exporting `getFramePath(direction, frameIndex)` and `FRAMES_PER_DIRECTION = 4`.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test`

Expected: all motion and animator tests pass.

## Task 4: Wire Runtime Controller and Assets

**Files:**
- Create: `src/renderer/pet-controller.js`
- Create: `assets/sprites/*.png`

- [ ] **Step 1: Copy sprites**

Copy `output/pixel_walk_frames/walk_*.png` into `assets/sprites/`.

- [ ] **Step 2: Implement controller**

Create `pet-controller.js` to initialize pet state, update movement with `requestAnimationFrame`, change direction periodically, update image source from `getFramePath`, and support pointer drag.

- [ ] **Step 3: Run tests**

Run: `npm test`

Expected: all tests pass after controller wiring.

## Task 5: Verify Electron Prototype

**Files:**
- Modify only if verification reveals a concrete issue.

- [ ] **Step 1: Launch app**

Run: `npm start`

Expected: Electron opens a normal window showing the pixel pet.

- [ ] **Step 2: Manual interaction check**

Verify the pet walks in four directions over time, remains within the window bounds, and can be dragged with the mouse.

- [ ] **Step 3: Final verification**

Run: `npm test`

Expected: all tests pass.

## Self-Review

- Spec coverage: the plan covers Electron scaffold, walking animation, random wandering, boundary handling, dragging, tests, and manual verification.
- Placeholder scan: the plan contains no deferred implementation requirements.
- Type consistency: module names and function names are consistent across tasks.
