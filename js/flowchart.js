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
      edHighlight.style.top = `${(lineNum - 1) * 26 + 8}px`;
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
                      path: `M ${exit.cx} ${exit.y} L ${exit.cx} ${mergeY - 8} Q ${exit.cx} ${mergeY} ${exit.cx - 8} ${mergeY} L ${channelX} ${mergeY}`
                    });
                  } else {
                    edges.push({
                      from: exit.id,
                      to: "merge_if",
                      type: "default",
                      path: `M ${exit.cx} ${exit.y} L ${channelX} ${mergeY}`
                    });
                  }
                }

                curY = mergeY + 46;
                lastExit = { id: "merge_if", cx: channelX, y: mergeY };
              }

            } else if (stmt.type === "WhileStmt" || stmt.type === "ForStmt") {
              const isFor = stmt.type === "ForStmt";
              const condLabel = isFor ? `for ${stmt.target} in seq:` : (stmt.raw || "while cond:");
              const decNode = {
                id: genId("loop_cond"),
                type: "decision",
                shape: "diamond",
                label: "DECISION",
                code: truncate(condLabel, 22),
                fullCode: condLabel,
                desc: isFor ? `Check if '${stmt.target}' has more items` : "Check while condition",
                line: stmt.line,
                cx: channelX,
                y: curY,
                w: 290,
                h: 88,
                isLoop: true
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

              const currentLoopGutter = loopGutter + depth * 35;
              const currentBypassGutter = bypassGutter - depth * 35;

              const beforeBodyCount = nodes.length;
              lastExit = { id: decNode.id, cx: decNode.cx, y: decNode.y + decNode.h };
              layoutBlock(stmt.body, depth + 1, channelX, currentLoopGutter + 40, currentBypassGutter - 40);
              const firstLoopNode = nodes[beforeBodyCount];
              const lastLoopExit = lastExit;

              if (firstLoopNode) {
                edges.push({
                  from: decNode.id,
                  to: firstLoopNode.id,
                  type: "yes",
                  label: "YES",
                  labelPos: { x: channelX + 24, y: decNode.y + decNode.h + 20 },
                  path: `M ${decNode.cx} ${decNode.y + decNode.h} L ${firstLoopNode.cx} ${firstLoopNode.y}`
                });
              }

              const loopBottomY = curY + 12;

              // Loopback edge: left to currentLoopGutter, up to decMidY, and right into diamond left vertex
              edges.push({
                from: lastLoopExit.id,
                to: decNode.id,
                type: "loop",
                label: "↺ REPEAT LOOP",
                labelPos: { x: currentLoopGutter + 65, y: (loopBottomY + decMidY) / 2 },
                path: `M ${lastLoopExit.cx} ${lastLoopExit.y} L ${channelX} ${loopBottomY - 8} Q ${channelX} ${loopBottomY} ${channelX - 8} ${loopBottomY} L ${currentLoopGutter + 8} ${loopBottomY} Q ${currentLoopGutter} ${loopBottomY} ${currentLoopGutter} ${loopBottomY - 8} L ${currentLoopGutter} ${decMidY + 8} Q ${currentLoopGutter} ${decMidY} ${currentLoopGutter + 8} ${decMidY} L ${decNode.cx - decNode.w/2} ${decMidY}`
              });

              // Exit edge: right to currentBypassGutter, down to loopBottomY + 28, left to channelX
              const exitMergeY = loopBottomY + 28;
              edges.push({
                from: decNode.id,
                to: "exit_" + decNode.id,
                type: "no",
                label: "NO (Done)",
                labelPos: { x: (decNode.cx + decNode.w/2 + currentBypassGutter) / 2, y: decMidY - 10 },
                path: `M ${decNode.cx + decNode.w/2} ${decMidY} L ${currentBypassGutter - 8} ${decMidY} Q ${currentBypassGutter} ${decMidY} ${currentBypassGutter} ${decMidY + 8} L ${currentBypassGutter} ${exitMergeY - 8} Q ${currentBypassGutter} ${exitMergeY} ${currentBypassGutter - 8} ${exitMergeY} L ${channelX} ${exitMergeY}`
              });

              curY = exitMergeY + 36;
              lastExit = { id: "exit_" + decNode.id, cx: channelX, y: exitMergeY };

            } else if (stmt.type === "DefStmt") {
              const node = {
                id: genId("def"),
                type: "subroutine",
                shape: "subroutine",
                label: "SUBROUTINE",
                code: truncate(`def ${stmt.name}(...):`, 24),
                fullCode: `def ${stmt.name}(${stmt.params.join(", ")}):`,
                desc: `Define reusable function '${stmt.name}'`,
                line: stmt.line,
                cx: channelX,
                y: curY,
                w: 280,
                h: 62,
                rx: 6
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

            } else if (stmt.type === "ReturnStmt") {
              const node = {
                id: genId("return"),
                type: "end",
                shape: "pill",
                label: "RETURN",
                code: truncate(stmt.raw || "return", 24),
                fullCode: stmt.raw || "return",
                desc: "Return from function / routine",
                line: stmt.line,
                cx: channelX,
                y: curY,
                w: 210,
                h: 50,
                rx: 25,
                isReturn: true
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
            } else if (stmt.type === "TryStmt") {
              if (stmt.tryBlock) {
                layoutBlock(stmt.tryBlock, depth, channelX, loopGutter, bypassGutter);
              }
              if (stmt.handlers) {
                for (const h of stmt.handlers) {
                  if (h.body) {
                    layoutBlock(h.body, depth + 1, channelX, loopGutter, bypassGutter);
                  }
                }
              }
            }
          }
        }

        layoutBlock(ast.body, 0, CX);

        // Final END node (Green pill with Checkmark icon)
        const endNode = {
          id: "end",
          type: "end",
          shape: "pill",
          label: "END",
          code: "End Program",
          desc: "Program execution completed",
          line: null,
          cx: CX,
          y: curY,
          w: 210,
          h: 50,
          rx: 25
        };
        nodes.push(endNode);

        edges.push({
          from: lastExit.id,
          to: endNode.id,
          type: "default",
          path: `M ${lastExit.cx} ${lastExit.y} L ${endNode.cx} ${endNode.y}`
        });

        return { nodes, edges, width: 920, height: endNode.y + endNode.h + 50 };
      }

      function generateFlowchartSvg(model, activeLine) {
        let svg = `<svg class="flowchart-svg" viewBox="0 0 ${model.width} ${model.height}" width="${model.width}" height="${model.height}" xmlns="http://www.w3.org/2000/svg">`;

        // Defs
        svg += `
          <defs>
            <filter id="flow-shadow" x="-8%" y="-8%" width="120%" height="120%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.08" />
            </filter>
            <filter id="flow-glow-active" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="6" flood-color="#f59e0b" flood-opacity="0.85" />
              <feDropShadow dx="0" dy="0" stdDeviation="12" flood-color="#f59e0b" flood-opacity="0.4" />
            </filter>
            <marker id="arrow-default" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6366f1" />
            </marker>
            <marker id="arrow-yes" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#10b981" />
            </marker>
            <marker id="arrow-no" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6366f1" />
            </marker>
            <marker id="arrow-loop" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>
          </defs>
        `;

        // Edges Layer
        svg += `<g class="flow-edges-layer">`;
        for (const edge of model.edges) {
          let strokeColor = "#6366f1";
          let markerId = "arrow-default";
          let dashAttr = "";
          if (edge.type === "yes") {
            strokeColor = "#10b981";
            markerId = "arrow-yes";
          } else if (edge.type === "no") {
            strokeColor = "#6366f1";
            markerId = "arrow-no";
          } else if (edge.type === "loop") {
            strokeColor = "#f59e0b";
            markerId = "arrow-loop";
            dashAttr = 'stroke-dasharray="6,4"';
          }

          svg += `<path d="${edge.path}" fill="none" stroke="${strokeColor}" stroke-width="2.5" ${dashAttr} marker-end="url(#${markerId})" class="flow-edge flow-edge-${edge.type}" />`;

          if (edge.label && edge.labelPos) {
            const isYes = edge.type === "yes";
            const isLoop = edge.type === "loop";
            const bgFill = isYes ? "#10b981" : (isLoop ? "#f59e0b" : "#6366f1");
            const textFill = isLoop ? "#000" : "#fff";
            const badgeW = edge.label.length * 7 + 14;
            svg += `
              <g class="flow-edge-badge" transform="translate(${edge.labelPos.x}, ${edge.labelPos.y})">
                <rect x="${-badgeW/2}" y="-10" width="${badgeW}" height="18" rx="9" fill="${bgFill}" />
                <text x="0" y="3" text-anchor="middle" fill="${textFill}" font-size="10" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="0.5">${escapeXml(edge.label)}</text>
              </g>
            `;
          }
        }
        svg += `</g>`;

        // Icons SVG definitions
        const playIcon = `<path d="M 24 20 L 34 25 L 24 30 Z" fill="#ffffff" />`;
        const checkIcon = `<path d="M 23 25 L 27 29 L 34 21" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;
        const crossIcon = `<path d="M 23 20 L 33 30 M 33 20 L 23 30" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;
        const gearIcon = `
          <g transform="translate(19, 23) scale(0.9)" fill="none" stroke="#10b981" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="10" cy="10" r="3" fill="#e6fcf5" />
            <path d="M 10 2 L 10 5 M 10 15 L 10 18 M 2 10 L 5 10 M 15 10 L 18 10 M 4.3 4.3 L 6.5 6.5 M 13.5 13.5 L 15.7 15.7 M 4.3 15.7 L 6.5 13.5 M 13.5 6.5 L 15.7 4.3" />
          </g>
        `;
        const trayIcon = `
          <g transform="translate(22, 23) scale(0.9)" fill="none" stroke="#10b981" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 4 11 L 4 15 L 16 15 L 16 11" />
            <path d="M 10 3 L 10 11 M 7 8 L 10 11 L 13 8" />
          </g>
        `;
        const exportIcon = `
          <g transform="translate(22, 23) scale(0.9)" fill="none" stroke="#10b981" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M 9 5 L 5 5 L 5 15 L 15 15 L 15 11" />
            <path d="M 10 10 L 16 4 M 11 4 L 16 4 L 16 9" />
          </g>
        `;

        // Nodes Layer
        svg += `<g class="flow-nodes-layer">`;
        for (const n of model.nodes) {
          const isCurrent = n.line !== null && n.line === activeLine;
          const x = n.cx - n.w / 2;
          const y = n.y;

          svg += `<g class="flow-node-group ${isCurrent ? 'flow-active' : ''}" data-line="${n.line || ''}" cursor="pointer">`;
          svg += `<title>${escapeXml(n.label)}: ${escapeXml(n.fullCode || n.code)} (${escapeXml(n.desc)})</title>`;

          if (n.shape === "pill") {
            const isEnd = n.type === "end";
            const isRet = n.isReturn;
            const strokeColor = isEnd && !isRet ? "#10b981" : "#6366f1";
            const fillColor = isEnd && !isRet ? "#f0fdf4" : "#fbfbfe";
            const badgeColor = isEnd && !isRet ? "#10b981" : "#6366f1";

            svg += `
              <rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.rx}" ry="${n.rx}"
                    fill="${fillColor}" stroke="${strokeColor}" stroke-width="2.5" filter="url(#flow-shadow)" class="flow-shape-pill ${isEnd ? 'end' : (isRet ? 'return' : 'start')}" />
              <circle cx="${x + 28}" cy="${y + n.h/2}" r="14" fill="${badgeColor}" />
              <g transform="translate(${x}, ${y})">
                ${isEnd ? (isRet ? crossIcon : checkIcon) : playIcon}
              </g>
              <text x="${x + 52}" y="${y + 22}" fill="#1e293b" font-size="12" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="0.5">${escapeXml(n.label)}</text>
              <text x="${x + 52}" y="${y + 38}" fill="#64748b" font-size="11" font-weight="500" font-family="system-ui, sans-serif">${escapeXml(n.code)}</text>
            `;

          } else if (n.shape === "rect") {
            svg += `
              <rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.rx}" ry="${n.rx}"
                    fill="#f0fdf4" stroke="#10b981" stroke-width="2.5" filter="url(#flow-shadow)" class="flow-shape-rect" />
              <circle cx="${x + 28}" cy="${y + n.h/2}" r="15" fill="#e6fcf5" stroke="#10b981" stroke-width="1.5" />
              <g transform="translate(${x}, ${y})">${gearIcon}</g>
              <text x="${x + 52}" y="${y + 24}" fill="#047857" font-size="11" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="0.5">PROCESS</text>
              ${n.line ? `<text x="${x + n.w - 12}" y="${y + 22}" fill="#059669" font-size="10" font-weight="700" font-family="var(--font-mono, monospace)" text-anchor="end">Line ${n.line}</text>` : ''}
              <text x="${x + 52}" y="${y + 44}" fill="#0f172a" font-size="12" font-weight="600" font-family="var(--font-mono, monospace)">${escapeXml(n.code)}</text>
            `;

          } else if (n.shape === "parallelogram") {
            const isInput = n.type === "input";
            const s = n.slant || 20;
            const points = `${x + s},${y} ${x + n.w},${y} ${x + n.w - s},${y + n.h} ${x},${y + n.h}`;
            svg += `
              <polygon points="${points}" fill="#f0fdf4" stroke="#10b981" stroke-width="2.5" filter="url(#flow-shadow)" class="flow-shape-parallelogram ${isInput ? 'input' : 'output'}" />
              <circle cx="${x + 32}" cy="${y + n.h/2}" r="15" fill="#e6fcf5" stroke="#10b981" stroke-width="1.5" />
              <g transform="translate(${x}, ${y})">${isInput ? trayIcon : exportIcon}</g>
              <text x="${x + 56}" y="${y + 24}" fill="#047857" font-size="11" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="0.5">${isInput ? "INPUT" : "OUTPUT"}</text>
              ${n.line ? `<text x="${x + n.w - 24}" y="${y + 22}" fill="#059669" font-size="10" font-weight="700" font-family="var(--font-mono, monospace)" text-anchor="end">Line ${n.line}</text>` : ''}
              <text x="${x + 56}" y="${y + 44}" fill="#0f172a" font-size="12" font-weight="600" font-family="var(--font-mono, monospace)">${escapeXml(n.code)}</text>
            `;

          } else if (n.shape === "diamond") {
            const topX = n.cx, topY = y;
            const rightX = n.cx + n.w / 2, rightY = y + n.h / 2;
            const bottomX = n.cx, bottomY = y + n.h;
            const leftX = n.cx - n.w / 2, leftY = y + n.h / 2;
            const points = `${topX},${topY} ${rightX},${rightY} ${bottomX},${bottomY} ${leftX},${leftY}`;

            svg += `
              <polygon points="${points}" fill="#f5f3ff" stroke="#6366f1" stroke-width="2.5" filter="url(#flow-shadow)" class="flow-shape-diamond" />
              <circle cx="${n.cx}" cy="${y + 22}" r="11" fill="#6366f1" />
              <text x="${n.cx}" y="${y + 26}" fill="#ffffff" font-size="12" font-weight="900" font-family="system-ui, sans-serif" text-anchor="middle">?</text>
              <text x="${n.cx}" y="${y + 45}" fill="#4338ca" font-size="11" font-weight="800" font-family="system-ui, sans-serif" text-anchor="middle" letter-spacing="0.5">DECISION</text>
              <text x="${n.cx}" y="${y + 64}" fill="#0f172a" font-size="12" font-weight="700" font-family="var(--font-mono, monospace)" text-anchor="middle">${escapeXml(n.code)}</text>
              ${n.line ? `<text x="${n.cx}" y="${y + 79}" fill="#6366f1" font-size="10" font-weight="600" font-family="var(--font-mono, monospace)" text-anchor="middle">Line ${n.line}</text>` : ''}
            `;

          } else if (n.shape === "subroutine") {
            svg += `
              <rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.rx}" ry="${n.rx}"
                    fill="#f0f9ff" stroke="#0284c7" stroke-width="2.5" filter="url(#flow-shadow)" class="flow-shape-subroutine" />
              <line x1="${x + 10}" y1="${y}" x2="${x + 10}" y2="${y + n.h}" stroke="#0284c7" stroke-width="2" />
              <line x1="${x + n.w - 10}" y1="${y}" x2="${x + n.w - 10}" y2="${y + n.h}" stroke="#0284c7" stroke-width="2" />
              <circle cx="${x + 30}" cy="${y + n.h/2}" r="14" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5" />
              <text x="${x + 30}" y="${y + n.h/2 + 4}" fill="#0284c7" font-size="12" font-weight="900" font-family="system-ui, sans-serif" text-anchor="middle">ƒ</text>
              <text x="${x + 54}" y="${y + 24}" fill="#0369a1" font-size="11" font-weight="800" font-family="system-ui, sans-serif" letter-spacing="0.5">SUBROUTINE</text>
              ${n.line ? `<text x="${x + n.w - 20}" y="${y + 22}" fill="#0284c7" font-size="10" font-weight="700" font-family="var(--font-mono, monospace)" text-anchor="end">Line ${n.line}</text>` : ''}
              <text x="${x + 54}" y="${y + 44}" fill="#0f172a" font-size="12" font-weight="600" font-family="var(--font-mono, monospace)">${escapeXml(n.code)}</text>
            `;
          }

          // Active Step Badge
          if (isCurrent) {
            svg += `
              <g class="flow-active-badge" transform="translate(${n.cx}, ${y - 12})">
                <rect x="-50" y="-10" width="100" height="20" rx="10" fill="#f59e0b" filter="url(#flow-shadow)" />
                <text x="0" y="4" text-anchor="middle" fill="#000000" font-size="10" font-weight="900" font-family="system-ui, sans-serif" letter-spacing="0.5">CURRENT STEP</text>
              </g>
            `;
          }

          svg += `</g>`;
        }
        svg += `</g>`;

        svg += `</svg>`;
        return svg;
      }

      function renderVisualFlowchart(ast, activeLine, snap) {
        if (!getVisualAstTree()) return;
        if (!ast || !ast.body || ast.body.length === 0) {
          const isReal = (window.UI && typeof window.UI.getEngine === 'function' && window.UI.getEngine() === 'real');
          getVisualAstTree().innerHTML = `
            <div style="color: var(--text-muted); font-size: 0.88rem; text-align: center; padding: 48px 24px; line-height: 1.6;">
              <div style="margin-bottom: 8px;">${typeof Icons !== 'undefined' ? Icons.get('workflow', 'ui-icon-xl icon-dim') : ''}</div>
              <div style="font-weight: 700; color: var(--text-main); margin-bottom: 4px;">Live Flowchart (ISO 5807 / CBSE Standard)</div>
              <div style="color: var(--text-dim); font-size: 0.8rem; max-width: 320px; margin: 0 auto;">
                ${isReal ? 'Running in CPython 3.14. Flowchart displays structured control flow (loops, if/else, functions, assignments).' : 'Type custom code or pick a preset to visualize its live control flowchart.'}
              </div>
            </div>`;
          return;
        }

        const model = buildFlowchartModel(ast, getCodeInput() ? getCodeInput().value : '');
        const svgHtml = generateFlowchartSvg(model, activeLine);
        getVisualAstTree().innerHTML = svgHtml;

        applyFlowchartZoom();

        // Click to highlight corresponding code line
        getVisualAstTree().querySelectorAll('.flow-node-group').forEach(group => {
          group.addEventListener('click', (e) => {
            e.stopPropagation();
            const lineAttr = group.getAttribute('data-line');
            const targetLine = parseInt(lineAttr, 10);
            if (!isNaN(targetLine) && targetLine > 0) {
              highlightLine(targetLine);
            }
          });
        });

        // Auto-scroll active node into view
        const activeNode = getVisualAstTree().querySelector('.flow-node-group.flow-active');
        if (activeNode) {
          const bbox = activeNode.getBBox ? activeNode.getBBox() : null;
          const nodeTop = bbox ? bbox.y * flowchartZoom : activeNode.offsetTop;
          const nodeHeight = bbox ? bbox.height * flowchartZoom : activeNode.offsetHeight;
          const containerScroll = getVisualAstTree().scrollTop;
          const containerHeight = getVisualAstTree().clientHeight;
          if (nodeTop < containerScroll + 40 || nodeTop + nodeHeight > containerScroll + containerHeight - 40) {
            getVisualAstTree().scrollTo({
              top: Math.max(0, nodeTop - containerHeight / 3),
              behavior: 'smooth'
            });
          }
        }
      }

      function highlightLine(lineNum) {
        const lines = getCodeInput().value.split('\n');
        if (lineNum > 0 && lineNum <= lines.length) {
          editorHighlight.style.display = 'block';
          editorHighlight.style.top = `${(lineNum - 1) * 26 + 8}px`;
          editorGutter.querySelectorAll('.gutter-line').forEach((g, i) => {
            g.classList.toggle('active', i + 1 === lineNum);
          });
        }
      }

  return {
    zoomFlowchart,
    resetFlowchartZoom,
    applyFlowchartZoom,
    centerActiveFlowNode,
    buildFlowchartModel,
    generateFlowchartSvg,
    renderVisualFlowchart,
    highlightLine
  };
})();

if (typeof window !== 'undefined') {
  window.FlowchartEngine = FlowchartEngine;
  window.renderVisualFlowchart = FlowchartEngine.renderVisualFlowchart;
  window.__zoomFlowchart = (delta) => FlowchartEngine.zoomFlowchart(delta);
  window.__resetFlowchartZoom = () => FlowchartEngine.resetFlowchartZoom();
  window.__centerActiveFlowNode = () => FlowchartEngine.centerActiveFlowNode();
}
if (typeof global !== 'undefined') {
  global.FlowchartEngine = FlowchartEngine;
  global.renderVisualFlowchart = FlowchartEngine.renderVisualFlowchart;
  global.__zoomFlowchart = (delta) => FlowchartEngine.zoomFlowchart(delta);
  global.__resetFlowchartZoom = () => FlowchartEngine.resetFlowchartZoom();
  global.__centerActiveFlowNode = () => FlowchartEngine.centerActiveFlowNode();
}
