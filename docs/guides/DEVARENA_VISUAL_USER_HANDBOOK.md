# DevArena Studio — Visual User Handbook

> **A Practical, Visual Operating Guide With Actual Screen Controls**  
> *Tailored for Teachers, Students & Coding Interview Candidates*

---

## 1. Master Visual Tour

DevArena Studio is divided into two primary working panes:
- **Left Code Pane**: Monaco-style editor with line numbers, custom program creator, and presets selector.
- **Right Visualization Workspace**: Interactive timeline player, memory boxes, blackboard trace table, live flowchart, and curriculum tools.

![Top Header Navigation](file:///home/suraj/Devarena_code/screenshots/handbook/btn_header_full.png)

---

## 2. Visual Button & Control Catalog

### 1. `[▶ Run & Trace]` Execution Trigger
- **Shortcut:** `Ctrl + Enter`
- **Location:** Top-right corner of editor toolbar, and bottom-right below code input.
- **Action:** Compiles the Python code, records variable changes into execution snapshots, and resets the player scrubber to Step 1.

![Run & Trace Button](file:///home/suraj/Devarena_code/screenshots/handbook/btn_run_trace.png)

---

### 2. `[✏️ New / Custom]` & `[▼ Presets Library]`
- **Location:** Editor Toolbar Row 2.
- **`[✏️ New / Custom]`**: Clears the current preset and resets all visualizers for student coding.
- **`[▼ Presets Library]`**: Instantly loads any of the 26 pre-built curriculum programs (Star Patterns, Binary Search, Bubble Sort, Recursion, Pandas DataFrames).

![Editor Presets Toolbar](file:///home/suraj/Devarena_code/screenshots/handbook/btn_editor_toolbar.png)

---

### 3. Time-Travel Scrubber & Player Controls
- **Shortcuts:** `Space` (Play/Pause) • `←` (Step Back) • `→` (Step Forward) • `Home` (Reset)
- **Controls:**
  - `⏮`: Jump to Step 1.
  - `◀`: Step backward one line (undoes variable mutation in memory).
  - `▶`: Automated line-by-line playback.
  - `▶`: Step forward one line.
  - **Yellow Scrubber Slider:** Drag to jump to any loop iteration.
  - **SPEED Dropdown:** Switch between 0.5x Slow, 1.0x Normal, 2.5x Fast.
  - **📊 Trace Table:** Opens the CBSE exam blackboard dry-run table.
  - **⛶ Full View:** Expands the visualization workspace across the screen.

![Player Controls](file:///home/suraj/Devarena_code/screenshots/handbook/player_controls.png)

---

### 4. `[Friendly | Exam terms]` Terminology Switcher
- **Location:** Top Header.
- **Friendly Mode:** Uses intuitive physical analogies (variables as labeled storage boxes, call stack as cafeteria trays).
- **Exam Terms Mode:** Rewrites all story narratives and explanations using official CBSE Board Exam marking-scheme vocabulary (*"bound identifier to symbol table"*, *"evaluated condition to True"*).

![Friendly vs Exam Terms Toggle](file:///home/suraj/Devarena_code/screenshots/handbook/btn_mode_toggle.png)

---

### 5. Header Quick-Tool Buttons
- **`Present`**: Enters distraction-free, maximized projector mode with boosted contrast for classrooms.
- **`🎯 Exam Predictor`**: Launches interactive "Predict the Output" multiple-choice quiz questions.
- **`📋 CBSE Lab Record`**: Automatically drafts and prints official practical lab record sheets (Aim, Algorithm, Code, Output).
- **`📚 Concept Bridge`**: Opens an encyclopedia comparing beginners' analogies to formal technical definitions.

![Header Action Buttons](file:///home/suraj/Devarena_code/screenshots/handbook/btn_header_tools.png)

---

### 6. Visualizer Navigation Tabs
Switch between 10 dedicated tabs:
1. `📖 Story & Blackboard` (Natural language narrative + Blackboard dry-run matrix)
2. `⚡ Practice` (Interactive challenges with automated tests)
3. `🎓 Exam Tools` (Predictor, Lab Sheet, Concept Bridge hub)
4. `📊 Algorithms & Data Structures` (Array sorting bars, Binary search pointer tracking)
5. `🗺️ Live Code Flowchart` (Live SVG flowchart with glowing execution path)
6. `📈 Plot Output & IP` (Matplotlib charts & Pandas DataFrames)
7. `⚙️ Virtual Machine & CPU (PVM)` (Python bytecode disassembly & operand tray stack)
8. `📝 CBSE PYQs` (Previous Year Board Questions)
9. `💼 Interview Questions` (LeetCode-style patterns with progressive hints)
10. `🧩 Case-Based Questions` (Real-world CBSE case scenarios)

![Tab Navigation Bar](file:///home/suraj/Devarena_code/screenshots/handbook/tab_navigation_bar.png)

---

## 3. Track A: The Educator & Teacher's Manual

### Classroom Projection Recipe
1. Click **`Present`** in the top-right header (or press `F11`) to expand the studio for smartboard/projector viewing.
2. Click **`Exam terms`** on the toggle so students learn official board terminology.
3. Load any preset (e.g., **Nested Loops (i, j)** or **Recursion fact(4)**).
4. Set speed to **0.5x Slow** and press `Space` to play.

### Teaching Board Exam Dry-Runs (Blackboard Table)
- Click any row in the table during your lecture to rewind memory, flowcharts, and code highlights to that exact step.
- Point out the **Condition** column to show why a loop terminated.

![CBSE Blackboard Trace Table](file:///home/suraj/Devarena_code/screenshots/handbook/blackboard_trace_table.png)

### One-Click Practical Lab Records
1. Have the student write and run their code.
2. Click **`📋 CBSE Lab Record`** in the top header.
3. The studio auto-formats the **Aim**, **Algorithm**, **Code**, and **Verified Output**.
4. Click **Print / Save PDF** to generate an official sheet for external examiner signatures.

![CBSE Lab Record Modal](file:///home/suraj/Devarena_code/screenshots/handbook/modal_lab_record.png)

---

## 4. Track B: The Student's Self-Paced Companion

### Unmasking the "List Aliasing" Trap
When `b = a; b.append(30)` runs:
- Notice how both tags `🏷️ a` and `🏷️ b` point to the **same purple dashed heap container**.
- The alert warns: `(⚡ Both labels point to 1 object in memory!)`, visually explaining why `a` also changes.

![List Aliasing Memory Box](file:///home/suraj/Devarena_code/screenshots/handbook/memory_aliasing_trap.png)

### Live Code Flowcharts
Open the **🗺️ Live Code Flowchart** tab:
- As you press `→` to step, the active flowchart node glows cyan with an animated pulse.
- When an `if` condition is `False`, see the path physically bypass the body and jump to the `else` branch.

![Live Flowchart](file:///home/suraj/Devarena_code/screenshots/handbook/flowchart_live_panel.png)

### Pandas DataFrames (IP 065)
- In **Memory Boxes**, DataFrames display as a dedicated card showing rows × columns and column pill badges.
- In **PROGRAM OUTPUT (STDOUT)**, tables maintain strict monospace column alignment.

![Pandas DataFrame Card](file:///home/suraj/Devarena_code/screenshots/handbook/dataframe_memory_card.png)
![Monospace Terminal Output](file:///home/suraj/Devarena_code/screenshots/handbook/console_output_monospace.png)

---

## 5. Track C: Technical Interview & DSA Candidate Playbook

### Pattern Practice on the "Interview Questions" Tab
1. Open the **💼 Interview Questions** tab.
2. Select a pattern (Two Pointers, Monotonic Stack, Sliding Window, Binary Search, Graph BFS/DFS).
3. Use **Progressive Hints**: Reveal *Hint 1 (Pattern clue)*, then *Hint 2 (Complexity Target)* before checking the solution.
4. Click **"Load into Editor"** to immediately dry-run edge cases with custom inputs.

![Interview Questions Tab](file:///home/suraj/Devarena_code/screenshots/handbook/interview_questions_panel.png)

### Step-Backward Edge Case Debugging
1. Paste the failing test case into `main.py` and click **Run & Trace**.
2. Jump to where the assertion failed.
3. Press `←` to step backward line-by-line and inspect **Memory Boxes** to pinpoint the exact off-by-one boundary bug.

---

## 6. Keyboard Shortcuts Cheat Sheet

| Shortcut | Context | Action |
| :--- | :--- | :--- |
| `Ctrl + Enter` | Code Editor | Execute code & record dry run (**Run & Trace**) |
| `Space` | Global Workspace | Play / Pause automated timeline execution |
| `→` (Right Arrow) | Global Workspace | Step Forward one execution line |
| `←` (Left Arrow) | Global Workspace | Step Backward one execution line |
| `Home` | Global Workspace | Reset execution to Step 1 |
| `End` | Global Workspace | Jump to final execution state |
| `F11` or `Present` | Top Header | Toggle Fullscreen Presentation Mode |
| `Esc` | Full View / Modals | Exit Full View or close dialogs |
