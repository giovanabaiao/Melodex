# Melodex

Aplicación web desarrollada para la asignatura **Sistemas Web**.

## Descripción

Melodex permite buscar canciones en un catálogo propio y guardarlas en una colección personal. Los usuarios pueden consultar los detalles de cada canción, añadir una valoración y un comentario, gestionar su colección y consultar estadísticas. La aplicación también permite cambiar entre el modo claro y el oscuro.

## Funcionalidades

- **Buscador:** consulta el catálogo mediante la API de Express (`/api/items`) y muestra el título, el artista, la portada y otros detalles de cada canción.
- **Sorpréndeme (extra sin IA):** selecciona al azar una canción del catálogo y muestra sus detalles en el buscador para que se pueda guardar.
- **Colección personal:** las canciones, valoraciones y comentarios de cada cuenta se guardan en MongoDB mediante `/api/coleccion`. La interfaz permite guardar canciones sin duplicados, asignarles una valoración del 1 al 5 y añadir un comentario. También permite editar, eliminar o vaciar la colección previa confirmación.
- **Filtros y ordenación:** permite buscar canciones guardadas por título o artista, filtrarlas por género y valoración mínima, y ordenarlas según distintos criterios.
- **Estadísticas:** muestra el número de canciones guardadas, la valoración media, las canciones mejor y peor valoradas y la distribución por género.
- **Preferencias:** el tema claro u oscuro se sigue guardando en el navegador mediante `localStorage`.
- **Autenticación:** registro, inicio y cierre de sesión de usuarios.
- **Perfil:** modificación de los datos personales y de la contraseña mediante vistas EJS.
- **Administración de usuarios:** búsqueda, creación, consulta, edición y eliminación de usuarios y sus colecciones.
- **Administración del catálogo:** creación, edición y eliminación de canciones, incluyendo la gestión de portadas.
- **Control de acceso:** protección de las rutas mediante sesiones y permisos según el rol del usuario.

## Origen de los datos

Audius es la fuente del catálogo inicial. El script de scraping obtiene las canciones y sus portadas y genera `database/data/items.json`. MongoDB almacena el catálogo y Express lo pone a disposición del frontend mediante la API propia. **El navegador no consulta directamente la API de Audius.**

```text
Audius → scraping → items.json → MongoDB → API de Express → frontend
```

