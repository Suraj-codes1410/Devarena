# CBSE Class 12 CS: Stack Implementation (LIFO)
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
