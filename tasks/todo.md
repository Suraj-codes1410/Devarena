# Tasks: Living Interactive Textbook (CBSE Class 11 & 12 Python)

## Task 1: Complete Core Python Curriculum Registry
**Description:** Implement `js/textbook-data.js` containing complete CBSE syllabus chapters: Class 11 Getting Started with Python (Ch 5), Flow of Control (Ch 6: if/elif/else, while, for loops & range), Functions & Scope (Ch 7), Strings (Ch 8), Lists/Tuples/Dicts (Ch 9 & 10), and Class 12 Stacks (Unit 3).
**Acceptance criteria:**
- [x] Includes formal NCERT definitions, syntax grammar templates, rules, common CBSE traps, and canonical code examples for each topic.
- [x] Each topic has worked examples with line-by-line notes and CBSE marking guidelines.
- [x] Exported on `window.TextbookData` with zero external dependencies.
**Verification:**
- [x] Node script loads `js/textbook-data.js` and validates schema across all 6 core chapters.
**Dependencies:** None
**Files:** `js/textbook-data.js`
**Estimated scope:** Medium (1 file, data architecture)

## Task 2: Top-Level Tab & Textbook Reader Markup & Styling
**Description:** Add `#nav-pill-textbook` to the top navbar in `index.html`. Add `#view-textbook` container with dual-pane layout (left chapter navigator sidebar `#textbook-sidebar` and right reading canvas `#textbook-canvas`). Add clean typography, syntax blueprint cards, and exam trap alert styles in `css/main.css`.
**Acceptance criteria:**
- [x] Top navbar displays `Textbook & Theory` pill alongside `Visualize`, `Practice`, and `Exam tools`.
- [x] `#view-textbook` fills the application workspace with fixed 100vh bounds and internal smooth scrolling in the reading canvas.
- [x] Styled with high readability, distinct CBSE exam trap callouts, and full Dark/Light theme support.
- [x] CSS brace balance remains 100% matched ({=N, }=N, diff=0).
**Verification:**
- [x] CSS syntax brace check script passes with diff=0.
- [x] Visual verification of markup structure.
**Dependencies:** None
**Files:** `index.html`, `css/main.css`
**Estimated scope:** Medium (2 files)

## Task 3: Interactive Chapter Navigator & Reader Engine
**Description:** Implement `DevArenaTextbook` in `js/textbook.js` to render the chapter tree in the sidebar, handle topic selection, search filtering, reading progress checkmarks (`localStorage`), and dynamic topic rendering into the main reading canvas.
**Acceptance criteria:**
- [x] Clicking any chapter or topic in the sidebar dynamically renders the complete topic dossier.
- [x] Search input filters topics by keyword (e.g. `range`, `slicing`, `stack`).
- [x] Reading progress persists in `localStorage` with visual completion badges.
**Verification:**
- [x] Browser test clicking between chapters 5, 6, 7, 8, 9, and 12-Stacks renders content with 0 errors.
**Dependencies:** Task 1, Task 2
**Files:** `js/textbook.js`, `index.html`
**Estimated scope:** Medium (1 file)

## Task 4: Interactive Live Studio Bridge & Return Navigation
**Description:** Implement the interactive bridge between textbook theory and the live dry-run studio. Clicking `[▶ Open & Trace in Studio]` loads the code into `codeInput`, switches view to `#view-visualize`, compiles the trace, and displays a return badge `[📖 Return to Chapter Theory: <Topic>]`.
**Acceptance criteria:**
- [x] Every code block in the textbook has an active `[▶ Open & Trace in Studio]` button.
- [x] Clicking the button transitions to the Visualizer tab, executes the code, and focuses the trace table.
- [x] The return pill `[📖 Return to Chapter Theory]` brings the user right back to the exact topic in the textbook.
**Verification:**
- [x] Automated browser interaction clicking `Open & Trace in Studio` compiles trace and returns successfully.
**Dependencies:** Task 3
**Files:** `js/textbook.js`, `js/ui.js`, `js/app.js`
**Estimated scope:** Small-Medium (2-3 files)

## Task 5: Teacher Role Enhancements & Classroom Mode
**Description:** Add teacher-specific adaptations to `#view-textbook` when `devarena_user_role === 'teacher'`. Displays smartboard projection font toggle, classroom discussion prompts (*"Ask the class before clicking play..."*), and official CBSE step-marking criteria for each topic.
**Acceptance criteria:**
- [x] In `Teacher` role, teacher prompts and marking schemes are highlighted with dedicated classroom badges.
- [x] 1-click "Smartboard Large Text" toggle adjusts reading font sizes for classroom projection.
- [x] Non-teacher roles see student-friendly self-study wording without clutter.
**Verification:**
- [x] Switch role between `beginner` and `teacher`; verify classroom prompt visibility changes accordingly.
**Dependencies:** Task 3, Task 4
**Files:** `js/textbook.js`, `css/main.css`
**Estimated scope:** Small (2 files)

## Task 6: Build Integration, Golden Tests & Headless Verification
**Description:** Integrate `js/textbook-data.js` and `js/textbook.js` into `build.js`. Rebuild standalone distributions (`devarena-dryrun.bundle.html`, `dist/index.html`). Verify all 19 Golden Trace Tests pass and run headless Chromium tests capturing dark and light theme screenshots.
**Acceptance criteria:**
- [x] `node build.js` runs with 100% success; 19/19 Golden Tests pass on both raw source and obfuscated bundle.
- [x] Headless Chromium captures clean screenshots of the textbook reader and the interactive bridge.
- [x] Zero page overflow or scroll bar leaks.
**Verification:**
- [x] `node build.js` exit code 0.
- [x] Artifact screenshots verified.
**Dependencies:** Tasks 1-5
**Files:** `build.js`, `devarena-dryrun.bundle.html`, `dist/index.html`
**Estimated scope:** Medium (Build and bundle verification)
