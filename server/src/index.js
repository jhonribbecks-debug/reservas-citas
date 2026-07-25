const express = require('express');
const { errorHandler } = require('./middlewares/errorHandler');
const { seed } = require('./db/seed');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/v1/health', (req, res) => {
  res.json({ ok: true });
});

app.use(errorHandler);

try {
  seed();
} catch (err) {
  console.error('Error al ejecutar el seed:', err.message);
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});

module.exports = app;
