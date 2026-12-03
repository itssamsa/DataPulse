
from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class Actividad(BaseModel):
    nombre: str = Field(min_length=3, max_length=100)
    descripcion: str = Field(default="", max_length=500)
    area: str = Field(min_length=2, max_length=100)

    estado: Literal[
        "Pendiente",
        "En progreso",
        "Completada"
    ] = "Pendiente"

    fecha_inicio: date
    fecha_fin: date | None = None
