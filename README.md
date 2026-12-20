# Melodex

Aplicación web desarrollada para la asignatura **Sistemas Web**.

## Descripción

Melodex es una aplicación web que permite buscar canciones utilizando la API pública de Audius y guardarlas en una colección personal.
Los usuarios pueden consultar información sobre las canciones, asignarles una valoración y un comentario, gestionar su colección y visualizar las estadísticas sobre las canciones guardadas.
Además, permite cambiar entre modo claro y oscuro, conservando las preferencias del usuario.

## Funcionalidades

- **Búsqueda de canciones:** permite buscar canciones por título o artista utilizando la API de Audius.
- **Información de canciones:** muestra el título, artista, portada y otros detalles de cada canción.
- **Colección personal:** permite guardar canciones con una valoración del 1 al 5 y un comentario, evitando duplicados.
- **Almacenamiento local:** conserva las canciones guardadas mediante `localStorage`, incluso después de cerrar el navegador.
- **Gestión de la colección:** permite consultar, editar y eliminar canciones, además de vaciar la colección con confirmación.
- **Filtros y ordenación:** permite buscar canciones guardadas por título o artista, filtrarlas por género y valoración mínima, y ordenarlas según diferentes criterios.
- **Sorpréndeme (extra sin IA):** permite seleccionar aleatoriamente una canción de la colección personal, respetando los filtros activos y evitando repetir la canción seleccionada cuando hay varias disponibles.
- **Estadísticas:** muestra el número total de canciones, la valoración media, las canciones mejor y peor valoradas y la distribución por género.
- **Personalización:** permite cambiar entre modo claro y oscuro, guardando la preferencia del usuario.

## API utilizada

Melodex utiliza la API pública de Audius para buscar canciones y obtener información sobre ellas, como el título, artista, género, duración e imagen de portada.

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
- Audius API
- localStorage
- Node.js
- Express
- MongoDB
- Docker

## Estructura y funcionamiento

- `frontend/`: aplicación web (HTML, CSS y JavaScript).
- `backend/`: servidor Node.js con Express, que sirve la API y el frontend.
- `database/`: scripts y datos del catálogo de canciones para MongoDB.
- Las plantillas HTML se guardan en `frontend/templates/` y se cargan con `fetch`.
- `INICIALIZADORES`, definido en `frontend/js/app.js`, contiene las funciones que se ejecutan después de cargar cada plantilla.
- El código JavaScript del frontend se organiza en módulos dentro de `frontend/js/`.
- La colección personal se guarda en el navegador mediante `localStorage`.
- La aplicación utiliza `localStorage` para conservar también las preferencias del modo claro y oscuro.
- El frontend debe ejecutarse mediante HTTP para que la carga de plantillas funcione correctamente.

## Ejecución con Docker

### Requisitos

- Docker Desktop (incluye Docker Compose).
- Git.

Comprobar la instalación:

```powershell
docker --version
docker compose version
```

### 1. Clonar el repositorio

```powershell
git clone https://github.com/giovanabaiao/Melodex.git
cd Melodex
```

### 2. Variables de entorno

La aplicación necesita estas variables (plantilla en `backend/.env.example`):

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (3000) |
| `NODE_ENV` | `development`, `production` o `test` |
| `MONGODB_URI` | En Docker: `mongodb://mongo:27017/melodex` |
| `SESSION_SECRET` | Secreto para las sesiones (lo elige cada persona) |
| `ADMIN_EMAIL` | Correo del administrador inicial |
| `ADMIN_PASSWORD` | Contraseña del administrador inicial (la elige cada persona) |

[PENDENTE: indicar si se copia `backend/.env.example` a `.env` o si Compose lee otro archivo]

Dentro de Docker se usa el nombre del servicio `mongo` en lugar de `localhost`. El archivo `.env` no se sube al repositorio.

### 3. Construir y arrancar los servicios

[PENDENTE: comando final, por ejemplo `docker compose up --build -d`]

Servicios: `mongo` (MongoDB 8.0) y [PENDENTE: nombre del servicio de la aplicación].

### 4. Carga del catálogo

Con un volumen nuevo, MongoDB ejecuta `database/init/01-catalogo.js` y carga las 100 canciones de `database/data/items.json`. No hace falta ejecutar `npm run seed`. Si el volumen ya tiene datos, el script no se vuelve a ejecutar.

Comprobar el número de canciones:

```powershell
docker compose exec -T mongo mongosh --quiet --eval "db.getSiblingDB('melodex').items.countDocuments()"
```

Debe devolver `100`.

### 5. Comprobar que funciona

- Abrir [PENDENTE: http://localhost:3000].
- `http://localhost:3000/api/health` debe responder que el servidor funciona.

### 6. Detener y reiniciar

```powershell
docker compose stop        # detiene sin eliminar los contenedores
docker compose start       # los vuelve a arrancar
docker compose down        # elimina los contenedores, conserva los datos
docker compose up -d       # recrea y arranca de nuevo
docker compose down -v     # elimina también los volúmenes (se pierden los datos)
```

Para recargar el catálogo desde cero hay que usar `down -v`, porque el script de inicio solo se ejecuta con un volumen vacío.

### Problemas habituales

- **"Falta la variable de entorno obligatoria...":** revisar el `.env`.
- **El puerto 3000 está ocupado:** cerrar el proceso que lo usa o cambiar el puerto publicado.

## Ejecución solo del Front-end (sin Docker)

Para ejecutar el frontend es necesario utilizar un servidor local, ya que las plantillas HTML se cargan mediante `fetch`.
Existen dos opciones para iniciar la aplicación:

### Opción 1: Live Server

1. Descargar o clonar el repositorio.
2. Abrir la carpeta del proyecto en Visual Studio Code.
3. Instalar la extensión **Live Server**, si todavía no está instalada.
4. Abrir el archivo `frontend/index.html`.
5. Hacer clic en **Go Live** para iniciar la aplicación en el navegador.

### Opción 2: npx serve

1. Tener instalado Node.js.
2. Abrir una terminal en la carpeta raíz del proyecto.
3. Ejecutar el siguiente comando:

```bash
npx serve frontend
```

4. Abrir en el navegador la dirección local que aparezca en la terminal.

En este modo la colección se guarda en `localStorage` y no se necesita base de datos.