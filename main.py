def bubbble_sort(arr):
    n = len(arr)
    for i in range(n-1):
        swapped = False
        for j in range(n - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break

if __name__ == "__main__":
    data = [5, 3, 8, 4, 2, 9]
    bubbble_sort(data)
    print(data) 
