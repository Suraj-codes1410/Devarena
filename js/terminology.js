/* ==========================================================================
       MODULE 1: TERMINOLOGY & CBSE CONCEPT MASTER
       ========================================================================== */
    const Terminology = {
      mode: 'friendly', // 'friendly' | 'exam'
      concepts: {
        memoryBoxes: {
          friendly: "Memory Boxes",
          exam: "Symbol Table",
          analogy: "Labeled cubbyholes in the computer's memory (RAM) where data is stored and retrieved by name.",
          definition: "A data structure maintained by the compiler/interpreter mapping variable identifiers to their data types, memory addresses, and current values.",
          cbseQuestion: "Q (2 Marks): Differentiate between Local vs Global Symbol Table.",
          cbseAnswer: "A Global Symbol Table exists throughout program execution for script-level variables. A Local Symbol Table is allocated inside a function's call frame upon invocation and destroyed when the function returns."
        },
        recipeSteps: {
          friendly: "Recipe Card Steps",
          exam: "Bytecode (PVM)",
          analogy: "Simple bite-sized instructions that only the Python Virtual Machine can read, like numbered steps in a cooking recipe.",
          definition: "Platform-independent intermediate code produced by the Python Compiler (stored in .pyc files inside __pycache__), interpreted sequentially by the PVM into native machine instructions.",
          cbseQuestion: "Q (2 Marks): Python is called an interpreted language, yet it creates .pyc files. Explain.",
          cbseAnswer: "Python is a two-step hybrid language: First, the compiler translates source code into intermediate Bytecode (.pyc). Second, the Python Virtual Machine (PVM) interprets this bytecode line-by-line into machine code."
        },
        trayStack: {
          friendly: "Cafeteria Tray Stack",
          exam: "LIFO Evaluation Stack",
          analogy: "A spring-loaded plate dispenser in a cafeteria: the last plate placed on top is the first plate taken off (Last-In, First-Out).",
          definition: "A runtime stack structure used by the PVM to push operands (via LOAD_CONST/LOAD_NAME) and pop them for operators (like BINARY_ADD), pushing back the computed result.",
          cbseQuestion: "Q (3 Marks): What is the LIFO principle and where is it used in Python?",
          cbseAnswer: "LIFO stands for Last-In, First-Out. It governs both the PVM Evaluation Stack (for evaluating expressions) and the Runtime Call Stack (for nested function calls and recursion)."
        },
        wordDetective: {
          friendly: "Word Detective",
          exam: "Lexical Analyzer (Tokens)",
          analogy: "A smart reader that cuts your code into individual words, numbers, and symbols while ignoring blank spaces and comments.",
          definition: "The first phase of the language processor (Lexer/Scanner) that converts raw source characters into classified Tokens: Keywords, Identifiers, Literals, Operators, and Delimiters.",
          cbseQuestion: "Q (2 Marks): Define a Token in Python. Name four types.",
          cbseAnswer: "A token is the smallest individual unit in a Python program. Four types are: 1. Keywords (if, for), 2. Identifiers (variable names), 3. Literals (100, 'hello'), 4. Operators (+, ==)."
        },
        grammarBlueprint: {
          friendly: "Grammar Blueprint",
          exam: "Abstract Syntax Tree (AST)",
          analogy: "A sentence diagram showing subject, verb, and nested clauses, showing which statements live inside loops or branches.",
          definition: "A hierarchical tree structure that represents the syntactic grammar and nesting of statements, verifying syntax rules before bytecode generation.",
          cbseQuestion: "Q (2 Marks): What is the purpose of parsing in Python?",
          cbseAnswer: "Parsing transforms the linear token stream into an Abstract Syntax Tree (AST) to verify that statements follow the grammatical rules of Python syntax."
        },
        helperClone: {
          friendly: "Helper Clone",
          exam: "Call Frame (Activation Record)",
          analogy: "A temporary workspace notebook given to a function whenever it is called, torn up when the function returns.",
          definition: "A memory block allocated dynamically on the Call Stack during a function invocation, containing parameter bindings, fast locals, and the return address.",
          cbseQuestion: "Q (3 Marks): What happens to the Call Stack during recursive execution?",
          cbseAnswer: "Each recursive call pushes a new Call Frame onto the stack with its own local variables. When base cases are met, frames are popped in LIFO order until the original caller is reached."
        },
        linearVsBinary: {
          friendly: "Line Search vs Book Half-Flip",
          exam: "Linear vs Binary Search",
          analogy: "Linear search checks every single page one by one from page 1. Binary search opens right to the middle of a sorted dictionary, throwing away half the pages each time.",
          definition: "Linear search sequentially inspects each element with time complexity O(n). Binary search repeatedly divides a sorted search interval in half with time complexity O(log n).",
          cbseQuestion: "Q (3 Marks): State the prerequisite condition for Binary Search. Compare its time complexity with Linear Search.",
          cbseAnswer: "Prerequisite: The array must be sorted in ascending/descending order. Linear search has O(n) worst-case complexity, whereas Binary Search has O(log₂ n) worst-case complexity."
        },
        bubbleSortConcept: {
          friendly: "Water Bubble Float",
          exam: "Bubble Sort Algorithm",
          analogy: "Like heavy rocks sinking to the bottom while light air bubbles float to the top, adjacent elements are compared and the largest value bubbles to the end of the array each pass.",
          definition: "An elementary comparison-based sorting algorithm that performs n-1 passes, comparing adjacent elements and swapping them if out of order. Total comparisons: n(n-1)/2, time complexity O(n²).",
          cbseQuestion: "Q (2 Marks): How many passes are required to sort an array of 6 elements using Bubble Sort?",
          cbseAnswer: "An array of n elements requires n - 1 passes. For n = 6, exactly 5 passes are required."
        },
        stackLIFOConcept: {
          friendly: "Plate Dispenser Bucket",
          exam: "Stack (LIFO Structure)",
          analogy: "A vertical spring-loaded plate holder: you push plates onto the top and pop plates from the top. The last plate placed in is the first one taken out.",
          definition: "A linear data structure operating under the Last-In, First-Out (LIFO) discipline. Primary operations are Push (append to end) and Pop (remove from end). Access is restricted solely to the Top of Stack (TOS).",
          cbseQuestion: "Q (3 Marks): Write Python functions to implement Push and Pop operations on a Stack using a List.",
          cbseAnswer: "def Push(s, item): s.append(item)\\ndef Pop(s):\\n    if len(s) == 0: return 'Underflow'\\n    return s.pop()"
        },
        queueFIFOConcept: {
          friendly: "Movie Ticket Line",
          exam: "Queue (FIFO Structure)",
          analogy: "People waiting in line at a movie ticket counter: new people join at the back (REAR), and the person at the front (FRONT) gets tickets and leaves first.",
          definition: "A linear data structure following the First-In, First-Out (FIFO) principle. Elements are inserted at the REAR end (Enqueue / append) and deleted from the FRONT end (Dequeue / pop(0)).",
          cbseQuestion: "Q (2 Marks): Differentiate between Underflow and Overflow in a Queue.",
          cbseAnswer: "Underflow occurs when attempting to delete from an empty queue. Overflow occurs when attempting to insert into a queue that has reached its maximum allocated capacity (fixed-size array)."
        },
        graphBFSConcept: {
          friendly: "Friend Circle Web",
          exam: "Graph & Breadth-First Search (BFS)",
          analogy: "Like ripples expanding outwards when a stone is dropped in water: BFS visits all your immediate friends first (Level 1), then all their friends (Level 2), and so on.",
          definition: "A non-linear data structure represented as an Adjacency List dictionary {vertex: [neighbors]}. BFS explores the graph level-by-level using a FIFO Queue to track visited vertices without cycles.",
          cbseQuestion: "Q (3 Marks): How is a graph represented in Python, and which data structure is used for BFS traversal?",
          cbseAnswer: "A graph is represented as an Adjacency List using a Python Dictionary where keys represent vertices and values are lists of adjacent vertices. BFS uses a Queue (FIFO) to track vertices to visit."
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
            el.textContent = mode === 'friendly' ? `🎓 ${this.concepts[key].exam}` : `🌱 ${this.concepts[key].friendly}`;
          }
        });
        document.getElementById('btn-mode-friendly').classList.toggle('active', mode === 'friendly');
        document.getElementById('btn-mode-exam').classList.toggle('active', mode === 'exam');
      },

      renderGlossary() {
        const container = document.getElementById('glossary-container');
        if (!container) return;
        let html = '';
        Object.entries(this.concepts).forEach(([key, c]) => {
          html += `
            <div class="concept-card">
              <div class="concept-card-title">
                <span>🌱 ${c.friendly}</span>
                <span class="term-badge">🎓 ${c.exam}</span>
              </div>
              <div>
                <div class="concept-section-label">Intuitive Analogy</div>
                <div class="concept-text">${c.analogy}</div>
              </div>
              <div>
                <div class="concept-section-label">CBSE Board Exam Definition</div>
                <div class="concept-text" style="color: var(--text-main); font-weight: 500;">${c.definition}</div>
              </div>
              <div class="concept-exam-box">
                <strong>${c.cbseQuestion}</strong><br>
                <span style="color: var(--text-muted); font-size: 0.78rem;">${c.cbseAnswer}</span>
              </div>
            </div>
          `;
        });
        container.innerHTML = html;
      }
    };

if (typeof window !== 'undefined') {
  window.Terminology = Terminology;
}
if (typeof global !== 'undefined') {
  global.Terminology = Terminology;
}
