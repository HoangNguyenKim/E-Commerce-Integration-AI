import os
from fastapi import APIRouter,Depends,HTTPException,Request,Response,Query
from sqlalchemy import select,func
from sqlalchemy.exc import IntegrityError
from app.database import db
from app.models import User,Product,Category,Order
from app.schemas import Login,Register,CartInput,Quantity,Checkout,Status,ProductInput,CategoryInput
from app.security import issue_token,decode_token
from app.repositories import Repository
from app.services import AuthService,CartService,OrderService,PaymentService,user_json,product_json,order_json
router=APIRouter(prefix='/api')

def current(request:Request,s=Depends(db)):
    uid=decode_token(request.cookies.get('vyfood_session',''))
    u=s.get(User,uid) if uid else None
    if not u: raise HTTPException(401,'Vui lòng đăng nhập')
    return u

def admin(u=Depends(current)):
    if u.role!='admin': raise HTTPException(403,'Bạn không có quyền quản trị')
    return u

def cookie(response,u): response.set_cookie('vyfood_session',issue_token(u.id),httponly=True,secure=os.getenv('COOKIE_SECURE','false').lower()=='true',samesite='lax',max_age=28800)

@router.post('/auth/login')
def login(b:Login,response:Response,s=Depends(db)):
    u=AuthService(s).login(str(b.email),b.password);cookie(response,u);return {'user':user_json(u)}
@router.post('/auth/register')
def register(b:Register,response:Response,s=Depends(db)):
    try: u=AuthService(s).register(b.model_dump())
    except IntegrityError: s.rollback();raise HTTPException(409,'Email đã tồn tại')
    cookie(response,u);return {'user':user_json(u)}
@router.get('/auth/me')
def me(u=Depends(current)): return {'user':user_json(u)}
@router.post('/auth/logout')
def logout(response:Response):response.delete_cookie('vyfood_session');return {'message':'Đã đăng xuất'}
@router.get('/categories')
def categories(s=Depends(db)):return [{'id':c.id,'name':c.name} for c in s.scalars(select(Category).order_by(Category.id))]
@router.get('/products')
def products(page:int=Query(1,ge=1),page_size:int=Query(12,ge=1,le=100),q:str='',category_id:int|None=None,min_price:int|None=Query(None,ge=0),max_price:int|None=Query(None,ge=0),s=Depends(db)):
    rows,total=Repository(s).product_list(page,page_size,q,category_id,min_price,max_price)
    return {'items':[product_json(s,p) for p in rows],'total':total,'page':page,'page_size':page_size}
@router.get('/products/{pid}')
def product(pid:int,s=Depends(db)):
    p=s.get(Product,pid)
    if not p or not p.active:raise HTTPException(404,'Không tìm thấy sản phẩm')
    return product_json(s,p)
@router.get('/cart')
def cart(u=Depends(current),s=Depends(db)):return CartService(s,u).view()
@router.post('/cart/items')
def add_cart(b:CartInput,u=Depends(current),s=Depends(db)):return CartService(s,u).add(b.product_id,b.quantity)
@router.put('/cart/items/{iid}')
def change_cart(iid:int,b:Quantity,u=Depends(current),s=Depends(db)):return CartService(s,u).change(iid,b.quantity)
@router.delete('/cart/items/{iid}')
def remove_cart(iid:int,u=Depends(current),s=Depends(db)):return CartService(s,u).change(iid)
@router.post('/orders')
def checkout(b:Checkout,u=Depends(current),s=Depends(db)):return OrderService(s).create(u.id,b.model_dump())
@router.get('/orders')
def orders(u=Depends(current),s=Depends(db)):return [order_json(s,o) for o in Repository(s).orders(u.id)]
@router.get('/orders/{oid}')
def order(oid:int,u=Depends(current),s=Depends(db)):return order_json(s,OrderService(s).owned(oid,u.id))
@router.post('/orders/{oid}/cancel')
def cancel(oid:int,u=Depends(current),s=Depends(db)):
    service=OrderService(s);return service.transition(service.owned(oid,u.id),'cancelled')
