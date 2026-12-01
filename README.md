# All Combat Wrestling — sitio web

Sitio estático (HTML, CSS y JavaScript) con modo administrador y backend en la nube.
Se puede subir a GitHub Pages, Netlify, Vercel o cualquier hosting.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Página principal: portada, show, patrocinadores, videos, roster, invitados, colaboradores, contacto |
| `shows.html` | Shows completos: tarjetas con enlace a YouTube (la miniatura sale sola del enlace) |
| `roster.html` | Roster completo por secciones (divisiones), con filtros y perfil de cada luchador |
| `css/style.css` | Todo el diseño, incluido el modo admin |
| `js/data.js` | Contenido de fábrica + **configuración del backend** (Firebase y Cloudinary) |
| `js/app.js` | Pinta el contenido en las páginas |
| `js/admin.js` | Modo administrador: login, formularios, añadir, editar, mover y borrar |
| `firestore.rules` | Reglas de seguridad de la base de datos |

## Cómo entrar en modo admin

Igual que en el sitio del dojo: **haz 5 clics rápidos (en menos de 2 segundos) sobre el logo del menú**.
Sale el login; con la contraseña correcta aparecen los botones de edición en cada sección
y una barra azul abajo (Datos generales · Restaurar · Salir). Otros 5 clics en el logo también cierran la sesión.

En modo admin puedes:
- **Editar** portada, WhatsApp, redes, show, patrocinadores, videos y contacto.
- **Añadir, editar, mover (← →) y borrar** shows completos (pega el enlace de YouTube), luchadores, secciones del roster, invitados, patrocinadores y colaboradores.
- **Subir fotos** desde el teléfono o la computadora, o pegar una URL.

## Modo demo (sin configurar nada)

Si no llenas la configuración de Firebase, el sitio funciona en **modo demo**:
los cambios se guardan solo en el navegador donde se hicieron, y la contraseña es la de `DEMO_PASSWORD` en `js/data.js` (`acw2026`).
Sirve para enseñárselo al cliente. **Antes de publicar, conecta Firebase.**

## Conectar el backend (una sola vez, ~15 minutos)

### 1. Firebase (base de datos + login)
1. Entra a https://console.firebase.google.com → **Agregar proyecto** (ej. `acw-website`). Analytics no hace falta.
2. **Compilación → Firestore Database → Crear base de datos** → modo producción → región `us-east1`.
3. En la pestaña **Reglas**, borra todo, pega el contenido de `firestore.rules` y **Publicar**.
4. **Compilación → Authentication → Comenzar → Correo electrónico/contraseña → Habilitar**.
5. En **Authentication → Usuarios → Agregar usuario**: pon el correo del admin y una contraseña fuerte. Esa es la contraseña del modo admin.
6. **Configuración del proyecto (engranaje) → Tus apps → `</>` (Web)** → registra la app → copia el bloque `firebaseConfig`.
7. En `js/data.js`:
   - pega esos valores en `FIREBASE_CONFIG`
   - pon el mismo correo del paso 5 en `ADMIN_EMAIL`
8. Cambia también el correo dentro de `firestore.rules` y vuelve a publicar las reglas.
9. En **Authentication → Configuración → Dominios autorizados**, añade el dominio donde vas a publicar el sitio.

La primera vez que el admin guarde algo, se crea el documento `acw-site/main` en Firestore con todo el contenido.

### 2. Cloudinary (fotos y videos, gratis)
1. Crea cuenta en https://cloudinary.com/users/register/free
2. Copia tu **Cloud name** del Dashboard → `CLOUDINARY_CLOUD_NAME` en `js/data.js`.
3. **Settings → Upload → Upload presets → Add upload preset** → *Signing Mode: Unsigned* → Save.
   Copia el nombre del preset → `CLOUDINARY_UPLOAD_PRESET`.

Sin Cloudinary, en modo demo las fotos se guardan reducidas dentro del navegador.

## Seguridad

- La contraseña del admin **no está en el código**: la verifica Firebase Authentication.
- Las reglas de Firestore solo permiten escribir al correo del admin; cualquiera puede leer.
- Todo el texto que entra por el admin se escapa antes de mostrarse (evita inyección de HTML).
- El gesto de 5 clics solo esconde el login; la protección real es la contraseña de Firebase.

## Cambiar el contenido de fábrica

Está en `DEFAULT_DB` dentro de `js/data.js`. "Restaurar" en la barra de admin vuelve a esos valores.
