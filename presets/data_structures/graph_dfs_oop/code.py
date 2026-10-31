from collections import defaultdict

class Graph:
    def __init__(self):
        """Initialize the graph using an adjacency list representation."""
        # Use a default dictionary of lists to store graph edges
        self.adj_list = defaultdict(list)

    def add_edge(self, u, v, directed=True):
        """Add an edge between vertex u and vertex v."""
        self.adj_list[u].append(v)
        if not directed:
            self.adj_list[v].append(u)

    def dfs_recursive(self, start_node):
        """Public wrapper for recursive DFS traversal."""
        visited = set()
        traversal_order = []
        self._dfs_util(start_node, visited, traversal_order)
        return traversal_order

    def _dfs_util(self, node, visited, traversal_order):
        """Private helper function that executes the recursive DFS."""
        # Mark the current node as visited and record it
        visited.add(node)
        traversal_order.append(node)

        # Recur for all adjacent vertices that haven't been visited yet
        for neighbor in self.adj_list[node]:
            if neighbor not in visited:
                self._dfs_util(neighbor, visited, traversal_order)

    def dfs_iterative(self, start_node):
        """Executes DFS traversal using an iterative stack-based approach."""
        if start_node not in self.adj_list and not any(start_node in neighbors for neighbors in self.adj_list.values()):
            return []

        visited = set()
        stack = [start_node]
        traversal_order = []

        while stack:
            node = stack.pop()

            if node not in visited:
                visited.add(node)
                traversal_order.append(node)
                
                # Push all unvisited neighbors to the stack.
                # Reversed order preserves the same traversal path as the recursive method.
                for neighbor in reversed(self.adj_list[node]):
                    if neighbor not in visited:
                        stack.append(neighbor)
                        
        return traversal_order

# --- Execution Example ---
if __name__ == "__main__":
    # Create a graph instance
    g = Graph()
    
    # Build a sample graph
    g.add_edge('A', 'B')
    g.add_edge('A', 'C')
    g.add_edge('B', 'D')
    g.add_edge('B', 'E')
    g.add_edge('C', 'F')

    print("Recursive DFS starting from 'A':")
    print(g.dfs_recursive('A'))

    print("\nIterative DFS starting from 'A':")
    print(g.dfs_iterative('A'))
