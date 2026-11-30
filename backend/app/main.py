import mimetypes
import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from app.controllers import router
from app import database
from app.seeding import seed

mimetypes.add_type('text/javascript', '.js')
mimetypes.add_type('text/css', '.css')

ROOT = Path(__file__).resolve().parents[2]
@asynccontextmanager
async def lifespan(app):
    database.reset_engine()
    if os.getenv('SEED_DEMO_DATA','true').lower()=='true': seed()
    yield

app=FastAPI(title='Vy Food - Hệ thống bán hàng trực tuyến', lifespan=lifespan)
@app.middleware('http')
async def csrf(request: Request, call_next):
    origin=request.headers.get('origin')
    if request.method not in ('GET','HEAD','OPTIONS') and origin:
        allowed={str(request.base_url).rstrip('/')} | set(filter(None,os.getenv('ALLOWED_ORIGINS','').split(',')))
        if origin.rstrip('/') not in allowed: return JSONResponse({'detail':'Nguồn yêu cầu không hợp lệ'},status_code=403)
    response=await call_next(request)
    response.headers['X-Content-Type-Options']='nosniff'
    response.headers['X-Frame-Options']='DENY'
    return response
app.include_router(router)
@app.get('/health')
def health(): return {'status':'ok'}
@app.get('/')
def storefront(): return FileResponse(ROOT/'index.html')
@app.get('/admin.html')
def admin_page(): return FileResponse(ROOT/'admin.html')
if (ROOT/'assets').exists(): app.mount('/assets',StaticFiles(directory=ROOT/'assets'),name='assets')
if (ROOT/'js').exists(): app.mount('/js',StaticFiles(directory=ROOT/'js'),name='js')

