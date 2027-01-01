# DSA — Dynamic Programming
> The most tested topic in SE-I interviews after arrays and trees.  
> Pattern: identify overlapping subproblems → memoize or tabulate → eliminate redundant work.

---

## Chapter 1 — What is Dynamic Programming?

DP is an optimization over plain recursion. When a recursive solution recomputes the same subproblems multiple times, DP stores the result the first time and reuses it.

**Two conditions for DP to apply:**
1. **Optimal Substructure** — optimal solution built from optimal sub-solutions
2. **Overlapping Subproblems** — same subproblems solved repeatedly

**Two approaches:**

| Approach | Direction | How | Space |
|---|---|---|---|
| **Memoization** (Top-Down) | Start at problem, recurse down | Cache results as you go | O(n) recursion stack + cache |
| **Tabulation** (Bottom-Up) | Start at base cases, build up | Fill a table iteratively | O(n) table, no recursion stack |

**Mental model:**
```
Recursion = tree of calls, recomputes same nodes
           fib(5)
          /       \
       fib(4)   fib(3)
       /    \   /    \
   fib(3) fib(2) fib(2) fib(1)   ← fib(3) and fib(2) computed TWICE

DP = compute each node once, store result, reuse
```

---

## Chapter 2 — Fibonacci: The Gateway Problem

### Naive Recursion — O(2ⁿ) time

```python
def fib(n):
    if n <= 1:
        return n
    return fib(n-1) + fib(n-2)

# fib(40) = ~1 billion calls. fib(50) takes minutes.
# Every subproblem recomputed exponentially.
```

### Memoization (Top-Down DP) — O(n) time, O(n) space

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def fib_memo(n):
    if n <= 1:
        return n
    return fib_memo(n-1) + fib_memo(n-2)

# Or manually:
def fib_memo(n, memo={}):
    if n in memo:
        return memo[n]         # already computed → return instantly
    if n <= 1:
        return n
    memo[n] = fib_memo(n-1, memo) + fib_memo(n-2, memo)
    return memo[n]

# fib_memo(50) → instant. Each value computed exactly once.
```

### Tabulation (Bottom-Up DP) — O(n) time, O(n) space

```python
def fib_tab(n):
    if n <= 1:
        return n
    dp = [0] * (n + 1)
    dp[0] = 0
    dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i-1] + dp[i-2]   # build from base cases up
    return dp[n]

# dp[0]=0, dp[1]=1, dp[2]=1, dp[3]=2, dp[4]=3, dp[5]=5 ...
```

### Space Optimized — O(1) space

```python
def fib_opt(n):
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(2, n + 1):
        a, b = b, a + b   # only keep last two values
    return b

# fib(50) → instant, only 2 variables in memory
```

**Q: When do you prefer memoization over tabulation?**  
When the recursion tree is sparse — not all subproblems are needed. Memoization only computes what's actually called. Tabulation fills the entire table even if some entries aren't needed.

---

## Chapter 3 — 0/1 Knapsack — Core DP Template

**Problem:** Given N items with weights and values, pick items to maximize value without exceeding weight capacity W. Each item used at most once (0/1).

```
Items:    weight=[2,3,4,5], value=[3,4,5,6], capacity=5
Answer:   pick item 0 (w=2,v=3) + item 1 (w=3,v=4) = weight 5, value 7
```

### Memoization approach

```python
def knapsack_memo(weights, values, capacity, n, memo={}):
    if n == 0 or capacity == 0:
        return 0
    if (n, capacity) in memo:
        return memo[(n, capacity)]

    # Don't include item n-1
    exclude = knapsack_memo(weights, values, capacity, n-1, memo)

    # Include item n-1 (only if it fits)
    include = 0
    if weights[n-1] <= capacity:
        include = values[n-1] + knapsack_memo(
            weights, values, capacity - weights[n-1], n-1, memo
        )

    memo[(n, capacity)] = max(include, exclude)
    return memo[(n, capacity)]
