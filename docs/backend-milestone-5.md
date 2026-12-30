# Backend Milestone 5: administración del catálogo

## Funcionalidades

- El panel `/admin/catalogo` permite buscar, crear, editar y eliminar canciones mediante la API REST. Solo pueden acceder los administradores y el panel pide confirmación antes de eliminar una canción.
- `POST /api/items` crea una canción con portada. `PUT /api/items/:id` reemplaza los datos editables y la portada. `PATCH /api/items/:id` modifica solo los campos enviados y conserva la portada.
- `DELETE /api/items/:id` elimina la canción y sus referencias en las colecciones. La portada anterior se elimina si ninguna otra canción la usa y no es la portada predeterminada.
- El servidor admite portadas JPG, PNG y WebP de hasta 5 MB y rechaza los nombres de archivo inseguros.

## Verificación

Suite ejecutada en un entorno Docker aislado sobre `main` (`b5fec13`): **17 comprobaciones correctas, 0 fallos**.

```bash
docker exec melodex-m5-review-app node src/tests/catalog-security.js
```

- `POST`, `PUT`, `PATCH` y `DELETE` devuelven `401` sin sesión y `403` para un usuario sin permisos de administrador.
- Un elemento inexistente devuelve `404`. Una duración negativa, un archivo de texto, un archivo que se presenta como imagen sin serlo, una portada de más de 5 MB y un nombre de archivo inseguro devuelven `400`.
- Las respuestas de error siguen el formato común, sin trazas ni rutas internas del servidor en los casos probados.
- Una creación válida devuelve `201` y la portada se puede consultar sin iniciar sesión. La suite elimina la canción y la cuenta creadas durante la prueba.

Antes de la integración se probó manualmente el flujo del panel: búsqueda, creación con portada, edición con y sin cambio de portada, y cancelación y confirmación de la eliminación.
