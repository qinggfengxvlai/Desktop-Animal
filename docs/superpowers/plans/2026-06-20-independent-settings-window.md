# Independent Settings Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move settings out of the transparent pet window into one reusable normal Electron window.

**Architecture:** The main process owns both windows and routes menu actions to a single settings-window factory. The settings renderer owns the form, while persisted changes are broadcast back to the pet renderer through preload IPC.

**Tech Stack:** Electron BrowserWindow, contextBridge IPC, HTML/CSS, Node test runner.

---

### Task 1: Separation contract

- [x] Add failing tests for a single settings window, a dedicated renderer, no embedded pet form, and settings broadcasts.
- [x] Run focused tests and verify the expected failures.

### Task 2: Settings renderer

- [x] Create `src/renderer/settings.html`, `settings-controller.js`, and `settings.css`.
- [x] Remove the embedded form from the pet renderer.

### Task 3: Lifecycle and synchronization

- [x] Add single-instance `openSettingsWindow()` behavior.
- [x] Route both menu entries directly to the settings window.
- [x] Validate save senders and broadcast normalized settings.
- [x] Expose and consume `onSettingsChanged()`.

### Task 4: Verification

- [x] Pass focused tests and JavaScript syntax checks.
- [x] Pass the full test suite.
- [ ] Restart Electron and verify responsive windows.
