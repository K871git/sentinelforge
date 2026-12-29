# recursion
# in recursion there is base case and recursive case

# print 1 to n

# using loop
# n = int(input("Enter the number :"))
# for i in range (n):
#     print(i)


# using recursion
def iterate_till_0(num):
    if num == 0:
        print(0)
        return 0
    print(num)
    iterate_till_0(num - 1)

iterate_till_0(1)