```

### Tabulation approach — standard exam form

```python
def knapsack(weights, values, capacity):
    n = len(weights)
    # dp[i][w] = max value using first i items with capacity w
    dp = [[0] * (capacity + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):           # for each item
        for w in range(capacity + 1):   # for each capacity
            # Don't take item i
            dp[i][w] = dp[i-1][w]

            # Take item i (if it fits)
            if weights[i-1] <= w:
                dp[i][w] = max(
                    dp[i][w],
                    values[i-1] + dp[i-1][w - weights[i-1]]
                )

    return dp[n][capacity]

# Dry-run: weights=[2,3,4,5], values=[3,4,5,6], capacity=5
# dp table (rows=items 0-4, cols=capacity 0-5):
#     0  1  2  3  4  5
# 0 [ 0  0  0  0  0  0 ]
# 1 [ 0  0  3  3  3  3 ]  item(w=2,v=3)
# 2 [ 0  0  3  4  4  7 ]  item(w=3,v=4) — w=5: take both = 7
# 3 [ 0  0  3  4  5  7 ]
# 4 [ 0  0  3  4  5  7 ]
# Answer: dp[4][5] = 7
```

**Time:** O(n × W) | **Space:** O(n × W)

**Q: Why is 0/1 Knapsack called "0/1"?**  
Each item is either taken (1) or not taken (0). You can't take fractions or multiple copies. Fractional Knapsack (where you can take fractions) is solved greedily — sort by value/weight ratio and take greedily — O(n log n), no DP needed.

---

## Chapter 4 — Coin Change — Count Ways / Minimum Coins

### Problem 1: Minimum coins to make amount

```python
def coin_change_min(coins, amount):
    """
    Return minimum coins needed to make 'amount'.
    Return -1 if impossible.
    """
    dp = [float('inf')] * (amount + 1)
    dp[0] = 0    # base: 0 coins for amount 0

    for amt in range(1, amount + 1):
        for coin in coins:
            if coin <= amt:
                dp[amt] = min(dp[amt], 1 + dp[amt - coin])

    return dp[amount] if dp[amount] != float('inf') else -1

# Example: coins=[1,5,6,9], amount=11
# dp[0]=0, dp[1]=1(1), dp[5]=1(5), dp[6]=1(6),
# dp[10]=2(5+5), dp[11]=2(5+6)
# Answer: 2

# Dry-run for coins=[1,2,5], amount=5:
# dp[0]=0
# dp[1]=min(inf, 1+dp[0])=1        (using coin 1)
# dp[2]=min(inf, 1+dp[1], 1+dp[0])=1  (using coin 2)
# dp[3]=min(inf,1+dp[2],1+dp[1])=2
# dp[4]=min(inf,1+dp[3],1+dp[2])=2
# dp[5]=min(inf,1+dp[4],1+dp[3],1+dp[0])=1  (using coin 5)
# Answer: 1
```

### Problem 2: Count number of ways to make amount

```python
def coin_change_ways(coins, amount):
    """
    Return how many different ways to make 'amount'.
    Coins can be reused (unbounded).
    """
    dp = [0] * (amount + 1)
    dp[0] = 1    # one way to make 0: use no coins

    for coin in coins:
        for amt in range(coin, amount + 1):
            dp[amt] += dp[amt - coin]

    return dp[amount]

# coins=[1,2,3], amount=4
# After coin=1: dp=[1,1,1,1,1]
# After coin=2: dp=[1,1,2,2,3]   (dp[2]+=dp[0], dp[3]+=dp[1], dp[4]+=dp[2])
# After coin=3: dp=[1,1,2,3,4]
# Answer: 4 ways: {1+1+1+1}, {1+1+2}, {1+3}, {2+2}

# KEY: outer loop = coins (not amounts) → each coin processed once → no duplicates
# If outer=amounts, inner=coins → counts {1,2} and {2,1} as different → wrong
```

**Q: What's the difference between the two coin change problems?**  
Minimum coins = optimization (find fewest). Count ways = combinatorics (count distinct combinations). Different DP tables, different transitions. Minimum uses `min()`, ways uses `sum`.

---

## Chapter 5 — Longest Common Subsequence (LCS)

**Problem:** Given two strings, find the length of the longest subsequence present in both.

```
s1 = "ABCBDAB"
s2 = "BDCABA"
LCS = "BCBA" or "BDAB" → length = 4
```

```python
def lcs(s1, s2):
    m, n = len(s1), len(s2)
    # dp[i][j] = LCS length for s1[:i] and s2[:j]
    dp = [[0] * (n + 1) for _ in range(m + 1)]

    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i-1] == s2[j-1]:         # characters match
                dp[i][j] = 1 + dp[i-1][j-1]
            else:                            # don't match — take best without one char
                dp[i][j] = max(dp[i-1][j], dp[i][j-1])

    return dp[m][n]

