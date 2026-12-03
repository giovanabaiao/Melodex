const app = require('./src/app');

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Melodex disponible en http://localhost:${port}`);
});
