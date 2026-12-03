
import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.database import db


load_dotenv()

# Configuración de seguridad
SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError("No se encontró SECRET_KEY en el archivo .env")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# Cifrado y verificación de contraseñas
password_hash = PasswordHash.recommended()

# Lectura del token enviado por el frontend
oauth2_scheme = HTTPBearer()


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hash.verify(plain_password, hashed_password)


# Crear token de acceso
def crear_token(usuario: dict) -> str:

    expiracion = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    datos_token = {
        "sub": usuario["cedula"],
        "empresa_id": usuario["empresa_id"],
        "exp": expiracion
    }

    return jwt.encode(
        datos_token,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


# Obtener usuario autenticado
def obtener_usuario_actual(
    credentials: HTTPAuthorizationCredentials = Depends(oauth2_scheme)
):
    error_autenticacion = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar la autenticación",
        headers={"WWW-Authenticate": "Bearer"}
    )

    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        cedula = payload.get("sub")
        empresa_id = payload.get("empresa_id")

        if not cedula or not empresa_id:
            raise error_autenticacion

    except jwt.InvalidTokenError:
        raise error_autenticacion

    usuario = db.usuarios.find_one({
        "cedula": cedula,
        "empresa_id": empresa_id,
        "estado": True
    })

    if not usuario:
        raise error_autenticacion

    return usuario


# Validar permisos según el rol
def requiere_rol(*roles_permitidos):

    def verificar_rol(usuario: dict = Depends(obtener_usuario_actual)):

        if usuario.get("rol") not in roles_permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tienes permisos para realizar esta acción"
            )

        return usuario

    return verificar_rol
