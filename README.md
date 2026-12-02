# AgroCita

[![CI](https://github.com/mayorquin-dev/agrocita-nuevo/actions/workflows/ci.yml/badge.svg)](https://github.com/mayorquin-dev/agrocita-nuevo/actions/workflows/ci.yml)

Plataforma web de gestión y seguimiento de asistencia agrícola (SaaS B2B multi-empresa).

## Backend

API REST desarrollada con ASP.NET Core 10, C#, Entity Framework Core y PostgreSQL.

## Arquitectura

El backend sigue los principios de Clean Architecture:

- **AgroCita.API:** endpoints REST, controladores, autenticación, CORS y middleware global de errores.
- **AgroCita.Application:** casos de uso por funcionalidad (`Features/`), DTOs, validadores de FluentValidation e interfaces.
- **AgroCita.Domain:** entidades y reglas del dominio.
- **AgroCita.Infrastructure:** persistencia con EF Core, migraciones, datos iniciales y servicios de seguridad.

## Tecnologías

- .NET 10
- ASP.NET Core Web API
- C#
- Entity Framework Core
- PostgreSQL
- Npgsql
- JWT
- FluentValidation

## Estructura

El backend se encuentra en `backend-dotnet/`.

Documentación:

| Archivo | Contenido |
|---|---|
| `backend-dotnet/doc/AgroCita_completo_final.docx` | Definición del servicio, backlog, arquitectura, modelo de datos y contrato de la API |
| `backend-dotnet/doc/Pitch_AgroCita_final.docx` | Pitch del proyecto |
| `docs/CONTRATO_API.md` | Contrato completo de la API: los 62 endpoints originales y las ampliaciones, con sus DTOs |
| `docs/AgroCita_ERD.png`, `.pdf` y `.dbml` | Modelo entidad-relación generado desde el esquema real de PostgreSQL (el `.dbml` se abre en dbdiagram.io) |
| `docs/DOCKER_LOCAL.md` | Cómo levantar todo con Docker |
| `docs/DESPLIEGUE.md` | Despliegue en Neon, Render y Vercel |

Si cambia el modelo, el ERD se regenera desde una base migrada (requiere Graphviz):

```bash
psql -d agrocita -tA -f docs/herramientas/esquema_erd.sql > esquema.json
python3 docs/herramientas/generar_erd.py esquema.json docs/AgroCita_ERD
dot -Tpng -Gdpi=110 docs/AgroCita_ERD.dot -o docs/AgroCita_ERD.png
dot -Tpdf docs/AgroCita_ERD.dot -o docs/AgroCita_ERD.pdf
```

## Cómo ejecutar AgroCita con Docker

La forma recomendada de ejecutar el proyecto localmente es mediante Docker Compose.

Consulta la guía completa: [Guía de ejecución local con Docker](docs/DOCKER_LOCAL.md).

### Requisitos

- Docker Desktop.
- Docker Compose V2.

### Iniciar la aplicación

Desde la raíz del proyecto:

```powershell
docker compose up -d --build
```
## Frontend

Aplicación web en `frontend/` con React 19, TypeScript y Vite.

- **Vertical Slicing:** cada funcionalidad vive en `src/features/` (`auth`, `fincas`, `solicitudes`, `visitas`, `calidad`, `informes`, `productores`, `tecnicos`, `organizacion`, `admin`) con sus páginas, componentes, esquemas de Zod y llamadas a la API. Lo compartido está en `src/shared/`.
- **Rutas protegidas:** guardias de `react-router-dom` en `src/shared/routing/guards.tsx` (`RequireAuth`, `RequireRole`, `GuestOnly`).
- **Validación en vivo:** Zod + React Hook Form en `mode: 'onChange'`, con las mismas reglas y mensajes que FluentValidation.
- **Resiliencia HTTP:** cliente Axios con interceptores (`src/shared/api/http.ts`) que adjuntan el token Bearer y cierran la sesión ante un 401, y extractor universal de errores (`src/shared/api/errors.ts`).

### Cómo ejecutar el frontend

Con el backend corriendo en `http://localhost:5071`:

```bash
cd frontend
npm install
npm run dev
```

La aplicación queda en `http://localhost:5173`. Para apuntar a otra API, crea un archivo `.env` con `VITE_API_URL` (ver `.env.example`).

| Comando | Uso |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Verificación de tipos y compilación de producción |
| `npm run lint` | Análisis estático |

## Archivos (fotos, firmas y logos)

Se guardan en PostgreSQL, en la tabla `Archivo` (`BaseDeDatosFileStorage`), para que no se pierdan en los
despliegues de Render, cuyo disco gratuito se borra. Con `Almacenamiento__Tipo=Disco` se guardan en la carpeta
`Almacenamiento__Ruta`, como antes.

## Planes y funciones

Cada organización tiene un plan, y cada plan trae sus funciones:

| Plan | Precio | Límites | Incluye |
|---|---|---|---|
| Básico | L 1,200/mes | 3 técnicos, 100 productores | Usuarios, fincas, cultivos, solicitudes, agenda, visitas, inspecciones, calidad, fertilización, fotos con GPS, firma, informes PDF, historial y búsqueda |
| Profesional | L 2,800/mes | 10 técnicos, 500 productores | Lo del Básico + recetas y su seguimiento, indicadores, trazabilidad por cultivo, exportar a Excel y logo propio en el PDF |
| Empresarial | L 5,500/mes | Ilimitado | Lo del Profesional + inventario de insumos y entregas, y auditoría de cambios |

- La API bloquea cada función con el atributo `[RequiereFuncion(...)]` (filtro `SuscripcionActivaFilter`) y responde 403 con el plan desde el que está disponible.
- `/auth/login` y `/auth/me` devuelven `plan` y `funciones`; el frontend muestra con candado lo que el plan no incluye.
- El SuperAdmin marca las funciones de cada plan en **Planes**. En los datos de demostración, AgroConsulta tiene el plan Empresarial y AgroServicios el Básico.

## Convenciones de la API

- URL base `/api`, JSON en camelCase, fechas en ISO 8601 (las fechas con hora van en UTC).
- Autenticación con `Authorization: Bearer <token>`. El token lleva los claims `usuarioId`, `email`, `rol` y `empresaId`.
- El `empresaId` nunca se envía: el backend lo toma del token y filtra todas las consultas con filtros globales de EF Core.
- Los estados viajan como texto: `Pendiente`, `EnAtencion`, `Atendida`, `Rechazada` (solicitudes);
  `Pendiente`, `Confirmada`, `EnProceso`, `Completada`, `Cancelada` (visitas);
  `Activa`, `Vencida`, `Suspendida`, `Cancelada` (suscripciones).
- Los listados largos aceptan `?pagina=1&tamano=20` y devuelven `{ items, total, pagina, tamano }`.
- Todos los errores tienen la misma forma:

  ```json
  {
    "title": "Datos inválidos",
    "status": 400,
    "detail": "Revise los campos marcados e intente de nuevo.",
    "errors": { "dni": ["El DNI debe tener 13 dígitos."] }
  }
  ```

  `errors` solo aparece en los errores de validación (400). Los demás códigos son 401, 403, 404 y 409.

## Pruebas

Pruebas del backend (unitarias y de integración):

```bash
cd backend-dotnet
dotnet test AgroCita.slnx
```

Las pruebas de integración (`tests/AgroCita.IntegrationTests`) levantan la API completa en memoria con
`WebApplicationFactory` y usan un PostgreSQL real: cada clase crea su propia base temporal con los datos de
demostración y la borra al terminar. Por defecto se conectan a `Host=localhost;Port=5432;Username=postgres;Password=postgres`;
basta con un PostgreSQL como este:

```bash
docker run -d --name agrocita-postgres-pruebas -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16-alpine
```

Para usar otro servidor se define la variable `AGROCITA_TEST_DB` (por ejemplo con `Port=5433` para el PostgreSQL de `docker compose`).
Cubren el login y los tokens, el registro con código de invitación, el aislamiento entre organizaciones,
los permisos por rol, las funciones de cada plan, el límite de técnicos del plan, la suscripción suspendida, los estados de las visitas
y la ruta de salud `/api/salud`.

Pruebas de extremo a extremo con Playwright (`e2e/`). Usan la aplicación completa en un navegador
con los datos de demostración, así que primero hay que levantar todo (por ejemplo con `docker compose up --build`):

```bash
cd e2e
npm install
npx playwright install chromium
npx playwright test
```

Por defecto apuntan a `http://localhost:5173`; para otra dirección se usa la variable `BASE_URL`.

| Archivo | Qué prueba |
|---|---|
| `tests/acceso.spec.ts` | Rutas protegidas, validación en vivo del login, credenciales incorrectas, menú de cada rol y bloqueo de pantallas de administración al productor |
| `tests/planes.spec.ts` | Candados y avisos del plan Básico, el plan Empresarial con todo y las funciones de cada plan en la pantalla del SuperAdmin |
| `recorridos/planes.recorrido.spec.ts` | Recorrido completo por cada plan con capturas (no corre en la CI porque crea datos reales): `npx playwright test -c playwright.recorrido.config.ts` |
| `tests/celular.spec.ts` | En el celular las tablas se muestran como tarjetas y ninguna pantalla se desborda; en la computadora siguen siendo tablas |
| `tests/cuenta.spec.ts` | Cambio de contraseña desde Mi cuenta (rechaza la actual equivocada y entra con la nueva) y en el perfil del productor |
| `tests/flujo-completo.spec.ts` | El productor pide asistencia, el administrador programa la visita, el técnico la confirma, sube una foto, inspecciona, entrega el informe y la cierra con firma, y el productor ve el informe y descarga el PDF |

## Integración y despliegue continuos

GitHub Actions ejecuta `.github/workflows/ci.yml` en cada push a `main`, en cada pull request hacia `main`
y de forma manual desde la pestaña **Actions**. El flujo tiene cuatro trabajos:

| Trabajo | Qué hace |
|---|---|
| Backend (.NET) | `dotnet restore`, compilación en Release y `dotnet test`: pruebas unitarias y de integración contra un PostgreSQL de servicio (los resultados quedan como artefacto) |
| Frontend (React) | `npm ci`, `npm run lint` y `npm run build` (verificación de tipos y compilación) |
| Docker + pruebas E2E (Playwright) | Construye las imágenes, levanta la aplicación completa con `docker compose` y corre las pruebas de `e2e/`; corre solo si los dos anteriores pasan. Si algo falla, guarda el reporte de Playwright como artefacto |
| Desplegar a producción | En push a `main` o al lanzarlo a mano desde Actions, si los tres anteriores pasan: despliega la API en Render y el frontend en Vercel |

Si un trabajo falla, el commit o el pull request aparece con una ✗ roja, GitHub muestra en qué paso falló
y producción no se actualiza.

La configuración de Neon, Render, Vercel y los secretos de GitHub está en [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).
