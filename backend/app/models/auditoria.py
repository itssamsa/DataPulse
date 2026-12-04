from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class Auditoria(BaseModel):
    nombre: str = Field(min_length=3, max_length=100)
    responsable: str = Field(min_length=2, max_length=100)
    fecha: date
    estado: Literal["Activa", "Cerrada", "Pendiente"] = "Pendiente"