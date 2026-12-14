# PPR501MJ — Python Programming | Part 2
> Unit 3: OOP | Unit 4: File Handling & Exceptions | Unit 5: Libraries
> SPPU MCA Sem 1 | Each unit = 20% of UE (60 marks)

---

# UNIT 3 — Object-Oriented Programming (OOP)

## 3.1 Classes & Objects

```python
class Student:
    college = "SPPU"           # class variable (shared by all)

    def __init__(self, name, age):   # constructor
        self.name = name             # instance variable
        self.age = age

    def __del__(self):               # destructor (called when object deleted)
        print(f"{self.name} deleted")

    def display(self):               # instance method
        print(f"{self.name}, {self.age}, {Student.college}")

s1 = Student("Kishor", 22)
s1.display()
print(Student.college)    # access via class
print(s1.college)         # access via object too
```

- `self` refers to the current object (like `this` in Java/C++)
- `__init__` is called automatically when object is created
- Class variables are shared; instance variables are per-object

---

## 3.2 Inheritance

```python
# Single Inheritance
class Animal:
    def speak(self):
        print("Some sound")

class Dog(Animal):
    def speak(self):                 # method overriding
        print("Woof!")

d = Dog()
d.speak()    # "Woof!" — Dog's version

# super() — call parent method
class Cat(Animal):
    def speak(self):
        super().speak()              # calls Animal.speak()
        print("Meow!")

# Multiple Inheritance
class A:
    def hello(self): print("A")

class B:
    def hello(self): print("B")

class C(A, B):        # MRO: C → A → B
    pass

C().hello()   # "A" — follows Method Resolution Order (left to right)

# Multilevel
class Vehicle: pass
class Car(Vehicle): pass
class ElectricCar(Car): pass   # inherits from Car → Vehicle

# Hierarchical
class Shape: pass
class Circle(Shape): pass
class Square(Shape): pass      # both inherit from Shape
```

**MRO** (Method Resolution Order) — use `ClassName.__mro__` to check order.

---

## 3.3 Polymorphism & Operator Overloading

```python
# Polymorphism — same method name, different behavior
class Circle:
    def area(self): return 3.14 * 5 ** 2

class Rectangle:
    def area(self): return 4 * 6

for shape in [Circle(), Rectangle()]:
    print(shape.area())    # calls correct version

# Operator Overloading — dunder methods
class Vector:
    def __init__(self, x, y):
        self.x, self.y = x, y

    def __add__(self, other):         # overloads +
        return Vector(self.x + other.x, self.y + other.y)

    def __str__(self):                # overloads print()
        return f"({self.x}, {self.y})"

v1 = Vector(1, 2)
v2 = Vector(3, 4)
print(v1 + v2)    # (4, 6)
```

Common dunder methods: `__add__`, `__sub__`, `__mul__`, `__len__`, `__str__`, `__repr__`, `__eq__`

---

## 3.4 Abstract Classes, Generators, Decorators

**Abstract Class** — blueprint, cannot be instantiated:
```python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self):   # must be implemented by subclass
        pass

class Circle(Shape):
    def area(self):
        return 3.14 * 5 ** 2

# Shape()   → TypeError: can't instantiate abstract class
```

**Generators** — produce values lazily (memory efficient):
```python
def count_up(n):
    for i in range(n):
        yield i          # pauses here, resumes on next()

gen = count_up(3)
next(gen)   # 0
next(gen)   # 1
next(gen)   # 2

# Generator expression
squares = (x**2 for x in range(5))   # like list comp but lazy
```

**Decorators** — wrap a function to add behavior:
```python
def logger(func):
    def wrapper(*args, **kwargs):
        print(f"Calling {func.__name__}")
        result = func(*args, **kwargs)
        print("Done")
        return result
    return wrapper

@logger                    # sugar for: greet = logger(greet)
def greet(name):
    print(f"Hello {name}")

greet("Kishor")
# Calling greet → Hello Kishor → Done

# @property
class Circle:
    def __init__(self, radius):
        self._radius = radius

    @property
    def radius(self):           # getter
        return self._radius

    @radius.setter
    def radius(self, value):    # setter
        if value < 0: raise ValueError("Negative radius")
        self._radius = value
```

---

### Questions — Unit 3

**Q1.** What is the difference between instance variable and class variable? Show with code where changing a class variable affects all objects.

**Q2.** Explain MRO (Method Resolution Order) with a diamond inheritance example. What is the output?
```python
class A:
    def show(self): print("A")
class B(A):
    def show(self): print("B")
class C(A):
    def show(self): print("C")
class D(B, C):
    pass
D().show()
```

**Q3.** What is the difference between method overriding and operator overloading? Write a class `BankAccount` that overloads `+` to merge two account balances.

