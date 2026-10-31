# CBSE Class 12 CS: Binary Search (Divide & Conquer)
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
