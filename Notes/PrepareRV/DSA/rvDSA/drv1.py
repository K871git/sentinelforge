# recursion
# in recursion there is base case and recursive case

# print 1 to n

# using loop
# n = int(input("Enter the number :"))
# for i in range (n):
#     print(i)


# using recursion
# def iterate_till_0(num):
#     if num == 0:
#         print(0)
#         return 0
#     print(num)
#     iterate_till_0(num - 1)

# iterate_till_0(1)
i = 5


# def print_numbers(i):
#     if i < 0:
#         return
#     print(i, end="")
#     i-=1
#     print_numbers(i)


# print_numbers(i)


def factorial_n(n):
    if n == 0:
        return 1
    print(n)
    return n * factorial_n(n - 1)


result = factorial_n(4)
print(result)
