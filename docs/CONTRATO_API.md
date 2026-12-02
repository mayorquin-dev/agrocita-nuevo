# AgroCita · Contrato de la API

Contrato completo de la API REST que comparten el backend (.NET) y el frontend (React).
Incluye los 62 endpoints del contrato original (sección 12 de `backend-dotnet/doc/AgroCita_completo_final.docx`)
y los 29 que se agregaron después: evidencias, recetas, cierre con firma, informe PDF, inventario,
indicadores, trazabilidad, auditoría, búsqueda, logo y salud.

Las rutas y los roles se comprobaron contra los controladores de `backend-dotnet/src/AgroCita.API/Controllers`.

## Convenciones

- URL base `/api`. JSON con nombres en camelCase y fechas en ISO 8601 (las fechas con hora van en UTC).
- Autenticación con `Authorization: Bearer <token>`. El token lleva `usuarioId`, `email`, `rol` y `empresaId`.
- El `empresaId` nunca viaja en la URL ni en el cuerpo: el backend lo toma del token. Un registro de otra organización responde 404, como si no existiera.
- Validación con FluentValidation; los errores salen con formato ProblemDetails desde un middleware global.
- Los listados largos aceptan `?pagina=1&tamano=20` y devuelven `Paginado<T>` = `{ items, total, pagina, tamano }`.
- "Dueño" significa que el registro le pertenece al productor que hace la petición; "asignado", que la visita es del técnico que la hace.
- Archivos: las fotos y el logo se suben como `multipart/form-data`; el PDF, el Excel y las imágenes se descargan como archivo.
- Documentación interactiva: OpenAPI con **Scalar** en `/scalar` (solo en desarrollo).

## Códigos de respuesta

| Código | Cuándo se usa |
|---|---|
| 200 OK | Consulta o actualización correcta |
| 201 Created | Registro creado. Incluye el encabezado Location |
| 204 No Content | Cambio aplicado sin cuerpo de respuesta |
| 400 Bad Request | Datos inválidos. Incluye la lista de errores por campo |
| 401 Unauthorized | Sin token o con token vencido |
| 403 Forbidden | El rol no tiene permiso o la suscripción de la organización no está activa |
| 404 Not Found | No existe o pertenece a otra organización |
| 409 Conflict | Choque con una regla: correo o DNI repetido, cruce de agenda, informe ya existente, límite del plan alcanzado o una visita que intenta retroceder de estado |

Ejemplo de error de validación (400):

```json
{ "title": "Datos inválidos", "status": 400, "detail": "Revise los campos marcados e intente de nuevo.",
  "errors": { "dni": ["El DNI debe tener 13 dígitos."] } }
```

## Endpoints del contrato original

### Módulo 1. Usuarios, productores, fincas y cultivos

