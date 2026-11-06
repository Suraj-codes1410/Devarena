# Implementation Plan: Living Interactive Textbook (CBSE Class 11 & 12 Python)

## Overview
Transform DevArena Studio into a complete, self-contained educational platform where neither students nor teachers need to open a physical textbook (NCERT / Sumita Arora). Provides a dedicated top-level **`📖 Textbook & Theory`** tab featuring structured chapters, formal definitions, syntax blueprints, and CBSE exam traps, with seamless 1-click **`[▶ Open & Trace in Studio]`** bridges that load examples directly into the live dry-run visualizer.

## Architecture Decisions
1. **Top-Level Navigation Tab (`#nav-pill-textbook`)**: Positioned alongside `Visualize`, `Practice`, and `Exam tools` in the main navbar so reading is full-width, clean, and distraction-free without compromising the existing 100vh dry-run workspace.
2. **Dual-Pane Chapter Reader Layout (`#view-textbook`)**:
   - **Left Sidebar (260px)**: CBSE Class 11 & Class 12 Chapter Navigator, Topic Search, and Reading Progress checkmarks.
   - **Main Reading Canvas (Flex 1, Scrollable)**: Rich topic content: NCERT formal definitions, syntax grammar cards, CBSE pitfalls/traps callouts, and canonical worked examples.
3. **The Interactive Live Studio Bridge (`DevArenaTextbook.openInStudio`)**:
   - Every code block in the textbook contains an active button: `[▶ Open & Trace in Studio]`.
   - Clicking immediately transitions to `#view-visualize`, injects the code into the editor, executes the trace, and provides a persistent `[📖 Return to Chapter Theory: <Topic>]` link.
4. **Teacher Role Adaptations**:
   - When active role is `Teacher`, the textbook view displays smartboard presentation controls, classroom discussion prompts (*"Ask the class before clicking play..."*), and CBSE marking criteria.
5. **Data Architecture (`js/textbook-data.js`)**:
   - A structured registry of chapters, topics, definitions, syntax templates, exam traps, and canonical code snippets.
   - Self-contained, zero external dependencies, compatible with the obfuscated bundler in `build.js`.

---

## Task List

### Phase 1: Foundation & Data Architecture
- [ ] Task 1: Complete Core Python Curriculum Registry (`js/textbook-data.js`)
- [ ] Task 2: Top-Level Tab & Textbook Reader Markup & Styling (`index.html`, `css/main.css`)

### Checkpoint 1: Foundation
- [ ] Data model validated across all 6 Core Python topics.
- [ ] CSS brace balance verified ({=767, }=767).
- [ ] Top navbar switches cleanly between `Textbook` and `Visualize` views.

### Phase 2: Reader Engine & Interactive Studio Bridge
- [ ] Task 3: Interactive Chapter Navigator & Reader Engine (`js/textbook.js`)
- [ ] Task 4: Interactive Live Studio Bridge & Return Navigation (`js/textbook.js`, `js/app.js`)

### Checkpoint 2: Interactive Bridge
- [ ] Clicking any topic in the sidebar renders the full chapter dossier.
- [ ] Clicking `[▶ Open & Trace in Studio]` switches to Visualize tab and runs the code.
- [ ] Clicking `[📖 Return to Chapter Theory]` returns to the exact chapter topic.

### Phase 3: Teacher Role Enhancements & Verification
- [ ] Task 5: Teacher Presentation Prompts & CBSE Marking Callouts
- [ ] Task 6: Build Integration, 19 Golden Tests & Headless Browser Verification

### Checkpoint 3: Complete
- [ ] `node build.js` runs with 100% pass on all 19 Golden Tests.
- [ ] Dark & Light theme visual verification in Headless Chromium.
- [ ] Zero page scrolling outside the textbook reader pane.

---

## Risks and Mitigations
| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Overcrowding the main 100vh layout | High | Keep textbook in a dedicated top-level view (`#view-textbook`) rather than cramming into the visualizer pane. |
| Incomplete curriculum leaving gaps | Medium | Map topics 1:1 with NCERT Class 11 CS (Ch 5-10) and Class 12 Unit 3 (Stacks). |
| Disconnection between theory and code | High | Every single theory example has a 1-click `[▶ Open & Trace in Studio]` button. |
| Bundle size bloat | Low | Keep content in structured JSON/JS data objects without heavy external markdown libraries. |
