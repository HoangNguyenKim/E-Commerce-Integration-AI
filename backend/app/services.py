import secrets
from fastapi import HTTPException
from sqlalchemy import select,update
from app.models import User,Product,Category,CartItem,Order,OrderItem
from app.repositories import Repository
from app.security import hash_password,check_password

def user_json(u): return {k:getattr(u,k) for k in ('id','name','email','phone','role')}
def product_json(s,p):
    c=s.get(Category,p.category_id)
    return {**{k:getattr(p,k) for k in ('id','title','desc','img','price','stock','category_id','active')},'category_name':c.name if c else ''}
def order_json(s,o):
    return {**{k:getattr(o,k) for k in ('id','code','recipient_name','phone','address','note','total','status','payment_method','payment_status','created_at')},'items':[{k:getattr(i,k) for k in ('product_id','title','img','price','quantity')} for i in Repository(s).order_items(o.id)]}
class AuthService:
    def __init__(self,s): self.s=s;self.r=Repository(s)
    def login(self,email,password):
        u=self.r.user_by_email(email.lower())
        if not u or not check_password(password,u.password_hash): raise HTTPException(401,'Email hoặc mật khẩu không đúng')
        return u
    def register(self,data):
        if self.r.user_by_email(data['email'].lower()): raise HTTPException(409,'Email đã được sử dụng')
        data['email']=data['email'].lower();data['password_hash']=hash_password(data.pop('password'))
        u=User(**data);self.s.add(u);self.s.commit();return u
class CartService:
    def __init__(self,s,u): self.s=s;self.u=u;self.r=Repository(s)
    def view(self):
        result=[]
        for row in self.r.cart_items(self.u.id):
            p=self.s.get(Product,row.product_id)
            result.append({'id':row.id,'product_id':p.id,'title':p.title,'img':p.img,'price':p.price,'quantity':row.quantity,'line_total':p.price*row.quantity})
        return {'items':result,'total':sum(i['line_total'] for i in result)}
    def add(self,pid,quantity):
        p=self.s.get(Product,pid)
        if not p or not p.active: raise HTTPException(404,'Sản phẩm không còn bán')
        row=self.s.scalar(select(CartItem).where(CartItem.user_id==self.u.id,CartItem.product_id==pid))
        total=quantity+(row.quantity if row else 0)
        if total>p.stock: raise HTTPException(409,'Số lượng vượt quá tồn kho')
        if row: row.quantity=total
        else: self.s.add(CartItem(user_id=self.u.id,product_id=pid,quantity=quantity))
        self.s.commit();return self.view()
    def change(self,iid,quantity=None):
        row=self.s.get(CartItem,iid)
        if not row or row.user_id!=self.u.id: raise HTTPException(404,'Không tìm thấy mục giỏ hàng')
        if quantity is None: self.s.delete(row)
        else:
            p=self.s.get(Product,row.product_id)
            if not p.active or quantity>p.stock: raise HTTPException(409,'Sản phẩm không đủ tồn kho')
            row.quantity=quantity
        self.s.commit();return self.view()
class OrderService:
    def __init__(self,s): self.s=s;self.r=Repository(s)
    def owned(self,oid,uid):
        order=self.s.get(Order,oid)
        if not order or order.user_id!=uid: raise HTTPException(404,'Không tìm thấy đơn hàng')
        return order
    def create(self,uid,data):
        cart=self.r.cart_items(uid)
        if not cart: raise HTTPException(400,'Giỏ hàng trống')
        order=Order(user_id=uid,code='VF-'+secrets.token_hex(6).upper(),total=0,**data)
        self.s.add(order);self.s.flush()
        for row in cart:
            p=self.s.get(Product,row.product_id)
            if not self.r.reserve_stock(p.id,row.quantity):
                self.s.rollback();raise HTTPException(409,'Sản phẩm không đủ tồn kho')
            order.total+=p.price*row.quantity
            self.s.add(OrderItem(order_id=order.id,product_id=p.id,title=p.title,img=p.img,price=p.price,quantity=row.quantity))
            self.s.delete(row)
        self.s.commit();return order_json(self.s,order)
    def transition(self,o,status):
        allowed={'pending':['confirmed','cancelled'],'confirmed':['shipping','cancelled'],'shipping':['completed'],'completed':[],'cancelled':[]}
        if status not in allowed.get(o.status,[]): raise HTTPException(409,'Chuyển trạng thái không hợp lệ')
        if status=='shipping' and o.payment_method=='demo' and o.payment_status!='paid': raise HTTPException(409,'Đơn chưa thanh toán')
        result=self.s.execute(update(Order).where(Order.id==o.id,Order.status==o.status).values(status=status))
        if result.rowcount!=1: self.s.rollback();raise HTTPException(409,'Đơn đã thay đổi, vui lòng tải lại')
        if status=='cancelled':
            for item in self.r.order_items(o.id): self.s.execute(update(Product).where(Product.id==item.product_id).values(stock=Product.stock+item.quantity))
            if o.payment_status=='paid': o.payment_status='refund_pending'
        if status=='completed' and o.payment_method=='cod': o.payment_status='paid'
        self.s.commit();self.s.refresh(o);return order_json(self.s,o)
class PaymentService:
    def __init__(self,s):self.s=s
    def confirm_demo(self,o):
        if o.payment_method!='demo' or o.status=='cancelled': raise HTTPException(409,'Không thể xác nhận thanh toán mô phỏng')
        if o.payment_status!='paid': o.payment_status='paid';self.s.commit()
        return order_json(self.s,o)