| Método | Ruta | Rol | Entrada → Salida | HU |
|---|---|---|---|---|
| POST | /api/auth/registro-productor | Público | RegistroProductorDto → AuthResponseDto (201) | HU-01 |
| POST | /api/auth/login | Público | LoginDto → AuthResponseDto | HU-01 |
| GET | /api/auth/me | Autenticado | — → UsuarioActualDto | HU-01 |
| POST | /api/auth/cambiar-contrasena | Autenticado | CambiarContrasenaDto → 204 | HU-01 |
| GET | /api/productores/me | Productor | — → ProductorDto | HU-02 |
| PUT | /api/productores/me | Productor | ActualizarProductorDto → ProductorDto | HU-02 |
| GET | /api/fincas | Productor | — → FincaDto[] | HU-02 |
| POST | /api/fincas | Productor | FincaRequestDto → FincaDto (201) | HU-02 |
| GET | /api/fincas/{id} | Productor (dueño), AdminEmpresa, Tecnico | — → FincaDetalleDto | HU-02 |
| PUT | /api/fincas/{id} | Productor (dueño) | FincaRequestDto → FincaDto | HU-02 |
| GET | /api/fincas/{fincaId}/cultivos | Productor (dueño), AdminEmpresa, Tecnico | — → CultivoDto[] | HU-03 |
| POST | /api/fincas/{fincaId}/cultivos | Productor (dueño) | CultivoRequestDto → CultivoDto (201) | HU-03 |
| PUT | /api/cultivos/{id} | Productor (dueño) | CultivoRequestDto → CultivoDto | HU-03 |
| GET | /api/tipos-cultivo | Autenticado | — → TipoCultivoDto[] | HU-03 |
| POST | /api/tipos-cultivo | AdminEmpresa | TipoCultivoRequestDto → TipoCultivoDto (201) | HU-03 |
| GET | /api/productores | AdminEmpresa | ?buscar → Paginado<ProductorResumenDto> | HU-04 |
| GET | /api/productores/{id} | AdminEmpresa | — → ProductorDetalleDto | HU-04 |
| GET | /api/tecnicos | AdminEmpresa | — → TecnicoDto[] | HU-04 |
| POST | /api/tecnicos | AdminEmpresa | CrearTecnicoDto → TecnicoDto (201) | HU-04 |
| PUT | /api/tecnicos/{id} | AdminEmpresa | ActualizarTecnicoDto → TecnicoDto | HU-04 |
| PATCH | /api/tecnicos/{id}/estado | AdminEmpresa | CambiarEstadoUsuarioDto → 204 | HU-04 |
| GET | /api/empresa | AdminEmpresa | — → EmpresaDto | HU-04 |
| POST | /api/empresa/codigo-invitacion | AdminEmpresa | — → EmpresaDto (código nuevo) | HU-04 |

### Módulo 2. Calidad y fertilización

| Método | Ruta | Rol | Entrada → Salida | HU |
|---|---|---|---|---|
| GET | /api/tipos-cultivo/{id}/parametros | AdminEmpresa, Tecnico | — → ParametroEvaluacionDto[] | HU-05 |
| POST | /api/tipos-cultivo/{id}/parametros | AdminEmpresa | ParametroRequestDto → ParametroEvaluacionDto (201) | HU-05 |
| GET | /api/categorias-calidad | AdminEmpresa, Tecnico | — → CategoriaCalidadDto[] | HU-06 |
| POST | /api/categorias-calidad | AdminEmpresa | CategoriaRequestDto → CategoriaCalidadDto (201) | HU-06 |
| POST | /api/visitas/{visitaId}/inspecciones | Tecnico (asignado) | CrearInspeccionDto → InspeccionDto (201) | HU-05
HU-06 |
| GET | /api/inspecciones/{id} | Productor (dueño), AdminEmpresa, Tecnico | — → InspeccionDto | HU-05 |
| GET | /api/cultivos/{id}/inspecciones | Productor (dueño), AdminEmpresa, Tecnico | — → InspeccionDto[] | HU-05
HU-06 |
| GET | /api/fertilizantes | AdminEmpresa, Tecnico | — → FertilizanteDto[] | HU-07 |
| POST | /api/fertilizantes | AdminEmpresa | FertilizanteRequestDto → FertilizanteDto (201) | HU-07 |
| POST | /api/cultivos/{id}/recomendaciones | Tecnico | CrearRecomendacionDto → RecomendacionDto (201) | HU-07 |
| GET | /api/cultivos/{id}/recomendaciones | Productor (dueño), AdminEmpresa, Tecnico | — → RecomendacionDto[] | HU-07 |
| POST | /api/cultivos/{id}/aplicaciones | Tecnico | CrearAplicacionDto → AplicacionDto (201) | HU-07 |
| GET | /api/cultivos/{id}/aplicaciones | Productor (dueño), AdminEmpresa, Tecnico | — → AplicacionDto[] | HU-07 |

### Módulo 3. Solicitudes, agenda y visitas

