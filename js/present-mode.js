/**
 * ==============================================================================
 * DEVARENA STUDIO - TEACHER SMARTBOARD & PRESENTATION MODE (MODULE 23)
 * Fullscreen Interactive Smartboard Toolbar, Classroom Quiz Pose & Inking Layer
 * ==============================================================================
 */
(function(global) {
  'use strict';

  const DevArenaPresentMode = {
    isActive: false,
    penActive: false,
    eraserActive: false,
    laserActive: false,
    activeColor: '#f2c744', // Warm gold
    penWidth: 5,
    eraserWidth: 32,
    zoomLevelIndex: 0,
    zoomLevels: [
      { className: 'present-zoom-115', label: '115%' },
      { className: 'present-zoom-130', label: '130%' },
      { className: 'present-zoom-100', label: '100%' }
    ],
    timerInterval: null,
    timerSeconds: 30,
    currentQuizCorrectIndex: -1,
    laserTrail: [],

    init: function() {
      // 1. Cache elements
      this.btnHeaderPresent = document.getElementById('btn-present-mode');
      this.btnHeaderPen = document.getElementById('btn-header-pen');
      this.dock = document.getElementById('present-teacher-dock');
      this.quizModal = document.getElementById('modal-present-quiz');
      this.canvas = document.getElementById('present-annotation-canvas');
      this.laserDot = document.getElementById('present-laser-dot');
      this.penToast = document.getElementById('present-pen-toast');
      const btnPenToastDone = document.getElementById('btn-pen-toast-done');
      if (btnPenToastDone) {
        btnPenToastDone.addEventListener('click', (e) => {
          e.preventDefault();
          this.setPen(false);
        });
      }

      const btnToastPen = document.getElementById('btn-toast-tool-pen');
      if (btnToastPen) {
        btnToastPen.addEventListener('click', (e) => {
          e.preventDefault();
          this.setEraser(false);
          this.setPen(true);
        });
      }

      const btnToastEraser = document.getElementById('btn-toast-tool-eraser');
      if (btnToastEraser) {
        btnToastEraser.addEventListener('click', (e) => {
          e.preventDefault();
          this.setEraser(true);
        });
      }

      const btnToastClear = document.getElementById('btn-toast-tool-clear');
      if (btnToastClear) {
        btnToastClear.addEventListener('click', (e) => {
          e.preventDefault();
          this.clearCanvas();
        });
      }

      if (!this.btnHeaderPresent && !this.btnHeaderPen) return;

      // 2. Wire Header Buttons
      if (this.btnHeaderPresent) {
        this.btnHeaderPresent.addEventListener('click', (e) => {
          e.preventDefault();
          this.togglePresentMode();
        });
      }

      if (this.btnHeaderPen) {
        this.btnHeaderPen.addEventListener('click', (e) => {
          e.preventDefault();
          this.setPen(!this.penActive);
        });
      }

      // 3. Wire native browser fullscreen changes
      document.addEventListener('fullscreenchange', () => {
        const isFs = !!document.fullscreenElement;
        if (!isFs && this.isActive) {
          this.exitPresentMode();
        }
      });

      // 4. Wire Dock Controls
      this.bindDockControls();

      // 5. Wire Quiz Controls
      this.bindQuizControls();

      // 6. Wire Canvas Drawing & Laser
      this.initCanvas();

      // 7. Wire Global Keyboard Shortcuts
      this.bindShortcuts();
    },

    togglePresentMode: function(forceState) {
      const nextState = typeof forceState === 'boolean' ? forceState : !this.isActive;
      if (nextState === this.isActive) return;

      if (nextState) {
        this.enterPresentMode();
      } else {
        this.exitPresentMode();
      }
    },

    enterPresentMode: function() {
      this.isActive = true;
      document.body.classList.add('present-mode');
      if (this.btnHeaderPresent) {
        this.btnHeaderPresent.classList.add('active');
      }

      // Request browser fullscreen if supported
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }

      // Show Teacher Dock
      if (this.dock) {
        this.dock.style.display = 'flex';
      }

      // Sync step label
      this.updateDockStep();

      // Apply initial classroom zoom (clean CSS font scaling, ZERO transforms)
      this.applyZoom();

      // Ensure canvas is resized to exact viewport dimensions
      this.resizeCanvas();

      if (window.UI && typeof window.UI.realignHighlight === 'function') {
        window.UI.realignHighlight();
        requestAnimationFrame(() => window.UI.realignHighlight());
      }
    },

    exitPresentMode: function() {
      this.isActive = false;
      document.body.classList.remove('present-mode', 'present-zoom-100', 'present-zoom-115', 'present-zoom-130');
      if (this.btnHeaderPresent) {
        this.btnHeaderPresent.classList.remove('active');
      }

      // Exit fullscreen if active
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }

      // Hide dock and canvas
      if (this.dock) {
        this.dock.style.display = 'none';
      }
      this.setEraser(false);
      this.setPen(false);
      this.setLaser(false);
      if (this.penToast) {
        this.penToast.style.display = 'none';
      }
      if (this.canvas) {
        this.canvas.style.display = 'none';
        this.canvas.classList.remove('pen-active', 'eraser-active');
      }
      if (this.laserDot) {
        this.laserDot.style.display = 'none';
      }
      this.closeQuiz();

      // Guarantee zero leftover transform on workspace
      const workspace = document.getElementById('app-main');
      if (workspace) {
        workspace.style.transform = '';
        workspace.style.transformOrigin = '';
      }

      if (window.UI && typeof window.UI.realignHighlight === 'function') {
        window.UI.realignHighlight();
        requestAnimationFrame(() => window.UI.realignHighlight());
      }
    },

    bindDockControls: function() {
      if (!this.dock) return;

      // Pose Classroom Quiz
      const btnQuiz = document.getElementById('btn-dock-pose-quiz');
      if (btnQuiz) {
        btnQuiz.addEventListener('click', () => this.poseQuestion());
      }

      // Execution step player
      const btnFirst = document.getElementById('btn-dock-first');
      const btnPrev = document.getElementById('btn-dock-prev');
      const btnPlay = document.getElementById('btn-dock-play');
      const btnNext = document.getElementById('btn-dock-next');

      if (btnFirst) {
        btnFirst.addEventListener('click', () => {
          const mainReset = document.getElementById('btn-reset');
          if (mainReset) mainReset.click();
          this.updateDockStep();
        });
      }

      if (btnPrev) {
        btnPrev.addEventListener('click', () => {
          const mainBack = document.getElementById('btn-back');
          if (mainBack) mainBack.click();
          this.updateDockStep();
        });
      }

      if (btnPlay) {
        btnPlay.addEventListener('click', () => {
          const mainPlay = document.getElementById('btn-play');
          if (mainPlay) mainPlay.click();
          this.updateDockStep();
        });
      }

      if (btnNext) {
        btnNext.addEventListener('click', () => {
          const mainNext = document.getElementById('btn-next');
          if (mainNext) mainNext.click();
          this.updateDockStep();
        });
      }

      // Pen tool toggle
      const btnPen = document.getElementById('btn-dock-pen');
      if (btnPen) {
        btnPen.addEventListener('click', () => {
          if (this.penActive && this.eraserActive) {
            this.setEraser(false);
          } else {
            this.setPen(!this.penActive);
          }
        });
      }

      // Eraser tool toggle
      const btnEraser = document.getElementById('btn-dock-eraser');
      if (btnEraser) {
        btnEraser.addEventListener('click', () => {
          this.setEraser(!this.eraserActive);
        });
      }

      // Laser tool toggle
      const btnLaser = document.getElementById('btn-dock-laser');
      if (btnLaser) {
        btnLaser.addEventListener('click', () => {
          this.setLaser(!this.laserActive);
        });
      }

      // Clear drawings
      const btnClear = document.getElementById('btn-dock-clear');
      if (btnClear) {
        btnClear.addEventListener('click', () => {
          this.clearCanvas();
        });
      }

      // Color palette buttons
      const colorBtns = this.dock.querySelectorAll('.pen-color-btn');
      colorBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          colorBtns.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.activeColor = btn.getAttribute('data-color') || '#f2c744';
          this.setPen(true);
        });
      });

      // Zoom cycle button
      const btnZoom = document.getElementById('btn-dock-zoom');
      if (btnZoom) {
        btnZoom.addEventListener('click', () => {
          this.zoomLevelIndex = (this.zoomLevelIndex + 1) % this.zoomLevels.length;
          this.applyZoom();
        });
      }

      // Exit button
      const btnExit = document.getElementById('btn-dock-exit');
      if (btnExit) {
        btnExit.addEventListener('click', () => {
          this.exitPresentMode();
        });
      }
    },

    updateDockStep: function() {
      const stepLabel = document.getElementById('step-label');
      const dockStepLabel = document.getElementById('dock-step-label');
      if (stepLabel && dockStepLabel) {
        dockStepLabel.textContent = stepLabel.textContent || 'Step 1 of 1';
      }
    },

    applyZoom: function() {
      const current = this.zoomLevels[this.zoomLevelIndex];
      const zoomLabel = document.getElementById('dock-zoom-label');
      if (zoomLabel) {
        zoomLabel.textContent = current.label;
      }

      // Toggle clean CSS font zoom classes on body - zero viewport clipping!
      document.body.classList.remove('present-zoom-100', 'present-zoom-115', 'present-zoom-130');
      document.body.classList.add(current.className);

      // Workspace always stays strictly at 100% viewport width without clipping edges
      const workspace = document.getElementById('app-main');
      if (workspace) {
        workspace.style.transform = '';
        workspace.style.transformOrigin = '';
      }

      if (window.UI && typeof window.UI.realignHighlight === 'function') {
        window.UI.realignHighlight();
        requestAnimationFrame(() => window.UI.realignHighlight());
      }
    },

    // ==========================================================================
    // SMARTBOARD INK ANNOTATION & LASER POINTER
    // ==========================================================================

    initCanvas: function() {
      if (!this.canvas || typeof this.canvas.getContext !== 'function') return;

      this.ctx = this.canvas.getContext('2d');
      this.isDrawing = false;
      this.lastX = 0;
      this.lastY = 0;

      window.addEventListener('resize', () => {
        if (this.isActive || this.penActive) this.resizeCanvas();
      });

      // Global pointer tracking for laser dot
      window.addEventListener('pointermove', (e) => {
        if (this.laserActive) {
          this.drawLaser(e.clientX, e.clientY);
        }
      });

      // Pointer Event listeners
      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.penActive) return;
        this.isDrawing = true;
        this.canvas.setPointerCapture(e.pointerId);
        const rect = this.canvas.getBoundingClientRect();
        this.lastX = e.clientX - rect.left;
        this.lastY = e.clientY - rect.top;

        this.ctx.beginPath();
        if (this.eraserActive) {
          this.ctx.globalCompositeOperation = 'destination-out';
          this.ctx.arc(this.lastX, this.lastY, (this.eraserWidth || 32) / 2, 0, Math.PI * 2);
          this.ctx.fill();
        } else {
          this.ctx.globalCompositeOperation = 'source-over';
          this.ctx.arc(this.lastX, this.lastY, this.penWidth / 2, 0, Math.PI * 2);
          this.ctx.fillStyle = this.activeColor;
          this.ctx.fill();
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const curX = e.clientX - rect.left;
        const curY = e.clientY - rect.top;

        if (this.laserActive) {
          this.drawLaser(curX, curY);
        }

        if (!this.penActive || !this.isDrawing) return;

        this.ctx.beginPath();
        this.ctx.moveTo(this.lastX, this.lastY);
        this.ctx.lineTo(curX, curY);
        if (this.eraserActive) {
          this.ctx.globalCompositeOperation = 'destination-out';
          this.ctx.lineWidth = this.eraserWidth || 32;
        } else {
          this.ctx.globalCompositeOperation = 'source-over';
          this.ctx.strokeStyle = this.activeColor;
          this.ctx.lineWidth = this.penWidth;
        }
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.stroke();

        this.lastX = curX;
        this.lastY = curY;
      });

      const stopDrawing = (e) => {
        if (this.isDrawing) {
          this.isDrawing = false;
          try { this.canvas.releasePointerCapture(e.pointerId); } catch (err) {}
        }
      };

      this.canvas.addEventListener('pointerup', stopDrawing);
      this.canvas.addEventListener('pointercancel', stopDrawing);
    },

    resizeCanvas: function() {
      if (!this.canvas) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (this.canvas.width === w && this.canvas.height === h) return;
      let imgData = null;
      if (this.ctx && this.canvas.width > 0 && this.canvas.height > 0) {
        try { imgData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height); } catch (e) {}
      }
      this.canvas.width = w;
      this.canvas.height = h;
      if (imgData && this.ctx) {
        try { this.ctx.putImageData(imgData, 0, 0); } catch (e) {}
      }
    },

    setEraser: function(active) {
      this.eraserActive = !!active;
      if (this.eraserActive) {
        if (!this.penActive) {
          this.setPen(true);
          this.eraserActive = true;
        }
        this.setLaser(false);
      }

      const btnDockPen = document.getElementById('btn-dock-pen');
      const btnDockEraser = document.getElementById('btn-dock-eraser');
      const btnToastPen = document.getElementById('btn-toast-tool-pen');
      const btnToastEraser = document.getElementById('btn-toast-tool-eraser');
      const badge = document.getElementById('pen-toast-mode-badge');
      const colorsBox = document.getElementById('dock-pen-colors');

      if (btnDockPen) btnDockPen.classList.toggle('active', this.penActive && !this.eraserActive);
      if (btnDockEraser) btnDockEraser.classList.toggle('active', this.eraserActive);
      if (btnToastPen) btnToastPen.classList.toggle('active', !this.eraserActive);
      if (btnToastEraser) btnToastEraser.classList.toggle('active', this.eraserActive);

      const badgeText = document.getElementById('pen-toast-badge-text');
      const badgeIcon = document.getElementById('pen-toast-badge-icon');
      if (badgeText) {
        badgeText.textContent = this.eraserActive ? 'Eraser Active' : 'Pen Inking Active';
      }
      if (badgeIcon) {
        badgeIcon.innerHTML = this.eraserActive
          ? '<svg class="ui-icon ui-icon-xs icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 20H7L3 16C2 15 2 13 3 12L13 2C14 1 16 1 17 2L21 6C22 7 22 9 21 10L14 17"/><path d="M18 13L11 6"/></svg>'
          : '<svg class="ui-icon ui-icon-xs icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>';
      }

      if (colorsBox) {
        colorsBox.style.display = (this.penActive && !this.eraserActive) ? 'flex' : 'none';
      }

      if (this.canvas) {
        this.canvas.classList.toggle('eraser-active', this.eraserActive);
        this.canvas.classList.toggle('pen-active', this.penActive && !this.eraserActive);
        this.canvas.style.display = (this.penActive || this.laserActive) ? 'block' : 'none';
        this.canvas.style.pointerEvents = this.penActive ? 'auto' : 'none';
      }
    },

    setPen: function(active) {
      this.penActive = active;
      if (!this.penActive) {
        this.eraserActive = false;
      }
      if (this.penActive) {
        this.setLaser(false);
        this.resizeCanvas();
        if (this.canvas) {
          this.canvas.style.backgroundColor = 'transparent';
        }
      }

      const btnDockPen = document.getElementById('btn-dock-pen');
      const btnDockEraser = document.getElementById('btn-dock-eraser');
      const btnToastPen = document.getElementById('btn-toast-tool-pen');
      const btnToastEraser = document.getElementById('btn-toast-tool-eraser');
      const badge = document.getElementById('pen-toast-mode-badge');
      const colorsBox = document.getElementById('dock-pen-colors');

      if (btnDockPen) btnDockPen.classList.toggle('active', this.penActive && !this.eraserActive);
      if (btnDockEraser) btnDockEraser.classList.toggle('active', this.eraserActive);
      if (btnToastPen) btnToastPen.classList.toggle('active', !this.eraserActive);
      if (btnToastEraser) btnToastEraser.classList.toggle('active', this.eraserActive);

      const badgeText = document.getElementById('pen-toast-badge-text');
      const badgeIcon = document.getElementById('pen-toast-badge-icon');
      if (badgeText) {
        badgeText.textContent = this.eraserActive ? 'Eraser Active' : 'Pen Inking Active';
      }
      if (badgeIcon) {
        badgeIcon.innerHTML = this.eraserActive
          ? '<svg class="ui-icon ui-icon-xs icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 20H7L3 16C2 15 2 13 3 12L13 2C14 1 16 1 17 2L21 6C22 7 22 9 21 10L14 17"/><path d="M18 13L11 6"/></svg>'
          : '<svg class="ui-icon ui-icon-xs icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>';
      }

      if (this.btnHeaderPen) this.btnHeaderPen.classList.toggle('active', this.penActive);
      if (colorsBox) colorsBox.style.display = (this.penActive && !this.eraserActive) ? 'flex' : 'none';

      if (this.penToast) {
        this.penToast.style.display = this.penActive ? 'block' : 'none';
      }

      if (this.canvas) {
        this.canvas.style.display = (this.penActive || this.laserActive) ? 'block' : 'none';
        this.canvas.classList.toggle('pen-active', this.penActive && !this.eraserActive);
        this.canvas.classList.toggle('eraser-active', this.eraserActive);
        this.canvas.style.pointerEvents = this.penActive ? 'auto' : 'none';
      }

      // If pen is turned on and dock is hidden, show dock so teacher has the color palette
      if (this.penActive && this.dock) {
        this.dock.style.display = 'flex';
      } else if (!this.penActive && !this.isActive && !this.laserActive && this.dock) {
        this.dock.style.display = 'none';
      }
    },

    setLaser: function(active) {
      this.laserActive = active;
      if (this.laserActive) {
        this.setPen(false);
        this.setEraser(false);
      }

      const btnLaser = document.getElementById('btn-dock-laser');
      if (btnLaser) btnLaser.classList.toggle('active', this.laserActive);

      if (this.laserDot) {
        this.laserDot.style.display = this.laserActive ? 'block' : 'none';
      }

      if (this.canvas) {
        this.canvas.style.pointerEvents = 'none'; // Laser never blocks interactions
      }
    },

    drawLaser: function(x, y) {
      if (!this.laserDot) return;
      this.laserDot.style.transform = `translate3d(${x - 12}px, ${y - 12}px, 0)`;
    },

    clearCanvas: function() {
      if (this.ctx && this.canvas) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    },

    // ==========================================================================
    // CLASSROOM LIVE POSE & POLL ENGINE
    // ==========================================================================

    bindQuizControls: function() {
      if (!this.quizModal) return;

      const btnClose = document.getElementById('btn-quiz-close');
      if (btnClose) {
        btnClose.addEventListener('click', () => this.closeQuiz());
      }

      const btnReveal = document.getElementById('btn-quiz-reveal');
      if (btnReveal) {
        btnReveal.addEventListener('click', () => this.revealQuizAnswer());
      }

      const btnStepExecute = document.getElementById('btn-quiz-step-execute');
      if (btnStepExecute) {
        btnStepExecute.addEventListener('click', () => {
          this.closeQuiz();
          const btnNext = document.getElementById('btn-next');
          if (btnNext) btnNext.click();
          this.updateDockStep();
        });
      }

      const btnTimerToggle = document.getElementById('btn-quiz-timer-toggle');
      if (btnTimerToggle) {
        btnTimerToggle.addEventListener('click', () => {
          if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
            btnTimerToggle.textContent = 'Resume';
          } else {
            this.startTimer();
            btnTimerToggle.textContent = 'Pause';
          }
        });
      }
    },

    poseQuestion: function() {
      if (typeof UI === 'undefined') return;

      const curSnap = UI.getCurrentSnapshot ? UI.getCurrentSnapshot() : null;
      const allSnaps = UI.getAllSnapshots ? UI.getAllSnapshots() : [];

      if (!curSnap || allSnaps.length === 0) {
        alert('Please run a Python program first so execution steps are available to quiz!');
        return;
      }

      const lineEl = document.getElementById('present-quiz-line');
      const questionEl = document.getElementById('present-quiz-question');
      const stmtEl = document.getElementById('present-quiz-stmt');
      const optionsEl = document.getElementById('present-quiz-options');
      const feedbackEl = document.getElementById('present-quiz-feedback');
      const btnReveal = document.getElementById('btn-quiz-reveal');
      const btnStepExecute = document.getElementById('btn-quiz-step-execute');

      if (!questionEl || !optionsEl) return;

      // Reset UI state
      if (feedbackEl) feedbackEl.style.display = 'none';
      if (btnStepExecute) btnStepExecute.style.display = 'none';
      if (btnReveal) btnReveal.style.display = 'inline-flex';

      if (lineEl) {
        lineEl.textContent = `Line ${curSnap.line} Execution (Step ${curSnap.step || 1} of ${allSnaps.length})`;
      }
      if (stmtEl) {
        stmtEl.textContent = curSnap.stmt || '';
      }

      // Generate question and options based on current snapshot
      const quiz = this.generateQuizFromSnapshot(curSnap, allSnaps);
      this.currentQuizCorrectIndex = quiz.correctIndex;
      this.currentQuizExplanation = quiz.explanation;

      questionEl.innerHTML = quiz.questionHtml;

      // Render 4 options
      optionsEl.innerHTML = quiz.options.map((opt, i) => `
        <button class="present-quiz-tile" data-index="${i}">
          <span class="quiz-tile-letter">${String.fromCharCode(65 + i)}</span>
          <span class="quiz-tile-text">${this.escapeHtml(opt.text)}</span>
        </button>
      `).join('');

      // Attach tile click
      optionsEl.querySelectorAll('.present-quiz-tile').forEach(btn => {
        btn.addEventListener('click', () => {
          this.revealQuizAnswer(parseInt(btn.getAttribute('data-index'), 10));
        });
      });

      // Show modal & start 30s countdown
      this.quizModal.style.display = 'flex';
      this.startTimer(30);
    },

    buildUniqueQuizOptions: function(correctAnswer, rawDistractors = [], fallbackPool = []) {
      const normCorrect = String(correctAnswer !== undefined && correctAnswer !== null ? correctAnswer : '').trim();
      const seen = new Set();
      if (normCorrect.length > 0) seen.add(normCorrect);

      const options = [{ text: normCorrect, isCorrect: true }];

      const candidates = [...rawDistractors, ...fallbackPool];
      for (const cand of candidates) {
        if (cand === undefined || cand === null) continue;
        const str = String(cand).trim();
        if (!str || seen.has(str)) continue;
        seen.add(str);
        options.push({ text: str, isCorrect: false });
        if (options.length === 4) break;
      }

      const emergencyPool = ['None', '0', '1', '-1', '2', 'True', 'False', '""', '[]', '{}', 'Error: Undefined', 'Pass', 'Skip'];
      for (const fallback of emergencyPool) {
        if (options.length >= 4) break;
        const str = String(fallback).trim();
        if (!seen.has(str)) {
          seen.add(str);
          options.push({ text: str, isCorrect: false });
        }
      }

      let counter = 1;
      while (options.length < 4) {
        const extra = `Candidate ${counter++}`;
        if (!seen.has(extra)) {
          seen.add(extra);
          options.push({ text: extra, isCorrect: false });
        }
      }

      // Shuffle options
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }

      const correctIndex = options.findIndex(o => o.isCorrect);
      return { options, correctIndex };
    },

    generateQuizFromSnapshot: function(snap, allSnaps) {
      const stmt = (snap.stmt || '').trim();
      const changedVar = snap.changed && snap.changed.length > 0 ? snap.changed[0] : null;

      let questionHtml = '';
      let correctAnswer = '';
      let distractors = [];
      let explanation = '';

      if (changedVar && snap.vars && snap.vars[changedVar]) {
        const valObj = snap.vars[changedVar];
        correctAnswer = String(valObj.display);

        questionHtml = `What exact value is assigned to variable <strong style="color: var(--accent-amber);">${this.escapeHtml(changedVar)}</strong> at this line?`;
        explanation = `Variable <code>${this.escapeHtml(changedVar)}</code> (${valObj.type}) evaluates to <strong>${this.escapeHtml(correctAnswer)}</strong> according to Python evaluation rules.`;

        if (valObj.type === 'int' || valObj.type === 'float') {
          const num = Number(valObj.value);
          if (isNaN(num)) {
            distractors = ['0', '1', '2', '-1'];
          } else if (valObj.type === 'float') {
            distractors = [
              String((num + 1.0).toFixed(1)),
              String((num - 1.0).toFixed(1)),
              String((num * 2.0).toFixed(1)),
              String((num + 0.5).toFixed(1)),
              String(Math.abs(num - 2.0).toFixed(1))
            ];
          } else {
            distractors = [
              String(num + 1),
              String(num - 1),
              String(num + 2),
              String(num - 2),
              String(num * 2 + 1),
              String(Math.abs(num) + 3),
              String(-(Math.abs(num) + 1)),
              'None'
            ];
          }
        } else if (valObj.type === 'str') {
          const sVal = String(valObj.value || '');
          distractors = [
            'None',
            `"${sVal} "`,
            `"${sVal.toLowerCase()}"`,
            `"${sVal.toUpperCase()}"`,
            `len = ${sVal.length}`,
            '""'
          ];
        } else if (valObj.type === 'list') {
          const arr = Array.isArray(valObj.value) ? valObj.value : [];
          distractors = [
            'None',
            '[]',
            `len = ${arr.length}`,
            `[${arr.slice(0, Math.max(1, arr.length - 1)).join(', ')}]`,
            `[${arr.map(x => (typeof x === 'number' ? x + 1 : x)).join(', ')}]`
          ];
        } else if (valObj.type === 'bool') {
          distractors = [ valObj.value ? 'False' : 'True', 'None', '0', '1' ];
        } else {
          distractors = ['None', '0', 'True', 'False'];
        }
      } else if (snap.event === 'print' || stmt.startsWith('print')) {
        correctAnswer = snap.output && snap.output.length > 0 ? snap.output[snap.output.length - 1] : '';
        questionHtml = `What exact output is printed to the terminal by this statement?`;
        explanation = `The print function outputs the formatted string: <code>${this.escapeHtml(correctAnswer)}</code> followed by a newline.`;
        distractors = [
          'None',
          `'${correctAnswer}'`,
          `${correctAnswer}\\n`,
          '<No output printed>',
          `[${correctAnswer}]`,
          'Output suppressed'
        ];
      } else if (stmt.startsWith('if') || stmt.startsWith('elif') || stmt.startsWith('while') || snap.condition) {
        let isCondTrue = true;
        if (snap.condition && typeof snap.condition.result === 'boolean') {
          isCondTrue = snap.condition.result;
        } else if (snap.story && /condition.*false/i.test(snap.story)) {
          isCondTrue = false;
        } else if (snap.explanation && /condition.*false/i.test(snap.explanation)) {
          isCondTrue = false;
        }
        correctAnswer = isCondTrue ? 'True' : 'False';
        questionHtml = `Does the condition <code>${this.escapeHtml(stmt)}</code> evaluate to True or False for the current memory state?`;
        explanation = isCondTrue
          ? `The condition evaluated to <strong>True</strong>, so execution proceeds into the branch block.`
          : `The condition evaluated to <strong>False</strong>, so Python skips this block.`;
        distractors = [ isCondTrue ? 'False' : 'True', 'None', 'Raises TypeError', 'SyntaxError' ];
      } else if (stmt.startsWith('for ')) {
        questionHtml = `How does Python evaluate the loop test on this line: <code>${this.escapeHtml(stmt)}</code>?`;
        correctAnswer = 'Sequence has items; enters loop';
        explanation = `The sequence contains items remaining to be processed, so execution continues in the loop body.`;
        distractors = [
          'Sequence exhausted; exits loop',
          'Jumps to start of program',
          'Raises StopIteration',
          'Loops infinitely'
        ];
      } else {
        correctAnswer = 'Progresses to next line';
        questionHtml = `How does Python transfer control flow after executing <code>${this.escapeHtml(stmt)}</code>?`;
        explanation = `Control flow progresses sequentially to the next statement in this scope.`;
        distractors = ['Jumps to loop start', 'Exits program', 'Raises NameError', 'Suspends execution'];
      }

      // Build strictly deduplicated options array
      const { options, correctIndex } = this.buildUniqueQuizOptions(correctAnswer, distractors);

      return {
        questionHtml,
        options,
        correctIndex,
        explanation
      };
    },

    startTimer: function(seconds = 30) {
      if (this.timerInterval) clearInterval(this.timerInterval);
      this.timerSeconds = seconds;

      const timerEl = document.getElementById('present-quiz-timer');
      const timerBtn = document.getElementById('btn-quiz-timer-toggle');
      if (timerBtn) timerBtn.textContent = 'Pause';

      const updateDisplay = () => {
        if (timerEl) {
          timerEl.textContent = `${this.timerSeconds}s`;
          if (this.timerSeconds <= 5) {
            timerEl.style.color = 'var(--accent-rose, #f87171)';
          } else {
            timerEl.style.color = 'var(--accent-amber, #f2c744)';
          }
        }
      };

      updateDisplay();
      this.timerInterval = setInterval(() => {
        this.timerSeconds--;
        updateDisplay();
        if (this.timerSeconds <= 0) {
          clearInterval(this.timerInterval);
          this.timerInterval = null;
          this.revealQuizAnswer();
        }
      }, 1000);
    },

    revealQuizAnswer: function(selectedIndex = -1) {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }

      const optionsEl = document.getElementById('present-quiz-options');
      const feedbackEl = document.getElementById('present-quiz-feedback');
      const btnReveal = document.getElementById('btn-quiz-reveal');
      const btnStepExecute = document.getElementById('btn-quiz-step-execute');

      if (optionsEl) {
        const tiles = optionsEl.querySelectorAll('.present-quiz-tile');
        tiles.forEach((tile, i) => {
          tile.disabled = true;
          if (i === this.currentQuizCorrectIndex) {
            tile.classList.add('correct');
          } else if (i === selectedIndex) {
            tile.classList.add('wrong');
          } else {
            tile.classList.add('dimmed');
          }
        });
      }

      if (feedbackEl) {
        feedbackEl.style.display = 'block';
        feedbackEl.innerHTML = `
          <div style="font-weight: 700; color: var(--accent-green); margin-bottom: 4px;">
            ✓ Official CBSE Solution &amp; Marking Rubric:
          </div>
          <div style="color: var(--text-main); font-size: 0.95rem; line-height: 1.5;">
            ${this.currentQuizExplanation || 'Correct execution verified.'}
          </div>
        `;
      }

      if (btnReveal) btnReveal.style.display = 'none';
      if (btnStepExecute) btnStepExecute.style.display = 'inline-flex';
    },

    closeQuiz: function() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
      if (this.quizModal) {
        this.quizModal.style.display = 'none';
      }
    },

    bindShortcuts: function() {
      window.addEventListener('keydown', (e) => {
        // Prevent interfering when typing in an input or textarea
        const tag = (e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;

        // F or Shift+F: Toggle Smartboard Presentation Mode
        if (e.key === 'f' || e.key === 'F') {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            this.togglePresentMode();
            return;
          }
        }

        // P: Toggle Drawing Pen tool
        if (e.key === 'p' || e.key === 'P') {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            if (this.penActive && this.eraserActive) {
              this.setEraser(false);
            } else {
              this.setPen(!this.penActive);
            }
            return;
          }
        }

        // E: Toggle Eraser tool
        if (e.key === 'e' || e.key === 'E') {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            this.setEraser(!this.eraserActive);
            return;
          }
        }

        // L: Toggle Laser pointer
        if (e.key === 'l' || e.key === 'L') {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            this.setLaser(!this.laserActive);
            return;
          }
        }

        // C: Clear ink drawings
        if (e.key === 'c' || e.key === 'C') {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            this.clearCanvas();
            return;
          }
        }

        // Escape: Closes quiz modal, exits pen mode, or exits present mode
        if (e.key === 'Escape') {
          if (this.quizModal && this.quizModal.style.display !== 'none') {
            this.closeQuiz();
            return;
          }
          if (this.penActive) {
            this.setEraser(false);
            this.setPen(false);
            return;
          }
          if (this.isActive) {
            this.exitPresentMode();
            return;
          }
        }

        if (!this.isActive) return;

        // Q: Pose quiz question (when in Present Mode)
        if (e.key === 'q' || e.key === 'Q') {
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            this.poseQuestion();
            return;
          }
        }
      });
    },

    escapeHtml: function(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  };

  // Auto-init on DOM ready
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => DevArenaPresentMode.init());
    } else {
      setTimeout(() => DevArenaPresentMode.init(), 0);
    }
  }

  // Export to global scope
  global.DevArenaPresentMode = DevArenaPresentMode;

})(typeof window !== 'undefined' ? window : this);
