import os,secrets
from datetime import datetime,timedelta,timezone
from pathlib import Path
import bcrypt,jwt

secret_path=Path(__file__).resolve().parents[1]/'.session-secret'
def secret():
    value=os.getenv('JWT_SECRET')
    if value: return value
    if not secret_path.exists(): secret_path.write_text(secrets.token_urlsafe(48),encoding='utf-8')
    return secret_path.read_text(encoding='utf-8').strip()
def hash_password(value): return bcrypt.hashpw(value.encode(),bcrypt.gensalt()).decode()
def check_password(value,hashed):
    try: return bcrypt.checkpw(value.encode(),hashed.encode())
    except ValueError: return False
def issue_token(user_id): return jwt.encode({'sub':str(user_id),'exp':datetime.now(timezone.utc)+timedelta(hours=8)},secret(),algorithm='HS256')
def decode_token(token):
    try: return int(jwt.decode(token,secret(),algorithms=['HS256'])['sub'])
    except (jwt.InvalidTokenError,ValueError,KeyError,TypeError): return None
