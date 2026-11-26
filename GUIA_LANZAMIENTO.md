# VíasBuga — Guía de lanzamiento

## 1. Base de datos (Supabase → SQL Editor)
1. Ya debes haber corrido `esquema_completo.sql`. Si no, córrelo primero.
2. Pega y ejecuta **`supabase/02_backend_final.sql`** completo (es repetible: puedes correrlo de nuevo sin romper nada).
3. Comprobación: `select polname from pg_policy where polname in ('crear_reportes','borrar_mis_datos','subir_fotos_reportes');` → 3 filas.

## 2. Panel de Supabase
- **Authentication → Sign In / Providers → "Allow anonymous sign-ins": ACTIVADO** (sin esto el botón "Entrar sin cuenta" falla).
- **Authentication → URL Configuration**: Site URL = tu dominio de Vercel; Redirect URLs: `http://localhost:5173/**` y `https://TU-DOMINIO.vercel.app/**`.
- **Email**: para pruebas puedes desactivar "Confirm email". Para producción déjalo activado y configura SMTP propio (el de Supabase solo envía unos pocos correos por hora).
- **Anti-abuso (CAPTCHA con Cloudflare Turnstile)**: ver sección 2b. Revisa también Rate Limits de sign-ins anónimos.
- **Storage**: debe existir el bucket `fotos-reportes` (público, 5 MB, jpeg/png/webp).
- **Settings → API**: copia *Project URL* y la clave *anon/publishable*. NUNCA uses la `service_role` en el frontend.

## 2b. CAPTCHA (Cloudflare Turnstile)
1. Crea cuenta gratis en https://dash.cloudflare.com → Turnstile → **Add widget**.
2. Widget name: VíasBuga. Hostnames: `localhost` y tu dominio de Vercel. Mode: **Managed**. Crea el widget.
3. Copia la **Site key** (pública) y la **Secret key** (privada).
4. Supabase → Authentication → Attack Protection → activa **Enable Captcha protection**, proveedor **Turnstile**, pega la **Secret key** y guarda.
5. En tu `.env` agrega `VITE_TURNSTILE_SITE_KEY=tu_site_key` y reinicia `npm run dev`. En Vercel agrega la misma variable y redespliega.
Si activas el CAPTCHA en Supabase pero no pones la Site key en la app, el registro y el acceso anónimo fallarán con `captcha_failed`.

## 3. Correr local
```bash
npm install
cp .env.example .env      # y completa VITE_SUPABASE_URL y VITE_SUPABASE_KEY
npm run dev
```

## 4. Primer administrador
1. Regístrate en la app con tu correo (/registro).
2. En el SQL Editor:
```sql
update perfiles set rol = 'administrador'
where id = (select id from auth.users where email = 'TU_CORREO');
```
3. Cierra sesión, inicia de nuevo y entra a `/admin`. Crea cuadrillas con "Nueva cuadrilla".

## 5. Comunas y barrios (opcional pero recomendado)
Hasta que cargues el territorio, los reportes se muestran como "Ubicación en el mapa" y no hay filtro por comunas.
Con un GeoJSON de barrios: ver el encabezado de `scripts/importar-territorio.mjs` (usa la service_role solo en tu terminal).

## 5b. Exportar a Excel (SheetJS, instalada desde un archivo local)
No uses `npm install xlsx` (la versión del registro de npm es antigua y tiene vulnerabilidades). Instálala así, ANTES de copiar los archivos nuevos:
```bash
mkdir vendor
curl -L -o vendor/xlsx.tgz https://cdn.sheetjs.com/xlsx-latest/xlsx-latest.tgz
npm install ./vendor/xlsx.tgz
npm ls xlsx
```
- Sube `vendor/xlsx.tgz` a GitHub: Vercel lo necesita para compilar.
- SheetJS no se carga desde ningún CDN en la app: va dentro de tu build y solo se descarga cuando el administrador pulsa "Exportar a Excel".
- Botones: Panel de administración → "Exportar a Excel" y Indicadores → "Exportar informe" → "Excel (.xlsx)".

## 6. Publicar en Vercel
1. Sube el proyecto a GitHub (`.env` está en `.gitignore`).
2. Vercel → Add New Project → importa el repo (framework Vite).
3. Environment Variables: `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.
4. Deploy. `vercel.json` ya resuelve las rutas de la SPA y añade cabeceras de seguridad.
5. Agrega el dominio resultante a las Redirect URLs de Supabase (paso 2).

## Reglas de seguridad implementadas
- Lectura pública de reportes; crear reportes/apoyos/fotos exige sesión (anónima o registrada).
- Máx. 10 reportes por hora por usuario; máx. 3 fotos "antes"; fotos solo por el autor en los primeros 15 min.
- Coordenadas restringidas al área de Buga. Fotos reducidas a 1600 px y sin EXIF/GPS.
- Solo `administrador` cambia estados, asigna cuadrillas o modera fotos (RPC + RLS).
- Cédula/teléfono en `datos_personales`, visibles solo para su dueño; puede borrarlos o eliminar su cuenta.

## Límites conocidos
- Reportes hechos como anónimo no se transfieren al registrarse.
- El `usuario_id` (UUID aleatorio) de cada reporte es legible públicamente.
- Alguien podría reservar una cédula con un correo sin confirmar; mitígalo activando la confirmación de correo.
- Admin/Indicadores cargan hasta 1000 reportes; el rol `operario` existe en la BD pero no en la interfaz.
- PWA no implementada.
