/**
 * TECHNICAL & ALGORITHMIC INTERVIEW QUESTIONS
 * Curated problems spanning Data Structures, Big-O Analysis,
 * Intuition, Traps, and Python Internals with Live Studio Dry-Run.
 */
(function() {
  'use strict';

  const INTERVIEW_QUESTIONS = [
    {
      id: 'iq-monotonic-stack-next-greater',
      title: 'Next Greater Element I',
      category: 'stack',
      categoryLabel: 'Monotonic Stack',
      difficulty: 'Medium',
      companies: ['Amazon', 'Google', 'Bloomberg'],
      summary: 'Find the next element greater than the current one to its right in an array.',
      prompt: `Given an array of integers \`nums\`, return an array \`res\` such that \`res[i]\` is the first element greater than \`nums[i]\` to its right. If no such greater element exists, return \`-1\`.`,
      exampleInput: `nums = [2, 1, 2, 4, 3]`,
      exampleOutput: `[4, 2, 4, -1, -1]`,
      timeComplexity: 'O(N) linear time',
      spaceComplexity: 'O(N) auxiliary stack',
      intuition: `A brute-force comparison takes O(N^2). By maintaining a decreasing monotonic stack of indices, we only push each element once and pop when we discover a larger number. This resolves the next greater element in a single pass.`,
      pitfalls: `Remember to store indices on the stack rather than just values so you know where in the result array to place the found answer.`,
      code: `def next_greater_elements(nums):
    n = len(nums)
    res = [-1] * n
    stack = []  # stores indices

    for i in range(n):
        while stack and nums[i] > nums[stack[-1]]:
            prev_idx = stack.pop()
            res[prev_idx] = nums[i]
        stack.append(i)

    return res

# Dry Run Example
data = [2, 1, 2, 4, 3]
print("Input:", data)
print("Next Greater:", next_greater_elements(data))`
    },
    {
      id: 'iq-two-pointers-sum',
      title: 'Two Sum in a Sorted Array (Two Pointers)',
      category: 'pointers',
      categoryLabel: 'Two Pointers',
      difficulty: 'Easy',
      companies: ['Meta', 'Amazon', 'Apple', 'TCS'],
      summary: 'Find two indices in a sorted array that sum to a given target in O(1) space.',
      prompt: `Given a 1-indexed array of integers \`numbers\` that is already sorted in non-decreasing order, find two numbers such that they add up to a specific \`target\` number. You must use O(1) auxiliary space.`,
      exampleInput: `numbers = [2, 7, 11, 15], target = 9`,
      exampleOutput: `[1, 2] (1-based indices)`,
      timeComplexity: 'O(N) single pass',
      spaceComplexity: 'O(1) constant auxiliary space',
      intuition: `Since the array is sorted, initialize two pointers at the ends (left=0, right=len-1). If their sum exceeds target, decrement right; if smaller, increment left.`,
      pitfalls: `Do not use a hash map if the problem strictly asks for O(1) auxiliary space and the input is already sorted!`,
      code: `def two_sum_sorted(nums, target):
    left = 0
    right = len(nums) - 1

    while left < right:
        curr_sum = nums[left] + nums[right]
        if curr_sum == target:
            return [left + 1, right + 1] # 1-based index
        elif curr_sum < target:
            left += 1
        else:
            right -= 1

    return []

# Test
nums = [2, 7, 11, 15]
print("Indices:", two_sum_sorted(nums, 9))`
    },
    {
      id: 'iq-binary-search-rotated',
      title: 'Search in Rotated Sorted Array',
      category: 'search',
      categoryLabel: 'Binary Search',
      difficulty: 'Medium',
      companies: ['Microsoft', 'Uber', 'LinkedIn'],
      summary: 'Find a target value in a sorted array that has been rotated at an unknown pivot.',
      prompt: `There is an integer array \`nums\` sorted in ascending order with distinct values. \`nums\` is rotated at an unknown pivot index. Given \`target\`, return its index if found, else return \`-1\`. Must run in O(log N).`,
      exampleInput: `nums = [4, 5, 6, 7, 0, 1, 2], target = 0`,
      exampleOutput: `4`,
      timeComplexity: 'O(log N)',
      spaceComplexity: 'O(1)',
      intuition: `In any rotated sorted array, splitting at mid always leaves at least one half strictly sorted. Determine which half is normally sorted, check if target falls inside that range, and narrow your search boundaries accordingly.`,
      pitfalls: `Make sure to use '<=' when checking range boundaries to handle cases where mid equals left or right.`,
      code: `def search_rotated(nums, target):
    low = 0
    high = len(nums) - 1

    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid

        # Check if left half is normally sorted
        if nums[low] <= nums[mid]:
            if nums[low] <= target < nums[mid]:
                high = mid - 1
            else:
                low = mid + 1
        # Otherwise, right half must be sorted
        else:
            if nums[mid] < target <= nums[high]:
                low = mid + 1
            else:
                high = mid - 1

    return -1

# Test
arr = [4, 5, 6, 7, 0, 1, 2]
print("Index of 0:", search_rotated(arr, 0))`
    },
    {
      id: 'iq-python-mutable-defaults',
      title: 'The Mutable Default Argument Gotcha',
      category: 'internals',
      categoryLabel: 'Python Internals',
      difficulty: 'Easy',
      companies: ['Google', 'Python Core', 'Stripe'],
      summary: 'Why `def append_to(item, target=[])` causes unexpected shared state across function calls.',
      prompt: `Explain why default argument values in Python are evaluated once at function definition time, and why passing a mutable container like \`[]\` or \`{}\` results in shared persistent state across multiple invocations. Provide the idiomatic fix.`,
      exampleInput: `append_item(10); append_item(20)`,
      exampleOutput: `Buggy: [10, 20]; Correct: [20]`,
      timeComplexity: 'O(1) allocation',
      spaceComplexity: 'O(1)',
      intuition: `In Python, functions are first-class objects created at definition time. Default arguments are stored in the function object's \`__defaults__\` tuple. If you mutate that list, subsequent calls without that argument will reuse that exact same object in memory!`,
      pitfalls: `Always use \`None\` as the default parameter and initialize a fresh list inside the function body.`,
      code: `# BUGGY VERSION:
def buggy_append(val, lst=[]):
    lst.append(val)
    return lst

print("Buggy call 1:", buggy_append(1))
print("Buggy call 2:", buggy_append(2)) # Prints [1, 2]!

# IDIOMATIC PYTHON FIX:
def safe_append(val, lst=None):
    if lst is None:
        lst = []
    lst.append(val)
    return lst

print("Safe call 1:", safe_append(1))
print("Safe call 2:", safe_append(2)) # Correctly prints [2]`
    },
    {
      id: 'iq-graph-bfs-shortest-path',
      title: 'Shortest Path in Unweighted Graph (BFS)',
      category: 'graph',
      categoryLabel: 'Graph / BFS',
      difficulty: 'Medium',
      companies: ['Amazon', 'Microsoft', 'DoorDash'],
      summary: 'Find the minimum number of edges to reach a target node using Breadth-First Search.',
      prompt: `Given an undirected unweighted graph represented as an adjacency list, find the shortest path length from a starting node \`start\` to a target node \`goal\`. If unreachable, return \`-1\`.`,
      exampleInput: `graph = {0:[1,2], 1:[0,3], 2:[0,3], 3:[1,2]}, start=0, goal=3`,
      exampleOutput: `2`,
      timeComplexity: 'O(V + E)',
      spaceComplexity: 'O(V) queue & visited set',
      intuition: `Breadth-First Search traverses level by level. Because each edge has equal weight (1), the very first time BFS encounters the target node, that path is guaranteed to be the shortest path.`,
      pitfalls: `Remember to mark nodes as visited immediately upon enqueuing to prevent duplicate visits in cyclic graphs.`,
      code: `def bfs_shortest_path(graph, start, goal):
    if start == goal:
        return 0

    queue = [(start, 0)]  # (node, distance)
    visited = {start}

    while queue:
        curr, dist = queue.pop(0)

        for neighbor in graph.get(curr, []):
            if neighbor == goal:
                return dist + 1
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, dist + 1))

    return -1

# Test
adj = {
    0: [1, 2],
    1: [0, 3],
    2: [0, 3],
    3: [1, 2]
}
print("Shortest steps 0 -> 3:", bfs_shortest_path(adj, 0, 3))`
    },
    {
      id: 'iq-python-scope-legb',
      title: 'Python LEGB Variable Scope & UnboundLocalError',
      category: 'internals',
      categoryLabel: 'Python Internals',
      difficulty: 'Hard',
      companies: ['Netflix', 'Meta', 'Databricks'],
      summary: 'Demystifying LEGB scope resolution and why modifying a global variable without the `global` keyword raises UnboundLocalError.',
      prompt: `Why does the following code raise \`UnboundLocalError: local variable 'counter' referenced before assignment\` even when \`counter\` exists in the global scope? How does Python's compiler determine local vs global scope at parse time?`,
      exampleInput: `counter = 0; def inc(): counter += 1`,
      exampleOutput: `UnboundLocalError`,
      timeComplexity: 'Compile-time symbol table resolution',
      spaceComplexity: 'O(1)',
      intuition: `Python's compiler inspects each function body before execution. If ANY assignment statement (\`counter =\` or \`counter +=\`) exists anywhere inside the function, Python marks that name as LOCAL throughout the entire function scope. When it attempts to read the variable before that assignment, it throws UnboundLocalError.`,
      pitfalls: `To modify a variable from an outer scope, declare \`global var_name\` (for module scope) or \`nonlocal var_name\` (for enclosing nested function scope).`,
      code: `counter = 10

def increment_proper():
    global counter
    counter += 1
    return counter

print("Before:", counter)
increment_proper()
print("After increment:", counter)`
    }
  ];

  let currentCategory = 'all';
  let currentDifficulty = 'all';
  let searchQuery = '';

  function initInterviewTab() {
    renderInterviewCards();
    wireEvents();
  }

  function renderInterviewCards() {
    const container = document.getElementById('interview-cards-container');
    if (!container) return;

    const filtered = INTERVIEW_QUESTIONS.filter(q => {
      const matchCat = currentCategory === 'all' || q.category === currentCategory;
      const matchDiff = currentDifficulty === 'all' || q.difficulty.toLowerCase() === currentDifficulty.toLowerCase();
      const matchSearch = !searchQuery || 
        q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.companies.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchDiff && matchSearch;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state-box">
          <p style="display: flex; align-items: center; justify-content: center; gap: 6px;">${typeof Icons !== 'undefined' ? Icons.get('search', 'ui-icon-md') : ''} No interview questions match your current filters.</p>
          <button class="btn btn-sm" id="btn-reset-interview-filters">Reset Filters</button>
        </div>
      `;
      const resetBtn = document.getElementById('btn-reset-interview-filters');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          currentCategory = 'all';
          currentDifficulty = 'all';
          searchQuery = '';
          const searchInput = document.getElementById('interview-search-input');
          if (searchInput) searchInput.value = '';
          updateActiveFilterPills();
          renderInterviewCards();
        });
      }
      return;
    }

    container.innerHTML = filtered.map(q => {
      const diffClass = `diff-${q.difficulty.toLowerCase()}`;
      return `
        <div class="card interview-card" id="card-${q.id}">
          <div class="interview-card-header">
            <div class="interview-title-row">
              <span class="diff-badge ${diffClass}">${q.difficulty}</span>
              <span class="category-badge">${q.categoryLabel}</span>
              <h3 class="interview-title">${q.title}</h3>
            </div>
            <div class="interview-company-pills">
              ${q.companies.map(c => `<span class="company-pill">${c}</span>`).join('')}
            </div>
          </div>

          <p class="interview-summary">${q.summary}</p>

          <div class="interview-prompt-box">
            <div class="prompt-text">${q.prompt}</div>
            <div class="prompt-example">
              <strong>Example:</strong> <code>Input: ${q.exampleInput}</code> ➔ <code>Output: ${q.exampleOutput}</code>
            </div>
          </div>

          <div class="interview-accordions">
            <!-- Accordion 1: Intuition -->
            <details class="interview-accordion">
              <summary class="accordion-header">
                <span style="display: inline-flex; align-items: center; gap: 6px;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''} Intuition &amp; Mental Model</span>
                <span class="accordion-arrow">▾</span>
              </summary>
              <div class="accordion-content">
                <p>${q.intuition}</p>
                <div class="complexity-pills-row">
                  <span class="complexity-pill" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('zap', 'ui-icon-xs icon-amber') : ''} Time: ${q.timeComplexity}</span>
                  <span class="complexity-pill" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('cpu', 'ui-icon-xs icon-blue') : ''} Space: ${q.spaceComplexity}</span>
                </div>
              </div>
            </details>

            <!-- Accordion 2: Traps -->
            <details class="interview-accordion">
              <summary class="accordion-header">
                <span style="display: inline-flex; align-items: center; gap: 6px;">${typeof Icons !== 'undefined' ? Icons.get('alertTriangle', 'ui-icon-xs icon-rose') : ''} Common Pitfalls &amp; Edge Cases</span>
                <span class="accordion-arrow">▾</span>
              </summary>
              <div class="accordion-content">
                <p>${q.pitfalls}</p>
              </div>
            </details>

            <!-- Accordion 3: Code Solution -->
            <details class="interview-accordion" open>
              <summary class="accordion-header">
                <span style="display: inline-flex; align-items: center; gap: 6px;">${typeof Icons !== 'undefined' ? Icons.get('code', 'ui-icon-xs icon-emerald') : ''} Verified Python Solution</span>
                <span class="accordion-arrow">▾</span>
              </summary>
              <div class="accordion-content">
                <pre class="interview-code-block"><code>${escapeHtml(q.code)}</code></pre>
                <div style="display: flex; justify-content: flex-end; margin-top: 8px;">
                  <button class="btn btn-primary btn-sm btn-load-interview-code" data-id="${q.id}" style="display: inline-flex; align-items: center; gap: 4px;">
                    ${typeof Icons !== 'undefined' ? Icons.get('play', 'ui-icon-xs') : ''} Dry Run in Studio Editor
                  </button>
                </div>
              </div>
            </details>
          </div>
        </div>
      `;
    }).join('');

    // Wire "Dry Run in Editor" buttons
    container.querySelectorAll('.btn-load-interview-code').forEach(btn => {
      btn.addEventListener('click', () => {
        const qId = btn.getAttribute('data-id');
        const item = INTERVIEW_QUESTIONS.find(x => x.id === qId);
        if (item) {
          const loadFn = window.loadPresetCode || (typeof UI !== 'undefined' && UI.loadPresetCode);
          if (typeof loadFn === 'function') {
            loadFn(item.code, item.title);
          }
          // Ensure Story & Blackboard tab is selected
          const storyTab = document.getElementById('tab-btn-story');
          if (storyTab) storyTab.click();
        }
      });
    });
  }

  function wireEvents() {
    const searchInput = document.getElementById('interview-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        renderInterviewCards();
      });
    }

    document.querySelectorAll('.interview-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-cat');
        const diff = btn.getAttribute('data-diff');
        if (cat !== null) {
          currentCategory = cat;
          document.querySelectorAll('[data-cat]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
        if (diff !== null) {
          currentDifficulty = diff;
          document.querySelectorAll('[data-diff]').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        }
        renderInterviewCards();
      });
    });
  }

  function updateActiveFilterPills() {
    document.querySelectorAll('.interview-filter-btn[data-cat]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-cat') === currentCategory);
    });
    document.querySelectorAll('.interview-filter-btn[data-diff]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-diff') === currentDifficulty);
    });
  }

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // Export module
  if (typeof window !== 'undefined') {
    window.INTERVIEW_QUESTIONS = INTERVIEW_QUESTIONS;
    window.InterviewViewer = {
      init: initInterviewTab,
      render: renderInterviewCards
    };
  }
})();