@router.post('/payments/{oid}/demo-confirm')
def confirm(oid:int,u=Depends(current),s=Depends(db)):return PaymentService(s).confirm_demo(OrderService(s).owned(oid,u.id))
@router.get('/admin/products')
def admin_products(page:int=Query(1,ge=1),page_size:int=Query(100,ge=1,le=100),q:str='',category_id:int|None=None,u=Depends(admin),s=Depends(db)):
    rows,total=Repository(s).product_list(page,page_size,q=q,category_id=category_id,include_inactive=True)
    return {'items':[product_json(s,p) for p in rows],'total':total,'page':page,'page_size':page_size}
@router.post('/admin/products')
def add_product(b:ProductInput,u=Depends(admin),s=Depends(db)):
    if not s.get(Category,b.category_id):raise HTTPException(422,'Danh mục không tồn tại')
    p=Product(**b.model_dump());s.add(p);s.commit();return product_json(s,p)
@router.put('/admin/products/{pid}')
def edit_product(pid:int,b:dict,u=Depends(admin),s=Depends(db)):
    p=s.get(Product,pid)
    if not p:raise HTTPException(404,'Không tìm thấy sản phẩm')
    from pydantic import ValidationError
    fields=('title','desc','img','price','stock','category_id','active')
    if set(b)-set(fields): raise HTTPException(422,'Trường dữ liệu không hợp lệ')
    try: validated=ProductInput.model_validate({**{k:getattr(p,k) for k in fields},**b})
    except ValidationError: raise HTTPException(422,'Dữ liệu sản phẩm không hợp lệ')
    if not s.get(Category,validated.category_id):raise HTTPException(422,'Danh mục không tồn tại')
    for k,v in validated.model_dump().items():setattr(p,k,v)
    s.commit();return product_json(s,p)
@router.delete('/admin/products/{pid}')
def delete_product(pid:int,u=Depends(admin),s=Depends(db)):
    p=s.get(Product,pid)
    if not p:raise HTTPException(404,'Không tìm thấy sản phẩm')
    p.active=False;s.commit();return {'message':'Đã ngừng bán sản phẩm'}
@router.post('/admin/categories')
def add_category(b:CategoryInput,u=Depends(admin),s=Depends(db)):
    c=Category(name=b.name);s.add(c)
    try:s.commit()
    except IntegrityError:s.rollback();raise HTTPException(409,'Tên danh mục đã tồn tại')
    return {'id':c.id,'name':c.name}
@router.put('/admin/categories/{cid}')
def edit_category(cid:int,b:CategoryInput,u=Depends(admin),s=Depends(db)):
    c=s.get(Category,cid)
    if not c:raise HTTPException(404,'Không tìm thấy danh mục')
    c.name=b.name
    try:s.commit()
    except IntegrityError:s.rollback();raise HTTPException(409,'Tên danh mục đã tồn tại')
    return {'id':c.id,'name':c.name}
@router.delete('/admin/categories/{cid}')
def delete_category(cid:int,u=Depends(admin),s=Depends(db)):
    c=s.get(Category,cid)
    if not c:raise HTTPException(404,'Không tìm thấy danh mục')
    if s.scalar(select(Product.id).where(Product.category_id==cid)):raise HTTPException(409,'Danh mục đang có sản phẩm')
    s.delete(c);s.commit();return {'message':'Đã xóa danh mục'}
@router.get('/admin/orders')
def admin_orders(u=Depends(admin),s=Depends(db)):return [order_json(s,o) for o in Repository(s).orders()]
@router.patch('/admin/orders/{oid}/status')
def transition(oid:int,b:Status,u=Depends(admin),s=Depends(db)):
    o=s.get(Order,oid)
    if not o:raise HTTPException(404,'Không tìm thấy đơn hàng')
    return OrderService(s).transition(o,b.status)
@router.get('/admin/dashboard')
def dashboard(u=Depends(admin),s=Depends(db)):
    return {'total_users':s.scalar(select(func.count()).select_from(User)),'total_products':s.scalar(select(func.count()).select_from(Product)),'total_orders':s.scalar(select(func.count()).select_from(Order)),'pending_orders':s.scalar(select(func.count()).select_from(Order).where(Order.status=='pending')),'total_revenue':s.scalar(select(func.coalesce(func.sum(Order.total),0)).where(Order.status=='completed',Order.payment_status=='paid'))}