| Método | Ruta | Rol | Entrada → Salida | HU |
|---|---|---|---|---|
| POST | /api/solicitudes | Productor | CrearSolicitudDto → SolicitudDto (201) | HU-08 |
| GET | /api/solicitudes/mias | Productor | ?estado → SolicitudDto[] | HU-08 |
| GET | /api/solicitudes | AdminEmpresa | ?estado&desde&hasta → Paginado<SolicitudDto> | HU-09 |
| GET | /api/solicitudes/{id} | Productor (dueño), AdminEmpresa | — → SolicitudDetalleDto | HU-08
HU-09 |
| PATCH | /api/solicitudes/{id}/estado | AdminEmpresa | CambiarEstadoSolicitudDto → SolicitudDto | HU-09 |
| GET | /api/tecnicos/{id}/agenda | AdminEmpresa | ?desde&hasta → VisitaAgendaDto[] | HU-09 |
| POST | /api/visitas | AdminEmpresa | CrearVisitaDto → VisitaDto (201) | HU-09 |
| PATCH | /api/visitas/{id}/estado | AdminEmpresa, Tecnico (asignado) | CambiarEstadoVisitaDto → VisitaDto | HU-09 |
| GET | /api/visitas/agenda | AdminEmpresa | ?desde&hasta&tecnicoId → VisitaAgendaDto[] | HU-10 |
| PUT | /api/visitas/{id}/reprogramar | AdminEmpresa | ReprogramarVisitaDto → VisitaDto | HU-10 |
| GET | /api/visitas/{id}/reprogramaciones | AdminEmpresa | — → ReprogramacionDto[] | HU-10 |
| GET | /api/visitas/mias | Tecnico | ?estado&desde&hasta → VisitaDto[] | HU-11 |
| GET | /api/visitas/{id} | Tecnico (asignado), AdminEmpresa, Productor (dueño) | — → VisitaDetalleDto | HU-11 |

### Módulo 4. Informes e historial

| Método | Ruta | Rol | Entrada → Salida | HU |
|---|---|---|---|---|
| POST | /api/visitas/{id}/informe | Tecnico (asignado) | CrearInformeDto → InformeDto (201) | HU-12 |
| GET | /api/visitas/{id}/informe | Tecnico, AdminEmpresa, Productor (dueño) | — → InformeDto | HU-12
HU-13 |
| GET | /api/productores/me/informes | Productor | ?fincaId → InformeResumenDto[] | HU-13 |
| GET | /api/productores/me/historial | Productor | ?fincaId&cultivoId → HistorialDto | HU-13 |
| GET | /api/historial | AdminEmpresa | ?productorId&fincaId&cultivoId → HistorialDto | HU-14 |
| GET | /api/productores/{id}/visitas | AdminEmpresa | — → VisitaDto[] | HU-14 |

### Administración SaaS

| Método | Ruta | Rol | Entrada → Salida | HU |
|---|---|---|---|---|
| GET | /api/admin/planes | SuperAdmin | — → PlanDto[] | HU-15 |
| POST | /api/admin/planes | SuperAdmin | PlanRequestDto → PlanDto (201) | HU-15 |
| PUT | /api/admin/planes/{id} | SuperAdmin | PlanRequestDto → PlanDto | HU-15 |
| GET | /api/admin/empresas | SuperAdmin | — → Paginado<EmpresaResumenDto> | HU-15 |
| POST | /api/admin/empresas | SuperAdmin | CrearEmpresaDto → EmpresaDto (201) | HU-15 |
| PUT | /api/admin/empresas/{id}/suscripcion | SuperAdmin | AsignarPlanDto → SuscripcionDto | HU-15 |
| PATCH | /api/admin/suscripciones/{id}/estado | SuperAdmin | CambiarEstadoSuscripcionDto → SuscripcionDto | HU-15 |
| GET | /api/empresa/suscripcion | AdminEmpresa | — → SuscripcionDto | HU-15 |

