# CBSE Class 12 CS: Insertion Sort Algorithm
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
