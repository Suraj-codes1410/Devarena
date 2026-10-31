# Confirmed Intent: Modular Presets & Animation Architecture

**Date:** 2026-10-31  
**Status:** Confirmed & Approved by User  
**Initiative:** Presets & Visualizer Codebase Modularization

---

## 1. Context & Motivation
Currently, DevArena Studio stores all 26 preset Python programs as string literals inside a monolithic JavaScript file (`js/presets.js`). Concurrently, custom animations (e.g. Graph BFS/DFS canvases, sorting bar visualizers, stack/queue memory layouts) reside in another 3,000-line monolithic file (`js/visualizer.js`). 

This creates significant friction:
- Modifying a Python snippet lacks native syntax highlighting, indentation helpers, and linting.
- Testing a Python snippet requires running it through the full web UI rather than directly in terminal `python3`.
- Finding and modifying the animation logic corresponding to an algorithm requires searching across thousands of lines of unrelated visualizer code.

---

## 2. Confirmed Statement of Intent
- **Outcome:** Modularize the preset library into a clean directory structure where each algorithm has its own dedicated folder containing a standalone, runnable `code.py` (with native Python syntax highlighting, formatting, and linting) alongside its corresponding `animation.js` (for algorithms with custom visualizers), automatically assembled into the app registry.
- **User:** Maintainers and developers creating, editing, or testing preset algorithms and visual animations in DevArena Studio.
- **Why now:** Preset Python code and specialized animation routines are currently embedded inside monolithic JavaScript files (`js/presets.js` and `js/visualizer.js`), making it frustrating to find, read, and edit code without dealing with string escaping or jumping across thousands of lines of JS.
- **Success:** Opening any algorithm's folder (e.g., `presets/graph_bfs_nodes/`) lets you edit `code.py` and `animation.js` side-by-side; `node build.js` automatically compiles them into the runtime bundle; all 26 presets and animations work identically in the browser; and 100% of Golden tests pass.
- **Constraint:** Zero regression in user experience, trace scrubbing, or bundle generation (`dist/index.html` and single-file bundle); simple core presets without custom visualizers should only require `code.py` without boilerplate.
- **Out of scope:** Redesigning the studio UI, altering the core AST/CPython trace engines, or adding new curriculum presets not currently present.
