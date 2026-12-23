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
#             print(num)
#             if org % num == 0:
#                 count += 1
#             num %= 10
#             num //= 10
#         return count


# s = Solution()
# print(s.countDigits(12))


def cnt_digits(num: int) -> int:
    original = num
    cnt = 0
    while num > 0:
        n = num % 10
        if original % n == 0:
            cnt += 1
        num = num // 10
    return cnt


n = 12
print(cnt_digits(n))
