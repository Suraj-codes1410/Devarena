    /* ==========================================================================
       MODULE 6: UI CONTROLLER, VISUAL AST TREE & BLACKBOARD TRACE
       ========================================================================== */
    var UI = (function() {
      let snapshots = [];
      let currentIndex = 0;
      let isPlaying = false;
      let playTimer = null;
      let currentTokens = [];
      let currentAST = null;

      let currentEngine = 'instant'; // 'instant' | 'real'
      let updateEngineToggleUI = function() {};
      let triggerFallbackToRealEngine = function() {};

      function checkEnginePreviewFlag() {
        let isPreview = false;
        try {
          if (typeof localStorage !== 'undefined' && localStorage.getItem('devarena_cpython_preview') === 'true') {
            isPreview = true;
          }
        } catch (e) {}

        try {
          if (typeof window !== 'undefined' && window.location) {
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.get('engine') === 'real') {
              isPreview = true;
            }
          }
        } catch (e) {}

        return isPreview;
      }

      // Elements
      const codeInput = document.getElementById('code-input');
      const editorGutter = document.getElementById('editor-gutter');
      const editorHighlight = document.getElementById('editor-highlight');
      const statusIndicator = document.getElementById('status-indicator');
      const scrubber = document.getElementById('step-scrubber');
      const stepLabel = document.getElementById('step-label');
      const btnPlay = document.getElementById('btn-play');
      const btnNext = document.getElementById('btn-next');
      const btnBack = document.getElementById('btn-back');
      const btnReset = document.getElementById('btn-reset');
      const speedSelect = document.getElementById('speed-select');

      const storyEventType = document.getElementById('story-event-type');
      const storyStepInfo = document.getElementById('story-step-info');
      const storyBody = document.getElementById('story-body');
      const storyDetail = document.getElementById('story-detail');
      const storyExplanation = document.getElementById('story-explanation');
      const storyExplanationText = document.getElementById('story-explanation-text');

      const memoryContainer = document.getElementById('memory-boxes-container');
      const varCountLabel = document.getElementById('var-count-label');
      const consoleOutput = document.getElementById('console-output');
      const outputLinesCount = document.getElementById('output-lines-count');
      const callStackSection = document.getElementById('call-stack-section');
      const callStackContainer = document.getElementById('call-stack-container');

      const traceTableBody = document.getElementById('trace-table-body');
      const tokenPillsContainer = document.getElementById('token-pills-container');
      const visualAstTree = document.getElementById('visual-ast-tree');
      const bytecodeList = document.getElementById('bytecode-list');
      const trayStackContainer = document.getElementById('tray-stack-container');

      function resetHighlightColor() {
        if (!editorHighlight) return;
        editorHighlight.style.background = '';
        editorHighlight.style.borderColor = '';
      }

      function positionEditorHighlight(lineNum) {
        if (!editorHighlight || !codeInput) return;
        const lines = (codeInput.value || '').split('\n');
        if (lineNum > 0 && lineNum <= lines.length) {
          editorHighlight.style.display = 'block';

          const editorBody = codeInput.closest('.editor-body') || editorHighlight.parentElement;
          const gutterLines = editorGutter ? editorGutter.querySelectorAll('.gutter-line') : [];
          const targetGutter = gutterLines[lineNum - 1];

          let topPx = 0;
          let heightPx = 26;

          if (targetGutter && editorBody) {
            const bodyRect = editorBody.getBoundingClientRect();
            const gutterRect = targetGutter.getBoundingClientRect();
            if (bodyRect.height > 0 && gutterRect.height > 0) {
              topPx = gutterRect.top - bodyRect.top;
              heightPx = gutterRect.height;
            } else {
              const cs = window.getComputedStyle(codeInput);
              const lh = parseFloat(cs.lineHeight) || 26;
              const pt = parseFloat(cs.paddingTop) || 8;
              topPx = (lineNum - 1) * lh + pt - (codeInput.scrollTop || 0);
              heightPx = lh;
            }
          } else {
            const cs = window.getComputedStyle(codeInput);
            const lh = parseFloat(cs.lineHeight) || 26;
            const pt = parseFloat(cs.paddingTop) || 8;
            topPx = (lineNum - 1) * lh + pt - (codeInput.scrollTop || 0);
            heightPx = lh;
          }

          editorHighlight.style.top = `${Math.round(topPx)}px`;
          editorHighlight.style.height = `${Math.round(heightPx)}px`;
        } else {
          editorHighlight.style.display = 'none';
        }
      }

      function updateGutter() {
        const lines = codeInput.value.split('\n');
        let html = '';
        const curSnap = snapshots[currentIndex];
        const activeLine = curSnap ? curSnap.line : -1;

        const completedLines = new Set();
        for (let i = 0; i <= currentIndex; i++) {
          if (snapshots[i] && snapshots[i].line) {
            completedLines.add(snapshots[i].line);
          }
        }

        for (let i = 1; i <= lines.length; i++) {
          const isActive = i === activeLine;
          const isDone = completedLines.has(i) && !isActive;
          html += `<div class="gutter-line ${isActive ? 'active' : ''} ${isDone ? 'completed' : ''}">${i}</div>`;
        }
        editorGutter.innerHTML = html;

        resetHighlightColor();
        positionEditorHighlight(activeLine);

        const lineCountBadge = document.getElementById('editor-lines-badge');
        if (lineCountBadge) {
          lineCountBadge.textContent = `${lines.length} line${lines.length === 1 ? '' : 's'}`;
        }
      }


      function renderSnapshot(idx) {
        if (!snapshots || snapshots.length === 0) return;
        currentIndex = Math.max(0, Math.min(idx, snapshots.length - 1));
        const snap = snapshots[currentIndex];

        scrubber.value = currentIndex + 1;
        stepLabel.textContent = `Step ${currentIndex + 1} of ${snapshots.length}`;

        if (snap.event === 'error') {
          storyEventType.textContent = 'RUNTIME ERROR';
          storyEventType.style.color = 'var(--accent-red)';
          storyStepInfo.innerHTML = `Line ${snap.line} • Step ${snap.step} <span class="badge-error" style="display: inline-flex; align-items: center; gap: 4px; background: var(--accent-red, #ef4444); color: #fff; font-weight: 700; padding: 2px 6px; border-radius: 4px; font-size: 0.72rem; margin-left: 6px;">${typeof Icons !== 'undefined' ? Icons.get('alertCircle', 'ui-icon-xs') : ''} Error</span>`;
        } else if (snap.incomplete) {
          storyEventType.textContent = snap.event.toUpperCase();
          storyEventType.style.color = '';
          storyStepInfo.innerHTML = `Line ${snap.line} • Step ${snap.step} <span class="badge-incomplete" style="display: inline-flex; align-items: center; gap: 4px; background: #f59e0b; color: #111827; font-weight: 700; padding: 2px 6px; border-radius: 4px; font-size: 0.72rem; margin-left: 6px;">${typeof Icons !== 'undefined' ? Icons.get('alertTriangle', 'ui-icon-xs') : ''} Interrupted</span>`;
        } else {
          storyEventType.textContent = snap.event.toUpperCase();
          storyEventType.style.color = '';
          storyStepInfo.textContent = `Line ${snap.line} • Step ${snap.step}`;
        }
        storyBody.textContent = snap.story;
        storyDetail.textContent = snap.stmt ? `Code: ${snap.stmt}` : snap.explanation;

        if (storyExplanation && storyExplanationText) {
          if (snap.explanation) {
            storyExplanation.style.display = 'flex';
            storyExplanationText.textContent = snap.explanation;
          } else {
            storyExplanation.style.display = 'none';
            storyExplanationText.textContent = '';
          }
        }

        renderMemory(snap);

        if (snap.callStack && snap.callStack.length > 0) {
          callStackSection.style.display = 'block';
          renderCallStack(snap.callStack);
        } else {
          callStackSection.style.display = 'none';
        }

        renderConsole(snap.output);
        renderTraceTable(currentIndex);
        renderVirtualMachine(snap);
        if (window.renderVisualFlowchart) window.renderVisualFlowchart(currentAST, snap.line, snap);
        if (window.renderDataStructures) window.renderDataStructures(snap, snap.line);
        if (window.updateCodePeek) window.updateCodePeek(snap.line);
        updateGutter();

        btnBack.disabled = currentIndex === 0;
        btnReset.disabled = currentIndex === 0;
        btnNext.disabled = currentIndex === snapshots.length - 1;
      }

      function renderMemory(snap) {
        const vars = Object.assign({}, snap.globals || {}, snap.vars || {});
        const changedNames = new Set(snap.changed || []);
        const varEntries = Object.entries(vars).filter(([k, v]) => !v._isFunction && v.type !== 'function');

        varCountLabel.textContent = `${varEntries.length} variable${varEntries.length === 1 ? '' : 's'} in memory`;

        if (varEntries.length === 0) {
          memoryContainer.innerHTML = `
            <div style="color: var(--text-muted); font-size: 0.82rem; font-style: italic; grid-column: 1/-1;">
              No variables allocated yet. Step forward to observe memory changes.
            </div>`;
          return;
        }

        const listGroups = {};
        const nonListEntries = [];

        varEntries.forEach(([name, val]) => {
          if (val.type === 'list' && val.id) {
            if (!listGroups[val.id]) listGroups[val.id] = { names: [], obj: val };
            listGroups[val.id].names.push(name);
          } else {
            nonListEntries.push([name, val]);
          }
        });

        let html = '';

        nonListEntries.forEach(([name, val]) => {
          const isChanged = changedNames.has(name);
          const isDataFrame = val.type === 'DataFrame';
          const isSeries = val.type === 'Series';
          const isDict = val.type === 'dict';
          const isComplex = isDataFrame || isSeries || isDict || (typeof val.display === 'string' && val.display.length > 20);

          if (isDataFrame) {
            const rows = (val.shape && val.shape[0] !== undefined) ? val.shape[0] : (val.length || '?');
            const cols = (val.shape && val.shape[1] !== undefined) ? val.shape[1] : (val.columns ? val.columns.length : '?');
            const colList = val.columns && val.columns.length > 0
              ? val.columns.map(c => `<span class="df-col-badge">${escapeHtml(c)}</span>`).join('')
              : '';

            html += `
              <div class="var-box var-box-dataframe ${isChanged ? 'just-changed' : ''}">
                <div class="changed-cue">Updated</div>
                <div class="var-header">
                  <span class="var-name" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('table', 'ui-icon-xs icon-blue') : ''} ${escapeHtml(name)}</span>
                  <span class="var-type df-badge">DATAFRAME (${rows}×${cols})</span>
                </div>
                <div class="df-card-content">
                  <div class="df-card-shape" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} ${rows} rows × ${cols} columns</div>
                  ${colList ? `<div class="df-cols-row"><span class="df-cols-label">Cols:</span> ${colList}</div>` : ''}
                </div>
              </div>`;
            return;
          }

          html += `
            <div class="var-box ${isComplex ? 'var-box-complex' : ''} ${isChanged ? 'just-changed' : ''}">
              <div class="changed-cue">Updated</div>
              <div class="var-header">
                <span class="var-name" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get(isDict ? 'bookOpen' : 'tag', 'ui-icon-xs ' + (isDict ? 'icon-purple' : 'icon-blue')) : ''} ${escapeHtml(name)}</span>
                <span class="var-type">${escapeHtml(val.type)}</span>
              </div>
              <div class="var-value ${isComplex ? 'var-value-complex' : ''}">${escapeHtml(val.display)}</div>
            </div>`;
        });

        Object.entries(listGroups).forEach(([id, group]) => {
          const isChanged = group.names.some(n => changedNames.has(n));
          const listItems = group.obj.value || [];

          html += `
            <div class="list-box-container ${isChanged ? 'just-changed' : ''}">
              <div class="list-alias-header">
                <span style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('box', 'ui-icon-xs icon-purple') : ''} Heap Object #${id}:</span>
                <div class="alias-labels">
                  ${group.names.map(n => `<span class="alias-tag" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('tag', 'ui-icon-xs icon-blue') : ''} ${escapeHtml(n)}</span>`).join('')}
                </div>
                ${group.names.length > 1 ? `<span style="color: var(--accent-amber); font-size: 0.74rem; display: inline-flex; align-items: center; gap: 4px;">(${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Both labels point to 1 object in memory!)</span>` : ''}
              </div>
              <div class="list-cells-row">
                ${listItems.length === 0 ? '<div style="color: var(--text-muted); font-size: 0.8rem; padding: 4px;">[ Empty List ]</div>' : ''}
                ${listItems.map((item, idx) => `
                  <div class="list-cell">
                    <span class="list-cell-idx">[${idx}]</span>
                    <span class="list-cell-val">${escapeHtml(item.display || String(item.value))}</span>
                  </div>
                `).join('')}
              </div>
            </div>`;
        });

        memoryContainer.innerHTML = html;
      }

      function renderCallStack(stack) {
        let html = '';
        stack.forEach((frame, idx) => {
          const argsStr = Object.entries(frame.args).map(([k, v]) => `${k}=${v.display}`).join(', ');
          html += `
            <div class="stack-frame">
              <div class="stack-frame-title">
                <span>Frame #${idx + 1}: ${escapeHtml(frame.fn)}(${escapeHtml(argsStr)})</span>
                <span style="font-size: 0.7rem; color: var(--text-muted);">Depth ${idx + 1}</span>
              </div>
              <div style="font-size: 0.78rem; font-family: var(--font-mono); color: var(--text-main);">
                Locals: { ${Object.entries(frame.locals).map(([k, v]) => `${k}: ${v.display}`).join(', ')} }
              </div>
            </div>`;
        });
        callStackContainer.innerHTML = html;
      }

      function renderConsole(output) {
        outputLinesCount.textContent = `${output.length} line${output.length === 1 ? '' : 's'}`;
        if (!output || output.length === 0) {
          consoleOutput.innerHTML = '<div class="console-empty">Output will appear here as print() statements execute...</div>';
          return;
        }
        consoleOutput.innerHTML = output.map(line => `<div class="console-line">${escapeHtml(line) || '&nbsp;'}</div>`).join('');
        consoleOutput.scrollTop = consoleOutput.scrollHeight;
      }

      function renderTraceTable(curIdx) {
        if (!snapshots || snapshots.length === 0) return;

        let html = '';
        for (let i = 0; i <= curIdx; i++) {
          const s = snapshots[i];
          const isActive = i === curIdx;
          const varMods = s.changed && s.changed.length > 0
            ? s.changed.map(c => `${c} = ${s.vars[c] ? s.vars[c].display : '?'}`).join(', ')
            : '—';
          const condText = s.condition ? `${s.condition.result ? 'True' : 'False'}` : '—';
          const iterText = s.iteration !== null ? `Round ${s.iteration}` : '—';
          const outText = s.output.length > 0 ? s.output[s.output.length - 1] : '—';

          html += `
            <tr class="${isActive ? 'active-row' : ''}" data-step-idx="${i}">
              <td>${s.step}</td>
              <td>${s.line}</td>
              <td style="color: var(--accent-blue);">${escapeHtml(s.stmt)}</td>
              <td>${iterText}</td>
              <td style="color: var(--accent-green);">${escapeHtml(varMods)}</td>
              <td>${condText}</td>
              <td>${escapeHtml(outText)}</td>
              <td style="color: var(--text-muted);">${escapeHtml(s.explanation)}</td>
            </tr>`;
        }

        traceTableBody.innerHTML = html;

        const stepBadge = document.getElementById('trace-active-step-badge');
        if (stepBadge && snapshots && snapshots.length > 0) {
          stepBadge.textContent = `Step ${curIdx + 1} of ${snapshots.length}`;
        }

        traceTableBody.querySelectorAll('tr').forEach(tr => {
          tr.addEventListener('click', () => {
            const stepIdx = parseInt(tr.getAttribute('data-step-idx'), 10);
            if (!isNaN(stepIdx)) {
              pause();
              renderSnapshot(stepIdx);
            }
          });
        });

        const activeRow = traceTableBody.querySelector('tr.active-row');
        if (activeRow) {
          const container = activeRow.closest('.table-responsive');
          if (container) {
            const rowTop = activeRow.offsetTop;
            const rowHeight = activeRow.offsetHeight;
            const containerScroll = container.scrollTop;
            const containerHeight = container.clientHeight;
            if (rowTop < containerScroll) {
              container.scrollTop = rowTop;
            } else if (rowTop + rowHeight > containerScroll + containerHeight) {
              container.scrollTop = rowTop + rowHeight - containerHeight;
            }
          }
        }
      }

      function renderVirtualMachine(snap) {
        // 1. Lexer Tokens Word Detective
        if (currentTokens && currentTokens.length > 0) {
          tokenPillsContainer.innerHTML = currentTokens.map(tok => `
            <span style="background: var(--bg-surface-raised); border: 1px solid var(--border-color); border-radius: 4px; padding: 2px 7px; font-size: 0.74rem; font-family: monospace;">
              <span style="color: var(--accent-purple); font-weight: bold;">${tok.type}</span>
              <span style="margin-left: 4px;">${escapeHtml(tok.raw || String(tok.value || ''))}</span>
            </span>
          `).join('');
        }

        // 2. Execution Pipeline Conveyor
        const stageSrc = document.getElementById('pipe-stage-src');
        const stageBc = document.getElementById('pipe-stage-bc');
        const stagePvm = document.getElementById('pipe-stage-pvm');
        const stageCpu = document.getElementById('pipe-stage-cpu');

        if (stageSrc && stageBc && stagePvm && stageCpu) {
          [stageSrc, stageBc, stagePvm, stageCpu].forEach(s => s.classList.remove('active'));
          if (snap.event === 'print' || snap.event === 'return') {
            stageCpu.classList.add('active');
          } else if (snap.bytecode && snap.bytecode.length > 0) {
            stagePvm.classList.add('active');
          } else {
            stageBc.classList.add('active');
          }
        }

        // 3. Virtual CPU & ALU Display
        const aluOpLeft = document.getElementById('alu-op-left');
        const aluOpSymbol = document.getElementById('alu-op-symbol');
        const aluOpRight = document.getElementById('alu-op-right');
        const aluOpResult = document.getElementById('alu-op-result');
        const aluSubtext = document.getElementById('alu-subtext');

        if (aluOpLeft && aluOpSymbol && aluOpRight && aluOpResult && aluSubtext) {
          if (snap.condition) {
            aluOpLeft.textContent = 'COND';
            aluOpSymbol.textContent = 'TEST';
            aluOpRight.textContent = snap.condition.expr || 'expr';
            aluOpResult.textContent = snap.condition.result ? 'TRUE' : 'FALSE';
            aluOpResult.style.color = snap.condition.result ? 'var(--accent-green)' : 'var(--accent-rose)';
            aluSubtext.textContent = `Condition evaluated to ${snap.condition.result ? 'True (branch taken)' : 'False (branch skipped)'}.`;
          } else if (snap.event === 'assign') {
            const varName = snap.changed && snap.changed[0] ? snap.changed[0] : 'target';
            const allVars = Object.assign({}, snap.globals || {}, snap.vars || {});
            const val = allVars[varName] ? allVars[varName].display : (snap.vars && snap.vars[varName] ? snap.vars[varName].display : '--');
            aluOpLeft.textContent = varName;
            aluOpSymbol.textContent = '<=';
            aluOpRight.textContent = 'EVAL';
            aluOpResult.textContent = val;
            aluOpResult.style.color = 'var(--accent-green)';
            aluSubtext.textContent = `Value ${val} computed and stored in memory slot '${varName}'.`;
          } else if (snap.event === 'print') {
            aluOpLeft.textContent = 'STDOUT';
            aluOpSymbol.textContent = 'WRITE';
            aluOpRight.textContent = 'SCREEN';
            const lastOut = snap.output.length > 0 ? snap.output[snap.output.length - 1] : 'newline';
            aluOpResult.textContent = lastOut.length > 14 ? lastOut.substring(0, 14) + '...' : lastOut;
            aluOpResult.style.color = 'var(--accent-blue)';
            aluSubtext.textContent = `Printed data sent to program output screen buffer.`;
          } else {
            aluOpLeft.textContent = snap.event.toUpperCase();
            aluOpSymbol.textContent = 'PVM';
            aluOpRight.textContent = `L${snap.line}`;
            aluOpResult.textContent = 'OK';
            aluOpResult.style.color = 'var(--accent-amber)';
            aluSubtext.textContent = snap.explanation || snap.story || 'Executing bytecode instruction.';
          }
        }

        // 4. CPU Registers
        const regPc = document.getElementById('reg-pc');
        const regIr = document.getElementById('reg-ir');
        const regSp = document.getElementById('reg-sp');
        const regFlag = document.getElementById('reg-flag');
        const cpuClock = document.getElementById('cpu-clock-badge');

        if (regPc) regPc.textContent = `Line ${snap.line} [0x${(snap.line * 4).toString(16).toUpperCase().padStart(4, '0')}]`;
        if (regIr) regIr.textContent = snap.bytecode && snap.bytecode[0] ? snap.bytecode[0].op : (snap.stmt ? snap.stmt.substring(0, 16) : 'NOP');
        if (regSp) regSp.textContent = `${snap.evalStack ? snap.evalStack.length : 0} items`;
        if (regFlag) {
          regFlag.textContent = snap.condition ? (snap.condition.result ? 'TRUE (1)' : 'FALSE (0)') : 'NONE';
          regFlag.style.color = snap.condition ? (snap.condition.result ? 'var(--accent-green)' : 'var(--accent-rose)') : 'var(--accent-blue)';
        }
        if (cpuClock) cpuClock.textContent = `Step ${snap.step} / ${snapshots.length}`;

        // 5. Spring-Loaded Cafeteria Tray Stack (LIFO)
        const trayCountLabel = document.getElementById('tray-count-label');
        if (snap.evalStack && snap.evalStack.length > 0) {
          if (trayCountLabel) trayCountLabel.textContent = `${snap.evalStack.length} Tray${snap.evalStack.length === 1 ? '' : 's'}`;
          trayStackContainer.innerHTML = snap.evalStack.map((item, idx) => {
            const isTop = idx === snap.evalStack.length - 1;
            return `
              <div class="tray-card ${isTop ? 'top-tray' : ''}">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span>${typeof Icons !== 'undefined' ? Icons.get('stack', 'ui-icon-sm icon-amber') : ''}</span>
                  <span>${escapeHtml(String(item))}</span>
                </div>
                <span style="font-size: 0.7rem; color: var(--text-muted); font-weight: normal;">
                  ${isTop ? 'TOS (Top of Stack)' : `Slot #${idx + 1}`}
                </span>
              </div>
            `;
          }).join('');
        } else {
          if (trayCountLabel) trayCountLabel.textContent = '0 Trays';
          trayStackContainer.innerHTML = `
            <div style="color: var(--text-muted); font-size: 0.78rem; text-align: center; padding: 20px;">
              (Stack empty. Ready for next math/function evaluation)
            </div>
          `;
        }

        // 6. Bytecode Stream
        if (snap.bytecode && snap.bytecode.length > 0) {
          bytecodeList.innerHTML = snap.bytecode.map(bc => `
            <div style="padding: 3px 0; border-bottom: 1px dashed var(--border-color);">
              <span style="color: var(--text-muted);">${String(bc.offset).padStart(4, '0')}</span>
              <span style="color: var(--accent-amber); font-weight: bold; margin-left: 8px;">${bc.op}</span>
              <span style="color: var(--accent-blue); margin-left: 8px;">${escapeHtml(bc.arg || '')}</span>
              <span style="color: var(--text-muted); font-size: 0.72rem; margin-left: 12px;"># ${escapeHtml(bc.desc || '')}</span>
            </div>
          `).join('');
        } else {
          bytecodeList.innerHTML = '<div style="color: var(--text-muted);">No bytecode for this step.</div>';
        }
      }


      function play() {
        if (isPlaying) return;
        if (currentIndex >= snapshots.length - 1) {
          currentIndex = 0;
        }
        isPlaying = true;
        btnPlay.innerHTML = typeof Icons !== 'undefined' ? Icons.get('pause', 'ui-icon-sm') : '⏸';
        btnPlay.setAttribute('title', 'Pause Execution (Space)');

        const interval = parseInt(speedSelect.value, 10) || 800;
        playTimer = setInterval(() => {
          if (currentIndex < snapshots.length - 1) {
            renderSnapshot(currentIndex + 1);
          } else {
            pause();
          }
        }, interval);
      }

      function pause() {
        isPlaying = false;
        clearInterval(playTimer);
        playTimer = null;
        btnPlay.innerHTML = typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-sm') : '';
        btnPlay.setAttribute('title', 'Play Execution (Space)');
      }

      function togglePlay() {
        if (isPlaying) pause();
        else play();
      }

      function stepForward() {
        pause();
        if (currentIndex < snapshots.length - 1) {
          renderSnapshot(currentIndex + 1);
        }
      }

      function stepBackward() {
        pause();
        if (currentIndex > 0) {
          renderSnapshot(currentIndex - 1);
        }
      }

      function reset() {
        pause();
        renderSnapshot(0);
      }

      function autoFixIndentation(code) {
        let lines = code.split('\n');

        // 1. If line 1 has 0 indent, but subsequent block has unexpected indent:
        for (let i = 0; i < lines.length; i++) {
          const trimmed = lines[i].trim();
          if (!trimmed || trimmed.startsWith('#')) continue;

          if (!trimmed.endsWith(':')) {
            let nextIdx = i + 1;
            while (nextIdx < lines.length && (!lines[nextIdx].trim() || lines[nextIdx].trim().startsWith('#'))) {
              nextIdx++;
            }
            if (nextIdx < lines.length) {
              const nextLine = lines[nextIdx];
              const nextIndentMatch = nextLine.match(/^[ \t]+/);
              if (nextIndentMatch) {
                const excessIndent = nextIndentMatch[0].length;
                for (let j = nextIdx; j < lines.length; j++) {
                  if (lines[j].startsWith(' '.repeat(excessIndent))) {
                    lines[j] = lines[j].substring(excessIndent);
                  }
                }
              }
            }
          }
        }

        // 2. If entire script starts indented:
        const firstNonEmpty = lines.find(l => l.trim() && !l.trim().startsWith('#'));
        if (firstNonEmpty) {
          const m = firstNonEmpty.match(/^[ \t]+/);
          if (m) {
            const baseIndent = m[0].length;
            lines = lines.map(l => l.startsWith(' '.repeat(baseIndent)) ? l.substring(baseIndent) : l);
          }
        }
        return lines.join('\n');
      }

      function runCode() {
        pause();
        const code = codeInput.value;
        const fallbackBanner = document.getElementById('engine-fallback-banner');
        if (fallbackBanner) fallbackBanner.style.display = 'none';

        // Clear previous transient execution states and terminal output immediately
        renderConsole([]);
        snapshots = [];
        window.snapshots = [];
        currentIndex = 0;
        scrubber.value = 1;
        scrubber.max = 1;
        stepLabel.textContent = 'Step 1 of 1';
        btnBack.disabled = true;
        btnReset.disabled = true;
        btnNext.disabled = true;
        traceTableBody.innerHTML = '';
        callStackSection.style.display = 'none';
        callStackContainer.innerHTML = '';
        if (window.__lastGraphTraversal) window.__lastGraphTraversal = null;

        // If the code does not involve plotting, ensure plot output is cleared
        const hasMatplotlib = code.includes('plt.') || code.includes('matplotlib') || /\.plot\s*\(/.test(code);
        if (!hasMatplotlib && typeof clearPlotOutput === 'function') {
          clearPlotOutput(false);
          const plotTabBtn = document.getElementById('tab-btn-plot');
          if (plotTabBtn && plotTabBtn.classList.contains('active')) {
            const isDsCode = code.includes('graph =') || code.includes('def dfs') || code.includes('dfs(') || code.includes('bfs(') || code.includes('class Graph') || code.includes('class Node') || code.includes('queue =') || code.includes('stack =');
            const targetBtn = isDsCode ? document.getElementById('tab-btn-ds') : document.getElementById('tab-btn-story');
            if (targetBtn) targetBtn.click();
          }
        }

        const isFileProtocol = (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:');

        // Seamless Auto-Engine Routing: If custom code uses real Python features (packages, imports, OOP, plotting),
        // automatically route to Real Python (CPython 3.14) without forcing the student to manually flip switches.
        const requiresRealEngine = /^(?:from\s+\w+|import\s+\w+|class\s+\w+)/m.test(code) ||
                                  /import\s+(?:pandas|matplotlib|numpy|datetime|math|random|csv|json)/i.test(code) ||
                                  /from\s+(?:datetime|collections|itertools|math|random)/i.test(code) ||
                                  /\.plot\s*\(|plt\./i.test(code);

        if (requiresRealEngine && currentEngine !== 'real' && !isFileProtocol) {
          currentEngine = 'real';
          if (typeof updateEngineToggleUI === 'function') updateEngineToggleUI();
        }

        if (currentEngine === 'real') {
          if (isFileProtocol) {
            statusIndicator.className = 'status-msg error';
            statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('lock', 'ui-icon-xs icon-amber') : ''} Real Python requires an HTTP origin. Run <code>python3 serve.py</code></span>`;
            return;
          }

          statusIndicator.className = 'status-msg';
          statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('refresh', 'ui-icon-xs spin') : '●'} Executing in CPython 3.14...</span>`;
          memoryContainer.innerHTML = '<div style="color: var(--text-muted); font-size: 0.82rem; font-style: italic; grid-column: 1/-1;">Executing in CPython 3.14...</div>';
          varCountLabel.textContent = '0 variables in memory';
          storyEventType.textContent = 'EXECUTING (CPYTHON)';
          storyStepInfo.textContent = 'Step 1';
          storyBody.textContent = 'Executing Python code in CPython 3.14 WebAssembly runtime...';
          storyDetail.textContent = '';
          if (storyExplanation) storyExplanation.style.display = 'none';

          if (typeof RealPythonEngine === 'undefined') {
            statusIndicator.className = 'status-msg error';
            statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('alertTriangle', 'ui-icon-xs icon-amber') : ''} Real Python Engine module not loaded.</span>`;
            return;
          }

          // Dynamically parse AST for live flowchart and code insights in Real Python mode
          try {
            if (typeof Parser !== 'undefined' && typeof Lexer !== 'undefined') {
              const tokens = Lexer.tokenize(code);
              currentTokens = tokens;
              currentAST = Parser.parse(tokens, code);
            } else {
              currentAST = null;
            }
          } catch (e) {
            // Advanced Python syntax not supported by client-side educational parser
            currentAST = null;
          }

          if (window.renderVisualFlowchart) {
            window.renderVisualFlowchart(currentAST, 1, null);
          }

          // Pre-collect interactive user input for Web Worker stdinQueue if code contains input()
          const stdinQueue = [];
          if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
            const inputMatches = code.match(/input\s*\(\s*(?:['"][^'"]*['"])?\s*\)/g);
            if (inputMatches && inputMatches.length > 0) {
              const inputRegex = /input\s*\(\s*(?:(['"])(.*?)\1)?\s*\)/g;
              let m;
              while ((m = inputRegex.exec(code)) !== null) {
                const promptText = m[2] !== undefined ? m[2] : '';
                const userVal = window.prompt(`[Python input()]: ${promptText}`) || '0';
                stdinQueue.push(userVal);
              }
            }
          }

          RealPythonEngine.run(code, stdinQueue, {
            onPackageLoading: (msg) => {
              statusIndicator.className = 'status-msg';
              statusIndicator.innerHTML = `<span>⏳ ${escapeHtml(msg.message || 'Loading WebAssembly wheels...')}</span>`;
            },
            onPlot: (plotData) => {
              handlePlotOutput(plotData);
            },
            onChunk: (chunk, allSnapshots) => {
              snapshots = allSnapshots;
              window.snapshots = snapshots;
              scrubber.max = snapshots.length;
            },
            onDone: (result) => {
              snapshots = result.snapshots;
              window.snapshots = snapshots;
              scrubber.max = snapshots.length;
              statusIndicator.className = 'status-msg success';
              statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('check', 'ui-icon-xs icon-emerald') : ''} CPython 3.14 (${snapshots.length} steps)</span>`;
              renderSnapshot(0);
              if (result && result.plots && result.plots.length > 0) {
                handlePlotOutput(result.plots[result.plots.length - 1]);
              }
            },
            onTimeout: (result) => {
              snapshots = result.snapshots;
              window.snapshots = snapshots;
              scrubber.max = snapshots.length;
              statusIndicator.className = 'status-msg error';
              statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('alertTriangle', 'ui-icon-xs icon-rose') : ''} ${escapeHtml(result.message)}</span>`;
              storyEventType.textContent = 'EXECUTION TIMEOUT';
              storyBody.innerHTML = `
                <div style="font-weight: 700; color: var(--accent-red); margin-bottom: 6px;">Watchdog Interruption (3.0s limit)</div>
                <div style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.5;">
                  Execution was stopped to keep your browser responsive. Steps executed before the timeout are preserved below.
                </div>
              `;
              if (snapshots.length > 0) {
                renderSnapshot(snapshots.length - 1);
              }
            },
            onError: (err) => {
              statusIndicator.className = 'status-msg error';
              statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('alertCircle', 'ui-icon-xs icon-rose') : ''} ${escapeHtml(err.message)}</span>`;
              storyEventType.textContent = 'PYTHON ERROR';
              storyBody.textContent = err.message;
            }
          }).catch(err => {
            statusIndicator.className = 'status-msg error';
            statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('alertCircle', 'ui-icon-xs icon-rose') : ''} ${escapeHtml(err.message)}</span>`;
          });
          return;
        }

        try {
          const res = Interpreter.interpret(code, (promptText) => {
            return window.prompt(`[Python input()]: ${promptText}`) || '0';
          });
          snapshots = res.snapshots;
          window.snapshots = snapshots;
          currentTokens = res.tokens;
          currentAST = res.ast;

          scrubber.max = snapshots.length;
          statusIndicator.className = 'status-msg success';
          statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('check', 'ui-icon-xs icon-emerald') : ''} Compiled (${snapshots.length} steps)</span>`;

          renderSnapshot(0);
        } catch (err) {
          if (storyExplanation) storyExplanation.style.display = 'none';
          if (err.isEngineLimitation) {
            statusIndicator.className = 'status-msg warning';
            statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''} Unsupported Instant Engine feature: ${escapeHtml(err.feature || 'syntax')}. Run with Real Python?</span>`;
            storyEventType.textContent = 'ENGINE LIMITATION';
            storyBody.innerHTML = `
              <div style="font-weight: 700; color: #38bdf8; margin-bottom: 6px;">Unsupported Instant Engine Feature: ${escapeHtml(err.feature || '')}</div>
              <div style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.5;">${escapeHtml(err.message)}</div>
              ${!isFileProtocol ? `<button id="btn-fallback-story" class="btn btn-primary" style="margin-top: 10px; font-weight: 700; font-size: 0.82rem; padding: 6px 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">${typeof Icons !== 'undefined' ? Icons.get('terminal', 'ui-icon-sm') : ''} Run with Real Python</button>` : `<div style="margin-top: 8px; color: #f59e0b; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('lock', 'ui-icon-xs icon-amber') : ''} Real Python requires an HTTP origin. Run <code>python3 serve.py</code></div>`}
            `;
            if (fallbackBanner) {
              fallbackBanner.style.display = 'flex';
              const fallbackMsg = document.getElementById('engine-fallback-msg');
              if (fallbackMsg) {
                fallbackMsg.textContent = `This code uses '${err.feature || 'unsupported syntax'}' which is not supported by Instant Engine. Run with Real Python?`;
              }
            }
            setTimeout(() => {
              const bStory = document.getElementById('btn-fallback-story');
              if (bStory) bStory.onclick = triggerFallbackToRealEngine;
            }, 50);

            if (err.line) {
              positionEditorHighlight(err.line);
              editorHighlight.style.background = 'rgba(56, 189, 248, 0.2)';
              editorHighlight.style.borderColor = '#38bdf8';
            }
            return;
          }

          statusIndicator.className = 'status-msg error';
          const isIndentErr = err.name === 'IndentationError' || err.message.includes('IndentationError');

          let fixBtnHtml = '';
          if (isIndentErr) {
            fixBtnHtml = `<button id="btn-fix-indent" class="btn" style="margin-left: 8px; padding: 2px 8px; font-size: 0.72rem; background: #f59e0b; color: #000; font-weight: 700; border-radius: 4px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('sparkles', 'ui-icon-xs') : ''} Auto-Fix Indentation</button>`;
          }

          statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('alertTriangle', 'ui-icon-xs icon-rose') : ''} ${escapeHtml(err.message)}</span>${fixBtnHtml}`;
          storyEventType.textContent = isIndentErr ? 'INDENTATION ERROR' : 'SYNTAX ERROR';

          if (isIndentErr) {
            storyBody.innerHTML = `
              <div style="font-weight: 700; color: var(--accent-red); margin-bottom: 6px;">${escapeHtml(err.message)}</div>
              <div style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.5;">
                In Python, statements at the outer level must start at the very left edge (no leading spaces). Indentation is only allowed inside a block (after a line ending with <code>:</code>).
              </div>
              <button id="btn-fix-indent-story" class="btn" style="margin-top: 10px; background: #f59e0b; color: #000; font-weight: 700; font-size: 0.82rem; padding: 6px 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                ${typeof Icons !== 'undefined' ? Icons.get('sparkles', 'ui-icon-sm') : ''} Click to Auto-Fix Indentation &amp; Run
              </button>
            `;
            setTimeout(() => {
              const b1 = document.getElementById('btn-fix-indent');
              const b2 = document.getElementById('btn-fix-indent-story');
              const fixAction = () => {
                codeInput.value = autoFixIndentation(codeInput.value);
                updateGutter();
                runCode();
              };
              if (b1) b1.onclick = fixAction;
              if (b2) b2.onclick = fixAction;
            }, 50);
          } else {
            storyBody.textContent = err.message;
          }
          storyDetail.textContent = 'Statement: Error on line ' + (err.line || '?');

          if (err.line) {
            positionEditorHighlight(err.line);
            editorHighlight.style.background = 'rgba(239, 68, 68, 0.25)';
            editorHighlight.style.borderColor = 'var(--accent-red)';
          }
        }
      }

      const DEFAULT_CUSTOM_CODE = `# DevArena Studio - Custom Python Program
x = 10
y = 20
total = x + y
print("Total:", total)
`;

      function switchToCustomProgram(loadStarter = true) {
        window.activePresetId = 'custom';
        if (loadStarter) {
          codeInput.value = DEFAULT_CUSTOM_CODE;
        }
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        const presetSelect = document.getElementById('preset-select');
        if (presetSelect) {
          presetSelect.value = 'custom';
        }
        const customBtn = document.getElementById('btn-custom-program');
        if (customBtn) customBtn.classList.add('active');

        const loadedTag = document.getElementById('editor-loaded-tag');
        if (loadedTag) {
          loadedTag.textContent = 'Loaded: Custom Program';
        }

        // Reset algorithm / data structure visualizer locked mode back to auto/neutral
        if (typeof window.setDSMode === 'function') {
          window.setDSMode('auto');
        } else if (typeof DataStructuresVisualizer !== 'undefined' && DataStructuresVisualizer.setDSMode) {
          DataStructuresVisualizer.setDSMode('auto');
        }

        clearPlotOutput(false);

        if (currentEngine !== 'instant') {
          currentEngine = 'instant';
          if (typeof updateEngineToggleUI === 'function') updateEngineToggleUI();
        }

        // If currently viewing DS / Plot tab from a previous preset,
        // switch back to neutral Story & Trace Blackboard tab so the user sees their trace
        const storyTabBtn = document.getElementById('tab-btn-story');
        if (storyTabBtn) {
          storyTabBtn.click();
        }

        updateGutter();
        runCode();
      }

      let currentPlotZoom = 1.0;
      let lastPlotData = null;

      function clearPlotOutput(isLoading = false, title = 'Rendering Matplotlib Chart...', subtitle = 'Executing script in CPython 3.14 WebAssembly...') {
        lastPlotData = null;
        currentPlotZoom = 1.0;

        const emptyState = document.getElementById('plot-empty-state');
        const imgContainer = document.getElementById('plot-image-container');
        const img = document.getElementById('plot-output-img');
        const badge = document.getElementById('plot-step-badge');
        const downloadBtn = document.getElementById('plot-btn-download');

        if (imgContainer) {
          imgContainer.style.display = 'none';
          imgContainer.style.transform = 'scale(1)';
        }
        if (img) {
          img.src = '';
        }
        if (badge) {
          badge.style.display = 'none';
          badge.textContent = 'Ready';
        }
        if (downloadBtn) {
          downloadBtn.disabled = true;
        }

        if (emptyState) {
          emptyState.style.display = 'flex';
          const iconEl = emptyState.querySelector('.plot-empty-icon');
          const titleEl = emptyState.querySelector('.plot-empty-title');
          const subtitleEl = emptyState.querySelector('.plot-empty-subtitle');
          const hintEl = emptyState.querySelector('.plot-empty-hint');

          if (isLoading) {
            if (iconEl) iconEl.innerHTML = typeof Icons !== 'undefined' ? Icons.get('refresh', 'ui-icon-xl icon-amber spin') : '⏳';
            if (titleEl) titleEl.textContent = title;
            if (subtitleEl) subtitleEl.textContent = subtitle;
            if (hintEl) hintEl.style.display = 'none';
          } else {
            if (iconEl) iconEl.innerHTML = typeof Icons !== 'undefined' ? Icons.get('barChart', 'ui-icon-xl icon-dim') : '';
            if (titleEl) titleEl.textContent = 'No Matplotlib Chart Rendered Yet';
            if (subtitleEl) subtitleEl.innerHTML = 'Select an IP preset like <strong>Comparative Bar Chart</strong> or run Python code containing <code>plt.show()</code> using Real Python Engine.';
            if (hintEl) hintEl.style.display = '';
          }
        }
      }
      window.clearPlotOutput = clearPlotOutput;

      function handlePlotOutput(plotData) {
        if (!plotData || !plotData.image) return;
        lastPlotData = plotData;

        const emptyState = document.getElementById('plot-empty-state');
        const imgContainer = document.getElementById('plot-image-container');
        const img = document.getElementById('plot-output-img');
        const badge = document.getElementById('plot-step-badge');
        const downloadBtn = document.getElementById('plot-btn-download');

        if (emptyState) emptyState.style.display = 'none';
        if (imgContainer) {
          imgContainer.style.display = 'flex';
          imgContainer.style.transform = `scale(${currentPlotZoom})`;
        }
        if (img) {
          img.src = plotData.image;
        }
        if (badge) {
          badge.style.display = 'inline-block';
          badge.textContent = `Generated at Step ${plotData.step || 0}`;
        }
        if (downloadBtn) {
          downloadBtn.disabled = false;
        }

        const plotTabBtn = document.getElementById('tab-btn-plot');
        if (plotTabBtn) {
          plotTabBtn.click();
        }
      }
      window.handlePlotOutput = handlePlotOutput;

      function loadPreset(key) {
        if (key === 'custom') {
          window.activePresetId = 'custom';
          switchToCustomProgram(!codeInput.value.trim());
          return;
        }
        window.activePresetId = key;
        if (PRESETS[key]) {
          const customBtn = document.getElementById('btn-custom-program');
          if (customBtn) customBtn.classList.remove('active');
          codeInput.value = PRESETS[key];
          document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.getAttribute('data-preset') === key));
          const presetSelect = document.getElementById('preset-select');
          if (presetSelect && presetSelect.value !== key) {
            presetSelect.value = key;
          }
          const loadedTag = document.getElementById('editor-loaded-tag');
          if (loadedTag && presetSelect) {
            const opt = presetSelect.querySelector(`option[value="${key}"]`);
            loadedTag.textContent = 'Loaded: ' + (opt ? opt.textContent.trim() : key);
          }

          // Handle Matplotlib Plot State & Tab Management across Presets
          const isIpPreset = key.startsWith('ip');
          const isDsPreset = ['linearSearch', 'binarySearch', 'bubbleSort', 'selectionSort', 'insertionSort', 'quickSort', 'mergeSort', 'stackDS', 'nextGreater', 'queueDS', 'graphBFS', 'graphDFS', 'graphBFSNodes', 'graphDFSOOP'].includes(key);

          if (isIpPreset) {
            clearPlotOutput(true, 'Rendering Matplotlib Chart...', 'Executing in CPython 3.14 WebAssembly...');
            if (currentEngine !== 'real') {
              currentEngine = 'real';
              if (typeof updateEngineToggleUI === 'function') updateEngineToggleUI();
            }
            const plotTabBtn = document.getElementById('tab-btn-plot');
            if (plotTabBtn) plotTabBtn.click();
          } else {
            clearPlotOutput(false);
            const plotTabBtn = document.getElementById('tab-btn-plot');
            const isViewingPlotTab = plotTabBtn && plotTabBtn.classList.contains('active');

            if (isDsPreset) {
              const dsTabBtn = document.getElementById('tab-btn-ds');
              if (dsTabBtn) dsTabBtn.click();
            } else if (isViewingPlotTab) {
              const storyTabBtn = document.getElementById('tab-btn-story');
              if (storyTabBtn) storyTabBtn.click();
            }
          }

          if (key === 'graphBFS' || key === 'graphDFS') {
            graphDSViewMode = 'live';
            if (currentEngine !== 'instant') {
              currentEngine = 'instant';
              if (typeof updateEngineToggleUI === 'function') updateEngineToggleUI();
            }
          }
          if (key === 'graphBFSNodes' || key === 'graphDFSOOP') {
            graphDSViewMode = 'live';
            if (currentEngine !== 'real') {
              currentEngine = 'real';
              if (typeof updateEngineToggleUI === 'function') updateEngineToggleUI();
            }
          }

          runCode();
        }
      }
      window.loadPreset = loadPreset;

      function loadPresetCode(code, title) {
        if (!code) return;
        window.activePresetId = 'custom';

        const customBtn = document.getElementById('btn-custom-program');
        if (customBtn) customBtn.classList.remove('active');

        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));

        const presetSelect = document.getElementById('preset-select');
        if (presetSelect) {
          presetSelect.value = 'custom';
        }

        codeInput.value = code;
        updateGutter();

        const loadedTag = document.getElementById('editor-loaded-tag');
        if (loadedTag) {
          loadedTag.textContent = title ? `Loaded: ${title}` : 'Loaded: Custom Program';
        }

        const needsReal = /import\s+matplotlib|from\s+matplotlib|import\s+pandas|from\s+pandas/i.test(code);
        if (needsReal) {
          if (currentEngine !== 'real') {
            currentEngine = 'real';
            if (typeof updateEngineToggleUI === 'function') updateEngineToggleUI();
          }
          clearPlotOutput(true, 'Rendering Matplotlib Chart...', 'Executing in CPython 3.14 WebAssembly...');
        } else {
          clearPlotOutput(false);
        }

        const storyTabBtn = document.getElementById('tab-btn-story');
        if (storyTabBtn) {
          storyTabBtn.click();
        }

        runCode();
      }
      window.loadPresetCode = loadPresetCode;

      function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      return {
        init() {
          const btnCustom = document.getElementById('btn-custom-program');
          if (btnCustom) {
            btnCustom.addEventListener('click', () => {
              switchToCustomProgram(true);
            });
          }

          codeInput.addEventListener('input', () => {
            updateGutter();
            const loadedTag = document.getElementById('editor-loaded-tag');
            if (loadedTag) loadedTag.textContent = 'Loaded: Custom Program';
            const presetSelect = document.getElementById('preset-select');
            if (presetSelect && presetSelect.value !== 'custom') {
              presetSelect.value = 'custom';
            }
            document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            const customBtn = document.getElementById('btn-custom-program');
            if (customBtn) customBtn.classList.add('active');
          });
          codeInput.addEventListener('scroll', () => {
            editorGutter.scrollTop = codeInput.scrollTop;
            if (snapshots && snapshots[currentIndex]) {
              positionEditorHighlight(snapshots[currentIndex].line);
            }
          });

          window.addEventListener('resize', () => {
            if (snapshots && snapshots[currentIndex]) {
              positionEditorHighlight(snapshots[currentIndex].line);
            }
          });

          btnPlay.addEventListener('click', togglePlay);
          btnNext.addEventListener('click', stepForward);
          btnBack.addEventListener('click', stepBackward);
          btnReset.addEventListener('click', reset);

          scrubber.addEventListener('input', (e) => {
            pause();
            renderSnapshot(parseInt(e.target.value, 10) - 1);
          });

          speedSelect.addEventListener('change', () => {
            if (isPlaying) {
              pause();
              play();
            }
          });

          document.getElementById('btn-run').addEventListener('click', runCode);

          // Segmented Engine Selector & Fallback controls
          const engineToggleGroup = document.getElementById('engine-toggle-group');
          const engineBtnInstant = document.getElementById('engine-btn-instant');
          const engineBtnReal = document.getElementById('engine-btn-real');
          const engineFileLock = document.getElementById('engine-file-lock');
          const engineStatusBadge = document.getElementById('engine-status-badge');
          const fallbackBanner = document.getElementById('engine-fallback-banner');
          const btnFallbackSwitch = document.getElementById('btn-fallback-switch');
          const btnFallbackDismiss = document.getElementById('btn-fallback-dismiss');

          const isFileProtocol = (typeof window !== 'undefined' && window.location && window.location.protocol === 'file:');

          // Initialize currentEngine based on query param or default
          try {
            if (typeof window !== 'undefined' && window.location) {
              const urlParams = new URLSearchParams(window.location.search);
              if (urlParams.get('engine') === 'real' && !isFileProtocol) {
                currentEngine = 'real';
              }
            }
          } catch (e) {}

          const isPreviewActive = checkEnginePreviewFlag();
          if (isPreviewActive && engineToggleGroup) {
            engineToggleGroup.style.display = 'inline-flex';
            if (engineStatusBadge) engineStatusBadge.style.display = 'inline-flex';
          }

          updateEngineToggleUI = function() {
            if (engineBtnInstant && engineBtnReal) {
              if (currentEngine === 'real') {
                engineBtnReal.classList.add('active');
                engineBtnReal.setAttribute('aria-checked', 'true');
                engineBtnInstant.classList.remove('active');
                engineBtnInstant.setAttribute('aria-checked', 'false');
              } else {
                engineBtnInstant.classList.add('active');
                engineBtnInstant.setAttribute('aria-checked', 'true');
                engineBtnReal.classList.remove('active');
                engineBtnReal.setAttribute('aria-checked', 'false');
              }
            }

            if (isFileProtocol && engineBtnReal) {
              engineBtnReal.disabled = true;
              if (engineFileLock) engineFileLock.style.display = 'inline';
              engineBtnReal.title = "Offline file:// mode: Real Python requires HTTP server (run 'python3 serve.py')";
            }
          };

          triggerFallbackToRealEngine = function() {
            if (isFileProtocol) {
              alert("Real Python requires an HTTP server to load Web Workers.\nRun 'python3 serve.py' in your terminal and open http://localhost:8000.");
              return;
            }
            currentEngine = 'real';
            updateEngineToggleUI();
            if (fallbackBanner) fallbackBanner.style.display = 'none';
            runCode();
          };

          updateEngineToggleUI();

          if (engineBtnInstant) {
            engineBtnInstant.addEventListener('click', () => {
              currentEngine = 'instant';
              updateEngineToggleUI();
              if (fallbackBanner) fallbackBanner.style.display = 'none';
            });
          }

          if (engineBtnReal) {
            engineBtnReal.addEventListener('click', () => {
              if (isFileProtocol) return;
              currentEngine = 'real';
              updateEngineToggleUI();
              if (fallbackBanner) fallbackBanner.style.display = 'none';
              if (typeof RealPythonEngine !== 'undefined' && RealPythonEngine.getStatus() === 'uninitialized') {
                RealPythonEngine.init().catch(() => {});
              }
            });
          }

          if (btnFallbackDismiss && fallbackBanner) {
            btnFallbackDismiss.addEventListener('click', () => {
              fallbackBanner.style.display = 'none';
            });
          }

          if (btnFallbackSwitch) {
            btnFallbackSwitch.addEventListener('click', triggerFallbackToRealEngine);
          }

          if (typeof RealPythonEngine !== 'undefined' && RealPythonEngine.onStateChange) {
            RealPythonEngine.onStateChange((st, meta) => {
              if (!engineStatusBadge) return;
              engineStatusBadge.className = 'engine-status-badge ' + st;

              if (st === 'uninitialized') {
                engineStatusBadge.textContent = 'Standby';
                engineStatusBadge.style.display = (currentEngine === 'real' || checkEnginePreviewFlag()) ? 'inline-flex' : 'none';
              } else if (st === 'loading') {
                engineStatusBadge.style.display = 'inline-flex';
                const pct = (meta && meta.percent !== undefined) ? `${meta.percent}%` : '';
                const loadedMb = (meta && meta.loadedBytes) ? ` (${(meta.loadedBytes / 1048576).toFixed(1)} MB)` : '';
                engineStatusBadge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('refresh', 'ui-icon-xs spin') : ''} Loading ${pct}${loadedMb}`;
                if (statusIndicator && currentEngine === 'real' && !statusIndicator.textContent.includes('time limit exceeded')) {
                  statusIndicator.className = 'status-msg';
                  statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('refresh', 'ui-icon-xs spin') : ''} Downloading CPython 3.14 ${pct}${loadedMb}...</span>`;
                }
              } else if (st === 'ready') {
                engineStatusBadge.style.display = (currentEngine === 'real' || checkEnginePreviewFlag()) ? 'inline-flex' : 'none';
                engineStatusBadge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('check', 'ui-icon-xs icon-emerald') : ''} Ready`;
                if (statusIndicator && currentEngine === 'real' && statusIndicator.textContent.includes('Downloading')) {
                  statusIndicator.className = 'status-msg success';
                  statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('check', 'ui-icon-xs icon-emerald') : ''} CPython 3.14 Ready</span>`;
                }
              } else if (st === 'executing') {
                engineStatusBadge.style.display = 'inline-flex';
                engineStatusBadge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Running...`;
                if (statusIndicator) {
                  statusIndicator.className = 'status-msg';
                  statusIndicator.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Running in CPython 3.14...</span>`;
                }
              } else if (st === 'interrupted') {
                engineStatusBadge.style.display = 'inline-flex';
                engineStatusBadge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('alertTriangle', 'ui-icon-xs icon-amber') : ''} Timed Out`;
              } else if (st === 'error') {
                engineStatusBadge.style.display = 'inline-flex';
                engineStatusBadge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('alertCircle', 'ui-icon-xs icon-rose') : ''} Error`;
              } else if (st === 'unavailable') {
                engineStatusBadge.style.display = 'inline-flex';
                engineStatusBadge.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('lock', 'ui-icon-xs icon-dim') : ''} file:// mode`;
              }
            });
          }

          document.querySelectorAll('.chip').forEach(chip => {
            chip.addEventListener('click', () => {
              loadPreset(chip.getAttribute('data-preset'));
            });
          });

          // Preset Select Dropdown listener
          const presetSelect = document.getElementById('preset-select');
          if (presetSelect) {
            presetSelect.addEventListener('change', (e) => {
              loadPreset(e.target.value);
            });
          }

          // Category Filter Pills
          document.querySelectorAll('.preset-pill').forEach(pill => {
            pill.addEventListener('click', () => {
              document.querySelectorAll('.preset-pill').forEach(p => p.classList.remove('active'));
              pill.classList.add('active');
              const cat = pill.getAttribute('data-category') || 'all';
              document.querySelectorAll('.chip').forEach(chip => {
                if (cat === 'all' || chip.getAttribute('data-category') === cat) {
                  chip.style.display = '';
                } else {
                  chip.style.display = 'none';
                }
              });
            });
          });

          // Preset Shelf Collapse / Expand Toggle
          const btnTogglePresets = document.getElementById('btn-toggle-presets');
          const btnClosePresets = document.getElementById('btn-close-presets');
          const presetShelf = document.getElementById('preset-shelf');
          const presetToggleIcon = document.getElementById('preset-toggle-icon');
          const presetToggleText = document.getElementById('preset-toggle-text');

          function updatePresetToggleUI(isCollapsed) {
            if (btnTogglePresets) {
              btnTogglePresets.setAttribute('aria-expanded', !isCollapsed);
              if (presetToggleIcon) presetToggleIcon.textContent = isCollapsed ? '▾' : '▲';
              if (presetToggleText) presetToggleText.textContent = isCollapsed ? 'Presets' : 'Close Presets';
            }
          }

          if (btnTogglePresets && presetShelf) {
            btnTogglePresets.addEventListener('click', () => {
              const isCollapsed = presetShelf.classList.toggle('collapsed');
              updatePresetToggleUI(isCollapsed);
            });
          }

          if (btnClosePresets && presetShelf) {
            btnClosePresets.addEventListener('click', () => {
              presetShelf.classList.add('collapsed');
              updatePresetToggleUI(true);
            });
          }

          // Clear Code Button
          const btnClearCode = document.getElementById('btn-clear-code');
          if (btnClearCode) {
            btnClearCode.addEventListener('click', () => {
              codeInput.value = '';
              updateGutter();
              codeInput.focus();
              clearPlotOutput(false);
              renderConsole([]);
              snapshots = [];
              window.snapshots = [];
              currentIndex = 0;
              scrubber.value = 1;
              scrubber.max = 1;
              stepLabel.textContent = 'Step 1 of 1';
              memoryContainer.innerHTML = '<div style="color: var(--text-muted); font-size: 0.82rem; font-style: italic; grid-column: 1/-1;">Editor cleared. Ready to code!</div>';
              varCountLabel.textContent = '0 variables in memory';
              traceTableBody.innerHTML = '';
              callStackSection.style.display = 'none';
              callStackContainer.innerHTML = '';
              statusIndicator.className = 'status-msg';
              statusIndicator.innerHTML = '<span>● Ready (Editor cleared)</span>';
            });
          }

          // Tabs
          const tabs = [
            { btn: 'tab-btn-story', content: 'tab-content-story' },
            { btn: 'tab-btn-practice', content: 'tab-content-practice' },
            { btn: 'tab-btn-examtools', content: 'tab-content-examtools' },
            { btn: 'tab-btn-ds', content: 'tab-content-ds' },
            { btn: 'tab-btn-ast', content: 'tab-content-ast' },
            { btn: 'tab-btn-plot', content: 'tab-content-plot' },
            { btn: 'tab-btn-hood', content: 'tab-content-hood' },
            { btn: 'tab-btn-pyq', content: 'tab-content-pyq' },
            { btn: 'tab-btn-interview', content: 'tab-content-interview' },
            { btn: 'tab-btn-case', content: 'tab-content-case' }
          ];

          // Header Nav Pills synchronization (from designSite.png)
          const headerPills = [
            { pill: 'nav-pill-visualize', tab: 'tab-btn-story' },
            { pill: 'nav-pill-practice', tab: 'tab-btn-practice' },
            { pill: 'nav-pill-examtools', tab: 'tab-btn-examtools' }
          ];

          function syncHeaderPills(activeTabId) {
            headerPills.forEach(hp => {
              const pillEl = document.getElementById(hp.pill);
              if (!pillEl) return;
              if (hp.tab === activeTabId) {
                pillEl.classList.add('active');
              } else {
                pillEl.classList.remove('active');
              }
            });
          }

          headerPills.forEach(hp => {
            const pillEl = document.getElementById(hp.pill);
            if (!pillEl) return;
            pillEl.addEventListener('click', () => {
              const targetTabBtn = document.getElementById(hp.tab);
              if (targetTabBtn) targetTabBtn.click();
            });
          });

          // Present / Fullscreen Mode Button
          const btnPresent = document.getElementById('btn-present-mode');
          if (btnPresent) {
            btnPresent.addEventListener('click', () => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              } else {
                document.documentElement.requestFullscreen().catch(() => {});
              }
            });
          }

          tabs.forEach(t => {
            const btn = document.getElementById(t.btn);
            const content = document.getElementById(t.content);
            if (!btn || !content) return;
            btn.addEventListener('click', () => {
              if (t.btn !== 'tab-btn-story' && window.toggleDryrunFullView) {
                window.toggleDryrunFullView(false);
              }
              tabs.forEach(o => {
                const b = document.getElementById(o.btn);
                const c = document.getElementById(o.content);
                if (b) b.classList.remove('active');
                if (c) c.style.display = 'none';
              });
              btn.classList.add('active');
              content.style.display = 'flex';
              syncHeaderPills(t.btn);
              if (typeof btn.scrollIntoView === 'function') {
                btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
              }
            });
          });

          // ================================================================
          // PLOT OUTPUT VIEWER CONTROLS
          // ================================================================
          const plotZoomInBtn = document.getElementById('plot-btn-zoomin');
          const plotZoomOutBtn = document.getElementById('plot-btn-zoomout');
          const plotResetBtn = document.getElementById('plot-btn-reset');
          const plotDownloadBtn = document.getElementById('plot-btn-download');
          const loadSamplePlotBtn = document.getElementById('btn-load-sample-ip-plot');

          if (plotZoomInBtn) {
            plotZoomInBtn.addEventListener('click', () => {
              currentPlotZoom = Math.min(2.5, currentPlotZoom + 0.15);
              const container = document.getElementById('plot-image-container');
              if (container) container.style.transform = `scale(${currentPlotZoom})`;
            });
          }
          if (plotZoomOutBtn) {
            plotZoomOutBtn.addEventListener('click', () => {
              currentPlotZoom = Math.max(0.4, currentPlotZoom - 0.15);
              const container = document.getElementById('plot-image-container');
              if (container) container.style.transform = `scale(${currentPlotZoom})`;
            });
          }
          if (plotResetBtn) {
            plotResetBtn.addEventListener('click', () => {
              currentPlotZoom = 1.0;
              const container = document.getElementById('plot-image-container');
              if (container) container.style.transform = `scale(1)`;
            });
          }
          if (plotDownloadBtn) {
            plotDownloadBtn.addEventListener('click', () => {
              if (!lastPlotData || !lastPlotData.image) return;
              const a = document.createElement('a');
              a.href = lastPlotData.image;
              a.download = `cbse_ip_plot_${Date.now()}.png`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
            });
          }
          if (loadSamplePlotBtn) {
            loadSamplePlotBtn.addEventListener('click', () => {
              loadPreset('ipBarChart');
            });
          }

          // ================================================================
          // PRACTICE ARENA: PROGRESSIVE DISCLOSURE LAYERS
          // Questions open one layer at a time. Try it before you reveal.
          // ================================================================
          const practiceProblems = {
            nge: {
              maxLayers: 4,
              btnNextLabels: [
                `${typeof Icons !== 'undefined' ? Icons.get('unlock', 'ui-icon-xs') : ''} Reveal Layer 2: Intuition & Stack Strategy ▾`,
                `${typeof Icons !== 'undefined' ? Icons.get('unlock', 'ui-icon-xs') : ''} Reveal Layer 3: Algorithm Step-by-Step ▾`,
                `${typeof Icons !== 'undefined' ? Icons.get('unlock', 'ui-icon-xs') : ''} Reveal Layer 4: Verified Python Code & Live Trace ▾`
              ],
              code: `# Practice: Next Greater Element (Monotonic Stack)
# Given nums = [2, 1, 2, 4, 3], find first greater element to right
nums = [2, 1, 2, 4, 3]
res = [-1, -1, -1, -1, -1]
st = []

for i in range(4, -1, -1):
    while len(st) > 0 and st[-1] <= nums[i]:
        st.pop()
    if len(st) > 0:
        res[i] = st[-1]
    st.append(nums[i])

print("Nums:", nums)
print("Next Greater:", res)`
            },
            parens: {
              maxLayers: 4,
              btnNextLabels: [
                `${typeof Icons !== 'undefined' ? Icons.get('unlock', 'ui-icon-xs') : ''} Reveal Layer 2: LIFO Intuition ▾`,
                `${typeof Icons !== 'undefined' ? Icons.get('unlock', 'ui-icon-xs') : ''} Reveal Layer 3: Algorithm Steps ▾`,
                `${typeof Icons !== 'undefined' ? Icons.get('unlock', 'ui-icon-xs') : ''} Reveal Layer 4: Verified Python Code & Live Trace ▾`
              ],
              code: `# Practice: Balanced Parentheses (Stack Matching)
chars = ["{", "[", "(", ")", "]", "}"]
stack = []
is_valid = True

for ch in chars:
    if ch == "{" or ch == "[" or ch == "(":
        stack.append(ch)
    else:
        if len(stack) == 0:
            is_valid = False
            break
        top = stack.pop()
        if ch == "}" and top != "{":
            is_valid = False
            break
        if ch == "]" and top != "[":
            is_valid = False
            break
        if ch == ")" and top != "(":
            is_valid = False
            break

if len(stack) > 0:
    is_valid = False

print("Input brackets:", chars)
print("Is Balanced:", is_valid)`
            }
          };

          // Progressive layer reveal buttons
          ['nge', 'parens'].forEach(probKey => {
            const btnReveal = document.getElementById(`btn-reveal-${probKey}`);
            const pill = document.getElementById(`${probKey}-progress-pill`);
            const prob = practiceProblems[probKey];
            if (!btnReveal || !prob) return;

            btnReveal.addEventListener('click', () => {
              let cur = parseInt(btnReveal.getAttribute('data-current-layer') || '1', 10);
              const next = cur + 1;
              if (next <= prob.maxLayers) {
                const nextEl = document.getElementById(`${probKey}-layer-${next}`);
                if (nextEl) {
                  nextEl.style.display = 'block';
                }
                btnReveal.setAttribute('data-current-layer', String(next));
                if (pill) {
                  pill.innerHTML = next === prob.maxLayers 
                    ? `${typeof Icons !== 'undefined' ? Icons.get('check', 'ui-icon-xs icon-emerald') : ''} All 4 Layers Unlocked` 
                    : `Layer ${next} of 4 Unlocked`;
                  if (next === prob.maxLayers) {
                    pill.style.background = 'rgba(16, 185, 129, 0.2)';
                    pill.style.color = 'var(--accent-green)';
                  }
                }
                if (next < prob.maxLayers) {
                  btnReveal.innerHTML = prob.btnNextLabels[next - 1];
                } else {
                  btnReveal.style.display = 'none';
                }
              }
            });
          });

          // Load in Studio & Run Trace buttons in Practice tab
          document.querySelectorAll('.btn-load-practice').forEach(btn => {
            btn.addEventListener('click', () => {
              const probKey = btn.getAttribute('data-problem');
              const prob = practiceProblems[probKey];
              if (prob && prob.code) {
                codeInput.value = prob.code;
                const loadedTag = document.getElementById('editor-loaded-tag');
                if (loadedTag) {
                  loadedTag.textContent = 'Loaded: Practice — ' + (probKey === 'nge' ? 'Next Greater Element' : 'Balanced Parentheses');
                }
                updateGutter();
                // Switch to Story & Blackboard tab
                const storyTab = document.getElementById('tab-btn-story');
                if (storyTab) storyTab.click();
                runCode();
              }
            });
          });

          // Reset Layers buttons
          document.querySelectorAll('.btn-reset-practice').forEach(btn => {
            btn.addEventListener('click', () => {
              const probKey = btn.getAttribute('data-problem');
              const prob = practiceProblems[probKey];
              if (!prob) return;
              for (let i = 2; i <= prob.maxLayers; i++) {
                const el = document.getElementById(`${probKey}-layer-${i}`);
                if (el) el.style.display = 'none';
              }
              const btnReveal = document.getElementById(`btn-reveal-${probKey}`);
              if (btnReveal) {
                btnReveal.style.display = 'inline-flex';
                btnReveal.setAttribute('data-current-layer', '1');
                btnReveal.innerHTML = prob.btnNextLabels[0];
              }
              const pill = document.getElementById(`${probKey}-progress-pill`);
              if (pill) {
                pill.textContent = 'Layer 1 of 4 Unlocked';
                pill.style.background = 'rgba(16, 185, 129, 0.12)';
                pill.style.color = 'var(--accent-green)';
              }
            });
          });

          // Copy Practice Code
          document.querySelectorAll('.btn-copy-practice').forEach(btn => {
            btn.addEventListener('click', () => {
              const probKey = btn.getAttribute('data-problem');
              const prob = practiceProblems[probKey];
              if (prob && prob.code) {
                navigator.clipboard.writeText(prob.code).then(() => {
                  const orig = btn.innerHTML;
                  btn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('check', 'ui-icon-xs icon-emerald') : ''} Copied!`;
                  setTimeout(() => { btn.innerHTML = orig; }, 1500);
                });
              }
            });
          });

          // ================================================================
          // EXAM TOOLS ACTIONS
          // ================================================================
          const btnLaunchPredictor = document.getElementById('btn-examtool-launch-predictor');
          if (btnLaunchPredictor) {
            btnLaunchPredictor.addEventListener('click', () => {
              const btnChallenge = document.getElementById('btn-open-challenge');
              if (btnChallenge) btnChallenge.click();
            });
          }

          const btnLaunchLab = document.getElementById('btn-examtool-launch-lab');
          if (btnLaunchLab) {
            btnLaunchLab.addEventListener('click', () => {
              const btnLab = document.getElementById('btn-open-labsheet');
              if (btnLab) btnLab.click();
            });
          }

          const btnLaunchConcepts = document.getElementById('btn-examtool-launch-concepts');
          if (btnLaunchConcepts) {
            btnLaunchConcepts.addEventListener('click', () => {
              const btnConcepts = document.getElementById('btn-open-concepts');
              if (btnConcepts) btnConcepts.click();
            });
          }

          // Code Peek Generator for Full View
          window.updateCodePeek = function(activeLine) {
            const peekContent = document.getElementById('dryrun-code-peek-content');
            if (!peekContent) return;

            let code = '';
            const codeEl = document.getElementById('code-editor');
            if (window.monacoEditorInstance && typeof window.monacoEditorInstance.getValue === 'function') {
              code = window.monacoEditorInstance.getValue();
            } else if (codeEl) {
              code = codeEl.value || '';
            }

            if (!code || !code.trim()) {
              peekContent.innerHTML = '<div style="color:var(--text-muted);font-style:italic;padding:8px;">No code in editor. Enter or load Python code and press Run &amp; Trace.</div>';
              return;
            }

            const lines = code.split('\n');
            const snap = (snapshots && snapshots[currentIndex]) ? snapshots[currentIndex] : null;
            const currLine = typeof activeLine === 'number' ? activeLine : (snap ? snap.line : 1);

            function escapeHtml(str) {
              return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
            }

            peekContent.innerHTML = lines.map((line, idx) => {
              const lineNum = idx + 1;
              const isAct = lineNum === currLine;
              return `
                <div class="code-peek-line ${isAct ? 'active' : ''}" data-line="${lineNum}">
                  <span class="code-peek-num">${lineNum}</span>
                  <span class="code-peek-code">${escapeHtml(line || ' ')}</span>
                  ${isAct ? '<span class="code-peek-arrow">◀ EXECUTING</span>' : ''}
                </div>
              `;
            }).join('');

            const activeLineEl = peekContent.querySelector('.code-peek-line.active');
            if (activeLineEl) {
              activeLineEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
          };

          // Initialize CBSE PYQs Viewer
          if (window.PyqViewer && window.PyqViewer.init) {
            window.PyqViewer.init();
          }

          // Wire Stream Switcher (CS vs IP)
          const btnStreamCs = document.getElementById('btn-stream-cs');
          const btnStreamIp = document.getElementById('btn-stream-ip');
          if (btnStreamCs && btnStreamIp) {
            btnStreamCs.addEventListener('click', () => {
              btnStreamCs.classList.add('active');
              btnStreamIp.classList.remove('active');
              if (window.PyqViewer) window.PyqViewer.setSubject('cs');
            });
            btnStreamIp.addEventListener('click', () => {
              btnStreamIp.classList.add('active');
              btnStreamCs.classList.remove('active');
              if (window.PyqViewer) window.PyqViewer.setSubject('ip');
            });
          }

          // Initialize Technical Interview Tab
          if (window.InterviewViewer && window.InterviewViewer.init) {
            window.InterviewViewer.init();
          }

          // Initialize Case Studies Tab
          if (window.CaseViewer && window.CaseViewer.init) {
            window.CaseViewer.init();
          }

          // Sub-mode buttons for Data Structures
          document.querySelectorAll('.ds-submode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              document.querySelectorAll('.ds-submode-btn').forEach(b => b.classList.remove('active'));
              btn.classList.add('active');
              const dMode = btn.getAttribute("data-mode") || "auto";
              if (window.DataStructuresVisualizer && window.DataStructuresVisualizer.setDSMode) {
                window.DataStructuresVisualizer.setDSMode(dMode);
              }
              if (snapshots && snapshots.length > 0 && snapshots[currentIndex]) {
                if (window.renderDataStructures) window.renderDataStructures(snapshots[currentIndex], snapshots[currentIndex].line);
              }
            });
          });

          const gotoConceptsBtn = document.getElementById('ds-goto-concepts-btn');
          if (gotoConceptsBtn) {
            gotoConceptsBtn.addEventListener('click', () => {
              const pyqBtn = document.getElementById('tab-btn-pyq');
              if (pyqBtn) pyqBtn.click();
            });
          }

          // Concepts Modal wiring
          const modalConcepts = document.getElementById('modal-concepts');
          const btnCloseConcepts = document.getElementById('btn-close-concepts');
          if (btnCloseConcepts && modalConcepts) {
            btnCloseConcepts.addEventListener('click', () => modalConcepts.classList.remove('show'));
          }

          // Keyboard Shortcuts
          window.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              runCode();
              return;
            }

            if (['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement.tagName)) {
              if (e.key === 'Tab' && document.activeElement === codeInput) {
                e.preventDefault();
                const start = codeInput.selectionStart;
                const end = codeInput.selectionEnd;
                codeInput.value = codeInput.value.substring(0, start) + "    " + codeInput.value.substring(end);
                codeInput.selectionStart = codeInput.selectionEnd = start + 4;
                updateGutter();
              } else if (e.key === 'Enter' && document.activeElement === codeInput) {
                e.preventDefault();
                const start = codeInput.selectionStart;
                const lineStart = codeInput.value.lastIndexOf('\n', start - 1) + 1;
                const curLine = codeInput.value.substring(lineStart, start);
                const indentMatch = curLine.match(/^[ \t]*/);
                let indent = indentMatch ? indentMatch[0] : '';
                if (curLine.trim().endsWith(':')) {
                  indent += '    ';
                }
                const insert = '\n' + indent;
                codeInput.value = codeInput.value.substring(0, start) + insert + codeInput.value.substring(codeInput.selectionEnd);
                codeInput.selectionStart = codeInput.selectionEnd = start + insert.length;
                updateGutter();
              } else if (e.key === 'Backspace' && document.activeElement === codeInput && codeInput.selectionStart === codeInput.selectionEnd) {
                const pos = codeInput.selectionStart;
                const lineStart = codeInput.value.lastIndexOf('\n', pos - 1) + 1;
                const beforePos = codeInput.value.substring(lineStart, pos);
                if (beforePos.length > 0 && beforePos.length % 4 === 0 && /^ +$/.test(beforePos)) {
                  e.preventDefault();
                  codeInput.value = codeInput.value.substring(0, pos - 4) + codeInput.value.substring(pos);
                  codeInput.selectionStart = codeInput.selectionEnd = pos - 4;
                  updateGutter();
                }
              }
              return;
            }

            if (e.key === 'ArrowRight') {
              e.preventDefault();
              stepForward();
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              stepBackward();
            } else if (e.key === ' ' || e.code === 'Space') {
              e.preventDefault();
              togglePlay();
            }
          });

          // Flowchart Toolbar Zoom & Focus Handlers
          const btnZoomIn = document.getElementById('flowchart-btn-zoomin');
          const btnZoomOut = document.getElementById('flowchart-btn-zoomout');
          const btnZoomReset = document.getElementById('flowchart-btn-reset');
          const btnZoomActive = document.getElementById('flowchart-btn-active');
          if (btnZoomIn) btnZoomIn.addEventListener('click', () => (window.__zoomFlowchart ? window.__zoomFlowchart(0.15) : null));
          if (btnZoomOut) btnZoomOut.addEventListener('click', () => (window.__zoomFlowchart ? window.__zoomFlowchart(-0.15) : null));
          if (btnZoomReset) btnZoomReset.addEventListener('click', () => (window.__resetFlowchartZoom ? window.__resetFlowchartZoom() : null));
          if (btnZoomActive) btnZoomActive.addEventListener('click', () => (window.__centerActiveFlowNode ? window.__centerActiveFlowNode() : null));

          // Load user's nestedLoops preset on startup
          loadPreset('nestedLoops');
        },

        getCurrentSnapshot() {
          return snapshots[currentIndex];
        },

        getAllSnapshots() {
          return snapshots;
        },

        getCode() {
          return codeInput.value;
        },

        renderDataStructures: (snap, line) => (window.renderDataStructures ? window.renderDataStructures(snap, line) : null),
        renderBubbleMatrixView: (items, i, j) => (window.renderBubbleMatrixView ? window.renderBubbleMatrixView(items, i, j) : ""),
        renderVisualFlowchart: (ast, line, snap) => (window.renderVisualFlowchart ? window.renderVisualFlowchart(ast, line, snap) : null),
        zoomFlowchart: (delta) => (window.__zoomFlowchart ? window.__zoomFlowchart(delta) : null),
        resetFlowchartZoom: () => (window.__resetFlowchartZoom ? window.__resetFlowchartZoom() : null),
        centerActiveFlowNode: () => (window.__centerActiveFlowNode ? window.__centerActiveFlowNode() : null),
        highlightLine: (lineNum) => {
          const lines = (codeInput.value || '').split("\n");
          if (lineNum > 0 && lineNum <= lines.length) {
            resetHighlightColor();
            positionEditorHighlight(lineNum);
            if (editorGutter) {
              editorGutter.querySelectorAll(".gutter-line").forEach((g, i) => {
                g.classList.toggle("active", i + 1 === lineNum);
              });
            }
          } else {
            if (editorHighlight) editorHighlight.style.display = 'none';
          }
        },
        realignHighlight: () => {
          if (snapshots && snapshots[currentIndex]) {
            positionEditorHighlight(snapshots[currentIndex].line);
          }
        },
        positionEditorHighlight,
        switchToCustomProgram: (loadStarter) => switchToCustomProgram(loadStarter),
        renderSnapshot: (idx) => renderSnapshot(idx),
        renderTraceTable: (curIdx) => renderTraceTable(curIdx),
        getSnapshots: () => snapshots,
        getCurrentIndex: () => currentIndex,
        getCurrentStep: () => currentIndex,
        setSnapshots: (snaps) => {
          snapshots = snaps;
          window.snapshots = snapshots;
          if (scrubber) scrubber.max = snapshots.length;
        },
        stepForward,
        stepBackward,
        getEngine: () => currentEngine,
        setEngine: (engine) => {
          if (engine === 'real' || engine === 'instant') {
            currentEngine = engine;
            if (typeof updateEngineToggleUI === 'function') updateEngineToggleUI();
          }
        },
        runCode: () => runCode(),
        clearPlotOutput: (isLoading, title, subtitle) => clearPlotOutput(isLoading, title, subtitle),
        loadPreset: (key) => loadPreset(key),
        loadPresetCode: (code, title) => loadPresetCode(code, title),
        getActivePresetId: () => window.activePresetId || 'nestedLoops'
      };
    })();
if (typeof window !== "undefined") {
  window.UI = UI;
  window.stepForward = UI.stepForward;
  window.stepBackward = UI.stepBackward;
  window.loadPreset = UI.loadPreset;
  window.loadPresetCode = UI.loadPresetCode;
  window.getActivePresetId = UI.getActivePresetId;
  window.clearPlotOutput = UI.clearPlotOutput;
}
if (typeof global !== "undefined") {
  global.UI = UI;
  global.stepForward = UI.stepForward;
  global.stepBackward = UI.stepBackward;
  global.loadPreset = UI.loadPreset;
  global.loadPresetCode = UI.loadPresetCode;
  global.getActivePresetId = UI.getActivePresetId;
  global.clearPlotOutput = UI.clearPlotOutput;
}
