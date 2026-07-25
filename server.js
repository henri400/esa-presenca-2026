const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');

const { initDB } = require('./database/db');

const authRoutes = require('./routes/authRoutes');
const candidatoRoutes = require('./routes/candidatoRoutes');
const presencaRoutes = require('./routes/presencaRoutes');
const importRoutes = require('./routes/importRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const exportRoutes = require('./routes/exportRoutes');

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

initDB();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: 'esa-presenca-2026-troque-este-segredo',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 8,
    httpOnly: true
  }
}));

app.use('/api/auth', authRoutes);
app.use('/api/candidatos', candidatoRoutes);
app.use('/api/presenca', presencaRoutes);
app.use('/api/import', importRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/export', exportRoutes);

app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota nao encontrada.' });
});

app.listen(PORT, () => {
  console.log(`ESA Presenca 2026 rodando em http://localhost:${PORT}`);
});
