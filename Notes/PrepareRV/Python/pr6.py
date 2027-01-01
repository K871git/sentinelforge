# linked list

class Node:
    def __init__(self,data):
        self.data=data  
        self.next=None

class Linkedlist:
    def __init__(self):
        self.head=None
    
    def insert(self, data):
        new_node=Node(data)
        
        if self.head is None:
            self.head=new_node
            return
        
        temp=self.head
        while temp.next:
            temp=temp.next
        
        temp.next=new_node
    
    def delete(self,value):
        if self.head is None:
            return
        
        if self.head.data== value:
            self.head=self.head.next
            return
        