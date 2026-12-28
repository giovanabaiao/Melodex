# Verificación del Backend Milestone 3

## Pruebas de los PR

- En el PR #85 se comprobó que la sesión se conserva al reiniciar la aplicación y deja de ser válida al cerrar sesión.
- En el PR #86 se probaron el registro, el inicio y cierre de sesión y la edición del perfil con vistas EJS.
- En el PR #87 se verificó que la API rechaza duplicados y no permite modificar ni eliminar entradas de otra cuenta.
- En el PR #88 se comprobó con dos cuentas en el mismo navegador que cada una conserva su propia colección en MongoDB.

## Comprobación de la versión integrada

- Se inició la aplicación con Docker Compose y volúmenes nuevos.
- Se inició sesión, se guardó una canción y se comprobó que seguía en «Mi colección» al recargar la página.
- Sin sesión, `GET /api/coleccion` respondió `401` y la portada del catálogo respondió `200`.