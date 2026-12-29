# Verificación del Backend Milestone 4

## Creación del administrador y control de acceso

- Al iniciar la aplicación con una base de datos vacía, se creó un administrador inicial. Después de reiniciar la aplicación, seguía habiendo un solo administrador.
- Se comprobó que la API administrativa devuelve `401` sin sesión y `403` a un usuario sin permisos de administrador.

## Gestión de usuarios desde el panel

- Desde el panel EJS de `/admin`, se probaron el listado, la búsqueda por nombre o correo y el filtro por rol.
- Se verificó que el administrador puede crear usuarios, editar sus datos, cambiar su rol y consultar sus colecciones.
- Al editar un usuario dejando la contraseña en blanco, se conservó la contraseña anterior.
- El formulario rechazó una contraseña demasiado corta y el panel mostró el mensaje de la API al intentar registrar un correo duplicado.

## Eliminación de usuarios

- Al cancelar la confirmación, el usuario permaneció en la lista. Al confirmar, se eliminaron la cuenta y sus entradas de colección, sin borrar las canciones del catálogo.
- Se comprobó que la sesión de una cuenta eliminada ya no permite acceder a la API.
- Se verificó que no se puede eliminar ni cambiar el rol del último administrador. Con dos administradores, también se comprobó que un administrador no puede eliminar su propia cuenta.

## Verificación de la versión integrada

- Se inició la versión integrada con Docker Compose, se accedió a `/admin` con una cuenta de administrador y se comprobó que el panel cargaba correctamente el listado de usuarios.