## Ampliaciones posteriores al MVP

Endpoints agregados con las evidencias de campo, la firma, las recetas, el inventario, los indicadores, la trazabilidad y la auditoría.

| Método | Ruta | Rol | Entrada → Salida | Función |
|---|---|---|---|---|
| POST | /api/visitas/{visitaId}/evidencias | Tecnico (asignado) | multipart: SubirEvidenciaForm → EvidenciaDto (201) | Evidencias |
| GET | /api/visitas/{visitaId}/evidencias | AdminEmpresa, Tecnico, Productor (dueño) | — → EvidenciaDto[] | Evidencias |
| GET | /api/evidencias/{id}/archivo | AdminEmpresa, Tecnico, Productor (dueño) | — → imagen (JPG, PNG o WEBP) | Evidencias |
| DELETE | /api/evidencias/{id} | Tecnico (asignado) | — → 204 | Evidencias |
| POST | /api/visitas/{visitaId}/recetas | Tecnico (asignado) | CrearRecetaDto → RecetaDto (201) | Recetas |
| GET | /api/visitas/{visitaId}/recetas | AdminEmpresa, Tecnico, Productor (dueño) | — → RecetaDto[] | Recetas |
| GET | /api/recetas?estado=&vencidas= | AdminEmpresa, Tecnico, Productor | — → RecetaDto[] | Recetas |
| PATCH | /api/recetas/{id}/seguimiento | AdminEmpresa, Tecnico, Productor (dueño) | SeguimientoRecetaDto → RecetaDto | Recetas |
| DELETE | /api/recetas/{id} | Tecnico (asignado) | — → 204 | Recetas |
| POST | /api/visitas/{id}/cerrar | Tecnico (asignado) | CerrarVisitaDto → VisitaDetalleDto | Cierre con firma |
| GET | /api/visitas/{id}/firma | AdminEmpresa, Tecnico, Productor (dueño) | — → imagen PNG | Cierre con firma |
| GET | /api/visitas/seguimientos?dias=14 | AdminEmpresa, Tecnico | — → SeguimientoVisitaDto[] | Cierre con firma |
| GET | /api/visitas/{id}/informe/pdf | AdminEmpresa, Tecnico, Productor (dueño) | — → archivo PDF | Informe PDF |
| GET | /api/insumos?soloActivos= | AdminEmpresa, Tecnico | — → InsumoDto[] | Inventario |
| POST | /api/insumos | AdminEmpresa | GuardarInsumoDto → InsumoDto (201) | Inventario |
| PUT | /api/insumos/{id} | AdminEmpresa | GuardarInsumoDto → InsumoDto | Inventario |
| POST | /api/insumos/{id}/movimientos | AdminEmpresa | MovimientoInsumoDto → MovimientoDto (201) | Inventario |
| GET | /api/insumos/movimientos?insumoId=&productorId=&tipo= | AdminEmpresa, Productor (sus entregas) | — → Paginado<MovimientoDto> | Inventario |
| GET | /api/indicadores?desde=&hasta= | AdminEmpresa | — → IndicadoresDto | Indicadores |
| GET | /api/indicadores/excel?desde=&hasta= | AdminEmpresa | — → archivo .xlsx | Indicadores |
| GET | /api/trazabilidad/cultivos/{cultivoId}?desde=&hasta= | AdminEmpresa, Productor (dueño) | — → TrazabilidadDto | Trazabilidad |
| GET | /api/trazabilidad/cultivos/{cultivoId}/excel | AdminEmpresa, Productor (dueño) | — → archivo .xlsx | Trazabilidad |
| GET | /api/auditoria?filtro= | AdminEmpresa | — → Paginado<RegistroAuditoriaDto> | Auditoría |
| GET | /api/auditoria/excel?filtro= | AdminEmpresa | — → archivo .xlsx | Auditoría |
| GET | /api/buscar?q= | AdminEmpresa, Tecnico, Productor | — → ResultadoBusquedaDto[] | Búsqueda |
| GET | /api/empresa/logo | AdminEmpresa, Tecnico, Productor | — → imagen del logo | Logo |
| POST | /api/empresa/logo | AdminEmpresa | multipart: archivo (PNG, JPG o WEBP, máx. 2 MB) → EmpresaDto | Logo |
| DELETE | /api/empresa/logo | AdminEmpresa | — → EmpresaDto | Logo |
| GET | /api/salud | Público | — → { estado, baseDeDatos } (503 si no hay conexión) | Salud |

