# DSA502MJ — Data Structures & Algorithms | Part 1
> Unit 1: Algorithm Analysis + Arrays | Unit 2: Stacks & Queues | Unit 3: Linked Lists
> Language: Python (concepts are language-agnostic) | SPPU MCA Sem 1

---

# UNIT 1 — Algorithm Analysis & Arrays

## 1.1 Why Complexity?

Before writing code ask two things:
- **Time Complexity** — how does runtime grow as input size `n` grows?
- **Space Complexity** — how much extra memory does the algorithm use?

This is Big-O. It's the most asked concept across every DS/Algo exam and interview.

---

## 1.2 Asymptotic Notations

| Notation | Meaning | Think of it as |
|----------|---------|----------------|
| **O (Big-O)** | Upper bound | Worst case — "at most this slow" |
| **Ω (Big-Omega)** | Lower bound | Best case — "at least this fast" |
| **Θ (Big-Theta)** | Tight bound | Both worst and best are same order |

**Common complexities ranked best → worst:**
```
O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(n³) < O(2ⁿ) < O(n!)
```

**How to read complexity from code:**
```python
# O(1) — no loop, fixed ops
def get_first(lst):
    return lst[0]

# O(n) — single loop
for i in range(n):
    print(i)

# O(n²) — nested loops
for i in range(n):
    for j in range(n):
        print(i, j)

# O(log n) — input halved each step
while n > 1:
    n = n // 2

# O(n log n) — loop + halving (Merge Sort, Heap Sort)

# Rules: drop constants and lower terms
# O(2n + 5) → O(n)
# O(n² + n) → O(n²)
```

**Space Complexity:**
- Iterative algorithms → usually O(1) extra space
- Recursion → O(depth) for the call stack
- Creating a new list of size n → O(n) space

---

## 1.3 Best / Worst / Average Case

```
Linear Search on [3, 7, 1, 9, 4] looking for x:

Best case   → x is at index 0 → O(1)       → Ω(1)
Worst case  → x is last or missing → O(n)   → O(n)
Average     → x is somewhere in middle → O(n/2) → Θ(n)
```

The notation you use depends on what you're describing:
- Use **O** when talking about worst case (most common in exams)
- Use **Ω** when talking about best case
- Use **Θ** when both are the same order

---

## 1.4 Recurrence Relations (Recursive Algorithms)

Every recursive algorithm has a recurrence relation:

```
T(n) = T(n/2) + O(1)      → Binary Search     → O(log n)
T(n) = T(n-1) + O(1)      → Linear recursion  → O(n)
T(n) = 2T(n/2) + O(n)     → Merge Sort        → O(n log n)
T(n) = 2T(n-1) + O(1)     → Tower of Hanoi    → O(2ⁿ)
```

**Master Theorem** (for T(n) = aT(n/b) + f(n)):
- Compare f(n) with n^(log_b a)
- Equal → multiply by log n → Θ(n^(log_b a) · log n)
- f(n) smaller → Θ(n^(log_b a))
- f(n) larger → Θ(f(n))

Merge Sort: a=2, b=2 → n^(log₂2) = n¹ = n. f(n)=n. Equal → O(n log n) ✓

---

## 1.5 Abstract Data Type (ADT)

**ADT** = defines WHAT operations a data structure supports, not HOW they are implemented.

```
Stack ADT:
  push(x)   — add element
  pop()     — remove and return top
  peek()    — see top without removing
  is_empty() — check if empty

The ADT doesn't say: "use an array" or "use a linked list"
That's the implementation detail — separate concern.
```

Python analogy: a `list` is an ADT backed by a dynamic array. You don't care how Python manages memory — you just call `append()`, `pop()`.

---

## 1.6 Arrays — 1D and 2D

Python uses **lists** as dynamic arrays.

```python
# 1D Array
arr = [10, 20, 30, 40, 50]
arr[2]          # 30 — O(1) access by index
arr.append(60)  # O(1) amortized — add at end
arr.insert(1, 15) # O(n) — insert at position (shifts elements)
arr.pop()       # O(1) — remove from end
arr.pop(1)      # O(n) — remove from middle

# 2D Array (list of lists)
matrix = [[1, 2, 3],
          [4, 5, 6],
          [7, 8, 9]]
matrix[1][2]    # 6 — row 1, col 2

# Matrix Multiplication — O(n³)
n = len(A)
C = [[0]*n for _ in range(n)]
for i in range(n):
    for j in range(n):
        for k in range(n):
            C[i][j] += A[i][k] * B[k][j]
```

