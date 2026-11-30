from pathlib import Path
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'backend'))
from app import database
from app.models import Product
from sqlalchemy import select
root=Path(__file__).resolve().parents[1]
originals=json.loads((root/'backend/catalog.json').read_text(encoding='utf-8'))
titles={r['title'] for r in originals}
fallback={p.stem.replace('-',' ').replace('_',' ').capitalize() for p in (root/'assets/img/products').glob('*')}
database.reset_engine()
count=0
with database.SessionLocal() as s:
    for p in s.scalars(select(Product)).all():
        if p.title in fallback and p.title not in titles and p.desc=='Món ngon từ thực đơn Vy Food.':
            p.active=False;count+=1
    s.commit()
print('Archived temporary fallback seed products:',count)