**Q4.** What are abstract classes? Why can't you instantiate them? Write an abstract class `Animal` with abstract method `sound()`, then implement it in `Dog` and `Cat`.

**Q5.** Explain generators vs list comprehension. Write a generator function that yields Fibonacci numbers up to n. Why use `yield` over `return`?

**Q6.** Write a decorator `timer` that prints the time taken by any function to execute. Apply it to a function that computes sum of 1 million numbers.

**Q7.** What is `@property`? Why is it preferred over direct attribute access? Give a practical example.

---

# UNIT 4 — File Handling & Exception Management

## 4.1 File I/O

```python
# Writing
f = open("test.txt", "w")     # modes: r, w, a, r+, rb, wb
f.write("Hello\n")
f.writelines(["Line1\n", "Line2\n"])
f.close()

# Reading
f = open("test.txt", "r")
content = f.read()          # entire file as string
line = f.readline()         # one line
lines = f.readlines()       # list of lines
f.close()

# with statement — auto-closes file (best practice)
with open("test.txt", "r") as f:
    for line in f:
        print(line.strip())
```

| Mode | Meaning |
|------|---------|
| `r` | Read (default) — file must exist |
| `w` | Write — creates/overwrites |
| `a` | Append — creates/adds to end |
| `rb/wb` | Binary read/write |
| `r+` | Read and write |

**CSV Files:**
```python
import csv

# Write CSV
with open("data.csv", "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["Name", "Age"])
    writer.writerow(["Kishor", 22])

# Read CSV
with open("data.csv", "r") as f:
    reader = csv.reader(f)
    for row in reader:
        print(row)
```

---

## 4.2 Exception Handling

```python
try:
    x = int(input("Enter number: "))
    result = 10 / x
except ZeroDivisionError:
    print("Cannot divide by zero")
except ValueError:
    print("Invalid input")
except Exception as e:          # catch-all
    print(f"Error: {e}")
else:
    print(f"Result: {result}")  # runs only if no exception
finally:
    print("Always runs")        # cleanup code

# Raising exceptions
def set_age(age):
    if age < 0:
        raise ValueError("Age cannot be negative")
    return age

# Custom exception
class InsufficientFundsError(Exception):
    def __init__(self, amount):
        self.amount = amount
        super().__init__(f"Insufficient funds: need {amount} more")

raise InsufficientFundsError(500)
```

Common built-in exceptions: `ValueError`, `TypeError`, `ZeroDivisionError`, `FileNotFoundError`, `IndexError`, `KeyError`, `AttributeError`, `NameError`

---

## 4.3 Regular Expressions

```python
import re

text = "My email is test@gmail.com and phone is 9876543210"

re.match(pattern, string)    # match at START of string
re.search(pattern, string)   # first match ANYWHERE
re.findall(pattern, string)  # list of all matches
re.sub(pattern, repl, string)  # replace matches
re.compile(pattern)           # compile for reuse

# Examples
re.findall(r"\d+", text)              # ['9876543210']
re.search(r"[\w.]+@[\w.]+", text)    # match email

# Common patterns
# \d → digit, \w → word char, \s → whitespace
# . → any char, * → 0+, + → 1+, ? → 0 or 1
# ^ → start, $ → end, [] → char class
```

---

### Questions — Unit 4

**Q1.** What is the difference between `read()`, `readline()`, and `readlines()`? When would you use each?

**Q2.** Why is `with open()` preferred over `open()` + `close()`? What happens if an exception occurs inside the `with` block?

**Q3.** What is the output? Trace the execution:
```python
try:
    print("try")
    x = 1 / 0
except ZeroDivisionError:
    print("except")
else:
    print("else")
finally:
    print("finally")
```

**Q4.** Create a custom exception `AgeError`. Write a function `validate_age(age)` that raises it when age is not between 0–120.

**Q5.** Write a program that reads a CSV file of student names and marks, and prints only students who scored above 75.

**Q6.** Using `re` module, write patterns to:
- Extract all email addresses from a string
- Validate if a string is a valid Indian mobile number (10 digits starting with 6-9)

---

# UNIT 5 — Python Libraries

## 5.1 NumPy

```python
import numpy as np

# Create arrays
a = np.array([1, 2, 3, 4, 5])
b = np.zeros((3, 3))             # 3x3 zeros
c = np.ones((2, 4))              # 2x4 ones
d = np.arange(0, 10, 2)         # [0,2,4,6,8]
e = np.linspace(0, 1, 5)        # [0, .25, .5, .75, 1]
f = np.random.randint(0,10,(3,3))  # random 3x3

# Shape & reshape
a.shape          # (5,)
a.reshape(1, 5)  # [[1,2,3,4,5]]

m = np.array([[1,2],[3,4],[5,6]])
m.shape          # (3,2)
m.T              # transpose → (2,3)

# Indexing & Slicing
a[0]        # 1
a[1:4]      # [2,3,4]
m[1, :]     # row 1 → [3,4]
m[:, 0]     # col 0 → [1,3,5]
m[m > 3]    # boolean indexing → [4,5,6]

# Arithmetic (element-wise)
a + 10      # [11,12,13,14,15]
a * 2       # [2,4,6,8,10]
np.sqrt(a)  # element-wise sqrt

# Broadcasting
a = np.array([[1],[2],[3]])   # shape (3,1)
b = np.array([10, 20, 30])    # shape (3,)
a + b    # (3,3) — b is broadcast across rows

# Useful functions
np.sum(m), np.mean(m), np.std(m), np.min(m), np.max(m)
np.dot(A, B)     # matrix multiplication
```

