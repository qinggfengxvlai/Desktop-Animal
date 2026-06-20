# Electron Desktop Pet Prototype Design

## Goal

Build a lightweight Electron desktop pet prototype that uses the existing pixel walk frames to show a small character walking around inside a normal development window.

## Scope

The first version implements only:

- Four-direction walking animation using the generated sprite frames.
- Random wandering inside the app window.
- Boundary handling so the pet stays visible.
- Mouse drag interaction so the user can reposition the pet.

The first version does not implement transparent always-on-top mode, right-click menus, click reactions, speech bubbles, packaging, auto-start, AI chat, or sound.

## Architecture

The app uses Electron with a minimal native HTML/CSS/JavaScript renderer. Electron window setup stays in the main process. Pet movement, animation selection, and DOM interaction are separated so future behavior can be added without rewriting the prototype.

The renderer loads sprites from `assets/sprites/`. Movement logic is pure JavaScript and testable outside Electron. DOM code handles rendering the current frame and drag interaction.

## Components

- `src/main.js`: creates a normal Electron development window and loads the renderer.
- `src/preload.js`: reserved preload entry with context isolation enabled.
- `src/renderer/index.html`: renderer shell.
- `src/renderer/styles.css`: pixel-art display styling and window background.
- `src/renderer/pet-motion.js`: pure movement helpers for directions, velocity, bounds, random wandering, and animation keys.
- `src/renderer/pet-animator.js`: maps a direction and animation tick to sprite paths.
- `src/renderer/pet-controller.js`: coordinates animation loop, random wandering, boundary response, and dragging.
- `tests/pet-motion.test.js`: Node test coverage for movement behavior.
- `tests/pet-animator.test.js`: Node test coverage for frame path selection.

## Data Flow

`pet-controller.js` owns the current pet state: position, direction, dragging flag, frame index, and time until the next random direction change. On each animation frame it updates movement through `pet-motion.js`, selects the correct sprite through `pet-animator.js`, and writes transform/image changes to the DOM.

While dragging, random movement pauses and the pet follows the pointer within the window bounds. When the pointer is released, wandering resumes.

## Error Handling

The renderer uses deterministic fallback values for initial size and position. The movement helpers clamp the pet position to the available viewport so the character cannot wander fully offscreen. Missing sprite files are not dynamically recovered in v1; they are project assets copied into `assets/sprites/`.

## Testing

Use Node's built-in test runner for pure modules:

- Direction changes produce expected velocity.
- Movement clamps at window bounds.
- Boundary collisions choose a valid replacement direction.
- Animation frame selection cycles through the expected four sprite names.

Electron and DOM behavior are verified by launching the app and checking that the window renders the pet, the animation changes frames, and drag interaction moves the pet.

## Future Upgrade Path

Transparent always-on-top mode can be added mostly in `src/main.js` by changing window options and exposing a small IPC toggle later. Click reactions and speech bubbles can be added as new controller states. More actions can be added by extending sprite configuration rather than changing the movement helpers.
