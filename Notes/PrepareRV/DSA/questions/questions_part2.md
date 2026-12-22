# DSA — Interview & Exam Questions | Part 2
> Trees · Graphs · Binary Search · Sorting · Hashing · Dynamic Programming
> Easy → Medium → Advanced | LeetCode / HackerRank Style | Python

---

# SECTION 4 — Trees

---

## Q21. Maximum Depth of Binary Tree
**Difficulty:** Easy | **Pattern:** DFS recursion on tree
**LeetCode #104 | First tree problem everyone solves**

**Problem:** Find the maximum depth (height) of a binary tree.

```
Input:
        3
       / \
      9  20
        /  \
       15   7

Output: 3
```

**Core Concept:** Depth of a tree = 1 + max(depth of left subtree, depth of right subtree).

> **Hint 1:** Base case: if node is None, return 0. Recursive case: `1 + max(maxDepth(root.left), maxDepth(root.right))`.
>
> **Hint 2 (Iterative BFS):** Level-order traversal. Count levels. Increment counter per level.

**Complexity Goal:** O(n) time, O(h) space (h = height)

---

## Q22. Symmetric Tree
**Difficulty:** Easy | **Pattern:** Mirror comparison DFS
**LeetCode #101**

**Problem:** Check if a binary tree is a mirror of itself (symmetric around its center).

```
Symmetric:          Not Symmetric:
      1                   1
     / \                 / \
    2   2               2   2
   / \ / \               \   \
  3  4 4  3               3   3
```

> **Hint 1:** Recursively check if left subtree and right subtree are mirrors. Two subtrees are mirrors if: roots are equal AND left.left mirrors right.right AND left.right mirrors right.left.
>
> **Hint 2:** Helper `isMirror(left, right)`: both None → True. One None → False. `left.val != right.val` → False. Else recurse.

**Complexity Goal:** O(n) time, O(h) space

---

## Q23. Level Order Traversal
**Difficulty:** Medium | **Pattern:** BFS with level tracking
**LeetCode #102 | Directly from your syllabus**

**Problem:** Return the level-by-level values of a binary tree as a list of lists.

```
Input:
    3
   / \
  9  20
    /  \
   15   7

Output: [[3], [9, 20], [15, 7]]
```

**Core Concept:** BFS but track level size. Process exactly `len(queue)` nodes per level.

> **Hint 1:** Use a deque. At the start of each level, capture `level_size = len(q)`. Process exactly that many nodes, adding their children to queue.
>
> **Hint 2:** This level_size trick is key — the queue may grow as you add children, so capturing size upfront tells you where this level ends.

```python
# Template
from collections import deque
def levelOrder(root):
    if not root: return []
    result, q = [], deque([root])
    while q:
        level_size = len(q)         # snapshot current level size
        level = []
        for _ in range(level_size):
            node = q.popleft()
            level.append(node.val)
            if node.left:  q.append(node.left)
            if node.right: q.append(node.right)
        result.append(level)
    return result
```

**Complexity Goal:** O(n) time, O(w) space (w = max width)

---

## Q24. Validate Binary Search Tree
**Difficulty:** Medium | **Pattern:** BST property with bounds
**LeetCode #98 | Common BST mistake question**

**Problem:** Validate if a binary tree is a valid BST.

```
Valid BST:        Invalid BST:
    2                  5
   / \                / \
  1   3              1   4
                        / \
                        3   6
  (node 4's subtree has 3 and 6, but 3 < 5 — invalid)
```

**Common mistake:** Just checking left < root < right is WRONG. Node 3 is > parent 4 but < root 5 — still invalid.

**Core Concept:** Each node has a valid range (min_val, max_val). Pass these bounds down recursively.

> **Hint 1:** `isValid(node, min_val, max_val)`. For root, min=-inf, max=+inf. Going left → max becomes root.val. Going right → min becomes root.val.
>
> **Hint 2:** At each node, check `min_val < node.val < max_val`. If not → return False.

**Complexity Goal:** O(n) time, O(h) space

---

