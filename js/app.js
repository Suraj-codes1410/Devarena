/* ==========================================================================
   APPLICATION BOOTSTRAP & LIFECYCLE INITIALIZER
   ========================================================================== */
(function() {
  'use strict';

  function initSecurityGuards() {
    try {
      console.log(
        '%c[DevArena Studio Security Notice]\n%cThis application, its AST execution engine, flowchart generator, and curriculum visualizers are protected intellectual property. Unauthorized reproduction, scraping, downloading, or reverse engineering is strictly prohibited.',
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
        btnExpandFlowchart.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get(isExpanded ? 'minimize' : 'maximize', 'ui-icon-xs') : ''} ${isExpanded ? 'Contract Canvas' : 'Expand Canvas'}`;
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

      const iconSvg = typeof Icons !== 'undefined' ? Icons.get(isFull ? 'minimize' : 'maximize', 'ui-icon-xs') : '';
      const label = isFull ? 'Standard View' : 'Full Screen';
      const title = isFull ? 'Exit full screen (or press Esc)' : 'Expand blackboard trace table & studio fully on screen';

      if (btnExpandDryrun) {
        btnExpandDryrun.innerHTML = `<span class="expand-icon">${iconSvg}</span> <span class="expand-text">${label}</span>`;
        btnExpandDryrun.title = title;
        btnExpandDryrun.classList.toggle('active', isFull);
        btnExpandDryrun.setAttribute('aria-pressed', String(isFull));
      }

      if (btnTabExpand) {
        btnTabExpand.innerHTML = `<span class="expand-icon">${iconSvg}</span> <span class="expand-text">${isFull ? 'Standard' : 'Full View'}</span>`;
        btnTabExpand.title = title;
        btnTabExpand.classList.toggle('active', isFull);
        btnTabExpand.setAttribute('aria-pressed', String(isFull));
      }

      if (btnExpandTrace) {
        btnExpandTrace.innerHTML = `<span class="expand-icon">${iconSvg}</span> <span class="expand-text">${label}</span>`;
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
          const tableResp = traceCard.querySelector('.table-responsive');
          const activeRow = traceCard.querySelector('tr.active-row');
          if (activeRow && tableResp) {
            const rowTop = activeRow.offsetTop;
            const rowHeight = activeRow.offsetHeight;
            const containerScroll = tableResp.scrollTop;
            const containerHeight = tableResp.clientHeight;
            if (rowTop < containerScroll) {
              tableResp.scrollTop = rowTop;
            } else if (rowTop + rowHeight > containerScroll + containerHeight) {
              tableResp.scrollTop = rowTop + rowHeight - containerHeight;
            }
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
      const traceCard = document.getElementById('trace-card-section') || document.querySelector('.trace-card');
      const btnExpandTrace = document.getElementById('btn-expand-trace');
      const btnBackWorkspace = document.getElementById('btn-trace-back-workspace');
      if (!traceCard) return;

      const isFull = typeof forceState === 'boolean'
        ? forceState
        : !traceCard.classList.contains('trace-fullscreen');

      traceCard.classList.toggle('trace-fullscreen', isFull);
      document.body.classList.toggle('trace-fullscreen-active', isFull);

      if (btnBackWorkspace) {
        btnBackWorkspace.style.display = isFull ? 'inline-flex' : 'none';
      }

      const iconSvg = typeof Icons !== 'undefined' ? Icons.get(isFull ? 'minimize' : 'maximize', 'ui-icon-xs') : '';
      const label = isFull ? 'Exit Full Screen' : 'Full Screen View';
      const title = isFull ? 'Exit full screen (or press Esc)' : 'Expand blackboard trace table fully on screen';

      if (btnExpandTrace) {
        btnExpandTrace.innerHTML = `<span class="expand-icon">${iconSvg}</span> <span class="expand-text">${label}</span>`;
        btnExpandTrace.title = title;
        btnExpandTrace.classList.toggle('active', isFull);
        btnExpandTrace.setAttribute('aria-pressed', String(isFull));
      }

      if (isFull) {
        setTimeout(() => {
          const tableResp = traceCard.querySelector('.table-responsive');
          const activeRow = traceCard.querySelector('tr.active-row');
          if (activeRow && tableResp) {
            activeRow.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        }, 50);
      }
    }

    window.toggleTraceFullView = toggleTraceFullView;

    const btnExpandTrace = document.getElementById('btn-expand-trace');
    if (btnExpandTrace) {
      btnExpandTrace.addEventListener('click', () => toggleTraceFullView());
    }

    const btnBackWorkspace = document.getElementById('btn-trace-back-workspace');
    if (btnBackWorkspace) {
      btnBackWorkspace.addEventListener('click', () => toggleTraceFullView(false));
    }

    // Initialize Interactive Draggable Splitters for 100vh Single-Page Workspace
    function initSplitters() {
      const splitterV = document.getElementById('splitter-v');
      const splitterH = document.getElementById('splitter-h');
      const leftPane = document.getElementById('left-pane');
      const workspaceTop = document.getElementById('workspace-top');
      const appMain = document.getElementById('app-main');

      if (splitterV && leftPane && workspaceTop) {
        let isDraggingV = false;

        splitterV.addEventListener('mousedown', (e) => {
          isDraggingV = true;
          splitterV.classList.add('dragging');
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';
          e.preventDefault();
        });

        splitterV.addEventListener('dblclick', () => {
          leftPane.style.width = '44%';
          try { localStorage.setItem('devarena_split_v', '44'); } catch (err) {}
        });

        document.addEventListener('mousemove', (e) => {
          if (!isDraggingV) return;
          const rect = workspaceTop.getBoundingClientRect();
          const offsetX = e.clientX - rect.left;
          const minW = 280;
          const maxW = rect.width - 320;
          const clampedX = Math.max(minW, Math.min(maxW, offsetX));
          const pct = (clampedX / rect.width) * 100;
          leftPane.style.width = `${pct}%`;
          try { localStorage.setItem('devarena_split_v', pct.toFixed(1)); } catch (err) {}
        });

        document.addEventListener('mouseup', () => {
          if (isDraggingV) {
            isDraggingV = false;
            splitterV.classList.remove('dragging');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
          }
        });

        splitterV.addEventListener('touchstart', () => {
          isDraggingV = true;
          splitterV.classList.add('dragging');
        }, { passive: true });

        document.addEventListener('touchmove', (e) => {
          if (!isDraggingV || !e.touches[0]) return;
          const rect = workspaceTop.getBoundingClientRect();
          const offsetX = e.touches[0].clientX - rect.left;
          const minW = 280;
          const maxW = rect.width - 320;
          const clampedX = Math.max(minW, Math.min(maxW, offsetX));
          const pct = (clampedX / rect.width) * 100;
          leftPane.style.width = `${pct}%`;
        }, { passive: true });

        document.addEventListener('touchend', () => {
          if (isDraggingV) {
            isDraggingV = false;
            splitterV.classList.remove('dragging');
          }
        });

        try {
          const savedV = localStorage.getItem('devarena_split_v');
          if (savedV && !isNaN(Number(savedV))) {
            const val = Number(savedV);
            if (val >= 25 && val <= 75) leftPane.style.width = `${val}%`;
          }
        } catch (err) {}
      }

      if (splitterH && workspaceTop && appMain) {
        let isDraggingH = false;

        splitterH.addEventListener('mousedown', (e) => {
          isDraggingH = true;
          splitterH.classList.add('dragging');
          document.body.style.cursor = 'row-resize';
          document.body.style.userSelect = 'none';
          e.preventDefault();
        });

        splitterH.addEventListener('dblclick', () => {
          workspaceTop.style.height = '60%';
          try { localStorage.setItem('devarena_split_h', '60'); } catch (err) {}
        });

        document.addEventListener('mousemove', (e) => {
          if (!isDraggingH) return;
          const rect = appMain.getBoundingClientRect();
          const offsetY = e.clientY - rect.top;
          const minH = 180;
          const maxH = rect.height - 120;
          const clampedY = Math.max(minH, Math.min(maxH, offsetY));
          const pct = (clampedY / rect.height) * 100;
          workspaceTop.style.height = `${pct}%`;
          try { localStorage.setItem('devarena_split_h', pct.toFixed(1)); } catch (err) {}
        });

        document.addEventListener('mouseup', () => {
          if (isDraggingH) {
            isDraggingH = false;
            splitterH.classList.remove('dragging');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
          }
        });

        splitterH.addEventListener('touchstart', () => {
          isDraggingH = true;
          splitterH.classList.add('dragging');
        }, { passive: true });

        document.addEventListener('touchmove', (e) => {
          if (!isDraggingH || !e.touches[0]) return;
          const rect = appMain.getBoundingClientRect();
          const offsetY = e.touches[0].clientY - rect.top;
          const minH = 180;
          const maxH = rect.height - 120;
          const clampedY = Math.max(minH, Math.min(maxH, offsetY));
          const pct = (clampedY / rect.height) * 100;
          workspaceTop.style.height = `${pct}%`;
        }, { passive: true });

        document.addEventListener('touchend', () => {
          if (isDraggingH) {
            isDraggingH = false;
            splitterH.classList.remove('dragging');
          }
        });

        try {
          const savedH = localStorage.getItem('devarena_split_h');
          if (savedH && !isNaN(Number(savedH))) {
            const val = Number(savedH);
            if (val >= 30 && val <= 85) workspaceTop.style.height = `${val}%`;
          }
        } catch (err) {}
      }
    }

    initSplitters();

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
        const tableResp = traceCard ? traceCard.querySelector('.table-responsive') : null;
        const activeRow = traceCard ? traceCard.querySelector('tr.active-row') : null;
        if (activeRow && tableResp) {
          tableResp.scrollTop = activeRow.offsetTop - (tableResp.clientHeight / 2) + (activeRow.offsetHeight / 2);
        }
      });
    }

    // Blackboard Trace Table Resizing & Sizing Controls
    initTraceTableSizing();

    function initTraceTableSizing() {
      const traceCard = document.getElementById('trace-card-section') || document.querySelector('.trace-card');
      const tableResponsive = traceCard ? traceCard.querySelector('.table-responsive') : null;
      const resizeHandle = document.getElementById('trace-resize-handle');
      const btnExpandHeight = document.getElementById('btn-trace-expand-height');
      const traceSizeText = document.getElementById('trace-size-text');
      if (!traceCard || !tableResponsive) return;

      const DEFAULT_COMPACT_HEIGHT = 260;
      const DEFAULT_EXPANDED_HEIGHT = 520;
      const MIN_HEIGHT = 160;
      const MAX_HEIGHT = 1200;

      let savedHeight = null;
      let savedExpanded = null;
      try {
        savedHeight = parseInt(localStorage.getItem('devarena_trace_height'), 10);
        savedExpanded = localStorage.getItem('devarena_trace_is_expanded') === 'true';
      } catch (e) {}

      let isExpanded = Boolean(savedExpanded);

      function applyHeight(height, markExpanded = null) {
        const clampedHeight = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Math.round(height)));
        document.documentElement.style.setProperty('--trace-table-height', `${clampedHeight}px`);
        tableResponsive.style.height = `${clampedHeight}px`;

        if (markExpanded !== null) {
          isExpanded = markExpanded;
        } else {
          isExpanded = clampedHeight >= DEFAULT_EXPANDED_HEIGHT - 30;
        }

        traceCard.classList.toggle('is-expanded', isExpanded);
        if (btnExpandHeight) {
          btnExpandHeight.classList.toggle('active', isExpanded);
          btnExpandHeight.setAttribute('aria-expanded', String(isExpanded));
          if (traceSizeText) {
            traceSizeText.textContent = isExpanded ? 'Compact Height' : 'Expand Height';
          }
          btnExpandHeight.title = isExpanded
            ? 'Switch to Compact Height (5-6 rows)'
            : 'Expand trace table height to view more rows (15+ rows)';
        }

        try {
          localStorage.setItem('devarena_trace_height', String(clampedHeight));
          localStorage.setItem('devarena_trace_is_expanded', String(isExpanded));
        } catch (e) {}

        const activeRow = traceCard.querySelector('tr.active-row');
        if (activeRow && tableResponsive) {
          const rowTop = activeRow.offsetTop;
          const rowHeight = activeRow.offsetHeight;
          const containerScroll = tableResponsive.scrollTop;
          const containerHeight = tableResponsive.clientHeight;
          if (rowTop < containerScroll) {
            tableResponsive.scrollTop = rowTop;
          } else if (rowTop + rowHeight > containerScroll + containerHeight) {
            tableResponsive.scrollTop = rowTop + rowHeight - containerHeight;
          }
        }
      }

      // Apply initial height
      if (!isNaN(savedHeight) && savedHeight >= MIN_HEIGHT) {
        applyHeight(savedHeight, isExpanded);
      } else if (isExpanded) {
        applyHeight(DEFAULT_EXPANDED_HEIGHT, true);
      } else {
        applyHeight(DEFAULT_COMPACT_HEIGHT, false);
      }

      // Toggle button listener
      if (btnExpandHeight) {
        btnExpandHeight.addEventListener('click', (e) => {
          e.preventDefault();
          if (isExpanded) {
            applyHeight(DEFAULT_COMPACT_HEIGHT, false);
          } else {
            applyHeight(DEFAULT_EXPANDED_HEIGHT, true);
          }
        });
      }

      // Drag to resize handle
      if (resizeHandle) {
        let startY = 0;
        let startHeight = 0;
        let isDragging = false;

        function onPointerDown(e) {
          isDragging = true;
          startY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
          startHeight = tableResponsive.getBoundingClientRect().height;
          if (document.body) document.body.classList.add('trace-resizing');
          resizeHandle.classList.add('is-dragging');
          window.addEventListener('mousemove', onPointerMove, { passive: false });
          window.addEventListener('mouseup', onPointerUp);
          window.addEventListener('touchmove', onPointerMove, { passive: false });
          window.addEventListener('touchend', onPointerUp);
          e.preventDefault();
        }

        function onPointerMove(e) {
          if (!isDragging) return;
          const clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : undefined);
          if (clientY === undefined) return;
          const deltaY = clientY - startY;
          const newHeight = startHeight + deltaY;
          applyHeight(newHeight);
          if (e.cancelable) e.preventDefault();
        }

        function onPointerUp() {
          if (!isDragging) return;
          isDragging = false;
          if (document.body) document.body.classList.remove('trace-resizing');
          resizeHandle.classList.remove('is-dragging');
          window.removeEventListener('mousemove', onPointerMove);
          window.removeEventListener('mouseup', onPointerUp);
          window.removeEventListener('touchmove', onPointerMove);
          window.removeEventListener('touchend', onPointerUp);
        }

        resizeHandle.addEventListener('mousedown', onPointerDown);
        resizeHandle.addEventListener('touchstart', onPointerDown, { passive: false });

        // Double-click to toggle compact/expanded
        resizeHandle.addEventListener('dblclick', () => {
          if (isExpanded) {
            applyHeight(DEFAULT_COMPACT_HEIGHT, false);
          } else {
            applyHeight(DEFAULT_EXPANDED_HEIGHT, true);
          }
        });

        // Keyboard accessibility
        resizeHandle.addEventListener('keydown', (e) => {
          const currentH = tableResponsive.getBoundingClientRect().height;
          if (e.key === 'ArrowDown') {
            applyHeight(currentH + 40);
            e.preventDefault();
          } else if (e.key === 'ArrowUp') {
            applyHeight(currentH - 40);
            e.preventDefault();
          } else if (e.key === 'Home') {
            applyHeight(DEFAULT_COMPACT_HEIGHT, false);
            e.preventDefault();
          } else if (e.key === 'End') {
            applyHeight(DEFAULT_EXPANDED_HEIGHT, true);
            e.preventDefault();
          } else if (e.key === 'Enter' || e.key === ' ') {
            if (isExpanded) {
              applyHeight(DEFAULT_COMPACT_HEIGHT, false);
            } else {
              applyHeight(DEFAULT_EXPANDED_HEIGHT, true);
            }
            e.preventDefault();
          }
        });
      }

      window.setTraceTableHeight = applyHeight;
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
        btnTheme.innerHTML = typeof Icons !== 'undefined' ? Icons.get('sun', 'ui-icon-md') : '';
      } else {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        btnTheme.innerHTML = typeof Icons !== 'undefined' ? Icons.get('moon', 'ui-icon-md') : '';
      }

      btnTheme.addEventListener('click', () => {
        if (!document.body) return;
        const isLight = document.body.classList.toggle('light-theme');
        if (isLight) {
          document.body.classList.remove('dark-theme');
          btnTheme.innerHTML = typeof Icons !== 'undefined' ? Icons.get('sun', 'ui-icon-md') : '';
          try { localStorage.setItem('devarena_theme', 'light'); } catch (e) {}
        } else {
          document.body.classList.add('dark-theme');
          btnTheme.innerHTML = typeof Icons !== 'undefined' ? Icons.get('moon', 'ui-icon-md') : '';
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

    // =========================================================================
    // LEARNER & TEACHER PERSONA ONBOARDING CONTROLLER
    // =========================================================================
    const DevArenaPersona = {
      ROLES: {
        beginner: {
          key: 'beginner',
          name: 'Beginner',
          badgeClass: 'role-beginner',
          defaultPreset: 'base',
          mode: 'friendly',
          tab: 'tab-btn-story',
          splitV: '46',
          splitH: '60',
          tourSteps: [
            {
              targetId: 'preset-select',
              fallbackTarget: '.editor-header-bar',
              title: 'Curriculum Presets & Code',
              text: 'Start here! Choose gentle starter topics like basic expressions or type Python code.'
            },
            {
              targetId: 'btn-run',
              fallbackTarget: '.editor-header-bar',
              title: 'Run & Trace Engine',
              text: 'Click Run & Trace (or press Ctrl+Enter). The engine executes code step-by-step so nothing is hidden.'
            },
            {
              targetId: 'player-step-forward',
              fallbackTarget: '.player-bar',
              title: 'Time-Travel Player Bar',
              text: 'Use Step Forward (or Right Arrow) to step line-by-line at your own speed.'
            },
            {
              targetId: 'right-pane',
              fallbackTarget: '.workspace-top',
              title: 'Memory Cubbyholes & Human Story',
              text: 'Watch your variables get created in memory with plain-English narration explaining what happened.'
            },
            {
              targetId: 'trace-card-section',
              fallbackTarget: '.workspace-bottom',
              title: 'CBSE Blackboard Trace Table',
              text: 'Standard exam trace table! Click any row to jump backward or forward in time.'
            }
          ]
        },
        intermediate: {
          key: 'intermediate',
          name: 'Intermediate',
          badgeClass: 'role-intermediate',
          defaultPreset: 'loops',
          mode: 'exam',
          tab: 'tab-btn-ast',
          splitV: '44',
          splitH: '58',
          tourSteps: [
            {
              targetId: 'preset-select',
              fallbackTarget: '.editor-header-bar',
              title: 'Curriculum Presets & Code',
              text: 'Explore nested loops, string slicing, and functions across 26 CBSE curriculum presets.'
            },
            {
              targetId: 'btn-run',
              fallbackTarget: '.editor-header-bar',
              title: 'Run & Trace Engine',
              text: 'Instant AST trace engine verifies logic and records conditions without browser freezing.'
            },
            {
              targetId: 'player-step-forward',
              fallbackTarget: '.player-bar',
              title: 'Time-Travel Player Bar',
              text: 'Scrub loop iterations or step backward to observe condition branches evaluate to True or False.'
            },
            {
              targetId: 'tab-btn-ast',
              fallbackTarget: '.right-pane',
              title: 'Live Code Flowcharts',
              text: 'Dynamic decision diamonds and loop blocks light up in real-time as execution flows.'
            },
            {
              targetId: 'trace-card-section',
              fallbackTarget: '.workspace-bottom',
              title: 'Blackboard Trace Table',
              text: 'Track iterations, variable deltas, and printed output formatted for full marks in CBSE exams.'
            }
          ]
        },
        pro: {
          key: 'pro',
          name: 'Pro',
          badgeClass: 'role-pro',
          defaultPreset: 'recursion',
          mode: 'exam',
          tab: 'tab-btn-ds',
          splitV: '42',
          splitH: '55',
          tourSteps: [
            {
              targetId: 'preset-select',
              fallbackTarget: '.editor-header-bar',
              title: 'Algorithms & Advanced Code',
              text: 'Test recursion, binary search, sorting algorithms, and custom complex Python scripts.'
            },
            {
              targetId: 'btn-run',
              fallbackTarget: '.editor-header-bar',
              title: 'Execution Engine',
              text: 'Dry-run with high-speed AST interpretation or switch to Real CPython 3.14 Pyodide engine.'
            },
            {
              targetId: 'player-step-forward',
              fallbackTarget: '.player-bar',
              title: 'Execution Slider',
              text: 'Time-travel across up to 2,000 recorded execution frames with sub-millisecond fidelity.'
            },
            {
              targetId: 'tab-btn-ds',
              fallbackTarget: '.right-pane',
              title: 'Data Structures & PVM Bytecode',
              text: 'Inspect LIFO call stacks, list heap references, and low-level Python Virtual Machine opcodes.'
            },
            {
              targetId: 'trace-card-section',
              fallbackTarget: '.workspace-bottom',
              title: 'Execution Trace Analysis',
              text: 'Deep inspection of statement expressions, mutation deltas, and state transitions.'
            }
          ]
        },
        teacher: {
          key: 'teacher',
          name: 'Teacher',
          badgeClass: 'role-teacher',
          defaultPreset: 'loops',
          mode: 'exam',
          tab: 'tab-btn-story',
          splitV: '40',
          splitH: '50',
          tourSteps: [
            {
              targetId: 'preset-select',
              fallbackTarget: '.editor-header-bar',
              title: 'Classroom Curriculum Library',
              text: '26 pre-loaded syllabus programs. No typing needed before starting a classroom lecture.'
            },
            {
              targetId: 'btn-run',
              fallbackTarget: '.editor-header-bar',
              title: 'Instant Execution',
              text: 'Dry-runs code instantly. Replaces slow and error-prone chalkboard handwriting.'
            },
            {
              targetId: 'player-step-forward',
              fallbackTarget: '.player-bar',
              title: 'Socratic Step-by-Step Tool',
              text: 'Pause before lines and ask students to predict output before hitting Step Forward.'
            },
            {
              targetId: 'btn-open-labsheet',
              fallbackTarget: '.header-actions',
              title: 'CBSE Lab Record Ready',
              text: 'Export verified code, problem statements, and trace tables directly into student practical sheets.'
            },
            {
              targetId: 'trace-card-section',
              fallbackTarget: '.workspace-bottom',
              title: 'Blackboard Trace Table',
              text: '50% projector height with Full Screen button. Students can copy the exact CBSE exam format.'
            }
          ]
        }
      },

      currentRole: 'beginner',

      getStoredRole() {
        try {
          return localStorage.getItem('devarena_user_role');
        } catch (e) {
          return null;
        }
      },

      setRole(roleKey, applyDefaults) {
        if (!this.ROLES[roleKey]) roleKey = 'beginner';
        this.currentRole = roleKey;
        try {
          localStorage.setItem('devarena_user_role', roleKey);
        } catch (e) {}

        this.updatePill(roleKey);
        this.updateModalSelection(roleKey);

        if (applyDefaults) {
          this.applyDefaults(roleKey);
        }
      },

      applyDefaults(roleKey) {
        const config = this.ROLES[roleKey] || this.ROLES.beginner;

        // 1. Terminology Mode
        if (typeof Terminology !== 'undefined' && typeof Terminology.setMode === 'function') {
          Terminology.setMode(config.mode);
        }

        // 2. Active Tab
        const tabBtn = document.getElementById(config.tab);
        if (tabBtn) tabBtn.click();

        // 3. Preset Code
        if (typeof UI !== 'undefined' && typeof UI.loadPreset === 'function') {
          UI.loadPreset(config.defaultPreset);
        }

        // 4. Splitters
        const leftPane = document.getElementById('left-pane');
        const workspaceTop = document.getElementById('workspace-top');
        if (leftPane && config.splitV) {
          leftPane.style.width = `${config.splitV}%`;
          try { localStorage.setItem('devarena_split_v', config.splitV); } catch (e) {}
        }
        if (workspaceTop && config.splitH) {
          workspaceTop.style.height = `${config.splitH}%`;
          try { localStorage.setItem('devarena_split_h', config.splitH); } catch (e) {}
        }
      },

      updatePill(roleKey) {
        const label = document.getElementById('current-role-label');
        const dot = document.getElementById('role-dot');
        const config = this.ROLES[roleKey] || this.ROLES.beginner;
        if (label) label.textContent = config.name;
        if (dot) {
          dot.className = `role-dot ${config.badgeClass}`;
        }
      },

      updateModalSelection(roleKey) {
        document.querySelectorAll('.persona-card').forEach(card => {
          const isSelected = card.getAttribute('data-role') === roleKey;
          card.classList.toggle('active', isSelected);
          card.setAttribute('aria-checked', String(isSelected));
        });
      },

      init() {
        const modalPersona = document.getElementById('modal-persona');
        const btnRoleSwitcher = document.getElementById('btn-role-switcher');
        const btnClosePersona = document.getElementById('btn-close-persona');
        const btnConfirm = document.getElementById('btn-confirm-persona');
        const btnGuideChangeRole = document.getElementById('btn-guide-change-role');
        const stored = this.getStoredRole();

        if (stored && this.ROLES[stored]) {
          this.currentRole = stored;
          this.updatePill(stored);
          this.updateModalSelection(stored);
        } else {
          // First visit: Auto-open modal after a gentle delay if no role selected yet
          this.currentRole = 'beginner';
          this.updatePill('beginner');
          this.updateModalSelection('beginner');
          if (modalPersona) {
            setTimeout(() => {
              if (!this.getStoredRole()) {
                modalPersona.classList.add('show');
              }
            }, 350);
          }
        }

        // Card Selection clicks
        document.querySelectorAll('.persona-card').forEach(card => {
          card.addEventListener('click', () => {
            const role = card.getAttribute('data-role');
            if (role && this.ROLES[role]) {
              this.currentRole = role;
              this.updateModalSelection(role);
            }
          });
          card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              card.click();
            }
          });
        });

        // Open Modal from Navbar Pill
        if (btnRoleSwitcher && modalPersona) {
          btnRoleSwitcher.addEventListener('click', () => {
            modalPersona.classList.add('show');
            btnRoleSwitcher.setAttribute('aria-expanded', 'true');
          });
        }

        // Open Modal from Guide
        if (btnGuideChangeRole && modalPersona) {
          btnGuideChangeRole.addEventListener('click', () => {
            const modalHelp = document.getElementById('modal-help');
            if (modalHelp) modalHelp.classList.remove('show');
            modalPersona.classList.add('show');
          });
        }

        // Close Modal
        if (btnClosePersona && modalPersona) {
          btnClosePersona.addEventListener('click', () => {
            modalPersona.classList.remove('show');
            if (btnRoleSwitcher) btnRoleSwitcher.setAttribute('aria-expanded', 'false');
          });
        }

        // Confirm Button
        if (btnConfirm && modalPersona) {
          btnConfirm.addEventListener('click', () => {
            const selectedRole = this.currentRole || 'beginner';
            const takeTour = document.getElementById('persona-opt-tour')?.checked ?? true;
            this.setRole(selectedRole, true);
            modalPersona.classList.remove('show');
            if (btnRoleSwitcher) btnRoleSwitcher.setAttribute('aria-expanded', 'false');

            if (takeTour) {
              setTimeout(() => {
                DevArenaTour.start(selectedRole);
              }, 250);
            }
          });
        }
      }
    };

    // =========================================================================
    // INTERACTIVE ANIMATED SPOTLIGHT TOUR CONTROLLER
    // =========================================================================
    const DevArenaTour = {
      isActive: false,
      currentStep: 0,
      activeRole: 'beginner',

      backdrop: null,
      spotlight: null,
      card: null,
      stepBadge: null,
      titleEl: null,
      textEl: null,
      btnPrev: null,
      btnNext: null,
      btnSkip: null,
      btnClose: null,

      init() {
        this.backdrop = document.getElementById('tour-backdrop');
        this.spotlight = document.getElementById('tour-spotlight');
        this.card = document.getElementById('tour-card');
        this.stepBadge = document.getElementById('tour-step-badge');
        this.titleEl = document.getElementById('tour-step-title');
        this.textEl = document.getElementById('tour-step-text');
        this.btnPrev = document.getElementById('btn-tour-prev');
        this.btnNext = document.getElementById('btn-tour-next');
        this.btnSkip = document.getElementById('btn-tour-skip');
        this.btnClose = document.getElementById('btn-tour-close');

        if (this.btnNext) this.btnNext.addEventListener('click', () => this.next());
        if (this.btnPrev) this.btnPrev.addEventListener('click', () => this.prev());
        if (this.btnSkip) this.btnSkip.addEventListener('click', () => this.end());
        if (this.btnClose) this.btnClose.addEventListener('click', () => this.end());

        // Replay tour button inside Guide modal
        const btnReplay = document.getElementById('btn-guide-replay-tour');
        if (btnReplay) {
          btnReplay.addEventListener('click', () => {
            const modalHelp = document.getElementById('modal-help');
            if (modalHelp) modalHelp.classList.remove('show');
            this.start(DevArenaPersona.currentRole || 'beginner');
          });
        }

        // Global Keydown Handler
        document.addEventListener('keydown', (e) => {
          if (!this.isActive) return;
          if (e.key === 'Escape') {
            e.preventDefault();
            this.end();
          } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
            e.preventDefault();
            this.next();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            this.prev();
          }
        });

        window.addEventListener('resize', () => {
          if (this.isActive) this.positionStep();
        });
      },

      start(roleKey) {
        this.activeRole = roleKey || DevArenaPersona.currentRole || 'beginner';
        this.currentStep = 0;
        this.isActive = true;

        if (this.backdrop) {
          this.backdrop.style.display = 'block';
          this.backdrop.setAttribute('aria-hidden', 'false');
        }

        this.positionStep();
      },

      getSteps() {
        const config = DevArenaPersona.ROLES[this.activeRole] || DevArenaPersona.ROLES.beginner;
        return config.tourSteps;
      },

      positionStep() {
        if (!this.isActive) return;
        const steps = this.getSteps();
        if (this.currentStep < 0 || this.currentStep >= steps.length) {
          this.end();
          return;
        }

        const step = steps[this.currentStep];
        let target = document.getElementById(step.targetId);
        if (!target && step.fallbackTarget) {
          target = document.querySelector(step.fallbackTarget);
        }
        if (!target) {
          target = document.getElementById('left-pane') || document.body;
        }

        // Update Text
        if (this.stepBadge) this.stepBadge.textContent = `Step ${this.currentStep + 1} of ${steps.length}`;
        if (this.titleEl) this.titleEl.textContent = step.title;
        if (this.textEl) this.textEl.textContent = step.text;
        if (this.btnPrev) this.btnPrev.disabled = this.currentStep === 0;
        if (this.btnNext) {
          this.btnNext.textContent = this.currentStep === steps.length - 1 ? 'Finish & Explore ➔' : 'Next ➔';
        }

        // Target Bounding Rect
        const rect = target.getBoundingClientRect();
        const pad = 6;
        const spotTop = Math.max(0, rect.top - pad);
        const spotLeft = Math.max(0, rect.left - pad);
        const spotW = Math.min(window.innerWidth - spotLeft, rect.width + (pad * 2));
        const spotH = Math.min(window.innerHeight - spotTop, rect.height + (pad * 2));

        if (this.spotlight) {
          this.spotlight.style.top = `${spotTop}px`;
          this.spotlight.style.left = `${spotLeft}px`;
          this.spotlight.style.width = `${spotW}px`;
          this.spotlight.style.height = `${spotH}px`;
        }

        // Position Floating Card
        if (this.card) {
          const cardW = 330;
          const cardH = 200;
          let cardTop;
          let cardLeft;

          // Vertical placement
          if (spotTop + spotH + cardH + 16 < window.innerHeight) {
            cardTop = spotTop + spotH + 12;
          } else if (spotTop - cardH - 16 > 0) {
            cardTop = spotTop - cardH - 12;
          } else {
            cardTop = Math.max(16, (window.innerHeight - cardH) / 2);
          }

          // Horizontal alignment
          cardLeft = spotLeft + (spotW / 2) - (cardW / 2);
          cardLeft = Math.max(16, Math.min(window.innerWidth - cardW - 16, cardLeft));

          this.card.style.top = `${cardTop}px`;
          this.card.style.left = `${cardLeft}px`;
        }
      },

      next() {
        const steps = this.getSteps();
        if (this.currentStep < steps.length - 1) {
          this.currentStep++;
          this.positionStep();
        } else {
          this.end();
        }
      },

      prev() {
        if (this.currentStep > 0) {
          this.currentStep--;
          this.positionStep();
        }
      },

      end() {
        this.isActive = false;
        if (this.backdrop) {
          this.backdrop.style.display = 'none';
          this.backdrop.setAttribute('aria-hidden', 'true');
        }
        try {
          localStorage.setItem('devarena_tour_completed', 'true');
        } catch (e) {}
      }
    };

    DevArenaPersona.init();
    DevArenaTour.init();

    window.DevArenaPersona = DevArenaPersona;
    window.DevArenaTour = DevArenaTour;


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