**Key array facts:**
- Access by index: O(1)
- Search (unsorted): O(n)
- Insert/Delete at end: O(1)
- Insert/Delete at middle: O(n) — shifting required
- Memory: contiguous, cache-friendly

---

## 1.7 Sparse Matrix — Triplet Representation

A matrix is **sparse** when most elements are 0. Storing the full matrix wastes memory.
**Solution:** Store only non-zero elements as (row, col, value) triples.

```
Matrix:          Triplet Table:
0  0  3          [(0,2,3), (1,1,4)]
0  4  0
0  0  0
```

```python
def to_triplet(matrix):
    triplets = []
    rows = len(matrix)
    cols = len(matrix[0])
    for i in range(rows):
        for j in range(cols):
            if matrix[i][j] != 0:
                triplets.append((i, j, matrix[i][j]))
    return triplets

# Transpose: swap row and col of each triplet
def transpose_sparse(triplets):
    return sorted([(col, row, val) for row, col, val in triplets])
# Time: O(t) where t = number of non-zero elements
```

---

## 1.8 Recursion in Python

```python
# Factorial — T(n) = T(n-1) + O(1) → O(n)
def factorial(n):
    if n == 0 or n == 1:   # base case — ALWAYS needed
        return 1
    return n * factorial(n - 1)

# Fibonacci — T(n) = T(n-1) + T(n-2) → O(2ⁿ) naive
def fib(n):
    if n <= 1:
        return n
    return fib(n-1) + fib(n-2)

# Fibonacci with memoization → O(n)
from functools import lru_cache

@lru_cache(maxsize=None)
def fib_memo(n):
    if n <= 1: return n
    return fib_memo(n-1) + fib_memo(n-2)
```

**Key recursion rules:**
1. Always have a **base case** (stops recursion)
2. Each call must move **closer to base case**
3. Recursion uses **call stack** — deep recursion → `RecursionError`
4. Python default recursion limit: 1000 (`sys.setrecursionlimit()` to change)

---

### Questions — Unit 1

**Q1.** What is the time complexity? Justify:
```python
# (a)
i = 1
while i < n:
    i *= 2

# (b)
for i in range(n):
    for j in range(i, n):
        print(i + j)

# (c)
def f(n):
    if n <= 1: return 1
    return f(n//2) + f(n//2)
```

**Q2.** Explain O, Ω, Θ with an example using linear search. Which notation fits best case, worst case, and average case?

**Q3.** What is an ADT? How does Python's `list` serve as the array ADT? What operations does it expose and what are their complexities?

**Q4.** Represent this sparse matrix in triplet form and find its transpose:
```
0  0  5  0
0  3  0  0
0  0  0  7
```

**Q5.** Write a recursive Python function to compute GCD using Euclid's algorithm. Write the recurrence relation and find its time complexity.

**Q6.** Why does naive recursive Fibonacci have O(2ⁿ) complexity? How does memoization fix it? Draw the recursion tree for fib(5).

---

# UNIT 2 — Stacks and Queues

## 2.1 Stack — LIFO (Last In First Out)

**Mental model:** A stack of plates — last placed is first removed.

```
push(5) → [5]
push(3) → [5, 3]
push(7) → [5, 3, 7]
pop()   → returns 7, stack = [5, 3]
peek()  → returns 3
```

```python
# Python list as Stack — built-in, most common approach
stack = []

stack.append(10)   # push — O(1)
stack.append(20)
stack.append(30)

stack.pop()        # pop — O(1) → returns 30
stack[-1]          # peek — O(1) → returns 20
len(stack) == 0    # is_empty

# Stack using a class (OOP approach)
class Stack:
    def __init__(self):
        self._data = []

    def push(self, x):
        self._data.append(x)        # O(1)

    def pop(self):
        if self.is_empty():
            raise IndexError("Stack underflow")
        return self._data.pop()     # O(1)

    def peek(self):
        return self._data[-1]       # O(1)

    def is_empty(self):
        return len(self._data) == 0

    def __len__(self):
        return len(self._data)
```

