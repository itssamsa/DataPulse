from typing import Literal

from pydantic import BaseModel, Field


class Alerta(BaseModel):
    titulo: str = Field(min_length=3, max_length=100)
    descripcion: str = Field(min_length=3, max_length=500)
    prioridad: Literal["Alta", "Media", "Baja"]


class EstadoAlerta(BaseModel):
    estado: Literal["Activa", "En revisión", "Resuelta"]