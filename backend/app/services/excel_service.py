
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter


def generar_excel(usuarios, empresa_id, nombre_archivo):

    carpeta = "reportes_generados"
    os.makedirs(carpeta, exist_ok=True)

    archivo = os.path.join(carpeta, nombre_archivo)

    libro = Workbook()
    hoja = libro.active
    hoja.title = "Usuarios"

    encabezados = [
        "Cedula",
        "Nombre",
        "Correo",
        "Rol",
        "Estado",
        "Empresa"
    ]

    hoja.append(encabezados)

    # Formato de encabezados
    for celda in hoja[1]:
        celda.font = Font(bold=True, color="FFFFFF")
        celda.fill = PatternFill(
            start_color="244062",
            end_color="244062",
            fill_type="solid"
        )
        celda.alignment = Alignment(horizontal="center")

    # Agregar usuarios
    for usuario in usuarios:

        estado = "Activo" if usuario.get("estado") else "Inactivo"

        hoja.append([
            usuario.get("cedula"),
            usuario.get("nombre"),
            usuario.get("correo"),
            usuario.get("rol"),
            estado,
            usuario.get("empresa_id")
        ])

    # Ajustar ancho de columnas
    for columna in hoja.columns:
        max_length = max(
            len(str(celda.value or "")) for celda in columna
        )
        letra = get_column_letter(columna[0].column)
        hoja.column_dimensions[letra].width = max_length + 3

    hoja.freeze_panes = "A2"

    libro.save(archivo)

    return archivo
