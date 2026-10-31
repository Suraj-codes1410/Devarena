from collections import deque

class Node:
    """Represents a single vertex/node in the graph."""
    def __init__(self, name):
        self.name = name
        self.neighbors = []

    def add_neighbor(self, neighbor_node):
        """Adds a directed edge from this node to the neighbor node."""
        if neighbor_node not in self.neighbors:
            self.neighbors.append(neighbor_node)


class Graph:
    """Manages the network of nodes and performs graph algorithms."""
    def __init__(self):
        # Maps node names (strings/ints) to their corresponding Node objects
        self.vertices = {}

    def add_vertex(self, name):
        """Creates and stores a new node if it doesn't already exist."""
        if name not in self.vertices:
            self.vertices[name] = Node(name)
        return self.vertices[name]

    def add_edge(self, from_name, to_name, bidirectional=False):
        """Creates nodes if needed and connects them with an edge."""
        from_node = self.add_vertex(from_name)
        to_node = self.add_vertex(to_name)
        
        from_node.add_neighbor(to_node)
        if bidirectional:
            to_node.add_neighbor(from_node)

    def bfs(self, start_name):
        """Performs Breadth-First Search starting from a given node name."""
        if start_name not in self.vertices:
            print(f"Start node '{start_name}' not found in the graph.")
            return []

        start_node = self.vertices[start_name]
        visited = set()
        queue = deque([start_node])
        
        # Mark the starting node as visited immediately when enqueued
        visited.add(start_node)
        traversal_order = []

        while queue:
            # Pop the front node from the queue
            current_node = queue.popleft()
            traversal_order.append(current_node.name)

            # Check all adjacent neighbors
            for neighbor in current_node.neighbors:
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append(neighbor)
                    
        return traversal_order

# --- Example Usage ---
if __name__ == "__main__":
    g = Graph()
    
    # Building an unweighted, undirected graph
    g.add_edge('A', 'B', bidirectional=True)
    g.add_edge('A', 'C', bidirectional=True)
    g.add_edge('B', 'D', bidirectional=True)
    g.add_edge('B', 'E', bidirectional=True)
    g.add_edge('C', 'F', bidirectional=True)

    print("BFS Traversal starting from 'A':")
    result = g.bfs('A')
    print(" -> ".join(result))
