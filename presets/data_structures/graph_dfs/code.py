# CBSE Class 12 CS: Depth-First Search (DFS)
# Deep-branch traversal with backtracking: 0 -> 1 -> 4 -> 5 -> 2 -> 6 -> 3 -> 7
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

def dfs(node):
    if node not in visited:
        visited.append(node)
        print("Visited:", node)
        for neighbor in graph[node]:
            dfs(neighbor)

dfs(0)
print("DFS Output:", visited)
