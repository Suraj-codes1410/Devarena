/**
 * DevArena Studio - Visual User Handbook PDF Generator (With Embedded Screenshots)
 * scripts/generate_visual_handbook_pdf.js
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const GUIDES_DIR = path.join(ROOT, 'docs', 'guides');
const SCREENSHOT_DIR = path.join(ROOT, 'screenshots', 'handbook');
const PDF_PATH = path.join(GUIDES_DIR, 'DEVARENA_VISUAL_USER_HANDBOOK.pdf');
const HTML_PATH = path.join(GUIDES_DIR, 'DEVARENA_VISUAL_USER_HANDBOOK.html');
const MD_PATH = path.join(GUIDES_DIR, 'DEVARENA_VISUAL_USER_HANDBOOK.md');
const ARTIFACT_DIR = '/home/suraj/.gemini/antigravity-cli/brain/9936eb4d-ecdc-4e52-91bf-a5979b8a8f20';

function loadBase64Img(filename) {
  const p = path.join(SCREENSHOT_DIR, filename);
  if (!fs.existsSync(p)) return '';
  const buf = fs.readFileSync(p);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

// Pre-load all screenshots
const IMGS = {
  headerFull: loadBase64Img('btn_header_full.png'),
  headerTools: loadBase64Img('btn_header_tools.png'),
  modeToggle: loadBase64Img('btn_mode_toggle.png'),
  presentMode: loadBase64Img('btn_present_mode.png'),
  editorToolbar: loadBase64Img('btn_editor_toolbar.png'),
  runTrace: loadBase64Img('btn_run_trace.png'),
  customProgram: loadBase64Img('btn_custom_program.png'),
  playerControls: loadBase64Img('player_controls.png'),
  playerButtons: loadBase64Img('player_buttons_group.png'),
  playerScrubber: loadBase64Img('player_scrubber_wrap.png'),
  playerSpeed: loadBase64Img('player_speed_select.png'),
  tabBar: loadBase64Img('tab_navigation_bar.png'),
  memoryAliasing: loadBase64Img('memory_aliasing_trap.png'),
  blackboardTable: loadBase64Img('blackboard_trace_table.png'),
  flowchartLive: loadBase64Img('flowchart_live_panel.png'),
  interviewPanel: loadBase64Img('interview_questions_panel.png'),
  dataframeCard: loadBase64Img('dataframe_memory_card.png'),
  consoleMonospace: loadBase64Img('console_output_monospace.png'),
  modalLabRecord: loadBase64Img('modal_lab_record.png'),
  modalConceptBridge: loadBase64Img('modal_concept_bridge.png')
};

// Generate complete HTML document
function generateHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>DevArena Studio — Visual User Handbook</title>
  <style>
    @page {
      size: A4;
      margin: 14mm 12mm 14mm 12mm;
    }

    * { box-sizing: border-box; }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 9.3pt;
      line-height: 1.5;
      color: #1f2937;
      background: #ffffff;
      margin: 0;
      padding: 0;
    }

    /* Cover / Header Section */
    .cover-card {
      background: linear-gradient(135deg, #090d16 0%, #1e293b 100%);
      color: #ffffff;
      border-radius: 8px;
      padding: 22px 24px;
      margin-bottom: 20px;
      border: 1px solid #334155;
      page-break-after: avoid;
    }

    .cover-badge-row {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }

    .badge {
      display: inline-block;
      font-size: 7.2pt;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      padding: 3px 8px;
      border-radius: 4px;
    }
    .badge-blue   { background: #38bdf8; color: #090d16; }
    .badge-green  { background: #10b981; color: #ffffff; }
    .badge-amber  { background: #f59e0b; color: #090d16; }
    .badge-purple { background: #a855f7; color: #ffffff; }

    .cover-title {
      font-size: 20pt;
      font-weight: 800;
      letter-spacing: -0.02em;
      margin: 0 0 6px 0;
      color: #f8fafc;
    }

    .cover-subtitle {
      font-size: 10pt;
      color: #94a3b8;
      margin: 0 0 14px 0;
      line-height: 1.4;
    }

    .cover-meta {
      display: flex;
      gap: 18px;
      font-size: 7.8pt;
      color: #cbd5e1;
      border-top: 1px solid #334155;
      padding-top: 10px;
      flex-wrap: wrap;
    }

    .cover-meta strong { color: #38bdf8; }

    /* Section Headings */
    h2.section-title {
      font-size: 13pt;
      font-weight: 800;
      color: #0f172a;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 4px;
      margin-top: 24px;
      margin-bottom: 12px;
      page-break-after: avoid;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    h3.sub-title {
      font-size: 10.5pt;
      font-weight: 700;
      color: #1e293b;
      margin-top: 16px;
      margin-bottom: 6px;
      page-break-after: avoid;
    }

    p {
      margin: 0 0 8px 0;
      text-align: justify;
    }

    /* Visual Control Cards */
    .control-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 3.5px solid #0284c7;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      page-break-inside: avoid;
    }

    .control-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      flex-wrap: wrap;
      gap: 6px;
    }

    .control-name {
      font-size: 9.8pt;
      font-weight: 700;
      color: #0f172a;
    }

    .control-shortcut {
      background: #e2e8f0;
      color: #334155;
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 7.6pt;
      padding: 2px 6px;
      border-radius: 4px;
      font-weight: 700;
    }

    .img-frame {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #0f172a;
      padding: 4px;
      margin: 8px 0;
      text-align: center;
      overflow: hidden;
      display: inline-block;
      max-width: 100%;
    }

    .img-frame img {
      max-width: 100%;
      height: auto;
      display: block;
      border-radius: 4px;
      margin: 0 auto;
    }

    .img-caption {
      font-size: 7.2pt;
      color: #64748b;
      margin-top: 3px;
      text-align: center;
      font-style: italic;
    }

    .action-steps {
      margin: 6px 0 6px 0;
      padding-left: 18px;
    }

    .action-steps li {
      margin-bottom: 3px;
      line-height: 1.45;
    }

    .action-steps li strong {
      color: #0369a1;
    }

    /* Callout Boxes */
    .callout {
      border-radius: 6px;
      padding: 8px 12px;
      margin: 10px 0;
      font-size: 8.6pt;
      page-break-inside: avoid;
    }

    .callout-blue   { background: #f0f9ff; border: 1px solid #bae6fd; color: #0369a1; }
    .callout-green  { background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; }
    .callout-amber  { background: #fffbeb; border: 1px solid #fde68a; color: #b45309; }
    .callout-purple { background: #faf5ff; border: 1px solid #e9d5ff; color: #7e22ce; }

    /* Tables */
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.2pt;
      margin: 10px 0;
      page-break-inside: avoid;
    }

    .doc-table th {
      background: #0f172a;
      color: #f8fafc;
      font-weight: 700;
      padding: 6px 8px;
      border: 1px solid #334155;
      text-align: left;
    }

    .doc-table td {
      padding: 6px 8px;
      border: 1px solid #e2e8f0;
      vertical-align: top;
      line-height: 1.35;
    }

    .doc-table tr:nth-child(even) td {
      background: #f8fafc;
    }

    .code-snippet {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 8pt;
      background: #1e2227;
      color: #98c379;
      padding: 6px 10px;
      border-radius: 4px;
      margin: 6px 0;
      display: block;
      white-space: pre;
    }
  </style>
</head>
<body>

  <!-- COVER TITLE -->
  <div class="cover-card">
    <div class="cover-badge-row">
      <span class="badge badge-blue">Official Handbook</span>
      <span class="badge badge-green">Teachers / Smartboard</span>
      <span class="badge badge-amber">Students / Self-Study</span>
      <span class="badge badge-purple">Interview / LeetCode</span>
    </div>
    <h1 class="cover-title">DevArena Studio: Visual User Handbook</h1>
    <div class="cover-subtitle">Visual, Step-by-Step Operating Guide With Actual Screen Controls for Teachers, Students &amp; Coding Candidates</div>
    <div class="cover-meta">
      <span><strong>Curriculum:</strong> CBSE Class 11 &amp; 12 CS (083) / IP (065)</span>
      <span><strong>Execution:</strong> CPython 3.14 WASM + Instant JS</span>
      <span><strong>Offline Mode:</strong> 100% Client-Side file://</span>
    </div>
  </div>

  <!-- SECTION 1: MASTER VISUAL TOUR -->
  <h2 class="section-title">1. Master Visual Tour of the Application Interface</h2>
  <p>DevArena Studio is divided into two primary working panes: the <strong>Left Code Pane</strong> (where you type or load Python programs) and the <strong>Right Visualization Workspace</strong> (where code execution is unrolled into step-by-step memory changes, board exam trace tables, and live flowcharts).</p>

  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.headerFull}" alt="Top Header Navigation">
    <div class="img-caption">Figure 1.1: Top Header Navigation Bar with Brand, Terminology Toggle, Presentation Mode, and Exam Tools</div>
  </div>

  <!-- SECTION 2: THE BUTTON & TOOLBAR CATALOG (WITH SCREENSHOTS) -->
  <h2 class="section-title">2. Visual Button &amp; Control Catalog</h2>
  <p>Every major button and control in the application is documented below with its exact visual appearance, location, and operational function:</p>

  <!-- Control 1: Run & Trace -->
  <div class="control-card">
    <div class="control-header">
      <span class="control-name">1. [▶ Run &amp; Trace] Execution Trigger</span>
      <span class="control-shortcut">Ctrl + Enter</span>
    </div>
    <div style="display: flex; gap: 14px; align-items: center;">
      <div class="img-frame" style="flex-shrink: 0;">
        <img src="${IMGS.runTrace}" alt="Run & Trace Button">
      </div>
      <div>
        <p><strong>Where to find:</strong> Top-right corner of the editor toolbar, and bottom-right below the code input.</p>
        <p><strong>What it does:</strong> Compiles the current Python code, checks for syntax errors, and runs the script through the AST execution engine. In under 2 milliseconds, it records a complete timeline of variable changes, call stack frames, and printed lines, resetting the scrubber to Step 1.</p>
      </div>
    </div>
  </div>

  <!-- Control 2: Custom Program vs Presets -->
  <div class="control-card">
    <div class="control-header">
      <span class="control-name">2. [✏️ New / Custom] &amp; [▼ Presets Library] Toolbar</span>
      <span class="control-shortcut">Editor Toolbar Row 2</span>
    </div>
    <div class="img-frame" style="width: 100%;">
      <img src="${IMGS.editorToolbar}" alt="Editor Presets Toolbar">
      <div class="img-caption">Figure 2.1: Editor header bar with custom program creator and curriculum presets dropdown</div>
    </div>
    <ul class="action-steps">
      <li><strong>[✏️ New / Custom] Button:</strong> Clears the current preset, gives you an empty editor scratchpad, and resets all visualizers so you can write custom code from scratch.</li>
      <li><strong>[▼ Presets Library] Dropdown:</strong> Instantly loads any of the <strong>26 pre-built curriculum programs</strong> (e.g. Star Patterns, Binary Search, Bubble Sort, Recursion, Pandas DataFrames) with verified syntax and pre-configured algorithm animations.</li>
    </ul>
  </div>

  <!-- Control 3: Time-Travel Player Controls -->
  <div class="control-card">
    <div class="control-header">
      <span class="control-name">3. Time-Travel Scrubber &amp; Player Bar</span>
      <span class="control-shortcut">Space (Play/Pause) • ← (Back) • → (Next)</span>
    </div>
    <div class="img-frame" style="width: 100%;">
      <img src="${IMGS.playerControls}" alt="Player Controls and Scrubber">
      <div class="img-caption">Figure 2.2: Time-travel player controls with step buttons, scrubber slider, speed dropdown, and full-view triggers</div>
    </div>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 6px;">
      <div>
        <p><strong>Step Navigation:</strong></p>
        <ul class="action-steps">
          <li><strong>⏮ (Home):</strong> Jump straight back to Step 1.</li>
          <li><strong>◀ (Left Arrow):</strong> Step backward 1 line (undoes variable mutation in memory).</li>
          <li><strong>▶ (Space):</strong> Play automatic execution or pause.</li>
          <li><strong>▶ (Right Arrow):</strong> Step forward 1 line.</li>
        </ul>
      </div>
      <div>
        <p><strong>Timeline &amp; Display:</strong></p>
        <ul class="action-steps">
          <li><strong>Yellow Scrubber Slider:</strong> Drag directly to jump to any loop iteration.</li>
          <li><strong>SPEED Dropdown:</strong> Switch between 0.5x Slow, 1.0x Normal, 2.5x Fast.</li>
          <li><strong>📊 Trace Table:</strong> Opens the CBSE exam blackboard dry-run table.</li>
          <li><strong>⛶ Full View:</strong> Expands the visualization workspace across the screen.</li>
        </ul>
      </div>
    </div>
  </div>

  <!-- Control 4: Terminology Mode Toggle -->
  <div class="control-card">
    <div class="control-header">
      <span class="control-name">4. [Friendly | Exam terms] Dual Terminology Switcher</span>
      <span class="control-shortcut">Top Header</span>
    </div>
    <div style="display: flex; gap: 14px; align-items: center;">
      <div class="img-frame" style="flex-shrink: 0;">
        <img src="${IMGS.modeToggle}" alt="Friendly vs Exam Terms Toggle">
      </div>
      <div>
        <p><strong>Friendly Mode:</strong> Uses intuitive physical analogies (variables as labeled storage boxes, call stack as cafeteria trays, lists as train carriages). Ideal for Class 11 beginners.</p>
        <p><strong>Exam Terms Mode:</strong> Rewrites all story narratives and explanations using official CBSE Board Exam marking-scheme vocabulary (<em>"bound identifier to symbol table"</em>, <em>"evaluated boolean condition to True"</em>).</p>
      </div>
    </div>
  </div>

  <!-- Control 5: Top Header Actions -->
  <div class="control-card">
    <div class="control-header">
      <span class="control-name">5. Header Quick-Tool Buttons</span>
      <span class="control-shortcut">Top Navigation Header</span>
    </div>
    <div class="img-frame" style="width: 100%;">
      <img src="${IMGS.headerTools}" alt="Top Header Action Tools">
      <div class="img-caption">Figure 2.3: Quick-launch tools for Present Mode, Exam Predictor, CBSE Lab Record, and Concept Bridge</div>
    </div>
    <ul class="action-steps">
      <li><strong>Present Button:</strong> Enters distraction-free, maximized projector mode with boosted contrast for classrooms.</li>
      <li><strong>🎯 Exam Predictor:</strong> Launches interactive "Predict the Output" multiple-choice quiz questions.</li>
      <li><strong>📋 CBSE Lab Record:</strong> Automatically drafts and prints official practical lab record sheets (Aim, Algorithm, Code, Output).</li>
      <li><strong>📚 Concept Bridge:</strong> Opens an encyclopedia comparing beginners' analogies to formal technical definitions.</li>
    </ul>
  </div>

  <!-- Control 6: Visualizer Navigation Tabs -->
  <div class="control-card">
    <div class="control-header">
      <span class="control-name">6. Visualizer Navigation Tabs</span>
      <span class="control-shortcut">Tab Bar</span>
    </div>
    <div class="img-frame" style="width: 100%;">
      <img src="${IMGS.tabBar}" alt="Visualizer Navigation Tabs">
      <div class="img-caption">Figure 2.4: 10 dedicated visualizer tabs covering dry-runs, data structures, flowcharts, plots, and interview practice</div>
    </div>
  </div>

  <!-- SECTION 3: TRACK A - THE EDUCATOR'S MANUAL -->
  <h2 class="section-title">3. Track A: The Educator &amp; Teacher's Classroom Manual</h2>
  <div class="callout callout-green">
    <strong>Audience:</strong> Computer Science &amp; Informatics Practices Teachers, Lab Instructors, Lecturers.
  </div>

  <h3 class="sub-title">Recipe 1: Setting Up a Classroom Lecture on a Smartboard / Projector</h3>
  <ol class="action-steps">
    <li>Click <strong>Present</strong> in the top-right header (or press <code>F11</code>). The studio expands to full screen with high-contrast text visible from the back of the classroom.</li>
    <li>Click <strong>Exam terms</strong> on the terminology toggle so students learn official board terminology.</li>
    <li>Load any syllabus preset (e.g., <strong>Nested Loops (i, j)</strong> or <strong>Recursion fact(4)</strong>).</li>
    <li>Set speed to <strong>0.5x Slow</strong> and press <code>Space</code> to play. As code runs, pause at critical branch points to ask the class what will happen next.</li>
  </ol>

  <h3 class="sub-title">Recipe 2: Teaching Board Exam "Dry Run" Questions Using the Blackboard Table</h3>
  <p>In CBSE Board Exams, students must solve dry-run questions by creating trace tables on paper. DevArena Studio generates this table live:</p>
  
  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.blackboardTable}" alt="CBSE Blackboard Trace Table">
    <div class="img-caption">Figure 3.1: CBSE Blackboard Trace Table with 7 official board exam columns and active step highlight</div>
  </div>

  <ul class="action-steps">
    <li><strong>Row Click Rewind:</strong> Click any row in the table during your lecture. The studio immediately rewinds memory, flowcharts, and code highlights to that exact step!</li>
    <li><strong>Condition Tracking:</strong> Show students how the <em>Condition</em> column proves why a loop terminated (when it evaluates to <code>False</code>).</li>
  </ul>

  <h3 class="sub-title">Recipe 3: One-Click Printable CBSE Practical Lab Records</h3>
  <p>Save hours of manual grading and student record verification at the end of practical lab sessions:</p>
  
  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.modalLabRecord}" alt="CBSE Practical Lab Record Modal">
    <div class="img-caption">Figure 3.2: Auto-formatted CBSE Practical Lab Record ready for PDF export and student submission</div>
  </div>

  <ol class="action-steps">
    <li>Have the student write and run their lab program in the editor.</li>
    <li>Click <strong>📋 CBSE Lab Record</strong> in the top header.</li>
    <li>The studio automatically populates:
      <ul>
        <li><strong>Experiment Aim &amp; Title</strong></li>
        <li><strong>Formal Step-by-Step Algorithm</strong></li>
        <li><strong>Formatted Python Source Code</strong></li>
        <li><strong>Actual Verified Output from the Execution</strong></li>
      </ul>
    </li>
    <li>Click <strong>Print / Save PDF</strong> to create an official document ready for external examiner signatures.</li>
  </ol>

  <!-- SECTION 4: TRACK B - THE STUDENT'S SELF-PACED GUIDE -->
  <h2 class="section-title">4. Track B: The Student's Self-Paced Study Companion</h2>
  <div class="callout callout-amber">
    <strong>Audience:</strong> CBSE Class 11 &amp; 12 CS (083) and IP (065) Students preparing for board practicals &amp; exams.
  </div>

  <h3 class="sub-title">Recipe 1: Unmasking the Classic "List Aliasing" Trap</h3>
  <p>Many students lose marks because they assume <code>b = a</code> creates a new independent copy of a list. In Python, both variables point to the same list in heap memory:</p>

  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.memoryAliasing}" alt="List Aliasing Memory Box">
    <div class="img-caption">Figure 4.1: DevArena Memory Box showing shared Heap Object #101 with yellow dual-pointer alert</div>
  </div>

  <ul class="action-steps">
    <li>Load preset <strong>List Aliasing (Trap)</strong>.</li>
    <li>Step to line 3: <code>b.append(30)</code>.</li>
    <li>Notice how DevArena puts both tags <code>🏷️ a</code> and <code>🏷️ b</code> on the <strong>exact same dashed purple container</strong>.</li>
    <li>The alert explicitly warns: <em>(⚡ Both labels point to 1 object in memory!)</em>, proving why <code>print(a)</code> displays <code>[10, 20, 30]</code>!</li>
  </ul>

  <h3 class="sub-title">Recipe 2: Stepping Through Live Code Flowcharts</h3>
  <p>When studying complex nested loops, switch to the <strong>🗺️ Live Code Flowchart</strong> tab:</p>

  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.flowchartLive}" alt="Live Code Flowchart">
    <div class="img-caption">Figure 4.2: Dynamic SVG Flowchart with synchronously glowing cyan node marking active execution path</div>
  </div>

  <p>As you press the <code>→</code> key to step forward, the active flowchart node glows cyan with an animated pulse. When an <code>if</code> condition evaluates to <code>False</code>, you see the flowchart physically bypass the body and jump to the <code>else</code> branch!</p>

  <h3 class="sub-title">Recipe 3: Mastering Informatics Practices (IP 065) Pandas DataFrames</h3>
  <p>For Class 12 IP students, DevArena Studio includes native WebAssembly Pandas support:</p>

  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.dataframeCard}" alt="Dedicated Pandas DataFrame Memory Box">
    <div class="img-caption">Figure 4.3: Dedicated DataFrame Memory Card displaying shape badge (3x3) and column pills</div>
  </div>

  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.consoleMonospace}" alt="Monospace Pandas Terminal Output">
    <div class="img-caption">Figure 4.4: Perfectly aligned monospace terminal output preserving ASCII table column formatting</div>
  </div>

  <ul class="action-steps">
    <li>In <strong>Memory Boxes</strong>, <code>df</code> displays as a dedicated <strong>DATAFRAME (3×3)</strong> card showing total rows, columns, and pill badges for every column name (<code>[Name]</code>, <code>[Age]</code>, <code>[City]</code>).</li>
    <li>In <strong>Program Output (STDOUT)</strong>, ASCII tables preserve fixed-width character spacing with no distorted line prompts.</li>
    <li>Switch to the <strong>📈 Plot Output &amp; IP</strong> tab to inspect real Matplotlib charts generated from <code>df.plot()</code> calls!</li>
  </ul>

  <!-- SECTION 5: TRACK C - TECHNICAL INTERVIEW PLAYBOOK -->
  <h2 class="section-title">5. Track C: The Technical Interview &amp; DSA Candidate Playbook</h2>
  <div class="callout callout-purple">
    <strong>Audience:</strong> Software Engineering Candidates, LeetCode Practitioners, Competitive Programmers.
  </div>

  <h3 class="sub-title">Recipe 1: Pattern-Based DSA Practice on the "Interview Questions" Tab</h3>
  <p>Click the <strong>💼 Interview Questions</strong> tab in the right pane to access curated coding interview patterns:</p>

  <div class="img-frame" style="width: 100%;">
    <img src="${IMGS.interviewPanel}" alt="Interview Questions Tab">
    <div class="img-caption">Figure 5.1: Interview Questions Hub with curated patterns, progressive hints, and one-click editor injection</div>
  </div>

  <ol class="action-steps">
    <li><strong>Select a Pattern:</strong> Choose from Two Pointers (Container With Most Water), Monotonic Stack (Next Greater Element), Sliding Window, or Binary Search.</li>
    <li><strong>Use Progressive Hints:</strong> Don't look at the answer immediately! Reveal <em>Hint 1 (Pattern Clue)</em>, then <em>Hint 2 (Complexity Target)</em> before revealing the full optimal solution.</li>
    <li><strong>Click "Load into Editor":</strong> Injects the complete solution and test harness into <code>main.py</code> so you can immediately dry-run edge cases.</li>
  </ol>

  <h3 class="sub-title">Recipe 2: Visualizing Algorithm Invariants (Binary Search &amp; Sorting)</h3>
  <p>Switch to the <strong>📊 Algorithms &amp; Data Structures</strong> tab:</p>
  <ul class="action-steps">
    <li><strong>Binary Search:</strong> Watch <code>low</code>, <code>mid</code>, and <code>high</code> pointers adjust in real-time. Notice how the visualizer grays out discarded halves of the array at each step, proving logarithmic $O(\\log N)$ convergence.</li>
    <li><strong>Sorting Swaps:</strong> In Bubble Sort, Selection Sort, and Quick Sort, array bars illuminate in red during comparisons and swap positions with animated transitions.</li>
  </ul>

  <h3 class="sub-title">Recipe 3: Step-Backward Edge Case Debugging</h3>
  <p>When an algorithm fails a tricky interview test case (e.g. empty array, duplicate elements, negative numbers):</p>
  <ol class="action-steps">
    <li>Paste the failing test input into the editor and click <strong>Run &amp; Trace</strong>.</li>
    <li>Jump to the step where the assertion failed or output went wrong.</li>
    <li>Press the <code>←</code> key to step backward line-by-line. Look at the <strong>Memory Boxes</strong> to see exactly which variable was updated incorrectly and identify your off-by-one boundary bug!</li>
  </ol>

  <!-- SECTION 6: SHORTCUTS & PRESETS REFERENCE -->
  <h2 class="section-title">6. Quick-Reference Cheat Sheet</h2>

  <h3 class="sub-title">Keyboard Shortcuts</h3>
  <table class="doc-table">
    <thead>
      <tr><th>Shortcut</th><th>Context</th><th>Action Performed</th></tr>
    </thead>
    <tbody>
      <tr><td><code>Ctrl + Enter</code></td><td>Code Editor</td><td>Execute code and record dry run (<strong>Run &amp; Trace</strong>)</td></tr>
      <tr><td><code>Space</code></td><td>Global Workspace</td><td>Play / Pause automatic timeline playback</td></tr>
      <tr><td><code>→</code> (Right Arrow)</td><td>Global Workspace</td><td>Step forward one line of execution</td></tr>
      <tr><td><code>←</code> (Left Arrow)</td><td>Global Workspace</td><td>Step backward one line of execution</td></tr>
      <tr><td><code>Home</code></td><td>Global Workspace</td><td>Reset timeline to Step 1</td></tr>
      <tr><td><code>End</code></td><td>Global Workspace</td><td>Jump to final execution state</td></tr>
      <tr><td><code>F11</code></td><td>Global Workspace</td><td>Toggle Fullscreen Presentation Mode</td></tr>
      <tr><td><code>Esc</code></td><td>Full View / Modals</td><td>Exit Full View or dismiss open dialogs</td></tr>
    </tbody>
  </table>

  <h3 class="sub-title">Complete 26-Preset Directory</h3>
  <table class="doc-table">
    <thead>
      <tr><th>Category</th><th>Preset ID</th><th>Title &amp; Learning Focus</th></tr>
    </thead>
    <tbody>
      <tr><td><strong>Core</strong></td><td><code>baseTax</code></td><td>Variables &amp; Math (Arithmetic and tax calculations)</td></tr>
      <tr><td><strong>Core</strong></td><td><code>starPattern</code></td><td>Star Pattern (Nested loops geometric pyramid)</td></tr>
      <tr><td><strong>Core</strong></td><td><code>nestedLoops</code></td><td>Nested Loops (Coordinate iteration tracking <code>i, j</code>)</td></tr>
      <tr><td><strong>Core</strong></td><td><code>ifElse</code></td><td>If / Elif / Else (Grade calculation branching)</td></tr>
      <tr><td><strong>Core</strong></td><td><code>aliasing</code></td><td>List Aliasing Trap (Shared heap pointer mutations <code>b = a</code>)</td></tr>
      <tr><td><strong>Core</strong></td><td><code>funcCall</code></td><td>Functions &amp; Scope (Local vs global variable shadowing)</td></tr>
      <tr><td><strong>Core</strong></td><td><code>recursion</code></td><td>Recursion <code>fact(4)</code> (Call stack frame push &amp; pop unwinding)</td></tr>
      <tr><td><strong>Core</strong></td><td><code>whileLoop</code></td><td>While Countdown (Iteration condition termination)</td></tr>
      <tr><td><strong>Algo</strong></td><td><code>linearSearch</code></td><td>Linear Search (Sequential array scan)</td></tr>
      <tr><td><strong>Algo</strong></td><td><code>binarySearch</code></td><td>Binary Search (Divide-and-conquer low/mid/high pointer tracking)</td></tr>
      <tr><td><strong>Algo</strong></td><td><code>bubbleSort</code></td><td>Bubble Sort (Adjacent element comparison and swaps)</td></tr>
      <tr><td><strong>Algo</strong></td><td><code>selectionSort</code></td><td>Selection Sort (Minimum element extraction)</td></tr>
      <tr><td><strong>Algo</strong></td><td><code>insertionSort</code></td><td>Insertion Sort (Sorted sublist insertion)</td></tr>
      <tr><td><strong>Algo</strong></td><td><code>quickSort</code></td><td>Quick Sort (Pivot partitioning divide-and-conquer)</td></tr>
      <tr><td><strong>Algo</strong></td><td><code>mergeSort</code></td><td>Merge Sort (Two-way divide-and-conquer merge)</td></tr>
      <tr><td><strong>DS</strong></td><td><code>stackDS</code></td><td>Stack LIFO (Push, pop, and peek operations)</td></tr>
      <tr><td><strong>DS</strong></td><td><code>queueDS</code></td><td>Queue FIFO (First-in, first-out enqueue and dequeue)</td></tr>
      <tr><td><strong>DS</strong></td><td><code>nextGreater</code></td><td>Next Greater Element (Monotonic stack algorithm)</td></tr>
      <tr><td><strong>DS</strong></td><td><code>graphBFS</code></td><td>Graph BFS (Adjacency list level-order queue traversal)</td></tr>
      <tr><td><strong>DS</strong></td><td><code>graphDFS</code></td><td>Graph DFS (Adjacency list depth-first traversal)</td></tr>
      <tr><td><strong>DS</strong></td><td><code>graphBFSNodes</code></td><td>Graph BFS (Node objects traversal)</td></tr>
      <tr><td><strong>DS</strong></td><td><code>graphDFSOOP</code></td><td>Graph DFS (Object-Oriented nodes with backtracking)</td></tr>
      <tr><td><strong>IP (065)</strong></td><td><code>ipBarChart</code></td><td>Comparative Bar Chart (Matplotlib categorical comparison)</td></tr>
      <tr><td><strong>IP (065)</strong></td><td><code>ipLinePlot</code></td><td>Quarterly Line Plot (Matplotlib sequential trends)</td></tr>
      <tr><td><strong>IP (065)</strong></td><td><code>ipHistogram</code></td><td>Score Histogram (Matplotlib frequency distribution)</td></tr>
      <tr><td><strong>IP (065)</strong></td><td><code>ipPandasPlot</code></td><td>Pandas DataFrame Plot (DataFrame creation and plotting)</td></tr>
    </tbody>
  </table>

