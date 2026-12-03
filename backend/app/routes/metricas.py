
from fastapi import APIRouter, Depends, HTTPException

from app.database import db
from app.utils.security import obtener_usuario_actual

router = APIRouter()


@router.get("/metricas")
def obtener_metricas(
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    # Verificar que la empresa exista y esté activa
    empresa = db.empresas.find_one({
        "_id": __import__("bson").ObjectId(empresa_id),
        "estado": True
    })

    if not empresa:
        raise HTTPException(
            status_code=404,
            detail="Empresa no encontrada o desactivada"
        )

    total = db.usuarios.count_documents({
        "empresa_id": empresa_id
    })

    activos = db.usuarios.count_documents({
        "empresa_id": empresa_id,
        "estado": True
    })

    inactivos = db.usuarios.count_documents({
        "empresa_id": empresa_id,
        "estado": False
    })

    administradores = db.usuarios.count_documents({
        "empresa_id": empresa_id,
        "rol": "Administrador"
    })

    analistas = db.usuarios.count_documents({
        "empresa_id": empresa_id,
        "rol": "Analista"
    })

    usuarios_generales = db.usuarios.count_documents({
        "empresa_id": empresa_id,
        "rol": "Usuario general"
    })

    return {
        "empresa_id": empresa_id,
        "total_usuarios": total,
        "usuarios_activos": activos,
        "usuarios_inactivos": inactivos,
        "administradores": administradores,
        "analistas": analistas,
        "usuarios_generales": usuarios_generales
    }
