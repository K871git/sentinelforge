# DSA502MJ — Data Structures & Algorithms | Part 2
> Unit 4: Trees | Unit 5: Graphs + Sorting + Searching
> Language: Python (concepts are language-agnostic) | SPPU MCA Sem 1

---

# UNIT 4 — Trees

## 4.1 Binary Tree — Basics

A tree where each node has **at most 2 children** (left, right).

```
Key Properties:
- Max nodes at level i        = 2^i   (root is level 0)
- Max nodes in tree of height h = 2^(h+1) - 1
- Min height for n nodes      = ⌊log₂n⌋
- Full BT     : every node has 0 or 2 children
- Complete BT : all levels full except last (filled left to right)
- Perfect BT  : all leaves at same level
```

```python
class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

# Build this tree:
#        1
#       / \
#      2   3
#     / \
#    4   5

root = TreeNode(1)
root.left = TreeNode(2)
root.right = TreeNode(3)
root.left.left = TreeNode(4)
root.left.right = TreeNode(5)
```

---

## 4.2 Tree Traversals — The Core Skill

Three recursive traversals — differ only in when you visit the ROOT:

```
Preorder   (Root → Left → Right) → NLR
Inorder    (Left → Root → Right) → LNR  ← BST inorder = sorted!
Postorder  (Left → Right → Root) → LRN  ← used for deletion
```

```python
def inorder(root):
    if not root:
        return
    inorder(root.left)
    print(root.val, end=" ")
    inorder(root.right)

def preorder(root):
    if not root:
        return
    print(root.val, end=" ")
    preorder(root.left)
    preorder(root.right)

def postorder(root):
    if not root:
        return
    postorder(root.left)
    postorder(root.right)
    print(root.val, end=" ")

# All traversals: Time O(n), Space O(h) for recursion call stack
# h = height of tree = O(log n) balanced, O(n) skewed
```

**Dry-run on the tree above:**
```
Inorder:   4 2 5 1 3
Preorder:  1 2 4 5 3
Postorder: 4 5 2 3 1
```

**Level Order Traversal — using Queue:**
```python
from collections import deque

def level_order(root):
    if not root:
        return
    q = deque([root])
    while q:
        node = q.popleft()
        print(node.val, end=" ")
        if node.left:  q.append(node.left)
        if node.right: q.append(node.right)

# Output: 1 2 3 4 5
# Time: O(n), Space: O(w) where w = max width of tree
```

**Memory trick:** Pre-In-Post tells you when ROOT is printed:
- **Pre** → Root first
- **In** → Root in middle
- **Post** → Root last

---

## 4.3 Binary Search Tree (BST)

**BST Property:** `left.val < node.val < right.val` at EVERY node.
Consequence: **Inorder traversal of BST always gives sorted sequence.**

```python
class BST:
    def __init__(self):
        self.root = None

    def insert(self, root, val):           # O(h)
        if not root:
            return TreeNode(val)
        if val < root.val:
            root.left = self.insert(root.left, val)
        elif val > root.val:
            root.right = self.insert(root.right, val)
        return root

    def search(self, root, val):           # O(h)
        if not root or root.val == val:
            return root
        if val < root.val:
            return self.search(root.left, val)
        return self.search(root.right, val)

    def min_node(self, root):
        while root.left:
            root = root.left
        return root

    def delete(self, root, val):           # O(h) — 3 cases
        if not root:
            return root
        if val < root.val:
            root.left = self.delete(root.left, val)
        elif val > root.val:
            root.right = self.delete(root.right, val)
        else:
            # Case 1: Leaf node
            # Case 2: One child
            if not root.left:  return root.right
            if not root.right: return root.left
            # Case 3: Two children → replace with inorder successor
            succ = self.min_node(root.right)
            root.val = succ.val
            root.right = self.delete(root.right, succ.val)
        return root
```

**BST Complexity:**
| Operation | Average | Worst (skewed tree) |
|-----------|---------|---------------------|
| Insert | O(log n) | O(n) |
| Search | O(log n) | O(n) |
| Delete | O(log n) | O(n) |

