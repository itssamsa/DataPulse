
from fastapi import APIRouter, Depends
from app.database import db
from app.utils.security import obtener_usuario_actual
from datetime import date, datetime, time, timedelta, timezone
from fastapi import Query
from collections import defaultdict

router = APIRouter()


@router.get("/analisis/resumen")
def obtener_resumen(
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    # Usuarios activos
    usuarios_activos = db.usuarios.count_documents({
        "empresa_id": empresa_id,
        "estado": True
    })

    # Actividades activas de la empresa
    filtro = {
        "empresa_id": empresa_id,
        "estado_registro": True
    }

    pendientes = db.actividades.count_documents({
        **filtro,
        "estado": "Pendiente"
    })

    en_progreso = db.actividades.count_documents({
        **filtro,
        "estado": "En progreso"
    })

    completadas = db.actividades.count_documents({
        **filtro,
        "estado": "Completada"
    })

    total_actividades = pendientes + en_progreso + completadas

    # Calcular cumplimiento
    if total_actividades > 0:
        cumplimiento = round(
            (completadas / total_actividades) * 100, 2
        )
    else:
        cumplimiento = 0

    return {
        "usuarios_activos": usuarios_activos,
        "actividades_pendientes": pendientes,
        "actividades_en_progreso": en_progreso,
        "actividades_completadas": completadas,
        "total_actividades": total_actividades,
        "nivel_cumplimiento": cumplimiento
    }

@router.get("/analisis/actividades")
def analizar_actividades(usuario: dict = Depends(obtener_usuario_actual)):
    empresa_id = usuario["empresa_id"]

    actividades = list(db.actividades.find({
        "empresa_id": empresa_id,
        "estado_registro": True
    }, {
        "_id": 0,
        "estado": 1,
        "area": 1
    }))

    por_estado = {
        "Pendiente": 0,
        "En progreso": 0,
        "Completada": 0
    }

    por_area = {}

    for actividad in actividades:
        estado = actividad["estado"]
        area = actividad["area"]

        if estado in por_estado:
            por_estado[estado] += 1

        por_area[area] = por_area.get(area, 0) + 1

    return {
        "actividades_por_estado": por_estado,
        "actividades_por_area": por_area
    }

@router.get("/analisis/filtrar")
def filtrar_actividades(
    fecha_inicio: date | None = None,
    fecha_fin: date | None = None,
    area: str | None = None,
    estado: str | None = None,
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    filtro = {
        "empresa_id": empresa_id,
        "estado_registro": True
    }

    if fecha_inicio and fecha_fin and fecha_inicio > fecha_fin:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=400,
            detail="La fecha inicial no puede ser posterior a la fecha final"
        )

    if fecha_inicio or fecha_fin:
        filtro["fecha_inicio"] = {}

        if fecha_inicio:
            filtro["fecha_inicio"]["$gte"] = fecha_inicio.isoformat()

        if fecha_fin:
            filtro["fecha_inicio"]["$lte"] = fecha_fin.isoformat()
    if area:
        filtro["area"] = {
            "$regex": area,
            "$options": "i"
        }

    if estado:
        estados_validos = ["Pendiente", "En progreso", "Completada"]

        if estado not in estados_validos:
            from fastapi import HTTPException
            raise HTTPException(
                status_code=400,
                detail="Estado no válido"
            )

        filtro["estado"] = estado

    actividades = list(
        db.actividades.find(filtro, {"empresa_id": 0})
        .sort("fecha_creacion", -1)
    )

    for actividad in actividades:
        actividad["id"] = str(actividad["_id"])
        del actividad["_id"]
        actividad["fecha_creacion"] = actividad["fecha_creacion"].isoformat()

    return {
        "total": len(actividades),
        "actividades": 
        actividades
    }

@router.get("/analisis/tendencias")
def obtener_tendencias(
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    actividades = list(db.actividades.find(
        {
            "empresa_id": empresa_id,
            "estado_registro": True
        },
        {
            "_id": 0,
            "fecha_inicio": 1,
            "estado": 1
        }
    ))

    tendencias = defaultdict(lambda: {
        "creadas": 0,
        "pendientes": 0,
        "en_progreso": 0,
        "completadas": 0
    })

    for actividad in actividades:
        fecha = actividad["fecha_inicio"]
        estado = actividad["estado"]

        tendencias[fecha]["creadas"] += 1

        if estado == "Pendiente":
            tendencias[fecha]["pendientes"] += 1
        elif estado == "En progreso":
            tendencias[fecha]["en_progreso"] += 1
        elif estado == "Completada":
            tendencias[fecha]["completadas"] += 1

    resultado = [
        {
            "fecha": fecha,
            **datos
        }
        for fecha, datos in sorted(tendencias.items())
    ]

    return {
        "tendencias": resultado
    }