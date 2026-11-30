import json, sys, html
d = json.load(open(sys.argv[1])); salida = sys.argv[2]

GRUPOS = [
  ("Administración SaaS", "#1c3829", ["Plan", "Empresa", "Suscripcion"]),
  ("Usuarios y roles", "#2f5d46", ["Rol", "Usuario"]),
  ("Productores, fincas y cultivos", "#4a7c3a", ["Productor", "Tecnico", "Finca", "TipoCultivo", "Cultivo"]),
  ("Solicitudes y visitas", "#8a6d1f", ["Solicitud", "SolicitudCultivo", "Visita", "ReprogramacionVisita", "EvidenciaVisita"]),
  ("Calidad", "#3d6b7a", ["ParametroEvaluacion", "CategoriaCalidad", "Inspeccion", "ResultadoParametro"]),
  ("Fertilización", "#6b4f7a", ["Fertilizante", "RecomendacionFertilizacion", "AplicacionFertilizante"]),
  ("Informes y recetas", "#7a3d3d", ["Informe", "RecetaManejo"]),
  ("Inventario de insumos", "#5c5c5c", ["Insumo", "MovimientoInsumo"]),
  ("Auditoría", "#3a3a5c", ["Auditoria"]),
]
NOTAS = {
  "Plan": "Planes de suscripción con precio y límites de técnicos y productores",
  "Empresa": "Organización cliente (tenant) con su código de invitación de 12 caracteres",
  "Suscripcion": "Plan asignado a cada organización y su estado (Activa, Vencida, Suspendida, Cancelada)",
  "Rol": "SuperAdmin, AdminEmpresa, Tecnico y Productor",
  "Usuario": "Cuenta de acceso; EmpresaId es nulo solo para el SuperAdmin",
  "Productor": "Perfil del productor, vinculado a una sola organización",
  "Tecnico": "Perfil del técnico o agrónomo",
  "Finca": "Fincas de cada productor",
  "TipoCultivo": "Catálogo de tipos de cultivo de la organización",
  "Cultivo": "Cultivos o lotes de cada finca",
  "Solicitud": "Solicitud de asistencia (Pendiente, EnAtencion, Atendida, Rechazada)",
  "SolicitudCultivo": "Cultivos incluidos en una solicitud",
  "Visita": "Visita técnica (Pendiente, Confirmada, EnProceso, Completada, Cancelada) y firma de conformidad",
  "ReprogramacionVisita": "Bitácora de cambios de fecha de una visita",
  "EvidenciaVisita": "Fotos de campo con fecha y GPS, ligadas a un cultivo",
  "ParametroEvaluacion": "Parámetros de calidad por tipo de cultivo",
  "CategoriaCalidad": "Categorías de calidad de la organización",
  "Inspeccion": "Inspección de un cultivo en una visita (historial inmutable)",
  "ResultadoParametro": "Valor medido de cada parámetro en una inspección",
  "Fertilizante": "Catálogo de fertilizantes",
  "RecomendacionFertilizacion": "Lo que el técnico recomienda aplicar",
  "AplicacionFertilizante": "Lo que efectivamente se aplicó",
  "Informe": "Un informe técnico por visita",
  "RecetaManejo": "Receta o plan de manejo y su seguimiento por el productor",
  "Insumo": "Inventario de insumos de la organización",
  "MovimientoInsumo": "Entradas, entregas y ajustes de inventario",
  "Auditoria": "Registro de cambios: quién, cuándo y qué cambió",
}
BORRAR = {"c": "cascade", "r": "restrict", "a": "no action", "n": "set null", "d": "set default"}

columnas = {}
for c in d["columnas"]:
    columnas.setdefault(c["tabla"], []).append(c)
pk = {(p["tabla"], p["columna"]) for p in d["pk"]}
fk = {(f["tabla"], f["columna"]): f for f in d["fk"]}
unicos = d["unicos"]
todas = [t for _, _, ts in GRUPOS for t in ts]
assert sorted(todas) == sorted(columnas), set(columnas) ^ set(todas)

# ---------- DBML ----------
L = ["// AgroCita: modelo de datos generado desde el esquema real de PostgreSQL (EF Core Code-First).",
     "// Se puede abrir en https://dbdiagram.io (Import > DBML).", "",
     'Project AgroCita {', "  database_type: 'PostgreSQL'",
     "  Note: 'SaaS B2B multiempresa. Toda tabla transaccional lleva EmpresaId para el filtro global por organización.'", "}", ""]