## Q25. Lowest Common Ancestor of BST
**Difficulty:** Medium | **Pattern:** BST property navigation
**LeetCode #235**

**Problem:** Find the lowest common ancestor of two nodes p and q in a BST.

```
BST:      6
         / \
        2   8
       / \ / \
      0  4 7  9
        / \
       3   5

LCA(2, 8) = 6
LCA(2, 4) = 2  (a node can be its own ancestor)
```

**Core Concept:** Use BST property — if both p and q are less than current node → go left. If both greater → go right. Otherwise (they split) → current node is LCA.

> **Hint:** If `p.val < root.val AND q.val < root.val` → `LCA(root.left, p, q)`. If both greater → go right. Else → root is the LCA.

**Complexity Goal:** O(h) time, O(1) space iteratively

---

## Q26. Binary Tree Right Side View
**Difficulty:** Medium | **Pattern:** BFS level-order, take last of each level
**LeetCode #199**

**Problem:** Return the values visible when looking at the tree from the right side (rightmost node of each level).

```
Input:
    1
   / \
  2   3
   \   \
    5   4

Output: [1, 3, 4]
```

> **Hint 1:** Level-order BFS. The last element in each level = what you see from the right.
>
> **Hint 2 (DFS):** Pre-order traversal but visit RIGHT child first. First node visited at each depth = rightmost.

**Complexity Goal:** O(n) time, O(w) space

---

## Q27. Kth Smallest Element in BST
**Difficulty:** Medium | **Pattern:** BST inorder = sorted
**LeetCode #230 | Key BST property**

**Problem:** Find the kth smallest element in a BST.

```
BST:    3
       / \
      1   4
       \
        2

k=1 → 1,  k=3 → 3
```

**Core Concept:** Inorder traversal of BST gives elements in sorted order. The kth element in inorder is the answer.

> **Hint 1:** Do inorder traversal. Maintain a counter. When counter reaches k, that's your answer.
>
> **Hint 2 (Optimized):** Use iterative inorder with explicit stack so you can stop early at k without traversing the whole tree.

**Complexity Goal:** O(h + k) time with iterative approach

---

## Q28. Maximum Path Sum in Binary Tree
**Difficulty:** Hard | **Pattern:** Post-order DFS with global max
**LeetCode #124**

