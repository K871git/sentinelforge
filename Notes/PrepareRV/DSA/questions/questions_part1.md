# DSA — Interview & Exam Questions | Part 1
> Arrays · Strings · Stacks · Queues · Linked Lists
> Easy → Medium → Advanced | LeetCode / HackerRank Style | Python

---

## How to Use This File

```
For each problem:
  1. Read problem + example
  2. Identify the PATTERN (most important skill)
  3. Try to solve yourself (10-15 min)
  4. If stuck → read Hint 1 only, try again
  5. If still stuck → read Hint 2
  6. After solving → verify complexity matches the goal
```

**Pattern Recognition is the real skill.** Same 10 patterns solve 80% of problems.

---

# SECTION 1 — Arrays & Strings

---

## Q1. Two Sum
**Difficulty:** Easy | **Pattern:** HashMap lookup
**LeetCode #1 | Most asked interview question**

**Problem:** Given an array `nums` and a `target`, return indices of the two numbers that add up to `target`. Assume exactly one solution exists.

```
Input:  nums = [2, 7, 11, 15], target = 9
Output: [0, 1]   → nums[0] + nums[1] = 2 + 7 = 9

Input:  nums = [3, 2, 4], target = 6
Output: [1, 2]
```

**Core Concept:** Instead of trying every pair (O(n²)), think — for each number x, do we already know its complement (target - x)?

> **Hint 1:** Use a dict to store `{value: index}` as you scan. For each element, check if its complement already exists in the dict.
>
> **Hint 2:** Single pass. At each index i, check `if (target - nums[i]) in seen`. If yes, return. If no, store `seen[nums[i]] = i`.

**Complexity Goal:** O(n) time, O(n) space

**Follow-up:** What if the array is sorted? Can you do O(1) space? (Two pointers from both ends)

---

## Q2. Maximum Subarray (Kadane's Algorithm)
**Difficulty:** Easy-Medium | **Pattern:** Dynamic Programming / Greedy
**LeetCode #53**

**Problem:** Find the contiguous subarray with the largest sum.

```
Input:  [-2, 1, -3, 4, -1, 2, 1, -5, 4]
Output: 6  →  [4, -1, 2, 1]

Input:  [-1]
Output: -1
```

**Core Concept:** At each position, decide — do I extend the existing subarray or start fresh from here?

> **Hint 1:** Keep two variables: `current_sum` and `max_sum`. At each element, `current_sum = max(num, current_sum + num)`.
>
> **Hint 2:** If `current_sum` ever goes negative, restart from the current element. The key insight: a negative prefix can only hurt the sum.

**Complexity Goal:** O(n) time, O(1) space

**Follow-up:** Return the actual subarray (not just the sum). Track start and end indices.

---

## Q3. Best Time to Buy and Sell Stock
**Difficulty:** Easy | **Pattern:** One-pass greedy / Sliding window idea
**LeetCode #121**

**Problem:** Given `prices[i]` = price on day i, find max profit from one buy + one sell. Buy must happen before sell.

```
Input:  [7, 1, 5, 3, 6, 4]
Output: 5  →  buy at 1, sell at 6

Input:  [7, 6, 4, 3, 1]
Output: 0  →  prices only drop, no profit
```

**Core Concept:** Track the minimum price seen so far. At each day, profit = current price - min_so_far.

> **Hint 1:** One variable for `min_price`, one for `max_profit`. Update both as you scan left to right.
>
> **Hint 2:** `min_price = min(min_price, price)` and `max_profit = max(max_profit, price - min_price)` per step.

**Complexity Goal:** O(n) time, O(1) space

