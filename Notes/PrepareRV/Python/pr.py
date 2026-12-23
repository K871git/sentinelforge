# name=str(input("Enter the String : "))

name = "madam"
vowels = ["a", "e", "i", "o", "u"]
vowel_Count = 0
# for char in name:
#     if char.lower() in vowels:
#         vowel_Count += 1

# print(f"Total vowels in {name} are : {vowel_Count}")


# palindrome sequence
# strev=name[::-1]
# print(strev == name)

# strrev=''.join(reversed(name))

# name1 = "alex"
# strrev = ""
# for char in name1:
#     strrev = char + strrev

# print(strrev)


# squares=[i**2 for i in range(11,21)]

# numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
# even = [i for i in numbers if i % 2 == 0]

# dcomph={i:i**2 for i in range(1,11)}

# rev = [i for i in range(10, 0, -1)]

# anonymous function
# add = lambda a, b: a + b

numbers = [3, 6, 2, 1, 7, 9, 7, 8, 5, 4]
# print(numbers)
# print(sorted(numbers))

# asc = sorted(numbers, key=lambda x: -x)
# asc = sorted(numbers, reverse=True)


# def is_even(n):
#     return n % 2 == 0


# evens = list(sorted(filter(is_even, numbers)))
# evens = list(filter((lambda x: x % 2 == 0), numbers))


# squares = list(sorted(map(lambda x: x**3, numbers)))


# for i in range(1, 10):
#     if i % 2 == 0:
#         continue
#     if i > 7:
#         break
#     print(i)

# output is
# 0,1,3,5,7

# Div12 = {1, 2, 3, 4, 6, 12}
# Div18 = {1, 2, 3, 6, 9, 18}

# common = Div12.intersection(Div12)

# a = 20
# b = 16

# gcd = 1

# for i in range(1, min(a, b) + 1):
#     if a % i == 0 and b % i == 0:
#         print(f"Dry run : {gcd}")
#         gcd = i
#     else:
#         print(f"Dry run : I is {i}")

# print(f"GCD of {a} and {b} is : {gcd}")

# find GCD by euclidean method


# def gcd(a, b):
#     if b == 0:
#         return a
#     return gcd(b, a % b)


# result=gcd(23, 27)
# print(result)


#  Write a function that accepts any number of integers and returns a dict with their sum, max, and min. Use *args.

# num = int(input("Enter number of inters you wanna perform operations :"))

# numbers = []
# for i in range(num):
#     numbers.append(int(input("Enter number : ")))


# def perop(*args):
#     return {"max": max(args), "min": min(args), "sum": sum(list(args))}


# result = perop(*numbers)
# print(f"The result of {numbers} is {result} and type of result is : {type(result)}")


# typical python behavior
# def f(a, lst=[]):
#     lst.append(a)
#     return lst

# print(f(1))
# print(f(2))
# print(f(3))


# Inheritance
# single
# Important: When a child class defines its own __init__(), Python doesn't automatically call the parent's __init__(). That's why we use super() when we want the parent's initialization too.
# if not then we get an AttributeError for the parent class attributes
# class Car:
#     def __init__(self, brand, model, fuel="petrol"):
#         # making them private
#         self.__brand = brand
#         self.__model = model
#         self.__fuel = fuel

#     def get_fuel(self):
#         return self.__fuel

#     def fuel(self):
#         print(f"Car by default fuel is {self.__fuel}")


# class Tesla(Car):
#     def __init__(self, brand, model, fuel, battery_capacity):
#         super().__init__(brand, model, fuel)
#         self.__battery_capacity = battery_capacity

#     def fuel(self):
#         # using mangled names
#         print(f"The Tesla uses the fuel {self.get_fuel()}")

# modelS = Tesla("Tesla", "Model S", "Battery Charge", "86kWh")
# modelS.fuel()

# toyota = Car("Toyota", "Fortuner")
# toyota.fuel()

# class A:
#     def hello(self):
#         print("Class A")


# class B:
#     def hello(self):
#         print("Class B")


# class C(A, B):
#     pass

# both class have same method hello() so python follows the MRO: method resolution order : check class C -> then first parent class A -> if not found then second parent class B
# ob = C()
# ob.hello()
# using MRO method to check order
# print(C.mro())
# print(C.__mro__)

"""
One small advanced note: Python uses an algorithm called C3 linearization to calculate MRO. 
So in complicated inheritance hierarchies, it's not always simply left-to-right. 
But for your current example, left-to-right is exactly right!
"""

# class Vehicle:
#     def start(self):
#         print("Vehicle is starting")


# class Car(Vehicle):
#     def drive(self):
#         print("Car is driving")


# class ElectricCar(Car):
#     def charge(self):
#         print("Electric car is charging")


# tesla = ElectricCar()

# # tesla.start()
# # tesla.drive()
# # tesla.charge()

# print(ElectricCar.mro())


# Hierarchical inheritance
# class Shape:
#     def shape(self):
#         print("Parent class shape")


# class Circle(Shape):
#     def fn_circle(self):
#         print("I am circle")


# class Square(Shape):
#     def fn_square(self):
#         print("I am square")


# circle = Circle()
# square = Square()

# circle.shape()
# circle.fn_circle()

# square.shape()
# square.fn_square()

# polymorphism

# class CreditCard:
#     def pay(self, amount):
#         print(f"Paid {amount}/- using Credit Card")

# class UPI:
#     def pay(self, amount):
#         print(f"Paid {amount}/- using UPI")

# class PayPal:
#     def pay(self, amount):
#         print(f"Paid {amount}/- using PayPal")


# payments = [CreditCard(), UPI(), PayPal()]

# for payment_method in payments:
#     payment_method.pay(1000)


# class Student:
#     def __init__(self, name):
#         self.__name = name

#     def __str__(self):
#         return "This is the default '__str__' magic methods in python"

# student = Student("Alexa")

# print(student)


# class Calculator:
#     def __init__(self, number):
#         self.number = number

#     def __add__(self, spiderman):
#         return self.number + spiderman.number


# n1 = Calculator(10)
# n2 = Calculator(30)

# print(n1 + n2)


# operator overloading
# class Vector:
#     def __init__(self, x, y):
#         self.x, self.y = x, y

#     def __add__(self, superman):
#         return (self.x + superman.x, self.y + superman.y)

#     # __str__() tells Python how to display our object.
#     def __str__(self):
#         return f" x : {self.x} and y : {self.y}"


# # ((10),(12))
# # print(Vector(4, 5) + Vector(6, 7))

# x1 = Vector(10, 12)
# print(x1)
# print(x1.x)
# print(x1.y)


# Abstract methods

# from abc import ABC, abstractmethod
# import math


# class Shape(ABC):
#     @abstractmethod
#     def area(self):
#         pass


# class Circle(Shape):
#     def area(self):
#         return round((math.pi * 5**2), 2)


# c1 = Circle()
# print(c1.area())

# s = Shape() # invalid
# print(s.area())


def count_n(n):
    for i in range(n + 1):
        yield i


generator = count_n(4)

print(next(generator))
print(next(generator))
print(next(generator))
print(next(generator))
print(next(generator))  
