/* ==========================================================================
       MODULE 7: CBSE PREDICTOR CHALLENGE (UNIQUE SHOCK-AND-AWE FEATURE)
       ========================================================================== */
    const ChallengeEngine = (function() {
      const modal = document.getElementById('modal-challenge');
      const questionBox = document.getElementById('challenge-question');
      const optionsBox = document.getElementById('challenge-options');
      const feedbackBox = document.getElementById('challenge-feedback');
      const btnNextStep = document.getElementById('btn-challenge-next');

      function generateQuestion() {
        const curSnap = UI.getCurrentSnapshot();
        const allSnaps = UI.getAllSnapshots();
        if (!curSnap || allSnaps.length === 0) {
          questionBox.innerHTML = "Please run a program first to generate exam challenge questions!";
          optionsBox.innerHTML = '';
          return;
        }

        const targetSnap = curSnap;
        const changedVar = targetSnap.changed && targetSnap.changed.length > 0 ? targetSnap.changed[0] : null;

        let questionHtml = '';
        let correctAnswer = '';
        let distractor1 = '';
        let distractor2 = '';
        let distractor3 = '';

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
            distractor1 = String(num + 1);
            distractor2 = String(Math.max(0, num - 1));
            distractor3 = String(num * 2);
          } else {
            distractor1 = "'None'";
            distractor2 = "SyntaxError";
            distractor3 = "0";
          }
        } else if (targetSnap.output && targetSnap.output.length > 0) {
          correctAnswer = targetSnap.output[targetSnap.output.length - 1];
          questionHtml = `
            <strong>CBSE Board Exam Output Prediction (3 Marks):</strong><br>
            What exact text was printed to the screen on line ${targetSnap.line}?<br>
            <div style="margin-top: 8px; color: var(--accent-blue);">Statement: <code>${targetSnap.stmt}</code></div>
          `;
          distractor1 = "None";
          distractor2 = "Inner loop: j = 1";
          distractor3 = "Error: Undefined";
        } else {
          correctAnswer = "True";
          questionHtml = `
            <strong>CBSE Question:</strong><br>
            Does condition <code>${targetSnap.stmt}</code> evaluate to True or False?
          `;
          distractor1 = "False";
          distractor2 = "SyntaxError";
          distractor3 = "None";
        }

        const options = [
          { text: correctAnswer, isCorrect: true },
          { text: distractor1, isCorrect: false },
          { text: distractor2, isCorrect: false },
          { text: distractor3, isCorrect: false }
        ].sort(() => Math.random() - 0.5);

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
