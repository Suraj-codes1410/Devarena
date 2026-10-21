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
};