import pytest
from fastapi.testclient import TestClient
from app.main import app
from app import database
from sqlalchemy import select
from app.models import User

@pytest.fixture
def c(tmp_path,monkeypatch):
    monkeypatch.setenv('DATABASE_URL','sqlite:///'+(tmp_path/'isolated.db').as_posix())
    with TestClient(app) as client:yield client

def login(c,admin=False):
    r=c.post('/api/auth/login',json={'email':'admin@vyfood.vn' if admin else 'khach@vyfood.vn','password':'Admin@123456' if admin else 'Khach@123456'})
    assert r.status_code==200

def checkout(c,method='cod'):
    p=c.get('/api/products').json()['items'][0]
    assert c.post('/api/cart/items',json={'product_id':p['id'],'quantity':2}).status_code==200
    r=c.post('/api/orders',json={'recipient_name':'Khách','phone':'0900000000','address':'Đà Nẵng','payment_method':method})
    assert r.status_code==200
    return p,r.json()

def test_forged_cookie_and_password_hash(c):
    c.cookies.set('vyfood_session','1')
    assert c.get('/api/admin/dashboard').status_code==401
    with database.SessionLocal() as s:
        u=s.scalar(select(User).where(User.email=='admin@vyfood.vn'))
        assert u.password_hash.startswith('$2') and u.password_hash!='Admin@123456'

def test_cancel_restores_stock_exactly_once(c):
    login(c);p,o=checkout(c)
    assert c.get(f"/api/products/{p['id']}").json()['stock']==p['stock']-2
    assert c.post(f"/api/orders/{o['id']}/cancel").status_code==200
    assert c.post(f"/api/orders/{o['id']}/cancel").status_code==409
    assert c.get(f"/api/products/{p['id']}").json()['stock']==p['stock']

def test_cross_origin_request_rejected(c):
    assert c.post('/api/auth/login',headers={'Origin':'https://evil.example'},json={'email':'admin@vyfood.vn','password':'Admin@123456'}).status_code==403

def test_stock_validation_and_order_ownership(c):
    login(c);p,o=checkout(c)
    assert c.post('/api/cart/items',json={'product_id':p['id'],'quantity':999}).status_code==409
    assert c.post('/api/auth/register',json={'name':'Other','email':'other@example.com','password':'Secure@123'}).status_code==200
    assert c.get(f"/api/orders/{o['id']}").status_code==404
    assert c.post(f"/api/orders/{o['id']}/cancel").status_code==404

def test_partial_product_update_and_admin_search(c):
    login(c,True)
    p=c.get('/api/admin/products').json()['items'][0]
    r=c.put(f"/api/admin/products/{p['id']}",json={'active':False})
    assert r.status_code==200
    r=c.get('/api/admin/products',params={'q':'a-name-that-does-not-exist'})
    assert r.json()['total']==0

def test_invalid_transition_is_rejected(c):
    login(c);p,o=checkout(c)
    login(c,True)
    assert c.patch(f"/api/admin/orders/{o['id']}/status",json={'status':'completed'}).status_code==409
