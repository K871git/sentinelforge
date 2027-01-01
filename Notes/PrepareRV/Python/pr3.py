# divisible by 3 = fizz
# divisible by 5 = buzz
# divisible by both = fizzbuzz

# n = int(input("Enter the number : "))
# lst = []
# for i in range(1, n + 1):
#     if i % 3 == 0 and i % 5 == 0:
#         result = "FizzBuzz"
#     elif i % 3 == 0:
#         result = "Fizz"
#     elif i % 5 == 0:
#         result = "Buzz"
#     else:
#         result = i

#     lst.append(result)

# print(lst)

# find odd number in given range

# range 1 to 7 : 7 included

start = 1
end = 7


# def cntOdd(start, end):
#     cnt = 0
#     for i in range(start, end + 1):
#         if i % 2 != 0:
#             cnt += 1

#     return cnt


# result = cntOdd(start, end)
# print(result)


# def cntOdd(start, end):
#     return ((end + 1) // 2) - (start // 2)


# print(cntOdd(3, 10))

# how many numbers are smaller then current number


# class Solution:
#     def smallerNumbersThanCurrent(self, nums: list[int]) -> list[int]:
#         output = []
#         nums = sorted(nums)
#         print(nums)
#         for i in nums:
#             cnt = 0
#             for j in nums:
#                 if j < i:
#                     cnt += 1

#             output.append(cnt)
#         return output


# nums = [8, 1, 2, 2, 3]
# # output=[4,0,1,1,3]

# a = Solution()
# print(a.smallerNumbersThanCurrent(nums))


# class Solution:
#     def countDigits(self, num: int) -> int:
#         org = num
#         count = 0
#         while num > 0:
#             n = num % 10
#             if n != 0 and org % n == 0:
#                 count += 1
#             num //= 10

#         return count


# s = Solution()
# print(s.countDigits(1208))


# palindrome 121
# class Solution:
# def isPalindrome(self, num: int) -> bool:
#     rev = "".join(reversed(str(num)))
#     return str(num) == (rev)

#     def isPalindrome(self, num: int) -> bool:
#         org = num
#         rev = 0
#         while num > 0:
#             n = num % 10
#             rev = (rev * 10) + n
#             num //= 10
#         return rev


# s = Solution()
# print(s.isPalindrome(121))


# sum of digits

# 123=6


# class Solution:
# def sumDigits(self, num: int) -> int:
# if num <= 0:
#     return 0
# sum = 0
# while num > 0:
#     digit = num % 10
#     sum = sum + digit
#     num //= 10
# return sum

# def addDigits(self, num):
#     total = self.sumDig(num)
#     while total > 9:
#         total = self.sumDig(total)
#     return total

# def sumDig(self, num):
#     total = 0
#     while num > 0:
#         total = total + (num % 10)
#         num //= 10
#     print(total)
#     return total

#     def addDigits(self, num: int) -> int:
#         if num == 0:
#             return 0
#         if num % 9 == 0:
#             return 9
#         else:
#             return num % 9


# s = Solution()
# print(s.addDigits(88))

"""
go step by step first ok one by one in simple format their usage
-- no bluff
-- stright to the point
-- no unnecessary points ok
-- explain with code
-- dont go very lengthy
-- limit it upto concept clear and releted code concepts
-- so dont give bluff just remain to the concept clear why and also keep it example friendly i am solving DSA so help me
dont give solution until i ask
you can give hint and improvement hint so
ready for topic?
"""

# so practicing the python DSA right now,
# so here is question
# subtract the product and sum of digits of an integer

# n=234
# output = 15

# (2*3*4):24-(2+3+4)9=15


# class Solution:
#     def prodAndDigit(self, num):
#         if num <= 0:
#             return False
#         total = 0
#         prod = 1
#         while num > 0:
#             n = num % 10
#             total = total + n
#             prod = prod * n
#             num //= 10

#         return prod - total


# s = Solution()
# print(s.prodAndDigit(-234))


# Kids with the Greatest Number of Candies
candies = [2, 3, 5, 1, 3]
extraCandies = 3
# output = [True, True, True, False, True]


class Candies:
    def distributeCandies(self, extraCandies: int, kids: list[int]) -> list[int]:
        maxCandies = max(kids)
        output = []
        output = list(map(lambda x: (x + extraCandies) >= maxCandies, kids))

        # other ways to do it
        # for i in kids:
        # if (i + extraCandies) >= maxCandies:
        #     output.append(True)
        # else:
        #     output.append(False)

        # result = (i + extraCandies) >= maxCandies
        # output.append(result)

        # result = True if (i + extraCandies) >= maxCandies else False
        #     output.append(result)

        return output


c = Candies()
print(c.distributeCandies(extraCandies, candies))


# result = True if (i + extraCandies) >= maxCandies else False
#             output.append(result)

#
#
#
#
