from typing import Literal
from pydantic import BaseModel,EmailStr,Field,field_validator
class Login(BaseModel):
    email:EmailStr
    password:str
class Register(Login):
    name:str=Field(min_length=1,max_length=120)
    phone:str=Field(default='',max_length=30)
    password:str=Field(min_length=8,max_length=72)
    @field_validator('password')
    @classmethod
    def password_bytes(cls,v):
        if len(v.encode())>72: raise ValueError('Mật khẩu tối đa 72 byte')
        return v
class CartInput(BaseModel):
    product_id:int
    quantity:int=Field(gt=0,le=999)
class Quantity(BaseModel): quantity:int=Field(gt=0,le=999)
class Checkout(BaseModel):
    recipient_name:str=Field(min_length=1,max_length=120)
    phone:str=Field(min_length=5,max_length=30)
    address:str=Field(min_length=1,max_length=1000)
    note:str=Field(default='',max_length=1000)
    payment_method:Literal['cod','demo']='cod'
class Status(BaseModel): status:Literal['pending','confirmed','shipping','completed','cancelled']
class ProductInput(BaseModel):
    title:str=Field(min_length=1,max_length=200)
    desc:str=Field(default='',max_length=5000)
    img:str=Field(default='',max_length=500)
    price:int=Field(ge=0,le=100000000)
    stock:int=Field(ge=0,le=1000000)
    category_id:int
    active:bool=True
    @field_validator('img')
    @classmethod
    def image_url(cls,v):
        if v and not v.startswith(('/assets/','./assets/','https://')): raise ValueError('Đường dẫn ảnh không hợp lệ')
        return v
class CategoryInput(BaseModel): name:str=Field(min_length=1,max_length=100)
