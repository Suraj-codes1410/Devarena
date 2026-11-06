# Tasks: Persona Onboarding & Animated Spotlight Tour

## Task 1: Persona Modal & Navbar Switcher Markup & Styling
**Description:** Add `#modal-persona` modal HTML and `#btn-role-switcher` to navbar in `index.html`. Add responsive styles in `css/modals.css` and `css/main.css`.
**Acceptance criteria:**
- [x] `#modal-persona` displays 4 persona cards (Beginner, Intermediate, Pro, Teacher) with distinct badges and descriptions.
- [x] Navbar contains `#btn-role-switcher` showing the active role with dropdown caret.
- [x] Styles look polished in both Dark and Light themes.
**Dependencies:** None
**Files:** `index.html`, `css/modals.css`, `css/main.css`

## Task 2: Animated Spotlight Tour CSS & Overlay Markup
**Description:** Implement `#tour-overlay`, `#tour-spotlight`, and `#tour-card` in `index.html` and styles with pulsing keyframe animations in `css/modals.css`.
**Acceptance criteria:**
- [x] Spotlight uses backdrop box-shadow mask and animated beacon ring.
- [x] Tour card has step pill, title, body, and navigation buttons.
- [x] Fully non-blocking with smooth CSS transitions.
**Dependencies:** Task 1
**Files:** `index.html`, `css/modals.css`

## Task 3: Persona Selection & Workspace Personalization Engine
**Description:** Implement `DevArenaPersona` logic in `js/app.js`: role selection, auto-configuration of defaults (presets, terminology mode, active tab, splitter ratios), and `localStorage` persistence.
**Acceptance criteria:**
- [x] First visit automatically triggers `#modal-persona` if no role is saved.
- [x] Selecting a persona applies the custom defaults immediately.
- [x] Navbar `#btn-role-switcher` updates label and re-opens modal on click.
- [x] Returning visitors do not see the modal unless requested.
**Dependencies:** Task 1
**Files:** `js/app.js`

## Task 4: Interactive Animated Tour State Machine & Controller
**Description:** Implement `DevArenaTour` controller in `js/app.js`: element bounding rect calculation, spotlight positioning, step progression, keyboard shortcuts, and role-adapted tour text.
**Acceptance criteria:**
- [x] Accurately targets the 5 core buttons and clamps tooltip card within viewport.
- [x] Supports Next, Back, Skip, Esc, and arrow key navigation.
- [x] Can be triggered from persona modal or re-run from "Guide" / Role menu.
**Dependencies:** Task 2, Task 3
**Files:** `js/app.js`, `index.html`

## Task 5: End-to-End Build & Automated Verification
**Description:** Rebuild distribution bundle (`node build.js`), verify 100% test pass on all 19 Golden Tests, and run automated headless browser tests for all personas and the 5-step tour.
**Acceptance criteria:**
- [x] `node build.js` passes 19/19 Golden Trace Tests.
- [x] Headless Chromium test runs through all 4 roles and the complete 5-step tour with 0 console errors.
- [x] Screenshots captured for dark and light theme onboarding.
**Dependencies:** Task 1, Task 2, Task 3, Task 4
**Files:** `devarena-dryrun.bundle.html`, `dist/index.html`

