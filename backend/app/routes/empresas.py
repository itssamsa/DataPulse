
from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.database import db
from app.utils.security import obtener_usuario_actual

router = APIRouter()


# Listar únicamente la empresa del usuario autenticado
@router.get("/empresas")
def listar_empresas(
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    if not ObjectId.is_valid(empresa_id):
        raise HTTPException(
            status_code=400,
            detail="Identificador de empresa inválido"
        )

    empresa = db.empresas.find_one(
        {
            "_id": ObjectId(empresa_id),
            "estado": True
        },
        {
            "_id": 1,
            "nombre": 1,
            "nit": 1,
            "estado": 1
        }
    )

    if not empresa:
        raise HTTPException(
            status_code=404,
            detail="Empresa no encontrada o desactivada"
        )

    return [{
        "id": str(empresa["_id"]),
        "nombre": empresa["nombre"],
        "nit": empresa["nit"],
        "estado": empresa["estado"]
    }]


# Consultar la empresa propia por NIT
@router.get("/empresas/{nit}")
def obtener_empresa(
    nit: str,
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    if not ObjectId.is_valid(empresa_id):
        raise HTTPException(
            status_code=400,
            detail="Identificador de empresa inválido"
        )

    empresa = db.empresas.find_one(
        {
            "_id": ObjectId(empresa_id),
            "nit": nit,
            "estado": True
        },
        {
            "_id": 1,
            "nombre": 1,
            "nit": 1,
            "estado": 1
        }
    )

    if not empresa:
        raise HTTPException(
            status_code=404,
            detail="Empresa no encontrada"
        )

    return {
        "id": str(empresa["_id"]),
        "nombre": empresa["nombre"],
        "nit": empresa["nit"],
        "estado": empresa["estado"]
    }
