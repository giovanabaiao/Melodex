# Frontend de Melodex

La interfaz usa HTML, CSS y JavaScript. Las plantillas de `templates/` se cargan mediante `fetch`, y `js/app.js` inicializa cada sección después de cargar su plantilla.

El buscador y la colección personal utilizan la API de Express. El catálogo y las colecciones se almacenan en MongoDB. Audius es la fuente del catálogo inicial, pero el navegador no consulta su API directamente. La preferencia del tema se conserva en `localStorage`.

Para ejecutar la aplicación, sigue el [README principal](../README.md). Después, abre [http://localhost:3000](http://localhost:3000) e inicia sesión. No abras `index.html` directamente ni uses Live Server: la aplicación necesita el servidor Express.
