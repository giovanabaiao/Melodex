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

## Tecnologías

HTML, CSS, JavaScript, Node.js, Express, MongoDB, Docker y Docker Compose.

## Estructura del proyecto

- `frontend/`: interfaz web. Las plantillas HTML están en `frontend/templates/` y se cargan mediante `fetch`.
- `backend/`: servidor Express que sirve la API, el frontend y las portadas.
- `database/`: scripts y datos para preparar y cargar el catálogo.
- `Dockerfile`: instrucciones para construir la imagen de la aplicación.
- `docker-compose.yml`: configura los servicios `app` y `mongo`, la red y los volúmenes.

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
cp backend/.env.example backend/.env
```

**PowerShell (Windows):**

```powershell
Copy-Item backend/.env.example backend/.env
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

El resultado debe ser mayor que `0`. No tiene por qué coincidir con el número de canciones: algunas utilizan una portada por defecto.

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
cp .env.example .env
```

**PowerShell (Windows):**

```powershell
cd backend
npm ci
Copy-Item .env.example .env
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

Abre [http://localhost:3000](http://localhost:3000) e inicia sesión. No uses Live Server ni abras `frontend/index.html` directamente: la interfaz necesita la API de Express.