**Problem:** A path in a binary tree is any sequence of nodes where each pair is connected by an edge. Find the path with the maximum sum (path doesn't need to go through root).

```
Input:
    -10
    /  \
   9   20
      /  \
     15   7

Output: 42  →  path: 15 → 20 → 7
```

**Core Concept:** At each node, the best path THROUGH it = node.val + best_left_gain + best_right_gain. But what it can CONTRIBUTE to its parent = node.val + max(best_left, best_right) (can only pick one side to continue upward).

> **Hint 1:** DFS returns the max gain this node can contribute upward (single path). But internally updates a global `max_sum` considering both children.
>
> **Hint 2:** `gain = max(dfs(left), 0) + max(dfs(right), 0) + node.val`. Update global max with this. Return `node.val + max(dfs(left), dfs(right), 0)` to parent.

**Complexity Goal:** O(n) time, O(h) space

---

# SECTION 5 — Graphs

---

## Q29. Number of Islands
**Difficulty:** Medium | **Pattern:** DFS/BFS flood fill on grid
**LeetCode #200 | Most classic graph problem**

**Problem:** Given a 2D grid of '1' (land) and '0' (water), count the number of islands.

```
Input:
  1 1 1 1 0
  1 1 0 1 0
  1 1 0 0 0
  0 0 0 0 0

Output: 1  (all connected land is one island)

Input:
  1 1 0 0 0
  1 1 0 0 0
  0 0 1 0 0
  0 0 0 1 1

Output: 3
```

**Core Concept:** Each time you find an unvisited '1', you found a new island. DFS/BFS from it to mark all connected land as visited.

> **Hint 1:** Nested loop over grid. When `grid[i][j] == '1'`, increment count, then DFS to mark all connected '1's as '0' (sink the island so it's not counted again).
>
> **Hint 2:** DFS in 4 directions: up, down, left, right. Boundary check: `0 <= r < rows and 0 <= c < cols`.

**Complexity Goal:** O(m×n) time, O(m×n) space for visited/recursion

---

## Q30. Course Schedule (Cycle Detection in DAG)
**Difficulty:** Medium | **Pattern:** Topological sort / Cycle detection
**LeetCode #207 | Directly from your syllabus**

**Problem:** You have n courses (0 to n-1). `prerequisites[i] = [a, b]` means to take course a you must take b first. Can you finish all courses?

```
Input: numCourses=2, prerequisites=[[1,0]]
Output: True  → take 0 first, then 1

Input: numCourses=2, prerequisites=[[1,0],[0,1]]
Output: False  → cycle: 0 requires 1, 1 requires 0
```

**Core Concept:** Build directed graph. If it has a cycle → impossible. Use Kahn's algorithm (topological sort via in-degree).

> **Hint 1:** Build adjacency list + in-degree array. Add all nodes with in-degree 0 to queue. Process them, reducing neighbors' in-degrees. If any neighbor reaches 0, add to queue.
>
> **Hint 2:** If total processed == numCourses → no cycle → return True. Else cycle exists → return False.

**Complexity Goal:** O(V+E) time, O(V+E) space

---

## Q31. Clone Graph
**Difficulty:** Medium | **Pattern:** BFS/DFS with HashMap for visited nodes
**LeetCode #133**

**Problem:** Given a node in a connected undirected graph, return a deep copy of the graph.

> **Hint 1:** Use a dict `{original_node: cloned_node}`. If a node is already in the dict → return its clone (handles cycles).
>
> **Hint 2 (DFS):** `clone = Node(node.val)`. Add to dict immediately (before recursing — prevents infinite loop). Then for each neighbor, recursively clone and add to `clone.neighbors`.

**Complexity Goal:** O(V+E) time, O(V) space

---

## Q32. Word Ladder
**Difficulty:** Hard | **Pattern:** BFS shortest path in implicit graph
**LeetCode #127**

**Problem:** Transform `beginWord` to `endWord` by changing one letter at a time. Each intermediate word must be in `wordList`. Find shortest transformation sequence length.

```
beginWord="hit", endWord="cog", wordList=["hot","dot","dog","lot","log","cog"]
Output: 5  →  "hit" → "hot" → "dot" → "dog" → "cog"
```

**Core Concept:** Each word is a graph node. Edge between words differing by 1 letter. BFS finds shortest path.

> **Hint 1:** BFS from beginWord. At each level, generate all possible 1-letter transformations and check if in wordList (use a set for O(1) lookup). Remove from set when visited to prevent revisiting.
>
> **Hint 2:** Generate transformations: for each position in word, replace with a-z, check if valid. This is O(26 × L) per word.

**Complexity Goal:** O(M² × N) where M=word length, N=wordList size

---

## Q33. Network Delay Time (Dijkstra's)
**Difficulty:** Medium | **Pattern:** Dijkstra's shortest path
**LeetCode #743 | From your syllabus directly**

**Problem:** Given directed weighted graph with n nodes, find the minimum time for a signal from node k to reach ALL nodes. Return -1 if impossible.

```
Input: times=[[2,1,1],[2,3,1],[3,4,1]], n=4, k=2
Output: 2
  → from 2: 2→1 (cost 1), 2→3 (cost 1), 3→4 (cost 1+1=2)
  → max distance = 2 (all reached by time 2)
```

> **Hint 1:** Standard Dijkstra from source k. `dist[k]=0`, all others infinity. Use min-heap `(cost, node)`.
>
> **Hint 2:** After Dijkstra, `max(dist.values())` = time for signal to reach all. If any node is still infinity → return -1.

**Complexity Goal:** O(E log V) time

---

## Q34. Accounts Merge (Union-Find)
**Difficulty:** Medium | **Pattern:** Union-Find / DSU
**LeetCode #721**

**Problem:** Given list of accounts `[name, email1, email2, ...]`, merge accounts that share any email.

> **Hint 1:** Use Union-Find. Each email gets an id. For each account, union all its emails together (all emails of one account belong to same person).
>
> **Hint 2:** After all unions, group emails by their root representative. Sort and format output.

**Complexity Goal:** O(N log N) where N = total emails

**Union-Find template:**
```python
parent = {}
def find(x):
    parent.setdefault(x, x)
    if parent[x] != x:
        parent[x] = find(parent[x])  # path compression
    return parent[x]

def union(x, y):
    parent[find(x)] = find(y)
```

---

# SECTION 6 — Binary Search (Advanced)

---

## Q35. Search in Rotated Sorted Array
**Difficulty:** Medium | **Pattern:** Modified binary search
**LeetCode #33 | Key binary search variant**

**Problem:** Sorted array rotated at some pivot. Find target.

```
Input:  [4,5,6,7,0,1,2], target=0  → 4
Input:  [4,5,6,7,0,1,2], target=3  → -1
```

**Core Concept:** At every mid, one half is always sorted. Determine which half, then decide where target lies.

> **Hint 1:** Standard binary search with extra check. If `arr[left] <= arr[mid]` → left half is sorted. Else right half is sorted.
>
> **Hint 2:** If left half sorted and `arr[left] <= target < arr[mid]` → go left. Else go right. Mirror logic for right-half sorted.

**Complexity Goal:** O(log n) time, O(1) space

---

## Q36. Find Minimum in Rotated Sorted Array
**Difficulty:** Medium | **Pattern:** Binary search on answer
**LeetCode #153**

**Problem:** Find the minimum element in a rotated sorted array (no duplicates).

```
Input:  [3,4,5,1,2]  → 1
Input:  [4,5,6,7,0,1,2]  → 0
```

> **Hint 1:** The minimum is at the rotation point. Use binary search. If `arr[mid] > arr[right]` → minimum is in right half. Else minimum is in left half (including mid).
>
> **Hint 2:** `right = mid` (not `mid-1`) when left half sorted — mid itself could be the minimum.

**Complexity Goal:** O(log n) time, O(1) space

---

## Q37. Koko Eating Bananas (Binary Search on Answer)
**Difficulty:** Medium | **Pattern:** Binary search on answer space
**LeetCode #875 | Powerful technique**

**Problem:** Koko has n piles of bananas and h hours. She eats at speed k bananas/hour (one pile per hour). Find minimum k to finish all bananas in h hours.

```
Input:  piles=[3,6,7,11], h=8
Output: 4
  → at speed 4: ceil(3/4)+ceil(6/4)+ceil(7/4)+ceil(11/4) = 1+2+2+3 = 8 hours ✓
```

**Core Concept:** Instead of searching the piles, search the ANSWER SPACE (possible speeds). Binary search on k from 1 to max(piles).

> **Hint 1:** For a given speed k, can she finish in h hours? `time = sum(ceil(pile/k) for pile in piles)`. This is a monotonic function — if k works, k+1 also works.
>
> **Hint 2:** Binary search on k: `low=1, high=max(piles)`. If `canFinish(mid, h)` → try slower (`high=mid`). Else `low=mid+1`.

**Complexity Goal:** O(n log m) where m = max pile size

**This pattern applies to:** "Minimum speed/capacity/days to..." problems. Answer is always monotonic.

---

## Q38. Median of Two Sorted Arrays
**Difficulty:** Hard | **Pattern:** Binary search on partition
**LeetCode #4**

**Problem:** Given two sorted arrays, find the median of the combined sorted array in O(log(m+n)).

```
Input:  [1,3] and [2]      → 2.0
Input:  [1,2] and [3,4]    → 2.5
```

**Core Concept:** Binary search on the smaller array to find the right partition point. Ensure left halves of both arrays combined have exactly (m+n)/2 elements, all ≤ right halves.

> **Hint 1:** Binary search on `nums1` (smaller). Partition nums1 at `i`, nums2 at `j = (m+n+1)//2 - i`. Valid partition: `nums1[i-1] <= nums2[j]` AND `nums2[j-1] <= nums1[i]`.
>
> **Hint 2:** If `nums1[i-1] > nums2[j]` → move i left. If `nums2[j-1] > nums1[i]` → move i right.

**Complexity Goal:** O(log(min(m,n))) time

---

# SECTION 7 — Hashing & Frequency Patterns

---

## Q39. Top K Frequent Elements
**Difficulty:** Medium | **Pattern:** HashMap + Heap (or Bucket Sort)
**LeetCode #347**

**Problem:** Return k most frequent elements.

```
Input:  [1,1,1,2,2,3], k=2
Output: [1,2]
```

> **Hint 1:** Count frequencies with Counter. Use min-heap of size k. Push (freq, num). When heap size > k, pop the minimum. Remaining heap = top k frequent.
>
> **Hint 2 (Bucket Sort O(n)):** Create frequency buckets `buckets[freq] = [nums with that freq]`. Scan from high to low frequency.

**Complexity Goal:** O(n log k) with heap, O(n) with bucket sort

---

## Q40. Group Anagrams
**Difficulty:** Medium | **Pattern:** Sorted string as HashMap key
**LeetCode #49**

**Problem:** Group strings that are anagrams of each other.

```
Input:  ["eat","tea","tan","ate","nat","bat"]
Output: [["bat"],["nat","tan"],["ate","eat","tea"]]
```

> **Hint 1:** Two strings are anagrams iff their sorted versions are identical. Use sorted string as dict key.
>
> **Hint 2:** `defaultdict(list)`. For each word, key = `tuple(sorted(word))`. Append word to its group.

**Complexity Goal:** O(n × k log k) where k = max string length

---

# SECTION 8 — Dynamic Programming (Intro)

---

## Q41. Climbing Stairs
**Difficulty:** Easy | **Pattern:** DP — Fibonacci variant
**LeetCode #70 | First DP problem**

**Problem:** You can climb 1 or 2 steps at a time. How many distinct ways to reach the nth step?

```
n=2 → 2  (1+1 or 2)
n=3 → 3  (1+1+1, 1+2, 2+1)
n=4 → 5
n=5 → 8
```

**Core Concept:** To reach step n, you came from step n-1 (1 step) or step n-2 (2 steps). So `ways(n) = ways(n-1) + ways(n-2)` — it IS Fibonacci!

> **Hint 1:** `dp[i] = dp[i-1] + dp[i-2]`. Base cases: `dp[1]=1, dp[2]=2`.
>
> **Hint 2 (Optimized):** Only need last 2 values. Use two variables instead of array. O(1) space.

**Complexity Goal:** O(n) time, O(1) space

---

## Q42. Coin Change
**Difficulty:** Medium | **Pattern:** DP — Unbounded knapsack
**LeetCode #322 | Classic DP**

**Problem:** Given coin denominations and an amount, find the minimum number of coins to make that amount. Return -1 if impossible.

```
coins=[1,2,5], amount=11 → 3   (5+5+1)
coins=[2], amount=3      → -1
```

**Core Concept:** `dp[i]` = minimum coins to make amount i. For each coin, `dp[i] = min(dp[i], dp[i - coin] + 1)`.

> **Hint 1:** Initialize `dp = [inf] * (amount+1)`. `dp[0] = 0` (0 coins for amount 0). For each amount i from 1 to amount, try every coin.
>
> **Hint 2:** `for coin in coins: if coin <= i: dp[i] = min(dp[i], dp[i-coin] + 1)`. Final answer: `dp[amount]` if not inf else -1.

**Complexity Goal:** O(amount × len(coins)) time, O(amount) space

---

## Q43. Longest Common Subsequence
**Difficulty:** Medium | **Pattern:** 2D DP
**LeetCode #1143**

**Problem:** Find length of longest common subsequence (LCS) of two strings.

```
"abcde" and "ace"  → 3  (LCS = "ace")
"abc" and "abc"    → 3
"abc" and "def"    → 0
```

**Core Concept:** `dp[i][j]` = LCS of `text1[:i]` and `text2[:j]`. If chars match: `dp[i][j] = dp[i-1][j-1] + 1`. Else: `max(dp[i-1][j], dp[i][j-1])`.

> **Hint 1:** 2D table. Rows = text1, Cols = text2. Fill row by row.
>
> **Hint 2:** `if text1[i-1] == text2[j-1]: dp[i][j] = dp[i-1][j-1] + 1` else `max of top/left`. Answer at `dp[m][n]`.

**Complexity Goal:** O(m×n) time, O(m×n) space (can optimize to O(n))

---

## Q44. House Robber
**Difficulty:** Medium | **Pattern:** DP — cannot pick adjacent
**LeetCode #198**

**Problem:** Rob houses in a row. Cannot rob two adjacent houses. Maximize total.

```
[1,2,3,1] → 4  (rob house 0 and 2: 1+3=4)
[2,7,9,3,1] → 12  (rob house 0,2,4: 2+9+1=12)
```

> **Hint 1:** `dp[i]` = max money robbing houses 0..i. Either skip house i: `dp[i-1]`, or rob it: `nums[i] + dp[i-2]`. Take max.
>
> **Hint 2 (O(1) space):** Only keep prev2 and prev1. `curr = max(prev1, prev2 + num)`. Slide forward.

**Complexity Goal:** O(n) time, O(1) space

---

## Pattern Summary — Part 2

```
PATTERN                 TRIGGER WORDS                        KEY TOOL
─────────────────────────────────────────────────────────────────────
DFS on tree             "depth", "path", "validate"          recursion
BFS on tree/graph       "level", "shortest path"             deque
BST inorder             "kth smallest/largest", "sorted"     inorder traversal
Dijkstra                "shortest path", "weighted graph"    heapq
Topological sort        "prerequisites", "dependencies"      in-degree + BFS
Union-Find              "connected components", "merge"      parent + rank
Binary search on ans    "minimum speed/days/capacity"        bs on answer space
2D DP                   "LCS", "edit distance", "grid path"  dp[i][j] table
1D DP                   "fibonacci-like", "climb stairs"     dp[i] = f(i-1,i-2)
Flood fill (DFS/BFS)    "islands", "connected regions"       mark visited
```

## DP Decision Framework

```
When to use DP:
  "Optimal substructure" = optimal answer uses optimal sub-answers
  "Overlapping subproblems" = same sub-problems computed many times

Steps:
  1. Define what dp[i] (or dp[i][j]) represents
  2. Find the recurrence relation
  3. Set base cases
  4. Fill table in correct order
  5. Answer is usually dp[n] or dp[m][n]

Common DP types:
  Fibonacci-style:   dp[i] = f(dp[i-1], dp[i-2])
  Knapsack:          dp[i][w] = include/exclude item i
  LCS/Edit Distance: dp[i][j] = match/mismatch chars
  Grid paths:        dp[i][j] = from top/left
```

## Complexity & Interview Cheat Sheet

```
SORTING CHOICE (for interviews):
  "Need stable sort" → Merge Sort (or Python's sorted() — Timsort)
  "In-place, avg case" → Quick Sort
  "Guaranteed O(n log n), in-place" → Heap Sort
  "Nearly sorted" → Insertion Sort

GRAPH CHOICE:
  "Shortest path, unweighted" → BFS
  "Shortest path, weighted +ve" → Dijkstra
  "Detect cycle, ordering" → DFS / Topological Sort
  "Connected components, merge sets" → Union-Find

TREE CHOICE:
  "Level-by-level" → BFS
  "Path, depth, validate" → DFS
  "BST + sorted order" → Inorder
  "BST + range" → DFS with bounds

SPACE OPTIMIZATION:
  Recursion → stack = O(h), h=height
  2D DP → often reducible to 1D (use rolling array)
  Graph → adjacency list O(V+E) beats matrix O(V²) for sparse
```