| Operation | Time | Note |
|-----------|------|------|
| push | O(1) | append to end |
| pop | O(1) | remove from end |
| peek | O(1) | read last element |
| is_empty | O(1) | |

---

## 2.2 Stack Application — Infix / Prefix / Postfix

**Why postfix?** Computers evaluate without needing parentheses or precedence rules.

```
Infix:   A + B * C       (human-readable, needs precedence rules)
Postfix: A B C * +       (machine-friendly, left to right)
Prefix:  + A * B C
```

**Operator precedence (high to low):**
```
( )   — highest
^     — right associative
* /   — before + -
+ -   — lowest
```

### Infix → Postfix Algorithm:
```
1. Scan left to right
2. Operand → output directly
3. '('  → push to stack
4. ')'  → pop and output until '('
5. Operator → pop operators with >= precedence, then push current
6. End → pop remaining stack to output
```

```
Trace: A + B * C - D
A   → output: A
+   → stack: [+]
B   → output: A B
*   → stack: [+, *]      (* > + so push without popping)
C   → output: A B C
-   → pop * → A B C *
    → pop + → A B C * +
    → push - → stack: [-]
D   → output: A B C * + D
End → pop - → A B C * + D -
```

### Postfix Evaluation:
```
1. Operand → push
2. Operator → pop 2, compute (second op first), push result
```

```python
def evaluate_postfix(expr):
    stack = []
    for token in expr.split():
        if token.lstrip('-').isdigit():
            stack.append(int(token))
        else:
            b = stack.pop()   # second operand
            a = stack.pop()   # first operand
            if token == '+': stack.append(a + b)
            elif token == '-': stack.append(a - b)
            elif token == '*': stack.append(a * b)
            elif token == '/': stack.append(a // b)
    return stack[0]

evaluate_postfix("5 3 2 * +")  # 5 + (3*2) = 11
# Time: O(n)
```

---

## 2.3 Queue — FIFO (First In First Out)

**Mental model:** A line at a ticket counter. First person in = first served.

```python
# Python collections.deque — best for Queue (O(1) both ends)
from collections import deque

q = deque()
q.append(10)       # enqueue — O(1)
q.append(20)
q.append(30)
q.popleft()        # dequeue — O(1) → returns 10
q[0]               # front — O(1) → returns 20

# DO NOT use plain list as Queue:
# list.pop(0) is O(n) because it shifts all elements
# deque.popleft() is O(1) — doubly linked list internally

# Queue using class
class Queue:
    def __init__(self):
        self._data = deque()

    def enqueue(self, x):
        self._data.append(x)        # O(1)

    def dequeue(self):
        if self.is_empty():
            raise IndexError("Queue underflow")
        return self._data.popleft() # O(1)

    def front(self):
        return self._data[0]        # O(1)

    def is_empty(self):
        return len(self._data) == 0
```

---

## 2.4 Circular Queue

**Problem with simple queue:** In array implementation, after dequeuing, front index moves right — space on left is wasted even though the queue isn't full.

**Fix:** Use modular arithmetic to wrap around.

```python
class CircularQueue:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = [None] * capacity
        self.front = -1
        self.rear = -1

    def is_full(self):
        return (self.rear + 1) % self.capacity == self.front

    def is_empty(self):
        return self.front == -1

    def enqueue(self, x):
        if self.is_full():
            print("Queue Full")
            return
        if self.front == -1:
            self.front = 0
        self.rear = (self.rear + 1) % self.capacity   # wrap around
        self.data[self.rear] = x

    def dequeue(self):
        if self.is_empty():
            print("Queue Empty")
            return
        val = self.data[self.front]
        if self.front == self.rear:
            self.front = self.rear = -1   # queue becomes empty
        else:
            self.front = (self.front + 1) % self.capacity
        return val
# All ops: O(1)
```

---

## 2.5 Deque & Priority Queue

**Deque (Double-Ended Queue):** Insert and delete from BOTH ends.

```python
from collections import deque
dq = deque()
dq.append(10)       # add to right
dq.appendleft(5)    # add to left
dq.pop()            # remove from right
dq.popleft()        # remove from left
# All ops: O(1)
```

