/**
 * CBSE PREVIOUS YEAR QUESTIONS (PYQS) REGISTRY & VIEWER
 * Provides direct access to official CBSE Class 12 Computer Science (083)
 * and Informatics Practices (065) question papers with complete marking schemes.
 */
(function() {
  'use strict';

  const CBSE_PAPERS = [
    // ================= COMPUTER SCIENCE (083) =================
    {
      id: 'cs-2026-set4',
      subject: 'cs',
      subjectName: 'Computer Science (083)',
      year: '2026 Set-4',
      yearBadge: '2026',
      title: 'CBSE Class 12 Computer Science 2026 (Set 4)',
      code: '91',
      file: 'pyqs/class12set42026Pyqs.pdf',
      totalPages: 59,
      qpStartPage: 1,
      msStartPage: 33,
      description: 'Official 2026 Set-4 Board Question Paper (Pages 1–32) and complete official CBSE Marking Scheme with step-by-step scoring solutions (Pages 33–59).'
    },
    {
      id: 'cs-2025-set4',
      subject: 'cs',
      subjectName: 'Computer Science (083)',
      year: '2025 Set-4',
      yearBadge: '2025',
      title: 'CBSE Class 12 Computer Science 2025 (Set 4)',
      code: '91',
      file: 'pyqs/class12set4PYQS2025.pdf',
      totalPages: 59,
      qpStartPage: 1,
      msStartPage: 33,
      description: 'Official 2025 Set-4 Board Question Paper (Pages 1–32) with complete official Examiner Marking Scheme & answer keys (Pages 33–59).'
    },
    {
      id: 'cs-2024-main',
      subject: 'cs',
      subjectName: 'Computer Science (083)',
      year: '2024 Board',
      yearBadge: '2024',
      title: 'CBSE Class 12 Computer Science 2024 (Official Board)',
      code: '91',
      file: 'pyqs/class12PYQScs2024.pdf',
      totalPages: 42,
      qpStartPage: 1,
      msStartPage: 17,
      description: 'Official 2024 Board Question Paper (Pages 1–16) with comprehensive CBSE Marking Scheme and model solutions (Pages 17–42).'
    },
    {
      id: 'cs-2023-main',
      subject: 'cs',
      subjectName: 'Computer Science (083)',
      year: '2023 Board',
      yearBadge: '2023',
      title: 'CBSE Class 12 Computer Science 2023 (Official Board)',
      code: '91',
      file: 'pyqs/class12PYQsCS2023.pdf',
      totalPages: 53,
      qpStartPage: 1,
      msStartPage: 17,
      description: 'Official 2023 Board Question Paper (Pages 1–16) with full CBSE Marking Scheme and answer guidelines (Pages 17–53).'
    },
    {
      id: 'cs-2022-main',
      subject: 'cs',
      subjectName: 'Computer Science (083)',
      year: '2022 Board',
      yearBadge: '2022',
      title: 'CBSE Class 12 Computer Science 2022 (Term 1 & Term 2)',
      code: '91',
      file: 'pyqs/class12Pyqs2022CS.pdf',
      totalPages: 27,
      qpStartPage: 1,
      msStartPage: 13,
      description: '2022 Board Question Paper (Pages 1–12) with official CBSE Marking Scheme (Pages 13–27).'
    },
    {
      id: 'cs-2026-comprehensive',
      subject: 'cs',
      subjectName: 'Computer Science (083)',
      year: '2026 Special (83p)',
      yearBadge: '2026 Bilingual',
      title: 'CBSE Class 12 CS 2026 (Code 91/7 Set 4 - Complete Bilingual Edition)',
      code: '91/7 Set 4',
      file: 'pyqs/class12CSPyqs.pdf',
      totalPages: 83,
      qpStartPage: 1,
      msStartPage: 48,
      description: 'Full Bilingual Hindi-English 37-Question Paper (Pages 1–47) plus exhaustive 36-page Confidential Examiner Spot Evaluation Marking Scheme (Pages 48–83).'
    },

    // ================= INFORMATICS PRACTICES (065) =================
    {
      id: 'ip-2026-set4',
      subject: 'ip',
      subjectName: 'Informatics Practices (065)',
      year: '2026 Set-4',
      yearBadge: '2026',
      title: 'CBSE Class 12 Informatics Practices 2026 (Set 4)',
      code: '90',
      file: 'pyqs/class12IP2026.pdf',
      totalPages: 54,
      qpStartPage: 1,
      msStartPage: 33,
      description: 'Complete 2026 IP Question Paper (Pages 1–32) and official CBSE Marking Scheme with step-by-step scoring solutions (Pages 33–54).'
    },
    {
      id: 'ip-2025-main',
      subject: 'ip',
      subjectName: 'Informatics Practices (065)',
      year: '2025 Board',
      yearBadge: '2025',
      title: 'CBSE Class 12 Informatics Practices 2025 (Official Board)',
      code: '90',
      file: 'pyqs/class12IP2025.pdf',
      totalPages: 56,
      qpStartPage: 1,
      msStartPage: 33,
      description: 'Official 2025 IP Board Question Paper (Pages 1–32) with complete official Examiner Marking Scheme & answer keys (Pages 33–56).'
    },
    {
      id: 'ip-2024-main',
      subject: 'ip',
      subjectName: 'Informatics Practices (065)',
      year: '2024 Board',
      yearBadge: '2024',
      title: 'CBSE Class 12 Informatics Practices 2024 (Official Board)',
      code: '90',
      file: 'pyqs/class12pyqsIP2024.pdf',
      totalPages: 39,
      qpStartPage: 1,
      msStartPage: 17,
      description: 'Official 2024 IP Board Question Paper (Pages 1–16) with comprehensive CBSE Marking Scheme and model solutions (Pages 17–39).'
    },
    {
      id: 'ip-2023-main',
      subject: 'ip',
      subjectName: 'Informatics Practices (065)',
      year: '2023 Board',
      yearBadge: '2023',
      title: 'CBSE Class 12 Informatics Practices 2023 (Official Board)',
      code: '90',
      file: 'pyqs/class12IP2023.pdf',
      totalPages: 36,
      qpStartPage: 1,
      msStartPage: 14,
      description: 'Official 2023 IP Board Question Paper (Pages 1–13) with full CBSE Marking Scheme and answer guidelines (Pages 14–36).'
    }
  ];

  let currentSubject = 'cs';
  let currentPaperId = 'cs-2026-set4';

  function initPYQViewer() {
    renderPYQControls();
    loadPaper(currentPaperId, 1);
  }

  function renderPYQControls() {
    const streamContainer = document.getElementById('pyq-stream-filters');
    const papersContainer = document.getElementById('pyq-papers-chips');
    if (!streamContainer || !papersContainer) return;

    // Filter papers by current subject
    const filteredPapers = CBSE_PAPERS.filter(p => p.subject === currentSubject);

    // Render Paper Chips
    papersContainer.innerHTML = filteredPapers.map(paper => {
      const activeClass = paper.id === currentPaperId ? 'active' : '';
      return `
        <button class="pyq-paper-chip ${activeClass}" data-id="${paper.id}">
          <span class="paper-chip-year">${paper.year}</span>
          <span class="paper-chip-meta">${paper.totalPages}p</span>
        </button>
      `;
    }).join('');

    // Attach click listeners to paper chips
    papersContainer.querySelectorAll('.pyq-paper-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const paperId = btn.getAttribute('data-id');
        papersContainer.querySelectorAll('.pyq-paper-chip').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentPaperId = paperId;
        loadPaper(paperId, 1);
      });
    });
  }

  function loadPaper(paperId, targetPage) {
    const paper = CBSE_PAPERS.find(p => p.id === paperId) || CBSE_PAPERS[0];
    currentPaperId = paper.id;

    // Update header info
    const titleEl = document.getElementById('pyq-active-title');
    const badgeEl = document.getElementById('pyq-active-badge');
    const descEl = document.getElementById('pyq-active-desc');
    const qpBtn = document.getElementById('pyq-btn-jump-qp');
    const msBtn = document.getElementById('pyq-btn-jump-ms');
    const dlBtn = document.getElementById('pyq-btn-download');
    const openBtn = document.getElementById('pyq-btn-open-tab');
    const frame = document.getElementById('pyq-pdf-viewer');

    if (titleEl) titleEl.textContent = paper.title;
    if (badgeEl) badgeEl.textContent = `Q.P. Code: ${paper.code} | ${paper.totalPages} Pages`;
    if (descEl) descEl.textContent = paper.description;

    const pageNum = targetPage || 1;
    const pdfUrl = `${paper.file}#page=${pageNum}`;

    if (frame) {
      frame.src = pdfUrl;
    }

    if (qpBtn) {
      qpBtn.onclick = () => {
        if (frame) frame.src = `${paper.file}#page=${paper.qpStartPage}`;
      };
      qpBtn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('fileText', 'ui-icon-xs') : ''} Question Paper (p. ${paper.qpStartPage})`;
    }

    if (msBtn) {
      msBtn.onclick = () => {
        if (frame) frame.src = `${paper.file}#page=${paper.msStartPage}`;
      };
      msBtn.innerHTML = `${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs') : ''} Marking Scheme &amp; Answers (p. ${paper.msStartPage})`;
    }

    if (dlBtn) {
      dlBtn.href = paper.file;
      dlBtn.setAttribute('download', paper.file.split('/').pop());
    }

    if (openBtn) {
      openBtn.href = `${paper.file}#page=${pageNum}`;
      openBtn.target = '_blank';
    }
  }

  function setSubject(subj) {
    currentSubject = subj;
    const firstPaper = CBSE_PAPERS.find(p => p.subject === subj);
    if (firstPaper) {
      currentPaperId = firstPaper.id;
    }
    renderPYQControls();
    loadPaper(currentPaperId, 1);
  }

  // Export module to window
  if (typeof window !== 'undefined') {
    window.CBSE_PAPERS = CBSE_PAPERS;
    window.PyqViewer = {
      init: initPYQViewer,
      setSubject: setSubject,
      loadPaper: loadPaper,
      get currentPaper() {
        return CBSE_PAPERS.find(p => p.id === currentPaperId);
      }
    };
  }
})();
