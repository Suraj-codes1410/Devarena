/* ==========================================================================
   APPLICATION BOOTSTRAP & LIFECYCLE INITIALIZER
   ========================================================================== */
(function() {
  'use strict';

  function initSecurityGuards() {
    try {
      console.log(
        '%c🔒 DevArena Studio Security Warning\n%cThis application, its AST execution engine, flowchart generator, and curriculum visualizers are protected intellectual property. Unauthorized reproduction, scraping, downloading, or reverse engineering is strictly prohibited.',
        'color: #ef4444; font-size: 15px; font-weight: 800; font-family: monospace;',
        'color: #94a3b8; font-size: 12px; font-family: sans-serif;'
      );
    } catch (e) {}

    // Prevent casual right-click download on application canvas & blackboard
    document.addEventListener('contextmenu', (e) => {
      // Allow context menu only inside the editable code textarea
      if (e.target && e.target.id === 'code-input') return;
      e.preventDefault();
    });

    // Prevent casual save/view-source shortcuts (Ctrl+S, Ctrl+U, Ctrl+P, F12, Ctrl+Shift+I)
    window.addEventListener('keydown', (e) => {
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const key = (e.key || '').toLowerCase();

      // Prevent Ctrl+S / Cmd+S (Save Page / Download)
      if (isCtrlOrMeta && key === 's') {
        e.preventDefault();
        return false;
      }

      // Prevent Ctrl+U / Cmd+U (View Source)
      if (isCtrlOrMeta && key === 'u') {
        e.preventDefault();
        return false;
      }

      // Prevent Ctrl+P / Cmd+P (Print to PDF / Save)
      if (isCtrlOrMeta && key === 'p') {
        e.preventDefault();
        return false;
      }

      // Prevent F12 and Ctrl+Shift+I / Cmd+Option+I (DevTools inspector deterrence)
      if (e.key === 'F12' || (isCtrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'))) {
        e.preventDefault();
        return false;
      }
    });
  }

  function initApp() {
    if (typeof Terminology !== 'undefined') {
      if (Terminology.renderGlossary) Terminology.renderGlossary();
      if (Terminology.initFilters) Terminology.initFilters();
    }
    if (typeof UI !== 'undefined' && UI.init) {
      UI.init();
    }
    if (typeof ChallengeEngine !== 'undefined' && ChallengeEngine.init) {
      ChallengeEngine.init();
    }
    if (typeof LabRecordExporter !== 'undefined' && LabRecordExporter.init) {
      LabRecordExporter.init();
    }

    // Expand / Collapse Flowchart Canvas
    const btnExpandFlowchart = document.getElementById('flowchart-btn-expand');
    const flowchartCanvas = document.getElementById('visual-ast-tree');
    if (btnExpandFlowchart && flowchartCanvas) {
      btnExpandFlowchart.addEventListener('click', () => {
        const isExpanded = flowchartCanvas.classList.toggle('canvas-expanded');
        btnExpandFlowchart.textContent = isExpanded ? '⛶ Contract Canvas' : '⛶ Expand Canvas';
        btnExpandFlowchart.title = isExpanded ? 'Contract to standard height' : 'Expand to full screen height';
        if (typeof FlowchartEngine !== 'undefined' && FlowchartEngine.centerActiveFlowNode) {
          FlowchartEngine.centerActiveFlowNode();
        }
      });
    }

    // Expand / Collapse Dry Run Full View (Blackboard Full Screen View)
    function toggleDryrunFullView(forceState) {
      const appMain = document.querySelector('.app-main');
      const btnExpandDryrun = document.getElementById('btn-expand-dryrun');
      const btnTabExpand = document.getElementById('btn-tab-expand');
      const btnExpandTrace = document.getElementById('btn-expand-trace');
      const btnJumpTrace = document.getElementById('btn-jump-active-trace');
      const stepBadge = document.getElementById('trace-active-step-badge');
      const playbackControls = document.getElementById('trace-playback-controls');
      const traceCard = document.getElementById('trace-card-section');
      const anchorFull = document.getElementById('trace-card-fullview-anchor');
      const anchorBottom = document.getElementById('trace-card-bottom-anchor');
      if (!appMain) return;

      const isFull = typeof forceState === 'boolean' 
        ? forceState 
        : !appMain.classList.contains('dryrun-fullview');

      appMain.classList.toggle('dryrun-fullview', isFull);
      document.body.classList.toggle('fullview-active', isFull);
      appMain.classList.remove('dryrun-expanded');

      // Move trace table: into Blackboard studio in Full Screen, or back to bottom in Standard View
      if (traceCard) {
        if (isFull && anchorFull && anchorFull.parentNode) {
          anchorFull.parentNode.insertBefore(traceCard, anchorFull.nextSibling);
        } else if (!isFull && anchorBottom && anchorBottom.parentNode) {
          anchorBottom.parentNode.insertBefore(traceCard, anchorBottom.nextSibling);
        }
      }

      const icon = isFull ? '🗗' : '⛶';
      const label = isFull ? 'Standard View' : 'Full Screen';
      const title = isFull ? 'Exit full screen (or press Esc)' : 'Expand blackboard trace table & studio fully on screen';

      if (btnExpandDryrun) {
        btnExpandDryrun.innerHTML = `<span class="expand-icon">${icon}</span> <span class="expand-text">${label}</span>`;
        btnExpandDryrun.title = title;
        btnExpandDryrun.classList.toggle('active', isFull);
        btnExpandDryrun.setAttribute('aria-pressed', String(isFull));
      }

      if (btnTabExpand) {
        btnTabExpand.innerHTML = `<span class="expand-icon">${icon}</span> <span class="expand-text">${isFull ? 'Standard' : 'Full View'}</span>`;
        btnTabExpand.title = title;
        btnTabExpand.classList.toggle('active', isFull);
        btnTabExpand.setAttribute('aria-pressed', String(isFull));
      }

      if (btnExpandTrace) {
        btnExpandTrace.innerHTML = `<span class="expand-icon">${icon}</span> <span class="expand-text">${label}</span>`;
        btnExpandTrace.title = isFull ? 'Exit full screen (or press Esc)' : 'Open blackboard trace table fully on screen';
        btnExpandTrace.classList.toggle('active', isFull);
        btnExpandTrace.setAttribute('aria-pressed', String(isFull));
      }

      if (btnJumpTrace) {
        btnJumpTrace.style.display = isFull ? 'inline-flex' : 'none';
      }
      if (stepBadge) {
        stepBadge.style.display = isFull ? 'inline-flex' : 'none';
      }
      if (playbackControls) {
        playbackControls.style.display = isFull ? 'inline-flex' : 'none';
      }

      const btnPeek = document.getElementById('btn-toggle-code-peek');
      if (btnPeek) {
        btnPeek.style.display = isFull ? 'inline-flex' : 'none';
      }

      if (isFull && window.updateCodePeek) {
        window.updateCodePeek();
      }

      if (isFull && traceCard) {
        setTimeout(() => {
          const activeRow = traceCard.querySelector('tr.active-row');
          if (activeRow) {
            activeRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        }, 50);
      }
    }

    window.toggleDryrunFullView = toggleDryrunFullView;

    const btnExpandDryrun = document.getElementById('btn-expand-dryrun');
    if (btnExpandDryrun) {
      btnExpandDryrun.addEventListener('click', () => toggleDryrunFullView());
    }

    const btnTabExpand = document.getElementById('btn-tab-expand');
    if (btnTabExpand) {
      btnTabExpand.addEventListener('click', () => toggleDryrunFullView());
    }

    // Code Peek toggle in Full View
    const btnToggleCodePeek = document.getElementById('btn-toggle-code-peek');
    const codePeekPanel = document.getElementById('dryrun-code-peek-panel');
    if (btnToggleCodePeek && codePeekPanel) {
      btnToggleCodePeek.addEventListener('click', () => {
        const isOpen = codePeekPanel.classList.toggle('show');
        btnToggleCodePeek.classList.toggle('active', isOpen);
        if (isOpen && window.updateCodePeek) {
          window.updateCodePeek();
        }
      });
    }

    // Expand / Collapse CBSE Blackboard Trace Table Full View
    function toggleTraceFullView(forceState) {
      toggleDryrunFullView(forceState);
    }

    window.toggleTraceFullView = toggleTraceFullView;

    const btnExpandTrace = document.getElementById('btn-expand-trace');
    if (btnExpandTrace) {
      btnExpandTrace.addEventListener('click', () => toggleTraceFullView());
    }

    // Direct button in Player Bar to open trace table in Full View
    const btnOpenTraceFull = document.getElementById('btn-open-trace-full');
    if (btnOpenTraceFull) {
      btnOpenTraceFull.addEventListener('click', () => {
        toggleDryrunFullView(true);
      });
    }

    // Stepping controls inside full view trace table
    const btnTracePrev = document.getElementById('btn-trace-prev');
    const btnTracePlay = document.getElementById('btn-trace-play');
    const btnTraceNext = document.getElementById('btn-trace-next');
    const origBack = document.getElementById('btn-back');
    const origPlay = document.getElementById('btn-play');
    const origNext = document.getElementById('btn-next');

    if (btnTracePrev && origBack) {
      btnTracePrev.addEventListener('click', () => origBack.click());
    }
    if (btnTracePlay && origPlay) {
      btnTracePlay.addEventListener('click', () => {
        origPlay.click();
        btnTracePlay.textContent = origPlay.textContent;
      });
    }
    if (btnTraceNext && origNext) {
      btnTraceNext.addEventListener('click', () => origNext.click());
    }

    const btnJumpActiveTrace = document.getElementById('btn-jump-active-trace');
    if (btnJumpActiveTrace) {
      btnJumpActiveTrace.addEventListener('click', () => {
        const traceCard = document.getElementById('trace-card-section') || document.querySelector('.trace-card');
        const activeRow = traceCard ? traceCard.querySelector('tr.active-row') : null;
        if (activeRow) {
          activeRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      });
    }

    // Escape key listener to exit full view (for trace table or dry run)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const traceCard = document.getElementById('trace-card-section') || document.querySelector('.trace-card');
        if (traceCard && traceCard.classList.contains('trace-fullscreen')) {
          toggleTraceFullView(false);
          return;
        }
        const appMain = document.querySelector('.app-main');
        if (appMain && appMain.classList.contains('dryrun-fullview')) {
          toggleDryrunFullView(false);
          return;
        }
      }
    });

    // Security Guards & Anti-Download Protection
    initSecurityGuards();

    const btnFriendly = document.getElementById('btn-mode-friendly');
    if (btnFriendly) btnFriendly.addEventListener('click', () => Terminology.setMode('friendly'));

    const btnExam = document.getElementById('btn-mode-exam');
    if (btnExam) btnExam.addEventListener('click', () => Terminology.setMode('exam'));

    const btnTheme = document.getElementById('btn-theme-toggle');
    if (btnTheme && document.body) {
      let savedTheme = null;
      try { savedTheme = localStorage.getItem('devarena_theme'); } catch (e) {}

      if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        document.body.classList.remove('dark-theme');
        btnTheme.textContent = '☀️';
      } else {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        btnTheme.textContent = '🌙';
      }

      btnTheme.addEventListener('click', () => {
        if (!document.body) return;
        const isLight = document.body.classList.toggle('light-theme');
        if (isLight) {
          document.body.classList.remove('dark-theme');
          btnTheme.textContent = '☀️';
          try { localStorage.setItem('devarena_theme', 'light'); } catch (e) {}
        } else {
          document.body.classList.add('dark-theme');
          btnTheme.textContent = '🌙';
          try { localStorage.setItem('devarena_theme', 'dark'); } catch (e) {}
        }
      });
    }

    const modalHelp = document.getElementById('modal-help');
    const btnOpenHelp = document.getElementById('btn-open-help');
    const btnCloseHelp = document.getElementById('btn-close-help');
    if (btnOpenHelp && modalHelp) btnOpenHelp.addEventListener('click', () => modalHelp.classList.add('show'));
    if (btnCloseHelp && modalHelp) btnCloseHelp.addEventListener('click', () => modalHelp.classList.remove('show'));

    const btnOpenConcepts = document.getElementById('btn-open-concepts');
    const modalConcepts = document.getElementById('modal-concepts');
    if (btnOpenConcepts) {
      btnOpenConcepts.addEventListener('click', () => {
        if (modalConcepts) {
          modalConcepts.classList.add('show');
        } else {
          const tabPyq = document.getElementById('tab-btn-pyq');
          if (tabPyq) tabPyq.click();
        }
      });
    }

    document.querySelectorAll('.info-icon-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (modalConcepts) {
          modalConcepts.classList.add('show');
        } else {
          const tabPyq = document.getElementById('tab-btn-pyq');
          if (tabPyq) tabPyq.click();
        }
      });
    });

    if (typeof window !== 'undefined' && window.location) {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('test') === '1' && typeof GoldenTestRunner !== 'undefined') {
        GoldenTestRunner.runTests();
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', initApp);
    } else {
      initApp();
    }
  }

  // Global backward-compatible exports
  if (typeof window !== 'undefined') {
    if (typeof Interpreter !== 'undefined') window.Interpreter = Interpreter;
    if (typeof UI !== 'undefined') {
      window.UI = UI;
      window.stepForward = UI.stepForward;
      window.stepBackward = UI.stepBackward;
    }
    if (typeof FlowchartEngine !== 'undefined') {
      window.renderVisualFlowchart = FlowchartEngine.renderVisualFlowchart;
      window.__zoomFlowchart = (delta) => FlowchartEngine.zoomFlowchart(delta);
      window.__resetFlowchartZoom = () => FlowchartEngine.resetFlowchartZoom();
      window.__centerActiveFlowNode = () => FlowchartEngine.centerActiveFlowNode();
    }
    if (typeof DataStructuresVisualizer !== 'undefined') {
      window.renderDataStructures = DataStructuresVisualizer.renderDataStructures;
      window.renderBubbleMatrixView = DataStructuresVisualizer.renderBubbleMatrixView;
      window.setDSMode = (mode) => DataStructuresVisualizer.setDSMode(mode);
    }
    if (typeof PRESETS !== 'undefined') window.PRESETS = PRESETS;
    if (typeof GoldenTestRunner !== 'undefined') window.GoldenTestRunner = GoldenTestRunner;
  }
})();
