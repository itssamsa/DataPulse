"""
Siembra inicial: crea una empresa y usuarios de prueba (uno por rol).
Se puede ejecutar varias veces sin duplicar datos.

Uso:  docker compose exec backend python -m app.seed
"""
import os

from app.database import db
from app.utils.security import hash_password

EMPRESA_NOMBRE = os.getenv("SEED_EMPRESA_NOMBRE", "DataPulse Demo")
EMPRESA_NIT = os.getenv("SEED_EMPRESA_NIT", "900000001")
PASSWORD = os.getenv("SEED_PASSWORD", "Admin12345")

USUARIOS = [
    {"cedula": "1000000001", "nombre": "Administrador", "correo": "admin@datapulse.com", "rol": "Administrador"},
    {"cedula": "1000000002", "nombre": "Analista", "correo": "analista@datapulse.com", "rol": "Analista"},
    {"cedula": "1000000003", "nombre": "Usuario General", "correo": "usuario@datapulse.com", "rol": "Usuario general"},
]


def asegurar_empresa() -> str:
    empresa = db.empresas.find_one({"nit": EMPRESA_NIT})
    if empresa:
        if not empresa.get("estado"):
            db.empresas.update_one({"_id": empresa["_id"]}, {"$set": {"estado": True}})
        return str(empresa["_id"])

    resultado = db.empresas.insert_one({
        "nombre": EMPRESA_NOMBRE,
        "nit": EMPRESA_NIT,
        "estado": True,
    })
    return str(resultado.inserted_id)


def asegurar_usuarios(empresa_id: str) -> list[str]:
    resumen = []
    for u in USUARIOS:
        existe = db.usuarios.find_one({"cedula": u["cedula"], "empresa_id": empresa_id})
        if existe:
            resumen.append(f"  (ya existía) {u['rol']:<16} {u['correo']}")
            continue

        db.usuarios.insert_one({
            **u,
            "password": hash_password(PASSWORD),
            "empresa_id": empresa_id,
            "estado": True,
        })
        resumen.append(f"  (creado)     {u['rol']:<16} {u['correo']}")
    return resumen


if __name__ == "__main__":
    empresa_id = asegurar_empresa()
    resumen = asegurar_usuarios(empresa_id)

    print("\n=== Siembra completada ===")
    print(f"Empresa:     {EMPRESA_NOMBRE} (NIT {EMPRESA_NIT})")
    print(f"empresa_id:  {empresa_id}   <-- el login lo pide")
    print(f"Contraseña:  {PASSWORD}")
    print("Usuarios:")
    print("\n".join(resumen))
    print()