from fastapi import FastAPI
from app.routes.usuarios import router as usuarios_router
from app.routes.metricas import router as metricas_router
from app.routes.reportes import router as reportes_router
from app.routes.empresas import router as empresas_router
from app.routes.actividades import router as actividades_router
from app.routes.analisis import router as analisis_router
from app.routes.auditorias import router as auditorias_router
from app.routes.alertas import router as alertas_router
from app.routes.indicadores import router as indicadores_router
from app.routes import documentos
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="DataPulse API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:4200",
        "http://127.0.0.1:4200",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(usuarios_router)
app.include_router(metricas_router)
app.include_router(reportes_router)
app.include_router(empresas_router)
app.include_router(actividades_router)
app.include_router(analisis_router)
app.include_router(auditorias_router)
app.include_router(alertas_router)
app.include_router(indicadores_router)
app.include_router(documentos.router)