# Dry-run: s1="ABC", s2="AC"
#     ""  A  C
# ""  [0  0  0]
# A   [0  1  1]   s1[0]==s2[0]='A' → 1+dp[0][0]=1
# B   [0  1  1]   no match → max(dp[1][1],dp[2][0])=1
# C   [0  1  2]   s1[2]==s2[1]='C' → 1+dp[1][0]=2
# Answer: 2 ("AC")
```

**Time:** O(m × n) | **Space:** O(m × n)

### LCS variants (same table, different question):

```python
# Longest Common Substring (must be contiguous — different!)
def lcs_substring(s1, s2):
    m, n = len(s1), len(s2)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    max_len = 0
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i-1] == s2[j-1]:
                dp[i][j] = 1 + dp[i-1][j-1]
                max_len = max(max_len, dp[i][j])
            # No else — reset to 0 if mismatch (contiguous required)
    return max_len

# Shortest Common Supersequence length = m + n - LCS(s1,s2)
# Edit Distance (Levenshtein): another 2D DP table
```

---

## Chapter 6 — Longest Increasing Subsequence (LIS)

**Problem:** Find the length of the longest strictly increasing subsequence.

```
arr = [10, 9, 2, 5, 3, 7, 101, 18]
LIS = [2, 3, 7, 101] or [2, 5, 7, 101] → length = 4
```

### O(n²) DP approach

```python
def lis(arr):
    n = len(arr)
    # dp[i] = length of LIS ending at index i
    dp = [1] * n   # every element is an LIS of length 1 by itself

    for i in range(1, n):
        for j in range(i):
            if arr[j] < arr[i]:              # strictly increasing
                dp[i] = max(dp[i], 1 + dp[j])

    return max(dp)

# arr = [3, 1, 4, 1, 5, 9, 2, 6]
# dp  = [1, 1, 2, 1, 3, 4, 2, 4]
# Answer: 4 (e.g., 1, 4, 5, 9 or 1, 4, 5, 6)
```

### O(n log n) approach — Binary Search

```python
import bisect

def lis_fast(arr):
    tails = []   # tails[i] = smallest tail of all IS of length i+1
    for num in arr:
        pos = bisect.bisect_left(tails, num)   # find insertion point
        if pos == len(tails):
            tails.append(num)   # extend LIS
        else:
            tails[pos] = num    # replace — keep smallest possible tail
    return len(tails)

# Dry-run on [3,1,4,1,5,9,2,6]:
# 3 → tails=[3]
# 1 → tails=[1]         (replace 3 with 1 at pos 0)
# 4 → tails=[1,4]       (extend)
# 1 → tails=[1,4]       (replace 1 at pos 0 — same)
# 5 → tails=[1,4,5]     (extend)
# 9 → tails=[1,4,5,9]   (extend)
# 2 → tails=[1,2,5,9]   (replace 4 with 2 at pos 1)
# 6 → tails=[1,2,5,6]   (replace 9 with 6 at pos 3)
# Length = 4 ✓
```

**Q: What does `tails` represent in the O(n log n) approach?**  
`tails[i]` = the smallest possible tail element for an increasing subsequence of length `i+1`. It doesn't store the actual subsequence — only its length is guaranteed correct. The intermediate values are used to maintain optimal future extension possibilities.

---

## Chapter 7 — Classic Matrix DP

### Minimum Path Sum in Grid

```python
def min_path_sum(grid):
    """
    Find minimum sum path from top-left to bottom-right.
    Can only move right or down.
    """
    m, n = len(grid), len(grid[0])

    # Fill first row (only right moves)
    for j in range(1, n):
        grid[0][j] += grid[0][j-1]

    # Fill first col (only down moves)
    for i in range(1, m):
        grid[i][0] += grid[i-1][0]

    # Fill rest
    for i in range(1, m):
        for j in range(1, n):
            grid[i][j] += min(grid[i-1][j],   # from above
                              grid[i][j-1])    # from left

    return grid[m-1][n-1]