- [Documentación de la API de Audius](https://docs.audius.co/api)
- URL base: `https://api.audius.co/v1`

## Integrantes — Grupo 9

- Giovana Baião
- Ilargi Quetzalli Matilde López
- Patrícia Nathália Fogo Chinato
- Roberto Rodriguez Paredes

## Tecnologías y requisitos previos

- **Front-End:** HTML, CSS y JavaScript.
- **Back-End:** Node.js 22, Express y EJS.
- **Base de datos:** MongoDB y Mongoose.
- **Autenticación:** express-session, connect-mongo y bcryptjs.
- **Validación y archivos:** express-validator y Multer.
- **Pruebas:** Jest, SuperTest y mongodb-memory-server-core.
- **Despliegue:** Docker y Docker Compose.

Para ejecutar el proyecto se necesita Git y acceso al repositorio.

Con Docker no es necesario instalar Node.js ni MongoDB por separado. Sin Docker se necesita Node.js 22, npm y una instancia de MongoDB local o MongoDB Atlas.

## Estructura del proyecto

```text
Melodex/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── tests/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── app.js
│   ├── public/
│   ├── views/
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── database/
│   ├── data/
│   ├── init/
│   ├── scraping.js
│   └── seed.js
├── docs/
├── frontend/
├── Dockerfile
├── docker-compose.yml
└── README.md
```

- `backend/`: lógica del servidor, API REST, autenticación, modelos, vistas EJS y pruebas.
- `frontend/`: interfaz de usuario, estilos, plantillas y peticiones a la API.
- `database/`: scripts de scraping, inicialización y carga de datos.
- `docs/`: documentación y verificaciones de los milestones.
- `Dockerfile`: construcción de la imagen de la aplicación.
- `docker-compose.yml`: configuración de los servicios, redes y volúmenes.

## Decisiones de arquitectura

- Separación de responsabilidades mediante rutas, controladores, modelos, servicios y middlewares.
- API REST propia para comunicar el Front-End con el Back-End.
- Persistencia de canciones, usuarios y colecciones mediante MongoDB.
- Modelo `UserItem` para relacionar usuarios y canciones, evitando duplicados mediante un índice único.
- Sesiones almacenadas en MongoDB y contraseñas protegidas mediante hash con bcryptjs.
- Control de acceso mediante los middlewares `requireAuth` y `requireAdmin`.
- Validación de datos en el servidor y gestión centralizada de errores.
- Almacenamiento de las imágenes como archivos, conservando su ruta en MongoDB.
- Uso de volúmenes Docker para conservar los datos y las portadas.
- Separación de `app.js` y `server.js` para facilitar las pruebas automatizadas.

## Ejecución con Docker

### 1. Comprobar los requisitos y clonar el repositorio

Se necesita Git y Docker Desktop con Docker Compose. Abre Docker Desktop y espera a que arranque antes de ejecutar los comandos.

```bash
docker --version
docker compose version
git clone https://github.com/giovanabaiao/Melodex.git
cd Melodex
```

Ejecuta los comandos de esta sección desde la raíz del proyecto, donde está `docker-compose.yml`.

### 2. Preparar las variables de entorno

Docker Compose lee `backend/.env`. En un clon nuevo, créalo a partir de la plantilla. Si ya tienes un `backend/.env`, edítalo directamente para no sobrescribirlo.

**macOS / Linux:**

```bash
if [ ! -f backend/.env ]; then cp backend/.env.example backend/.env; fi
```

**PowerShell (Windows):**

```powershell
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

Abre `backend/.env` y completa estas tres variables. Sustituye los marcadores por tus propios valores.

```env
SESSION_SECRET=CAMBIAR_POR_UN_SECRETO_LARGO
ADMIN_EMAIL=admin@melodex.local
ADMIN_PASSWORD=CAMBIAR_POR_UNA_CONTRASENA
```

| Variable | Descripción |
|---|---|
| `SESSION_SECRET` | Secreto largo y único para las sesiones. |
| `ADMIN_EMAIL` | Correo del administrador inicial. |
| `ADMIN_PASSWORD` | Contraseña del administrador inicial: al menos 12 caracteres y como máximo 72 bytes en UTF-8. |
| `PORT` | Compose fija el puerto de Express en `3000`. |
| `NODE_ENV` | Compose fija el entorno en `production`. |
| `MONGODB_URI` | Compose usa `mongodb://mongo:27017/melodex`. |

En este modo no necesitas una cuenta de MongoDB Atlas ni cambiar `PORT`, `NODE_ENV` o `MONGODB_URI` en el archivo. La aplicación se conecta al servicio `mongo` dentro de la red de Docker.

`backend/.env` está excluido mediante `.gitignore`. No lo subas al repositorio ni compartas la salida de `docker compose config`, ya que puede mostrar secretos. Para validar la configuración sin imprimirla, usa:

```bash
docker compose config --quiet
```

### Variables adicionales

| Variable | Descripción |
|---|---|
| `SEED_USER_PASSWORD` | Contraseña de las cuentas de ejemplo. |
| `AUDIUS_API_URL` | URL base del scraping de Audius. |
| `SCRAPING_TOTAL` | Número objetivo de canciones. Por defecto, 100. |
| `SCRAPING_TIME` | Ventana de tendencias. Por defecto, `allTime`. |
| `SCRAPING_CONCURRENCIA` | Descargas simultáneas. Por defecto, 5. |

Las variables del scraping se leen del entorno del proceso. No se incluyen contraseñas ni credenciales reales en el repositorio.

### 3. Construir e iniciar los servicios

```bash
docker compose up --build -d --wait
docker compose ps
```

Los servicios `app` y `mongo` deben aparecer como `healthy`. No hace falta instalar Node.js en el equipo ni ejecutar `npm install` para usar Docker.

### 4. Abrir la aplicación y comprobar la API

Abre [http://localhost:3000](http://localhost:3000), crea una cuenta si es necesario e inicia sesión antes de usar el buscador o la colección.

Ambas rutas de la API requieren una sesión activa. Sin ella, las dos responden con el código HTTP `401`.

- Estado del servidor: [http://localhost:3000/api/health](http://localhost:3000/api/health)
- Catálogo: [http://localhost:3000/api/items](http://localhost:3000/api/items)

Para comprobar la interfaz, busca una canción, selecciona un resultado y verifica que se muestran sus detalles y su portada.

Abre la aplicación desde `http://localhost:3000`, también si usas el navegador integrado de VS Code. No abras `frontend/index.html` directamente ni uses Live Server: el buscador necesita la API de Express.

### 5. Comprobar la carga inicial del catálogo

Al iniciar MongoDB con un volumen nuevo, `database/init/01-catalogo.js` lee `database/data/items.json`, crea el índice único de `apiId` y carga las 100 canciones del catálogo inicial. No hace falta ejecutar el scraping ni `npm run seed` para arrancar con Docker.

```bash
docker compose exec -T mongo mongosh --quiet --eval "db.getSiblingDB('melodex').items.countDocuments()"
```

En un volumen recién inicializado, el resultado esperado es `100`. Si el volumen ya contiene datos, el script de inicialización no se vuelve a ejecutar.

### 6. Comprobar los volúmenes

- `mongo_data`: conserva los datos de MongoDB.
- `images_data`: conserva los archivos de las portadas.

Para contar los archivos del volumen de imágenes:

```bash
docker compose exec -T app sh -c "find /app/backend/public/images -type f | wc -l"
```

El resultado debe ser mayor que `0`. No tiene por qué coincidir con el número de canciones: 20 de las 100 canciones del catálogo inicial usan la misma portada predeterminada (`sin-portada.svg`).

Para comprobar que se conservan los datos, anota el número de canciones y de archivos. Ejecuta `docker compose down` y después `docker compose up -d --wait`. Repite los dos recuentos: si no has modificado el catálogo ni las imágenes, deben coincidir con los anteriores. Abre de nuevo la aplicación para comprobar que las portadas siguen cargando.

### 7. Detener y reiniciar

```bash
# Detener los contenedores sin eliminarlos
docker compose stop

# Iniciar los contenedores detenidos
docker compose start

# Eliminar los contenedores y conservar los volúmenes
docker compose down

# Recrear e iniciar los servicios con los mismos volúmenes
docker compose up -d --wait
```

> **Advertencia:** `docker compose down -v` elimina también los volúmenes `mongo_data` e `images_data`. Se pierden los datos y archivos guardados en ellos. El catálogo inicial se cargará de nuevo en el siguiente arranque, pero eso no recupera los cambios que hayas hecho.

### 8. Problemas habituales

- **Docker no responde:** comprueba que Docker Desktop está abierto y ha terminado de arrancar.
- **Falta `backend/.env` o hay una variable obligatoria vacía:** revisa el paso 2.
- **El puerto 3000 está ocupado:** detén la otra instancia de Melodex o el proceso que utiliza ese puerto y vuelve a iniciar los servicios.
- **Un servicio aparece como `unhealthy`:** consulta sus registros.
- **La interfaz se abre, pero el buscador no funciona:** comprueba que estás en `http://localhost:3000` y que `/api/items` devuelve el catálogo.

```bash
docker compose ps
docker compose logs --tail=50 app
docker compose logs --tail=50 mongo
docker compose logs -f app
```

## Ejecución sin Docker

Esta opción requiere Node.js 22 con npm y acceso a una instancia de MongoDB local o de MongoDB Atlas.

### 1. Instalar las dependencias y preparar la configuración

Desde la raíz del proyecto, entra en `backend/` e instala las dependencias. Copia la plantilla solo si todavía no tienes un archivo `.env`.

**macOS / Linux:**

```bash
cd backend
npm ci
if [ ! -f .env ]; then cp .env.example .env; fi
```

**PowerShell (Windows):**

```powershell
cd backend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

### 2. Completar las variables de entorno

Abre `backend/.env` y completa todas las variables.

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=CONEXION_A_MONGODB
SESSION_SECRET=CAMBIAR_POR_UN_SECRETO_LARGO
ADMIN_EMAIL=admin@melodex.local
ADMIN_PASSWORD=CAMBIAR_POR_UNA_CONTRASENA
```

Si MongoDB se ejecuta en tu equipo con el puerto predeterminado y sin autenticación, puedes usar `mongodb://127.0.0.1:27017/melodex`. Si usas Atlas, utiliza la URI de tu clúster, las credenciales de un usuario de base de datos autorizado y comprueba que tu IP está permitida. `mongo` es el nombre interno del servicio en Docker y no se usa como servidor en esta modalidad.

### 3. Cargar el catálogo e iniciar el servidor

Si la base de datos todavía no contiene el catálogo, ejecuta desde `backend/`:

```bash
npm run seed
```

El seed no vuelve a insertar canciones cuyo `apiId` ya existe. No es necesario ejecutarlo cada vez que se inicia la aplicación.

Para arrancar el servidor, ejecuta:

```bash
npm start
```

Para ejecutar el servidor en modo de desarrollo, con reinicio automático cuando se modifican los archivos:

```bash
npm run dev
```

Los comandos `npm start` y `npm run dev` son alternativas y no deben ejecutarse simultáneamente.

Abre [http://localhost:3000](http://localhost:3000) e inicia sesión. No uses Live Server ni abras `frontend/index.html` directamente: la interfaz necesita la API de Express.


## Scraping y carga inicial de datos

El catálogo inicial se obtiene de Audius mediante el script `database/scraping.js`.

Para regenerar el catálogo desde la raíz del proyecto:

```bash
cd backend
npm ci
npm run scraping
```

El script obtiene las canciones, evita duplicados, descarga sus portadas y genera el archivo `database/data/items.json`.

El scraping no modifica directamente MongoDB y no es necesario ejecutarlo para utilizar el catálogo incluido en el repositorio.

### Carga inicial del catálogo

Con Docker, la carga inicial se realiza automáticamente mediante `database/init/01-catalogo.js` cuando se crea un volumen nuevo.

Sin Docker, una vez configurado el archivo `.env`, se ejecuta desde `backend/`:

```bash
npm run seed
```

El seed evita insertar canciones duplicadas mediante su identificador `apiId`.

### Usuarios de ejemplo

El proyecto también permite cargar usuarios y colecciones de prueba definidos en `database/data/users.json`.

| Usuario | Correo electrónico | Canciones guardadas |
|---|---|---:|
| Ana | ana@example.com | 4 |
| Diego | diego@example.com | 3 |
| Lucía | lucia@example.com | 2 |

Para ejecutar el seed de usuarios es necesario configurar `SEED_USER_PASSWORD` con una contraseña de prueba de al menos 12 caracteres y un máximo de 72 bytes.

Desde `backend/`:

```bash
npm run seed:users
```

Para la ejecución mediante Docker, consultar las instrucciones del [README de la base de datos](database/README.md).

## Autenticación y autorización

El sistema diferencia entre usuarios normales (`user`) y administradores (`admin`).

Las contraseñas se almacenan mediante bcryptjs utilizando un factor de coste de 12, evitando guardarlas en texto plano.

Las sesiones se almacenan en MongoDB mediante express-session y connect-mongo. El navegador recibe la cookie `melodex.sid`.

El middleware `requireAuth` comprueba que existe una sesión válida. Si el usuario no está autenticado, la API responde con el código HTTP 401.

El middleware `requireAdmin` comprueba el rol actual del usuario. Si un usuario normal intenta acceder a una operación administrativa, recibe el código HTTP 403.

Los formularios de autenticación y perfil utilizan tokens CSRF.

Al iniciar la aplicación, se comprueba si existe un administrador. Si no existe ninguno, se crea mediante las variables `ADMIN_EMAIL` y `ADMIN_PASSWORD`.

Las credenciales del administrador no están incluidas en el repositorio.

### Permisos

| Funcionalidad | Sin sesión | Usuario | Administrador |
|---|---|---|---|
| Registro y login | Sí | Sí | Sí |
| Consultar portadas | Sí | Sí | Sí |
| Consultar catálogo | No | Sí | Sí |
| Gestionar colección propia | No | Sí | Sí |
| Modificar perfil propio | No | Sí | Sí |
| Administrar usuarios | No | No | Sí |
| Administrar catálogo | No | No | Sí |

## Rutas principales de las vistas

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/` | Página principal |
| GET | `/register` | Formulario de registro |
| POST | `/register` | Registrar usuario |
| GET | `/login` | Formulario de inicio de sesión |
| POST | `/login` | Iniciar sesión |
| POST | `/logout` | Cerrar sesión |
| GET | `/perfil` | Mostrar perfil |
| POST | `/perfil` | Actualizar perfil |
| GET | `/admin` | Administración de usuarios |
| GET | `/admin/catalogo` | Administración del catálogo |
| GET | `/images/*` | Acceso público a las portadas |
| GET | `/auth.css` | Estilos públicos de las vistas de acceso |

## Rutas principales de la API REST

La URL base de la aplicación es `http://localhost:3000`.

Para utilizar las rutas protegidas desde Postman u otro cliente HTTP, es necesario iniciar sesión mediante `/api/auth/login` y conservar la cookie de sesión.

### Autenticación

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register` | Registrar usuario |
| POST | `/api/auth/login` | Iniciar sesión |
| POST | `/api/auth/logout` | Cerrar sesión |
| GET | `/api/health` | Comprobar el estado del servidor con sesión |

El registro requiere `nombre`, `apellido`, `email` y `password`.

### Catálogo

| Método | Ruta | Permisos | Descripción |
|---|---|---|---|
| GET | `/api/items` | Usuario autenticado | Consultar catálogo |
| GET | `/api/items/:id` | Usuario autenticado | Consultar canción |
| POST | `/api/items` | Administrador | Crear canción |
| PUT | `/api/items/:id` | Administrador | Reemplazar datos y portada |
| PATCH | `/api/items/:id` | Administrador | Modificar datos parcialmente |
| DELETE | `/api/items/:id` | Administrador | Eliminar canción |

El listado permite búsquedas, ordenación y paginación.

Para crear o reemplazar una canción se utiliza `multipart/form-data` con los campos `title`, `nombreArtista`, `duration` e `imagen`, además de los campos opcionales.

Las imágenes permitidas son JPG, PNG y WebP, con un tamaño máximo de 5 MB. Se rechazan los formatos incorrectos y los nombres de archivo inseguros.

Al eliminar una canción también se eliminan sus referencias en las colecciones de los usuarios.

### Colección personal

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/coleccion` | Consultar colección propia |
| POST | `/api/coleccion` | Guardar canción |
| PATCH | `/api/coleccion/:id` | Modificar valoración o comentario |
| DELETE | `/api/coleccion/:id` | Eliminar una entrada |
| DELETE | `/api/coleccion` | Vaciar colección propia |

Todas estas rutas requieren una sesión válida.

Para guardar una canción se utiliza el identificador `item`, una `valoracion` entre 1 y 5 y un `comentario` opcional.

En las operaciones de modificación y eliminación, `:id` corresponde a la entrada de la colección, no a la canción del catálogo.

Cada usuario únicamente puede gestionar su propia colección.

### Administración de usuarios

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/users` | Listar y buscar usuarios |
| GET | `/api/users/:id` | Consultar usuario y colección |
| POST | `/api/users` | Crear usuario |
| PUT | `/api/users/:id` | Actualizar usuario |
| DELETE | `/api/users/:id` | Eliminar usuario |

Estas operaciones requieren permisos de administrador.

Al eliminar una cuenta se eliminan sus entradas en la colección sin borrar las canciones del catálogo.

No se permite eliminar ni cambiar el rol del último administrador. Un administrador tampoco puede eliminar su propia cuenta mediante la API administrativa.

## Formato de respuestas y errores

Las respuestas correctas de la API utilizan un formato común:

```json
{
    "status": "success",
    "message": "OK",
    "data": null
}
```

Las respuestas de error utilizan el siguiente formato:

```json
{
    "status": "error",
    "message": "Usuario no autenticado"
}
```

En los errores de validación puede incluirse información adicional en el campo `errors`.

| Código HTTP | Significado |
|---|---|
| 200 | Operación correcta |
| 201 | Recurso creado |
| 400 | Datos incorrectos |
| 401 | Sesión no válida o credenciales incorrectas |
| 403 | Permisos insuficientes |
| 404 | Recurso no encontrado |
| 409 | Conflicto o recurso duplicado |
| 500 | Error interno del servidor |

Los errores internos no muestran trazas del servidor en las respuestas de la API.

## Pruebas automatizadas

El proyecto utiliza Jest, SuperTest y MongoDB Memory Server para realizar pruebas de integración.

Las pruebas utilizan una instancia temporal de MongoDB independiente de la base de datos habitual.

No es necesario iniciar Docker ni el servidor manualmente.

Desde la raíz del proyecto:

```bash
cd backend
npm ci --include=dev
npm test -- --silent
```

También es posible ejecutar cada conjunto de pruebas individualmente desde `backend/`:

```bash
npm test -- setup-api.test.js
npm test -- auth-api.test.js
npm test -- collection-api.test.js
npm test -- catalog-api.test.js
```

| Suite | Número de pruebas | Funcionalidad |
|---|---:|---|
| setup-api | 1 | Configuración y rutas protegidas |
| auth-api | 10 | Registro, login, logout, hash y permisos |
| collection-api | 10 | Colecciones, duplicados, aislamiento y filtros |
| catalog-api | 13 | Administración del catálogo, imágenes y permisos |
| **Total** | **34** | **Pruebas de integración** |

Según la verificación del Backend Milestone 6, las cuatro suites y las 34 pruebas se superaron correctamente.

La primera ejecución puede necesitar descargar el binario de MongoDB.

En Windows, si Jest presenta problemas de resolución de módulos dentro de OneDrive, se recomienda probar en una copia local del proyecto con una ruta corta y sin acentos.

### Pruebas adicionales de seguridad del catálogo

El archivo `backend/src/tests/catalog-security.js` comprueba los permisos administrativos, la validación de archivos y el formato de los errores.

Para ejecutarlo mediante Docker se recomienda utilizar un entorno aislado con datos de prueba. Con la aplicación habitual detenida y las credenciales de un administrador de prueba configuradas:

```bash
docker compose -p melodex-seguridad up --build -d --wait
docker compose -p melodex-seguridad exec -T app node src/tests/catalog-security.js
docker compose -p melodex-seguridad down
```

Según la documentación del Backend Milestone 5, se superaron las 17 comprobaciones de seguridad realizadas.

## Documentación adicional

- [Backend Milestone 2](docs/backend-milestone-2.md)
- [Backend Milestone 3](docs/backend-milestone-3.md)
- [Backend Milestone 4](docs/backend-milestone-4.md)
- [Backend Milestone 5](docs/backend-milestone-5.md)
- [Backend Milestone 6](docs/backend-milestone-6.md)
- [Configuración de la base de datos](database/README.md)

La configuración de Docker está destinada a la ejecución local del proyecto académico.
