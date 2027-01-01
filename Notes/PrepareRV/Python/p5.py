# sorting

# numbers = [5, 4, 3, 2, 1]
# print(numbers)


class Node:
    def __init__(self, data):
        self.data = data
        self.next = None


n1 = Node(10)
n2 = Node(20)
n3 = Node(30)

# creating linked list
n1.next = n2
n2.next = n3

# hex
head = n1
temp = head

while temp:
    print(temp.data, end="->")
    temp = temp.next

print("NULL")
