# DevArena Studio — Universal User Guide & Handbook

> **The Definitive Handbook for Educators, Students, and Technical Interview Candidates**  
> *CBSE Class 11 & 12 Computer Science (083) • Informatics Practices (065) • Data Structures & Algorithms*

---

## Table of Contents
1. [Master Studio Walkthrough](#1-master-studio-walkthrough)
2. [Track A: The Educator & Teacher's Classroom Manual](#2-track-a-the-educator--teachers-classroom-manual)
3. [Track B: The Student's Self-Paced Study Companion](#3-track-b-the-students-self-paced-study-companion)
4. [Track C: The Technical Interview & DSA Candidate Playbook](#4-track-c-the-technical-interview--dsa-candidate-playbook)
5. [Feature Matrix by Audience](#5-feature-matrix-by-audience)
6. [Keyboard Shortcuts & Rapid Navigation Reference](#6-keyboard-shortcuts--rapid-navigation-reference)
7. [Curriculum Presets Library Reference](#7-curriculum-presets-library-reference)

---

## 1. Master Studio Walkthrough

DevArena Studio is an interactive, step-by-step visual execution studio designed to eliminate the "black box" of coding.

```
┌────────────────────────────────────────────────────────────────────────────────────────────────────┐
│ TOP NAVIGATION: [DevArena STUDIO]  [Visualize] [Practice] [Exam tools]   [Friendly|Exam] [Present] │
├────────────────────────────────────────┬───────────────────────────────────────────────────────────┤
│ LEFT PANE: CODE & PRESETS              │ RIGHT PANE: VISUALIZATION WORKSPACE                       │
│ • main.py Editor (Line numbering)      │ • Time-Travel Player (⏮  ◀  ▶  ▶  Scrubber  Speed: 1.0x)  │
│ • Toolbar: [▶ Run & Trace]             │ • Story Card: Plain-English + Code Explanation            │
│ • [✏️ New / Custom] [▼ Presets Library]│ • Memory Boxes: Local Scope, Heap Objects, DataFrames     │
│ • Engine Toggle: [⚡ Instant | 🐍 Real] │ • Program Output (STDOUT): Monospace Terminal Output      │
│ • Editor Gutter & Active Line Glow     │ • CBSE Blackboard Trace Table: Exam Dry-Run Matrix        │
│                                        │ • Tab Bar: [Story] [DS] [Flowchart] [Plot] [PVM] [PYQs]   │
└────────────────────────────────────────┴───────────────────────────────────────────────────────────┘
```

### 1.1 Key Workspace Controls
- **Code Editor**: Write or paste Python code. Features auto-indentation, line numbers, and active execution highlights.
- **Run & Trace (`Ctrl + Enter`)**: Compiles and executes code, capturing a complete timeline of variable mutations.
- **Time-Travel Scrubber**:
  - `Space`: Play or pause smooth animation.
  - `←` / `→`: Step backward or forward one line at a time.
  - `Home`: Reset to the very beginning (Step 1).
  - Drag Slider: Scrub through hundreds of loop iterations instantly.
- **Speed Selector**: Choose between `0.5x Slow` (classroom demonstration), `1.0x Normal`, and `2.5x Fast` (rapid loop skipping).
- **Engine Selector**:
  - `⚡ Instant Engine`: Compiles and executes standard Python algorithms in under **2 milliseconds**.
  - `🐍 Real Python Engine`: Executes full **CPython 3.14** via WebAssembly for data science (`pandas`, `matplotlib`, `datetime`). The studio automatically routes to Real Python when library imports are detected.

---

## 2. Track A: The Educator & Teacher's Classroom Manual

Designed for teachers conducting lectures in computer science labs, smart classrooms, or over online video streaming.

### 2.1 Setting Up for Classroom Lectures
1. **Activate Presentation Mode (`Present` Button)**:
   - Click **Present** in the top header (or press `F11`).
   - The UI maximizes to fill the smartboard or projector screen, boosting font sizes and hiding browser clutter.
2. **Switch to Board Exam Terminology**:
   - In the top header, switch the toggle from **Friendly** to **Exam terms**.
   - Story explanations will immediately adopt official CBSE marking scheme phrasing (e.g., *"Assignment statement: bound identifier 'total' to integer 15 in symbol table"*).
3. **Control Demonstration Pacing**:
   - Set speed to **0.5x Slow** for automated playback during introductory explanations.
   - Use the `Space` key to pause exactly at critical decision points (e.g., inside an `if` branch or before a recursive call).

### 2.2 Teaching Board Exam "Dry Runs" with the Blackboard Trace Table
CBSE CS (083) board examinations assign significant marks to **dry-run question analysis** (finding outputs of nested loops, while loops, and conditionals).

```
CBSE Blackboard Trace Table (Standard Exam Format)
┌────────┬──────┬────────────────────────┬───────────┬────────────────────┬───────────┬────────────────┐
│ STEP # │ LINE │ STATEMENT              │ ITERATION │ VARIABLES MODIFIED │ CONDITION │ PRINTED OUTPUT │
├────────┼──────┼────────────────────────┼───────────┼────────────────────┼───────────┼────────────────┤
│ 1      │ 1    │ total = 0              │ —         │ total = 0          │ —         │ —              │
│ 2      │ 2    │ for i in range(1, 4):  │ Round 1   │ i = 1              │ True      │ —              │
│ 3      │ 3    │     total += i         │ Round 1   │ total = 1          │ —         │ —              │
│ 4      │ 2    │ for i in range(1, 4):  │ Round 2   │ i = 2              │ True      │ —              │
│ 5      │ 3    │     total += i         │ Round 2   │ total = 3          │ —         │ —              │
└────────┴──────┴────────────────────────┴───────────┴────────────────────┴───────────┴────────────────┘
```

- **Interactive Row Selection**: Click **any row** in the trace table during a lecture to jump the visualizer straight to that exact historical moment in memory!
- **Tracing Conditions**: The **Condition** column clearly marks why an `if` statement executed or why a `while` loop terminated (`False`).

### 2.3 Generating Practical Lab Records Instantly
At the end of a programming lab, teachers often spend hours verifying handwritten practical records:
1. Load any preset or enter student code.
2. Click **📋 CBSE Lab Record** in the top navigation.
3. The studio automatically formats an official practical lab report containing:
   - **Experiment Title & Objective (Aim)**
   - **Formal Step-by-Step Algorithm**
   - **Formatted Python Source Code**
   - **Verified Console Output**
4. Click **Print / Save PDF** to generate ready-to-sign student lab record sheets.

### 2.4 Utilizing the 26 Curriculum Presets
Click **▼ Presets** in the toolbar to access all 26 verified CBSE programs grouped into 4 syllabus categories:
- **Core (8)**: Variables & Math, Star Patterns, Nested Loops, If/Elif/Else, List Aliasing Trap, Functions & Scope, Recursion `fact(4)`, While Countdown.
- **Algorithms (7)**: Linear Search, Binary Search, Bubble Sort, Selection Sort, Insertion Sort, Quick Sort, Merge Sort.
- **Data Structures (7)**: Stack LIFO, Queue FIFO, Next Greater Element, Graph BFS (List), Graph DFS (List), Graph BFS (Nodes), Graph DFS (OOP).
- **Informatics Practices (4)**: Comparative Bar Chart, Quarterly Line Plot, Score Histogram, Pandas DataFrame Plot.

---

## 3. Track B: The Student's Self-Paced Study Companion

Designed for Class 11 & 12 students learning independently, doing homework, or preparing for board practicals.

### 3.1 Demystifying Python Memory: Variables & List Aliasing
Students often struggle with Python's reference semantics. DevArena makes memory concrete:
- **Primitive Variables**: Numbers and strings appear as standalone cards displaying their current values.
- **List Aliasing (The Trap)**:
  ```python
  a = [10, 20]
  b = a
  b.append(30)
  print(a)  # Why is a also [10, 20, 30]?
  ```
  In DevArena's **Memory Boxes**, you will see a single purple dashed box: **Heap Object #101**. Both tags `a` and `b` point to this same object, accompanied by the alert:  
  *⚡ Both labels point to 1 object in memory!*  
  This visual proof eliminates confusion instantly.

### 3.2 Stepping Through Recursion & Call Stacks
When studying recursive functions like `fact(n)`:
1. Load the **Recursion fact(4)** preset.
2. Step through the execution and watch the **Call Stack** panel.
3. Each recursive call adds a new physical tray:
   - `Frame #1: fact(n=4) [Locals: {n: 4}]`
   - `Frame #2: fact(n=3) [Locals: {n: 3}]`
   - `Frame #3: fact(n=2) [Locals: {n: 2}]`
   - `Frame #4: fact(n=1) [Base Case Reached]`
4. Watch how the stack unwinds in reverse (LIFO order), returning values back down the chain.

### 3.3 Mastering CBSE Class 12 IP (065): Pandas & Matplotlib
For Informatics Practices students:
1. Open the **📈 Plot Output & IP** tab.
2. Write Pandas code:
   ```python
   import pandas as pd
   data = {'Student': ['Aarav', 'Diya', 'Ishaan'], 'Marks': [92, 88, 95]}
   df = pd.DataFrame(data)
   print(df)
   ```
3. Look at the **Memory Boxes**:
   - `df` appears as a dedicated **DataFrame Card**: `⚡ 3 rows × 2 columns`, with column pills `[Student]` and `[Marks]`.
4. In **PROGRAM OUTPUT (STDOUT)**:
   - The table renders with monospaced column alignment, exactly like an authentic terminal.
5. In **Plot Output**:
   - When calling `df.plot(kind='bar')`, Matplotlib renders high-resolution plots directly in your browser without requiring extra software!

### 3.4 Self-Assessment with the "Exam Predictor" Quiz
1. Click **🎯 Exam Predictor** in the header.
2. The studio generates a code snippet and asks: *"What will this code print?"*
3. Enter your prediction. If incorrect, the studio highlights the exact line where your mental trace diverged from reality!

---

## 4. Track C: The Technical Interview & DSA Candidate Playbook

Designed for software engineers and college graduates preparing for technical interviews, LeetCode, or competitive programming contests.

### 4.1 Practicing on the "Interview Questions" Tab
Click the **💼 Interview Questions** tab in the right pane:
- Explore curated problem sets grouped by pattern:
  - **Arrays & Two Pointers**: Two Sum, Container With Most Water, Trapping Rain Water.
  - **Fast & Slow Pointers**: Linked List Cycle Detection.
  - **Sliding Window**: Longest Substring Without Repeating Characters.
  - **Stacks & Monotonic Deques**: Valid Parentheses, Next Greater Element, Min Stack.
  - **Graph Traversals**: BFS Level-Order, DFS Cycle Finding, Connected Components.
  - **Binary Search**: Peak Element, Search in Rotated Sorted Array.
- **Progressive Hint System**: Avoid looking up solutions immediately. Reveal Hint 1 (Pattern clue), Hint 2 (Approach sketch), and finally the optimal solution.
- **"Load into Editor" Action**: Instantly injects the interview code into the editor to trace it live with custom test inputs!

### 4.2 Algorithm Animation Plugins
When running algorithms from the library, DevArena Studio activates specialized **visualizer plugins** in the **Algorithms & Data Structures** tab:
- **Binary Search**: Watch `low`, `mid`, and `high` pointers move dynamically. The visualizer highlights the active search space and grays out rejected halves.
- **Sorting Algorithms**:
  - **Bubble Sort**: Adjacent array bars highlight red during comparison and swap with sound effects.
  - **Selection Sort**: Unsorted partition marker advances as minimum elements are selected.
  - **Quick Sort**: Displays the pivot element in gold, with partition pointers scanning from left and right.
  - **Merge Sort**: Visualizes recursive divide-and-conquer sub-arrays recombining in sorted order.
- **Graph BFS & DFS**:
  - Live node graphs with glowing edges.
  - Active visited set and queue/stack state update in real-time.

### 4.3 Time & Space Complexity Auditing
In the **⚙️ Virtual Machine & CPU (PVM)** tab:
- Inspect real Python Virtual Machine bytecode instructions (`LOAD_FAST`, `BINARY_OP`, `COMPARE_OP`, `POP_JUMP_IF_FALSE`).
- Count exact instruction executions across different inputs to empirically verify theoretical $O(N)$ vs $O(N^2)$ time complexity.
- Observe heap memory allocation patterns to analyze auxiliary space complexity.

### 4.4 Debugging Complex Edge Cases
When an algorithm fails a tricky interview test case:
1. Paste the failing input into `main.py`.
2. Click **Run & Trace**.
3. Use the **Time-Travel Scrubber** to jump to the exact step where an invariant was broken.
4. Step backward with the `←` key to observe which variable assignment caused the corruption.

---

## 5. Feature Matrix by Audience

| Feature / Tool | Primary Audience | Key Benefit |
| :--- | :--- | :--- |
| **Present Mode (Fullscreen)** | Teachers | Enlarges font size, maximizes contrast, and hides editor panels for smartboard lectures. |
| **Exam Terms Toggle** | Teachers & Students | Aligns step narratives with official CBSE Board Exam marking schemes. |
| **Blackboard Trace Table** | Teachers & Students | Auto-generates standard 7-column board exam dry-run tables. |
| **CBSE Lab Record Generator** | Teachers & Students | One-click export of complete, formatted practical lab sheets (Aim, Algorithm, Code, Output). |
| **Live SVG Flowchart** | Students | Synchronously visualizes loops, branches, and function jumps in vector graphics. |
| **List Aliasing Trap Visualizer** | Students | Visually distinguishes shared heap pointers from distinct list objects. |
| **Pandas & Matplotlib Tab** | Students (IP 065) | Native DataFrame inspections and offline chart rendering. |
| **Interview Questions Tab** | Interview Candidates | Curated LeetCode patterns with progressive hints and test-case dry runs. |
| **Algorithm Animation Plugins** | Interview Candidates | Dynamic pointer tracking (Binary Search) and array bar swaps (Sorting). |
| **Virtual Machine & CPU (PVM)** | Interview Candidates | Step-by-step bytecode disassembly and operand tray stack inspection. |

---

## 6. Keyboard Shortcuts & Rapid Navigation Reference

Master these shortcuts for efficient teaching, studying, or coding:

| Shortcut | Context | Action |
| :--- | :--- | :--- |
| `Ctrl + Enter` | Code Editor | Execute code & record dry run (**Run & Trace**) |
| `Space` | Global Workspace | Play or Pause automated timeline execution |
| `→` (Right Arrow) | Global Workspace | Step Forward one execution line |
| `←` (Left Arrow) | Global Workspace | Step Backward one execution line |
| `Home` | Global Workspace | Reset execution to the very beginning (Step 1) |
| `End` | Global Workspace | Jump to final execution state |
| `F11` or `Present` | Top Header | Toggle Fullscreen Presentation Mode |
| `Esc` | Full View / Modals | Exit Full View or close open dialogs |
| `Ctrl + F` | Code Editor | Search within student Python code |

---

## 7. Curriculum Presets Library Reference

All 26 preloaded presets are verified for syntax accuracy and algorithmic fidelity:

### Core Python (Class 11 CS 083)
1. `baseTax`: Variables & Math (Tax and discount arithmetic)
2. `starPattern`: Nested loop geometric star pyramid
3. `nestedLoops`: Nested loops coordinate iteration `(i, j)`
4. `ifElse`: Grade calculation using `if / elif / else` branches
5. `aliasing`: The classic list assignment reference trap (`b = a`)
6. `funcCall`: Function definition, parameters, and variable scope
7. `recursion`: Factorial calculation `fact(4)` with call stack tracking
8. `whileLoop`: While countdown iteration and loop termination

### Classic Algorithms (Class 12 CS 083)
9. `linearSearch`: Sequential array searching
10. `binarySearch`: Logarithmic divide-and-conquer search with pointer visualization
11. `bubbleSort`: Adjacent element comparison and swapping animation
12. `selectionSort`: Minimum element extraction sorting
13. `insertionSort`: In-place sorted subarray insertion
14. `quickSort`: Pivot-based divide-and-conquer partitioning
15. `mergeSort`: Two-way merge sort visualization

### Data Structures (Class 12 CS 083)
16. `stackDS`: Stack LIFO operations (`push`, `pop`, `peek`)
17. `queueDS`: Queue FIFO operations with list indexing
18. `nextGreater`: Monotonic stack algorithm for next greater elements
19. `graphBFS`: Breadth-First Search using adjacency list and visited queue
20. `graphDFS`: Depth-First Search using recursion and visited set
21. `graphBFSNodes`: Node-object graph level-order traversal
22. `graphDFSOOP`: Object-Oriented graph node traversal with backtracking

### Informatics Practices (Class 11 & 12 IP 065)
23. `ipBarChart`: Matplotlib comparative categorical bar chart
24. `ipLinePlot`: Quarterly financial trends line plot
25. `ipHistogram`: Student marks distribution histogram
26. `ipPandasPlot`: Pandas DataFrame creation, manipulation, and plotting

---

## 8. Offline Operation & Standalone Distribution

DevArena Studio is completely self-contained:
- **Zero Internet Required**: Double-click `dist/index.html` on any Windows, Mac, or Linux computer to run offline.
- **Zero Installation**: Runs in any modern browser (Chrome, Edge, Firefox, Safari) without installing Python, Node.js, or browser extensions.
- **Safe Sandboxed Execution**: Student code runs in a sandboxed client environment with no access to the host computer's local files or system commands.
