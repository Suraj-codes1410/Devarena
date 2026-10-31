# CBSE Class 12 CS: Queue Implementation (FIFO)
# First In, First Out using Python List
queue = []

# 1. ENQUEUE operations (Insert at Rear)
queue.append(100)
queue.append(200)
queue.append(300)
print("Queue after 3 enqueues:", queue)

# 2. FRONT inspection
front = queue[0]
print("Front of queue:", front)

# 3. DEQUEUE operations (Delete from Front)
served = queue.pop(0)
print("Dequeued item:", served)
print("Remaining queue:", queue)