**Follow-up (LeetCode #122):** What if you can make unlimited transactions? Greedy: sum all upward slopes.

---

## Q4. Contains Duplicate
**Difficulty:** Easy | **Pattern:** HashSet for O(1) lookup
**LeetCode #217**

**Problem:** Return True if any value appears at least twice in the array.

```
Input:  [1, 2, 3, 1]    → True
Input:  [1, 2, 3, 4]    → False
```

> **Hint:** Use a `set`. If you try to add an element already in the set → duplicate found.

**Complexity Goal:** O(n) time, O(n) space

**Follow-up:** What if you must do it O(1) space? Sort the array → check adjacent elements. Time becomes O(n log n).

---

## Q5. Product of Array Except Self
**Difficulty:** Medium | **Pattern:** Prefix + Suffix products
**LeetCode #238 | No division allowed**

**Problem:** Return array `output` where `output[i]` = product of all elements except `nums[i]`. Cannot use division.

```
Input:  [1, 2, 3, 4]
Output: [24, 12, 8, 6]
  → output[0] = 2*3*4 = 24
  → output[1] = 1*3*4 = 12
```

**Core Concept:** For each index i: answer = (product of everything LEFT of i) × (product of everything RIGHT of i).

> **Hint 1:** Build a `prefix` array where `prefix[i]` = product of all elements before i. Then build a `suffix` array similarly. Multiply them.
>
> **Hint 2:** Optimize to O(1) extra space: use the output array itself as the prefix, then do a right-to-left pass with a running suffix variable.

**Complexity Goal:** O(n) time, O(1) extra space (output array doesn't count)

---

## Q6. Longest Substring Without Repeating Characters
**Difficulty:** Medium | **Pattern:** Sliding Window + HashMap
**LeetCode #3**

**Problem:** Find the length of the longest substring without repeating characters.

```
Input:  "abcabcbb"   → 3  ("abc")
Input:  "bbbbb"      → 1  ("b")
Input:  "pwwkew"     → 3  ("wke")
```

**Core Concept:** Sliding window with two pointers (`left`, `right`). Expand right, shrink left when duplicate found.

> **Hint 1:** Use a dict `{char: index}`. Move `left` pointer past the last occurrence of a duplicate character.
>
> **Hint 2:** Window is `s[left..right]`. When `s[right]` already in dict AND its index >= left → update `left = dict[s[right]] + 1`. Always update `dict[s[right]] = right`.

**Complexity Goal:** O(n) time, O(min(m,n)) space where m = charset size

**Window template:**
```python
left = 0
seen = {}
max_len = 0
for right, ch in enumerate(s):
    if ch in seen and seen[ch] >= left:
        left = seen[ch] + 1
    seen[ch] = right
    max_len = max(max_len, right - left + 1)
```

---

## Q7. 3Sum
**Difficulty:** Medium | **Pattern:** Sort + Two Pointers
**LeetCode #15**

**Problem:** Find all unique triplets in the array that sum to zero.

```
Input:  [-1, 0, 1, 2, -1, -4]
Output: [[-1, -1, 2], [-1, 0, 1]]
```

**Core Concept:** Sort first. Fix one number, then use two-pointer on the rest.

> **Hint 1:** Sort the array. For each index i, use two pointers (`lo = i+1`, `hi = n-1`) to find pairs that sum to `-nums[i]`.
>
> **Hint 2:** Skip duplicate values for i (if `nums[i] == nums[i-1]`, continue). Similarly skip duplicates for lo and hi after finding a triplet.

**Complexity Goal:** O(n²) time, O(1) extra space

**Why not O(n³)?** The two-pointer inner loop is O(n), not another O(n) nested.

---

## Q8. Container With Most Water
**Difficulty:** Medium | **Pattern:** Two Pointers from both ends
**LeetCode #11**

**Problem:** Given heights of walls, find two walls that contain the most water.

```
Input:  [1, 8, 6, 2, 5, 4, 8, 3, 7]
Output: 49  →  walls at index 1 (height 8) and 8 (height 7)
              water = min(8,7) * (8-1) = 7*7 = 49
```

**Core Concept:** Area = `min(height[left], height[right]) * (right - left)`. Greedy: always move the shorter wall inward.

> **Hint 1:** Start with `left=0, right=n-1`. Move the pointer with the SHORTER height inward — moving the taller one can only decrease width with no height benefit.
>
> **Hint 2:** Why move shorter? Because water level is limited by the shorter wall. The only hope of improvement is finding a taller wall by moving inward.

**Complexity Goal:** O(n) time, O(1) space

---

## Q9. Missing Number
**Difficulty:** Easy | **Pattern:** XOR / Gauss Sum
**LeetCode #268**

**Problem:** Array contains n distinct numbers from 0 to n. Find the one missing number.

```
Input:  [3, 0, 1]      → 2
Input:  [9,6,4,2,3,5,7,0,1]  → 8
```

> **Hint 1:** Expected sum of 0..n = n*(n+1)/2. Actual sum = sum(nums). Difference = missing number.
>
> **Hint 2 (XOR trick):** XOR all indices 0..n with all nums. Same numbers cancel out. Result = missing.

**Complexity Goal:** O(n) time, O(1) space

---

# SECTION 2 — Stacks & Queues

---

## Q10. Valid Parentheses
**Difficulty:** Easy | **Pattern:** Stack for matching pairs
**LeetCode #20 | Classic stack problem**

**Problem:** Given a string with `()[]{}`, return True if all brackets are properly closed and nested.

```
Input:  "()"       → True
Input:  "()[]{}"   → True
Input:  "(]"       → False
Input:  "([)]"     → False
Input:  "{[]}"     → True
```

**Core Concept:** Opening brackets → push. Closing bracket → check if top of stack is matching opener.

> **Hint 1:** Use a dict: `closing_to_opening = {')':'(', ']':'[', '}':'{'}`. For each char, if it's a closer, pop stack and check match. If stack empty or no match → False.
>
> **Hint 2:** At the end, stack must be empty (all openers were closed).

**Complexity Goal:** O(n) time, O(n) space

---

## Q11. Min Stack
**Difficulty:** Medium | **Pattern:** Auxiliary stack design
**LeetCode #155 | Design problem**

**Problem:** Design a stack that supports push, pop, top, and **getMin()** in O(1) time.

```
Operations: push(-2), push(0), push(-3), getMin()→-3, pop(), top()→0, getMin()→-2
```

**Core Concept:** Maintain a second `min_stack` that tracks the current minimum at each state.

> **Hint 1:** Every time you push to main stack, also push to `min_stack` the minimum of `(x, min_stack[-1])`. When you pop main stack, also pop min_stack.
>
> **Hint 2:** `min_stack[i]` = minimum of all elements in main stack from bottom to index i. So `getMin()` = `min_stack[-1]`.

**Complexity Goal:** O(1) all operations, O(n) space

---

## Q12. Evaluate Reverse Polish Notation (Postfix)
**Difficulty:** Medium | **Pattern:** Stack evaluation
**LeetCode #150 | Directly from your syllabus**

**Problem:** Evaluate a postfix expression. Valid operators: `+`, `-`, `*`, `/` (integer division truncates toward zero).

```
Input:  ["2","1","+","3","*"]     → 9   ((2+1)*3)
Input:  ["4","13","5","/","+"]    → 6   (4+(13/5))
Input:  ["10","6","9","3","+","-11","*","/","*","17","+","5","+"]  → 22
```

> **Hint 1:** Scan tokens. Numbers → push. Operator → pop two (b first, then a), compute `a op b`, push result.
>
> **Hint 2:** Watch operator order: `b = stack.pop()`, `a = stack.pop()`, result = `a op b` (NOT `b op a`). Matters for `-` and `/`.

**Complexity Goal:** O(n) time, O(n) space

---

## Q13. Daily Temperatures
**Difficulty:** Medium | **Pattern:** Monotonic Stack
**LeetCode #739 | Key stack pattern**

**Problem:** Given daily temperatures, return array where `result[i]` = number of days until a warmer temperature. If no warmer day exists, 0.

```
Input:  [73, 74, 75, 71, 69, 72, 76, 73]
Output: [1,  1,  4,  2,  1,  1,  0,  0]
  → day 0 (73): next warmer is day 1 (74) → 1 day
  → day 2 (75): next warmer is day 6 (76) → 4 days
```

**Core Concept:** Monotonic decreasing stack. Stack stores indices of days we're still waiting to find a warmer day for.

> **Hint 1:** Maintain a stack of indices. For each day i, while stack is not empty AND `temp[i] > temp[stack[-1]]` → the top of stack found its warmer day! Pop it, `result[popped] = i - popped`.
>
> **Hint 2:** After processing all days, remaining indices in stack get result = 0 (no warmer day ever came).

**Complexity Goal:** O(n) time, O(n) space

**Monotonic stack pattern:** whenever you see "next greater / smaller element" → think monotonic stack.

---

## Q14. Sliding Window Maximum
**Difficulty:** Hard | **Pattern:** Monotonic Deque
**LeetCode #239**

**Problem:** Given array and window size k, find the maximum in each sliding window.

```
Input:  nums=[1,3,-1,-3,5,3,6,7], k=3
Output: [3, 3, 5, 5, 6, 7]
  → window [1,3,-1]→3, [3,-1,-3]→3, [-1,-3,5]→5, ...
```

**Core Concept:** Use a deque to maintain indices of potentially useful max values. Front of deque = max of current window.

> **Hint 1:** Deque stores indices in decreasing order of values. Before adding index i: remove all indices from back whose values ≤ nums[i] (they can never be max). Remove front if it's out of window (index < i-k+1).
>
> **Hint 2:** `deque[0]` is always the index of the max for the current window.

**Complexity Goal:** O(n) time, O(k) space

---

# SECTION 3 — Linked Lists

---

## Q15. Reverse Linked List
**Difficulty:** Easy | **Pattern:** Three-pointer iteration
**LeetCode #206 | Foundational LL problem**

**Problem:** Reverse a singly linked list.

```
Input:  1 → 2 → 3 → 4 → 5 → None
Output: 5 → 4 → 3 → 2 → 1 → None
```

> **Hint 1:** Three pointers: `prev=None`, `curr=head`, `next_node`. Each iteration: save `next_node = curr.next`, flip `curr.next = prev`, advance both.
>
> **Hint 2:** Loop ends when `curr` is None. At that point, `prev` is the new head.

**Complexity Goal:** O(n) time, O(1) space

**Follow-up:** Solve recursively. What is the space complexity of the recursive solution? (O(n) stack space)

---

## Q16. Detect Cycle in Linked List
**Difficulty:** Easy-Medium | **Pattern:** Floyd's Fast & Slow Pointers
**LeetCode #141 + #142 | From your syllabus**

**Problem (Part 1):** Detect if a linked list has a cycle. Return True/False.
**Problem (Part 2):** If cycle exists, return the node where the cycle begins.

```
Input:  3 → 2 → 0 → -4 → (back to node 2)
Output Part 1: True
Output Part 2: node with value 2
```

> **Hint Part 1:** Slow moves 1 step, Fast moves 2 steps. If they ever meet → cycle. If fast reaches None → no cycle.
>
> **Hint Part 2 (cycle start):** After slow and fast meet, reset one pointer to head. Move both 1 step at a time — they meet at the cycle start. This works due to mathematical property: distance from head to cycle start = distance from meeting point to cycle start.

**Complexity Goal:** O(n) time, O(1) space

**Why this works:** Fast gains 1 step on slow per iteration. If cycle length = c, they meet after at most c iterations inside the cycle.

---

## Q17. Remove Nth Node From End
**Difficulty:** Medium | **Pattern:** Two Pointers with gap
**LeetCode #19 | One-pass solution**

**Problem:** Remove the nth node from the end of a linked list. Do it in one pass.

```
Input:  1 → 2 → 3 → 4 → 5,  n=2
Output: 1 → 2 → 3 → 5        (removed node 4, which is 2nd from end)
```

**Core Concept:** Create a gap of n between two pointers. When the fast pointer reaches the end, slow pointer is at the node BEFORE the one to delete.

> **Hint 1:** Use a dummy node before head. Move `fast` pointer n+1 steps ahead. Then move both `fast` and `slow` together until `fast` is None.
>
> **Hint 2:** `slow.next = slow.next.next` removes the target node. The dummy node handles the edge case of removing the head.

**Complexity Goal:** O(n) time, O(1) space

---

## Q18. Merge Two Sorted Lists
**Difficulty:** Easy | **Pattern:** Merge with dummy head
**LeetCode #21**

**Problem:** Merge two sorted linked lists into one sorted list.

```
Input:  1 → 2 → 4   and   1 → 3 → 4
Output: 1 → 1 → 2 → 3 → 4 → 4
```

> **Hint 1:** Use a dummy head node. Compare heads of both lists, attach the smaller one, advance that list's pointer.
>
> **Hint 2:** After one list is exhausted, attach the remaining other list directly (no need to iterate — it's already sorted).

**Complexity Goal:** O(m+n) time, O(1) space

---

## Q19. Reorder List
**Difficulty:** Medium | **Pattern:** Find middle + Reverse + Merge
**LeetCode #143 | Combines 3 LL techniques**

**Problem:** Reorder: `L0→L1→…→Ln-1→Ln` to `L0→Ln→L1→Ln-1→L2→Ln-2→…`

```
Input:  1 → 2 → 3 → 4
Output: 1 → 4 → 2 → 3

Input:  1 → 2 → 3 → 4 → 5
Output: 1 → 5 → 2 → 4 → 3
```

**Core Concept:** This problem is 3 steps in sequence — find middle, reverse second half, merge alternately.

> **Hint 1:** Step 1: Find middle using slow/fast pointers. Step 2: Reverse the second half. Step 3: Merge two halves by alternating.
>
> **Hint 2:** After finding middle, `mid.next = None` to separate the two halves. Then reverse second half (you already know how from Q15). Then interleave.

**Complexity Goal:** O(n) time, O(1) space

**This is a great problem because it tests if you can chain multiple LL skills.**

---

## Q20. LRU Cache
**Difficulty:** Hard | **Pattern:** HashMap + Doubly Linked List
**LeetCode #146 | Classic design problem**

**Problem:** Design a data structure for an LRU (Least Recently Used) cache with capacity. `get(key)` and `put(key, value)` must both run in O(1).

```
LRUCache(2)         ← capacity 2
put(1, 1)           ← cache: {1:1}
put(2, 2)           ← cache: {1:1, 2:2}
get(1)              → 1  (1 is now most recently used)
put(3, 3)           ← evict key 2 (LRU), cache: {1:1, 3:3}
get(2)              → -1 (not found, was evicted)
```

**Core Concept:** HashMap gives O(1) lookup. Doubly linked list tracks usage order (move accessed node to front, evict from back).

> **Hint 1:** DLL with dummy `head` (most recent) and `tail` (least recent). HashMap stores `{key: node}`.
>   - `get`: if key exists → move its node to front → return value. Else -1.
>   - `put`: if key exists → update and move to front. If capacity full → remove tail node and its dict entry → insert new at front.
>
> **Hint 2:** Helper methods `_remove(node)` and `_insert_front(node)` make the code clean. Use these in both get and put.

**Complexity Goal:** O(1) both operations, O(capacity) space

---

## Pattern Summary — Part 1

```
PATTERN                TRIGGER WORDS                    DATA STRUCTURE
─────────────────────────────────────────────────────────────────────
HashMap/Set lookup    "find pair", "contains", "seen"   dict / set
Two Pointers          sorted array, palindrome, sum      left + right
Sliding Window        "longest/shortest substring"       left + right + dict
Monotonic Stack       "next greater element"             stack (decreasing)
Monotonic Deque       "max/min in sliding window"        deque
Fast + Slow Pointers  "cycle in list", "find middle"     two pointers on LL
Dummy Head            "insert/delete at head"            Node(0) before head
Prefix Sum            "subarray sum", "product except"   running total array
Greedy 1-pass         "max profit", "min price"          two variables
```

## Complexity Quick Check

```
Your solution is likely:
  O(n²) if you have nested for loops → try to optimize with HashMap or sorting
  O(n)  if single pass → usually optimal for array problems
  O(n log n) if you sort first → often acceptable

Red flags:
  Using .index() inside a loop → O(n²), use dict instead
  Using list.pop(0) → O(n), use deque.popleft() instead
  Nested loops on LL → O(n²), try two-pointer approach
```
