/* ==========================================================================
   MODULE 5: PRESETS & CURRICULUM EXAMPLES
   Generated automatically by scripts/compile_presets.js from presets/
   ========================================================================== */
const PRESETS = {
      starPattern: `# CBSE Class 11: Nested Loops Star Pattern
rows = 5
for i in range(1, rows + 1):
    for j in range(i):
        print("*", end=" ")
    print()
`,

      nestedLoops: `# CBSE Class 11/12: Nested Loops with f-string output
for i in range(3):
    print("hello")
    
    for j in range(2):
        print(f"  Inner loop: j = {j}")
    
    print("--- Outer loop ends ---\\n")
`,

      baseTax: `# CBSE Class 11 CS: Variables & Math Dry Run
base = 100
tax = 18
discount = 8
subtotal = base + tax
final_price = subtotal - discount
print("Subtotal:", subtotal)
print("Final Price:", final_price)
`,

      ifElse: `# CBSE Class 11: Conditional Grade Checker
score = 85
if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
else:
    grade = "C"
print("Score:", score, "Grade:", grade)
`,

      aliasing: `# CBSE Class 12 CS Trap: Mutable List Aliasing
# Notice how changing 'b' also mutates 'a' on the Heap!
a = [10, 20]
b = a
b.append(30)
print("List a:", a)
print("List b:", b)
`,

      funcCall: `# CBSE Class 12: Functions & Local Call Stack
def compute_bill(price, tax_rate):
    tax_amount = price * tax_rate
    return price + tax_amount

bill = compute_bill(500, 0.18)
print("Total Bill:", bill)
`,

      recursion: `# CBSE Class 12: Recursive Factorial Call Stack
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

ans = fact(4)
print("4! =", ans)
`,

      whileLoop: `# CBSE Class 11: While Loop Countdown
countdown = 4
while countdown > 0:
    print("T-minus", countdown)
    countdown -= 1
print("Blast off! 🚀")
`,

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
    print("Target not found")
`,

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
    print("Target not in array")
`,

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

print("Sorted Array:", arr)
`,

      selectionSort: `# CBSE Class 12 CS: Selection Sort Algorithm
# Repeatedly finds the minimum element and places it at the beginning
arr = [64, 25, 12, 22, 11]
n = len(arr)

for i in range(n - 1):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    temp = arr[i]
    arr[i] = arr[min_idx]
    arr[min_idx] = temp

print("Sorted Array:", arr)
`,

      insertionSort: `# CBSE Class 12 CS: Insertion Sort Algorithm
# Inserts each element into its correct sorted position (like playing cards)
arr = [12, 11, 13, 5, 6]
n = len(arr)

for i in range(1, n):
    key = arr[i]
    j = i - 1
    while j >= 0:
        if arr[j] > key:
            arr[j + 1] = arr[j]
            j = j - 1
        else:
            break
    arr[j + 1] = key

print("Sorted Array:", arr)
`,

      quickSort: `# CBSE Class 12 CS: Quick Sort Algorithm
# Divide & Conquer with pivot element partitioning
arr = [38, 27, 43, 3, 9, 82, 10]

def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1
    for j in range(low, high):
        if arr[j] <= pivot:
            i = i + 1
            temp = arr[i]
            arr[i] = arr[j]
            arr[j] = temp
    temp2 = arr[i + 1]
    arr[i + 1] = arr[high]
    arr[high] = temp2
    return i + 1

def quick_sort(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)
        quick_sort(arr, low, pi - 1)
        quick_sort(arr, pi + 1, high)

quick_sort(arr, 0, len(arr) - 1)
print("Sorted Array:", arr)
`,

      mergeSort: `# CBSE Class 12 CS: Merge Sort Algorithm
# Stable Divide & Conquer algorithm with O(n log n) complexity
arr = [38, 27, 43, 3, 9, 82, 10]

def merge_sort(arr):
    if len(arr) > 1:
        mid = len(arr) // 2
        left = arr[:mid]
        right = arr[mid:]

        merge_sort(left)
        merge_sort(right)

        i = 0
        j = 0
        k = 0

        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                arr[k] = left[i]
                i = i + 1
            else:
                arr[k] = right[j]
                j = j + 1
            k = k + 1

        while i < len(left):
            arr[k] = left[i]
            i = i + 1
            k = k + 1

        while j < len(right):
            arr[k] = right[j]
            j = j + 1
            k = k + 1

merge_sort(arr)
print("Sorted Array:", arr)
`,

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
print("Remaining stack:", stack)
`,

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
print("Remaining queue:", queue)
`,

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

print("BFS Output:", visited)
`,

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
print("DFS Output:", visited)
`,

      graphBFSNodes: `from collections import deque

class Node:
    """Represents a single vertex/node in the graph."""
    def __init__(self, name):
        self.name = name
        self.neighbors = []

    def add_neighbor(self, neighbor_node):
        """Adds a directed edge from this node to the neighbor node."""
        if neighbor_node not in self.neighbors:
            self.neighbors.append(neighbor_node)


class Graph:
    """Manages the network of nodes and performs graph algorithms."""
    def __init__(self):
        # Maps node names (strings/ints) to their corresponding Node objects
        self.vertices = {}

    def add_vertex(self, name):
        """Creates and stores a new node if it doesn't already exist."""
        if name not in self.vertices:
            self.vertices[name] = Node(name)
        return self.vertices[name]

    def add_edge(self, from_name, to_name, bidirectional=False):
        """Creates nodes if needed and connects them with an edge."""
        from_node = self.add_vertex(from_name)
        to_node = self.add_vertex(to_name)
        
        from_node.add_neighbor(to_node)
        if bidirectional:
            to_node.add_neighbor(from_node)

    def bfs(self, start_name):
        """Performs Breadth-First Search starting from a given node name."""
        if start_name not in self.vertices:
            print(f"Start node '{start_name}' not found in the graph.")
            return []

        start_node = self.vertices[start_name]
        visited = set()
        queue = deque([start_node])
        
        # Mark the starting node as visited immediately when enqueued
        visited.add(start_node)
        traversal_order = []

        while queue:
            # Pop the front node from the queue
            current_node = queue.popleft()
            traversal_order.append(current_node.name)

            # Check all adjacent neighbors
            for neighbor in current_node.neighbors:
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append(neighbor)
                    
        return traversal_order

# --- Example Usage ---
if __name__ == "__main__":
    g = Graph()
    
    # Building an unweighted, undirected graph
    g.add_edge('A', 'B', bidirectional=True)
    g.add_edge('A', 'C', bidirectional=True)
    g.add_edge('B', 'D', bidirectional=True)
    g.add_edge('B', 'E', bidirectional=True)
    g.add_edge('C', 'F', bidirectional=True)

    print("BFS Traversal starting from 'A':")
    result = g.bfs('A')
    print(" -> ".join(result))
`,

      graphDFSOOP: `from collections import defaultdict

class Graph:
    def __init__(self):
        """Initialize the graph using an adjacency list representation."""
        # Use a default dictionary of lists to store graph edges
        self.adj_list = defaultdict(list)

    def add_edge(self, u, v, directed=True):
        """Add an edge between vertex u and vertex v."""
        self.adj_list[u].append(v)
        if not directed:
            self.adj_list[v].append(u)

    def dfs_recursive(self, start_node):
        """Public wrapper for recursive DFS traversal."""
        visited = set()
        traversal_order = []
        self._dfs_util(start_node, visited, traversal_order)
        return traversal_order

    def _dfs_util(self, node, visited, traversal_order):
        """Private helper function that executes the recursive DFS."""
        # Mark the current node as visited and record it
        visited.add(node)
        traversal_order.append(node)

        # Recur for all adjacent vertices that haven't been visited yet
        for neighbor in self.adj_list[node]:
            if neighbor not in visited:
                self._dfs_util(neighbor, visited, traversal_order)

    def dfs_iterative(self, start_node):
        """Executes DFS traversal using an iterative stack-based approach."""
        if start_node not in self.adj_list and not any(start_node in neighbors for neighbors in self.adj_list.values()):
            return []

        visited = set()
        stack = [start_node]
        traversal_order = []

        while stack:
            node = stack.pop()

            if node not in visited:
                visited.add(node)
                traversal_order.append(node)
                
                # Push all unvisited neighbors to the stack.
                # Reversed order preserves the same traversal path as the recursive method.
                for neighbor in reversed(self.adj_list[node]):
                    if neighbor not in visited:
                        stack.append(neighbor)
                        
        return traversal_order

# --- Execution Example ---
if __name__ == "__main__":
    # Create a graph instance
    g = Graph()
    
    # Build a sample graph
    g.add_edge('A', 'B')
    g.add_edge('A', 'C')
    g.add_edge('B', 'D')
    g.add_edge('B', 'E')
    g.add_edge('C', 'F')

    print("Recursive DFS starting from 'A':")
    print(g.dfs_recursive('A'))

    print("\\nIterative DFS starting from 'A':")
    print(g.dfs_iterative('A'))
`,

      nextGreater: `# Practice: Next Greater Element (Monotonic Stack)
# Given nums = [2, 1, 2, 4, 3], find first greater element to right
nums = [2, 1, 2, 4, 3]
res = [-1, -1, -1, -1, -1]
st = []

for i in range(4, -1, -1):
    while len(st) > 0 and st[-1] <= nums[i]:
        st.pop()
    if len(st) > 0:
        res[i] = st[-1]
    st.append(nums[i])

print("Nums:", nums)
print("Next Greater:", res)
`,

      ipBarChart: `# CBSE Class 12 IP (065): Comparative Bar Chart
import matplotlib.pyplot as plt

exams = ['Unit Test', 'Mid-Term', 'Pre-Board']
cs_marks = [82, 88, 94]
ip_marks = [76, 85, 91]

plt.figure(figsize=(7, 4.5))
plt.bar(exams, cs_marks, width=0.35, label='CS (083)', color='#38bdf8', align='center')
plt.bar(exams, ip_marks, width=0.35, label='IP (065)', color='#f59e0b', align='edge', alpha=0.85)

plt.title('Academic Score Comparison (Class 12)', fontsize=13, fontweight='bold')
plt.xlabel('Examination Terms', fontsize=11)
plt.ylabel('Average Score (%)', fontsize=11)
plt.ylim(0, 100)
plt.legend(loc='upper left')
plt.grid(True, linestyle='--', alpha=0.5)

print("Displaying Comparative Bar Chart...")
plt.show()
`,

      ipLinePlot: `# CBSE Class 12 IP (065): Multi-Line Trend Chart
import matplotlib.pyplot as plt

quarters = ['Q1', 'Q2', 'Q3', 'Q4']
revenue_2025 = [45, 52, 58, 65]
revenue_2026 = [50, 61, 70, 82]

plt.figure(figsize=(7, 4.5))
plt.plot(quarters, revenue_2025, marker='o', color='#94a3b8', linestyle='--', linewidth=2, label='FY 2024-25')
plt.plot(quarters, revenue_2026, marker='s', color='#10b981', linestyle='-', linewidth=2.5, label='FY 2025-26')

plt.title('Quarterly Revenue Growth (in Lakhs ₹)', fontsize=13, fontweight='bold')
plt.xlabel('Financial Quarters', fontsize=11)
plt.ylabel('Revenue (Lakhs)', fontsize=11)
plt.legend()
plt.grid(True, alpha=0.6)

print("Displaying Quarterly Revenue Trend Plot...")
plt.show()
`,

      ipHistogram: `# CBSE Class 12 IP (065): Student Marks Frequency Distribution
import matplotlib.pyplot as plt

# Marks obtained by 30 students in IP Board Pre-Board Exam
scores = [45, 52, 55, 62, 65, 68, 71, 72, 75, 78, 80, 82, 83, 85, 85,
          87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 98, 99, 100]

intervals = [40, 50, 60, 70, 80, 90, 100]

plt.figure(figsize=(7, 4.5))
plt.hist(scores, bins=intervals, color='#8b5cf6', edgecolor='#1e1b4b', linewidth=1.2, rwidth=0.9)

plt.title('Pre-Board Score Frequency Distribution', fontsize=13, fontweight='bold')
plt.xlabel('Score Intervals (%)', fontsize=11)
plt.ylabel('Number of Students', fontsize=11)
plt.grid(axis='y', linestyle='--', alpha=0.6)

print("Displaying Frequency Histogram...")
plt.show()
`,

      ipPandasPlot: `# CBSE Class 12 IP (065): Pandas DataFrame Visualization
import pandas as pd
import matplotlib.pyplot as plt

data = {
    'City': ['Delhi', 'Mumbai', 'Bengaluru', 'Kolkata'],
    'Pollution_Index': [320, 185, 95, 210]
}

df = pd.DataFrame(data)
print("Pandas DataFrame:")
print(df)

plt.figure(figsize=(7, 4.5))
plt.bar(df['City'], df['Pollution_Index'], color=['#ef4444', '#f59e0b', '#10b981', '#f97316'])

plt.title('Air Quality Index (AQI) by Metro City', fontsize=13, fontweight='bold')
plt.xlabel('Metro City', fontsize=11)
plt.ylabel('AQI Value', fontsize=11)
plt.grid(axis='y', linestyle='--', alpha=0.5)

print("\\nDisplaying City AQI Analysis Plot...")
plt.show()
`
};

const PRESET_METADATA = {
  "starPattern": {
    "id": "starPattern",
    "folder": "star_pattern",
    "title": "Star Pattern",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 11: Nested for loops generating dynamic triangular star patterns"
  },
  "nestedLoops": {
    "id": "nestedLoops",
    "folder": "nested_loops",
    "title": "Nested Loops (i, j)",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 11/12: Outer and inner iteration flow with f-string formatting"
  },
  "baseTax": {
    "id": "baseTax",
    "folder": "base_tax",
    "title": "Variables & Math",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 11 CS: Arithmetic operators, expression precedence, and variable reassignment"
  },
  "ifElse": {
    "id": "ifElse",
    "folder": "if_else",
    "title": "If / Elif / Else",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 11: Multi-way conditional branching and Boolean evaluation"
  },
  "aliasing": {
    "id": "aliasing",
    "folder": "aliasing",
    "title": "List Aliasing (Trap)",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 12 CS Trap: Mutable list referencing and shared heap mutation"
  },
  "funcCall": {
    "id": "funcCall",
    "folder": "func_call",
    "title": "Functions & Scope",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 12: Function definition, parameter passing, return values, and local frame scope"
  },
  "recursion": {
    "id": "recursion",
    "folder": "recursion",
    "title": "Recursion fact(4)",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 12: Recursive call stack push and unwinding for factorial calculation"
  },
  "whileLoop": {
    "id": "whileLoop",
    "folder": "while_loop",
    "title": "While Countdown",
    "category": "core",
    "engine": "instant",
    "description": "CBSE Class 11: Indefinite while loop condition checking and loop counter decrement"
  },
  "linearSearch": {
    "id": "linearSearch",
    "folder": "linear_search",
    "title": "Linear Search",
    "category": "algo",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(n)",
    "description": "CBSE Class 12 CS: Sequential scan algorithm inspecting array items from index 0 to n-1"
  },
  "binarySearch": {
    "id": "binarySearch",
    "folder": "binary_search",
    "title": "Binary Search",
    "category": "algo",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(log n)",
    "description": "CBSE Class 12 CS: Divide-and-conquer binary search on a sorted list with low, mid, and high pointers"
  },
  "bubbleSort": {
    "id": "bubbleSort",
    "folder": "bubble_sort",
    "title": "Bubble Sort",
    "category": "algo",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(n²)",
    "description": "CBSE Class 12 CS: Classic adjacent swap sorting algorithm with pass and arena visualizer modes"
  },
  "selectionSort": {
    "id": "selectionSort",
    "folder": "selection_sort",
    "title": "Selection Sort",
    "category": "algo",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(n²)",
    "description": "CBSE Class 12 CS: Selection sort finding the minimum element per pass with min_idx tracking"
  },
  "insertionSort": {
    "id": "insertionSort",
    "folder": "insertion_sort",
    "title": "Insertion Sort",
    "category": "algo",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(n²)",
    "description": "CBSE Class 12 CS: Playing card model insertion sort shifting items to insert key in sorted prefix"
  },
  "quickSort": {
    "id": "quickSort",
    "folder": "quick_sort",
    "title": "Quick Sort",
    "category": "algo",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(n log n)",
    "description": "CBSE Class 12 CS: Divide-and-conquer partition algorithm with pivot selection and subarray recursion"
  },
  "mergeSort": {
    "id": "mergeSort",
    "folder": "merge_sort",
    "title": "Merge Sort",
    "category": "algo",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(n log n)",
    "description": "CBSE Class 12 CS: Stable divide-and-conquer sorting algorithm dividing into halves and merging sorted sublists"
  },
  "stackDS": {
    "id": "stackDS",
    "folder": "stack_ds",
    "title": "Stack (LIFO)",
    "category": "ds",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(1) Push/Pop",
    "description": "CBSE Class 12 CS: Last-In, First-Out linear structure with vertical spring beaker visualization and TOS pointer"
  },
  "queueDS": {
    "id": "queueDS",
    "folder": "queue_ds",
    "title": "Queue (FIFO)",
    "category": "ds",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(1) Enqueue/Dequeue",
    "description": "CBSE Class 12 CS: First-In, First-Out linear structure with horizontal pipe visualization, Front exit, and Rear insertion"
  },
  "graphBFS": {
    "id": "graphBFS",
    "folder": "graph_bfs",
    "title": "Graph BFS (Adjacency List)",
    "category": "ds",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(V + E)",
    "description": "CBSE Class 12 CS: Level-order breadth-first search traversal on an 8-node tree using FIFO queue"
  },
  "graphDFS": {
    "id": "graphDFS",
    "folder": "graph_dfs",
    "title": "Graph DFS (Adjacency List)",
    "category": "ds",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(V + E)",
    "description": "CBSE Class 12 CS: Depth-first search with call stack frame recursion and deep backtracking on an 8-node tree"
  },
  "graphBFSNodes": {
    "id": "graphBFSNodes",
    "folder": "graph_bfs_nodes",
    "title": "Graph BFS (Nodes & OOP)",
    "category": "ds",
    "engine": "real",
    "viewMode": "live",
    "badge": "O(V + E) OOP",
    "description": "Object-Oriented Graph BFS traversal using Vertex Node instances and collections.deque"
  },
  "graphDFSOOP": {
    "id": "graphDFSOOP",
    "folder": "graph_dfs_oop",
    "title": "Graph DFS (defaultdict & Stack)",
    "category": "ds",
    "engine": "real",
    "viewMode": "live",
    "badge": "O(V + E) OOP",
    "description": "OOP Graph DFS using collections.defaultdict with recursive and iterative stack traversals"
  },
  "nextGreater": {
    "id": "nextGreater",
    "folder": "next_greater",
    "title": "Next Greater Element (Stack)",
    "category": "ds",
    "engine": "instant",
    "viewMode": "live",
    "badge": "O(n) Monotonic",
    "description": "Technical Interview Pattern: Monotonic decreasing stack to find the next greater element in O(n) linear time"
  },
  "ipBarChart": {
    "id": "ipBarChart",
    "folder": "comparative_bar_chart",
    "title": "Comparative Bar Chart (IP)",
    "category": "ip",
    "engine": "real",
    "viewMode": "plot",
    "description": "CBSE Class 12 IP (065): Multi-column comparative bar chart using Matplotlib Pyplot"
  },
  "ipLinePlot": {
    "id": "ipLinePlot",
    "folder": "multi_line_trend",
    "title": "Quarterly Line Plot (IP)",
    "category": "ip",
    "engine": "real",
    "viewMode": "plot",
    "description": "CBSE Class 12 IP (065): Multi-series quarterly financial trend line chart with custom styling"
  },
  "ipHistogram": {
    "id": "ipHistogram",
    "folder": "score_histogram",
    "title": "Score Frequency Histogram (IP)",
    "category": "ip",
    "engine": "real",
    "viewMode": "plot",
    "description": "CBSE Class 12 IP (065): Binned student exam score frequency distribution histogram"
  },
  "ipPandasPlot": {
    "id": "ipPandasPlot",
    "folder": "pandas_dataframe",
    "title": "Pandas DataFrame Plot (IP)",
    "category": "ip",
    "engine": "real",
    "viewMode": "plot",
    "description": "CBSE Class 12 IP (065): Tabular data analysis with Pandas DataFrame and Matplotlib AQI bar visualization"
  }
};

if (typeof window !== 'undefined') {
  window.PRESETS = PRESETS;
  window.PRESET_METADATA = PRESET_METADATA;
}
if (typeof global !== 'undefined') {
  global.PRESETS = PRESETS;
  global.PRESET_METADATA = PRESET_METADATA;
}
