# CBSE Class 12 CS Trap: Mutable List Aliasing
# Notice how changing 'b' also mutates 'a' on the Heap!
a = [10, 20]
b = a
b.append(30)
print("List a:", a)
print("List b:", b)
