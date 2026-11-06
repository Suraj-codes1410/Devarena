/**
 * ==============================================================================
 * DEVARENA STUDIO - LIVING INTERACTIVE TEXTBOOK REGISTRY (MODULE 21)
 * Official Alignment: CBSE Computer Science (083) & Informatics Practices (065)
 * NCERT Class 11 & Class 12 Curriculum Handbooks
 * ==============================================================================
 */
(function(global) {
  'use strict';

  const TextbookData = {
  "metadata": {
    "version": "1.2.0",
    "board": "CBSE",
    "subjects": [
      "Computer Science (083)",
      "Informatics Practices (065)"
    ],
    "classes": [
      "Class 11",
      "Class 12"
    ],
    "totalChapters": 8,
    "totalTopics": 22
  },
  "chapters": [
    {
      "id": "ch5-getting-started",
      "num": "Class 11 • Ch 5",
      "title": "Getting Started with Python",
      "badge": "CBSE Unit 2 Foundation",
      "summary": "Tokens, Identifiers, Data Types, Python Object Model (id, type, value), and Operator Precedence.",
      "topics": [
        {
          "id": "tokens-and-literals",
          "title": "Python Tokens & Literals",
          "badge": "Fundamental",
          "ncertRef": "Class 11 NCERT Ch 5, Section 5.3",
          "definition": "A token is the smallest individual unit in a Python program. Python recognises five categories of tokens: Keywords, Identifiers, Literals, Operators, and Punctuators (delimiters).",
          "syntax": "# Python Token Rules:\nidentifier = literal_value\n# Valid:   total_sum, _count, score1\n# Invalid: 1score (starts with digit), for (keyword), tax-rate (hyphen is minus operator)",
          "rules": [
            "Identifiers cannot be keywords (e.g. for, if, def, class, return, True, False).",
            "Python is case-sensitive: Total, total, and TOTAL are three distinct identifiers.",
            "Fundamental data types: int (arbitrary precision), float (IEEE 754 double), bool (True/False subclass of int), str (Unicode characters), and None (singleton null object)."
          ],
          "examTraps": [
            "⚠️ Writing \"true\" or \"false\" in lowercase raises NameError: name \"true\" is not defined (must be True / False).",
            "⚠️ Using spaces or hyphens in variable names: \"student name = 10\" or \"tax-rate = 5\" raises SyntaxError."
          ],
          "markingCriteria": "1 mark for listing token categories; 1 mark for distinguishing valid vs invalid identifier names with rule citations.",
          "codeExample": {
            "presetKey": "baseTax",
            "title": "Variables, Literals & Math Evaluation",
            "code": "# CBSE Class 11 CS: Variables & Math Dry Run\nbase = 100\ntax = 18\ndiscount = 8\nsubtotal = base + tax\nfinal_price = subtotal - discount\nprint(\"Subtotal:\", subtotal)\nprint(\"Final Price:\", final_price)",
            "explanation": "The interpreter allocates memory for each literal, binds identifiers to the resulting heap objects in the global symbol table, and evaluates arithmetic expressions following operator precedence."
          },
          "practiceQuestion": {
            "type": "error",
            "marks": "2 Marks (CBSE 2023)",
            "maxMarks": 2,
            "q": "Identify the invalid variable names from the following and state the reason: (a) 2nd_name  (b) total_marks  (c) def  (d) True_Flag",
            "expectedOutput": "Valid identifiers: 95 True",
            "acceptedOutputs": [
              "Valid identifiers: 95 True",
              "95 True",
              "(a), (c)",
              "(a) and (c)",
              "a, c",
              "2nd_name, def",
              "(a) 2nd_name, (c) def"
            ],
            "keywords": [
              "2nd_name",
              "def",
              "digit",
              "keyword"
            ],
            "hints": "Identifiers in Python cannot start with a digit (e.g. 2nd_name) and cannot be reserved language keywords (e.g. def).",
            "rubric": [
              "1 Mark: Identifying invalid identifiers (a) 2nd_name and (c) def.",
              "1 Mark: Reason: (a) starts with a digit; (c) \"def\" is a reserved Python keyword."
            ],
            "runnableCode": "# CBSE Identifiers Validation Test\ntotal_marks = 95\nTrue_Flag = True\nprint(\"Valid identifiers:\", total_marks, True_Flag)\n\n# The following lines raise SyntaxError in Python:\n# 2nd_name = \"Amit\"  # SyntaxError: invalid decimal literal\n# def = 10           # SyntaxError: invalid syntax",
            "ans": "Invalid identifiers: (a) 2nd_name — cannot start with a digit. (c) def — \"def\" is a reserved Python keyword. Valid identifiers: (b) total_marks and (d) True_Flag."
          }
        },
        {
          "id": "operators-and-precedence",
          "title": "Operators & Precedence Order",
          "badge": "High Frequency",
          "ncertRef": "Class 11 NCERT Ch 5, Section 5.5",
          "definition": "Operators are special symbols or keywords that perform specific mathematical or logical computations on operands. When expressions contain multiple operators, Python evaluates them according to strict operator precedence.",
          "syntax": "# Precedence Hierarchy (Highest to Lowest):\n# 1. ()                       [Parentheses]\n# 2. **                       [Exponentiation, right-to-left]\n# 3. +x, -x, ~x               [Unary plus, minus, bitwise NOT]\n# 4. *, /, //, %              [Multiplication, division, floor div, modulo]\n# 5. +, -                     [Binary addition, subtraction]\n# 6. <, <=, >, >=, ==, !=     [Relational comparisons]\n# 7. not, and, or             [Logical operators]",
          "rules": [
            "Float Division (/) always returns a float (e.g. 4 / 2 -> 2.0).",
            "Floor Division (//) truncates down to next lower integer (e.g. 7 // 2 -> 3; -7 // 2 -> -4).",
            "Modulo (%) computes remainder: a % b = a - (b * (a // b)) (e.g. 7 % 3 -> 1; -7 % 3 -> 2).",
            "Exponentiation (**) is right-associative: 2 ** 3 ** 2 evaluates as 2 ** (3 ** 2) = 2 ** 9 = 512, NOT (2**3)**2 = 64."
          ],
          "examTraps": [
            "⚠️ Forgetting that 7.0 // 2 produces 3.0 (float), not integer 3.",
            "⚠️ Assuming 2 ** 3 ** 2 is 64 (it is 512 due to right-associativity).",
            "⚠️ Forgetting that -7 // 2 evaluates to -4, NOT -3, because floor division rounds towards negative infinity."
          ],
          "markingCriteria": "1 mark for correct operator precedence step; 1 mark for exact final numeric data type (float vs int).",
          "codeExample": {
            "presetKey": "custom",
            "title": "Floor Division & Exponentiation Precedence",
            "code": "# CBSE Class 11 CS: Operator Precedence Dry Run\na = 2 ** 3 ** 2\nb = 7 // 2\nc = -7 // 2\nd = 4 / 2\nprint(\"a (2**3**2):\", a)\nprint(\"b (7//2):\", b)\nprint(\"c (-7//2):\", c)\nprint(\"d (4/2):\", d)",
            "explanation": "Step 1: 3**2 evaluates to 9; 2**9 evaluates to 512. Step 2: 7//2 evaluates to 3. Step 3: -7//2 floors to -4. Step 4: 4/2 yields float 2.0."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2024)",
            "maxMarks": 2,
            "q": "Evaluate the following Python expression: 12 + 3 * 4 ** 2 // 6 - 8",
            "expectedOutput": "12",
            "acceptedOutputs": [
              "12",
              "12.0"
            ],
            "keywords": [
              "12"
            ],
            "hints": "Evaluate according to precedence: 4**2 = 16, then 3*16 = 48, then 48//6 = 8, then 12 + 8 = 20, then 20 - 8 = 12.",
            "rubric": [
              "1 Mark: Correct intermediate evaluation (4**2=16 and 3*16//6=8).",
              "1 Mark: Correct final answer: 12."
            ],
            "runnableCode": "# CBSE Operator Precedence Evaluation\nres = 12 + 3 * 4 ** 2 // 6 - 8\nprint(res)",
            "ans": "Evaluation steps: 4**2 = 16 -> 3 * 16 = 48 -> 48 // 6 = 8 -> 12 + 8 = 20 -> 20 - 8 = 12. Final Output: 12"
          }
        },
        {
          "id": "object-model-and-mutability",
          "title": "Python Object Model (id, type, value) & Mutability",
          "badge": "Examiner Favorite",
          "ncertRef": "Class 11 NCERT Ch 5, Section 5.6",
          "definition": "Every data item in Python is an object stored in memory. Each object is defined by three fundamental attributes: Identity (its memory address via id()), Type (its class via type()), and Value (the state stored inside it).",
          "syntax": "# Object Inspection:\nx = 25\nprint(id(x))    # Unique integer memory address\nprint(type(x))  # <class 'int'>\nprint(x)        # 25 (the value)\n\n# Mutability:\n# Immutable: int, float, bool, str, tuple, frozenset\n# Mutable:   list, dict, set",
          "rules": [
            "Variables in Python do not store values directly; they store memory references (pointers) to heap objects.",
            "Immutable objects cannot have their contents modified in-place. Any modification creates a brand-new object with a new id().",
            "Mutable objects (lists, dictionaries) can be updated in-place without changing their object id().",
            "The \"==\" operator compares values; the \"is\" operator compares object identity (id(a) == id(b))."
          ],
          "examTraps": [
            "⚠️ Thinking strings or tuples can be modified: s = \"hello\"; s[0] = \"H\" raises TypeError: \"str\" object does not support item assignment.",
            "⚠️ Confusing \"a == b\" (same values) with \"a is b\" (same exact memory heap address)."
          ],
          "markingCriteria": "1 mark for defining id/type/value; 1 mark for correctly classifying mutable vs immutable types with memory reasoning.",
          "codeExample": {
            "presetKey": "aliasing",
            "title": "Mutability & Memory Aliasing Demonstration",
            "code": "# CBSE Class 11/12 CS: Memory Aliasing Verification\nlst1 = [10, 20, 30]\nlst2 = lst1\nlst2.append(99)\n\nprint(\"lst1:\", lst1)\nprint(\"lst2:\", lst2)\nprint(\"Shared memory heap?\", lst1 is lst2)",
            "explanation": "lst2 = lst1 creates an alias pointing to the same heap list. Calling append on lst2 mutates the underlying list in-place, modifying lst1 simultaneously."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2022)",
            "maxMarks": 2,
            "q": "What is the output of the following code snippet?\na = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)",
            "expectedOutput": "[1, 2, 3, 4]",
            "acceptedOutputs": [
              "[1, 2, 3, 4]",
              "[1,2,3,4]"
            ],
            "keywords": [
              "[1, 2, 3, 4]",
              "mutable",
              "alias",
              "reference"
            ],
            "hints": "Assignment \"b = a\" does not duplicate the list; it binds b to the same list in memory. Calling b.append(4) modifies a as well.",
            "rubric": [
              "1 Mark: Exact output [1, 2, 3, 4].",
              "1 Mark: Reasoning that lists are mutable and both variables reference the same object."
            ],
            "runnableCode": "# CBSE Object Model & Mutability\na = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)",
            "ans": "Output: [1, 2, 3, 4]\nReason: Lists are mutable. \"b = a\" assigns reference; both identifiers refer to the same list object in memory."
          }
        }
      ]
    },
    {
      "id": "ch6-flow-of-control",
      "num": "Class 11 • Ch 6",
      "title": "Flow of Control",
      "badge": "Core Dry-Run Engine",
      "summary": "Decision Making (if, if-elif-else), Iteration (for loops with range, while loops), Nested Loops, and Jump Statements.",
      "topics": [
        {
          "id": "conditional-branching",
          "title": "Conditionals (if, elif, else) & Short-Circuit Evaluation",
          "badge": "Exam Pillar",
          "ncertRef": "Class 11 NCERT Ch 6, Section 6.2",
          "definition": "Conditional statements alter the sequential flow of program execution by evaluating boolean test expressions. Only the first branch whose condition evaluates to True is executed; all subsequent elif/else blocks are skipped.",
          "syntax": "if condition_1:\n    statement_block_1\nelif condition_2:\n    statement_block_2\nelse:\n    default_statement_block",
          "rules": [
            "Indentation defines the block scope (standard: 4 spaces). Inconsistent indentation raises IndentationError.",
            "Colons (:) are mandatory after if, elif, and else statements.",
            "Python uses short-circuit evaluation: in \"A or B\", if A is True, B is never evaluated; in \"A and B\", if A is False, B is skipped.",
            "Truthy & Falsy: False, None, 0, 0.0, \"\", [], (), {} evaluate to False in boolean context. All non-zero, non-empty objects evaluate to True."
          ],
          "examTraps": [
            "⚠️ Writing \"=\" instead of \"==\" in if conditions: \"if x = 10:\" raises SyntaxError: invalid syntax.",
            "⚠️ Forgetting that multiple separate \"if\" statements evaluate independently, whereas \"if-elif\" stops at the first True branch."
          ],
          "markingCriteria": "1 mark for showing each condition evaluation (e.g. score >= 90 -> False); 1 mark for correct branch execution trace and final variable state.",
          "codeExample": {
            "presetKey": "ifElse",
            "title": "If-Elif-Else Grade Checker Dry Run",
            "code": "# CBSE Class 11: Conditional Grade Checker\nscore = 85\nif score >= 90:\n    grade = \"A\"\nelif score >= 80:\n    grade = \"B\"\nelse:\n    grade = \"C\"\nprint(\"Score:\", score, \"Grade:\", grade)",
            "explanation": "Step 1: score = 85. Step 2: if 85 >= 90 evaluates to False (skipped). Step 3: elif 85 >= 80 evaluates to True. Branch block executes, assigning grade = \"B\". Else is skipped."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2023)",
            "maxMarks": 2,
            "q": "Find the output of:\nx = 5\nif x < 10 and x > 2:\n    print(\"Condition Met\")\nelse:\n    print(\"Failed\")",
            "expectedOutput": "Condition Met",
            "acceptedOutputs": [
              "Condition Met",
              "\"Condition Met\""
            ],
            "keywords": [
              "Condition Met"
            ],
            "hints": "Evaluate each condition: 5 < 10 is True, and 5 > 2 is True. True and True is True, executing the if branch.",
            "rubric": [
              "1 Mark: Evaluating (5 < 10 and 5 > 2) as True.",
              "1 Mark: Printing \"Condition Met\"."
            ],
            "runnableCode": "# CBSE Conditionals Dry Run\nx = 5\nif x < 10 and x > 2:\n    print(\"Condition Met\")\nelse:\n    print(\"Failed\")",
            "ans": "Output: Condition Met\nReason: 5 < 10 is True, and 5 > 2 is True. True and True evaluates to True."
          }
        },
        {
          "id": "for-loops-and-range",
          "title": "For Loops & The range() Sequence Generator",
          "badge": "Highest Frequency",
          "ncertRef": "Class 11 NCERT Ch 6, Section 6.3",
          "definition": "A \"for\" loop in Python iterates over the elements of any sequence (range, string, list, tuple). The built-in range() function generates an immutable arithmetic sequence of integers on-demand.",
          "syntax": "# Three Signatures of range():\nrange(stop)               # start=0, step=+1. Generates 0 up to stop-1\nrange(start, stop)        # step=+1. Generates start up to stop-1\nrange(start, stop, step)  # Generates start, start+step... up to (stop - step direction)",
          "rules": [
            "The \"stop\" parameter is ALWAYS exclusive (never included in the generated sequence).",
            "Total iterations for positive step: count = max(0, ceil((stop - start) / step)).",
            "For negative step: start MUST be strictly greater than stop (e.g. range(5, 0, -1) yields 5, 4, 3, 2, 1). If start <= stop, range generates an empty sequence (0 iterations).",
            "Floating-point step raises TypeError: \"float\" object cannot be interpreted as an integer."
          ],
          "examTraps": [
            "⚠️ Assuming range(1, 5) includes 5 (it only produces 1, 2, 3, 4 — exactly 4 items!).",
            "⚠️ Writing range(1, 5, -1) and expecting reverse order (generates empty sequence, loop executes 0 times!).",
            "⚠️ Modifying the loop variable inside the for-loop body (e.g. i = i + 2) has NO effect on the next iteration because the for-loop rebinds i from the sequence generator."
          ],
          "markingCriteria": "1 mark for exact sequence items listed; 1 mark for correct final output lines and loop termination condition.",
          "codeExample": {
            "presetKey": "custom",
            "title": "Range Signatures & Reverse Step Dry Run",
            "code": "# CBSE Class 11 CS: range() Variations Dry Run\nprint(\"Forward range(1, 4):\")\nfor i in range(1, 4):\n    print(\"i =\", i)\n\nprint(\"\\nReverse range(5, 1, -1):\")\nfor r in range(5, 1, -1):\n    print(\"r =\", r)",
            "explanation": "Forward loop generates 1, 2, 3 (stop=4 exclusive). Reverse loop starts at 5 and steps down by 1 until stop=1 (exclusive), yielding 5, 4, 3, 2."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2024)",
            "maxMarks": 2,
            "q": "How many times will the following loop execute and what will it print?\nfor k in range(10, 2, -3):\n    print(k)",
            "expectedOutput": "10\n7\n4",
            "acceptedOutputs": [
              "10\n7\n4",
              "10 7 4",
              "10, 7, 4",
              "3 times: 10, 7, 4",
              "10\n7\n4\n"
            ],
            "keywords": [
              "10",
              "7",
              "4",
              "3"
            ],
            "hints": "range(10, 2, -3) generates sequence: 10, 7, 4. Stop value 2 is exclusive, so it stops after 3 iterations.",
            "rubric": [
              "1 Mark: Specifying 3 loop iterations.",
              "1 Mark: Outputting the sequence 10, 7, 4 on separate lines."
            ],
            "runnableCode": "# CBSE For Loop range() Step Dry Run\nfor k in range(10, 2, -3):\n    print(k)",
            "ans": "Executes 3 times.\nValues generated for k: 10, 7, 4. (Next value would be 1, which is <= stop 2, so loop terminates)."
          }
        },
        {
          "id": "while-loops",
          "title": "While Loops & Infinite Loop Prevention",
          "badge": "Core Syntax",
          "ncertRef": "Class 11 NCERT Ch 6, Section 6.4",
          "definition": "A while loop repeatedly executes a target statement block as long as a given boolean condition remains True. It is typically used for indefinite iteration when the number of repetitions is not known in advance.",
          "syntax": "initialization\nwhile condition:\n    loop_body\n    update_expression  # Crucial: must progress towards condition becoming False",
          "rules": [
            "Pre-test loop: the condition is evaluated BEFORE entering the body. If initially False, the loop executes 0 times.",
            "Loop variable update: the programmer must explicitly modify the condition variables inside the body; otherwise, an infinite loop occurs.",
            "The \"else\" clause attached to a while loop executes once when the condition becomes False, but is SKIPPED if loop exits via \"break\"."
          ],
          "examTraps": [
            "⚠️ Forgetting to update loop counter (e.g. missing i += 1), creating a frozen infinite loop that exhausts CPU steps.",
            "⚠️ Off-by-one errors in while conditions (e.g. while i < 5 vs while i <= 5)."
          ],
          "markingCriteria": "1 mark for identifying loop entry/exit condition values; 1 mark for calculating correct total iterations.",
          "codeExample": {
            "presetKey": "whileLoop",
            "title": "While Loop Countdown Dry Run",
            "code": "# CBSE Class 11: While Loop Countdown\ncount = 3\nwhile count > 0:\n    print(\"Countdown:\", count)\n    count -= 1\nprint(\"Blast off!\")",
            "explanation": "Round 1: count=3 (>0 True), prints 3, count becomes 2. Round 2: count=2 (>0 True), prints 2, count becomes 1. Round 3: count=1 (>0 True), prints 1, count becomes 0. Round 4: count=0 (>0 False), exits loop."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2022)",
            "maxMarks": 2,
            "q": "Find the output of:\nc = 0\nwhile c < 10:\n    c += 3\nprint(\"Final c:\", c)",
            "expectedOutput": "Final c: 12",
            "acceptedOutputs": [
              "Final c: 12",
              "Final c:12",
              "12"
            ],
            "keywords": [
              "12",
              "Final c: 12"
            ],
            "hints": "Trace c step by step: 0 -> 3 -> 6 -> 9 -> 12. At 12, (12 < 10) is False, so the loop terminates and prints Final c: 12.",
            "rubric": [
              "1 Mark: Tracing while loop additions to 12.",
              "1 Mark: Printing \"Final c: 12\"."
            ],
            "runnableCode": "# CBSE While Loop Exit Dry Run\nc = 0\nwhile c < 10:\n    c += 3\nprint(\"Final c:\", c)",
            "ans": "Output: Final c: 12\nTrace: c starts at 0 -> 3 -> 6 -> 9 -> 12 (12 < 10 is False, loop exits)."
          }
        },
        {
          "id": "nested-loops",
          "title": "Nested Loops & Star Patterns",
          "badge": "High Frequency Dry Run",
          "ncertRef": "Class 11 NCERT Ch 6, Section 6.5",
          "definition": "A nested loop is a loop placed inside the body of another loop. For each single iteration of the outer loop, the inner loop executes its entire sequence of iterations from start to finish.",
          "syntax": "for outer_var in outer_sequence:\n    # Executes once per outer step\n    for inner_var in inner_sequence:\n        # Executes (inner_count) times per outer step\n        statement_block\n    # Optional newline or separator after inner cycle completes",
          "rules": [
            "Total executions of the innermost block: Total = (Outer Iterations) × (Inner Iterations per outer step).",
            "Pattern printing relies on the \"end\" parameter in print(): print(\"*\", end=\" \") keeps output on the same line; print() prints a newline.",
            "Loop variables must have distinct identifiers (e.g. i for outer, j for inner)."
          ],
          "examTraps": [
            "⚠️ Using the same variable name for both outer and inner loops (e.g. for i in range(3): for i in range(2):), which corrupts the outer loop variable.",
            "⚠️ Forgetting print() after the inner loop, causing all pattern stars to print in one continuous horizontal line."
          ],
          "markingCriteria": "1 mark for outer vs inner loop trace table columns; 1 mark for exact spatial alignment of output pattern.",
          "codeExample": {
            "presetKey": "nestedLoops",
            "title": "Nested Loops with Formatted Output",
            "code": "# CBSE Class 11/12: Nested Loops with f-string output\nfor i in range(3):\n    print(\"hello\")\n    for j in range(2):\n        print(f\"  Inner loop: j = {j}\")\n    print(\"--- Outer loop ends ---\\n\")",
            "explanation": "Outer loop runs 3 times (i = 0, 1, 2). In each round, \"hello\" is printed, inner loop iterates twice (j = 0, 1), and then the separator is printed."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "3 Marks (CBSE 2023)",
            "maxMarks": 3,
            "q": "Draw the trace table and write the output of:\nfor i in range(1, 4):\n    for j in range(i):\n        print(j, end=\"\")\n    print()",
            "expectedOutput": "0\n01\n012",
            "acceptedOutputs": [
              "0\n01\n012",
              "0\n0 1\n0 1 2",
              "0 01 012"
            ],
            "keywords": [
              "0",
              "01",
              "012"
            ],
            "hints": "Outer loop i=1: j in range(1) -> 0. Outer loop i=2: j in range(2) -> 01. Outer loop i=3: j in range(3) -> 012.",
            "rubric": [
              "1 Mark: Iteration 1 prints \"0\".",
              "1 Mark: Iteration 2 prints \"01\".",
              "1 Mark: Iteration 3 prints \"012\"."
            ],
            "runnableCode": "# CBSE Nested Loops Pattern Dry Run\nfor i in range(1, 4):\n    for j in range(i):\n        print(j, end=\"\")\n    print()",
            "ans": "Output:\n0\n01\n012\nTrace: Round 1 (i=1): j in range(1) -> 0. Round 2 (i=2): j in range(2) -> 01. Round 3 (i=3): j in range(3) -> 012."
          }
        },
        {
          "id": "jump-statements",
          "title": "Jump Statements (break, continue, pass)",
          "badge": "Control Flow Modifiers",
          "ncertRef": "Class 11 NCERT Ch 6, Section 6.6",
          "definition": "Jump statements transfer execution control unconditionally. \"break\" terminates the loop immediately; \"continue\" skips the remainder of the current iteration and jumps to the next cycle; \"pass\" is a null statement (placeholder).",
          "syntax": "# break: Exits loop completely\nfor item in seq:\n    if condition:\n        break\n\n# continue: Skips remainder of this cycle\nfor item in seq:\n    if condition:\n        continue\n    do_work()",
          "rules": [
            "\"break\" terminates only the innermost loop in which it resides; outer loops continue running.",
            "\"continue\" skips only the current iteration; loop counter advances to the next item.",
            "If a loop contains a \"break\" that is triggered, the loop's \"else\" block is completely bypassed."
          ],
          "examTraps": [
            "⚠️ Expecting break inside a nested loop to exit both outer and inner loops (it only breaks out of the immediate inner loop!).",
            "⚠️ Writing code after break or continue inside the same block (dead code that can never execute)."
          ],
          "markingCriteria": "1 mark for stating difference between break and continue; 1 mark for exact dry run output.",
          "codeExample": {
            "presetKey": "custom",
            "title": "Break vs Continue in Action",
            "code": "# CBSE Class 11 CS: Break vs Continue Dry Run\nprint(\"Testing continue (skip even numbers):\")\nfor i in range(1, 6):\n    if i % 2 == 0:\n        continue\n    print(\"Odd:\", i)\n\nprint(\"\\nTesting break (exit when i == 4):\")\nfor j in range(1, 6):\n    if j == 4:\n        break\n    print(\"Num:\", j)",
            "explanation": "In loop 1, continue skips printing for 2 and 4. In loop 2, break exits as soon as j == 4, so only 1, 2, and 3 are printed."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2024)",
            "maxMarks": 2,
            "q": "Find the output:\nfor i in [1, 2, 3, 4, 5]:\n    if i == 3:\n        continue\n    if i == 5:\n        break\n    print(i, end=\" \")",
            "expectedOutput": "1 2 4",
            "acceptedOutputs": [
              "1 2 4",
              "1 2 4 ",
              "1, 2, 4",
              "1\n2\n4"
            ],
            "keywords": [
              "1 2 4"
            ],
            "hints": "When i == 3, continue skips print(). When i == 5, break terminates the loop immediately. Thus, 1 2 4 are printed.",
            "rubric": [
              "1 Mark: Correctly omitting 3 due to continue.",
              "1 Mark: Correctly breaking at 5 and printing \"1 2 4\"."
            ],
            "runnableCode": "# CBSE Jump Statements Dry Run\nfor i in [1, 2, 3, 4, 5]:\n    if i == 3:\n        continue\n    if i == 5:\n        break\n    print(i, end=\" \")",
            "ans": "Output: 1 2 4 \nExplanation: 3 is skipped by continue; 5 terminates loop via break; 1, 2, 4 are printed."
          }
        }
      ]
    },
    {
      "id": "ch7-functions",
      "num": "Class 11 • Ch 7 & Class 12 Unit 1",
      "title": "Functions & Scope Resolution",
      "badge": "Major 3-5 Mark Weightage",
      "summary": "Function definition (def), Arguments (Positional, Default, Keyword), Return values, LEGB Scope Resolution, and Recursion.",
      "topics": [
        {
          "id": "function-basics-and-arguments",
          "title": "Function Definition, Arguments & Default Parameters",
          "badge": "Core Paradigm",
          "ncertRef": "Class 11 NCERT Ch 7, Section 7.2 & 7.3",
          "definition": "A function is a named, reusable subprogram designed to perform a specific computational task. Functions provide modularity, eliminate code redundancy, and enforce separation of concerns.",
          "syntax": "def function_name(param1, param2=default_value):\n    \"\"\"Optional docstring.\"\"\"\n    statement_block\n    return result_value",
          "rules": [
            "Formal parameters: variables declared in function definition header.",
            "Actual parameters (arguments): values passed in during function call.",
            "Positional arguments must match the position and count of declared parameters.",
            "Default arguments MUST follow all non-default arguments in the function header (e.g. def fn(a, b=10): is valid; def fn(a=10, b): raises SyntaxError: non-default argument follows default argument)."
          ],
          "examTraps": [
            "⚠️ Declaring default argument before a non-default argument: def calc(tax=5, amount): raises SyntaxError.",
            "⚠️ Mutable default arguments (e.g. def add(x, lst=[]):) retain state between successive calls because default arguments are evaluated once at definition time."
          ],
          "markingCriteria": "1 mark for correct def header with parameter alignment; 1 mark for return statement syntax; 1 mark for correct call invocation.",
          "codeExample": {
            "presetKey": "funcCall",
            "title": "Function Call, Parameter Binding & Return Value",
            "code": "# CBSE Class 11/12: Function Scope & Parameters\ndef calc_total(price, tax_rate=0.05):\n    tax = price * tax_rate\n    final = price + tax\n    return final\n\nans1 = calc_total(100)        # Uses default tax_rate 0.05\nans2 = calc_total(100, 0.18)  # Overrides default with 0.18\nprint(\"Ans 1:\", ans1)\nprint(\"Ans 2:\", ans2)",
            "explanation": "Call 1 spawns a call frame with price=100 and tax_rate=0.05, returning 105.0. Call 2 passes explicit tax_rate=0.18, returning 118.0. Call frames pop off stack upon return."
          },
          "practiceQuestion": {
            "type": "error",
            "marks": "2 Marks (CBSE 2023)",
            "maxMarks": 2,
            "q": "Find the error in the following function header and correct it:\ndef interest(rate=0.08, principal, time):",
            "expectedOutput": "Interest: 1600.0",
            "acceptedOutputs": [
              "Interest: 1600.0",
              "1600.0",
              "def interest(principal, time, rate=0.08):",
              "def interest(principal, time, rate=0.08)"
            ],
            "keywords": [
              "default",
              "non-default",
              "follow",
              "def interest(principal, time, rate=0.08)"
            ],
            "hints": "In Python, positional non-default parameters cannot follow default parameters. Move rate=0.08 to the end.",
            "rubric": [
              "1 Mark: Stating that non-default parameters cannot follow default parameters.",
              "1 Mark: Corrected definition: def interest(principal, time, rate=0.08):"
            ],
            "runnableCode": "# CBSE Function Default Parameter Correction\ndef interest(principal, time, rate=0.08):\n    si = (principal * rate * time)\n    return si\n\nprint(\"Interest:\", interest(10000, 2))",
            "ans": "Error: Non-default arguments (principal, time) cannot follow a default argument (rate=0.08).\nCorrection: def interest(principal, time, rate=0.08):"
          }
        },
        {
          "id": "scope-and-legb",
          "title": "Variable Scope & The LEGB Resolution Rule",
          "badge": "Examiner Favorite 3-Mark",
          "ncertRef": "Class 11 NCERT Ch 7, Section 7.5 & Class 12 Unit 1",
          "definition": "Scope refers to the region of program code where an identifier is accessible and bound. Python resolves variable names using the LEGB hierarchy: Local -> Enclosing -> Global -> Built-in.",
          "syntax": "# LEGB Resolution Priority:\n# 1. Local (L): Inside the current function\n# 2. Enclosing (E): Inside enclosing def of nested functions\n# 3. Global (G): Top-level module variables\n# 4. Built-in (B): Python pre-loaded names (len, range, print)\n\n# To modify global inside function:\nglobal var_name",
          "rules": [
            "Reading a global variable inside a function is allowed without \"global\" keyword.",
            "Modifying or assigning to a global variable inside a function requires the \"global\" declaration. Without it, Python creates a new LOCAL variable that shadows the global.",
            "If you read a variable and then assign to it inside the same function without global, Python raises UnboundLocalError: local variable referenced before assignment."
          ],
          "examTraps": [
            "⚠️ Modifying a global variable without \"global var\" declaration: x = 10; def fn(): x = x + 1 raises UnboundLocalError!",
            "⚠️ Assuming local variables exist after function returns (local frame is destroyed, identifier becomes undefined)."
          ],
          "markingCriteria": "1 mark for expanding LEGB; 1 mark for explaining \"global\" keyword; 1 mark for correct dry run output showing local shadowing.",
          "codeExample": {
            "presetKey": "custom",
            "title": "Local Shadowing vs Global Keyword",
            "code": "# CBSE Class 12: Scope Resolution (LEGB) Dry Run\ntotal = 100\n\ndef test_shadow():\n    total = 25  # Local variable; shadows global\n    print(\"Inside test_shadow:\", total)\n\ndef test_global():\n    global total\n    total += 50 # Mutates global directly\n    print(\"Inside test_global:\", total)\n\ntest_shadow()\nprint(\"After test_shadow:\", total)\ntest_global()\nprint(\"After test_global:\", total)",
            "explanation": "test_shadow defines a local total=25, leaving global total=100 unaffected. test_global declares global total and updates it to 150."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "3 Marks (CBSE 2024)",
            "maxMarks": 3,
            "q": "Find the output:\nx = 50\ndef change(x):\n    x = x * 2\n    print(\"Inside:\", x)\nchange(x)\nprint(\"Outside:\", x)",
            "expectedOutput": "Inside: 100\nOutside: 50",
            "acceptedOutputs": [
              "Inside: 100\nOutside: 50",
              "Inside: 100 Outside: 50",
              "Inside:100\nOutside:50"
            ],
            "keywords": [
              "Inside: 100",
              "Outside: 50"
            ],
            "hints": "x is passed by value (integers are immutable). Reassigning x inside creates a local identifier; global x stays 50.",
            "rubric": [
              "1.5 Marks: Inside: 100 (local variable computation).",
              "1.5 Marks: Outside: 50 (global variable unchanged)."
            ],
            "runnableCode": "# CBSE Scope LEGB Rule Dry Run\nx = 50\ndef change(x):\n    x = x * 2\n    print(\"Inside:\", x)\n\nchange(x)\nprint(\"Outside:\", x)",
            "ans": "Output:\nInside: 100\nOutside: 50\nReason: Integers are immutable. Passing x passes its value; modifying x inside creates a local identifier that leaves the global x untouched."
          }
        },
        {
          "id": "recursion",
          "title": "Recursion & Call Stack Execution",
          "badge": "High Value 3-Mark",
          "ncertRef": "Class 11 NCERT Ch 7, Section 7.6 & Class 12 Unit 1",
          "definition": "Recursion is a programming technique in which a function calls itself directly or indirectly to solve a smaller subproblem of the original task. Every valid recursive function requires a base case to terminate execution.",
          "syntax": "def recursive_function(n):\n    # 1. Base Case (Must return without recurring)\n    if n <= 1:\n        return 1\n    # 2. Recursive Step (Must progress towards base case)\n    return n * recursive_function(n - 1)",
          "rules": [
            "Base Case: A condition that stops recursion. Without it, recursion continues indefinitely until hitting RecursionError: maximum recursion depth exceeded.",
            "Call Stack: Each recursive invocation pushes a new call frame onto the call stack with its own private arguments and local variables.",
            "Unwinding: When the base case is reached, call frames return their computed values in reverse order (LIFO - Last In, First Out)."
          ],
          "examTraps": [
            "⚠️ Missing base case or condition that never triggers (e.g. n - 1 when n was already negative), crashing with maximum recursion depth exceeded.",
            "⚠️ Forgetting to return the result of the recursive call: \"recursive_fn(n-1)\" instead of \"return recursive_fn(n-1)\", which returns None."
          ],
          "markingCriteria": "1 mark for base case identification; 1 mark for correct call stack depth trace; 1 mark for final return value.",
          "codeExample": {
            "presetKey": "recursion",
            "title": "Factorial fact(4) Call Stack Deep Dive",
            "code": "# CBSE Class 11/12: Recursion Factorial\ndef fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\n\nans = fact(4)\nprint(\"Factorial of 4 is:\", ans)",
            "explanation": "fact(4) calls fact(3) -> fact(2) -> fact(1) (stack depth reaches 4). fact(1) returns 1; unwinding: 2*1=2 -> 3*2=6 -> 4*6=24. Final answer: 24."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "3 Marks (CBSE 2022)",
            "maxMarks": 3,
            "q": "What will be printed by the following recursive function for n = 3?\ndef countdown(n):\n    if n == 0:\n        print(\"Go!\")\n        return\n    print(n)\n    countdown(n - 1)\ncountdown(3)",
            "expectedOutput": "3\n2\n1\nGo!",
            "acceptedOutputs": [
              "3\n2\n1\nGo!",
              "3 2 1 Go!"
            ],
            "keywords": [
              "3",
              "2",
              "1",
              "Go!"
            ],
            "hints": "Call countdown(3) -> prints 3, calls countdown(2) -> prints 2, calls countdown(1) -> prints 1, calls countdown(0) -> prints Go!.",
            "rubric": [
              "1.5 Marks: Printing 3, 2, 1 in descending sequence.",
              "1.5 Marks: Printing \"Go!\" when reaching base condition n == 0."
            ],
            "runnableCode": "# CBSE Recursion Call Stack Dry Run\ndef countdown(n):\n    if n == 0:\n        print(\"Go!\")\n        return\n    print(n)\n    countdown(n - 1)\n\ncountdown(3)",
            "ans": "Output:\n3\n2\n1\nGo!\nExplanation: Each frame prints n and then calls countdown with n - 1 until n == 0 prints \"Go!\"."
          }
        }
      ]
    },
    {
      "id": "ch8-strings",
      "num": "Class 11 • Ch 8",
      "title": "Strings in Python",
      "badge": "CBSE String Processing",
      "summary": "String Indexing, Slicing [start:stop:step], Immutability, String Operators (+, *), and Standard Methods.",
      "topics": [
        {
          "id": "string-indexing-and-slicing",
          "title": "String Indexing & Slicing [start:stop:step]",
          "badge": "Highest Frequency Output Q",
          "ncertRef": "Class 11 NCERT Ch 8, Section 8.2 & 8.3",
          "definition": "A string in Python is an immutable sequence of Unicode characters. Slicing extracts a substring using the extended slice syntax string[start:stop:step].",
          "syntax": "# Indexing:\n# Forward:  0   1   2   3   4\n# String:   P   Y   T   H   O   N\n# Backward: -6 -5  -4  -3  -2  -1\n\ns = \"PYTHON\"\nsub1 = s[1:4]      # 'YTH' (stop=4 exclusive)\nsub2 = s[::2]      # 'PTO' (every 2nd character)\nsub3 = s[::-1]     # 'NOHTYP' (reverses string)",
          "rules": [
            "Forward indexing starts at 0; backward indexing starts at -1 (last character).",
            "In s[start:stop], stop is EXCLUSIVE. Length of slice = stop - start (when step=1).",
            "Default values: start defaults to 0 (or -1 if step < 0); stop defaults to len(s) (or before index 0 if step < 0); step defaults to +1.",
            "Reversing a string idiomatically: s[::-1]."
          ],
          "examTraps": [
            "⚠️ Thinking s[1:5] includes index 5 (it extracts indices 1, 2, 3, 4 only).",
            "⚠️ Out-of-bounds indexing (s[100]) raises IndexError, BUT out-of-bounds slicing (s[1:100]) does NOT raise an error (it gracefully returns up to string end)."
          ],
          "markingCriteria": "1 mark for correct substring boundary; 1 mark for correct step progression; 1 mark for reversed step handling.",
          "codeExample": {
            "presetKey": "custom",
            "title": "String Slicing Masterclass Dry Run",
            "code": "# CBSE Class 11 CS: String Slicing Variations\ns = \"COMPUTER\"\nprint(\"1. s[0:4]   :\", s[0:4])\nprint(\"2. s[3:]    :\", s[3:])\nprint(\"3. s[:4]    :\", s[:4])\nprint(\"4. s[1:7:2] :\", s[1:7:2])\nprint(\"5. s[::-1]  :\", s[::-1])",
            "explanation": "s[0:4] extracts COMP. s[3:] extracts PUTER. s[:4] extracts COMP. s[1:7:2] extracts indices 1, 3, 5 -> OPT. s[::-1] reverses to RETUPMOC."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2024)",
            "maxMarks": 2,
            "q": "Given string S = \"Welcome2026\", what is the output of:\nprint(S[3:7])\nprint(S[-4:])",
            "expectedOutput": "come\n2026",
            "acceptedOutputs": [
              "come\n2026",
              "come 2026"
            ],
            "keywords": [
              "come",
              "2026"
            ],
            "hints": "S[3:7] takes characters at indices 3, 4, 5, 6 (\"come\"). S[-4:] takes the last 4 characters (\"2026\").",
            "rubric": [
              "1 Mark: S[3:7] gives \"come\".",
              "1 Mark: S[-4:] gives \"2026\"."
            ],
            "runnableCode": "# CBSE String Slicing Dry Run\nS = \"Welcome2026\"\nprint(S[3:7])\nprint(S[-4:])",
            "ans": "Output:\ncome\n2026\nExplanation: S[3:7] extracts indices 3,4,5,6 (\"come\"). S[-4:] extracts last 4 characters (\"2026\")."
          }
        },
        {
          "id": "string-immutability-and-methods",
          "title": "String Immutability & Essential Methods",
          "badge": "Examiner Trap",
          "ncertRef": "Class 11 NCERT Ch 8, Section 8.4",
          "definition": "Strings are immutable: once allocated, individual characters cannot be changed or reassigned. All string methods return a newly created string object, leaving the original string unmodified.",
          "syntax": "s = \"cbse python\"\ns.upper()           # Returns 'CBSE PYTHON'\ns.title()           # Returns 'Cbse Python'\ns.isdigit()         # True if all characters are digits\ns.isalpha()         # True if all characters are alphabetic\ns.split(\" \")        # Splits into list of words: ['cbse', 'python']\n\"-\".join(['a','b']) # Joins sequence with delimiter: 'a-b'",
          "rules": [
            "Item assignment: s[0] = \"A\" raises TypeError: \"str\" object does not support item assignment.",
            "To modify a string, you must rebind the variable to a new slice or method result (e.g. s = \"A\" + s[1:]).",
            "Methods like s.replace(\"a\", \"b\") do NOT modify s in-place; you must assign the result: s = s.replace(\"a\", \"b\")."
          ],
          "examTraps": [
            "⚠️ Calling s.replace() without reassigning and expecting s to change: s = \"apple\"; s.replace(\"a\", \"b\"); print(s) still prints \"apple\"!",
            "⚠️ Forgetting that split() returns a list of strings, while join() takes an iterable and returns a single string."
          ],
          "markingCriteria": "1 mark for stating string immutability; 1 mark for correct method return value without in-place mutation.",
          "codeExample": {
            "presetKey": "custom",
            "title": "String Methods & Immutability Demonstration",
            "code": "# CBSE Class 11 CS: String Methods & Rebinding\nmsg = \"cbse examination 2026\"\nwords = msg.split()\nprint(\"Words list:\", words)\n\n# Immutability proof:\ncap_msg = msg.upper()\nprint(\"Original msg:\", msg)     # Unchanged!\nprint(\"Capitalized :\", cap_msg) # New string!",
            "explanation": "msg.split() breaks the string at spaces into a list. msg.upper() returns a new uppercase string; original msg remains unchanged due to immutability."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2023)",
            "maxMarks": 2,
            "q": "Find the output:\ntext = \"AISSCE\"\ntext.lower()\nprint(text)",
            "expectedOutput": "AISSCE",
            "acceptedOutputs": [
              "AISSCE",
              "\"AISSCE\""
            ],
            "keywords": [
              "AISSCE",
              "immutable"
            ],
            "hints": "Strings are immutable! Calling text.lower() computes \"aissce\", but does NOT modify text because the result was not reassigned.",
            "rubric": [
              "1 Mark: Outputting \"AISSCE\" (unchanged uppercase).",
              "1 Mark: Reasoning that strings are immutable and cannot be mutated in place."
            ],
            "runnableCode": "# CBSE String Immutability Trap Dry Run\ntext = \"AISSCE\"\ntext.lower()\nprint(text)",
            "ans": "Output: AISSCE\nReason: Strings are immutable. \"text.lower()\" returns a new string but does not modify \"text\" in-place because the return value was not reassigned."
          }
        }
      ]
    },
    {
      "id": "ch9-10-collections",
      "num": "Class 11 • Ch 9 & 10",
      "title": "Lists, Tuples & Dictionaries",
      "badge": "Major 5-Mark Weightage",
      "summary": "Mutable Lists vs Immutable Tuples, List Aliasing & Slicing, Dictionary Key-Value Mappings, and Mutation Operations.",
      "topics": [
        {
          "id": "lists-mutability-and-methods",
          "title": "Lists: In-Place Mutation, Aliasing & Copying",
          "badge": "Crucial Concept",
          "ncertRef": "Class 11 NCERT Ch 9, Section 9.2 & 9.4",
          "definition": "A list is a mutable, ordered sequence of items enclosed in square brackets []. Because lists are mutable, their elements can be updated, appended, inserted, or removed in-place without altering the list's memory address.",
          "syntax": "lst = [10, 20, 30]\nlst.append(40)       # Appends 40 to end in-place: [10, 20, 30, 40]\nlst.insert(1, 15)    # Inserts 15 at index 1: [10, 15, 20, 30, 40]\nlst.pop()            # Removes and returns last element (40)\nlst.pop(0)           # Removes element at index 0\ndel lst[1]           # Deletes element at index 1\n\n# Aliasing vs Cloning:\nalias = lst          # Shared heap object (mutating alias changes lst!)\nclone = lst[:]       # Shallow copy (independent new list object)",
          "rules": [
            "Aliasing (b = a): Both identifiers point to the identical memory heap object (id(a) == id(b)). Mutating b modifies a.",
            "Cloning (b = a[:] or b = a.copy()): Creates an independent copy with its own unique memory address (id(a) != id(b)).",
            "List mutation methods (append, extend, sort, reverse) return None. Writing \"lst = lst.append(5)\" overwrites lst with None!"
          ],
          "examTraps": [
            "⚠️ Writing \"lst = lst.sort()\" or \"lst = lst.append(x)\" — this sets lst to None because in-place mutation methods return None!",
            "⚠️ Not realizing that assigning a list to another variable (b = a) shares the exact same list in memory."
          ],
          "markingCriteria": "1 mark for identifying list aliasing; 1 mark for in-place mutation vs re-binding; 1 mark for exact final list contents.",
          "codeExample": {
            "presetKey": "aliasing",
            "title": "List Aliasing vs Independent Clone Dry Run",
            "code": "# CBSE Class 11/12: List Aliasing vs Copy\norig = [1, 2, 3]\nalias = orig        # Shared memory reference\nclone = orig[:]     # Independent clone\n\nalias.append(99)\nclone.append(777)\n\nprint(\"Original list:\", orig)\nprint(\"Alias list   :\", alias)\nprint(\"Cloned list  :\", clone)",
            "explanation": "alias.append(99) mutates the underlying list, so orig becomes [1, 2, 3, 99]. clone is an independent list, so clone.append(777) leaves orig unaffected."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2024)",
            "maxMarks": 2,
            "q": "What is the output of the following code?\nL1 = [10, 20, 30]\nL2 = L1\nL1 = L1 + [40]\nprint(L1)\nprint(L2)",
            "expectedOutput": "[10, 20, 30, 40]\n[10, 20, 30]",
            "acceptedOutputs": [
              "[10, 20, 30, 40]\n[10, 20, 30]",
              "[10,20,30,40]\n[10,20,30]"
            ],
            "keywords": [
              "[10, 20, 30, 40]",
              "[10, 20, 30]"
            ],
            "hints": "L1 + [40] creates a NEW list and assigns it to L1. L2 continues pointing to the original heap list [10, 20, 30].",
            "rubric": [
              "1 Mark: L1 is [10, 20, 30, 40].",
              "1 Mark: L2 remains [10, 20, 30]."
            ],
            "runnableCode": "# CBSE List Concatenation vs Mutation\nL1 = [10, 20, 30]\nL2 = L1\nL1 = L1 + [40]\nprint(L1)\nprint(L2)",
            "ans": "Output:\n[10, 20, 30, 40]\n[10, 20, 30]\nExplanation: \"L1 + [40]\" creates a brand-new list object and re-binds L1. L2 continues pointing to the original list."
          }
        },
        {
          "id": "tuples-immutability",
          "title": "Tuples: Immutability, Packing & Unpacking",
          "badge": "Key Contrast",
          "ncertRef": "Class 11 NCERT Ch 10, Section 10.1",
          "definition": "A tuple is an immutable, ordered sequence of items enclosed in parentheses (). Once created, elements of a tuple cannot be reassigned, added, or deleted.",
          "syntax": "t1 = (10, 20, 30)\nsingle = (5,)        # Note trailing comma! (5) without comma is an int\na, b, c = t1         # Tuple unpacking: a=10, b=20, c=30",
          "rules": [
            "Single-element tuple syntax requires a comma: t = (10,) is a tuple; t = (10) is an integer.",
            "Tuples are immutable: t[0] = 99 raises TypeError: \"tuple\" object does not support item assignment.",
            "Tuples can contain mutable objects: if a tuple contains a list (e.g. t = (1, [2, 3])), the inner list CAN be mutated in-place."
          ],
          "examTraps": [
            "⚠️ Writing t = (5) and expecting type(t) to be tuple (it is type int!).",
            "⚠️ Trying to use append() or pop() on tuples (tuples do not have mutation methods)."
          ],
          "markingCriteria": "1 mark for defining single element tuple comma rule; 1 mark for tuple immutability proof.",
          "codeExample": {
            "presetKey": "custom",
            "title": "Tuple Creation, Unpacking & Immutability",
            "code": "# CBSE Class 11 CS: Tuple Operations Dry Run\nt_single = (42,)\nprint(\"Type of (42,) :\", type(t_single))\n\nt_val = (42)\nprint(\"Type of (42)  :\", type(t_val))\n\n# Tuple unpacking:\npoint = (15, 25)\nx, y = point\nprint(\"Unpacked: x =\", x, \"y =\", y)",
            "explanation": "Demonstrates the essential comma syntax for single-element tuples and clean unpacking into variables x and y."
          },
          "practiceQuestion": {
            "type": "error",
            "marks": "2 Marks (CBSE 2023)",
            "maxMarks": 2,
            "q": "Differentiate between (10) and (10,) in Python with respect to their data types.",
            "expectedOutput": "Type of (10) : <class 'int'>\nType of (10,): <class 'tuple'>",
            "acceptedOutputs": [
              "(10) is int, (10,) is tuple",
              "int and tuple",
              "int\ntuple",
              "int, tuple"
            ],
            "keywords": [
              "int",
              "tuple",
              "comma"
            ],
            "hints": "(10) is an integer enclosed in parentheses for expression grouping. (10,) has a trailing comma, which defines a single-element tuple.",
            "rubric": [
              "1 Mark: Identifying (10) as integer (type int).",
              "1 Mark: Identifying (10,) as single-element tuple (type tuple) due to trailing comma."
            ],
            "runnableCode": "# CBSE Single-Element Tuple Demonstration\nt1 = (10)\nt2 = (10,)\nprint(\"Type of (10) :\", type(t1))\nprint(\"Type of (10,):\", type(t2))",
            "ans": "(10) is evaluated as an integer in parentheses (type: int).\n(10,) is evaluated as a single-element tuple due to the trailing comma (type: tuple)."
          }
        },
        {
          "id": "dictionaries-key-value",
          "title": "Dictionaries: Key-Value Mappings & Operations",
          "badge": "Major 3-Mark Weightage",
          "ncertRef": "Class 11 NCERT Ch 10, Section 10.3",
          "definition": "A dictionary is a mutable, unordered (ordered since Python 3.7) collection of key-value pairs enclosed in curly braces {}. Keys must be unique and immutable; values can be of any data type.",
          "syntax": "student = {\"roll\": 101, \"name\": \"Aarav\", \"marks\": 95}\nprint(student[\"name\"])         # 'Aarav' (raises KeyError if key missing)\nprint(student.get(\"age\", 18))  # Returns default 18 if 'age' missing\nstudent[\"grade\"] = \"A\"         # Adds new key-value pair\nstudent[\"marks\"] = 98          # Updates existing key in-place\ndel student[\"roll\"]            # Deletes key 'roll'",
          "rules": [
            "Keys must be of an immutable type (int, float, str, tuple). Lists or dictionaries CANNOT be dictionary keys (raises TypeError: unhashable type).",
            "Keys must be unique: if duplicate keys are specified, the last value overwrites earlier values.",
            "Accessing a non-existent key via dict[key] raises KeyError. Accessing via dict.get(key, default) safely returns the default without error."
          ],
          "examTraps": [
            "⚠️ Using a list as a dictionary key: d = {[1, 2]: \"item\"} raises TypeError: unhashable type: \"list\".",
            "⚠️ Forgetting that iterating over a dictionary (\"for k in d:\") iterates over the KEYS, not values."
          ],
          "markingCriteria": "1 mark for valid key data type rule; 1 mark for get() vs indexing difference; 1 mark for correct dictionary mutation trace.",
          "codeExample": {
            "presetKey": "custom",
            "title": "Dictionary Manipulation & Methods Dry Run",
            "code": "# CBSE Class 11 CS: Dictionary Operations\nrecord = {\"id\": 101, \"name\": \"Priya\", \"score\": 88}\n\n# Mutating in-place\nrecord[\"score\"] = 94\nrecord[\"city\"] = \"Delhi\"\n\nprint(\"Updated Record:\", record)\nprint(\"Keys list     :\", list(record.keys()))\nprint(\"Values list   :\", list(record.values()))",
            "explanation": "record[\"score\"] modifies existing key 88 -> 94. record[\"city\"] inserts a new key-value pair. Dictionaries mutate in-place without changing memory identity."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE 2024)",
            "maxMarks": 2,
            "q": "Find the output:\nd = {\"A\": 10, \"B\": 20}\\nd[\"A\"] = d[\"A\"] + 5\\nd[\"C\"] = 30\\nprint(len(d), d[\"A\"])",
            "expectedOutput": "3 15",
            "acceptedOutputs": [
              "3 15",
              "3, 15",
              "len: 3, d[\"A\"]: 15"
            ],
            "keywords": [
              "3",
              "15"
            ],
            "hints": "d[\"A\"] becomes 10 + 5 = 15. Adding key \"C\" brings the dictionary length to 3.",
            "rubric": [
              "1 Mark: len(d) evaluates to 3.",
              "1 Mark: d[\"A\"] evaluates to 15."
            ],
            "runnableCode": "# CBSE Dictionary Key Mutation & Insert\nd = {\"A\": 10, \"B\": 20}\nd[\"A\"] = d[\"A\"] + 5\nd[\"C\"] = 30\nprint(len(d), d[\"A\"])",
            "ans": "Output: 3 15\nReason: d[\"A\"] is updated to 10 + 5 = 15. New key \"C\" is added, so total length is 3."
          }
        }
      ]
    },
    {
      "id": "ch12-stacks",
      "num": "Class 12 • Unit 3",
      "title": "Data Structures — Linear Stacks",
      "badge": "Compulsory 3-Mark Board Question",
      "summary": "LIFO Principle, Top Pointer, Stack Operations using Python Lists (Push, Pop, Peek, Display), Overflow and Underflow.",
      "topics": [
        {
          "id": "stack-lifo-operations",
          "title": "Stack Operations (Push, Pop, Peek, Status) using Lists",
          "badge": "Compulsory Board Question",
          "ncertRef": "Class 12 NCERT Unit 3, Section 3.1 & 3.2",
          "definition": "A stack is a linear data structure that follows the LIFO (Last In, First Out) principle, where elements are inserted and deleted from only one designated end called the TOP of the stack.",
          "syntax": "# CBSE Class 12 Standard Stack Implementation:\ndef isEmpty(stack):\n    return len(stack) == 0\n\ndef push(stack, item):\n    stack.append(item)  # Top of stack is end of list\n\ndef pop(stack):\n    if isEmpty(stack):\n        return \"Underflow\"\n    return stack.pop()  # Removes item from top (end of list)\n\ndef peek(stack):\n    if isEmpty(stack):\n        return None\n    return stack[-1]    # Top item without removing",
          "rules": [
            "LIFO: The element inserted last is the first one to be removed.",
            "Underflow: Attempting to delete (pop) an element from an empty stack (len(stack) == 0).",
            "Overflow: Attempting to insert (push) into a full stack (applies to fixed-size arrays; Python lists expand dynamically).",
            "CBSE convention: The TOP of the stack is mapped to the END of the Python list (index len(stack) - 1) for O(1) amortized push and pop using list.append() and list.pop()."
          ],
          "examTraps": [
            "⚠️ Popping from index 0 instead of the end: stack.pop(0) operates at O(N) time and violates the standard CBSE board stack convention!",
            "⚠️ Forgetting to check for Underflow before calling pop(), which causes IndexError: pop from empty list."
          ],
          "markingCriteria": "1 mark for Underflow condition check; 1 mark for correct push/append operation; 1 mark for correct pop and return statement.",
          "codeExample": {
            "presetKey": "stackDS",
            "title": "CBSE Class 12 Stack Implementation Dry Run",
            "code": "# CBSE Class 12 CS: Linear Stack (LIFO)\nstack = []\n\ndef push_item(stk, item):\n    stk.append(item)\n    print(\"Pushed:\", item)\n\ndef pop_item(stk):\n    if len(stk) == 0:\n        return \"Underflow\"\n    return stk.pop()\n\npush_item(stack, 10)\npush_item(stack, 20)\npush_item(stack, 30)\n\npopped = pop_item(stack)\nprint(\"Popped item:\", popped)\nprint(\"Remaining Stack (Top is right):\", stack)",
            "explanation": "Items 10, 20, 30 are pushed in order. Calling pop() removes 30 (the last inserted item, LIFO), leaving [10, 20] in the stack."
          },
          "practiceQuestion": {
            "type": "code",
            "marks": "3 Marks (CBSE 2024)",
            "maxMarks": 3,
            "q": "Write functions in Python to perform push and pop operations on a stack named \"Books\", containing book titles, with Underflow check on pop.",
            "expectedOutput": "Stack: ['Python', 'Data Structures']\nPopped: Data Structures\nRemaining: ['Python']",
            "acceptedOutputs": [
              "Data Structures",
              "Stack: ['Python', 'Data Structures']"
            ],
            "keywords": [
              "append",
              "pop",
              "Underflow",
              "len"
            ],
            "hints": "For Push: Books.append(title). For Pop: check if len(Books) == 0; if yes, print \"Underflow\", else return Books.pop().",
            "rubric": [
              "1 Mark: Push() using list.append().",
              "1.5 Marks: Pop() with underflow condition check when len(Books) == 0.",
              "0.5 Mark: Returning or printing the popped element."
            ],
            "runnableCode": "# CBSE Class 12 Stack (LIFO) Test Harness\ndef Push(Books, title):\n    Books.append(title)\n\ndef Pop(Books):\n    if len(Books) == 0:\n        print(\"Underflow\")\n        return None\n    return Books.pop()\n\nBooks = []\nPush(Books, \"Python\")\nPush(Books, \"Data Structures\")\nprint(\"Stack:\", Books)\npopped = Pop(Books)\nprint(\"Popped:\", popped)\nprint(\"Remaining:\", Books)",
            "ans": "def Push(Books, title):\n    Books.append(title)\n\ndef Pop(Books):\n    if len(Books) == 0:\n        print(\"Underflow\")\n        return None\n    return Books.pop()"
          }
        }
      ]
    },
    {
      "id": "ch12-file-handling",
      "num": "Class 12 • Unit 2",
      "title": "Data File Handling (Text, Binary, CSV)",
      "badge": "Major 8-10 Mark Section",
      "summary": "File Streams, Modes (r, w, a, rb, wb), Text processing (read, readline, readlines, tell, seek), Binary Pickle serialization, and Tabular CSV processing.",
      "topics": [
        {
          "id": "text-file-operations",
          "title": "Text Files: Opening Modes, Reading, Writing & Stream Pointers",
          "badge": "Highest Frequency 3-Mark",
          "ncertRef": "Class 12 NCERT Unit 2, Section 2.2 & 2.3",
          "definition": "A text file stores data as a sequence of human-readable ASCII or Unicode characters terminated by EOL (End of Line) characters. Python provides built-in stream handling via open() and automatic cleanup via the \"with\" context manager.",
          "syntax": "# Text File Modes:\n# 'r'  : Read only (File MUST exist; raises FileNotFoundError if missing)\n# 'w'  : Write only (Overwrites existing file or creates new file)\n# 'a'  : Append (Writes data to end of file without truncating)\n# 'r+' : Read and Write (Pointer starts at beginning)\n\nwith open(\"notes.txt\", \"w\") as f:\n    f.write(\"Line 1\\n\")\n    f.writelines([\"Line 2\\n\", \"Line 3\\n\"])\n\nwith open(\"notes.txt\", \"r\") as f:\n    pos = f.tell()      # Returns current byte offset (0)\n    text = f.read()     # Reads entire file content as string\n    f.seek(0)           # Repositions stream pointer to beginning\n    lines = f.readlines() # Reads all lines into a list of strings",
          "rules": [
            "read(n) reads at most n characters. read() without arguments reads the entire file content into memory.",
            "readline() reads a single line up to and including the newline character \"\\n\". Returns an empty string \"\" at EOF.",
            "readlines() reads all remaining lines and returns them as a list of strings [line1, line2, ...].",
            "tell() returns an integer representing the current byte position of the file pointer.",
            "seek(offset, whence) moves the file pointer. In text mode, whence can only be 0 (beginning of file)."
          ],
          "examTraps": [
            "⚠️ Forgetting that opening in \"w\" mode immediately truncates/erases the file content to 0 bytes upon opening!",
            "⚠️ Calling readlines() after read() without seeking: read() moves the pointer to EOF, so a subsequent readlines() returns an empty list []!",
            "⚠️ Forgetting that f.write() does NOT automatically add a newline character; you must include \"\\n\" explicitly."
          ],
          "markingCriteria": "1 mark for correct mode string ('r', 'w', 'a'); 1 mark for correct read/write method choice; 1 mark for pointer manipulation (seek/tell).",
          "codeExample": {
            "presetKey": "custom",
            "title": "Text File Stream & Pointer Simulation",
            "code": "# CBSE Class 12: Text File Stream Processing\ndata_lines = [\"CBSE Class 12 Computer Science\\n\", \"File Handling Chapter\\n\", \"Important for Board Exams\\n\"]\n\n# Simulating file read line-by-line\nvowel_count = 0\nfor line in data_lines:\n    for ch in line:\n        if ch.lower() in \"aeiou\":\n            vowel_count += 1\n\nprint(\"Total Lines Analyzed:\", len(data_lines))\nprint(\"Total Vowels Counted:\", vowel_count)",
            "explanation": "Demonstrates standard CBSE board text file line-by-line processing, word splitting, and character condition counting."
          },
          "practiceQuestion": {
            "type": "code",
            "marks": "3 Marks (CBSE 2024)",
            "maxMarks": 3,
            "q": "Write a function count_words(filename) in Python that reads a text file and counts how many words start with the letter \"T\" or \"t\".",
            "expectedOutput": "Count of T/t words: 4",
            "acceptedOutputs": [
              "Count of T/t words: 4",
              "4",
              "Count: 4"
            ],
            "keywords": [
              "open",
              "read",
              "split",
              "startswith",
              "count"
            ],
            "hints": "Iterate through lines in the file, split into words with line.split(), and test if word.upper().startswith(\"T\").",
            "rubric": [
              "1 Mark: Opening file and line-by-line iteration.",
              "1 Mark: Word tokenization via line.split().",
              "1 Mark: Checking character condition (w.upper().startswith(\"T\")) and tallying counter."
            ],
            "runnableCode": "# CBSE Class 12 Text File Word Count Simulation\ndef count_words(lines):\n    count = 0\n    for line in lines:\n        words = line.split()\n        for w in words:\n            if w.upper().startswith(\"T\"):\n                count += 1\n    return count\n\nsample_lines = [\"Today is Thursday\", \"The test is ready\", \"Study hard\"]\nprint(\"Count of T/t words:\", count_words(sample_lines))",
            "ans": "def count_words(filename):\n    count = 0\n    with open(filename, 'r') as f:\n        for line in f:\n            words = line.split()\n            for w in words:\n                if w.upper().startswith(\"T\"):\n                    count += 1\n    return count"
          }
        },
        {
          "id": "binary-file-pickle",
          "title": "Binary Files: Pickle Serialization (dump, load) & EOF Handling",
          "badge": "Compulsory 3-Mark Question",
          "ncertRef": "Class 12 NCERT Unit 2, Section 2.4",
          "definition": "Binary files store data in the exact raw byte representation used in computer memory (no EOL translation). Python provides the \"pickle\" module for object serialization: pickling converts Python objects into a byte stream (pickle.dump), and unpickling reconstructs objects from bytes (pickle.load).",
          "syntax": "import pickle\n\n# 1. Writing to Binary File (Serialization)\nwith open(\"students.dat\", \"wb\") as f:\n    record = {\"roll\": 101, \"name\": \"Aarav\", \"marks\": 94}\n    pickle.dump(record, f)\n\n# 2. Reading from Binary File (Deserialization)\nwith open(\"students.dat\", \"rb\") as f:\n    try:\n        while True:\n            obj = pickle.load(f)\n            print(obj)\n    except EOFError:\n        print(\"End of binary file reached.\")",
          "rules": [
            "Binary files must be opened with \"b\" in the mode string: \"wb\" for writing, \"rb\" for reading, \"ab\" for appending.",
            "pickle.dump(object, file_handle) serializes the object to disk.",
            "pickle.load(file_handle) reads and deserializes the next object from the stream.",
            "Sequential reading: When pickle.load() reaches the end of the file, it raises EOFError. A try-except block is mandatory to detect EOF cleanly."
          ],
          "examTraps": [
            "⚠️ Forgetting the \"b\" flag in mode (e.g. open(\"data.dat\", \"w\")) causes TypeError: write() argument must be str, not bytes.",
            "⚠️ Missing try-except EOFError when looping over multiple pickled records, causing an unhandled crash in board evaluations."
          ],
          "markingCriteria": "1 mark for correct pickle.dump / pickle.load syntax; 1 mark for binary mode string ('wb'/'rb'); 1 mark for EOFError handling block.",
          "codeExample": {
            "presetKey": "custom",
            "title": "Pickle Serialization & Deserialization Flow",
            "code": "# CBSE Class 12: Binary Pickle Serialization\nrecords = [\n    {\"roll\": 101, \"name\": \"Rohan\", \"score\": 88},\n    {\"roll\": 102, \"name\": \"Ananya\", \"score\": 95},\n    {\"roll\": 103, \"name\": \"Karan\", \"score\": 72}\n]\n\n# Filtering records with score >= 90\nprint(\"--- CBSE Merit List (Score >= 90) ---\")\nfor student in records:\n    if student[\"score\"] >= 90:\n        print(f\"Roll: {student['roll']}, Name: {student['name']}, Score: {student['score']}\")",
            "explanation": "Demonstrates the standard record structure and score filtering logic required in CBSE binary file board questions."
          },
          "practiceQuestion": {
            "type": "code",
            "marks": "3 Marks (CBSE 2023)",
            "maxMarks": 3,
            "q": "Write a function display_records() to read records [EmpNo, Name, Salary] and display records where Salary > 50000.",
            "expectedOutput": "EmpNo: 102, Name: Priya, Salary: 65000\nEmpNo: 103, Name: Rohan, Salary: 72000",
            "acceptedOutputs": [
              "102 Priya 65000\n103 Rohan 72000",
              "EmpNo: 102, Name: Priya, Salary: 65000\nEmpNo: 103, Name: Rohan, Salary: 72000"
            ],
            "keywords": [
              "pickle",
              "load",
              "EOFError",
              "Salary"
            ],
            "hints": "Use pickle.load(f) inside a while True loop protected by try-except EOFError to read sequentially until end of file.",
            "rubric": [
              "1 Mark: import pickle and opening file in \"rb\" mode.",
              "1 Mark: while True loop with try-except EOFError break.",
              "1 Mark: Filtering record where Salary > 50000."
            ],
            "runnableCode": "# CBSE Class 12 Binary File Record Filter Simulation\nemp_records = [\n    [101, \"Aman\", 45000],\n    [102, \"Priya\", 65000],\n    [103, \"Rohan\", 72000]\n]\n\ndef display_records(records):\n    for rec in records:\n        if rec[2] > 50000:\n            print(f\"EmpNo: {rec[0]}, Name: {rec[1]}, Salary: {rec[2]}\")\n\ndisplay_records(emp_records)",
            "ans": "import pickle\ndef display_records():\n    try:\n        with open(\"EMP.DAT\", \"rb\") as f:\n            while True:\n                emp = pickle.load(f)\n                if emp[2] > 50000:\n                    print(emp[0], emp[1], emp[2])\n    except EOFError:\n        pass"
          }
        },
        {
          "id": "csv-file-handling",
          "title": "CSV Files: Tabular Processing with csv.reader & csv.writer",
          "badge": "Examiner Favorite 3-Mark",
          "ncertRef": "Class 12 NCERT Unit 2, Section 2.5",
          "definition": "CSV (Comma Separated Values) is a plain-text format used to exchange tabular structured data, where each line represents a data record and fields are separated by a delimiter (default: comma). Python provides the built-in \"csv\" module.",
          "syntax": "import csv\n\n# Writing CSV:\nwith open(\"data.csv\", \"w\", newline=\"\") as f:\n    writer = csv.writer(f)\n    writer.writerow([\"ID\", \"Name\", \"Score\"])\n    writer.writerows([\n        [101, \"Simran\", 92],\n        [102, \"Vikram\", 85]\n    ])\n\n# Reading CSV:\nwith open(\"data.csv\", \"r\") as f:\n    reader = csv.reader(f)\n    for row in reader:\n        print(row)  # row is a list of strings: ['101', 'Simran', '92']",
          "rules": [
            "newline=\"\" parameter in open(): Prevents extraneous blank lines between rows on Windows/DOS platforms.",
            "csv.writer(f, delimiter=\",\") creates a writer object. writeRow(list) writes one row; writerows(list_of_lists) writes multiple rows.",
            "csv.reader(f) returns an iterable reader object where every row is represented as a list of STRINGS (all numeric data must be explicitly converted with int() or float())."
          ],
          "examTraps": [
            "⚠️ Forgetting newline=\"\" when opening file for writing, producing annoying empty blank lines between data records.",
            "⚠️ Forgetting that csv.reader yields strings: if row[2] > 90 will raise TypeError or perform alphabetical string comparison (\"9\" > \"100\" is True!). Must convert: int(row[2]) > 90."
          ],
          "markingCriteria": "1 mark for importing csv and opening with newline=\"\"; 1 mark for correct writerow/reader iteration; 1 mark for casting string fields to int/float.",
          "codeExample": {
            "presetKey": "custom",
            "title": "CSV Tabular Filtering & Type Casting Dry Run",
            "code": "# CBSE Class 12: CSV Tabular Processing\ncsv_rows = [\n    [\"Roll\", \"Name\", \"Marks\"],\n    [\"101\", \"Dev\", \"88\"],\n    [\"102\", \"Tanvi\", \"96\"],\n    [\"103\", \"Kabir\", \"91\"]\n]\n\nheader = csv_rows[0]\ndata = csv_rows[1:]\n\nprint(\"Header:\", header)\nprint(\"Students with Marks >= 90:\")\nfor row in data:\n    marks = int(row[2])  # Crucial: cast string to int\n    if marks >= 90:\n        print(f\"  {row[1]} (Roll: {row[0]}): {marks}\")",
            "explanation": "Demonstrates reading tabular rows, skipping the header line, and type casting string numbers to integers for accurate numerical evaluation."
          },
          "practiceQuestion": {
            "type": "code",
            "marks": "3 Marks (CBSE 2024)",
            "maxMarks": 3,
            "q": "Write a function add_user() in Python to append a record [user_id, username, role] to a CSV file \"users.csv\", using the csv module.",
            "expectedOutput": "user_id,username,role\n101,suraj_admin,Admin\n102,student_01,Student",
            "acceptedOutputs": [
              "101,suraj_admin,Admin\n102,student_01,Student",
              "user_id,username,role\n101,suraj_admin,Admin\n102,student_01,Student"
            ],
            "keywords": [
              "csv",
              "writer",
              "writerow",
              "newline",
              "append"
            ],
            "hints": "Open file with mode \"a\" and newline=\"\". Instantiate csv.writer(f) and call writer.writerow([user_id, username, role]).",
            "rubric": [
              "1 Mark: Open file with \"a\" mode and newline=\"\".",
              "1 Mark: Creating csv.writer(f) object.",
              "1 Mark: Calling writer.writerow([user_id, username, role])."
            ],
            "runnableCode": "# CBSE CSV File Append Simulation\ncsv_data = [[\"user_id\", \"username\", \"role\"]]\n\ndef add_user(data, uid, username, role):\n    data.append([str(uid), username, role])\n\nadd_user(csv_data, 101, \"suraj_admin\", \"Admin\")\nadd_user(csv_data, 102, \"student_01\", \"Student\")\n\nfor row in csv_data:\n    print(\",\".join(row))",
            "ans": "import csv\ndef add_user(user_id, username, role):\n    with open(\"users.csv\", \"a\", newline=\"\") as f:\n        writer = csv.writer(f)\n        writer.writerow([user_id, username, role])"
          }
        }
      ]
    },
    {
      "id": "ip-pandas-and-visualization",
      "num": "Class 11/12 IP • Unit 1 & 2",
      "title": "Data Handling with Pandas & Pyplot",
      "badge": "CBSE IP (065) Core Curriculum",
      "summary": "Pandas Series (1D), DataFrames (2D), Indexing & Slicing (.loc, .iloc), Boolean Filtering, and Pyplot Charts (Line, Bar, Histogram).",
      "topics": [
        {
          "id": "pandas-series-and-dataframes",
          "title": "Pandas Series & DataFrames: Creation, Attributes & Slicing",
          "badge": "IP Core Foundation",
          "ncertRef": "Class 12 IP NCERT Unit 1, Section 1.2 & 1.3",
          "definition": "Pandas is a high-performance Python data analysis library. A Series is a 1-dimensional labeled homogeneous array. A DataFrame is a 2-dimensional size-mutable, heterogeneous tabular data structure with labeled axes (rows and columns).",
          "syntax": "import pandas as pd\n\n# 1. Series Creation:\ns = pd.Series([10, 20, 30], index=['a', 'b', 'c'])\n\n# 2. DataFrame Creation:\ndata = {\n    \"Name\": [\"Aarav\", \"Priya\", \"Rohan\"],\n    \"Score\": [85, 92, 78],\n    \"Grade\": [\"B\", \"A\", \"C\"]\n}\ndf = pd.DataFrame(data)\n\n# Indexing & Slicing:\nval_loc = df.loc[0, \"Name\"]      # Label-based indexing: 'Aarav'\nval_iloc = df.iloc[0, 1]         # Integer position-based: 85\nfiltered = df[df[\"Score\"] >= 80] # Boolean indexing mask",
          "rules": [
            "Series has two primary attributes: .index (index labels) and .values (underlying NumPy ndarray).",
            ".loc[] is label-based indexing: both start and stop labels are INCLUSIVE (e.g. df.loc[0:2] includes row 2).",
            ".iloc[] is integer position-based: start is inclusive, stop is EXCLUSIVE (standard Python slicing).",
            "Key DataFrame attributes: .shape (rows, cols), .columns (column names), .size (total elements), .ndim (always 2), .head(n) (first n rows), .tail(n) (last n rows)."
          ],
          "examTraps": [
            "⚠️ Confusing .loc with .iloc: df.loc[1:3] includes label 3! df.iloc[1:3] stops at index 2.",
            "⚠️ Assigning Series of mismatched length to a new DataFrame column raises ValueError: Length of values does not match length of index."
          ],
          "markingCriteria": "1 mark for distinguishing Series (1D) vs DataFrame (2D); 1 mark for .loc vs .iloc difference; 1 mark for correct boolean indexing syntax.",
          "codeExample": {
            "presetKey": "ipPandasPlot",
            "title": "Pandas DataFrame Tabular Creation & Boolean Masking",
            "code": "# CBSE Class 12 IP: Pandas DataFrame Analysis\nimport pandas as pd\n\nsales_data = {\n    \"Quarter\": [\"Q1\", \"Q2\", \"Q3\", \"Q4\"],\n    \"Revenue\": [12000, 18500, 15000, 22000],\n    \"Profit\": [3000, 5200, 4100, 6800]\n}\n\ndf = pd.DataFrame(sales_data)\nprint(\"Full DataFrame:\\n\", df)\nprint(\"\\nShape:\", df.shape)\n\n# Boolean filtering: Quarters with Revenue >= 16000\nhigh_rev = df[df[\"Revenue\"] >= 16000]\nprint(\"\\nHigh Revenue Quarters:\\n\", high_rev)",
            "explanation": "Constructs a 4x3 DataFrame from a dictionary of lists. Queries shape attribute and performs boolean vector masking."
          },
          "practiceQuestion": {
            "type": "output",
            "marks": "2 Marks (CBSE IP 2024)",
            "maxMarks": 2,
            "q": "Given DataFrame DF with 5 rows and 3 columns, write Python statements to display: (a) The first 2 rows  (b) The number of rows and columns.",
            "expectedOutput": "(a) First 2 rows: [First 2 rows of DataFrame displayed]\n(b) Shape attribute: (5, 3)",
            "acceptedOutputs": [
              "(a) DF.head(2)\n(b) DF.shape",
              "DF.head(2)\nDF.shape",
              "DF.head(2) and DF.shape",
              "head(2), shape",
              "(a) DF.head(2) (b) DF.shape"
            ],
            "keywords": [
              "head(2)",
              "shape"
            ],
            "hints": "DF.head(n) retrieves the first n records (here DF.head(2)). DF.shape returns the tuple (rows, cols).",
            "rubric": [
              "1 Mark: (a) DF.head(2)",
              "1 Mark: (b) DF.shape"
            ],
            "runnableCode": "# CBSE Pandas DataFrame Inspection Simulation\nclass MockDF:\n    def __init__(self):\n        self.shape = (5, 3)\n    def head(self, n=5):\n        return f\"[First {n} rows of DataFrame displayed]\"\n\nDF = MockDF()\nprint(\"(a) First 2 rows:\", DF.head(2))\nprint(\"(b) Shape attribute:\", DF.shape)",
            "ans": "(a) DF.head(2)\n(b) DF.shape"
          }
        },
        {
          "id": "data-visualization-pyplot",
          "title": "Data Visualization: Line Plots, Bar Charts & Histograms",
          "badge": "Compulsory 4-Mark Visualizer",
          "ncertRef": "Class 12 IP NCERT Unit 2, Section 2.1 - 2.4",
          "definition": "Matplotlib is Python's standard 2D plotting library. The pyplot module provides an interface for creating customizable charts including Line Plots (trends over continuous intervals), Bar Charts (categorical comparisons), and Histograms (frequency distributions of continuous data).",
          "syntax": "import matplotlib.pyplot as plt\n\n# 1. Line Plot:\nplt.plot(x, y, color=\"blue\", linestyle=\"--\", marker=\"o\", label=\"Trend\")\n\n# 2. Bar Chart:\nplt.bar(categories, values, color=\"amber\", width=0.5)\n\n# 3. Histogram:\nplt.hist(data_points, bins=5, edgecolor=\"black\")\n\n# Common Formatting:\nplt.title(\"Chart Title\")\nplt.xlabel(\"X-Axis Label\")\nplt.ylabel(\"Y-Axis Label\")\nplt.legend()\nplt.show()",
          "rules": [
            "Line Plot (plt.plot): Best for observing continuous time-series trends and trajectories.",
            "Bar Chart (plt.bar): Compares discrete categories against numeric quantities. Use plt.barh() for horizontal bars.",
            "Histogram (plt.hist): Groups continuous numerical data into discrete intervals called bins to show data distribution density.",
            "Chart decorators: plt.title(), plt.xlabel(), plt.ylabel() add descriptive labels; plt.legend() renders label keys; plt.show() renders the graphical canvas."
          ],
          "examTraps": [
            "⚠️ Confusing Bar Charts with Histograms: Bar charts compare discrete categorical names; Histograms visualize numerical frequency distributions using continuous range bins without gaps!",
            "⚠️ Forgetting plt.legend() after defining \"label=\" in plt.plot(), causing the legend box to not appear."
          ],
          "markingCriteria": "1 mark for correct pyplot method (plot/bar/hist); 1 mark for axis labeling and title; 1 mark for legend and show() invocation.",
          "codeExample": {
            "presetKey": "ipBarChart",
            "title": "Comparative Bar Chart Visualization",
            "code": "# CBSE Class 12 IP: Subject Performance Bar Chart\nimport matplotlib.pyplot as plt\n\nsubjects = [\"Math\", \"Physics\", \"Chemistry\", \"CS\", \"English\"]\nscores = [88, 76, 82, 95, 90]\n\nplt.bar(subjects, scores, color=\"#38bdf8\", width=0.6, edgecolor=\"#1e2124\")\nplt.title(\"Student Subject Performance (CBSE Board)\")\nplt.xlabel(\"Subjects\")\nplt.ylabel(\"Marks Scored (out of 100)\")\nplt.ylim(0, 100)\nplt.show()",
            "explanation": "Renders a crisp categorical bar chart comparing 5 subjects with custom axis labels, title, and 0-100 score limits."
          },
          "practiceQuestion": {
            "type": "code",
            "marks": "3 Marks (CBSE IP 2023)",
            "maxMarks": 3,
            "q": "Write a Python program using Matplotlib to draw a line chart for Year = [2021, 2022, 2023, 2024] and Profit = [12, 18, 15, 25] with title \"Annual Profit Trend\".",
            "expectedOutput": "Plotting Line Chart:\nX-Axis (Year)  : [2021, 2022, 2023, 2024]\nY-Axis (Profit): [12, 18, 15, 25]\nTitle: Annual Profit Trend\nChart displayed successfully via plt.show()",
            "acceptedOutputs": [
              "plt.plot(Year, Profit)\nplt.title(\"Annual Profit Trend\")\nplt.show()",
              "plt.plot\nplt.show"
            ],
            "keywords": [
              "plot",
              "title",
              "show",
              "matplotlib.pyplot"
            ],
            "hints": "Call plt.plot(Year, Profit), give it a title with plt.title(\"Annual Profit Trend\"), and display with plt.show().",
            "rubric": [
              "1 Mark: import matplotlib.pyplot as plt.",
              "1 Mark: plt.plot(Year, Profit).",
              "1 Mark: plt.title(\"Annual Profit Trend\") and plt.show()."
            ],
            "runnableCode": "# CBSE Pyplot Line Chart Setup\nYear = [2021, 2022, 2023, 2024]\nProfit = [12, 18, 15, 25]\nprint(\"Plotting Line Chart:\")\nprint(\"X-Axis (Year)  :\", Year)\nprint(\"Y-Axis (Profit):\", Profit)\nprint(\"Title: Annual Profit Trend\")\nprint(\"Chart displayed successfully via plt.show()\")",
            "ans": "import matplotlib.pyplot as plt\nYear = [2021, 2022, 2023, 2024]\nProfit = [12, 18, 15, 25]\nplt.plot(Year, Profit, marker=\"o\", color=\"green\")\nplt.title(\"Annual Profit Trend\")\nplt.xlabel(\"Fiscal Year\")\nplt.ylabel(\"Profit in Lakhs (INR)\")\nplt.grid(True)\nplt.show()"
          }
        }
      ]
    }
  ]
};

  TextbookData.getTopic = function(topicId) {
    for (const ch of this.chapters) {
      const topic = ch.topics.find(t => t.id === topicId);
      if (topic) return { ...topic, chapterId: ch.id, chapterTitle: ch.title, chapterNum: ch.num };
    }
    return null;
  };

  TextbookData.searchTopics = function(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const results = [];
    for (const ch of this.chapters) {
      for (const t of ch.topics) {
        if (
          t.title.toLowerCase().includes(q) ||
          t.definition.toLowerCase().includes(q) ||
          t.badge.toLowerCase().includes(q) ||
          (t.rules && t.rules.some(r => r.toLowerCase().includes(q))) ||
          (t.examTraps && t.examTraps.some(e => e.toLowerCase().includes(q)))
        ) {
          results.push({ ...t, chapterId: ch.id, chapterTitle: ch.title, chapterNum: ch.num });
        }
      }
    }
    return results;
  };

  // Export to window in browser, or module.exports in Node
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TextbookData;
  }
  if (typeof global !== 'undefined') {
    global.TextbookData = TextbookData;
  }

})(typeof window !== 'undefined' ? window : this);
