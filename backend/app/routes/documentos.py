import os
import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.database import db
from app.utils.security import obtener_usuario_actual, requiere_rol

router = APIRouter()

EstadoDocumento = Literal["Activo", "En revisión", "Archivado"]
Carpeta = Literal[
    "General", "Contratos", "Afiliaciones", "Finanzas", "Proyectos", "Fotos"
]

# backend/uploads/documentos
CARPETA_UPLOADS = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "uploads",
    "documentos",
)
TAMANO_MAXIMO = 10 * 1024 * 1024  # 10 MB
EXTENSIONES_PERMITIDAS = {
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
    ".txt", ".csv", ".png", ".jpg", ".jpeg",
}


class Documento(BaseModel):
    nombre: str = Field(min_length=3, max_length=150)
    area: str = Field(min_length=2, max_length=50)
    carpeta: Carpeta = "General"
    estado: EstadoDocumento = "Activo"
    descripcion: Optional[str] = Field(default="", max_length=500)


def _serializar(d: dict) -> dict:
    return {
        "id": str(d["_id"]),
        "codigo": d["codigo"],
        "nombre": d["nombre"],
        "area": d["area"],
        "carpeta": d["carpeta"],
        "estado": d["estado"],
        "descripcion": d.get("descripcion", ""),
        "creado_por": d["creado_por"],
        "creado_por_nombre": d.get("creado_por_nombre", ""),
        "fecha_creacion": d["fecha_creacion"],
        "archivo_nombre": d.get("archivo_nombre"),
        "archivo_tamano": d.get("archivo_tamano", 0),
    }


def _validar_id(documento_id: str):
    if not ObjectId.is_valid(documento_id):
        raise HTTPException(status_code=400, detail="Identificador de documento inválido")


def _buscar_documento(documento_id: str, empresa_id: str) -> dict:
    _validar_id(documento_id)
    documento = db.documentos.find_one({
        "_id": ObjectId(documento_id),
        "empresa_id": empresa_id,
        "estado_registro": True,
    })
    if not documento:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
    return documento


@router.post("/documentos")
def crear_documento(
    datos: Documento,
    usuario: dict = Depends(requiere_rol("Administrador", "Analista")),
):
    empresa_id = usuario["empresa_id"]

    # Se cuenta incluyendo los desactivados para que el código nunca se repita
    consecutivo = db.documentos.count_documents({"empresa_id": empresa_id}) + 1
    codigo = f"{consecutivo:03d}"

    documento = {
        **datos.model_dump(),
        "codigo": codigo,
        "empresa_id": empresa_id,
        "creado_por": usuario["cedula"],
        "creado_por_nombre": usuario["nombre"],
        "fecha_creacion": datetime.now(timezone.utc),
        "estado_registro": True,
    }
    resultado = db.documentos.insert_one(documento)
    return {"mensaje": "Documento registrado", "id": str(resultado.inserted_id), "codigo": codigo}


# Importante: esta ruta va ANTES de /documentos/{documento_id}
@router.get("/documentos/indicadores")
def indicadores_documentos(usuario: dict = Depends(obtener_usuario_actual)):
    base = {"empresa_id": usuario["empresa_id"], "estado_registro": True}
    return {
        "total": db.documentos.count_documents(base),
        "activos": db.documentos.count_documents({**base, "estado": "Activo"}),
        "en_revision": db.documentos.count_documents({**base, "estado": "En revisión"}),
        "archivados": db.documentos.count_documents({**base, "estado": "Archivado"}),
    }


@router.get("/documentos")
def listar_documentos(usuario: dict = Depends(obtener_usuario_actual)):
    cursor = db.documentos.find(
        {"empresa_id": usuario["empresa_id"], "estado_registro": True}
    ).sort("fecha_creacion", -1)
    return [_serializar(d) for d in cursor]


@router.put("/documentos/{documento_id}")
def actualizar_documento(
    documento_id: str,
    datos: Documento,
    usuario: dict = Depends(requiere_rol("Administrador", "Analista")),
):
    _buscar_documento(documento_id, usuario["empresa_id"])
    db.documentos.update_one(
        {"_id": ObjectId(documento_id)},
        {"$set": datos.model_dump()},
    )
    return {"mensaje": "Documento actualizado"}


@router.delete("/documentos/{documento_id}")
def desactivar_documento(
    documento_id: str,
    usuario: dict = Depends(requiere_rol("Administrador")),
):
    _buscar_documento(documento_id, usuario["empresa_id"])
    db.documentos.update_one(
        {"_id": ObjectId(documento_id)},
        {"$set": {"estado_registro": False}},
    )
    return {"mensaje": "Documento desactivado"}


# Subir (o reemplazar) el archivo de un documento
@router.post("/documentos/{documento_id}/archivo")
def subir_archivo(
    documento_id: str,
    archivo: UploadFile = File(...),
    usuario: dict = Depends(requiere_rol("Administrador", "Analista")),
):
    documento = _buscar_documento(documento_id, usuario["empresa_id"])

    nombre_original = os.path.basename(archivo.filename or "")
    extension = os.path.splitext(nombre_original)[1].lower()
    if extension not in EXTENSIONES_PERMITIDAS:
        raise HTTPException(status_code=400, detail="Tipo de archivo no permitido")

    carpeta = os.path.join(CARPETA_UPLOADS, usuario["empresa_id"])
    os.makedirs(carpeta, exist_ok=True)
    ruta = os.path.join(carpeta, f"{uuid.uuid4().hex}{extension}")

    tamano = 0
    excede = False
    with open(ruta, "wb") as destino:
        while True:
            bloque = archivo.file.read(1024 * 1024)
            if not bloque:
                break
            tamano += len(bloque)
            if tamano > TAMANO_MAXIMO:
                excede = True
                break
            destino.write(bloque)

    if excede:
        os.remove(ruta)
        raise HTTPException(status_code=400, detail="El archivo supera el máximo de 10 MB")

    # Si ya tenía un archivo, se elimina el anterior
    ruta_anterior = documento.get("archivo_ruta")
    if ruta_anterior and os.path.isfile(ruta_anterior):
        os.remove(ruta_anterior)

    db.documentos.update_one(
        {"_id": ObjectId(documento_id)},
        {"$set": {
            "archivo_nombre": nombre_original,
            "archivo_ruta": ruta,
            "archivo_tamano": tamano,
        }},
    )
    return {"mensaje": "Archivo cargado correctamente", "archivo_nombre": nombre_original}


# Descargar el archivo de un documento
@router.get("/documentos/{documento_id}/archivo")
def descargar_archivo(
    documento_id: str,
    usuario: dict = Depends(obtener_usuario_actual),
):
    documento = _buscar_documento(documento_id, usuario["empresa_id"])

    ruta = documento.get("archivo_ruta")
    if not ruta or not os.path.isfile(ruta):
        raise HTTPException(status_code=404, detail="Este documento no tiene archivo disponible")

    return FileResponse(path=ruta, filename=documento["archivo_nombre"])