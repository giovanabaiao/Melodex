# Configuración de MongoDB con Docker

## Configuración de la base de datos

Se utiliza la imagen oficial de MongoDB `mongo:8.0`.

El servicio de MongoDB se llama `mongo` y utiliza la base de datos `melodex`.

Se han preparado los siguientes volúmenes:

- `mongo_data`: almacena los datos de MongoDB en `/data/db`.
- `images_data`: se utilizará para conservar las imágenes del catálogo al integrar el contenedor de la aplicación.


## Inicialización del catálogo

El archivo `database/init/01-catalogo.js` se encarga de cargar las canciones del archivo `database/data/items.json`.

Para ello se montan los siguientes directorios:

- `database/init/` en `/docker-entrypoint-initdb.d`.
- `database/data/` en `/seed-data`.

Cuando MongoDB se inicia con un volumen nuevo, ejecuta automáticamente el script de inicialización.

El script lee las canciones del JSON, crea un índice único sobre `apiId` e inserta las canciones que todavía no existen. También convierte las fechas de lanzamiento al tipo Date.

Si el volumen ya contiene datos, MongoDB no vuelve a ejecutar el script de inicialización.

Por lo tanto, no es necesario ejecutar manualmente `npm run seed` para realizar la carga inicial con un volumen nuevo de Docker.


## Pruebas de funcionamiento

Desde la raíz del proyecto, ejecutar:

```powershell
docker compose -f compose.database.yaml -p melodex-db-pruebas up -d --wait
```

Comprobar el estado del contenedor:

```powershell
docker compose -f compose.database.yaml -p melodex-db-pruebas ps
```

Comprobar el número de canciones almacenadas:

```powershell
docker compose -f compose.database.yaml -p melodex-db-pruebas exec -T mongo mongosh --quiet --eval "db.getSiblingDB('melodex').items.countDocuments()"
```

En la primera ejecución con un volumen vacío se insertan las 100 canciones.

Para comprobar la persistencia, detener y eliminar el contenedor:

```powershell
docker compose -f compose.database.yaml -p melodex-db-pruebas down
```

Volver a iniciar el servicio utilizando el mismo comando de inicio y comprobar que las 100 canciones siguen almacenadas.

No se debe utilizar la opción `-v` al ejecutar `down` si se quieren conservar los datos, ya que elimina los volúmenes del proyecto.


## Integración con el Back-End

Cuando la aplicación y MongoDB se ejecuten dentro de Docker, la variable de conexión deberá tener el siguiente valor:

```env
MONGODB_URI=mongodb://mongo:27017/melodex
```

Se utiliza el nombre del servicio `mongo` en lugar de `localhost` para permitir la comunicación entre contenedores.

No es necesario modificar el archivo `.env` local utilizado para conectarse a MongoDB Atlas. Docker Compose proporcionará la URI correspondiente al contenedor de la aplicación.

El volumen `images_data` deberá montarse en el directorio de imágenes de la aplicación, utilizando la ruta definida en su Dockerfile.

Esta configuración está destinada al desarrollo local. MongoDB no publica su puerto al exterior y no se ha configurado autenticación para el contenedor de pruebas.

La integración definitiva de la aplicación y MongoDB se realizará en la rama `feature/docker-compose`.