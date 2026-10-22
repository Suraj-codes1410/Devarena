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

        if (activeLine > 0 && activeLine <= lines.length) {
          editorHighlight.style.display = 'block';
          editorHighlight.style.top = `${(activeLine - 1) * 24 + 12}px`;
        } else {
          editorHighlight.style.display = 'none';
        }
      }


      function renderSnapshot(idx) {
        if (!snapshots || snapshots.length === 0) return;
        currentIndex = Math.max(0, Math.min(idx, snapshots.length - 1));
        const snap = snapshots[currentIndex];

        scrubber.value = currentIndex + 1;
        stepLabel.textContent = `Step ${currentIndex + 1} of ${snapshots.length}`;

        storyEventType.textContent = snap.event.toUpperCase();
        storyStepInfo.textContent = `Line ${snap.line} • Step ${snap.step}`;
        storyBody.textContent = snap.story;
        storyDetail.textContent = snap.stmt ? `Code: ${snap.stmt}` : snap.explanation;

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
          html += `
            <div class="var-box ${isChanged ? 'just-changed' : ''}">
              <div class="changed-cue">Updated</div>
              <div class="var-header">
                <span class="var-name">🏷️ ${escapeHtml(name)}</span>
                <span class="var-type">${escapeHtml(val.type)}</span>
              </div>
              <div class="var-value">${escapeHtml(val.display)}</div>
            </div>`;
        });

        Object.entries(listGroups).forEach(([id, group]) => {
          const isChanged = group.names.some(n => changedNames.has(n));
          const listItems = group.obj.value || [];

          html += `
            <div class="list-box-container ${isChanged ? 'just-changed' : ''}">
              <div class="list-alias-header">
                <span>📦 Heap Object #${id}:</span>
                <div class="alias-labels">
                  ${group.names.map(n => `<span class="alias-tag">🏷️ ${escapeHtml(n)}</span>`).join('')}
                </div>
                ${group.names.length > 1 ? '<span style="color: var(--accent-amber); font-size: 0.74rem;">(⚡ Both labels point to 1 object in memory!)</span>' : ''}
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
        consoleOutput.innerHTML = output.map(line => `<div class="console-line">&gt; ${escapeHtml(line)}</div>`).join('');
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