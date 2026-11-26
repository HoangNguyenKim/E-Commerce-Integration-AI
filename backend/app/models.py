from sqlalchemy import Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from datetime import datetime, timezone

class Base(DeclarativeBase): pass
class User(Base):
    __tablename__='users'
    id:Mapped[int]=mapped_column(primary_key=True)
    name:Mapped[str]=mapped_column(String(120))
    email:Mapped[str]=mapped_column(String(255),unique=True,index=True)
    password_hash:Mapped[str]=mapped_column(String(255))
    phone:Mapped[str]=mapped_column(String(30),default='')
    role:Mapped[str]=mapped_column(String(20),default='customer')
class Category(Base):
    __tablename__='categories'
    id:Mapped[int]=mapped_column(primary_key=True)
    name:Mapped[str]=mapped_column(String(100),unique=True)
class Product(Base):
    __tablename__='products'
    id:Mapped[int]=mapped_column(primary_key=True)
    title:Mapped[str]=mapped_column(String(200))
    desc:Mapped[str]=mapped_column(Text,default='')
    img:Mapped[str]=mapped_column(String(500),default='')
    price:Mapped[int]=mapped_column(Integer)
    stock:Mapped[int]=mapped_column(Integer,default=50)
    category_id:Mapped[int]=mapped_column(ForeignKey('categories.id'))
    active:Mapped[bool]=mapped_column(Boolean,default=True)
class CartItem(Base):
    __tablename__='cart_items'
    __table_args__=(UniqueConstraint('user_id','product_id'),)
    id:Mapped[int]=mapped_column(primary_key=True)
    user_id:Mapped[int]=mapped_column(ForeignKey('users.id'))
    product_id:Mapped[int]=mapped_column(ForeignKey('products.id'))
    quantity:Mapped[int]=mapped_column(Integer)
class Order(Base):
    __tablename__='orders'
    id:Mapped[int]=mapped_column(primary_key=True)
    user_id:Mapped[int]=mapped_column(ForeignKey('users.id'))
    code:Mapped[str]=mapped_column(String(40),unique=True)
    recipient_name:Mapped[str]=mapped_column(String(120))
    phone:Mapped[str]=mapped_column(String(30))
    address:Mapped[str]=mapped_column(Text)
    note:Mapped[str]=mapped_column(Text,default='')
    total:Mapped[int]=mapped_column(Integer)
    status:Mapped[str]=mapped_column(String(30),default='pending')
    payment_method:Mapped[str]=mapped_column(String(20))
    payment_status:Mapped[str]=mapped_column(String(30),default='unpaid')
    created_at:Mapped[str]=mapped_column(String(50),default=lambda:datetime.now(timezone.utc).isoformat())
class OrderItem(Base):
    __tablename__='order_items'
    id:Mapped[int]=mapped_column(primary_key=True)
    order_id:Mapped[int]=mapped_column(ForeignKey('orders.id'))
    product_id:Mapped[int]=mapped_column(ForeignKey('products.id'))
    title:Mapped[str]=mapped_column(String(200))
    img:Mapped[str]=mapped_column(String(500))
    price:Mapped[int]=mapped_column(Integer)
    quantity:Mapped[int]=mapped_column(Integer)
