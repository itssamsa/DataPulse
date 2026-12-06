from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException

from app.database import db
from app.models.auditoria import Auditoria
from app.utils.security import obtener_usuario_actual, requiere_rol

router = APIRouter()


def validar_id(auditoria_id: str):
    if not ObjectId.is_valid(auditoria_id):
        raise HTTPException(
            status_code=400,
            detail="ID de auditoría inválido"
        )
    return ObjectId(auditoria_id)


# Crear auditoría: solo Administrador
@router.post("/auditorias")
def crear_auditoria(
    auditoria: Auditoria,
    usuario: dict = Depends(requiere_rol("Administrador"))
):
    nueva = auditoria.model_dump(mode="json")

    nueva["empresa_id"] = usuario["empresa_id"]
    nueva["creado_por"] = usuario["cedula"]
    nueva["estado_registro"] = True
    nueva["fecha_creacion"] = datetime.now(timezone.utc)

    resultado = db.auditorias.insert_one(nueva)

    return {
        "mensaje": "Auditoría creada correctamente",
        "id": str(resultado.inserted_id)
    }


# Listar auditorías de la empresa: todos los roles
@router.get("/auditorias")
def listar_auditorias(
    usuario: dict = Depends(obtener_usuario_actual)
):
    auditorias = []

    for auditoria in db.auditorias.find(
        {
            "empresa_id": usuario["empresa_id"],
            "estado_registro": True
        }
    ).sort("fecha_creacion", -1):

        auditoria["id"] = str(auditoria.pop("_id"))
        auditoria.pop("empresa_id")
        auditoria["fecha_creacion"] = auditoria["fecha_creacion"].isoformat()
        auditorias.append(auditoria)

    return auditorias


# Actualizar auditoría: solo Administrador
@router.put("/auditorias/{auditoria_id}")
def actualizar_auditoria(
    auditoria_id: str,
    auditoria: Auditoria,
    usuario: dict = Depends(requiere_rol("Administrador"))
):
    resultado = db.auditorias.update_one(
        {
            "_id": validar_id(auditoria_id),
            "empresa_id": usuario["empresa_id"],
            "estado_registro": True
        },
        {
            "$set": auditoria.model_dump(mode="json")
        }
    )

    if resultado.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Auditoría no encontrada"
        )

    return {"mensaje": "Auditoría actualizada correctamente"}


# Desactivar auditoría: solo Administrador
@router.delete("/auditorias/{auditoria_id}")
def desactivar_auditoria(
    auditoria_id: str,
    usuario: dict = Depends(requiere_rol("Administrador"))
):
    resultado = db.auditorias.update_one(
        {
            "_id": validar_id(auditoria_id),
            "empresa_id": usuario["empresa_id"],
            "estado_registro": True
        },
        {
            "$set": {"estado_registro": False}
        }
    )

    if resultado.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Auditoría no encontrada"
        )

    return {"mensaje": "Auditoría desactivada correctamente"}