**Skewed tree** = BST built from sorted input → degrades to a linked list → O(n) for everything.
**Fix:** Self-balancing trees like AVL.

---

## 4.4 AVL Tree — Self-Balancing BST

**Balance Factor (BF)** = height(left subtree) − height(right subtree)
AVL property: BF must be **-1, 0, or +1** at every node.
If |BF| > 1 after insert/delete → rebalance using rotations.

**4 Rotation Cases:**

```
LL Case — right rotate at unbalanced node z:
      z (BF=2)              y
     /                    /   \
    y (BF=1)   →          x     z
   /
  x

RR Case — left rotate at z:
  z (BF=-2)                y
     \                   /   \
      y (BF=-1)   →     z     x
        \
         x

LR Case — left rotate at y, then right rotate at z:
  z                z              x
 /                /             /   \
y    →           x     →       y     z
 \              /
  x            y

RL Case — right rotate at y, then left rotate at z:
z                 z                x
 \                 \             /   \
  y     →           x    →      z     y
 /                   \
x                     y
```

**Simple rule:**
- BF > 1 and LEFT heavy → LL → Right rotate
- BF > 1 and RIGHT of left heavy → LR → Left + Right rotate
- BF < -1 and RIGHT heavy → RR → Left rotate
- BF < -1 and LEFT of right heavy → RL → Right + Left rotate

| Operation | AVL Tree |
|-----------|----------|
| Insert | O(log n) |
| Delete | O(log n) |
| Search | O(log n) |

---

## 4.5 Heap Tree

**Max-Heap:** Every parent ≥ its children. Root = maximum element.
**Min-Heap:** Every parent ≤ its children. Root = minimum element.

**Stored as a complete binary tree in an array:**
```
Index formula:
  Parent of i   = (i - 1) // 2
  Left child    = 2*i + 1
  Right child   = 2*i + 2

Array: [10, 5, 8, 3, 2, 7]
Tree:         10
            /    \
           5      8
          / \    /
         3   2  7
```

```python
import heapq

# Python heapq = min-heap by default
heap = []
heapq.heappush(heap, 5)
heapq.heappush(heap, 2)
heapq.heappush(heap, 8)
heapq.heappop(heap)   # returns 2 (minimum)

# Build heap from list — O(n)
nums = [5, 3, 8, 1, 4]
heapq.heapify(nums)   # in-place, O(n)

# Max-heap: negate values
max_heap = []
heapq.heappush(max_heap, -5)
heapq.heappush(max_heap, -8)
-heapq.heappop(max_heap)   # returns 8

# Manual heapify (conceptual — heapq does this internally)
def heapify_down(arr, n, i):       # O(log n)
    largest = i
    l, r = 2*i + 1, 2*i + 2
    if l < n and arr[l] > arr[largest]: largest = l
    if r < n and arr[r] > arr[largest]: largest = r
    if largest != i:
        arr[i], arr[largest] = arr[largest], arr[i]
        heapify_down(arr, n, largest)

def heap_sort(arr):                # O(n log n)
    n = len(arr)
    # Build max-heap
    for i in range(n//2 - 1, -1, -1):
        heapify_down(arr, n, i)
    # Extract max one by one
    for i in range(n-1, 0, -1):
        arr[0], arr[i] = arr[i], arr[0]
        heapify_down(arr, i, 0)
```

| Operation | Min/Max Heap |
|-----------|-------------|
| Insert (heappush) | O(log n) |
| Delete min/max (heappop) | O(log n) |
| Peek min/max | O(1) |
| Build heap from list (heapify) | O(n) |

---

## 4.6 Huffman Coding

**Purpose:** Lossless data compression. Frequent characters get shorter binary codes.

**Algorithm (greedy using min-heap):**
1. Create leaf node for each character with its frequency
2. Build min-heap of all nodes
3. Repeatedly: extract 2 minimum nodes, create parent (sum of frequencies), insert back
4. When 1 node remains → it's the root of Huffman tree
5. Left edge = 0, Right edge = 1 → traverse from root to leaf = code for that character

