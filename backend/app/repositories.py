from sqlalchemy import select,func,update
from app.models import User,Category,Product,CartItem,Order,OrderItem

class Repository:
    def __init__(self,session): self.s=session
    def user_by_email(self,email): return self.s.scalar(select(User).where(User.email==email))
    def cart_items(self,uid): return self.s.scalars(select(CartItem).where(CartItem.user_id==uid)).all()
    def order_items(self,oid): return self.s.scalars(select(OrderItem).where(OrderItem.order_id==oid)).all()
    def orders(self,uid=None):
        query=select(Order).order_by(Order.id.desc())
        if uid is not None: query=query.where(Order.user_id==uid)
        return self.s.scalars(query).all()
    def product_list(self,page,size,q='',category_id=None,min_price=None,max_price=None,include_inactive=False):
        query=select(Product)
        if not include_inactive: query=query.where(Product.active.is_(True))
        if q: query=query.where(Product.title.ilike('%'+q+'%'))
        if category_id: query=query.where(Product.category_id==category_id)
        if min_price is not None: query=query.where(Product.price>=min_price)
        if max_price is not None: query=query.where(Product.price<=max_price)
        count=self.s.scalar(select(func.count()).select_from(query.subquery()))
        rows=self.s.scalars(query.order_by(Product.id).offset((page-1)*size).limit(size)).all()
        return rows,count
    def reserve_stock(self,pid,quantity):
        result=self.s.execute(update(Product).where(Product.id==pid,Product.active.is_(True),Product.stock>=quantity).values(stock=Product.stock-quantity))
        return result.rowcount==1