## DTOs de entrada y validaciones

| DTO | Campos y reglas |
|---|---|
| RegistroProductorDto | codigoInvitacion (12 caracteres), nombre y apellido (requeridos, máx. 100), dni (13 dígitos), telefono (8 dígitos), email (formato válido y único), password (mín. 8, con una mayúscula y un número) |
| LoginDto | email, password (requeridos) |
| ActualizarProductorDto | nombre, apellido, telefono, direccion. El DNI y el correo no se cambian desde aquí |
| FincaRequestDto | nombre (requerido, máx. 100), departamento, municipio, direccion, areaManzanas (mayor que 0), descripcion (máx. 500) |
| CultivoRequestDto | tipoCultivoId (de la misma organización), variedad, areaManzanas (mayor que 0), fechaSiembra (no futura) |
| TipoCultivoRequestDto | nombre (requerido, único en la organización) |
| CrearTecnicoDto | nombre, apellido, email (único), telefono, especialidad, passwordTemporal (mín. 8) |
| ActualizarTecnicoDto | nombre, apellido, telefono, especialidad |
| CambiarEstadoUsuarioDto | activo (true o false) |
| ParametroRequestDto | nombre (requerido), unidad, valorMinimo, valorMaximo (mayor o igual que el mínimo) |
| CategoriaRequestDto | nombre (requerido, único en la organización), descripcion |
| CrearInspeccionDto | cultivoId (debe estar incluido en la solicitud de la visita), fecha, categoriaCalidadId, observaciones, resultados: [{ parametroId, valor }] (al menos uno, sin parámetros repetidos) |
| FertilizanteRequestDto | nombre (requerido), tipo, composicion |
| CrearRecomendacionDto | visitaId, fertilizanteId, dosis (mayor que 0), unidad, frecuencia, indicaciones (requerido), fecha |
| CrearAplicacionDto | recomendacionId (opcional), fertilizanteId, cantidad (mayor que 0), unidad, fechaAplicacion (no futura), observaciones |
| CrearSolicitudDto | fincaId (propia), cultivoIds[] (al menos uno y todos de esa finca), fechaDeseada (no pasada), motivo (requerido, máx. 500) |
| CambiarEstadoSolicitudDto | estado (Pendiente, En atención, Atendida o Rechazada), comentario (requerido al rechazar) |
| CrearVisitaDto | solicitudId, tecnicoId (activo), fechaProgramada (futura y sin cruce con otra visita del mismo técnico) |
| CambiarEstadoVisitaDto | estado (Pendiente, Confirmada, En proceso, Completada o Cancelada), motivo (requerido al cancelar) |
| ReprogramarVisitaDto | nuevaFecha (futura y sin cruce), motivo (requerido) |
| CrearInformeDto | observaciones, diagnostico y recomendaciones (requeridos). Solo si la visita está En proceso o Completada |
| PlanRequestDto | nombre (único), descripcion, precioMensual (mayor que 0), maxTecnicos, maxProductores (vacío = ilimitado), activo, funciones (opcional: `Recetas`, `Indicadores`, `Trazabilidad`, `ExportarExcel`, `LogoPropio`, `Inventario`, `Auditoria`) |
| CrearEmpresaDto | nombre, rtn (14 dígitos, único), email, telefono, direccion, planId, admin: { nombre, email, password } |
| AsignarPlanDto | planId, fechaInicio, fechaFin (opcional, posterior al inicio) |
| CambiarEstadoSuscripcionDto | estado (Activa, Vencida, Suspendida o Cancelada) |
| SubirEvidenciaForm | multipart/form-data: archivo (JPG, PNG o WEBP, máximo 10 MB, requerido), cultivoId (requerido y de la visita), descripcion (máx. 250), latitud y longitud (juntas, rangos válidos), precisionMetros (≥ 0), fechaCaptura (no futura). Solo con la visita En proceso |
| CrearRecetaDto | cultivoId, producto (máx. 120), tipoProducto (Fertilizante, Fungicida, Insecticida, Herbicida, Nematicida, Bioinsumo u Otro), dosis (> 0), unidad (máx. 30), fechaAplicacion (requeridos; fecha entre hoy y un año); metodoAplicacion (máx. 100), indicaciones, insumoId (opcionales). Solo con la visita En proceso |
| SeguimientoRecetaDto | estado (Aplicada o NoAplicada, requerido); fechaAplicacionReal (requerida si se aplicó, no futura); comentario (requerido si no se aplicó, máx. 500) |
| CerrarVisitaDto | firmaPng (data:image/png;base64, requerida), firmadoPor (requerido, máx. 150); latitud, longitud (opcionales, válidas); diasSeguimiento (1 a 365, opcional). Exige el informe entregado y la visita En proceso |
| GuardarInsumoDto | nombre (máx. 120), tipo, unidad (máx. 30) (requeridos); presentacion (máx. 80), stockMinimo (≥ 0), activo (opcionales) |
| MovimientoInsumoDto | tipo (Entrada, Entrega o Ajuste) y cantidad (requeridos; ≠ 0, positiva salvo en ajustes); productorId (requerido en entregas), recetaId (opcional), nota (requerida en ajustes, máx. 300), fecha (no futura) |