# grid = [[1,3,1],[1,5,1],[4,2,1]]
# Path: 1→3→1→1→1 = 7
```

### Count Unique Paths

```python
def unique_paths(m, n):
    """
    Count paths from top-left to bottom-right (only right/down moves).
    """
    dp = [[1] * n for _ in range(m)]  # first row and col = 1 (only one way)
    for i in range(1, m):
        for j in range(1, n):
            dp[i][j] = dp[i-1][j] + dp[i][j-1]
    return dp[m-1][n-1]

# Mathematical answer: C(m+n-2, m-1) — combinations
# DP approach O(m×n) | Math approach O(m+n)
```

---

## Chapter 8 — DP on Strings: Edit Distance

**Problem:** Minimum operations (insert, delete, replace) to convert `s1` to `s2`.

```
s1 = "horse", s2 = "ros"
horse → rorse (replace h→r) → rose (delete r) → ros (delete e) = 3 ops
```

```python
def edit_distance(s1, s2):
    m, n = len(s1), len(s2)
    # dp[i][j] = edit distance between s1[:i] and s2[:j]
    dp = [[0] * (n + 1) for _ in range(m + 1)]

    # Base cases
    for i in range(m + 1): dp[i][0] = i   # delete all of s1
    for j in range(n + 1): dp[0][j] = j   # insert all of s2

    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if s1[i-1] == s2[j-1]:
                dp[i][j] = dp[i-1][j-1]       # no operation needed
            else:
                dp[i][j] = 1 + min(
                    dp[i-1][j],    # delete from s1
                    dp[i][j-1],    # insert into s1
                    dp[i-1][j-1]   # replace
                )

    return dp[m][n]

# edit_distance("horse", "ros") = 3
```

---

## Chapter 9 — DP Patterns Recognition

This is the key skill: given a problem, recognize which DP pattern applies.

| Pattern | Identify when... | Example problems |
|---|---|---|
| **1D DP** | Each state depends on 1-2 previous states | Fibonacci, House Robber, Climbing Stairs |
| **2D DP (strings)** | Two sequences, alignment decision at each step | LCS, Edit Distance, LCS Substring |
| **2D DP (grid)** | Grid navigation, path counting | Min Path Sum, Unique Paths |
| **Knapsack (0/1)** | Choose items, each used once, optimize value | 0/1 Knapsack, Subset Sum |
| **Unbounded Knapsack** | Choose items, can reuse, optimize | Coin Change (min), Rod Cutting |
| **Count ways** | How many ways to reach target | Coin Change (count), Staircase |
| **Interval DP** | Optimal split of a range | Matrix Chain Multiplication, Burst Balloons |
| **State machine DP** | Finite states, transitions | Stock Buy/Sell problems |

### Quick Pattern: House Robber

```python
def rob(nums):
    """
    Can't rob two adjacent houses. Maximize total.
    dp[i] = max money robbing from house 0..i
    """
    if not nums: return 0
    if len(nums) == 1: return nums[0]

    dp = [0] * len(nums)
    dp[0] = nums[0]
    dp[1] = max(nums[0], nums[1])

    for i in range(2, len(nums)):
        dp[i] = max(
            dp[i-1],           # skip house i
            nums[i] + dp[i-2]  # rob house i + best from 2 houses back
        )
    return dp[-1]

# Space optimized:
def rob_opt(nums):
    prev2, prev1 = 0, 0
    for n in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + n)
    return prev1
```

### Quick Pattern: Climbing Stairs

```python
def climb_stairs(n):
    """
    Climb n stairs, can take 1 or 2 steps. How many ways?
    This IS Fibonacci.
    """
    if n <= 2: return n
    a, b = 1, 2
    for _ in range(3, n + 1):
        a, b = b, a + b
    return b

# n=1:1, n=2:2, n=3:3, n=4:5, n=5:8 → Fibonacci!
```

---

## Chapter 10 — Subset Sum

**Problem:** Does any subset of `nums` sum to `target`?

```python
def subset_sum(nums, target):
    # dp[j] = True if sum j is achievable using elements seen so far
    dp = [False] * (target + 1)
    dp[0] = True   # empty subset sums to 0

    for num in nums:
        # Traverse right to left — prevents using same item twice (0/1 constraint)
        for j in range(target, num - 1, -1):
            dp[j] = dp[j] or dp[j - num]

    return dp[target]