```
chars:  a(5), b(9), c(12), d(13), e(16), f(45)

Huffman codes (one possible result):
  f  → 0         (1 bit — most frequent, shortest code)
  c  → 100       (3 bits)
  d  → 101       (3 bits)
  a  → 1100      (4 bits)
  b  → 1101      (4 bits)
  e  → 111       (3 bits)

Property: No code is a prefix of another (prefix-free) → unambiguous decoding
Time: O(n log n) | Used in ZIP, JPEG, MP3
```

---

## 4.7 Expression Tree

```
Expression: (A + B) * (C - D)

      *
     / \
    +   -
   / \ / \
  A  B C  D

Inorder   = A + B * C - D   (infix — add brackets for correctness)
Preorder  = * + A B - C D   (prefix)
Postorder = A B + C D - *   (postfix)
```

Build expression tree: postfix → push operands, on operator pop 2, make them children, push subtree root.

---

### Questions — Unit 4

**Q1.** Build a BST by inserting: 50, 30, 70, 20, 40, 60, 80.
- Write Inorder, Preorder, Postorder output
- Delete 30 (two children case — show which node replaces it)
- Why does Inorder of BST give sorted output?

**Q2.** Insert 10, 20, 30 into an AVL tree one by one. After each insert show the balance factor and which rotation (if any) is applied.

**Q3.** Explain all 4 AVL rotations with ASCII diagrams. Which two require double rotation and why?

**Q4.** Given `[4, 10, 3, 5, 1]`, build a Max-Heap manually. Show the array after each heapify step. Then perform Heap Sort and show each step.

**Q5.** Python's `heapq` gives a min-heap. How do you use it as a max-heap? Write code to find the K largest elements from a list using a heap.

**Q6.** Explain Huffman coding for A(freq=3), B(freq=6), C(freq=11), D(freq=14). Draw the tree, write codes for each character, calculate total bits for 100 characters using Huffman vs fixed 2-bit encoding.

---

# UNIT 5 — Graphs, Sorting & Searching

## 5.1 Graph Representation

**Graph G = (V, E)** — Vertices (nodes) + Edges (connections).
- **Directed (Digraph):** edges have direction (A → B ≠ B → A)
- **Undirected:** edges go both ways
- **Weighted:** edges have cost/distance

```python
# Adjacency List — O(V+E) space (preferred for sparse graphs)
from collections import defaultdict

graph = defaultdict(list)
graph[0].append(1)
graph[0].append(2)
graph[1].append(3)

# Adjacency Matrix — O(V²) space (better for dense graphs)
V = 5
adj = [[0]*V for _ in range(V)]
adj[0][1] = 1   # edge from 0 to 1
adj[1][0] = 1   # undirected: symmetric

# When to use:
# Sparse graph (few edges) → Adjacency List
# Dense graph (many edges) → Adjacency Matrix
# Check if edge (u,v) exists → Matrix O(1) | List O(degree)
```

---

## 5.2 BFS and DFS — Graph Traversals

```python
from collections import deque

# BFS — uses Queue, explores level by level
# Time: O(V+E), Space: O(V)
def bfs(graph, start):
    visited = set()
    q = deque([start])
    visited.add(start)
    result = []
    while q:
        v = q.popleft()
        result.append(v)
        for neighbor in graph[v]:
            if neighbor not in visited:
                visited.add(neighbor)
                q.append(neighbor)
    return result

# DFS — uses Stack (recursion), goes deep first
# Time: O(V+E), Space: O(V)
def dfs(graph, v, visited=None, result=None):
    if visited is None: visited = set()
    if result is None:  result = []
    visited.add(v)
    result.append(v)
    for neighbor in graph[v]:
        if neighbor not in visited:
            dfs(graph, neighbor, visited, result)
    return result
```

| Feature | BFS | DFS |
|---------|-----|-----|
| Data structure | Queue | Stack / Recursion |
| Traversal | Level by level | Deep first |
| Shortest path (unweighted) | Yes | No |
| Cycle detection | Yes | Yes |
| Topological sort | No | Yes |
| Space | O(V) | O(V) |

