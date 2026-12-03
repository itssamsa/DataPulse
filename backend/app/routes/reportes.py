
import os
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.database import db
from app.services.excel_service import generar_excel
from app.services.pdf_service import generar_pdf
from app.utils.security import obtener_usuario_actual, requiere_rol

router = APIRouter()


# Generar reporte de usuarios
@router.get("/reportes/usuarios")
def reporte_usuarios(
    formato: str = "excel",
    usuario: dict = Depends(
        requiere_rol("Administrador", "Analista")
    )
):
    empresa_id = usuario["empresa_id"]

    if formato not in ["excel", "pdf"]:
        raise HTTPException(
            status_code=400,
            detail="Formato no válido. Utiliza excel o pdf"
        )

    if not ObjectId.is_valid(empresa_id):
        raise HTTPException(
            status_code=400,
            detail="Identificador de empresa inválido"
        )

    empresa = db.empresas.find_one({
        "_id": ObjectId(empresa_id),
        "estado": True
    })

    if not empresa:
        raise HTTPException(
            status_code=404,
            detail="Empresa no encontrada o desactivada"
        )

    # Obtener únicamente usuarios activos de la empresa
    usuarios = list(
        db.usuarios.find(
            {
                "empresa_id": empresa_id,
                "estado": True
            },
            {
                "_id": 0,
                "password": 0
            }
        )
    )

    # Crear nombre único para el archivo
    fecha = datetime.now(timezone.utc)

    marca_tiempo = fecha.strftime("%Y%m%d_%H%M%S_%f")

    nombre_archivo = (
        f"reporte_usuarios_{empresa_id}_{marca_tiempo}.{formato}"
    )

    # Generar archivo
    if formato == "excel":
        archivo = generar_excel(
            usuarios,
            empresa_id,
            nombre_archivo
        )
    else:
        archivo = generar_pdf(
            usuarios,
            empresa_id,
            nombre_archivo
        )

    # Registrar generación en MongoDB
    db.historial_reportes.insert_one({
        "empresa_id": empresa_id,
        "usuario_cedula": usuario["cedula"],
        "usuario_nombre": usuario["nombre"],
        "formato": formato,
        "fecha_generacion": fecha,
        "nombre_archivo": nombre_archivo,
        "ruta_archivo": archivo
    })

    return FileResponse(
        path=archivo,
        filename=nombre_archivo
    )


# Consultar historial de reportes
@router.get("/reportes/historial")
def consultar_historial(
    usuario: dict = Depends(obtener_usuario_actual)
):
    empresa_id = usuario["empresa_id"]

    historial = db.historial_reportes.find(
        {"empresa_id": empresa_id},
        {"ruta_archivo": 0}
    ).sort("fecha_generacion", -1)

    resultados = []

    for reporte in historial:
        resultados.append({
            "id": str(reporte["_id"]),
            "empresa_id": reporte["empresa_id"],
            "usuario_cedula": reporte["usuario_cedula"],
            "usuario_nombre": reporte["usuario_nombre"],
            "formato": reporte["formato"],
            "fecha_generacion": reporte["fecha_generacion"],
            "nombre_archivo": reporte["nombre_archivo"]
        })

    return resultados


# Descargar un reporte del historial
@router.get("/reportes/historial/{reporte_id}/descargar")
def descargar_reporte(
    reporte_id: str,
    usuario: dict = Depends(obtener_usuario_actual)
):
    if not ObjectId.is_valid(reporte_id):
        raise HTTPException(
            status_code=400,
            detail="Identificador de reporte inválido"
        )

    reporte = db.historial_reportes.find_one({
        "_id": ObjectId(reporte_id),
        "empresa_id": usuario["empresa_id"]
    })

    if not reporte:
        raise HTTPException(
            status_code=404,
            detail="Reporte no encontrado"
        )

    archivo = reporte["ruta_archivo"]

    if not os.path.isfile(archivo):
        raise HTTPException(
            status_code=404,
            detail="El archivo ya no está disponible"
        )

    return FileResponse(
        path=archivo,
        filename=reporte["nombre_archivo"]
    )
