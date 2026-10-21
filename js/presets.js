/* ==========================================================================
       MODULE 5: PRESETS & CURRICULUM EXAMPLES
       ========================================================================== */
    const PRESETS = {
      starPattern: `# CBSE Class 11: Nested Loops Star Pattern
rows = 5
for i in range(1, rows + 1):
    for j in range(i):
        print("*", end=" ")
    print()`,

      nestedLoops: `# CBSE Class 11/12: Nested Loops with f-string output
for i in range(3):
    print("hello")
    
    for j in range(2):
        print(f"  Inner loop: j = {j}")
    
    print("--- Outer loop ends ---\\n")`,

      baseTax: `# CBSE Class 11 CS: Variables & Math Dry Run
base = 100
tax = 18
discount = 8
subtotal = base + tax
final_price = subtotal - discount
print("Subtotal:", subtotal)
print("Final Price:", final_price)`,

      ifElse: `# CBSE Class 11: Conditional Grade Checker
score = 85
if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
else:
    grade = "C"
print("Score:", score, "Grade:", grade)`,

      aliasing: `# CBSE Class 12 CS Trap: Mutable List Aliasing
# Notice how changing 'b' also mutates 'a' on the Heap!
a = [10, 20]
b = a
b.append(30)
print("List a:", a)
print("List b:", b)`,

      funcCall: `# CBSE Class 12: Functions & Local Call Stack
def compute_bill(price, tax_rate):
    tax_amount = price * tax_rate
    return price + tax_amount

bill = compute_bill(500, 0.18)
print("Total Bill:", bill)`,

      recursion: `# CBSE Class 12: Recursive Factorial Call Stack
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

ans = fact(4)
print("4! =", ans)`,

      whileLoop: `# CBSE Class 11: While Loop Countdown
countdown = 4
while countdown > 0:
    print("T-minus", countdown)
    countdown -= 1
print("Blast off! 🚀")`,

      linearSearch: `# CBSE Class 12 CS: Linear Search Algorithm
arr = [14, 33, 27, 25, 42, 10]
target = 25
found_idx = -1

for i in range(len(arr)):
    if arr[i] == target:
        found_idx = i
        print("Target", target, "found at index", i)
        break

if found_idx == -1:
    print("Target not found")`,

      binarySearch: `# CBSE Class 12 CS: Binary Search (Divide & Conquer)
# Requires a sorted array!
arr = [12, 23, 34, 45, 56, 67, 78, 89]
target = 45
low = 0
high = len(arr) - 1
mid = -1
found = False

while low <= high:
    mid = (low + high) // 2
    if arr[mid] == target:
        found = True
        print("Found", target, "at index", mid)
        break
    elif arr[mid] < target:
        low = mid + 1
    else:
        high = mid - 1

if not found:
    print("Target not in array")`,

      bubbleSort: `# CBSE Class 12 CS: Bubble Sort Algorithm
# Comparing adjacent elements and swapping if out of order
arr = [18, 32, -11, 6, 68, 2, -34]
n = len(arr)

for i in range(n):
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            temp = arr[j]
            arr[j] = arr[j + 1]
            arr[j + 1] = temp

print("Sorted Array:", arr)`,

      stackDS: `# CBSE Class 12 CS: Stack Implementation (LIFO)
# Last In, First Out using Python List
stack = []

# 1. PUSH operations
stack.append(10)
stack.append(20)
stack.append(30)
print("Stack after 3 pushes:", stack)

# 2. PEEK / Top of Stack (TOS)
tos = stack[-1]
print("Top of stack (PEEK):", tos)

# 3. POP operations
popped = stack.pop()
print("Popped item:", popped)
print("Remaining stack:", stack)`,

      queueDS: `# CBSE Class 12 CS: Queue Implementation (FIFO)
# First In, First Out using Python List
queue = []

# 1. ENQUEUE operations (Insert at Rear)
queue.append(100)
queue.append(200)
queue.append(300)
print("Queue after 3 enqueues:", queue)

# 2. FRONT inspection
front = queue[0]
print("Front of queue:", front)

# 3. DEQUEUE operations (Delete from Front)
served = queue.pop(0)
print("Dequeued item:", served)
print("Remaining queue:", queue)`,

      graphBFS: `# CBSE Class 12 CS: Breadth-First Search (BFS)
# Layer-by-layer traversal using Queue: Layer 0 -> Layer 1 -> Layer 2
graph = {
    0: [1, 2, 3],
    1: [4, 5],
    2: [6],
    3: [7],
    4: [],
    5: [],
    6: [],
    7: []
}
visited = []
queue = [0]

while len(queue) > 0:
    node = queue.pop(0)
    if node not in visited:
        visited.append(node)
        print("Visited:", node)
        for neighbor in graph[node]:
            queue.append(neighbor)

print("BFS Output:", visited)`,

      graphDFS: `# CBSE Class 12 CS: Depth-First Search (DFS)
# Deep-branch traversal with backtracking: 0 -> 1 -> 4 -> 5 -> 2 -> 6 -> 3 -> 7
graph = {
    0: [1, 2, 3],
    1: [4, 5],
    2: [6],
    3: [7],
    4: [],
    5: [],
    6: [],
    7: []
}
visited = []

def dfs(node):
    if node not in visited:
        visited.append(node)
        print("Visited:", node)
        for neighbor in graph[node]:
            dfs(neighbor)

dfs(0)
print("DFS Output:", visited)`
    };

if (typeof window !== 'undefined') {
  window.PRESETS = PRESETS;
}
if (typeof global !== 'undefined') {
  global.PRESETS = PRESETS;
}
