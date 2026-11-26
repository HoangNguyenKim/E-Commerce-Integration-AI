from sqlalchemy import select
from app import database
from app.models import User,Category,Product
from app.security import hash_password
from pathlib import Path
import json

def seed():
    if database.SessionLocal is None: database.reset_engine()
    with database.SessionLocal() as s:
        for name,email,password,role in [('Quản trị','admin@vyfood.vn','Admin@123456','admin'),('Khách hàng','khach@vyfood.vn','Khach@123456','customer')]:
            if not s.scalar(select(User).where(User.email==email)): s.add(User(name=name,email=email,password_hash=hash_password(password),role=role))
        if not s.scalar(select(Product)):
            root=Path(__file__).resolve().parents[2]
            catalog=Path(__file__).resolve().parents[1]/'catalog.json'
            rows=json.loads(catalog.read_text(encoding='utf-8')) if catalog.exists() else []
            if not rows:
                rows=[{'title':p.stem.replace('-',' ').replace('_',' ').capitalize(),'img':'/assets/img/products/'+p.name,'price':45000,'category':'Món ngon','desc':'Món ngon từ thực đơn Vy Food.'} for p in (root/'assets/img/products').glob('*')]
            categories={}
            for row in rows:
                name=row.get('category','Món ngon')
                if name not in categories:
                    c=Category(name=name);s.add(c);s.flush();categories[name]=c.id
                s.add(Product(title=row['title'],desc=row.get('desc',''),img=row.get('img','').replace('./','/'),price=int(row['price']),stock=50,category_id=categories[name]))
        s.commit()
