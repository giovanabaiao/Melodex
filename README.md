# Melodex

Aplicación web desarrollada para la asignatura **Sistemas Web**.

## Descripción

Melodex es una aplicación web que permite buscar canciones de un catálogo propio y guardarlas en una colección personal.
Los usuarios pueden consultar información sobre las canciones, asignarles una valoración y un comentario, gestionar su colección y visualizar las estadísticas sobre las canciones guardadas.
Además, permite cambiar entre modo claro y oscuro, conservando las preferencias del usuario.

## Funcionalidades

- **Búsqueda de canciones:** busca en el catálogo a través de la API propia desarrollada con Express (`/api/items`).
- **Información de canciones:** muestra el título, artista, portada y otros detalles de cada canción.
- **Colección personal:** permite guardar canciones con una valoración del 1 al 5 y un comentario, evitando duplicados. La colección se conserva en el navegador mediante `localStorage`.
- **Gestión de la colección:** permite consultar, editar y eliminar canciones, además de vaciar la colección con confirmación.
- **Filtros y ordenación:** permite buscar canciones guardadas por título o artista, filtrarlas por género y valoración mínima, y ordenarlas según diferentes criterios.
- **Sorpréndeme (extra sin IA):** en el Buscador, selecciona aleatoriamente una canción del catálogo almacenado en MongoDB mediante la API propia y muestra su detalle para poder guardarla.
- **Estadísticas:** muestra el número total de canciones, la valoración media, las canciones mejor y peor valoradas y la distribución por género.
- **Personalización:** permite cambiar entre modo claro y oscuro, guardando la preferencia del usuario en `localStorage`.

## Origen de los datos

Audius es el origen de los datos del catálogo, pero **el navegador no realiza llamadas directas a Audius**.

El flujo actual es:

```text
Audius → scraping → items.json → MongoDB → API Express → Front-End
```

El catálogo inicial (100 canciones) se obtiene de Audius mediante el script de scraping. Las canciones se almacenan en MongoDB y el Front-End consulta la API propia desarrollada con Express.

- **Nombre:** Audius
- **Documentación:** https://docs.audius.co/api
- **URL base:** `https://api.audius.co/v1`

## Integrantes - Grupo 9

- Giovana Baião
- Ilargi Quetzalli Matilde López
- Patrícia Nathália Fogo Chinato
- Roberto Rodriguez Paredes

## Tecnologías

- HTML
- CSS
- JavaScript
- Node.js
- Express
- MongoDB
- Docker y Docker Compose
- localStorage
- Audius (origen de los datos del catálogo)

## Estructura del proyecto

- `frontend/`: aplicación web (HTML, CSS y JavaScript). Las plantillas están en `frontend/templates/` y se cargan con `fetch`.
- `backend/`: servidor Node.js con Express, que sirve la API y el frontend.
- `database/`: scripts y datos del catálogo de canciones para MongoDB.
- `Dockerfile`: imagen de la aplicación.
- `docker-compose.yml`: definición de los servicios `app` y `mongo`.

## Ejecución con Docker

Desde un clon limpio, estos son todos los pasos necesarios.

### Requisitos

- Docker Desktop (incluye Docker Compose). **Debe estar abierto** antes de ejecutar los comandos.
- Git.

Comprobar la instalación:

```bash
docker --version
docker compose version
```

### 1. Clonar el repositorio

```bash
git clone https://github.com/giovanabaiao/Melodex.git
cd Melodex
```

### 2. Crear el archivo de variables de entorno

El archivo `docker-compose.yml` lee las variables de:

```text
backend/.env
```

Este archivo no existe después de clonar. Hay que crearlo a partir de la plantilla.

**macOS / Linux:**

```bash
cp backend/.env.example backend/.env
```

**PowerShell (Windows):**

```powershell
Copy-Item backend/.env.example backend/.env
```

Después hay que rellenar en `backend/.env` estas tres variables (valores de ejemplo):

```env
SESSION_SECRET=CAMBIAR_POR_UN_SECRETO_LARGO
ADMIN_EMAIL=admin@melodex.local
ADMIN_PASSWORD=CAMBIAR_POR_UNA_CONTRASEÑA
```