---

## 5.2 Pandas

```python
import pandas as pd

# Series — 1D labeled array
s = pd.Series([10, 20, 30], index=["a", "b", "c"])
s["a"]     # 10

# DataFrame — 2D table
data = {"Name": ["Kishor", "Ravi"], "Marks": [85, 92]}
df = pd.DataFrame(data)

# Read files
df = pd.read_csv("students.csv")
df = pd.read_excel("data.xlsx")

# Selection
df["Name"]              # column
df[["Name", "Marks"]]   # multiple columns
df.loc[0]               # row by label
df.iloc[0]              # row by index position
df.loc[df["Marks"] > 80]  # filter rows

# Info
df.head(), df.tail(), df.info(), df.describe()
df.shape, df.columns, df.dtypes

# Handling Missing Data
df.isnull().sum()           # count NaN per column
df.dropna()                 # drop rows with NaN
df.fillna(0)                # replace NaN with 0

# GroupBy
df.groupby("Department")["Marks"].mean()

# Merge & Concat
pd.merge(df1, df2, on="ID")       # SQL-style join
pd.concat([df1, df2], axis=0)     # stack rows
```

---

## 5.3 Matplotlib

```python
import matplotlib.pyplot as plt

x = [1, 2, 3, 4, 5]
y = [10, 20, 15, 30, 25]

# Line plot
plt.plot(x, y, label="Sales", color="blue", marker="o")
plt.title("Monthly Sales")
plt.xlabel("Month")
plt.ylabel("Sales")
plt.legend()
plt.show()

# Bar chart
plt.bar(["A","B","C"], [10, 25, 15], color="green")

# Histogram
data = [1,2,2,3,3,3,4,4,4,4,5]
plt.hist(data, bins=5, edgecolor="black")

# Scatter plot
plt.scatter(x, y, color="red", marker="x")

# Pie chart
sizes = [30, 40, 20, 10]
labels = ["A", "B", "C", "D"]
plt.pie(sizes, labels=labels, autopct="%1.1f%%")

# Subplots — multiple charts in one figure
fig, axes = plt.subplots(1, 2)       # 1 row, 2 cols
axes[0].plot(x, y)
axes[1].bar(["A","B"], [5,10])
plt.tight_layout()
plt.show()
```

---

### Questions — Unit 5

**Q1.** What is broadcasting in NumPy? Show with an example where shapes (3,1) and (1,3) are added together. What is the resulting shape?

**Q2.** Difference between `loc` and `iloc` in Pandas? Write code to select:
- Rows where marks > 75 using `loc`
- First 3 rows using `iloc`

**Q3.** Given a CSV file with columns `Name, Subject, Marks`, write Pandas code to:
- Read the file
- Find average marks per subject using `groupby`
- Drop rows with missing marks
- Save the cleaned data back to CSV

**Q4.** Write NumPy code to:
- Create a 4×4 identity matrix
- Compute dot product of two 2×2 matrices
- Find mean and standard deviation of a 1D array

**Q5.** What is the difference between `plt.show()` and `plt.savefig()`? Write code to plot a line graph and a bar chart side by side using subplots.

**Q6.** How do you handle missing values in Pandas? Explain `dropna()` vs `fillna()` with a real scenario where each is appropriate.

---

## Quick Python Cheatsheet

```python
# List comprehension
[x**2 for x in range(10) if x % 2 == 0]

# Dict comprehension
{k: v for k, v in zip(keys, values)}

# Enumerate
for i, val in enumerate(["a","b","c"]):
    print(i, val)   # 0 a, 1 b, 2 c

# Zip
for x, y in zip([1,2,3], ["a","b","c"]):
    print(x, y)

# Unpacking
a, *b, c = [1, 2, 3, 4, 5]
# a=1, b=[2,3,4], c=5

# Walrus operator (3.8+)
if (n := len(a)) > 10:
    print(f"Too long: {n}")

# Common string methods
"hello".capitalize()   # "Hello"
" hi ".strip()         # "hi"
",".join(["a","b"])    # "a,b"
"a,b".split(",")       # ["a","b"]
```
