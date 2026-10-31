# CBSE Class 12 CS: Bubble Sort Algorithm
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
