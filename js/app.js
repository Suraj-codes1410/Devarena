/* ==========================================================================
   APPLICATION BOOTSTRAP & LIFECYCLE INITIALIZER
   ========================================================================== */
(function() {
  'use strict';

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

    // Expand / Collapse Dry Run Layout
    const btnExpandDryrun = document.getElementById('btn-expand-dryrun');
    const appMain = document.querySelector('.app-main');
    if (btnExpandDryrun && appMain) {
      btnExpandDryrun.addEventListener('click', () => {
        const isExpanded = appMain.classList.toggle('dryrun-expanded');
        btnExpandDryrun.textContent = isExpanded ? '⛶ Standard View' : '⛶ Expand View';
        btnExpandDryrun.title = isExpanded ? 'Switch back to standard two-column view' : 'Expand blackboard dry-run workspace';
      });
    }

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
    if (btnOpenConcepts) {
      btnOpenConcepts.addEventListener('click', () => {
        const tabBridge = document.getElementById('tab-btn-bridge');
        if (tabBridge) tabBridge.click();
      });
    }

    document.querySelectorAll('.info-icon-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabBridge = document.getElementById('tab-btn-bridge');
        if (tabBridge) tabBridge.click();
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
