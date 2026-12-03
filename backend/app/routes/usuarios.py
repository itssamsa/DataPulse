from fastapi import APIRouter, Depends, HTTPException, status

from app.models.login import Login
from app.models.usuario import Usuario
from app.database import db

from app.utils.security import (
    hash_password,
    verify_password,
    crear_token,
    obtener_usuario_actual,
    requiere_rol
)

router = APIRouter()


# Crear usuario: solamente administrador
@router.post("/usuarios")
def crear_usuario(
    usuario: Usuario,
    administrador: dict = Depends(requiere_rol("Administrador"))
):

    empresa_id = administrador["empresa_id"]

    # Evitar registros en otras empresas
    if usuario.empresa_id != empresa_id:
        raise HTTPException(
            status_code=403,
            detail="No puedes registrar usuarios en otra empresa"
        )

    existe = db.usuarios.find_one({
        "empresa_id": empresa_id,
        "$or": [
            {"cedula": usuario.cedula},
            {"correo": str(usuario.correo)}
        ]
    })

    if existe:
        raise HTTPException(
            status_code=409,
            detail="La cédula o el correo ya están registrados en esta empresa"
        )

    nuevo_usuario = {
        "cedula": usuario.cedula,
        "nombre": usuario.nombre,
        "correo": str(usuario.correo),
        "password": hash_password(usuario.password),
        "rol": usuario.rol,
        "empresa_id": empresa_id,
        "estado": usuario.estado
    }

    resultado = db.usuarios.insert_one(nuevo_usuario)

    return {
        "mensaje": "Usuario creado correctamente",
        "id": str(resultado.inserted_id)
    }


# Obtener usuario por cédula: solamente administrador
@router.get("/usuarios/{empresa_id}/{cedula}")
def obtener_usuario(
    empresa_id: str,
    cedula: str,
    administrador: dict = Depends(requiere_rol("Administrador"))
):

    if empresa_id != administrador["empresa_id"]:
        raise HTTPException(
            status_code=403,
            detail="No tienes acceso a esta empresa"
        )

    usuario = db.usuarios.find_one(
        {
            "cedula": cedula,
            "empresa_id": empresa_id
        },
        {
            "_id": 0,
            "password": 0
        }
    )

    if not usuario:
        raise HTTPException(
            status_code=404,
            detail="Usuario no encontrado"
        )

    return usuario


# Listar usuarios de una empresa: solamente administrador
@router.get("/usuarios/empresa/{empresa_id}")
def listar_usuarios_empresa(
    empresa_id: str,
    administrador: dict = Depends(requiere_rol("Administrador"))
):

    if empresa_id != administrador["empresa_id"]:
        raise HTTPException(
            status_code=403,
            detail="No tienes acceso a esta empresa"
        )

    usuarios = list(
        db.usuarios.find(
            {"empresa_id": empresa_id},
            {
                "_id": 0,
                "password": 0
            }
        )
    )

    return usuarios


# Actualizar usuario: solamente administrador
@router.put("/usuarios/{empresa_id}/{cedula}")
def actualizar_usuario(
    empresa_id: str,
    cedula: str,
    usuario: Usuario,
    administrador: dict = Depends(requiere_rol("Administrador"))
):

    if empresa_id != administrador["empresa_id"]:
        raise HTTPException(
            status_code=403,
            detail="No tienes acceso a esta empresa"
        )

    if usuario.empresa_id != empresa_id:
        raise HTTPException(
            status_code=400,
            detail="La empresa del usuario no coincide"
        )

    # Buscar el usuario que se desea actualizar
    actual = db.usuarios.find_one({
        "cedula": cedula,
        "empresa_id": empresa_id
    })

    if not actual:
        raise HTTPException(
            status_code=404,
            detail="Usuario no encontrado"
        )

    # Verificar que no exista otra cuenta con la misma cédula o correo
    duplicado = db.usuarios.find_one({
        "_id": {"$ne": actual["_id"]},
        "empresa_id": empresa_id,
        "$or": [
            {"cedula": usuario.cedula},
            {"correo": str(usuario.correo)}
        ]
    })

    if duplicado:
        raise HTTPException(
            status_code=409,
            detail="La cédula o el correo ya pertenecen a otro usuario"
        )

    resultado = db.usuarios.update_one(
        {
            "cedula": cedula,
            "empresa_id": empresa_id
        },
        {
            "$set": {
                "cedula": usuario.cedula,
                "nombre": usuario.nombre,
                "correo": str(usuario.correo),
                "password": hash_password(usuario.password),
                "rol": usuario.rol,
                "estado": usuario.estado
            }
        }
    )

    return {
        "mensaje": "Usuario actualizado correctamente"
    }


# Desactivar usuario: solamente administrador
@router.delete("/usuarios/{empresa_id}/{cedula}")
def eliminar_usuario(
    empresa_id: str,
    cedula: str,
    administrador: dict = Depends(requiere_rol("Administrador"))
):

    if empresa_id != administrador["empresa_id"]:
        raise HTTPException(
            status_code=403,
            detail="No tienes acceso a esta empresa"
        )

    resultado = db.usuarios.update_one(
        {
            "cedula": cedula,
            "empresa_id": empresa_id
        },
        {
            "$set": {
                "estado": False
            }
        }
    )

    if resultado.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Usuario no encontrado"
        )

    return {
        "mensaje": "Usuario desactivado correctamente"
    }


# Login
@router.post("/login")
def iniciar_sesion(datos: Login):

    usuario = db.usuarios.find_one({
        "correo": str(datos.correo),
        "empresa_id": datos.empresa_id,
        "estado": True
    })

    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos"
        )

    if not verify_password(datos.password, usuario["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos"
        )

    token = crear_token(usuario)

    return {
        "mensaje": "Inicio de sesión exitoso",
        "access_token": token,
        "token_type": "bearer",
        "usuario": {
            "cedula": usuario["cedula"],
            "nombre": usuario["nombre"],
            "correo": usuario["correo"],
            "rol": usuario["rol"],
            "empresa_id": usuario["empresa_id"],
            "estado": usuario["estado"]
        }
    }


# Consultar el perfil del usuario autenticado
@router.get("/perfil")
def obtener_perfil(
    usuario: dict = Depends(obtener_usuario_actual)
):

    return {
        "cedula": usuario["cedula"],
        "nombre": usuario["nombre"],
        "correo": usuario["correo"],
        "rol": usuario["rol"],
        "empresa_id": usuario["empresa_id"],
        "estado": usuario["estado"]
    }
