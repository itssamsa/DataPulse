
from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone

from app.database import db
from app.models.actividad import Actividad
from app.utils.security import obtener_usuario_actual, requiere_rol
from bson import ObjectId


router = APIRouter()

# Registrar actividad
@router.post("/actividades")
def crear_actividad(
    actividad: Actividad,
    usuario: dict = Depends(
        requiere_rol("Administrador", "Analista")
    )
):
    nueva_actividad = actividad.model_dump(mode="json")

    nueva_actividad["empresa_id"] = usuario["empresa_id"]
    nueva_actividad["creado_por"] = usuario["cedula"]
    nueva_actividad["estado_registro"] = True
    nueva_actividad["fecha_creacion"] = datetime.now(timezone.utc)
    

    resultado = db.actividades.insert_one(nueva_actividad)

    return {
        "mensaje": "Actividad creada correctamente",
        "id": str(resultado.inserted_id)
    }


# Listar actividades de la empresa
@router.get("/actividades")
def listar_actividades(
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    actividades = list(
    db.actividades.find(
        {
            "empresa_id": empresa_id,
            "estado_registro": True
        },
        {"empresa_id": 0}
    ).sort("fecha_creacion", -1)
)

    for actividad in actividades:
        actividad["id"] = str(actividad["_id"])
        del actividad["_id"]

        actividad["fecha_creacion"] = actividad[
            "fecha_creacion"
        ].isoformat()

    return actividades

# Consultar una actividad por su ID
@router.get("/actividades/{actividad_id}")
def obtener_actividad(
    actividad_id: str,
    usuario: dict = Depends(obtener_usuario_actual)
):
    if not ObjectId.is_valid(actividad_id):
        raise HTTPException(
            status_code=400,
            detail="ID de actividad inválido"
        )

    actividad = db.actividades.find_one({
        "_id": ObjectId(actividad_id),
        "empresa_id": usuario["empresa_id"]
    })

    if not actividad:
        raise HTTPException(
            status_code=404,
            detail="Actividad no encontrada"
        )

    actividad["id"] = str(actividad["_id"])
    del actividad["_id"]
    del actividad["empresa_id"]
    actividad["fecha_creacion"] = actividad[
        "fecha_creacion"
    ].isoformat()

    return actividad

# Actualizar actividad
@router.put("/actividades/{actividad_id}")
def actualizar_actividad(
    actividad_id: str,
    actividad: Actividad,
    usuario: dict = Depends(
        requiere_rol("Administrador", "Analista")
    )
):
    if not ObjectId.is_valid(actividad_id):
        raise HTTPException(
            status_code=400,
            detail="ID de actividad inválido"
        )

    filtro = {
        "_id": ObjectId(actividad_id),
        "empresa_id": usuario["empresa_id"]
    }

    existe = db.actividades.find_one(filtro)

    if not existe:
        raise HTTPException(
            status_code=404,
            detail="Actividad no encontrada"
        )

    datos_actualizados = actividad.model_dump(mode="json")

    db.actividades.update_one(
        filtro,
        {"$set": datos_actualizados}
    )

    return {
        "mensaje": "Actividad actualizada correctamente"
    }

# Desactivar actividad
@router.delete("/actividades/{actividad_id}")
def desactivar_actividad(
    actividad_id: str,
    usuario: dict = Depends(
        requiere_rol("Administrador")
    )
):
    if not ObjectId.is_valid(actividad_id):
        raise HTTPException(
            status_code=400,
            detail="ID de actividad inválido"
        )

    filtro = {
        "_id": ObjectId(actividad_id),
        "empresa_id": usuario["empresa_id"],
        "estado_registro": True
    }

    resultado = db.actividades.update_one(
        filtro,
        {"$set": {"estado_registro": False}}
    )

    if resultado.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Actividad no encontrada o ya desactivada"
        )

    return {
        "mensaje": "Actividad desactivada correctamente"
    }
