/* ==========================================================================
       MODULE 8: CBSE LAB PRACTICAL JOURNAL EXPORTER
       ========================================================================== */
    const LabRecordExporter = (function() {
      const modal = document.getElementById('modal-labsheet');
      const printArea = document.getElementById('labsheet-print-area');

      function generateSheet() {
        const snaps = UI.getAllSnapshots();
        const code = UI.getCode();
        const finalSnap = snaps[snaps.length - 1];
        const outputLines = finalSnap ? finalSnap.output : [];

        let tableRows = '';
        snaps.forEach(s => {
          const varMods = s.changed && s.changed.length > 0
            ? s.changed.map(c => `${c} = ${s.vars[c] ? s.vars[c].display : '?'}`).join(', ')
            : '—';
          tableRows += `
            <tr>
              <td style="border:1px solid #94a3b8; padding:6px;">${s.step}</td>
              <td style="border:1px solid #94a3b8; padding:6px;">${s.line}</td>
              <td style="border:1px solid #94a3b8; padding:6px; font-family:monospace;">${escapeHtml(s.stmt)}</td>
              <td style="border:1px solid #94a3b8; padding:6px; font-family:monospace;">${escapeHtml(varMods)}</td>
              <td style="border:1px solid #94a3b8; padding:6px;">${s.output.length > 0 ? escapeHtml(s.output[s.output.length - 1]) : '—'}</td>
            </tr>
          `;
        });

        printArea.innerHTML = `
          <div style="text-align: center; border-bottom: 2px solid #38bdf8; padding-bottom: 8px; margin-bottom: 12px;">
            <h2 style="margin: 0; font-size: 1.3rem;">CENTRAL BOARD OF SECONDARY EDUCATION</h2>
            <div style="font-weight: 700;">Computer Science (083) / Informatics Practices (065) Practical Record</div>
          </div>

          <div style="margin-bottom: 12px;">
            <strong>Experiment Title:</strong> Trace Table &amp; Execution Dry Run of Python Program<br>
            <strong>Aim:</strong> To trace variable mutation, memory allocation, and verify final output of the code.
          </div>

          <div style="margin-bottom: 12px;">
            <strong>1. Source Code:</strong>
            <pre style="background: rgba(0,0,0,0.15); padding: 10px; border-radius: 6px; font-family: monospace; overflow-x: auto; margin-top: 4px;">${escapeHtml(code)}</pre>
          </div>

          <div style="margin-bottom: 12px;">
            <strong>2. Blackboard Trace Table:</strong>
            <table style="width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 0.8rem;">
              <thead>
                <tr style="background: rgba(56, 189, 248, 0.15);">
                  <th style="border: 1px solid #94a3b8; padding: 6px;">Step</th>
                  <th style="border: 1px solid #94a3b8; padding: 6px;">Line</th>
                  <th style="border: 1px solid #94a3b8; padding: 6px;">Statement</th>
                  <th style="border: 1px solid #94a3b8; padding: 6px;">Variables Modified</th>
                  <th style="border: 1px solid #94a3b8; padding: 6px;">Output</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>

          <div style="margin-bottom: 12px;">
            <strong>3. Verified Final Output:</strong>
            <div style="background: rgba(0,0,0,0.15); padding: 8px; border-radius: 6px; font-family: monospace; color: #34d399;">
              ${outputLines.length > 0 ? outputLines.map(l => `&gt; ${escapeHtml(l)}`).join('<br>') : '&gt; (No output produced)'}
            </div>
          </div>

          <div style="border-top: 1px dashed #94a3b8; padding-top: 8px; font-size: 0.8rem; display: flex; justify-content: space-between;">
            <span>Student Signature: ____________</span>
            <span>Teacher's Evaluation Marks: [ &nbsp; / 30 ]</span>
          </div>
        `;
      }

      function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }

      return {
        init() {
          const btnOpen = document.getElementById('btn-open-labsheet');
          const btnClose = document.getElementById('btn-close-labsheet');
          const btnPrint = document.getElementById('btn-print-labsheet');

          btnOpen.addEventListener('click', () => {
            generateSheet();
            modal.classList.add('show');
          });

          btnClose.addEventListener('click', () => {
            modal.classList.remove('show');
          });

          btnPrint.addEventListener('click', () => {
            window.print();
          });
        }
      };
    })();

if (typeof window !== 'undefined') {
  window.LabRecordExporter = LabRecordExporter;
}
if (typeof global !== 'undefined') {
  global.LabRecordExporter = LabRecordExporter;
}
