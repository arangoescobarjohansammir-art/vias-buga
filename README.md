# Vías Buga

![React](https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-Backend-3FCF8E?logo=supabase&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PostGIS-4169E1?logo=postgresql&logoColor=white) ![License](https://img.shields.io/badge/Licencia-Propietaria-lightgrey)

Plataforma web de participación ciudadana para reportar, consultar y gestionar daños en la infraestructura vial de Guadalajara de Buga, Colombia.

**[Ver aplicación desplegada](https://vias-buga.vercel.app/)** · [Guía de lanzamiento](./GUIA_LANZAMIENTO.md)

> Proyecto ciudadano independiente. No representa a la Alcaldía ni constituye un canal oficial de atención municipal.

## Objetivo

Facilitar la identificación de huecos, daños en semáforos, señalización, andenes y sumideros mediante reportes geolocalizados con evidencias fotográficas. El sistema reúne información que puede ayudar a priorizar intervenciones y dar seguimiento a su resolución.

## Funcionalidades

### Portal ciudadano

- Creación de reportes con descripción, categoría, hasta tres fotografías y ubicación seleccionada en el mapa o mediante GPS.
- Aviso de posibles duplicados en un radio de 25 metros y apoyo a reportes existentes.
- Mapa y listado de reportes con filtros por tipo y estado.
- Consulta de reportes propios, historial de estados y avisos dentro de la aplicación.
- Registro, inicio de sesión, acceso anónimo y recuperación de contraseña.
- Gestión del perfil, eliminación de datos personales y de cuenta.
- Interfaz responsive con tema claro y oscuro.

### Panel administrativo

- Acceso restringido al rol `administrador`.
- Gestión y filtrado de reportes, cambios de estado individuales y en lote.
- Asignación de cuadrillas, notas de seguimiento, fotografías del después y moderación de imágenes.
- Indicadores por tipo y estado, y tiempo promedio de resolución.
- Exportación de reportes a CSV y Excel (.xlsx).

## Stack tecnológico

| Capa | Tecnologías |
| --- | --- |
| Frontend | React 19.2, JavaScript, React Router 8 |
| Estilos | Tailwind CSS 4, Lucide React, Plus Jakarta Sans |
| Build | Vite 8.3 |
| Backend | Supabase JS 2, Auth, Storage y funciones SQL/RPC |
| Datos | PostgreSQL, PostGIS, Row Level Security (RLS) |
| Mapas | Leaflet 1.9, React Leaflet 5, OpenStreetMap |
| Protección antiabuso | Cloudflare Turnstile (configurable) |
| Exportación | CSV, SheetJS 0.20.3 (dependencia local) |
| Calidad | ESLint 10 |
| Despliegue | Vercel y Supabase |

## Arquitectura

Aplicación de página única (SPA) con backend administrado por Supabase. La interfaz separa las vistas ciudadanas de las administrativas y centraliza el acceso a datos en servicios JavaScript. Las restricciones de autorización se aplican en la base de datos mediante políticas RLS y funciones SQL, además de los controles de navegación del frontend.

```mermaid
flowchart TD
    C[Ciudadanía] --> UI[React SPA en Vercel]
    A[Administración] --> UI
    UI --> S[Servicios JavaScript y contexto de sesión]
    UI --> M[Leaflet y OpenStreetMap]
    UI --> T[Turnstile opcional]
    S --> AU[Supabase Auth]
    S --> DB[PostgreSQL y PostGIS]
    S --> ST[Supabase Storage]
    DB --> RLS[Políticas RLS y funciones SQL]
    UI --> E[Exportación CSV y Excel]
```

## Estructura del repositorio

```text
vias-buga/
├── public/                  # Iconos y favicon
├── scripts/                 # Importación de territorio
├── src/
│   ├── assets/              # Recursos gráficos
│   ├── components/          # UI, layouts y mapas
│   ├── contexto/            # Autenticación y sesión
│   ├── data/                # Catálogos, ejemplos y exportación
│   ├── hooks/               # Consultas y tema
│   ├── pages/
│   │   ├── ciudadano/       # Portal ciudadano
│   │   └── admin/           # Panel administrativo
│   ├── servicios/           # Reportes, fotos, CAPTCHA y errores
│   ├── styles/              # Estilos globales
│   ├── AppRouter.jsx        # Rutas
│   └── supabaseClient.js    # Cliente Supabase
├── supabase/
│   ├── esquema.sql
│   ├── 02_backend_final.sql
│   └── 03_indicadores_privados.sql
├── vendor/xlsx.tgz          # Dependencia SheetJS
├── GUIA_LANZAMIENTO.md
├── vercel.json
└── package.json
```

## Instalación local

### Requisitos

- Node.js 22.13+ dentro de la rama 22, o Node.js 24 LTS (recomendado para compatibilidad con Vite y ESLint).
- npm y Git.
- Proyecto propio de Supabase para pruebas.

```bash
git clone https://github.com/johanescobar-dev/vias-buga.git
cd vias-buga
npm ci
```

### Configurar Supabase

En un proyecto nuevo de pruebas, ejecutar los scripts del repositorio en este orden desde SQL Editor:

1. [`supabase/esquema.sql`](./supabase/esquema.sql)
2. [`supabase/02_backend_final.sql`](./supabase/02_backend_final.sql)
3. [`supabase/03_indicadores_privados.sql`](./supabase/03_indicadores_privados.sql)

Habilitar el acceso anónimo si se desea utilizar esa funcionalidad, configurar las URLs de redirección de Auth y comprobar el bucket `fotos-reportes`. Para producción, configurar confirmación de correo y revisar las políticas de acceso. Consultar la [guía de lanzamiento](./GUIA_LANZAMIENTO.md) para más detalles; sus referencias a `esquema_completo.sql` corresponden al esquema base, cuyo nombre en este repositorio es `esquema.sql`.

### Variables de entorno

Crear manualmente un archivo `.env` en la raíz (el repositorio no incluye `.env.example`):

```dotenv
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_KEY=TU_CLAVE_PUBLICA
VITE_TURNSTILE_SITE_KEY=TU_SITE_KEY
```

La clave de Turnstile es opcional si CAPTCHA no está habilitado en Supabase. Usar exclusivamente la clave pública anon/publishable en el frontend. Nunca incluir `service_role` ni la clave secreta de Turnstile en variables `VITE_*`.

```bash
npm run dev
```

Abrir http://localhost:5173 (o la URL indicada por Vite).

### Comandos disponibles

| Comando | Propósito |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación para producción |
| `npm run preview` | Vista previa de la compilación |
| `npm run lint` | Análisis estático |

No se incluye un script de pruebas automatizadas en `package.json`.

## Seguridad y privacidad

El código incorpora controles destinados a limitar el abuso y proteger los datos:

- Políticas RLS y funciones SQL para controlar operaciones administrativas.
- Sesión requerida para crear reportes, apoyos y fotografías.
- Límite de diez reportes por hora por usuario y validación geográfica del área de Buga.
- Redimensionamiento de imágenes y eliminación de metadatos GPS mediante el procesamiento de fotografías.
- Datos personales separados de los reportes públicos.
- CAPTCHA configurable mediante Supabase y Cloudflare Turnstile.
- Cabeceras de seguridad y exclusión de `.env` del control de versiones.

Estos mecanismos no sustituyen una auditoría de seguridad ni la validación de las políticas y configuraciones del entorno desplegado. El bucket de fotografías es público y el UUID del autor del reporte puede ser visible; evitar publicar información personal en descripciones o imágenes.

## Despliegue

Importar el repositorio en Vercel, seleccionar Vite y configurar las variables públicas de entorno. `vercel.json` incluye reescrituras para la navegación SPA y cabeceras HTTP. Configurar las URLs de producción en Supabase Auth y los dominios autorizados en Turnstile cuando corresponda.

## Limitaciones y evolución

- Los reportes anónimos no se transfieren automáticamente al registrarse.
- Los filtros territoriales requieren importar cartografía de comunas y barrios.
- El panel administrativo y los indicadores cargan hasta 1000 reportes.
- El rol `operario` existe en la base de datos, pero no cuenta con interfaz propia.
- La PWA instalable está pendiente.
- Como mejoras futuras se proponen paginación, pruebas automatizadas, revisión de accesibilidad y auditoría de privacidad.

## Documentación adicional

- [Guía de lanzamiento y configuración](./GUIA_LANZAMIENTO.md)
- [Esquema de datos](./supabase/esquema.sql)
- [Funciones y políticas del backend](./supabase/02_backend_final.sql)
- [Indicadores privados](./supabase/03_indicadores_privados.sql)

## Autor y licencia

**Johan Sammir Arango Escobar** — [GitHub](https://github.com/johanescobar-dev)

Copyright © 2026 Johan Sammir Arango Escobar. Todos los derechos reservados. Código publicado para consulta bajo licencia propietaria. Las condiciones de uso, copia, modificación y distribución se detallan en [LICENSE](./LICENSE).
