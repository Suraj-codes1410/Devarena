# CBSE Class 12: Recursive Factorial Call Stack
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

ans = fact(4)
print("4! =", ans)
