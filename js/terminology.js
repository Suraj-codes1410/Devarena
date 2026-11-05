/* ==========================================================================
   MODULE 1: TERMINOLOGY & CBSE CONCEPT MASTER
   Official Alignment: CBSE Computer Science (083) & Informatics Practices (065)
   NCERT Class 11 & Class 12 Curriculum Handbooks
   ========================================================================== */
const Terminology = {
  mode: 'friendly', // 'friendly' | 'exam'
  activeCategory: 'all',
  searchQuery: '',

  concepts: {
    // 1. Symbol Table & Scope Resolution (CBSE Class 11 Ch 5 & Class 12 Unit 1)
    memoryBoxes: {
      category: 'core',
      unit: 'Class 11 NCERT Ch 5 & Class 12 Unit 1',
      friendly: 'Memory Cubbyholes',
      exam: 'Symbol Table & Scope Resolution',
      analogy: 'Like labeled cubbyholes in a mailroom: Python checks the local room first, then enclosing rooms, then the whole building (global), and finally standard library archives (built-ins) — the LEGB rule.',
      definition: 'A data structure maintained by the compiler/interpreter mapping variable identifiers to data types, memory addresses, and current values. Local symbol tables are created upon function call and destroyed on return; the global symbol table persists throughout the program.',
      cbseQuestion: 'Q (2 Marks - CBSE 2023): What is the LEGB rule for variable scope resolution in Python?',
      cbseAnswer: 'Python resolves identifiers in this priority order: Local (inside current def), Enclosing (nested functions), Global (module level), and Built-in (standard library functions like len, range, print).',
      criteria: '1 mark for expanding LEGB; 1 mark for stating the correct scope resolution priority.'
    },

    // 2. Python Object Model (CBSE Class 11 Ch 5)
    pythonObjectModel: {
      category: 'core',
      unit: 'Class 11 NCERT Ch 5: Getting Started with Python',
      friendly: 'Object Identity Tag',
      exam: 'Python Object Model (id, type, value)',
      analogy: 'Every entity in Python is an object tagged with 3 attributes: an ID badge (its unique memory address id()), a passport (its type()), and the cargo stored inside it (its value).',
      definition: 'In Python, all data is abstracted as objects. Every object has an identity (an integer address returned by id()), a data type (returned by type()), and a value. Variable names are merely references bound to these heap objects.',
      cbseQuestion: 'Q (2 Marks - CBSE 2022): Differentiate between the "==" operator and the "is" operator in Python.',
      cbseAnswer: 'The "==" operator checks equality of values (whether values of two objects are equal), while "is" checks object identity (whether both variables refer to the exact same memory location, id(a) == id(b)).',
      criteria: '1 mark for value comparison (==); 1 mark for identity/address comparison (is).'
    },

    // 3. Mutability vs Immutability (CBSE Class 11 Ch 5 & Ch 9)
    mutability: {
      category: 'core',
      unit: 'Class 11 NCERT Ch 5 & Ch 9: Data Types & Lists',
      friendly: 'Erasable Whiteboard vs Engraved Stone',
      exam: 'Mutable vs Immutable Data Types',
      analogy: 'An immutable value is carved in stone: you cannot modify it in place; to change it, you must carve a new stone. A mutable value is an erasable whiteboard: you can append or modify items without replacing the board.',
      definition: 'Immutable types (int, float, bool, str, tuple) cannot be modified in place after creation; any modification constructs a new object in memory. Mutable types (list, dict, set) allow in-place modification of elements without altering the object memory address (id).',
      cbseQuestion: 'Q (2 Marks - CBSE 2024): Categorize the following into mutable and immutable types: (i) [1, 2, 3] (ii) (4, 5) (iii) "Delhi" (iv) {"k": 99}',
      cbseAnswer: 'Mutable: (i) [1, 2, 3] (List), (iv) {"k": 99} (Dictionary). Immutable: (ii) (4, 5) (Tuple), (iii) "Delhi" (String).',
      criteria: '0.5 mark for each correctly classified data type.'
    },

    // 4. List Aliasing & Shared References (CBSE Class 11 Ch 9 & Class 12 Output Questions)
    listAliasing: {
      category: 'core',
      unit: 'Class 11 NCERT Ch 9 & Class 12 Board Exam Output Questions',
      friendly: 'Shared Nickname (Aliasing Trap)',
      exam: 'List Aliasing & Shared References',
      analogy: 'Giving two names to the same person ("Sam" and "Samuel"). If you tell Sam to tie his shoes, Samuel\'s shoes are tied too, because there is only one person!',
      definition: 'When assignment b = a is executed where a is a list, b receives a reference to the existing list object, not a duplicate copy (id(a) == id(b)). In-place modifications via b (like b.append(x) or b[0] = y) directly mutate the shared list referenced by a. To clone independently, write b = a[:] or b = list(a).',
      cbseQuestion: 'Q (2 Marks - CBSE Output Question): What will be printed by: a = [10, 20]; b = a; b.append(30); print(a)?',
      cbseAnswer: 'Output: [10, 20, 30]. Explanation: Assignment b = a creates an alias. Both variables reference the identical list object in memory, so mutating b modifies a in place.',
      criteria: '1 mark for correct output [10, 20, 30]; 1 mark for stating aliasing / shared reference.'
    },

    // 5. Call Frames & Activation Records (CBSE Class 11 Ch 7 & Class 12 Unit 1)
    helperClone: {
      category: 'core',
      unit: 'Class 11 Ch 7 & Class 12 Unit 1: Functions',
      friendly: 'Helper Clone Workspace',
      exam: 'Call Frame (Activation Record)',
      analogy: 'When delegating work to a helper clone, they get their own fresh workspace and notebook. When they finish and hand you the return value, their notebook is shredded.',
      definition: 'A block of memory allocated dynamically on the Runtime Call Stack upon a function invocation. It stores parameter bindings, local variables, evaluation temporaries, and the caller return address. It is automatically reclaimed when the function returns.',
      cbseQuestion: 'Q (3 Marks - CBSE 2023): What is an Activation Record / Call Frame? When is it pushed and popped?',
      cbseAnswer: 'An Activation Record stores the execution context and local variables of a function. It is pushed onto the Call Stack when a function is invoked, and popped when the function returns or terminates.',
      criteria: '1 mark for defining activation record contents; 1 mark for push on call; 1 mark for pop on return.'
    },

    // 6. Recursion & Base Case (CBSE Class 11 Ch 7 & Class 12 Unit 1)
    recursionBasics: {
      category: 'core',
      unit: 'Class 11 Ch 7 & Class 12 Unit 1: Recursion',
      friendly: 'Nesting Dolls (Russian Dolls)',
      exam: 'Recursion & Base Case Requirement',
      analogy: 'Opening nested Russian dolls: each doll reveals a smaller copy of itself until you reach the solid baby doll (base case) that cannot open further. Then you close them all back up!',
      definition: 'A programming technique where a function calls itself directly or indirectly to solve a smaller instance of the same problem. A recursive function must satisfy: (1) A Base Case that terminates recursion without a recursive call, and (2) A Recursive Step that converges towards the base case.',
      cbseQuestion: 'Q (3 Marks - CBSE 2024): What is the consequence of omitting a base case in a recursive function?',
      cbseAnswer: 'Omitting the base case results in infinite recursion. The call stack grows continuously until memory is exhausted, throwing a RecursionError: maximum recursion depth exceeded (Stack Overflow).',
      criteria: '1.5 marks for infinite recursive calls / stack exhaustion; 1.5 marks for RecursionError.'
    },

    // 7. Stack Data Structure (CBSE Class 12 Unit 2 Ch 2)
    stackLIFOConcept: {
      category: 'ds',
      unit: 'Class 12 NCERT Unit 2 Ch 2: Data Structures - Stack',
      friendly: 'Spring-Loaded Plate Dispenser',
      exam: 'Stack (LIFO: Last-In, First-Out)',
      analogy: 'A spring-loaded plate dispenser: you push new plates onto the top and pop plates from the top. The last plate placed in is the first plate taken out.',
      definition: 'A linear data structure following the Last-In, First-Out (LIFO) discipline. All insertions (Push) and deletions (Pop) are performed strictly at one end called the Top of Stack (TOS). In Python, implemented using list methods: append() for Push and pop() for Pop.',
      cbseQuestion: 'Q (3 Marks - CBSE 2023): Write Python functions Push(s, item) and Pop(s) with Underflow handling.',
      cbseAnswer: 'def Push(s, item):\n    s.append(item)\n\ndef Pop(s):\n    if len(s) == 0:\n        return "Underflow"\n    return s.pop()',
      criteria: '1 mark for Push using append; 1 mark for checking empty list (Underflow); 1 mark for Pop using pop().'
    },

    // 8. Queue Data Structure (CBSE Class 12 Unit 2 Ch 2)
    queueFIFOConcept: {
      category: 'ds',
      unit: 'Class 12 NCERT Unit 2 Ch 2: Data Structures - Queue',
      friendly: 'Ticket Counter Line',
      exam: 'Queue (FIFO: First-In, First-Out)',
      analogy: 'People waiting in line at a cinema: new people join at the back (REAR), and the person who arrived first at the front (FRONT) gets tickets and leaves first.',
      definition: 'A linear data structure operating under the First-In, First-Out (FIFO) principle. Insertions (Enqueue) occur at the REAR end, and deletions (Dequeue) occur at the opposite FRONT end. Attempting to delete from an empty queue causes Underflow.',
      cbseQuestion: 'Q (2 Marks - CBSE 2022): Differentiate between Underflow and Overflow in a Queue.',
      cbseAnswer: 'Underflow occurs when trying to delete (dequeue) an element from an empty queue. Overflow occurs when attempting to insert (enqueue) into a queue whose fixed-size capacity is completely full.',
      criteria: '1 mark for Underflow definition; 1 mark for Overflow definition.'
    },

    // 9. Linear Search vs Binary Search (CBSE Class 12 Unit 2 Ch 1)
    linearVsBinary: {
      category: 'algo',
      unit: 'Class 12 NCERT Unit 2 Ch 1: Algorithms - Searching',
      friendly: 'Sequential Locker Check vs Dictionary Halving',
      exam: 'Linear Search O(n) vs Binary Search O(log n)',
      analogy: 'Linear search checks every locker one by one from left to right. Binary search opens a sorted dictionary directly in the middle, discarding half the book each time.',
      definition: 'Linear search checks elements sequentially from index 0; works on unsorted lists with worst-case O(n) comparisons. Binary search requires a sorted list, repeatedly comparing target with mid = (low + high) // 2 and halving search space; worst-case complexity is O(log₂ n).',
      cbseQuestion: 'Q (3 Marks - CBSE 2024): State the prerequisite condition for Binary Search. How many comparisons are required to search a target in a sorted list of 1024 elements?',
      cbseAnswer: 'Prerequisite: The list must be pre-sorted. For n = 1024 elements, binary search requires at most ⌈log₂ 1024⌉ = 10 comparisons, compared to 1024 comparisons in linear search.',
      criteria: '1 mark for sorted prerequisite; 2 marks for calculating log₂(1024) = 10 comparisons.'
    },

    // 10. Bubble Sort Algorithm (CBSE Class 12 Unit 2 Ch 1)
    bubbleSortConcept: {
      category: 'algo',
      unit: 'Class 12 NCERT Unit 2 Ch 1: Algorithms - Sorting',
      friendly: 'Bubbles Floating to the Surface',
      exam: 'Bubble Sort Algorithm & Pass Analysis',
      analogy: 'Heavy rocks settle to the bottom while light bubbles float to the top: adjacent elements are compared, and the largest unsorted element bubbles up to the end of the array each pass.',
      definition: 'An elementary sorting algorithm that performs n-1 passes over an array of size n. In each pass, adjacent elements are compared and swapped if in wrong order. Total comparisons: n(n-1)/2, with time complexity O(n²) in worst and average cases.',
      cbseQuestion: 'Q (3 Marks - CBSE 2023): Show the list contents after Pass 1 and Pass 2 of Bubble Sort for: [35, 12, 48, 9, 21].',
      cbseAnswer: 'Pass 1: [12, 35, 9, 21, 48] (largest element 48 bubbles to end).\nPass 2: [12, 9, 21, 35, 48] (second largest element 35 placed).',
      criteria: '1.5 marks for correct Pass 1 list; 1.5 marks for correct Pass 2 list.'
    },

    // Selection Sort Algorithm (CBSE Class 12 Unit 2 Ch 1)
    selectionSortConcept: {
      category: 'algo',
      unit: 'Class 12 NCERT Unit 2 Ch 1: Algorithms - Sorting',
      friendly: 'Picking Smallest Gemstone',
      exam: 'Selection Sort Algorithm & In-Place Swapping',
      analogy: 'Scanning a tray of unsorted gems from left to right, picking the smallest one, and swapping it with the first slot. Then repeating for the rest of the tray.',
      definition: 'A comparison-based sorting algorithm that divides the array into a sorted subarray (built from left to right) and an unsorted subarray. In each of the n-1 passes, it finds the minimum element from the unsorted subarray and swaps it with the leftmost unsorted element. Total comparisons: n(n-1)/2, but performs only O(n) swaps.',
      cbseQuestion: 'Q (2 Marks - CBSE 2023): How does Selection Sort differ from Bubble Sort in the number of swap operations?',
      cbseAnswer: 'Bubble Sort can perform up to n(n-1)/2 swaps in the worst case (swapping on every inverted adjacent pair). Selection Sort performs at most one swap per pass, leading to at most n - 1 swaps in total (O(n) swaps).',
      criteria: '1 mark for Bubble Sort O(n²) worst-case swaps; 1 mark for Selection Sort O(n) max swaps.'
    },

    // Insertion Sort Algorithm (CBSE Class 11 Ch 9 & Class 12 Unit 2)
    insertionSortConcept: {
      category: 'algo',
      unit: 'Class 11 Ch 9 & Class 12 Unit 2: Algorithms - Sorting',
      friendly: 'Playing Cards Hand Insertion',
      exam: 'Insertion Sort (Card Player Model)',
      analogy: 'Like sorting cards dealt one by one: you hold a sorted hand and take each new card, sliding it to the left past larger cards until it reaches its correct spot.',
      definition: 'An adaptive, in-place sorting algorithm that builds the final sorted array one item at a time. For each element at index i, it shifts all elements in the sorted prefix [0..i-1] that are greater than key one position to the right, then inserts key. Best Case time complexity: O(n) for already-sorted lists; Worst Case: O(n²).',
      cbseQuestion: 'Q (3 Marks - CBSE 2024): Explain why Insertion Sort is preferred over Bubble Sort for nearly-sorted lists.',
      cbseAnswer: 'Insertion Sort has a best-case time complexity of O(n) because each element only needs one comparison to determine it is already in place (zero shifts needed). Bubble Sort requires a complete pass to detect no swaps.',
      criteria: '1.5 marks for stating O(n) best-case complexity; 1.5 marks for explaining zero-shift behavior on sorted elements.'
    },

    // Quick Sort Algorithm (CBSE Class 12 Unit 2)
    quickSortConcept: {
      category: 'algo',
      unit: 'Class 12 Unit 2: Advanced Divide & Conquer Sorting',
      friendly: 'Pivot Seesaw Partition',
      exam: 'Quick Sort (Partitioning Algorithm)',
      analogy: 'Picking a benchmark pivot score: everyone shorter stands to the left, everyone taller stands to the right. Then you repeat the process on the two separate groups.',
      definition: 'A divide-and-conquer algorithm that selects a "pivot" element and partitions the array such that elements smaller than the pivot are placed before it and larger elements after it. It then recursively sorts the sub-arrays. Average time complexity: O(n log n); Worst case: O(n²) when pivot is consistently the smallest/largest element.',
      cbseQuestion: 'Q (2 Marks - CBSE Advanced): What is the purpose of the partition() function in Quick Sort?',
      cbseAnswer: 'The partition() function places the chosen pivot element at its exact sorted position in the array and rearranges all remaining elements so that smaller elements are to the left and larger elements to the right.',
      criteria: '1 mark for placing pivot in correct sorted position; 1 mark for partitioning smaller and larger elements.'
    },

    // Merge Sort Algorithm (CBSE Class 12 Unit 2)
    mergeSortConcept: {
      category: 'algo',
      unit: 'Class 12 Unit 2: Advanced Divide & Conquer Sorting',
      friendly: 'Zipper Subarray Merge',
      exam: 'Merge Sort (Divide & Conquer)',
      analogy: 'Like a zipper: divide a messy stack of papers in half until stacks have 1 paper each, then zip adjacent stacks together in sorted order.',
      definition: 'A stable, divide-and-conquer comparison sorting algorithm. It repeatedly divides the array into two halves until sublists have length 1, then recursively merges the sorted sublists into a single sorted array. Time complexity: O(n log n) in all cases (best, average, worst). Requires O(n) auxiliary memory space.',
      cbseQuestion: 'Q (2 Marks - CBSE Advanced): State the time complexity of Merge Sort in best, average, and worst cases.',
      cbseAnswer: 'Merge Sort guarantees O(n log₂ n) time complexity in all cases (Best, Average, and Worst) because the list is always divided into equal halves regardless of initial order.',
      criteria: '1 mark for stating O(n log n); 1 mark for explaining it holds across best, average, and worst cases.'
    },

    // 11. Graph Representation & BFS (CBSE Class 12 Unit 2)
    graphBFSConcept: {
      category: 'algo',
      unit: 'Class 12 Unit 2: Advanced Data Structures - Graphs',
      friendly: 'Expanding Ripple on a Pond',
      exam: 'Graph Adjacency List & BFS Traversal',
      analogy: 'A ripple spreading on water: BFS visits all your immediate neighbors (Level 1) before visiting neighbors-of-neighbors (Level 2).',
      definition: 'A non-linear data structure represented in Python as an Adjacency List dictionary {node: [adjacent_nodes]}. Breadth-First Search (BFS) traverses the graph level-by-level using a FIFO Queue and a visited set to avoid infinite loops in cycles.',
      cbseQuestion: 'Q (2 Marks - CBSE Advanced): How does Breadth-First Search (BFS) differ from Depth-First Search (DFS) in data structure usage?',
      cbseAnswer: 'BFS uses a Queue (FIFO) to visit vertices level-by-level (shallowest unvisited first). DFS uses a Stack (LIFO) or recursion to explore down a path as far as possible before backtracking.',
      criteria: '1 mark for BFS using FIFO Queue; 1 mark for DFS using LIFO Stack / recursion.'
    },

    // 12. Bytecode & PVM Execution (CBSE Class 11 NCERT Ch 1)
    recipeSteps: {
      category: 'system',
      unit: 'Class 11 NCERT Ch 1: Computer Systems & Software',
      friendly: 'PVM Recipe Steps',
      exam: 'Bytecode Compilation (.pyc) & PVM',
      analogy: 'Translating an English recipe into universal pictorial steps that an automated robotic chef (PVM) can execute on any stove.',
      definition: 'Python is a hybrid two-step language. The Python compiler first converts source code (.py) into platform-independent intermediate Bytecode (.pyc, stored in __pycache__). The Python Virtual Machine (PVM) then reads and executes this bytecode instruction by instruction.',
      cbseQuestion: 'Q (2 Marks - CBSE 2020): Why is Python described as both a compiled and an interpreted language?',
      cbseAnswer: 'Python source code is compiled into platform-independent bytecode (.pyc), which is then interpreted line-by-line by the Python Virtual Machine (PVM) into machine code.',
      criteria: '1 mark for compilation to intermediate bytecode; 1 mark for PVM line-by-line interpretation.'
    },

    // 13. LIFO Evaluation Stack (CBSE Class 11 NCERT Ch 1)
    trayStack: {
      category: 'system',
      unit: 'Class 11 NCERT Ch 1: Execution Architecture',
      friendly: 'Cafeteria Tray Stack',
      exam: 'LIFO Evaluation Stack',
      analogy: 'A spring-loaded plate stacker: numbers are pushed on top, operators pop them off, calculate the answer, and push the result back on top.',
      definition: 'A runtime stack maintained by the PVM for evaluating expressions. Instructions like LOAD_CONST and LOAD_FAST push operands onto the stack, and arithmetic opcodes (like BINARY_ADD) pop operands and push back the computed result.',
      cbseQuestion: 'Q (2 Marks - CBSE): What role does the evaluation stack play in bytecode execution?',
      cbseAnswer: 'The evaluation stack holds temporary operands and intermediate calculation results during expression evaluation; opcodes pop their arguments from the stack and push the result back.',
      criteria: '1 mark for holding operands; 1 mark for push/pop mechanism.'
    },

    // 14. Lexer & Tokens (CBSE Class 11 NCERT Ch 1 & Ch 5)
    wordDetective: {
      category: 'system',
      unit: 'Class 11 NCERT Ch 1 & Ch 5: Lexical Analysis & Tokens',
      friendly: 'Word Detective',
      exam: 'Lexical Analyzer (Tokens)',
      analogy: 'A reader who slices source text into words, numbers, and symbols while ignoring blank space and comments.',
      definition: 'The first phase of the language processor (Lexer/Scanner) that groups raw characters into recognized Tokens: Keywords (if, for), Identifiers (var names), Literals (100, "hi"), Operators (+, ==), and Delimiters (:, ()).',
      cbseQuestion: 'Q (2 Marks - CBSE 2023): Define a Token in Python. Name any four types of tokens.',
      cbseAnswer: 'A token is the smallest individual unit in a Python program. Four types: 1. Keywords, 2. Identifiers, 3. Literals, 4. Operators (or Punctuators/Delimiters).',
      criteria: '0.5 mark for token definition; 0.5 mark for each type (up to 4 types).'
    },

    // 15. Standard Flowchart Symbols (CBSE Class 11 NCERT Ch 4 / ISO 5807)
    flowchartStandards: {
      category: 'method',
      unit: 'Class 11 NCERT Ch 4: Problem Solving & Flowcharts',
      friendly: 'Universal Blueprint Symbols',
      exam: 'Flowcharting Symbols (ISO 5807 / CBSE Standard)',
      analogy: 'Like standard road signs: a circle means start/stop, a diamond means a fork in the road, and arrows show driving direction.',
      definition: 'A standardized diagrammatic representation of an algorithm. Standard symbols include: (1) Oval/Rounded Rect: Terminal (Start/Stop), (2) Parallelogram: Input/Output (input()/print()), (3) Rectangle: Process/Calculation, (4) Diamond: Decision/Condition (if/while), (5) Arrows: Flowlines.',
      cbseQuestion: 'Q (2 Marks - CBSE 2021): Draw and name the symbols used for: (i) Decision making (ii) Input / Output in a flowchart.',
      cbseAnswer: '(i) Diamond (Rhombus) is used for Decision/Condition checking. (ii) Parallelogram is used for Input and Output operations.',
      criteria: '1 mark for Diamond (Decision); 1 mark for Parallelogram (Input/Output).'
    },

    // 16. Blackboard Dry Run & Trace Table (CBSE Practical Board Examination)
    dryRunTraceMethodology: {
      category: 'method',
      unit: 'CBSE Practical Board Examination: Output Tracing & Dry Run',
      friendly: 'Chalkboard Step Tracker',
      exam: 'Trace Table & Dry Run Methodology',
      analogy: 'Like a slow-motion video replay for a sports referee: stepping line-by-line, recording every variable change on a chalkboard to verify exact program state.',
      definition: 'A formal systematic debugging and examination technique where the programmer manually simulates computer execution line-by-line without running the code. A Trace Table tracks: Step #, Line #, Statement, Iteration count, Variables updated, Condition boolean value, and Screen Output (STDOUT).',
      cbseQuestion: 'Q (3 Marks - CBSE Practical): Why is preparing a Trace Table recommended for solving "Predict the Output" questions?',
      cbseAnswer: 'A Trace Table prevents mental calculation errors, tracks variable overwrites step-by-step through nested loops, and provides structured proof of the exact screen output.',
      criteria: '1.5 marks for structured step-by-step state tracking; 1.5 marks for preventing mental slip-ups in loop iterations.'
    },

    // Backward compatibility alias for grammarBlueprint
    grammarBlueprint: {
      category: 'system',
      unit: 'Class 11 NCERT Ch 1: Parsing & AST',
      friendly: 'Grammar Blueprint',
      exam: 'Abstract Syntax Tree (AST)',
      analogy: 'A sentence diagram showing subject, verb, and nested clauses, showing which statements live inside loops or branches.',
      definition: 'A hierarchical tree structure representing the grammatical syntax of the code, validating indentation and statement nesting before bytecode generation.',
      cbseQuestion: 'Q (2 Marks): What is the purpose of parsing in Python?',
      cbseAnswer: 'Parsing transforms the linear token stream into an Abstract Syntax Tree (AST) to verify statements adhere to Python syntax grammar.',
      criteria: '1 mark for token stream transformation; 1 mark for syntax grammar verification.'
    }
  },

  setMode(mode) {
    this.mode = mode;
    document.querySelectorAll('[data-term]').forEach(el => {
      const key = el.getAttribute('data-term');
      if (this.concepts[key]) {
        el.textContent = mode === 'friendly' ? this.concepts[key].friendly : this.concepts[key].exam;
      }
    });
    document.querySelectorAll('[data-badge]').forEach(el => {
      const key = el.getAttribute('data-badge');
      if (this.concepts[key]) {
        el.innerHTML = mode === 'friendly'
          ? `${typeof Icons !== 'undefined' ? Icons.get('graduationCap', 'ui-icon-xs') : ''} ${this.concepts[key].exam}`
          : `${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs') : ''} ${this.concepts[key].friendly}`;
      }
    });
    const btnFriendly = document.getElementById('btn-mode-friendly');
    const btnExam = document.getElementById('btn-mode-exam');
    if (btnFriendly) btnFriendly.classList.toggle('active', mode === 'friendly');
    if (btnExam) btnExam.classList.toggle('active', mode === 'exam');
  },

  renderGlossary(filterCategory, searchQuery) {
    const container = document.getElementById('glossary-container');
    if (!container) return;

    if (filterCategory !== undefined) {
      this.activeCategory = filterCategory;
    }
    if (searchQuery !== undefined) {
      this.searchQuery = searchQuery.trim().toLowerCase();
    }

    const cat = this.activeCategory || 'all';
    const query = this.searchQuery || '';

    let html = '';
    let renderedCount = 0;

    Object.entries(this.concepts).forEach(([key, c]) => {
      // Exclude internal alias grammarBlueprint from standard grid card list if flowchartStandards is present
      if (key === 'grammarBlueprint') return;

      // Category filter
      if (cat !== 'all' && c.category !== cat) {
        return;
      }

      // Search query filter
      if (query) {
        const hay = `${c.friendly} ${c.exam} ${c.unit} ${c.definition} ${c.cbseQuestion} ${c.cbseAnswer}`.toLowerCase();
        if (!hay.includes(query)) return;
      }

      renderedCount++;
      html += `
        <div class="concept-card" data-cat="${c.category}">
          <div class="concept-card-header">
            <span class="concept-unit-badge" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('bookOpen', 'ui-icon-xs') : ''} ${c.unit}</span>
            <span class="term-badge">CBSE CS 083 / IP 065</span>
          </div>
          <div class="concept-card-title">
            <span class="concept-exam-name" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('graduationCap', 'ui-icon-xs') : ''} ${c.exam}</span>
            <span class="concept-friendly-name" style="display: inline-flex; align-items: center; gap: 4px;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs') : ''} Mental Model: ${c.friendly}</span>
          </div>
          <div class="concept-body">
            <div class="concept-section">
              <div class="concept-section-label" style="display: flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('lightbulb', 'ui-icon-xs icon-amber') : ''} Intuitive Mental Model</div>
              <div class="concept-text">${c.analogy}</div>
            </div>
            <div class="concept-section">
              <div class="concept-section-label" style="display: flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('fileText', 'ui-icon-xs icon-blue') : ''} Official CBSE Board Exam Definition</div>
              <div class="concept-text" style="color: var(--text-main); font-weight: 500;">${c.definition}</div>
            </div>
            <div class="concept-exam-box">
              <div class="concept-q-title" style="display: flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('helpCircle', 'ui-icon-xs') : ''} ${c.cbseQuestion}</div>
              <div class="concept-a-text"><strong>Marking Scheme Answer:</strong> ${c.cbseAnswer.replace(/\n/g, '<br>')}</div>
              ${c.criteria ? `<div class="concept-criteria-note" style="display: flex; align-items: center; gap: 5px;">${typeof Icons !== 'undefined' ? Icons.get('check', 'ui-icon-xs icon-emerald') : ''} <em>CBSE Marking Criteria:</em> ${c.criteria}</div>` : ''}
            </div>
          </div>
        </div>
      `;
    });

    if (renderedCount === 0) {
      html = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; color: var(--text-muted);">
          <div style="margin-bottom: 8px;">${typeof Icons !== 'undefined' ? Icons.get('search', 'ui-icon-xl icon-dim') : ''}</div>
          <div style="font-weight: 700; font-size: 1.05rem; color: var(--text-main);">No matching CBSE concepts found</div>
          <div style="font-size: 0.84rem; margin-top: 4px;">Try searching for "stack", "binary search", "scope", or select "All Topics".</div>
        </div>
      `;
    }

    container.innerHTML = html;
  },

  initFilters() {
    // Filter buttons click handler
    document.querySelectorAll('.concept-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.concept-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.getAttribute('data-cat') || 'all';
        this.renderGlossary(cat, this.searchQuery);
      });
    });

    // Search input handler
    const searchInput = document.getElementById('concept-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.renderGlossary(this.activeCategory, e.target.value);
      });
    }
  }
};

if (typeof window !== 'undefined') {
  window.Terminology = Terminology;
}
if (typeof global !== 'undefined') {
  global.Terminology = Terminology;
}