# nums=[3,4,5,2], target=6
# After 3: dp=[T,F,F,T,F,F,F]
# After 4: dp=[T,F,F,T,T,F,F]  dp[4]=True (3+... no, just 4? no) wait
# After 5: ...
# After 2: dp=[T,F,T,T,T,T,T]  dp[6]=True (4+2=6 or 3+... no. 2+4=6 yes)
# Answer: True (2+4=6)

# RIGHT TO LEFT traversal is the 0/1 knapsack trick
# LEFT TO RIGHT would allow using same element multiple times (unbounded)
```

---

## Self-Check Questions

**Q1.** What is the time complexity of naive Fibonacci recursion? Why? How does memoization reduce it and to what?

**Q2.** Given `coins=[1,2,5]`, `amount=11`. Trace the `coin_change_min` DP table step by step. What is the answer?

**Q3.** What is the difference between LCS (Subsequence) and LCS (Substring)? Which one requires resetting to 0 on mismatch and why?

**Q4.** In the 0/1 knapsack tabulation, why do we iterate items in the outer loop and capacity in the inner loop? What breaks if you swap them?

**Q5.** What is the recurrence relation for Edit Distance when characters match? When they don't match?

**Q6.** `[10,9,2,5,3,7,101,18]` — trace the LIS dp array step by step. What is the LIS length?

**Q7.** Why does Coin Change (count ways) use outer=coins, inner=amounts? What happens if you reverse the loop order?

**Q8.** What is the space-optimized Fibonacci and why does it use O(1) space instead of O(n)?

**Q9.** Convert Subset Sum to a "count of subsets with given sum" problem. What changes in the DP transition?

**Q10.** When do you use memoization (top-down) vs tabulation (bottom-up)? Give a scenario where each is preferred.

---

## Answers

**A1.** O(2ⁿ) — each call branches into 2, depth is n → exponential tree. Memoization reduces to O(n) — each unique value computed exactly once, stored, O(1) lookup on repeat.

**A2.** dp[0]=0, dp[1]=1(coin 1), dp[2]=1(coin 2), dp[3]=2, dp[4]=2, dp[5]=1(coin 5), dp[6]=2, dp[7]=2, dp[8]=3, dp[9]=2, dp[10]=2, dp[11]=3. Answer: **3** (5+5+1).

**A3.** Subsequence doesn't require contiguity — characters can be skipped. Substring must be contiguous. Substring resets `dp[i][j]=0` on mismatch (breaks the contiguous run). Subsequence takes `max(dp[i-1][j], dp[i][j-1])` on mismatch (continues without the character).

**A4.** Outer=items ensures each item is considered only once per capacity slot. If you swap: inner loop over items at each capacity means items can be counted multiple times (becomes unbounded knapsack).

**A5.** Match: `dp[i][j] = dp[i-1][j-1]` (no cost, extend previous). Mismatch: `dp[i][j] = 1 + min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])` (delete, insert, or replace — pick cheapest).

**A6.** dp = [1,1,1,2,2,3,4,4]. LIS length = **4** (e.g. 2,5,7,101).

**A7.** Outer=coins, inner=amounts: each coin "layer" processes all amounts → combinations only (no ordering). Reverse (outer=amounts, inner=coins): every coin tried at every amount → same set counted in different orders → permutations (wrong for "combinations").

**A8.** Each Fibonacci number depends only on the previous two. No need to keep the full array — just `a` and `b`, update in place. Previous values never needed again.

**A9.** Change `dp = [False]*(target+1)` to `dp = [0]*(target+1)`, `dp[0]=1`. Change `dp[j] = dp[j] or dp[j-num]` to `dp[j] += dp[j-num]`. Counts how many subsets reach each sum.

**A10.** Top-down (memo): when not all subproblems are needed, recursive structure is natural, easier to reason about state. Bottom-up (tabulation): when ALL subproblems needed, want to avoid recursion stack overhead (deep recursion), or want guaranteed O(n) space without Python's recursion limit.