---

## 5.3 Minimum Spanning Tree — Kruskal's & Prim's

**MST:** Connects all V vertices using V-1 edges with minimum total weight. No cycles.

### Kruskal's (Edge-based):
```python
# 1. Sort all edges by weight
# 2. Pick smallest edge — add if it doesn't form a cycle (use Union-Find)
# 3. Repeat until V-1 edges selected
# Time: O(E log E)

def find(parent, x):
    if parent[x] != x:
        parent[x] = find(parent, parent[x])  # path compression
    return parent[x]

def union(parent, rank, x, y):
    rx, ry = find(parent, x), find(parent, y)
    if rx == ry: return False
    if rank[rx] < rank[ry]: rx, ry = ry, rx
    parent[ry] = rx
    if rank[rx] == rank[ry]: rank[rx] += 1
    return True

def kruskal(V, edges):         # edges = [(weight, u, v)]
    edges.sort()
    parent = list(range(V))
    rank = [0] * V
    mst = []
    for w, u, v in edges:
        if union(parent, rank, u, v):
            mst.append((u, v, w))
    return mst
```

### Prim's (Vertex-based):
```python
# 1. Start from any vertex
# 2. Always pick minimum weight edge connecting visited → unvisited
# Time: O(E log V) with heap

import heapq

def prim(graph, start=0):      # graph[u] = [(weight, v)]
    visited = set()
    min_heap = [(0, start)]
    mst_cost = 0
    while min_heap:
        cost, u = heapq.heappop(min_heap)
        if u in visited: continue
        visited.add(u)
        mst_cost += cost
        for weight, v in graph[u]:
            if v not in visited:
                heapq.heappush(min_heap, (weight, v))
    return mst_cost
```

---

## 5.4 Dijkstra's Shortest Path

**Works for weighted graphs with non-negative edges.**

```python
import heapq

def dijkstra(graph, start):     # graph[u] = [(weight, v)]
    dist = {v: float('inf') for v in graph}
    dist[start] = 0
    heap = [(0, start)]

    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]: continue   # outdated entry
        for weight, v in graph[u]:
            new_dist = dist[u] + weight
            if new_dist < dist[v]:
                dist[v] = new_dist
                heapq.heappush(heap, (new_dist, v))
    return dist

# Time: O((V + E) log V) with heap
# DOES NOT work with negative edges → use Bellman-Ford instead
```

**Step-by-step trace (exam style):**
```
Graph: A-B:1, A-C:4, B-C:2, B-D:5, C-D:1

Start from A:
dist: {A:0, B:∞, C:∞, D:∞}

Pick A(0): update B=1, C=4
dist: {A:0, B:1, C:4, D:∞}

Pick B(1): update C=min(4,1+2)=3, D=1+5=6
dist: {A:0, B:1, C:3, D:6}

Pick C(3): update D=min(6,3+1)=4
dist: {A:0, B:1, C:3, D:4}

Pick D(4): no updates
Final: A→0, B→1, C→3, D→4
```

---

## 5.5 Topological Sort

**Only for Directed Acyclic Graphs (DAG).**
Linear order where for every edge u→v, u appears before v.

```python
from collections import deque

def topological_sort(graph, V):    # Kahn's algorithm (BFS-based)
    in_degree = [0] * V
    for u in graph:
        for v in graph[u]:
            in_degree[v] += 1

    q = deque([i for i in range(V) if in_degree[i] == 0])
    result = []
    while q:
        u = q.popleft()
        result.append(u)
        for v in graph[u]:
            in_degree[v] -= 1
            if in_degree[v] == 0:
                q.append(v)
    return result if len(result) == V else []  # empty = cycle detected

# Time: O(V+E)
# Use: task scheduling, course prerequisites, build systems
```

---

## 5.6 Sorting Algorithms

