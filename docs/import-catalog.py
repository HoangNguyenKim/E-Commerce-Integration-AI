from pathlib import Path
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'backend'))
from app import database
from app.models import Product,Category
from sqlalchemy import select

database.reset_engine()
rows=json.loads((Path(__file__).resolve().parents[1]/'backend/catalog.json').read_text(encoding='utf-8'))
with database.SessionLocal() as s:
    for row in rows:
        if s.scalar(select(Product).where(Product.title==row['title'])):continue
        c=s.scalar(select(Category).where(Category.name==row['category']))
        if not c:c=Category(name=row['category']);s.add(c);s.flush()
        s.add(Product(title=row['title'],desc=row.get('desc',''),img=row['img'].replace('./','/'),price=row['price'],stock=50,category_id=c.id))
    s.commit()
print('Imported original catalog without deleting existing records.')
