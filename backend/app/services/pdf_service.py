
import os

from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib.units import cm
from datetime import datetime


def generar_pdf(usuarios, empresa_id, nombre_archivo):

    carpeta = "reportes_generados"
    os.makedirs(carpeta, exist_ok=True)

    archivo = os.path.join(carpeta, nombre_archivo)

    documento = SimpleDocTemplate(
        archivo,
        pagesize=landscape(letter),
        rightMargin=1.5 * cm,
        leftMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.5 * cm
    )

    estilos = getSampleStyleSheet()
    contenido = []

    contenido.append(
        Paragraph("Reporte de Usuarios DataPulse", estilos["Title"])
    )

    contenido.append(Spacer(1, 10))

    contenido.append(
        Paragraph(f"Empresa: {empresa_id}", estilos["Normal"])
    )

    contenido.append(
        Paragraph(
            f"Fecha de generación: {datetime.now().strftime('%d/%m/%Y %H:%M')}",
            estilos["Normal"]
        )
    )

    contenido.append(Spacer(1, 20))

    datos = [
        ["Cédula", "Nombre", "Correo", "Rol", "Estado"]
    ]

    for usuario in usuarios:

        estado = "Activo" if usuario.get("estado") else "Inactivo"

        datos.append([
            str(usuario.get("cedula", "")),
            str(usuario.get("nombre", "")),
            str(usuario.get("correo", "")),
            str(usuario.get("rol", "")),
            estado
        ])

    tabla = Table(
        datos,
        colWidths=[3*cm, 5*cm, 7*cm, 4*cm, 3*cm],
        repeatRows=1
    )

    tabla.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#244062")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            colors.white,
            colors.HexColor("#EAF0F6")
        ]),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 8)
    ]))

    contenido.append(tabla)

    documento.build(contenido)

    return archivo