### Master Comparison Table:
| Algorithm | Best | Average | Worst | Space | Stable? | Key Idea |
|-----------|------|---------|-------|-------|---------|----------|
| Bubble | O(n) | O(n²) | O(n²) | O(1) | Yes | Swap adjacent |
| Selection | O(n²) | O(n²) | O(n²) | O(1) | No | Find min, place |
| Insertion | O(n) | O(n²) | O(n²) | O(1) | Yes | Insert into sorted part |
| Shell | O(n log n) | O(n^1.5) | O(n²) | O(1) | No | Insertion with gaps |
| Merge Sort | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes | Divide & conquer |
| Quick Sort | O(n log n) | O(n log n) | O(n²) | O(log n) | No | Pivot partitioning |
| Heap Sort | O(n log n) | O(n log n) | O(n log n) | O(1) | No | Heap structure |

**Stable sort:** equal elements maintain original relative order. Matters when sorting objects by one field.

---

### Bubble Sort
```python
def bubble_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        swapped = False
        for j in range(n - i - 1):
            if arr[j] > arr[j+1]:
                arr[j], arr[j+1] = arr[j+1], arr[j]
                swapped = True
        if not swapped:    # already sorted — O(n) best case
            break
# Time: O(n²) | Space: O(1)
```

### Insertion Sort
```python
def insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j+1] = arr[j]
            j -= 1
        arr[j+1] = key
# Time: O(n²) worst, O(n) best (nearly sorted)
# Best for: small arrays, nearly sorted data, online data (stream)
```

### Merge Sort — O(n log n) always
```python
def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left  = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)

def merge(left, right):
    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i]); i += 1
        else:
            result.append(right[j]); j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result

# Time: O(n log n) | Space: O(n) — extra list for merge
# Best for: linked lists, external sorting, stable sort required
```

### Quick Sort — O(n log n) avg, O(n²) worst
```python
def quick_sort(arr, low=0, high=None):
    if high is None: high = len(arr) - 1
    if low < high:
        pi = partition(arr, low, high)
        quick_sort(arr, low, pi - 1)
        quick_sort(arr, pi + 1, high)

def partition(arr, low, high):
    pivot = arr[high]   # last element as pivot
    i = low - 1
    for j in range(low, high):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i+1], arr[high] = arr[high], arr[i+1]
    return i + 1

# Worst case: sorted/reverse sorted array with last-element pivot → O(n²)
# Fix: random pivot or median-of-3
# Fastest in practice due to cache locality (in-place)
```

**Python built-in sort:** `list.sort()` and `sorted()` use **Timsort** — hybrid of Merge Sort + Insertion Sort → O(n log n) guaranteed, O(n) best case, stable.

---

## 5.7 Searching

### Linear Search — O(n)
```python
def linear_search(arr, x):
    for i, val in enumerate(arr):
        if val == x:
            return i
    return -1
# Works on unsorted. Simple. No preprocessing.
```

### Binary Search — O(log n) — REQUIRES SORTED ARRAY
```python
def binary_search(arr, x):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = low + (high - low) // 2   # avoid overflow
        if arr[mid] == x:
            return mid
        elif arr[mid] < x:
            low = mid + 1
        else:
            high = mid - 1
    return -1

# Python built-in: bisect module
import bisect
arr = [1, 3, 5, 7, 9]
bisect.bisect_left(arr, 5)   # returns index 2

# Binary Search mindset:
# Sorted array + "find target / first/last occurrence / peak" → Binary Search
# T(n) = T(n/2) + O(1) → O(log n)
```

---

## 5.8 Hashing

**Goal:** O(1) average search, insert, delete — regardless of n.

```python
# Python dict is a hash table — O(1) average for get/set/delete
d = {}
d["key"] = "value"   # O(1)
d["key"]              # O(1)
"key" in d            # O(1)

# Python set is also a hash table
s = set()
s.add(5)      # O(1)
5 in s        # O(1)
```

**How hashing works internally:**
```
hash_function(key) → index in array
index = hash(key) % table_size
```

**Collision:** two keys map to same index.

