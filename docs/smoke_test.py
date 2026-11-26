import httpx,json
base='http://127.0.0.1:8088'
with httpx.Client(base_url=base) as c:
    assert c.get('/health').json()['status']=='ok'
    page=c.get('/');assert page.status_code==200 and 'storefront.js' in page.text
    assert c.get('/admin.html').status_code==200
    assert c.get('/js/api.js').status_code==200
    products=c.get('/api/products').json()
    assert products['total']>=60
    assert c.get('/api/admin/dashboard').status_code==401
    assert c.post('/api/auth/login',json={'email':'khach@vyfood.vn','password':'Khach@123456'}).status_code==200
    p=products['items'][0]
    r=c.post('/api/cart/items',json={'product_id':p['id'],'quantity':1});assert r.status_code==200,r.text
    r=c.post('/api/orders',json={'recipient_name':'Kiểm thử hệ thống','phone':'0900000000','address':'Đà Nẵng','payment_method':'demo'})
    assert r.status_code==200,r.text
    o=r.json()
    assert c.post(f"/api/payments/{o['id']}/demo-confirm").json()['payment_status']=='paid'
    assert c.post(f"/api/payments/{o['id']}/demo-confirm").status_code==200
    assert c.post('/api/auth/login',json={'email':'admin@vyfood.vn','password':'Admin@123456'}).status_code==200
    for status in ['confirmed','shipping','completed']:
        r=c.patch(f"/api/admin/orders/{o['id']}/status",json={'status':status});assert r.status_code==200,r.text
    assert c.get(f"/api/orders/{o['id']}").status_code==404
    result={'health':'ok','catalog_total':products['total'],'order_code':o['code'],'final_status':r.json()['status'],'dashboard':c.get('/api/admin/dashboard').json(),'storefront_http':page.status_code,'admin_http':200}
    print(json.dumps(result,ensure_ascii=False,indent=2))
