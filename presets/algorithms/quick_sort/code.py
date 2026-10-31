# CBSE Class 12 CS: Quick Sort Algorithm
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
