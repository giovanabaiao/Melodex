# Backend Milestone 6: pruebas automatizadas de la API

Las pruebas de integración usan Jest y SuperTest. SuperTest prueba la aplicación Express sin iniciar el servidor habitual. La suite usa una instancia temporal de MongoDB, separada de la base de desarrollo, y limpia los datos entre pruebas.

## Casos cubiertos

| Suite | Pruebas | Qué se verifica |
| --- | ---: | --- |
| Configuración (`setup-api`) | 1 | Una petición sin sesión a una ruta protegida devuelve `401`. |
| Autenticación (`auth-api`) | 10 | Registro válido e inválido, almacenamiento de contraseñas mediante hash, inicio y cierre de sesión, y permisos de acceso (`401` y `403`). |
| Colección (`collection-api`) | 7 | Guardar, listar, editar y eliminar canciones; rechazar duplicados (`409`); impedir la edición y eliminación de entradas ajenas (`404`); y vaciar solo la colección del usuario autenticado. |
| Catálogo (`catalog-api`) | 13 | Crear canciones con portada, validar datos, actualizar con `PUT` y `PATCH`, eliminar canciones y sus referencias en cascada, y comprobar los permisos de administrador. |

## Verificación final

La suite completa se ejecutó en `main`, en el commit `60a349a`. Pasaron **las 4 suites y las 31 pruebas, sin fallos**. Durante esa ejecución, `npm ci` no detectó vulnerabilidades en las dependencias instaladas.

Para repetir la comprobación desde la raíz del repositorio:

```bash
cd backend
npm ci
npm test -- --silent
```