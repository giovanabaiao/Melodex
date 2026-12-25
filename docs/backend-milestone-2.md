# Verificación del Backend Milestone 2

## Con Docker

- Se siguieron las instrucciones del README desde un clon limpio.
- La imagen se construyó sin caché y los servicios `app` y `mongo` quedaron en estado `healthy`.
- La API respondió correctamente. El catálogo inicial contenía 100 canciones y el volumen de imágenes contenía 82 archivos.
- Se comprobó la búsqueda y se visualizaron los detalles y la portada de una canción en el navegador.
- Después de recrear los contenedores, ambos servicios volvieron a quedar en estado `healthy`.

## Sin Docker

- El servidor arrancó con `npm start`.
- La API devolvió resultados paginados e indicó un total de 100 canciones.
- Se comprobó la búsqueda y se visualizaron los detalles y la portada de una canción en el navegador.