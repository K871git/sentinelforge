# PPR501MJ — Python Programming | Part 1
> Unit 1: Fundamentals | Unit 2: Control Structures & Functions
> SPPU MCA Sem 1 | Each unit = 20% of UE (60 marks)

---

# UNIT 1 — Python Fundamentals

## 1.1 Data Types & Variables

Python is **dynamically typed** — no need to declare type explicitly.

| Type | Example | Notes |
|------|---------|-------|
| int | `x = 10` | Unlimited precision |
| float | `x = 3.14` | 64-bit double |
| complex | `x = 3+4j` | Real + imaginary |
| bool | `x = True` | Subclass of int (True=1, False=0) |
| str | `x = "hello"` | Immutable sequence |
| None | `x = None` | Null value / absence |

```python
x = 10          # int
y = 3.14        # float
z = 3 + 4j      # complex → z.real=3, z.imag=4
b = True        # bool
s = "Python"    # str
n = None        # NoneType

type(x)         # <class 'int'>
isinstance(x, int)  # True
```

**Type Conversion:**
```python
int("42")       # 42       — explicit
float(5)        # 5.0      — explicit
str(100)        # "100"    — explicit
int(3.9)        # 3        — truncates (not rounds)
bool(0)         # False    — 0, "", [], None → False; everything else → True
```

---

## 1.2 Operators

```python
# Arithmetic
5 // 2    # 2       — floor division
5 % 2     # 1       — modulo
2 ** 3    # 8       — power

# Relational → returns bool
x == y, x != y, x > y, x < y, x >= y, x <= y

# Logical
and, or, not

# Bitwise
&  (AND), | (OR), ^ (XOR), ~ (NOT), << (left shift), >> (right shift)

# Membership
"py" in "python"    # True
5 not in [1,2,3]    # True

# Identity
x is y      # True if same object in memory
x is not y
```

---

## 1.3 Strings — Must Know Methods

```python
s = "Hello World"
s.upper()           # "HELLO WORLD"
s.lower()           # "hello world"
s.strip()           # remove leading/trailing whitespace
s.split(" ")        # ["Hello", "World"]
s.replace("World", "Python")  # "Hello Python"
s.find("World")     # 6 (index) — returns -1 if not found
s.startswith("He")  # True
s.endswith("ld")    # True
len(s)              # 11

# Slicing
s[0:5]      # "Hello"
s[-5:]      # "World"
s[::2]      # every 2nd char

# f-strings (modern way)
name = "Kishor"
print(f"Hello {name}")   # Hello Kishor
```

Strings are **immutable** — any operation returns a new string.

---

### Questions — Unit 1

**Q1.** What are Python's built-in data types? Give the output:
```python
print(type(True + 1))
print(bool([]))
print(int(3.9))
```

**Q2.** Differentiate between `is` and `==` with an example. Why can `x = 1000; y = 1000; x is y` return False?

**Q3.** What is the output? Explain:
```python
x = 10
y = 3
print(x // y, x % y, x ** y)
print(x & y, x | y, x ^ y)
```

**Q4.** Write a Python program to accept a string from user and print:
- It in reverse
- Count of vowels
- Whether it is a palindrome

**Q5.** What is implicit vs explicit type conversion? Give 3 examples each. What happens when you do `"5" + 5`?

**Q6.** Explain string slicing with examples. What does `s[::-1]` do?

---

# UNIT 2 — Control Structures & Functions

## 2.1 Conditional Statements

```python
x = 85
if x >= 90:
    print("A")
elif x >= 75:
    print("B")        # prints this
else:
    print("C")

# Ternary
result = "Pass" if x >= 40 else "Fail"
```

---

## 2.2 Loops

```python
# for loop
for i in range(1, 6):        # 1 2 3 4 5
    print(i)

for ch in "Python":          # iterates chars
    print(ch)

# while loop
n = 5
while n > 0:
    print(n)
    n -= 1

# Loop control
for i in range(10):
    if i == 3: continue      # skip 3
    if i == 7: break         # stop at 7
    pass                     # no-op placeholder
```

**range(start, stop, step)** — stop is exclusive
```python
range(0, 10, 2)   # 0,2,4,6,8
range(10, 0, -1)  # 10,9,8,...,1
```

---

## 2.3 Functions

```python
# Basic
def greet(name):
    return f"Hello {name}"

# Default argument
def power(base, exp=2):
    return base ** exp

power(3)      # 9
power(3, 3)   # 27

# Keyword argument
def info(name, age):
    print(f"{name} is {age}")

info(age=22, name="Kishor")   # order doesn't matter

# *args — variable positional
def add(*nums):
    return sum(nums)

add(1, 2, 3, 4)   # 10

# **kwargs — variable keyword
def display(**info):
    for k, v in info.items():
        print(f"{k}: {v}")

display(name="Kishor", city="Pune")
```

**Lambda (anonymous function):**
```python
square = lambda x: x ** 2
square(5)       # 25

# Common use with sorted/map/filter
nums = [3, 1, 4, 1, 5]
sorted(nums, key=lambda x: -x)   # [5,4,3,1,1]

evens = list(filter(lambda x: x % 2 == 0, nums))
doubled = list(map(lambda x: x * 2, nums))
```

---

## 2.4 Recursion

```python
def factorial(n):
    if n == 0 or n == 1:    # base case
        return 1
    return n * factorial(n - 1)   # recursive case

factorial(5)   # 120

def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)
```

Key: **every recursion needs a base case** to avoid infinite recursion (RecursionError).

---

## 2.5 Modules & Packages

```python
import math
math.sqrt(16)       # 4.0
math.pi             # 3.14159...
math.ceil(4.3)      # 5
math.floor(4.9)     # 4

import random
random.randint(1, 10)       # random int between 1-10
random.choice([1, 2, 3])    # random element
random.shuffle(lst)          # in-place shuffle

import os
os.getcwd()             # current directory
os.listdir(".")         # list files
os.path.exists("file.txt")

import sys
sys.argv            # command-line arguments
sys.exit()          # exit program

# from-import (selective)
from math import sqrt, pi
sqrt(25)   # no math. prefix needed

# Custom module
# mymodule.py → define functions → import mymodule
```

**Package** = folder with `__init__.py` file inside.

---

### Questions — Unit 2

**Q1.** What is the output of the following? Trace it:
```python
for i in range(1, 10):
    if i % 2 == 0:
        continue
    if i > 7:
        break
    print(i)
```

**Q2.** Explain `*args` and `**kwargs` with a working example. What is the difference between them?

**Q3.** Write a recursive function to compute the GCD of two numbers. What happens if no base case is defined?

**Q4.** What is a lambda function? Rewrite this using lambda:
```python
def multiply(x, y):
    return x * y
```
Then use it with `map()` to double each element of `[1, 2, 3, 4, 5]`.

**Q5.** What is the difference between `import math` and `from math import sqrt`? When would you prefer one over the other?

**Q6.** Write a function that accepts any number of integers and returns a dict with their `sum`, `max`, and `min`. Use `*args`.

**Q7.** What is the output? Why?
```python
def f(x, lst=[]):
    lst.append(x)
    return lst

print(f(1))
print(f(2))
print(f(3))
```
*(This is a classic Python gotcha — mutable default argument)*