## DTOs de salida

| DTO | Campos |
|---|---|
| AuthResponseDto | token, expiraEn, usuario: UsuarioActualDto |
| CambiarContrasenaDto | passwordActual (debe coincidir con la actual), passwordNueva (mínimo 8 caracteres, una mayúscula y un número, distinta de la actual) |
| UsuarioActualDto | id, nombre, email, rol, empresaId, empresaNombre, plan, funciones (nombres de las funciones del plan; `null` para el SuperAdmin) |
| ProductorDto | id, nombre, apellido, dni, telefono, direccion, email |
| ProductorResumenDto | id, nombreCompleto, dni, telefono, cantidadFincas |
| ProductorDetalleDto | datos de ProductorDto + fincas: FincaDto[] |
| FincaDto | id, nombre, departamento, municipio, direccion, areaManzanas, descripcion, cantidadCultivos |
| FincaDetalleDto | datos de FincaDto + productor { id, nombre } + cultivos: CultivoDto[] |
| CultivoDto | id, fincaId, tipoCultivo, variedad, areaManzanas, fechaSiembra |
| TipoCultivoDto | id, nombre |
| TecnicoDto | id, nombre, apellido, email, telefono, especialidad, activo |
| EmpresaDto | id, nombre, rtn, email, telefono, direccion, codigoInvitacion, activa, tieneLogo |
| ParametroEvaluacionDto | id, tipoCultivoId, nombre, unidad, valorMinimo, valorMaximo |
| CategoriaCalidadDto | id, nombre, descripcion |
| InspeccionDto | id, visitaId, cultivo, tecnico, fecha, categoriaCalidad, observaciones, resultados: [{ parametro, unidad, valor }] |
| FertilizanteDto | id, nombre, tipo, composicion |
| RecomendacionDto | id, cultivoId, fertilizante, dosis, unidad, frecuencia, indicaciones, fecha, tecnico |
| AplicacionDto | id, cultivoId, recomendacionId, fertilizante, cantidad, unidad, fechaAplicacion, tecnico |
| SolicitudDto | id, finca, productor, cultivos[], fechaDeseada, motivo, estado, fechaCreacion |
| SolicitudDetalleDto | datos de SolicitudDto + visitas: VisitaDto[] |
| VisitaDto | id, solicitudId, finca, productor, tecnico, fechaProgramada, estado |
| VisitaAgendaDto | id, fechaProgramada, tecnico, finca, estado |
| VisitaDetalleDto | datos de VisitaDto + ubicación de la finca, cultivos[], tieneInforme |
| ReprogramacionDto | fechaAnterior, fechaNueva, motivo, fechaCambio, realizadoPor |
| InformeDto | id, visitaId, fecha, tecnico, observaciones, diagnostico, recomendaciones, inspecciones: InspeccionDto[] |
| InformeResumenDto | id, visitaId, fecha, finca, tecnico |
| HistorialDto | finca, cultivo, visitas[], inspecciones[], recomendaciones[], aplicaciones[] |
| PlanDto | id, nombre, descripcion, precioMensual, maxTecnicos, maxProductores, activo, funciones |
| EmpresaResumenDto | id, nombre, rtn, plan, estadoSuscripcion |
| SuscripcionDto | id, empresa, plan, fechaInicio, fechaFin, estado |
| EvidenciaDto | id, visitaId, cultivo, descripcion, contentType, tamanoBytes, latitud, longitud, precisionMetros, fechaCaptura, fechaRegistro, subidoPor |
| RecetaDto | id, visitaId, cultivo, finca, productor, tecnico, producto, tipoProducto, dosis, unidad, metodoAplicacion, fechaAplicacion, indicaciones, estado, fechaAplicacionReal, comentarioSeguimiento, fechaRegistroSeguimiento, registradoPor, vencida, fechaCreacion, insumo, cantidadEntregada, unidadEntregada |
| SeguimientoVisitaDto | visitaId, solicitudId, finca, productor, tecnico, fechaVisita, fechaSeguimiento, vencido, reprogramado |
| InsumoDto | id, nombre, tipo, unidad, presentacion, stock, stockMinimo, activo, stockBajo |
| MovimientoDto | id, insumo, unidad, tipo, cantidad, stockResultante, productor, recetaId, visitaId, fecha, nota, registradoPor, fechaRegistro |
| IndicadoresDto | desde, hasta, resumen (solicitudes, atendidas a tiempo, horas promedio de respuesta, días promedio de atención, visitas completadas, con firma y canceladas, cumplimiento de recetas), porTecnico[], porZona[], porCultivo[], porMes[] |
| TrazabilidadDto | lote (cultivo, finca, productor y ubicación), desde, hasta, generado, cumplimiento, productos[], eventos[] (fecha, tipo, titulo, detalle, responsable, estado) |
| RegistroAuditoriaDto | id, fecha, usuario, rol, entidad, entidadId, accion (Creado, Modificado o Eliminado), cambios (campo: antes → después) |
| ResultadoBusquedaDto | tipo, id, titulo, subtitulo, ruta, fecha, estado |
| Paginado<T> | items: T[], total, pagina, tamano |

## Funciones por plan

Las rutas de recetas, indicadores, trazabilidad, exportación a Excel, logo, inventario y auditoría exigen que el plan
de la organización incluya la función. Si no la incluye, responden **403** con un mensaje como
"Su plan Básico no incluye los indicadores. Está disponible desde el plan Profesional.".
Asociar un insumo a una receta (`insumoId`) exige la función `Inventario`, y el logo solo se imprime en el PDF con `LogoPropio`.

| Plan | Funciones |
|---|---|
| Básico | — |
| Profesional | Recetas, Indicadores, Trazabilidad, ExportarExcel, LogoPropio |
| Empresarial | Las del Profesional + Inventario, Auditoria |