for _, _, ts in GRUPOS:
    for t in ts:
        L.append(f'Table "{t}" {{')
        for c in columnas[t]:
            attrs = []
            if (t, c["columna"]) in pk: attrs.append("pk")
            if c["identidad"]: attrs.append("increment")
            if not c["nulo"] and (t, c["columna"]) not in pk: attrs.append("not null")
            simples = [u for u in unicos if u["tabla"] == t and u["columnas"] == [c["columna"]]]
            if simples: attrs.append("unique")
            L.append(f'  "{c["columna"]}" {c["tipo"]}' + (f' [{", ".join(attrs)}]' if attrs else ""))
        compuestos = [u for u in unicos if u["tabla"] == t and len(u["columnas"]) > 1]
        if compuestos:
            L.append("")
            L.append("  indexes {")
            for u in compuestos:
                L.append(f'    ({", ".join(chr(34)+x+chr(34) for x in u["columnas"])}) [unique]')
            L.append("  }")
        L.append("")
        L.append(f"  Note: '{NOTAS[t]}'")
        L.append("}")
        L.append("")
for f in sorted(d["fk"], key=lambda f: (f["tabla"], f["columna"])):
    L.append(f'Ref: "{f["tabla"]}"."{f["columna"]}" > "{f["ref_tabla"]}"."{f["ref_columna"]}" [delete: {BORRAR[f["borrar"]]}]')
L.append("")
for nombre, _, ts in GRUPOS:
    L.append(f'TableGroup "{nombre}" {{')
    L += [f'  "{t}"' for t in ts]
    L.append("}")
    L.append("")
open(salida + ".dbml", "w").write("\n".join(L))

# ---------- Graphviz ----------
def esc(s): return html.escape(str(s))
D = ['digraph AgroCita {',
     '  graph [rankdir=LR, splines=true, nodesep=0.35, ranksep=1.1, pad=0.4, fontname="Helvetica", bgcolor="white",',
     '         label=<<FONT POINT-SIZE="26"><B>AgroCita · Modelo entidad-relación</B></FONT><BR/><FONT POINT-SIZE="13" COLOR="#555555">PostgreSQL · 27 tablas en 3FN · Las tablas transaccionales llevan EmpresaId → Empresa.Id (no se dibuja para no saturar el diagrama) · PK = llave primaria · FK = llave foránea · U = única</FONT>>,',
     '         labelloc=t, fontsize=14];',
     '  node [shape=plain, fontname="Helvetica"];', '  edge [color="#7a7a7a", arrowhead=crow, arrowtail=tee, dir=both, penwidth=1.1];']
for i, (nombre, color, ts) in enumerate(GRUPOS):
    D.append(f'  subgraph cluster_{i} {{ label=<<B>{esc(nombre)}</B>>; fontsize=15; fontcolor="{color}"; style="rounded,dashed"; color="{color}88";')
    for t in ts:
        filas = [f'<TR><TD BGCOLOR="{color}" COLSPAN="3" ALIGN="LEFT"><FONT COLOR="white" POINT-SIZE="14"><B>{esc(t)}</B></FONT></TD></TR>']
        for c in columnas[t]:
            marcas = []
            if (t, c["columna"]) in pk: marcas.append("PK")
            if (t, c["columna"]) in fk: marcas.append("FK")
            if any(u["tabla"] == t and c["columna"] in u["columnas"] for u in unicos): marcas.append("U")
            nombre_col = f'<B>{esc(c["columna"])}</B>' if (t, c["columna"]) in pk else esc(c["columna"])
            tipo = esc(c["tipo"]) + ("" if not c["nulo"] else " ?")
            filas.append(f'<TR><TD ALIGN="LEFT" PORT="i_{esc(c["columna"])}">{nombre_col}</TD><TD ALIGN="LEFT"><FONT COLOR="#666666">{tipo}</FONT></TD><TD ALIGN="LEFT" PORT="o_{esc(c["columna"])}"><FONT COLOR="{color}" POINT-SIZE="10">{" ".join(marcas) or "&#160;"}</FONT></TD></TR>')
        D.append(f'    "{t}" [label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="4" COLOR="{color}">{"".join(filas)}</TABLE>>];')
    D.append("  }")
for f in d["fk"]:
    if f["columna"] == "EmpresaId" and f["tabla"] not in ("Usuario", "Suscripcion"):
        continue
    D.append(f'  "{f["tabla"]}":"o_{f["columna"]}":e -> "{f["ref_tabla"]}":"i_{f["ref_columna"]}":w;')
D.append("}")
open(salida + ".dot", "w").write("\n".join(D))
print("ok", len(d["fk"]), "relaciones")