**Priority Queue:** Element with highest priority dequeued first.

```python
import heapq

# Min-heap (default in Python — smallest priority first)
pq = []
heapq.heappush(pq, (1, "low priority"))
heapq.heappush(pq, (5, "high priority"))
heapq.heappush(pq, (3, "medium"))

heapq.heappop(pq)  # returns (1, "low priority") — smallest first

# For max-heap: negate the priority
heapq.heappush(pq, (-5, "highest"))
# -(-5) = 5 — this element comes out first
```

| Structure | Insert | Delete | Peek |
|-----------|--------|--------|------|
| Queue (deque) | O(1) | O(1) | O(1) |
| Priority Queue (heap) | O(log n) | O(log n) | O(1) |

---

### Questions — Unit 2

**Q1.** Convert to Postfix and show full stack trace:
- `(A + B) * (C - D)`
- `5 + 3 * 2 - 8 / 4` (use numbers, evaluate final answer)

**Q2.** Implement a Stack in Python using a list. Add a method `min_element()` that returns the minimum in O(1) using an auxiliary stack. (Classic interview problem)

**Q3.** Why is `collections.deque` preferred over `list` for implementing a Queue in Python? What is the internal data structure of `deque`?

**Q4.** Show enqueue/dequeue operations on a Circular Queue of size 5: insert 10,20,30 → dequeue twice → insert 40,50,60. Show `front` and `rear` values after each operation.

**Q5.** Explain how the function call stack works in Python. Write a recursive function and trace the stack frames. What is `RecursionError` and when does it occur?

**Q6.** What are real-world applications of: Stack, Queue, Deque, Priority Queue? Give one specific software system example for each.

---

# UNIT 3 — Linked Lists

## 3.1 Array vs Linked List — The Core Trade-off

| Feature | Array (Python list) | Linked List |
|---------|---------------------|-------------|
| Access by index | O(1) | O(n) — must traverse |
| Insert at end | O(1) amortized | O(1) with tail pointer |
| Insert at middle | O(n) — shifting | O(1) — just relink |
| Delete from middle | O(n) — shifting | O(1) — just relink |
| Memory | Contiguous, cache-friendly | Non-contiguous, pointer overhead |
| Size | Dynamic in Python | Dynamic |

**Use LL when:** frequent inserts/deletes in middle, size unknown.
**Use array when:** frequent random access by index, cache matters.

---

## 3.2 Singly Linked List

```python
class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

class SinglyLinkedList:
    def __init__(self):
        self.head = None

    def insert_front(self, data):          # O(1)
        node = Node(data)
        node.next = self.head
        self.head = node

    def insert_end(self, data):            # O(n)
        node = Node(data)
        if not self.head:
            self.head = node
            return
        curr = self.head
        while curr.next:
            curr = curr.next
        curr.next = node

    def delete(self, data):                # O(n)
        if not self.head:
            return
        if self.head.data == data:
            self.head = self.head.next
            return
        curr = self.head
        while curr.next and curr.next.data != data:
            curr = curr.next
        if curr.next:
            curr.next = curr.next.next

    def display(self):                     # O(n)
        curr = self.head
        while curr:
            print(curr.data, end=" → ")
            curr = curr.next
        print("None")

    def search(self, data):                # O(n)
        curr = self.head
        while curr:
            if curr.data == data:
                return True
            curr = curr.next
        return False
```

### Reverse a Linked List — Most Common Exam Question

```python
def reverse(self):                         # O(n), O(1) space
    prev = None
    curr = self.head
    while curr:
        next_node = curr.next    # save next
        curr.next = prev         # reverse pointer
        prev = curr              # move prev forward
        curr = next_node         # move curr forward
    self.head = prev

# Dry-run on 1 → 2 → 3 → 4 → None:
# Step 1: prev=None,  curr=1 → 1.next=None,  prev=1, curr=2
# Step 2: prev=1,     curr=2 → 2.next=1,     prev=2, curr=3
# Step 3: prev=2,     curr=3 → 3.next=2,     prev=3, curr=4
# Step 4: prev=3,     curr=4 → 4.next=3,     prev=4, curr=None
# head = 4 → result: 4 → 3 → 2 → 1 → None
```

