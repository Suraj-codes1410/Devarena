# Practice: Next Greater Element (Monotonic Stack)
# Given nums = [2, 1, 2, 4, 3], find first greater element to right
nums = [2, 1, 2, 4, 3]
res = [-1, -1, -1, -1, -1]
st = []

for i in range(4, -1, -1):
    while len(st) > 0 and st[-1] <= nums[i]:
        st.pop()
    if len(st) > 0:
        res[i] = st[-1]
    st.append(nums[i])

print("Nums:", nums)
print("Next Greater:", res)