| Variable | Descripción |
|---|---|
| `SESSION_SECRET` | Secreto de las sesiones |
| `ADMIN_EMAIL` | Correo del administrador inicial |
| `ADMIN_PASSWORD` | Contraseña del administrador inicial |
| `PORT` | Lo define `docker-compose.yml` (3000) |
| `NODE_ENV` | Lo define `docker-compose.yml` (`production`) |
| `MONGODB_URI` | Lo define `docker-compose.yml` (`mongodb://mongo:27017/melodex`) |

`PORT`, `NODE_ENV` y `MONGODB_URI` los fija el Compose, por lo que no hace falta cambiarlos. Dentro de Docker se usa el nombre del servicio `mongo`, no `localhost`.

Importante:

- Cada persona elige sus propios secretos.
- El archivo `.env` nunca se sube a Git.
- No se deben publicar contraseñas reales en el README.
- `docker compose config` muestra las variables ya expandidas, por lo que su salida no debe compartirse si contiene secretos.

Para validar el archivo Compose sin mostrar las variables:

```bash
docker compose config --quiet
```

### 3. Construir y arrancar los servicios

Desde la raíz del proyecto:

```bash
docker compose up --build -d --wait
```

Después, comprobar el estado:

```bash
docker compose ps
```

Los servicios `app` y `mongo` deben aparecer como `healthy`.

### 4. Abrir la aplicación

La aplicación se abre en:

```text
http://localhost:3000
```

También pueden comprobarse:

```text
http://localhost:3000/api/health
http://localhost:3000/api/items
```

El Front-End depende de `/api/items`, por lo que **no hay que abrir `frontend/index.html` directamente**: hay que usar siempre `http://localhost:3000`.

### 5. Carga inicial del catálogo

Con un volumen nuevo:

1. MongoDB ejecuta `database/init/01-catalogo.js`.
2. El script lee `database/data/items.json`.
3. Crea el índice único de `apiId`.
4. Inserta las 100 canciones.

No es necesario ejecutar `npm run seed` cuando se utiliza Docker.

Para comprobarlo:

```bash
docker compose exec -T mongo \
  mongosh --quiet --eval \
  "db.getSiblingDB('melodex').items.countDocuments()"
```

El resultado esperado es:

```text
100
```

### 6. Volúmenes

El Compose utiliza dos volúmenes:

- `mongo_data`: conserva la base de datos.
- `images_data`: conserva las portadas.

Para comprobar las imágenes:

```bash
docker compose exec -T app sh -c \
  "find /app/backend/public/images -type f | wc -l"
```

Actualmente el resultado esperado es aproximadamente `82`.

### 7. Detener y reiniciar

```bash
# Detiene sin eliminar los contenedores
docker compose stop

# Vuelve a iniciarlos
docker compose start

# Elimina los contenedores y conserva los volúmenes
docker compose down

# Recrea los servicios conservando los datos
docker compose up -d --wait
```

> **Advertencia:** `docker compose down -v` elimina `mongo_data` e `images_data`. Se pierden los datos almacenados en esos volúmenes y el catálogo se vuelve a crear en el siguiente inicio.

### 8. Problemas habituales

- **Docker Desktop no está abierto:** abrirlo y esperar a que arranque.
- **Falta `backend/.env`:** crearlo con el comando del paso 2.
- **Una variable obligatoria está vacía:** la aplicación se detiene con el mensaje "Falta la variable de entorno obligatoria...". Revisar `backend/.env`.
- **El puerto 3000 está ocupado:** cerrar el proceso que lo usa.
- **Algún servicio aparece como `unhealthy`:** revisar los registros (ver comandos más abajo).
- **Se abrió `frontend/index.html` directamente** en lugar de `http://localhost:3000`: la búsqueda no funciona porque el Front-End necesita la API de Express.

Comandos útiles:

```bash
docker compose ps
docker compose logs --tail=50 app
docker compose logs --tail=50 mongo
docker compose logs -f app
```

## Ejecución sin Docker

Esta opción requiere Node.js y una conexión válida a MongoDB (local o MongoDB Atlas).

```bash
cd backend
npm install
```

Crear `backend/.env` a partir de `backend/.env.example` y rellenar todas las variables, indicando en `MONGODB_URI` la conexión a MongoDB. Después, cargar el catálogo e iniciar el servidor:

```bash
npm run seed
npm start
```

La aplicación se abre en:

```text
http://localhost:3000
```

No se recomienda usar Live Server ni servir solo `frontend/`: sin la API de Express la aplicación no puede buscar canciones.