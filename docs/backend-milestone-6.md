# Backend Milestone 6: pruebas automatizadas de la API

Las pruebas de integración usan Jest y SuperTest. SuperTest ejecuta las peticiones contra la aplicación Express sin arrancar el servidor habitual. Las pruebas usan una instancia temporal de MongoDB, separada de la base de desarrollo, y limpian los datos entre casos.

## Casos cubiertos

| Suite | Pruebas | Qué se verifica |
| --- | ---: | --- |
| Configuración (`setup-api`) | 1 | Una petición sin sesión a una ruta protegida devuelve `401`. |
| Autenticación (`auth-api`) | 10 | Registro válido e inválido, almacenamiento de contraseñas mediante hash, inicio y cierre de sesión, y control de acceso a rutas protegidas y administrativas (`401` y `403`). |
| Colección (`collection-api`) | 10 | Guardar, listar, editar y eliminar entradas de la colección; rechazar duplicados (`409`) e impedir la edición o eliminación de entradas ajenas (`404`); vaciar solo la colección propia; combinar filtros, ordenar por valoración en ambos sentidos y rechazar un campo de ordenación no permitido (`400`). |
| Catálogo (`catalog-api`) | 13 | Crear canciones con portada, validar los datos, actualizar con `PUT` y `PATCH`, eliminar canciones y sus referencias en cascada, y comprobar los permisos de administrador. |

## Verificación final

La suite completa se ejecutó en `main`, en el commit `faa644a`. Pasaron **las 4 suites y las 34 pruebas, sin fallos**. En esa ejecución, `npm ci` no detectó vulnerabilidades en las dependencias instaladas.

Para repetir la comprobación desde la raíz del repositorio:

```bash
cd backend
npm ci
npm test -- --silent
```

## Comprobaciones adicionales

- **Perfil:** los datos modificados se conservan al recargar la página. Después de cambiar la contraseña, la anterior se rechaza y la nueva permite iniciar sesión.
- **Carga inicial:** en una base de datos de pruebas, la primera ejecución del seed insertó 100 canciones. La segunda no insertó ninguna y el total se mantuvo en 100.
- **Persistencia en Docker:** una canción creada desde el panel de administración y su portada siguieron disponibles después de recrear el contenedor de la aplicación sin eliminar los volúmenes.
- **Portadas del catálogo inicial:** 20 de las 100 canciones usan la imagen predeterminada `sin-portada.svg`.