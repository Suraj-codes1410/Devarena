/**
 * ==============================================================================
 * DEVARENA STUDIO - LIVING INTERACTIVE TEXTBOOK ENGINE (MODULE 22)
 * Full-Width Distraction-Free Chapter Reader with 1-Click Studio Tracing Bridge
 * ==============================================================================
 */
(function(global) {
  'use strict';

  const DevArenaTextbook = {
    activeTopicId: null,
    lastTracedTopic: null,
    isInitialized: false,

    init: function() {
      if (this.isInitialized) return;

      // Cache DOM Elements
      this.navPillTextbook = document.getElementById('nav-pill-textbook');
      this.navPillVisualize = document.getElementById('nav-pill-visualize');
      this.navPillPractice = document.getElementById('nav-pill-practice');
      this.navPillExamtools = document.getElementById('nav-pill-examtools');

      this.viewTextbook = document.getElementById('view-textbook');
      this.workspaceTop = document.getElementById('workspace-top');
      this.workspaceBottom = document.getElementById('workspace-bottom');
      this.splitterH = document.getElementById('splitter-h');

      this.textbookSearch = document.getElementById('textbook-search');
      this.textbookNavTree = document.getElementById('textbook-nav-tree');
      this.textbookCanvas = document.getElementById('textbook-canvas');

      this.btnReturnTextbook = document.getElementById('btn-return-textbook');
      this.btnReturnTextbookLabel = document.getElementById('btn-return-textbook-label');

      if (!this.viewTextbook || !this.textbookNavTree || !this.textbookCanvas) {
        console.warn('Textbook DOM containers not found.');
        return;
      }

      this.bindNavPills();
      this.bindSearch();
      this.bindReturnButton();
      this.renderSidebar();

      // Open default topic (Flow of Control: For Loops & range)
      this.selectTopic('for-loops-and-range');

      this.isInitialized = true;
    },

    bindNavPills: function() {
      if (this.navPillTextbook) {
        this.navPillTextbook.addEventListener('click', () => {
          this.showTextbookView();
        });
      }

      // Hide textbook view when switching back to studio modes
      const studioPills = [this.navPillVisualize, this.navPillPractice, this.navPillExamtools];
      studioPills.forEach(pill => {
        if (!pill) return;
        pill.addEventListener('click', () => {
          this.hideTextbookView();
        });
      });
    },

    showTextbookView: function() {
      if (!this.viewTextbook) return;

      this.viewTextbook.style.display = 'flex';
      if (this.workspaceTop) this.workspaceTop.style.display = 'none';
      if (this.workspaceBottom) this.workspaceBottom.style.display = 'none';
      if (this.splitterH) this.splitterH.style.display = 'none';

      // Update Header Nav active states
      [this.navPillTextbook, this.navPillVisualize, this.navPillPractice, this.navPillExamtools].forEach(p => {
        if (p) p.classList.remove('active');
      });
      if (this.navPillTextbook) this.navPillTextbook.classList.add('active');
    },

    hideTextbookView: function() {
      if (!this.viewTextbook) return;

      this.viewTextbook.style.display = 'none';
      if (this.workspaceTop) this.workspaceTop.style.display = 'flex';
      if (this.workspaceBottom) this.workspaceBottom.style.display = 'flex';
      if (this.splitterH) this.splitterH.style.display = 'flex';

      if (this.navPillTextbook) this.navPillTextbook.classList.remove('active');
    },

    bindSearch: function() {
      if (!this.textbookSearch) return;

      this.textbookSearch.addEventListener('input', (e) => {
        const query = e.target.value.trim().toLowerCase();
        this.renderSidebar(query);
      });
    },

    bindReturnButton: function() {
      if (!this.btnReturnTextbook) return;

      this.btnReturnTextbook.addEventListener('click', () => {
        this.showTextbookView();
        if (this.lastTracedTopic) {
          this.selectTopic(this.lastTracedTopic.id);
        }
      });
    },

    renderSidebar: function(filterQuery = '') {
      if (!this.textbookNavTree || typeof TextbookData === 'undefined') return;

      let html = '';
      const chapters = TextbookData.chapters || [];

      chapters.forEach(ch => {
        const matchingTopics = filterQuery
          ? ch.topics.filter(t =>
              t.title.toLowerCase().includes(filterQuery) ||
              t.definition.toLowerCase().includes(filterQuery) ||
              t.badge.toLowerCase().includes(filterQuery)
            )
          : ch.topics;

        if (matchingTopics.length === 0) return;

        html += `
          <div class="textbook-chapter-group">
            <div class="textbook-chapter-heading">
              <span>${this.escapeHtml(ch.num)}: ${this.escapeHtml(ch.title)}</span>
              <span style="font-size: 0.65rem; color: var(--text-dim);">${matchingTopics.length}</span>
            </div>`;

        matchingTopics.forEach(t => {
          const isActive = t.id === this.activeTopicId;
          html += `
            <button class="textbook-topic-btn ${isActive ? 'active' : ''}" data-topic-id="${t.id}" title="${this.escapeHtml(t.title)}">
              <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 200px;">
                ${this.escapeHtml(t.title)}
              </span>
              <span class="textbook-topic-pill">${this.escapeHtml(t.badge)}</span>
            </button>`;
        });

        html += `</div>`;
      });

      if (!html) {
        html = `<div style="color: var(--text-muted); font-size: 0.82rem; text-align: center; padding: 24px 12px; font-style: italic;">No topics found matching "${this.escapeHtml(filterQuery)}".</div>`;
      }

      this.textbookNavTree.innerHTML = html;

      // Attach click events
      this.textbookNavTree.querySelectorAll('.textbook-topic-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const topicId = btn.getAttribute('data-topic-id');
          this.selectTopic(topicId);
        });
      });
    },

    selectTopic: function(topicId) {
      if (typeof TextbookData === 'undefined') return;

      const topic = TextbookData.getTopic(topicId);
      if (!topic) return;

      this.activeTopicId = topicId;

      // Update sidebar active buttons
      if (this.textbookNavTree) {
        this.textbookNavTree.querySelectorAll('.textbook-topic-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-topic-id') === topicId);
        });
      }

      this.renderTopicCanvas(topic);
    },

    renderTopicCanvas: function(topic) {
      if (!this.textbookCanvas) return;

      const isTeacher = (localStorage.getItem('devarena_user_role') || '').toLowerCase() === 'teacher';

      let rulesHtml = '';
      if (topic.rules && topic.rules.length > 0) {
        rulesHtml = `
          <div class="textbook-section-card">
            <div class="textbook-card-title">
              <svg class="ui-icon icon-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              <span>Rules, Syntax &amp; Execution Mechanics</span>
            </div>
            <ul class="textbook-rules-list">
              ${topic.rules.map(r => `<li>${this.escapeHtml(r)}</li>`).join('')}
            </ul>
          </div>`;
      }

      let trapsHtml = '';
      if (topic.examTraps && topic.examTraps.length > 0) {
        trapsHtml = `
          <div class="textbook-trap-card">
            <div class="textbook-trap-title">
              <svg class="ui-icon ui-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span>CBSE Board Exam Watch-Outs &amp; Common Trap Points</span>
            </div>
            <ul class="textbook-trap-list">
              ${topic.examTraps.map(tr => `<li>${this.escapeHtml(tr)}</li>`).join('')}
            </ul>
          </div>`;
      }

      let teacherPromptHtml = '';
      if (isTeacher) {
        teacherPromptHtml = `
          <div class="textbook-section-card" style="border-left: 4px solid var(--accent-purple, #a78bfa); background: rgba(167, 139, 250, 0.08);">
            <div class="textbook-card-title" style="color: var(--accent-purple, #a78bfa);">
              <svg class="ui-icon icon-purple" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
              <span>Teacher Classroom Smartboard Prompt &amp; Marking Advice</span>
            </div>
            <div style="font-size: 0.88rem; line-height: 1.55; color: var(--text-main);">
              <strong>Classroom Prompt:</strong> Ask the class: <em>"What will be the output before we click Play in the Visualizer?"</em><br>
              <strong>CBSE Marking Guidance:</strong> ${this.escapeHtml(topic.markingCriteria || 'Award 1 mark for correct boundary check; 1 mark for exact terminal output.')}
            </div>
          </div>`;
      }

      let codeCardHtml = '';
      if (topic.codeExample) {
        codeCardHtml = `
          <div class="textbook-code-card">
            <div class="textbook-code-header">
              <span class="textbook-code-title">
                <svg class="ui-icon icon-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                ${this.escapeHtml(topic.codeExample.title)}
              </span>
              <button class="btn-trace-bridge" id="btn-trace-example" data-code="${this.escapeHtml(topic.codeExample.code)}" data-preset="${topic.codeExample.presetKey || 'custom'}">
                <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 19 12 6 20 6 4" fill="currentColor"/></svg>
                <span>Open &amp; Trace in Studio</span>
              </button>
            </div>
            <pre class="textbook-code-pre"><code>${this.escapeHtml(topic.codeExample.code)}</code></pre>
            <div class="textbook-code-explanation">
              <strong>Execution Note:</strong> ${this.escapeHtml(topic.codeExample.explanation)}
            </div>
          </div>`;
      }

      let practiceHtml = '';
      if (topic.practiceQuestion) {
        practiceHtml = `
          <div class="textbook-section-card">
            <div class="textbook-card-title">
              <svg class="ui-icon icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
              <span>CBSE Board Exam Practice Question (${this.escapeHtml(topic.practiceQuestion.marks)})</span>
            </div>
            <div style="font-size: 0.92rem; line-height: 1.55; color: var(--text-main); font-family: var(--font-mono); background: var(--bg-surface-raised); padding: 12px 16px; border-radius: var(--radius-sm); white-space: pre-wrap;">${this.escapeHtml(topic.practiceQuestion.q)}</div>
            <div style="margin-top: 10px;">
              <button id="btn-toggle-ans" class="btn btn-sm btn-ghost" style="border: 1px solid var(--border-color); font-size: 0.78rem;">
                Show Official CBSE Answer &amp; Marking Scheme
              </button>
              <div id="practice-ans-box" style="display: none; margin-top: 10px; font-size: 0.88rem; line-height: 1.55; color: var(--accent-green); background: var(--bg-code); padding: 12px 16px; border-radius: var(--radius-sm); border-left: 3px solid var(--accent-green); white-space: pre-wrap;">${this.escapeHtml(topic.practiceQuestion.ans)}</div>
            </div>
          </div>`;
      }

      this.textbookCanvas.innerHTML = `
        <div class="textbook-topic-header">
          <div class="textbook-breadcrumbs">
            <span>${this.escapeHtml(topic.chapterNum)}</span>
            <span>&rsaquo;</span>
            <span>${this.escapeHtml(topic.chapterTitle)}</span>
          </div>
          <h1 class="textbook-topic-main-title">${this.escapeHtml(topic.title)}</h1>
          <div class="textbook-topic-meta-row">
            <span class="textbook-topic-pill" style="font-size: 0.75rem; padding: 3px 8px;">${this.escapeHtml(topic.badge)}</span>
            <span style="font-size: 0.78rem; color: var(--text-dim); font-family: var(--font-mono);">${this.escapeHtml(topic.ncertRef)}</span>
          </div>
        </div>

        ${teacherPromptHtml}

        <!-- 1. Formal Definition Card -->
        <div class="textbook-section-card">
          <div class="textbook-card-title">
            <svg class="ui-icon icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            <span>Official NCERT Definition &amp; Core Concept</span>
          </div>
          <div class="textbook-def-text">${this.escapeHtml(topic.definition)}</div>
        </div>

        <!-- 2. Syntax Blueprint Card -->
        <div class="textbook-section-card">
          <div class="textbook-card-title">
            <svg class="ui-icon icon-emerald" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            <span>Syntax Blueprint &amp; Grammar Template</span>
          </div>
          <pre class="textbook-syntax-pre"><code>${this.escapeHtml(topic.syntax)}</code></pre>
        </div>

        ${rulesHtml}
        ${trapsHtml}
        ${codeCardHtml}
        ${practiceHtml}
      `;

      // Bind Trace Bridge Button
      const traceBtn = document.getElementById('btn-trace-example');
      if (traceBtn && topic.codeExample) {
        traceBtn.addEventListener('click', () => {
          this.openInStudio(topic.codeExample.code, topic.title, topic.codeExample.presetKey);
        });
      }

      // Bind Practice Answer Toggle
      const ansBtn = document.getElementById('btn-toggle-ans');
      const ansBox = document.getElementById('practice-ans-box');
      if (ansBtn && ansBox) {
        ansBtn.addEventListener('click', () => {
          const isHidden = ansBox.style.display === 'none';
          ansBox.style.display = isHidden ? 'block' : 'none';
          ansBtn.textContent = isHidden ? 'Hide Answer' : 'Show Official CBSE Answer & Marking Scheme';
        });
      }

      // Scroll canvas to top
      this.textbookCanvas.scrollTop = 0;
    },

    openInStudio: function(code, title, presetKey = 'custom') {
      const topic = TextbookData.getTopic(this.activeTopicId);
      this.lastTracedTopic = topic;

      // 1. Switch back to studio visualizer view
      this.hideTextbookView();

      if (this.navPillVisualize) {
        this.navPillVisualize.click();
      }

      // 2. Populate Code Input
      const codeInput = document.getElementById('code-input');
      if (codeInput) {
        codeInput.value = code;
        if (typeof window.updateGutter === 'function') {
          window.updateGutter();
        }
      }

      // 3. Update preset selector
      const presetSelect = document.getElementById('preset-select');
      if (presetSelect && presetKey) {
        presetSelect.value = presetKey;
      }
      const loadedTag = document.getElementById('editor-loaded-tag');
      if (loadedTag) {
        loadedTag.style.display = 'inline-flex';
        loadedTag.textContent = `Theory: ${title}`;
      }

      // 4. Show Return to Theory button in editor header
      if (this.btnReturnTextbook && this.btnReturnTextbookLabel) {
        this.btnReturnTextbook.style.display = 'inline-flex';
        this.btnReturnTextbookLabel.textContent = `Return to Theory: ${title}`;
      }

      // 5. Trigger Run & Trace immediately so user sees live dry run
      const btnRun = document.getElementById('btn-run');
      if (btnRun) {
        setTimeout(() => {
          btnRun.click();
        }, 50);
      }
    },

    escapeHtml: function(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  };

  // Auto-init on DOMContentLoaded or immediate if document already loaded
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => DevArenaTextbook.init());
    } else {
      setTimeout(() => DevArenaTextbook.init(), 0);
    }
  }

  // Export to global scope
  global.DevArenaTextbook = DevArenaTextbook;

})(typeof window !== 'undefined' ? window : this);
