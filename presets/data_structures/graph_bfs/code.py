# CBSE Class 12 CS: Breadth-First Search (BFS)
# Layer-by-layer traversal using Queue: Layer 0 -> Layer 1 -> Layer 2
graph = {
    0: [1, 2, 3],
    1: [4, 5],
    2: [6],
    3: [7],
    4: [],
    5: [],
    6: [],
    7: []
}
visited = []
queue = [0]

while len(queue) > 0:
    node = queue.pop(0)
    if node not in visited:
        visited.append(node)
        print("Visited:", node)
        for neighbor in graph[node]:
            queue.append(neighbor)

print("BFS Output:", visited)
