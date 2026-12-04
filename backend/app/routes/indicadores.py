from datetime import date

from fastapi import APIRouter, Depends

from app.database import db
from app.utils.security import obtener_usuario_actual

router = APIRouter()


def porcentaje(parte: int, total: int):
    if total == 0:
        return 0
    return round(parte / total * 100, 2)


# Indicadores de control de la empresa: todos los roles
@router.get("/indicadores")
def obtener_indicadores(
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]
    hoy = date.today().isoformat()

    # Auditorías
    filtro_auditorias = {
        "empresa_id": empresa_id,
        "estado_registro": True
    }

    total_auditorias = db.auditorias.count_documents(filtro_auditorias)

    auditorias_activas = db.auditorias.count_documents({
        **filtro_auditorias,
        "estado": "Activa"
    })

    auditorias_cerradas = db.auditorias.count_documents({
        **filtro_auditorias,
        "estado": "Cerrada"
    })

    auditorias_pendientes = db.auditorias.count_documents({
        **filtro_auditorias,
        "estado": "Pendiente"
    })

    auditorias_vencidas = db.auditorias.count_documents({
        **filtro_auditorias,
        "estado": {"$ne": "Cerrada"},
        "fecha": {"$lt": hoy}
    })

    # Alertas
    filtro_alertas = {
        "empresa_id": empresa_id,
        "estado_registro": True
    }

    alertas_activas = db.alertas.count_documents({
        **filtro_alertas,
        "estado": "Activa"
    })

    alertas_en_revision = db.alertas.count_documents({
        **filtro_alertas,
        "estado": "En revisión"
    })

    alertas_resueltas = db.alertas.count_documents({
        **filtro_alertas,
        "estado": "Resuelta"
    })

    alertas_alta_prioridad = db.alertas.count_documents({
        **filtro_alertas,
        "prioridad": "Alta",
        "estado": {"$ne": "Resuelta"}
    })

    # Actividades (módulo de Sara)
    filtro_actividades = {
        "empresa_id": empresa_id,
        "estado_registro": True
    }

    total_actividades = db.actividades.count_documents(filtro_actividades)

    actividades_completadas = db.actividades.count_documents({
        **filtro_actividades,
        "estado": "Completada"
    })

    return {
        "auditorias": {
            "total": total_auditorias,
            "activas": auditorias_activas,
            "cerradas": auditorias_cerradas,
            "pendientes": auditorias_pendientes,
            "vencidas": auditorias_vencidas,
            "cumplimiento": porcentaje(auditorias_cerradas, total_auditorias)
        },
        "alertas": {
            "activas": alertas_activas,
            "en_revision": alertas_en_revision,
            "resueltas": alertas_resueltas,
            "alta_prioridad_abiertas": alertas_alta_prioridad
        },
        "actividades": {
            "total": total_actividades,
            "completadas": actividades_completadas,
            "cumplimiento": porcentaje(actividades_completadas, total_actividades)
        }
    }