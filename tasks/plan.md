# DevArena Studio - Persona Onboarding & Animated Spotlight Tour Plan

## Architecture & Overview
Provide an immediate, frictionless welcome for first-time users by letting them identify their role (Beginner, Intermediate, Pro, Teacher). Personalize workspace defaults (presets, terminology, active tab, splitters) without hiding any tools, and guide them with a smooth, 5-step animated spotlight tour highlighting core interactive buttons.

## Modules

### 1. Persona Onboarding Gateway
- **Modal Component (`#modal-persona`)**:
  - Modal card with 4 clickable role options:
    1. 🟢 `beginner`: Friendly analogies, starter variables preset, Story tab, 45/55 split.
    2. 🟡 `intermediate`: Exam terms, nested loops preset, Live Flowchart tab, 44/58 split.
    3. 🟣 `pro`: High-performance algorithms/recursion, PVM tab, 42/55 split.
    4. 🎓 `teacher`: CBSE standard exam terms, Blackboard trace table priority (50% height), Lab Record ready.
  - Interactive checkbox: `[x] Take a quick 60-second animated tour`.
  - Button: `Confirm & Enter Studio ➔`.
- **Navbar Role Pill (`#btn-role-switcher`)**:
  - Displays current role (e.g. `Role: Beginner ▾`).
  - Clicking re-opens the persona modal to switch roles anytime.
- **Persistence**: `localStorage.getItem('devarena_user_role')`.

### 2. Animated Spotlight Tour Engine
- **Spotlight Element (`#tour-spotlight`)**:
  - Dynamic `fixed` rectangle with expanding box-shadow mask (`0 0 0 9999px rgba(9, 13, 22, 0.78)`).
  - Smooth coordinate transitions (`top, left, width, height` in `0.25s ease`).
  - Glowing pulsing beacon ring around the targeted button.
- **Floating Tour Card (`#tour-card`)**:
  - Intelligent positioning: calculates bounding rect of target and clamps within `100vh` viewport.
  - Header with step badge (`Step 1 of 5`) and dismiss button (`×`).
  - Contextual title and friendly description customized to the user's role.
  - Controls: `Skip Tour`, `⬅ Back`, `Next ➔` (or `Finish & Start Coding`).
- **5 Guided Steps**:
  1. `#preset-select` & Code Editor
  2. `#btn-run` (Run & Trace)
  3. `.player-bar` (Step Controls & Timeline)
  4. `#right-pane` (Memory Cubbyholes & Story)
  5. `#trace-card-section` (CBSE Blackboard Trace Table)

### 3. Verification & Safety
- Vanilla JS & CSS only (no external libraries).
- Safe fallbacks for missing elements or small viewports.
- Keyboard navigation (<kbd>→</kbd>, <kbd>←</kbd>, <kbd>Enter</kbd>, <kbd>Esc</kbd>).
- Full compatibility with dark and light themes.
- 100% test pass on `node build.js`.
