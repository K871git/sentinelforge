# decorators in python-


# def logger(func):
#     def wrapper(*args, **kwargs):
#         print(f"Calling function {func.__name__}")
#         result = func(*args, **kwargs)
#         print("Function completed")
#         return result

#     return wrapper


# @logger
# def greet(name):
#     print(f"Good Morning {name}")

# greet = logger(greet)
# greet("Kishor")


# calculating time require for running a function

# import time


# def timer(func):
#     def wrapper(*args, **kwargs):
#         start = time.time()
#         result = func(*args, **kwargs)
#         end = time.time()
#         print(f"Time taken to execute function : {end-start:.8f} seconds")
#         return result

#     return wrapper


# @timer
# def calculate():
#     # time.sleep(2)
#     print("Sleep complete")


# calculate()


# class Circle:
#     def __init__(self, radius):
#         self.__radius = radius

#     # using property attribute i can call function without using parenthesis
#     @property
#     def area(self):
#         return f"The radius of the circle is `{self.radius}` and its area would be `{round((3.14)*(self.radius**2),2)}` cm²"

#     @property
#     def radius(self):
#         return self.__radius

#     @radius.setter # controlling the function
#     def radius(self, value):
#         if value < 0:
#             raise ValueError("Negative value")
#         self.__radius = value


# c1 = Circle(4)
# print(c1.area)
# c1.radius = 300
# print(c1.area)

# c1.radius = -1 # raises error
# print(c1.area)


# class Marks:
#     def __init__(self, marks):
#         self.__marks = marks

#     @property
#     def marksPer(self):
#         perMark = round((self.marks / 200) * 100, 2)
#         return f"Student get {perMark}% in this Exam and student {self.is_pass(perMark)} the Exam."

#     def is_pass(self, per):
#         print(per)
#         return "Pass" if per >= 50 else "fail"

#     @property
#     def marks(self):
#         return self.__marks

#     @marks.setter
#     def marks(self, marks):
#         if marks < 0 or marks > 200:
#             raise ValueError("Marks should between 0 and 200")
#         self.__marks = marks


# s1 = Marks(140)
# # print(s1.marks)
# print(s1.marksPer)
# s1.marks = 200
# print(s1.marksPer)
# s1.marks = -200
# print(s1.marksPer)


# class A:
#     def show(self):
#         print("class A")


# class B(A):
#     def show(self):
#         print("class B")


# class C(A):
#     def show(self):
#         print("class C")


# class D(B, C):
#     def show(self):
#         print("class D")


# # [D->B->C->A->object] according to C3 linearization first check D then B then C and common parent A
# print(D.mro())


#  Write a class BankAccount that overloads + to merge two account balances.


# class BankAccount:
#     def __init__(self, balance):
#         self.__balance = balance

#     @property
#     def get_balance(self):
#         return self.__balance

#     def __add__(self, anotherAcc):
#         # ive to use same __balance convention because only balance will not work so need __balance
#         return self.get_balance + anotherAcc.get_balance


# acc1 = BankAccount(500)
# acc2 = BankAccount(1000)
# TotalBalance = acc1 + acc2
# print(f"Total balance is {TotalBalance}")

#  Write a generator function that yields Fibonacci numbers up to n

# 0,1,1,2,3,5,8

# n = int(input("Enter number upto which require fibo sequence :"))


# def fib(n):
#     a = 0
#     b = 1

#     for i in range(1, n + 1):
#         yield a
#         c = a + b
#         a = b
#         b = c


# for num in fib(n):
#     print(num)
