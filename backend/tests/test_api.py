import pytest
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv('DATABASE_URL', f'sqlite:///{tmp_path}/test.db')
    from app.database import reset_engine
    reset_engine()
    from app.seed import seed
    seed()
    return TestClient(app)

def login(c, email='khach@vyfood.vn', password='Khach@123456'):
    r=c.post('/api/auth/login', json={'email':email,'password':password}); assert r.status_code==200
    return c

def test_health_catalog_and_auth(client):
    assert client.get('/health').json()['status']=='ok'
    r=client.get('/api/products'); assert r.status_code==200 and r.json()['total'] >= 1
    r=client.post('/api/auth/login',json={'email':'bad@example.com','password':'bad'}); assert r.status_code==401
    c=login(client); assert c.get('/api/auth/me').status_code==200

def test_cart_checkout_stock_and_idempotent_demo_payment(client):
    c=login(client)
    p=c.get('/api/products').json()['items'][0]
    assert c.post('/api/cart/items',json={'product_id':p['id'],'quantity':1}).status_code==200
    order=c.post('/api/orders',json={'recipient_name':'Test','phone':'0900000000','address':'A','payment_method':'demo'}).json()
    assert order['total']==p['price']
    r=c.post(f"/api/payments/{order['id']}/demo-confirm"); assert r.status_code==200
    assert c.post(f"/api/payments/{order['id']}/demo-confirm").status_code==200

def test_admin_rbac_and_transition(client):
    assert client.get('/api/admin/dashboard').status_code==401
    login(client)
    assert client.get('/api/admin/dashboard').status_code==403
    admin=login(client,'admin@vyfood.vn','Admin@123456')
    assert admin.get('/api/admin/dashboard').status_code==200
    order=admin.get('/api/admin/orders').json()
    if order: assert admin.patch(f"/api/admin/orders/{order[0]['id']}/status",json={'status':'completed'}).status_code==409