### Chaining (Separate Chaining):
```python
# Each slot → list of (key, value) pairs
class HashTable:
    def __init__(self, size=10):
        self.size = size
        self.table = [[] for _ in range(size)]

    def _hash(self, key):
        return hash(key) % self.size

    def insert(self, key, val):
        idx = self._hash(key)
        for i, (k, v) in enumerate(self.table[idx]):
            if k == key:
                self.table[idx][i] = (key, val)
                return
        self.table[idx].append((key, val))

    def get(self, key):
        idx = self._hash(key)
        for k, v in self.table[idx]:
            if k == key: return v
        return None
```

### Open Addressing (Closed Hashing):
```
Linear Probing:    index = (h(k) + i) % m         — clustering problem
Quadratic Probing: index = (h(k) + i²) % m        — reduces clustering
Double Hashing:    index = (h1(k) + i*h2(k)) % m  — best distribution
```

**Load Factor α = n / m** (n = items, m = table size)
- Keep α < 0.75 → rehash (double table size) when exceeded
- Chaining: degrades to O(n) when α is very high
- Python dict rehashes at ~⅔ capacity

| Method | Avg Search | Worst | Space |
|--------|-----------|-------|-------|
| Chaining | O(1) | O(n) | O(n+m) |
| Open Addressing | O(1) | O(n) | O(m) |

---

### Questions — Unit 5

**Q1.** For this graph, perform BFS and DFS from vertex 0. Show visited order and queue/stack state at each step:
```
0 — 1 — 3
|   |
2   4
```

**Q2.** Find MST using Kruskal's for: A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2. Show edges sorted by weight and union-find decisions.

**Q3.** Find shortest path from A using Dijkstra's. Show distance table after each step:
```
A-B:1, A-C:4, B-C:2, B-D:5, C-D:1
```

**Q4.** Sort `[64, 34, 25, 12, 22, 11, 90]` using Merge Sort. Draw the full divide and merge tree showing each step.

**Q5.** Sort `[10, 7, 8, 9, 1, 5]` using Quick Sort with last element as pivot. Show each partition step and pivot placement. What input causes O(n²) for this pivot strategy?

**Q6.** Insert keys [23, 45, 14, 56, 67, 11] into hash table of size 10 using h(k) = k % 10. Show the table with Linear Probing for collisions. What is the load factor?

**Q7.** Python's `dict` is a hash table. What happens internally when you do `d[key]`? Why is the worst case O(n) even for Python dict?

**Q8.** When would you choose each sorting algorithm?
- Merge Sort over Quick Sort
- Insertion Sort over both
- Heap Sort over Merge Sort

---

## Master Complexity Reference

```
DATA STRUCTURE OPERATIONS:
┌──────────────────┬─────────┬─────────┬──────────┬──────────┐
│ Structure        │ Access  │ Search  │ Insert   │ Delete   │
├──────────────────┼─────────┼─────────┼──────────┼──────────┤
│ Python list      │ O(1)    │ O(n)    │ O(1)*    │ O(n)     │
│ Linked List      │ O(n)    │ O(n)    │ O(1)**   │ O(1)**   │
│ Stack/Queue      │ O(n)    │ O(n)    │ O(1)     │ O(1)     │
│ BST (avg)        │ O(log n)│ O(log n)│ O(log n) │ O(log n) │
│ BST (worst)      │ O(n)    │ O(n)    │ O(n)     │ O(n)     │
│ AVL / Balanced   │ O(log n)│ O(log n)│ O(log n) │ O(log n) │
│ Heap (heapq)     │ —       │ O(n)    │ O(log n) │ O(log n) │
│ Python dict/set  │ —       │ O(1)    │ O(1)     │ O(1)     │
└──────────────────┴─────────┴─────────┴──────────┴──────────┘
* amortized, end of list
** when you have the pointer

SORTING IN PYTHON:
list.sort() / sorted() → Timsort → O(n log n) guaranteed, stable

GRAPH ALGORITHMS:
BFS / DFS      → O(V+E)
Dijkstra       → O((V+E) log V)  with heap
Kruskal        → O(E log E)
Prim           → O(E log V)      with heap
Topological    → O(V+E)

HASHING (Python dict/set):
Average: O(1) for get/insert/delete
Worst:   O(n) — all keys collide (theoretical)
```
