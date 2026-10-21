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