</body>
</html>`;
}

async function main() {
  console.log('1. Generating HTML Document with Embedded Screenshot Assets...');
  const htmlContent = generateHtml();
  fs.writeFileSync(HTML_PATH, htmlContent, 'utf8');
  console.log(`   ✓ HTML generated at: ${HTML_PATH} (${(htmlContent.length / 1024).toFixed(1)} KB)`);

  console.log('2. Starting temporary HTTP Server for Chromium...');
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(htmlContent);
  });

  const PORT = 8365;
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  console.log(`   ✓ Serving on http://127.0.0.1:${PORT}`);

  console.log('3. Launching Headless Chromium to generate PDF...');
  const CDP_PORT = 9495;
  const chrome = spawn('chromium', [
    `--remote-debugging-port=${CDP_PORT}`,
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage'
  ], { stdio: 'ignore' });

  // Connect CDP
  let wsUrl = null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 200));
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' });
      if (res.ok) {
        const info = await res.json();
        wsUrl = info.webSocketDebuggerUrl;
        break;
      }
    } catch (e) {}
  }

  if (!wsUrl) throw new Error('Could not connect to Chromium via CDP');

  const ws = new WebSocket(wsUrl);
  let msgId = 0;
  const callbacks = new Map();

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && callbacks.has(data.id)) {
        const { resolve, reject } = callbacks.get(data.id);
        callbacks.delete(data.id);
        if (data.error) reject(new Error(data.error.message || JSON.stringify(data.error)));
        else resolve(data.result);
      }
    };
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++msgId;
      callbacks.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  try {
    await send('Page.enable');
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    await new Promise(r => setTimeout(r, 1500));

    console.log('4. Generating Vector A4 PDF via Page.printToPDF...');
    const pdfRes = await send('Page.printToPDF', {
      printBackground: true,
      paperWidth: 8.27,   // A4 inches
      paperHeight: 11.69, // A4 inches
      marginTop: 0.5,
      marginBottom: 0.6,
      marginLeft: 0.45,
      marginRight: 0.45,
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-family: -apple-system, sans-serif; font-size: 7.5pt; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 25px;">
          <span>DevArena Studio — Visual User Handbook</span>
          <span>Educators • Students • Technical Interview Candidates</span>
        </div>
      `,
      footerTemplate: `
        <div style="font-family: -apple-system, sans-serif; font-size: 7.5pt; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 25px;">
          <span>Target: CBSE CS (083) / IP (065) &amp; DSA</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `,
      preferCSSPageSize: false
    });

    const pdfBuffer = Buffer.from(pdfRes.data, 'base64');
    fs.writeFileSync(PDF_PATH, pdfBuffer);
    console.log(`   ✓ PDF saved to: ${PDF_PATH} (${(pdfBuffer.length / 1024).toFixed(1)} KB)`);

    if (fs.existsSync(ARTIFACT_DIR)) {
      const artifactPdfPath = path.join(ARTIFACT_DIR, 'DEVARENA_VISUAL_USER_HANDBOOK.pdf');
      fs.writeFileSync(artifactPdfPath, pdfBuffer);
      console.log(`   ✓ PDF copied to artifact directory: ${artifactPdfPath}`);
    }

    console.log('\n========================================================');
    console.log(' SUCCESS: Visual User Handbook with Screenshots Generated!');
    console.log('========================================================');

  } finally {
    ws.close();
    chrome.kill('SIGKILL');
    server.close();
  }
}

main().catch(err => {
  console.error('FAILED:', err);
  process.exit(1);
});
