# CBSE Class 12 CS: Linear Search Algorithm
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
