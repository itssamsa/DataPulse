from datetime import date, datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException

from app.database import db
from app.models.alerta import Alerta, EstadoAlerta
from app.utils.security import obtener_usuario_actual, requiere_rol

router = APIRouter()


def validar_id(alerta_id: str):
    if not ObjectId.is_valid(alerta_id):
        raise HTTPException(
            status_code=400,
            detail="ID de alerta inválido"
        )
    return ObjectId(alerta_id)


# Crear alerta manual: solo Administrador
@router.post("/alertas")
def crear_alerta(
    alerta: Alerta,
    usuario: dict = Depends(requiere_rol("Administrador"))
):
    nueva = alerta.model_dump()

    nueva["estado"] = "Activa"
    nueva["origen"] = "Manual"
    nueva["empresa_id"] = usuario["empresa_id"]
    nueva["creado_por"] = usuario["cedula"]
    nueva["estado_registro"] = True
    nueva["fecha_creacion"] = datetime.now(timezone.utc)

    resultado = db.alertas.insert_one(nueva)

    return {
        "mensaje": "Alerta creada correctamente",
        "id": str(resultado.inserted_id)
    }


# Listar alertas de la empresa: todos los roles
@router.get("/alertas")
def listar_alertas(
    usuario: dict = Depends(obtener_usuario_actual)
):
    alertas = []

    for alerta in db.alertas.find(
        {
            "empresa_id": usuario["empresa_id"],
            "estado_registro": True
        }
    ).sort("fecha_creacion", -1):

        alerta["id"] = str(alerta.pop("_id"))
        alerta.pop("empresa_id")
        alerta["fecha_creacion"] = alerta["fecha_creacion"].isoformat()
        alertas.append(alerta)

    return alertas


# Cambiar el estado de una alerta: solo Administrador
@router.put("/alertas/{alerta_id}/estado")
def cambiar_estado_alerta(
    alerta_id: str,
    datos: EstadoAlerta,
    usuario: dict = Depends(requiere_rol("Administrador"))
):
    resultado = db.alertas.update_one(
        {
            "_id": validar_id(alerta_id),
            "empresa_id": usuario["empresa_id"],
            "estado_registro": True
        },
        {
            "$set": {"estado": datos.estado}
        }
    )

    if resultado.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Alerta no encontrada"
        )

    return {"mensaje": "Estado de la alerta actualizado"}


# Desactivar alerta: solo Administrador
@router.delete("/alertas/{alerta_id}")
def desactivar_alerta(
    alerta_id: str,
    usuario: dict = Depends(requiere_rol("Administrador"))
):
    resultado = db.alertas.update_one(
        {
            "_id": validar_id(alerta_id),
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
            detail="Alerta no encontrada"
        )

    return {"mensaje": "Alerta desactivada correctamente"}

def crear_alerta_automatica(
    empresa_id: str,
    regla: str,
    origen_id: str,
    titulo: str,
    descripcion: str,
    prioridad: str
):
    # No repetir una alerta que ya se generó para el mismo origen
    existe = db.alertas.find_one({
        "empresa_id": empresa_id,
        "regla": regla,
        "origen_id": origen_id,
        "estado_registro": True
    })

    if existe:
        return False

    db.alertas.insert_one({
        "titulo": titulo,
        "descripcion": descripcion,
        "prioridad": prioridad,
        "estado": "Activa",
        "origen": "Automática",
        "regla": regla,
        "origen_id": origen_id,
        "empresa_id": empresa_id,
        "creado_por": "sistema",
        "estado_registro": True,
        "fecha_creacion": datetime.now(timezone.utc)
    })

    return True


# Generar alertas automáticas: solo Administrador
@router.post("/alertas/generar")
def generar_alertas(
    usuario: dict = Depends(requiere_rol("Administrador"))
):
    empresa_id = usuario["empresa_id"]
    hoy = date.today().isoformat()
    creadas = 0

    # Regla 1: auditorías vencidas que no están cerradas
    auditorias_vencidas = db.auditorias.find({
        "empresa_id": empresa_id,
        "estado_registro": True,
        "estado": {"$ne": "Cerrada"},
        "fecha": {"$lt": hoy}
    })

    for auditoria in auditorias_vencidas:
        if crear_alerta_automatica(
            empresa_id,
            "auditoria_vencida",
            str(auditoria["_id"]),
            "Auditoría vencida: " + auditoria["nombre"],
            "La auditoría estaba prevista para el "
            + auditoria["fecha"] + " y no se ha cerrado.",
            "Alta"
        ):
            creadas += 1

    # Regla 2: actividades vencidas que no están completadas
    actividades_vencidas = db.actividades.find({
        "empresa_id": empresa_id,
        "estado_registro": True,
        "estado": {"$ne": "Completada"},
        "fecha_fin": {"$lt": hoy}
    })

    for actividad in actividades_vencidas:
        if crear_alerta_automatica(
            empresa_id,
            "actividad_vencida",
            str(actividad["_id"]),
            "Actividad vencida: " + actividad["nombre"],
            "La actividad debía terminar el "
            + actividad["fecha_fin"] + " y no está completada.",
            "Media"
        ):
            creadas += 1

    return {
        "mensaje": "Se generaron " + str(creadas) + " alertas nuevas",
        "alertas_creadas": creadas
    }