/**
 * ==============================================================================
 * DEVARENA STUDIO - LIVING INTERACTIVE TEXTBOOK ENGINE (MODULE 22)
 * Full-Width Distraction-Free Chapter Reader with Assessment & Tracing Bridge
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

      this.textbookMasteryCount = document.getElementById('textbook-mastery-count');
      this.textbookMasteryFill = document.getElementById('textbook-mastery-fill');
      this.textbookMasteryScore = document.getElementById('textbook-mastery-score');

      this.btnReturnTextbook = document.getElementById('btn-return-textbook');
      this.btnReturnTextbookLabel = document.getElementById('btn-return-textbook-label');

      if (!this.viewTextbook || !this.textbookNavTree || !this.textbookCanvas) {
        console.warn('Textbook DOM containers not found.');
        return;
      }

      this.bindNavPills();
      this.bindSearch();
      this.bindReturnButton();
      this.updateMasteryDisplay();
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

      this.updateMasteryDisplay();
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

    // ==========================================================================
    // MASTERY & PROGRESS ENGINE
    // ==========================================================================

    getMasteryData: function() {
      try {
        const raw = localStorage.getItem('devarena_textbook_mastery');
        return raw ? JSON.parse(raw) : {};
      } catch (e) {
        return {};
      }
    },

    saveTopicMastery: function(topicId, result) {
      const data = this.getMasteryData();
      data[topicId] = {
        ...result,
        updatedAt: Date.now()
      };
      try {
        localStorage.setItem('devarena_textbook_mastery', JSON.stringify(data));
      } catch (e) {
        console.error('Failed to save mastery data:', e);
      }
      this.updateMasteryDisplay();
      const currentQuery = this.textbookSearch ? this.textbookSearch.value.trim().toLowerCase() : '';
      this.renderSidebar(currentQuery);
    },

    updateMasteryDisplay: function() {
      if (typeof TextbookData === 'undefined') return;

      const mastery = this.getMasteryData();
      let totalTopics = 0;
      let totalMaxMarks = 0;
      let masteredTopics = 0;
      let totalScore = 0;

      const chapters = TextbookData.chapters || [];
      chapters.forEach(ch => {
        ch.topics.forEach(t => {
          totalTopics++;
          const max = (t.practiceQuestion && t.practiceQuestion.maxMarks) || 2;
          totalMaxMarks += max;

          const rec = mastery[t.id];
          if (rec && rec.passed) {
            masteredTopics++;
            totalScore += (rec.score || max);
          }
        });
      });

      const pct = totalTopics > 0 ? Math.round((masteredTopics / totalTopics) * 100) : 0;

      if (this.textbookMasteryCount) {
        this.textbookMasteryCount.textContent = `${masteredTopics} / ${totalTopics} Topics (${pct}%)`;
      }
      if (this.textbookMasteryFill) {
        this.textbookMasteryFill.style.width = `${pct}%`;
      }
      if (this.textbookMasteryScore) {
        this.textbookMasteryScore.textContent = `${totalScore} / ${totalMaxMarks} Marks`;
      }
    },

    // ==========================================================================
    // SIDEBAR NAVIGATION
    // ==========================================================================

    slugifyBadge: function(str) {
      if (!str) return 'default';
      return String(str).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    },

    renderSidebar: function(filterQuery = '') {
      if (!this.textbookNavTree || typeof TextbookData === 'undefined') return;

      const mastery = this.getMasteryData();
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
              <span class="textbook-chapter-title-text">${this.escapeHtml(ch.num)}: ${this.escapeHtml(ch.title)}</span>
              <span class="textbook-chapter-badge">${matchingTopics.length}</span>
            </div>`;

        matchingTopics.forEach(t => {
          const isActive = t.id === this.activeTopicId;
          const isMastered = mastery[t.id] && mastery[t.id].passed;
          const badgeSlug = this.slugifyBadge(t.badge);

          html += `
            <button class="textbook-topic-btn ${isActive ? 'active' : ''} ${isMastered ? 'mastered' : ''}" data-topic-id="${t.id}" title="${this.escapeHtml(t.title)}">
              <span class="textbook-topic-btn-left">
                ${isMastered ? '<span class="textbook-mastery-check" title="Mastered (+marks)">✓</span>' : '<span class="textbook-topic-dot" aria-hidden="true"></span>'}
                <span class="textbook-topic-title-text">${this.escapeHtml(t.title)}</span>
              </span>
              <span class="textbook-topic-pill textbook-pill-${badgeSlug}">${this.escapeHtml(t.badge)}</span>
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

    // ==========================================================================
    // ASSESSMENT GRADING ENGINE
    // ==========================================================================

    normalizeAnswer: function(str) {
      if (!str) return '';
      return String(str)
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .join('\n')
        .trim();
    },

    stripAllWhitespace: function(str) {
      if (!str) return '';
      return String(str).replace(/\s+/g, '').trim().toLowerCase();
    },

    gradeAssessment: function(topic, userInput) {
      const pq = topic.practiceQuestion;
      if (!pq) return { passed: false, score: 0, maxMarks: 0, feedback: 'No assessment registered.' };

      const maxMarks = pq.maxMarks || 2;
      const cleanUser = this.normalizeAnswer(userInput);
      const cleanExpected = this.normalizeAnswer(pq.expectedOutput || '');
      const userStripped = this.stripAllWhitespace(cleanUser);
      const expectedStripped = this.stripAllWhitespace(cleanExpected);

      if (!cleanUser) {
        return {
          passed: false,
          score: 0,
          maxMarks: maxMarks,
          feedback: 'Please type your answer or output prediction before submitting.',
          cleanUser: '',
          cleanExpected: cleanExpected,
          status: 'empty'
        };
      }

      // Check 1: Exact or relaxed whitespace match on expected output
      if (cleanUser === cleanExpected || userStripped === expectedStripped) {
        return {
          passed: true,
          score: maxMarks,
          maxMarks: maxMarks,
          feedback: `🎉 100% Correct! Full marks (+${maxMarks}/${maxMarks}) awarded. Your mental dry-run matches CPython execution perfectly!`,
          cleanUser: cleanUser,
          cleanExpected: cleanExpected,
          status: 'correct'
        };
      }

      // Check 2: Check accepted alternative outputs
      if (pq.acceptedOutputs && Array.isArray(pq.acceptedOutputs)) {
        for (const alt of pq.acceptedOutputs) {
          const cleanAlt = this.normalizeAnswer(alt);
          if (cleanUser === cleanAlt || userStripped === this.stripAllWhitespace(cleanAlt)) {
            return {
              passed: true,
              score: maxMarks,
              maxMarks: maxMarks,
              feedback: `🎉 Correct! Full marks (+${maxMarks}/${maxMarks}) awarded. Your answer matches an accepted CBSE variation!`,
              cleanUser: cleanUser,
              cleanExpected: cleanExpected,
              status: 'correct'
            };
          }
        }
      }

      // Check 3: Error & Conceptual keyword analysis
      if ((pq.type === 'error' || pq.type === 'code') && pq.keywords && Array.isArray(pq.keywords)) {
        let matchedKeywords = 0;
        const lowerInput = cleanUser.toLowerCase();
        for (const kw of pq.keywords) {
          if (lowerInput.includes(kw.toLowerCase())) {
            matchedKeywords++;
          }
        }

        const matchRatio = matchedKeywords / pq.keywords.length;
        if (matchRatio >= 0.5) {
          const awarded = matchRatio >= 0.75 ? maxMarks : Math.max(1, Math.round(maxMarks * matchRatio));
          return {
            passed: true,
            score: awarded,
            maxMarks: maxMarks,
            feedback: `✓ Good Analysis! (+${awarded}/${maxMarks} Marks). You correctly identified key CBSE rubric points: ${pq.keywords.filter(k => lowerInput.includes(k.toLowerCase())).join(', ')}.`,
            cleanUser: cleanUser,
            cleanExpected: cleanExpected,
            status: awarded === maxMarks ? 'correct' : 'partial'
          };
        }
      }

      // If no match: provide constructive diagnostic comparison
      return {
        passed: false,
        score: 0,
        maxMarks: maxMarks,
        feedback: '⚠️ Output differed from expected CBSE result. Compare below and click "Trace Question in Studio" to inspect step-by-step.',
        cleanUser: cleanUser,
        cleanExpected: cleanExpected,
        status: 'retry'
      };
    },

    // ==========================================================================
    // TOPIC CANVAS RENDERING
    // ==========================================================================

    renderTopicCanvas: function(topic) {
      if (!this.textbookCanvas) return;

      const isTeacher = (localStorage.getItem('devarena_user_role') || '').toLowerCase() === 'teacher';
      const mastery = this.getMasteryData();
      const topicMastery = mastery[topic.id] || null;

      let rulesHtml = '';
      if (topic.rules && topic.rules.length > 0) {
        rulesHtml = `
          <div class="textbook-section-card textbook-rules-card">
            <div class="textbook-card-title">
              <svg class="ui-icon icon-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              <span>Rules, Syntax &amp; Execution Mechanics</span>
            </div>
            <ul class="textbook-rules-list">
              ${topic.rules.map((r, i) => `
                <li class="textbook-rule-item">
                  <span class="rule-num">${i + 1}</span>
                  <div class="rule-content">${this.escapeHtml(r)}</div>
                </li>
              `).join('')}
            </ul>
          </div>`;
      }

      let trapsHtml = '';
      if (topic.examTraps && topic.examTraps.length > 0) {
        trapsHtml = `
          <div class="textbook-trap-card">
            <div class="textbook-trap-title">
              <svg class="ui-icon icon-rose" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span>CBSE Board Exam Watch-Outs &amp; Common Trap Points</span>
              <span class="trap-pill">Examiner Traps</span>
            </div>
            <ul class="textbook-trap-list">
              ${topic.examTraps.map(tr => `
                <li class="textbook-trap-item">
                  <span class="trap-bullet" aria-hidden="true">⚠️</span>
                  <div class="trap-content">${this.escapeHtml(tr)}</div>
                </li>
              `).join('')}
            </ul>
          </div>`;
      }

      let teacherPromptHtml = '';
      if (isTeacher) {
        teacherPromptHtml = `
          <div class="textbook-section-card textbook-teacher-prompt-card">
            <div class="textbook-card-title teacher-title">
              <svg class="ui-icon icon-purple" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
              <span>Teacher Smartboard Classroom Coaching &amp; CBSE Advice</span>
              <span class="teacher-role-badge">Teacher Mode</span>
            </div>
            <div class="teacher-prompt-grid">
              <div class="teacher-prompt-item">
                <div class="teacher-prompt-label">💡 Inquiry Question / Classroom Hook</div>
                <div class="teacher-prompt-text">Ask the class: <em>"What will be the output before we click Play in the Visualizer?"</em></div>
              </div>
              <div class="teacher-prompt-item">
                <div class="teacher-prompt-label">📋 CBSE Board Marking Criteria</div>
                <div class="teacher-prompt-text">${this.escapeHtml(topic.markingCriteria || 'Award 1 mark for correct boundary check; 1 mark for exact terminal output.')}</div>
              </div>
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

      // Assessment Card Generation
      let practiceHtml = '';
      if (topic.practiceQuestion) {
        const pq = topic.practiceQuestion;
        const maxMarks = pq.maxMarks || 2;
        let statusBadgeHtml = '<span class="assessment-status-badge assessment-badge-pending">⚪ Not Attempted</span>';

        if (topicMastery && topicMastery.passed) {
          statusBadgeHtml = `<span class="assessment-status-badge assessment-badge-success">✓ Mastered (+${topicMastery.score}/${maxMarks} Marks)</span>`;
        } else if (topicMastery && !topicMastery.passed && topicMastery.userPrediction) {
          statusBadgeHtml = `<span class="assessment-status-badge assessment-badge-retry">⚠️ Review Needed (0/${maxMarks})</span>`;
        }

        let placeholder = 'Type your predicted output line-by-line (e.g. 10\\n7\\n4)...';
        if (pq.type === 'error') {
          placeholder = 'State invalid identifiers or errors and write the corrected code...';
        } else if (pq.type === 'code') {
          placeholder = 'Write or paste your Python code solution here...';
        }

        const savedInput = (topicMastery && topicMastery.userPrediction) || '';

        // Rubric points HTML
        let rubricHtml = '';
        if (pq.rubric && Array.isArray(pq.rubric)) {
          rubricHtml = `
            <div style="margin-top: 10px; font-weight: 700; color: var(--text-main); font-size: 0.82rem;">CBSE Step Marking Rubric:</div>
            <ul class="practice-rubric-list">
              ${pq.rubric.map(rb => `<li>${this.escapeHtml(rb)}</li>`).join('')}
            </ul>`;
        }

        practiceHtml = `
          <div class="textbook-section-card textbook-assessment-card" id="textbook-assessment-card">
            <div class="textbook-assessment-header">
              <div class="textbook-card-title">
                <svg class="ui-icon icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
                <span>CBSE End-of-Topic Assessment (${this.escapeHtml(pq.marks)})</span>
              </div>
              <div id="assessment-status-container">
                ${statusBadgeHtml}
              </div>
            </div>

            <div class="textbook-question-box">${this.escapeHtml(pq.q)}</div>

            <!-- Student Submission Input Area -->
            <div class="textbook-input-group">
              <div class="textbook-input-label-row">
                <span>Your Answer / Prediction:</span>
                <span style="font-size: 0.74rem; color: var(--text-dim); font-family: var(--font-mono);">Press Ctrl+Enter to submit</span>
              </div>
              <textarea id="practice-user-input" class="textbook-practice-input" placeholder="${placeholder}" rows="3" spellcheck="false">${this.escapeHtml(savedInput)}</textarea>
            </div>

            <!-- Action Toolbar -->
            <div class="textbook-practice-actions">
              <button id="btn-grade-answer" class="btn-assess-primary">
                <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>Check Answer &amp; Award Marks</span>
              </button>
              <button id="btn-trace-question" class="btn-assess-bridge">
                <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 19 12 6 20 6 4" fill="currentColor"/></svg>
                <span>Trace Question in Studio</span>
              </button>
              <button id="btn-toggle-hint" class="btn-assess-ghost">
                <svg class="ui-icon ui-icon-xs icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                <span>Hint</span>
              </button>
              <button id="btn-toggle-ans" class="btn-assess-ghost">
                <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <span>Official Solution &amp; Rubric</span>
              </button>
            </div>

            <!-- Dynamic Feedback Banner -->
            <div id="practice-feedback-banner" class="practice-feedback-banner" style="display: none;"></div>

            <!-- Teacher Hint Box (Toggleable) -->
            <div id="practice-hint-box" class="practice-hint-box" style="display: none;">
              <strong>💡 Teacher's Dry-Run Hint:</strong> ${this.escapeHtml(pq.hints || 'Trace variables step-by-step and follow operator precedence.')}
            </div>

            <!-- Official Answer & Rubric Box (Toggleable) -->
            <div id="practice-ans-box" class="practice-ans-box" style="display: none;">
              <div>
                <strong style="color: var(--accent-green);">Official CBSE Model Solution:</strong>
                <pre style="margin-top: 6px; white-space: pre-wrap; font-family: var(--font-mono); font-size: 0.85rem; color: var(--text-main);"><code>${this.escapeHtml(pq.ans)}</code></pre>
              </div>
              ${rubricHtml}
            </div>
          </div>`;
      }

      const badgeSlug = this.slugifyBadge(topic.badge);

      this.textbookCanvas.innerHTML = `
        <div class="textbook-topic-header">
          <div class="textbook-breadcrumbs">
            <span>${this.escapeHtml(topic.chapterNum)}</span>
            <span>&rsaquo;</span>
            <span>${this.escapeHtml(topic.chapterTitle)}</span>
          </div>
          <h1 class="textbook-topic-main-title">${this.escapeHtml(topic.title)}</h1>
          <div class="textbook-topic-meta-row">
            <span class="textbook-topic-pill textbook-pill-${badgeSlug}" style="font-size: 0.72rem; padding: 3px 10px;">${this.escapeHtml(topic.badge)}</span>
            <span class="textbook-meta-tag"><svg class="ui-icon ui-icon-xs icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg> ${this.escapeHtml(topic.ncertRef)}</span>
            <span class="textbook-meta-tag"><svg class="ui-icon ui-icon-xs icon-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> 4 min read</span>
            ${topic.codeExample ? `
              <button class="btn-trace-bridge btn-trace-bridge-sm" id="btn-trace-example-quick" title="Load code into Studio and trace live">
                <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 19 12 6 20 6 4" fill="currentColor"/></svg>
                <span>▶ Open in Studio</span>
              </button>
            ` : ''}
          </div>
        </div>

        ${teacherPromptHtml}

        <!-- 1. Formal Definition Card -->
        <div class="textbook-section-card textbook-def-card">
          <div class="textbook-card-title">
            <svg class="ui-icon icon-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            <span>Official NCERT Definition &amp; Core Concept</span>
            <span class="textbook-card-badge">NCERT Aligned</span>
          </div>
          <div class="textbook-def-text">${this.escapeHtml(topic.definition)}</div>
        </div>

        <!-- 2. Syntax Blueprint Card -->
        <div class="textbook-section-card textbook-terminal-card">
          <div class="terminal-card-header">
            <div class="terminal-dots">
              <span class="dot dot-red"></span>
              <span class="dot dot-yellow"></span>
              <span class="dot dot-green"></span>
              <span class="terminal-title">Python Syntax Blueprint &amp; Grammar Template</span>
            </div>
            <span class="terminal-tag">Formal Grammar</span>
          </div>
          <pre class="textbook-syntax-pre"><code>${this.escapeHtml(topic.syntax)}</code></pre>
        </div>

        ${rulesHtml}
        ${trapsHtml}
        ${codeCardHtml}
        ${practiceHtml}
      `;

      // Bind Theory Trace Bridge Buttons (both main and quick)
      const bindBridge = (btnId) => {
        const btn = document.getElementById(btnId);
        if (btn && topic.codeExample) {
          btn.addEventListener('click', () => {
            this.openInStudio(topic.codeExample.code, topic.title, topic.codeExample.presetKey);
          });
        }
      };
      bindBridge('btn-trace-example');
      bindBridge('btn-trace-example-quick');

      // Bind Assessment Controls
      this.bindAssessmentControls(topic);

      // Scroll canvas to top
      this.textbookCanvas.scrollTop = 0;
    },

    bindAssessmentControls: function(topic) {
      const pq = topic.practiceQuestion;
      if (!pq) return;

      const inputEl = document.getElementById('practice-user-input');
      const gradeBtn = document.getElementById('btn-grade-answer');
      const traceQBtn = document.getElementById('btn-trace-question');
      const hintBtn = document.getElementById('btn-toggle-hint');
      const ansBtn = document.getElementById('btn-toggle-ans');
      const feedbackBanner = document.getElementById('practice-feedback-banner');
      const hintBox = document.getElementById('practice-hint-box');
      const ansBox = document.getElementById('practice-ans-box');
      const statusContainer = document.getElementById('assessment-status-container');

      const executeGrading = () => {
        if (!inputEl) return;
        const userInput = inputEl.value;
        const evaluation = this.gradeAssessment(topic, userInput);

        // Save mastery record
        this.saveTopicMastery(topic.id, {
          score: evaluation.score,
          maxMarks: evaluation.maxMarks,
          passed: evaluation.passed,
          userPrediction: userInput
        });

        // Update status badge
        if (statusContainer) {
          if (evaluation.passed) {
            statusContainer.innerHTML = `<span class="assessment-status-badge assessment-badge-success">✓ Mastered (+${evaluation.score}/${evaluation.maxMarks} Marks)</span>`;
          } else {
            statusContainer.innerHTML = `<span class="assessment-status-badge assessment-badge-retry">⚠️ Review Needed (0/${evaluation.maxMarks})</span>`;
          }
        }

        // Display feedback banner
        if (feedbackBanner) {
          feedbackBanner.style.display = 'block';
          feedbackBanner.className = `practice-feedback-banner ${evaluation.passed ? 'practice-feedback-success' : 'practice-feedback-retry'}`;

          if (evaluation.passed) {
            feedbackBanner.innerHTML = `
              <div style="font-weight: 700; color: var(--accent-green); font-size: 0.95rem;">${evaluation.feedback}</div>
              <div style="font-size: 0.82rem; color: var(--text-muted);">Score recorded in Curriculum Mastery. You can re-trace this anytime to reinforce your mental model.</div>
            `;
          } else {
            feedbackBanner.innerHTML = `
              <div style="font-weight: 700; color: var(--accent-amber); font-size: 0.92rem;">${evaluation.feedback}</div>
              <div class="practice-diff-container">
                <div class="practice-diff-col">
                  <div class="practice-diff-header" style="color: var(--accent-rose);">Your Prediction</div>
                  <div class="practice-diff-box user">${this.escapeHtml(evaluation.cleanUser || '(Empty)')}</div>
                </div>
                <div class="practice-diff-col">
                  <div class="practice-diff-header" style="color: var(--accent-green);">Expected CBSE Output</div>
                  <div class="practice-diff-box expected">${this.escapeHtml(evaluation.cleanExpected)}</div>
                </div>
              </div>
              <div style="margin-top: 6px;">
                <button class="btn-assess-bridge" id="btn-feedback-trace" style="font-size: 0.78rem; padding: 4px 12px;">
                  <svg class="ui-icon ui-icon-xs" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 19 12 6 20 6 4" fill="currentColor"/></svg>
                  <span>Open &amp; Step Through in Studio Visualizer</span>
                </button>
              </div>
            `;

            const feedbackTraceBtn = document.getElementById('btn-feedback-trace');
            if (feedbackTraceBtn) {
              feedbackTraceBtn.addEventListener('click', () => {
                this.openInStudio(pq.runnableCode || pq.code || topic.codeExample.code, `${topic.title} (Assessment)`);
              });
            }
          }
        }
      };

      if (gradeBtn) {
        gradeBtn.addEventListener('click', executeGrading);
      }

      if (inputEl) {
        inputEl.addEventListener('keydown', (e) => {
          if (e.ctrlKey && e.key === 'Enter') {
            e.preventDefault();
            executeGrading();
          }
        });
      }

      if (traceQBtn) {
        traceQBtn.addEventListener('click', () => {
          const codeToTrace = pq.runnableCode || pq.code || (topic.codeExample && topic.codeExample.code);
          if (codeToTrace) {
            this.openInStudio(codeToTrace, `${topic.title} (Assessment)`);
          }
        });
      }

      if (hintBtn && hintBox) {
        hintBtn.addEventListener('click', () => {
          const isHidden = hintBox.style.display === 'none';
          hintBox.style.display = isHidden ? 'block' : 'none';
          hintBtn.classList.toggle('active', isHidden);
        });
      }

      if (ansBtn && ansBox) {
        ansBtn.addEventListener('click', () => {
          const isHidden = ansBox.style.display === 'none';
          ansBox.style.display = isHidden ? 'block' : 'none';
          ansBtn.classList.toggle('active', isHidden);
          ansBtn.textContent = isHidden ? 'Hide Official Solution' : 'Official Solution & Rubric';
        });
      }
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