---

## 3.3 Doubly Linked List

```python
class DNode:
    def __init__(self, data):
        self.data = data
        self.prev = None
        self.next = None

class DoublyLinkedList:
    def __init__(self):
        self.head = None

    def insert_front(self, data):          # O(1)
        node = DNode(data)
        node.next = self.head
        if self.head:
            self.head.prev = node
        self.head = node

    def delete_node(self, node):           # O(1) — given the node directly
        if node.prev:
            node.prev.next = node.next
        else:
            self.head = node.next          # deleting head
        if node.next:
            node.next.prev = node.prev

    def display_forward(self):
        curr = self.head
        while curr:
            print(curr.data, end=" ⇄ ")
            curr = curr.next
        print("None")

    def display_backward(self):            # traverse from tail to head
        curr = self.head
        while curr.next:
            curr = curr.next
        while curr:
            print(curr.data, end=" ← ")
            curr = curr.prev
        print("None")

# Key advantage: O(1) deletion when you have the node reference
# (SLL needs O(n) to find the previous node)
```

---

## 3.4 Circular Linked List

```python
class CircularLL:
    def __init__(self):
        self.head = None

    def insert_end(self, data):
        node = Node(data)
        if not self.head:
            node.next = node       # points to itself
            self.head = node
            return
        curr = self.head
        while curr.next != self.head:   # stop one before head
            curr = curr.next
        curr.next = node
        node.next = self.head

    def display(self):
        if not self.head:
            return
        curr = self.head
        while True:
            print(curr.data, end=" → ")
            curr = curr.next
            if curr == self.head:
                break
        print("(back to head)")

# Use cases: round-robin CPU scheduling, circular buffer,
#            multiplayer board games (turn cycling)
```

---

## 3.5 Floyd's Cycle Detection — Classic Problem

**Problem:** Detect if a linked list has a loop.

```python
def has_cycle(head):
    slow = head
    fast = head
    while fast and fast.next:
        slow = slow.next        # moves 1 step
        fast = fast.next.next   # moves 2 steps
        if slow == fast:
            return True         # they meet → cycle exists
    return False
# Time: O(n), Space: O(1)
# Intuition: fast catches up to slow inside the loop like two runners on a track
```

---

## 3.6 Polynomial Representation using Linked List

```python
class PolyNode:
    def __init__(self, coeff, exp):
        self.coeff = coeff
        self.exp = exp
        self.next = None

# P(x) = 3x⁴ + 2x² + 5
# [3|4] → [2|2] → [5|0] → None

def add_polynomials(p1, p2):
    dummy = PolyNode(0, 0)
    curr = dummy
    while p1 and p2:
        if p1.exp == p2.exp:
            node = PolyNode(p1.coeff + p2.coeff, p1.exp)
            p1, p2 = p1.next, p2.next
        elif p1.exp > p2.exp:
            node = PolyNode(p1.coeff, p1.exp)
            p1 = p1.next
        else:
            node = PolyNode(p2.coeff, p2.exp)
            p2 = p2.next
        curr.next = node
        curr = curr.next
    curr.next = p1 or p2   # append remaining
    return dummy.next
# Time: O(m + n) where m, n = number of terms
```

---

### Questions — Unit 3

**Q1.** Write Python code to reverse a singly linked list iteratively. Dry-run on `1 → 2 → 3 → 4 → None`. What is the time and space complexity?

**Q2.** Implement Floyd's cycle detection algorithm. Explain WHY slow and fast pointers will always meet inside a cycle.

**Q3.** Write code to find the nth node from the END of a linked list in a single traversal. What is your approach? (Hint: two pointers)

**Q4.** What is the advantage of a Doubly Linked List over Singly? For which operation does DLL give O(1) that SLL gives O(n)?

**Q5.** Represent `4x³ + 2x + 7` and `3x³ + x² + 1` as linked lists. Trace the `add_polynomials` function step by step and show the resulting list.

**Q6.** Compare: Array vs Singly LL vs Doubly LL. For each of these operations, which structure wins and why?
- Random access
- Insert at beginning
- Delete a known node (you have the pointer)
- Reverse traversal
