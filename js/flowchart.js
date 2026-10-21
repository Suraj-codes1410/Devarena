/* ==========================================================================
   LIVE CODE FLOWCHART ENGINE (ISO 5807 / CBSE INDUSTRY STANDARD VECTOR SVG)
   ========================================================================== */
var FlowchartEngine = (function() {
  'use strict';

  function getVisualAstTree() { return document.getElementById('visual-ast-tree'); }
  function getCodeInput() { return document.getElementById('code-input'); }
  function getEditorGutter() { return document.getElementById('editor-gutter'); }
  function getEditorHighlight() { return document.getElementById('editor-highlight'); }

  function highlightLine(lineNum) {
    if (window.UI && typeof window.UI.highlightLine === 'function') {
      window.UI.highlightLine(lineNum);
      return;
    }
    const codeIn = getCodeInput();
    const edHighlight = getEditorHighlight();
    const edGutter = getEditorGutter();
    if (!codeIn || !edHighlight || !edGutter) return;
    const lns = codeIn.value.split('\n');
    if (lineNum > 0 && lineNum <= lns.length) {
      edHighlight.style.display = 'block';
      edHighlight.style.top = `${(lineNum - 1) * 24 + 12}px`;
      edGutter.querySelectorAll('.gutter-line').forEach((g, i) => {
        g.classList.toggle('active', i + 1 === lineNum);
      });
    }
  }

      /* ==========================================================================
         LIVE CODE FLOWCHART ENGINE (ISO 5807 / CBSE INDUSTRY STANDARD VECTOR SVG)
         ========================================================================== */
      let flowchartZoom = 1.0;

      function zoomFlowchart(delta) {
        flowchartZoom = Math.min(2.2, Math.max(0.4, Math.round((flowchartZoom + delta) * 100) / 100));
        applyFlowchartZoom();
      }

      function resetFlowchartZoom() {
        flowchartZoom = 1.0;
        applyFlowchartZoom();
      }

      function applyFlowchartZoom() {
        const svg = getVisualAstTree() ? getVisualAstTree().querySelector('.flowchart-svg') : null;
        if (svg) {
          svg.style.transform = `scale(${flowchartZoom})`;
          svg.style.transformOrigin = 'top center';
        }
      }

      function centerActiveFlowNode() {
        if (!getVisualAstTree()) return;
        const activeNode = getVisualAstTree().querySelector('.flow-node-group.flow-active');
        if (activeNode) {
          const bbox = activeNode.getBBox ? activeNode.getBBox() : null;
          const nodeTop = bbox ? bbox.y * flowchartZoom : activeNode.offsetTop;
          const nodeHeight = bbox ? bbox.height * flowchartZoom : activeNode.offsetHeight;
          const containerHeight = getVisualAstTree().clientHeight;
          getVisualAstTree().scrollTo({
            top: Math.max(0, nodeTop - containerHeight / 2 + nodeHeight / 2),
            behavior: 'smooth'
          });
        }
      }

      function escapeXml(unsafe) {
        if (!unsafe) return "";
        return unsafe.toString().replace(/[<>&'"]/g, c => {
          switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
          }
        });
      }

      function truncate(str, maxLen) {
        if (!str) return "";
        return str.length > maxLen ? str.slice(0, maxLen - 1) + "…" : str;
      }

      function buildFlowchartModel(ast, sourceCode) {
        const lines = (sourceCode || "").split("\n");
        const nodes = [];
        const edges = [];
        let nextId = 1;
        const genId = (prefix) => `${prefix}_${nextId++}`;

        const CX = 450;
        let curY = 40;

        // 1. START NODE (Purple pill with Play icon)
        const startNode = {
          id: "start",
          type: "start",
          shape: "pill",
          label: "START",
          code: "Start Program",
          desc: "Program begins execution",
          line: 1,
          cx: CX,
          y: curY,
          w: 210,
          h: 50,
          rx: 25
        };
        nodes.push(startNode);
        curY += startNode.h + 46;

        let lastExit = { id: startNode.id, cx: CX, y: startNode.y + startNode.h };

        function layoutBlock(stmts, depth = 0, channelX = CX, loopGutter = 65, bypassGutter = 835) {
          for (const stmt of stmts) {
            if (stmt.type === "AssignStmt") {
              const isInput = stmt.raw && stmt.raw.includes("input(");
              const node = {
                id: genId(isInput ? "input" : "process"),
                type: isInput ? "input" : "process",
                shape: isInput ? "parallelogram" : "rect",
                label: isInput ? "INPUT" : "PROCESS",
                code: truncate(stmt.raw, 26),
                fullCode: stmt.raw || "",
                desc: isInput ? `Read input into '${stmt.target.name || "var"}'` : `Assign value to '${stmt.target.name || "var"}'`,
                line: stmt.line,
                cx: channelX,
                y: curY,
                w: isInput ? 280 : 270,
                h: 62,
                rx: isInput ? 0 : 8,
                slant: isInput ? 20 : 0
              };
              nodes.push(node);

              edges.push({
                from: lastExit.id,
                to: node.id,
                type: "default",
                path: `M ${lastExit.cx} ${lastExit.y} L ${node.cx} ${node.y}`
              });

              curY += node.h + 46;
              lastExit = { id: node.id, cx: channelX, y: node.y + node.h };

            } else if (stmt.type === "ExprStmt") {
              const isPrint = stmt.raw && stmt.raw.includes("print");
              const isCall = stmt.raw && stmt.raw.includes("(") && !isPrint;
              const type = isPrint ? "output" : (isCall ? "subroutine" : "process");
              const shape = isPrint ? "parallelogram" : (isCall ? "subroutine" : "rect");
              const label = isPrint ? "OUTPUT" : (isCall ? "SUBROUTINE" : "PROCESS");

              const node = {
                id: genId(type),
                type,
                shape,
                label,
                code: truncate(stmt.raw, 26),
                fullCode: stmt.raw || "",
                desc: isPrint ? "Display output to screen" : (isCall ? "Invoke subroutine function" : "Evaluate expression"),
                line: stmt.line,
                cx: channelX,
                y: curY,
                w: 280,
                h: 62,
                rx: shape === "rect" ? 8 : (shape === "subroutine" ? 6 : 0),
                slant: shape === "parallelogram" ? 20 : 0
              };
              nodes.push(node);

              edges.push({
                from: lastExit.id,
                to: node.id,
                type: "default",
                path: `M ${lastExit.cx} ${lastExit.y} L ${node.cx} ${node.y}`
              });

              curY += node.h + 46;
              lastExit = { id: node.id, cx: channelX, y: node.y + node.h };

            } else if (stmt.type === "IfStmt") {
              const branches = stmt.branches || [];
              const hasMultiple = branches.length > 1;
              const branchExits = [];
              const leftChannelX = Math.max(160, channelX - 230);
              const rightChannelX = Math.min(740, channelX + 230);

              if (!hasMultiple && (!stmt.elseBody || stmt.elseBody.length === 0)) {
                // Single IF without ELSE
                const condText = branches[0].raw || (lines[branches[0].line - 1] ? lines[branches[0].line - 1].trim() : "if condition:");
                const decNode = {
                  id: genId("decision"),
                  type: "decision",
                  shape: "diamond",
                  label: "DECISION",
                  code: truncate(condText, 22),
                  fullCode: condText,
                  desc: "Evaluate conditional test",
                  line: branches[0].line,
                  cx: channelX,
                  y: curY,
                  w: 290,
                  h: 88
                };
                nodes.push(decNode);

                edges.push({
                  from: lastExit.id,
                  to: decNode.id,
                  type: "default",
                  path: `M ${lastExit.cx} ${lastExit.y} L ${decNode.cx} ${decNode.y}`
                });

                const decMidY = decNode.y + decNode.h / 2;
                curY += decNode.h + 46;

                const beforeCount = nodes.length;
                lastExit = { id: decNode.id, cx: decNode.cx, y: decNode.y + decNode.h };
                layoutBlock(branches[0].body, depth + 1, channelX, loopGutter, bypassGutter);
                const firstBody = nodes[beforeCount];
                const lastBody = lastExit;

                if (firstBody) {
                  edges.push({
                    from: decNode.id,
                    to: firstBody.id,
                    type: "yes",
                    label: "YES",
                    labelPos: { x: channelX + 24, y: decNode.y + decNode.h + 20 },
                    path: `M ${decNode.cx} ${decNode.y + decNode.h} L ${firstBody.cx} ${firstBody.y}`
                  });
                }

                const bypassX = bypassGutter - depth * 30;
                const bypassMergeY = curY + 12;

                edges.push({
                  from: decNode.id,
                  to: "bypass_" + decNode.id,
                  type: "no",
                  label: "NO",
                  labelPos: { x: (decNode.cx + decNode.w/2 + bypassX) / 2, y: decMidY - 10 },
                  path: `M ${decNode.cx + decNode.w/2} ${decMidY} L ${bypassX - 8} ${decMidY} Q ${bypassX} ${decMidY} ${bypassX} ${decMidY + 8} L ${bypassX} ${bypassMergeY - 8} Q ${bypassX} ${bypassMergeY} ${bypassX - 8} ${bypassMergeY} L ${channelX} ${bypassMergeY}`
                });

                edges.push({
                  from: lastBody.id,
                  to: "merge_" + decNode.id,
                  type: "default",
                  path: `M ${lastBody.cx} ${lastBody.y} L ${channelX} ${bypassMergeY}`
                });

                curY = bypassMergeY + 36;
                lastExit = { id: "merge_" + decNode.id, cx: channelX, y: bypassMergeY };

              } else if (!hasMultiple && stmt.elseBody && stmt.elseBody.length > 0) {
                // Single IF with ELSE
                const condText = branches[0].raw || (lines[branches[0].line - 1] ? lines[branches[0].line - 1].trim() : "if condition:");
                const decNode = {
                  id: genId("decision"),
                  type: "decision",
                  shape: "diamond",
                  label: "DECISION",
                  code: truncate(condText, 22),
                  fullCode: condText,
                  desc: "Evaluate condition branch",
                  line: branches[0].line,
                  cx: channelX,
                  y: curY,
                  w: 290,
                  h: 88
                };
                nodes.push(decNode);

                edges.push({
                  from: lastExit.id,
                  to: decNode.id,
                  type: "default",
                  path: `M ${lastExit.cx} ${lastExit.y} L ${decNode.cx} ${decNode.y}`
                });

                const decMidY = decNode.y + decNode.h / 2;
                curY += decNode.h + 46;

                const branchStartY = curY;
                // Left (YES)
                lastExit = { id: decNode.id, cx: decNode.cx - decNode.w/2, y: decMidY };
                const beforeLeft = nodes.length;
                layoutBlock(branches[0].body, depth + 1, leftChannelX, loopGutter, bypassGutter);
                const firstLeft = nodes[beforeLeft];
                const lastLeft = lastExit;
                const leftEndY = curY;

                if (firstLeft) {
                  edges.push({
                    from: decNode.id,
                    to: firstLeft.id,
                    type: "yes",
                    label: "YES",
                    labelPos: { x: (decNode.cx - decNode.w/2 + leftChannelX) / 2, y: decMidY - 10 },
                    path: `M ${decNode.cx - decNode.w/2} ${decMidY} L ${leftChannelX + 8} ${decMidY} Q ${leftChannelX} ${decMidY} ${leftChannelX} ${decMidY + 8} L ${leftChannelX} ${firstLeft.y}`
                  });
                }

                // Right (NO)
                curY = branchStartY;
                lastExit = { id: decNode.id, cx: decNode.cx + decNode.w/2, y: decMidY };
                const beforeRight = nodes.length;
                layoutBlock(stmt.elseBody, depth + 1, rightChannelX, loopGutter, bypassGutter);
                const firstRight = nodes[beforeRight];
                const lastRight = lastExit;
                const rightEndY = curY;

                if (firstRight) {
                  edges.push({
                    from: decNode.id,
                    to: firstRight.id,
                    type: "no",
                    label: "NO",
                    labelPos: { x: (decNode.cx + decNode.w/2 + rightChannelX) / 2, y: decMidY - 10 },
                    path: `M ${decNode.cx + decNode.w/2} ${decMidY} L ${rightChannelX - 8} ${decMidY} Q ${rightChannelX} ${decMidY} ${rightChannelX} ${decMidY + 8} L ${rightChannelX} ${firstRight.y}`
                  });
                }

                const mergeY = Math.max(leftEndY, rightEndY) + 12;
                edges.push({
                  from: lastLeft.id,
                  to: "merge_" + decNode.id,
                  type: "default",
                  path: `M ${lastLeft.cx} ${lastLeft.y} L ${lastLeft.cx} ${mergeY - 8} Q ${lastLeft.cx} ${mergeY} ${lastLeft.cx + 8} ${mergeY} L ${channelX} ${mergeY}`
                });
                edges.push({
                  from: lastRight.id,
                  to: "merge_" + decNode.id,
                  type: "default",
                  path: `M ${lastRight.cx} ${lastRight.y} L ${lastRight.cx} ${mergeY - 8} Q ${lastRight.cx} ${mergeY} ${lastRight.cx - 8} ${mergeY} L ${channelX} ${mergeY}`
                });

                curY = mergeY + 46;
                lastExit = { id: "merge_" + decNode.id, cx: channelX, y: mergeY };

              } else {
                // Multi-way IF / ELIF / ELSE
                for (let i = 0; i < branches.length; i++) {
                  const b = branches[i];
                  const condText = b.raw || (lines[b.line - 1] ? lines[b.line - 1].trim() : (i === 0 ? "if cond:" : "elif cond:"));
                  const decNode = {
                    id: genId("decision"),
                    type: "decision",
                    shape: "diamond",
                    label: "DECISION",
                    code: truncate(condText, 22),
                    fullCode: condText,
                    desc: i === 0 ? "Initial condition test" : "Alternative condition test",
                    line: b.line,
                    cx: channelX,
                    y: curY,
                    w: 290,
                    h: 88
                  };
                  nodes.push(decNode);

                  edges.push({
                    from: lastExit.id,
                    to: decNode.id,
                    type: i === 0 ? "default" : "no",
                    label: i === 0 ? null : "NO",
                    labelPos: i === 0 ? null : { x: channelX + 22, y: (lastExit.y + decNode.y) / 2 },
                    path: `M ${lastExit.cx} ${lastExit.y} L ${decNode.cx} ${decNode.y}`
                  });

                  const decMidY = decNode.y + decNode.h / 2;

                  // YES branch on left
                  const beforeLeft = nodes.length;
                  const tempY = curY;
                  curY = decMidY + 20;
                  lastExit = { id: decNode.id, cx: decNode.cx - decNode.w/2, y: decMidY };
                  layoutBlock(b.body, depth + 1, leftChannelX, loopGutter, bypassGutter);
                  const firstLeft = nodes[beforeLeft];
                  branchExits.push(lastExit);

                  if (firstLeft) {
                    edges.push({
                      from: decNode.id,
                      to: firstLeft.id,
                      type: "yes",
                      label: "YES",
                      labelPos: { x: (decNode.cx - decNode.w/2 + leftChannelX) / 2, y: decMidY - 10 },
                      path: `M ${decNode.cx - decNode.w/2} ${decMidY} L ${leftChannelX + 8} ${decMidY} Q ${leftChannelX} ${decMidY} ${leftChannelX} ${decMidY + 8} L ${leftChannelX} ${firstLeft.y}`
                    });
                  }

                  curY = Math.max(tempY + decNode.h + 46, curY + 20);
                  lastExit = { id: decNode.id, cx: decNode.cx, y: decNode.y + decNode.h };

                  if (i === branches.length - 1) {
                    if (stmt.elseBody && stmt.elseBody.length > 0) {
                      const elseStartY = decMidY + 20;
                      const beforeElse = nodes.length;
                      curY = elseStartY;
                      lastExit = { id: decNode.id, cx: decNode.cx + decNode.w/2, y: decMidY };
                      layoutBlock(stmt.elseBody, depth + 1, rightChannelX, loopGutter, bypassGutter);
                      const firstElse = nodes[beforeElse];
                      branchExits.push(lastExit);

                      if (firstElse) {
                        edges.push({
                          from: decNode.id,
                          to: firstElse.id,
                          type: "no",
                          label: "NO (Else)",
                          labelPos: { x: (decNode.cx + decNode.w/2 + rightChannelX) / 2, y: decMidY - 10 },
                          path: `M ${decNode.cx + decNode.w/2} ${decMidY} L ${rightChannelX - 8} ${decMidY} Q ${rightChannelX} ${decMidY} ${rightChannelX} ${decMidY + 8} L ${rightChannelX} ${firstElse.y}`
                        });
                      }
                    } else {
                      const bypassX = bypassGutter - depth * 30;
                      branchExits.push({ id: decNode.id, cx: bypassX, y: decMidY, isBypass: true });
                      edges.push({
                        from: decNode.id,
                        to: "bypass_" + decNode.id,
                        type: "no",
                        label: "NO",
                        labelPos: { x: (decNode.cx + decNode.w/2 + bypassX) / 2, y: decMidY - 10 },
                        path: `M ${decNode.cx + decNode.w/2} ${decMidY} L ${bypassX} ${decMidY}`
                      });
                    }
                  }
                }

                const maxY = Math.max(...branchExits.map(e => e.y), curY);
                const mergeY = maxY + 24;

                for (const exit of branchExits) {
                  if (exit.cx < channelX) {
                    edges.push({
                      from: exit.id,
                      to: "merge_if",
                      type: "default",
                      path: `M ${exit.cx} ${exit.y} L ${exit.cx} ${mergeY - 8} Q ${exit.cx} ${mergeY} ${exit.cx + 8} ${mergeY} L ${channelX} ${mergeY}`
                    });
                  } else if (exit.cx > channelX) {
                    edges.push({
                      from: exit.id,
                      to: "merge_if",
                      type: "default",