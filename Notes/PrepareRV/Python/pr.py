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


def gcd(a, b):
    if b == 0:
        return a
    return gcd(b, a % b)


result=gcd(23, 27)
print(result)
