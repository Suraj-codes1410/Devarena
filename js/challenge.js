/* ==========================================================================
       MODULE 7: CBSE PREDICTOR CHALLENGE (UNIQUE SHOCK-AND-AWE FEATURE)
       ========================================================================== */
    const ChallengeEngine = (function() {
      const modal = document.getElementById('modal-challenge');
      const questionBox = document.getElementById('challenge-question');
      const optionsBox = document.getElementById('challenge-options');
      const feedbackBox = document.getElementById('challenge-feedback');
      const btnNextStep = document.getElementById('btn-challenge-next');

      function buildUniqueOptions(correctAnswer, rawDistractors = []) {
        const normCorrect = String(correctAnswer !== undefined && correctAnswer !== null ? correctAnswer : '').trim();
        const seen = new Set();
        if (normCorrect.length > 0) seen.add(normCorrect);

        const options = [{ text: normCorrect, isCorrect: true }];

        for (const cand of rawDistractors) {
          if (cand === undefined || cand === null) continue;
          const str = String(cand).trim();
          if (!str || seen.has(str)) continue;
          seen.add(str);
          options.push({ text: str, isCorrect: false });
          if (options.length === 4) break;
        }

        const emergencyPool = ['None', '0', '1', '-1', '2', 'True', 'False', '""', '[]', '{}', 'Error: Undefined'];
        for (const fallback of emergencyPool) {
          if (options.length >= 4) break;
          const str = String(fallback).trim();
          if (!seen.has(str)) {
            seen.add(str);
            options.push({ text: str, isCorrect: false });
          }
        }

        for (let i = options.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [options[i], options[j]] = [options[j], options[i]];
        }

        return options;
      }

      function generateQuestion() {
        const curSnap = UI.getCurrentSnapshot();
        const allSnaps = UI.getAllSnapshots();
        if (!curSnap || allSnaps.length === 0) {
          questionBox.innerHTML = "Please run a program first to generate exam challenge questions!";
          optionsBox.innerHTML = '';
          return;
        }

        const targetSnap = curSnap;
        const stmt = (targetSnap.stmt || '').trim();
        const changedVar = targetSnap.changed && targetSnap.changed.length > 0 ? targetSnap.changed[0] : null;

        let questionHtml = '';
        let correctAnswer = '';
        let rawDistractors = [];

        if (changedVar && targetSnap.vars[changedVar]) {
          const valObj = targetSnap.vars[changedVar];
          correctAnswer = String(valObj.display);

          questionHtml = `
            <strong>CBSE Class 11/12 Exam Question (2 Marks):</strong><br>
            What is the exact value stored in variable <code>${changedVar}</code> at Line ${targetSnap.line}?<br>
            <div style="margin-top: 8px; color: var(--accent-blue);">Statement: <code>${targetSnap.stmt}</code></div>
          `;

          if (valObj.type === 'int' || valObj.type === 'float') {
            const num = Number(valObj.value);
            if (isNaN(num)) {
              rawDistractors = ['0', '1', '2', '-1'];
            } else if (valObj.type === 'float') {
              rawDistractors = [
                String((num + 1.0).toFixed(1)),
                String((num - 1.0).toFixed(1)),
                String((num * 2.0).toFixed(1)),
                String((num + 0.5).toFixed(1)),
                String(Math.abs(num - 2.0).toFixed(1))
              ];
            } else {
              rawDistractors = [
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
            rawDistractors = ['None', `"${sVal} "`, `"${sVal.toUpperCase()}"`, `len = ${sVal.length}`, '""'];
          } else if (valObj.type === 'list') {
            const arr = Array.isArray(valObj.value) ? valObj.value : [];
            rawDistractors = ['None', '[]', `len = ${arr.length}`, `[${arr.slice(0, 1).join(', ')}]`];
          } else {
            rawDistractors = ["'None'", "SyntaxError", "0", "1", "True", "False"];
          }
        } else if (targetSnap.event === 'print' || stmt.startsWith('print')) {
          correctAnswer = targetSnap.output && targetSnap.output.length > 0 ? targetSnap.output[targetSnap.output.length - 1] : '';
          questionHtml = `
            <strong>CBSE Board Exam Output Prediction (3 Marks):</strong><br>
            What exact text was printed to the screen on line ${targetSnap.line}?<br>
            <div style="margin-top: 8px; color: var(--accent-blue);">Statement: <code>${targetSnap.stmt}</code></div>
          `;
          rawDistractors = ["None", `'${correctAnswer}'`, `${correctAnswer}\\n`, "<No output printed>", "Error: Undefined"];
        } else if (stmt.startsWith('if') || stmt.startsWith('elif') || stmt.startsWith('while') || targetSnap.condition) {
          let isCondTrue = true;
          if (targetSnap.condition && typeof targetSnap.condition.result === 'boolean') {
            isCondTrue = targetSnap.condition.result;
          } else if (targetSnap.story && /condition.*false/i.test(targetSnap.story)) {
            isCondTrue = false;
          }
          correctAnswer = isCondTrue ? "True" : "False";
          questionHtml = `
            <strong>CBSE Question:</strong><br>
            Does condition <code>${targetSnap.stmt}</code> evaluate to True or False?
          `;
          rawDistractors = [isCondTrue ? "False" : "True", "SyntaxError", "None", "Raises TypeError"];
        } else {
          correctAnswer = "Progresses to next line";
          questionHtml = `
            <strong>CBSE Execution Question:</strong><br>
            What occurs upon execution of <code>${targetSnap.stmt}</code> at Line ${targetSnap.line}?
          `;
          rawDistractors = ["Jumps to loop start", "Terminates program", "Raises NameError"];
        }

        const options = buildUniqueOptions(correctAnswer, rawDistractors);

        questionBox.innerHTML = questionHtml;
        feedbackBox.style.display = 'none';
        btnNextStep.style.display = 'none';

        optionsBox.innerHTML = options.map((opt, i) => `
          <button class="quiz-opt-btn" data-correct="${opt.isCorrect}">
            <strong>${String.fromCharCode(65 + i)})</strong> ${opt.text}
          </button>
        `).join('');

        optionsBox.querySelectorAll('.quiz-opt-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const isCorrect = btn.getAttribute('data-correct') === 'true';
            optionsBox.querySelectorAll('.quiz-opt-btn').forEach(b => {
              b.disabled = true;
              if (b.getAttribute('data-correct') === 'true') b.classList.add('correct');
            });

            if (isCorrect) {
              btn.classList.add('correct');
              feedbackBox.style.display = 'block';
              feedbackBox.style.background = 'rgba(52, 211, 153, 0.15)';
              feedbackBox.style.border = '1px solid var(--accent-green)';
              feedbackBox.style.color = 'var(--accent-green)';
              feedbackBox.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('checkCircle', 'ui-icon-xs icon-emerald') : ''} <strong>Full 2 Marks!</strong> Your dry-run mental trace matched Python execution perfectly!`;
            } else {
              btn.classList.add('wrong');
              feedbackBox.style.display = 'block';
              feedbackBox.style.background = 'rgba(244, 63, 94, 0.15)';
              feedbackBox.style.border = '1px solid var(--accent-rose)';
              feedbackBox.style.color = 'var(--accent-rose)';
              feedbackBox.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('alertCircle', 'ui-icon-xs icon-rose') : ''} <strong>Common Board Exam Trap!</strong> The actual value is <code>${correctAnswer}</code>. Review the trace table!`;
            }
            btnNextStep.style.display = 'inline-block';
          });
        });
      }

      return {
        init() {
          const btnOpen = document.getElementById('btn-open-challenge');
          const btnClose = document.getElementById('btn-close-challenge');

          btnOpen.addEventListener('click', () => {
            generateQuestion();
            modal.classList.add('show');
          });

          btnClose.addEventListener('click', () => {
            modal.classList.remove('show');
          });

          btnNextStep.addEventListener('click', () => {
            modal.classList.remove('show');
          });
        }
      };
    })();

if (typeof window !== 'undefined') {
  window.ChallengeEngine = ChallengeEngine;
}
if (typeof global !== 'undefined') {
  global.ChallengeEngine = ChallengeEngine;
}
