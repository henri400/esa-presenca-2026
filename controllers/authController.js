const bcrypt = require('bcryptjs');
const { db } = require('../database/db');

exports.login = (req, res) => {
  const { username, senha } = req.body;

  if (!username || !senha) {
    return res.status(400).json({ erro: 'Informe usuario e senha.' });
  }

  const usuario = db.prepare('SELECT * FROM usuarios WHERE username = ?').get(username.trim());

  if (!usuario || !bcrypt.compareSync(senha, usuario.senha_hash)) {
    return res.status(401).json({ erro: 'Usuario ou senha invalidos.' });
  }

  req.session.userId = usuario.id;
  req.session.username = usuario.username;
  req.session.role = usuario.role;

  res.json({ sucesso: true, username: usuario.username, role: usuario.role });
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ sucesso: true });
  });
};

exports.check = (req, res) => {
  if (req.session && req.session.userId) {
    return res.json({ autenticado: true, username: req.session.username, role: req.session.role });
  }
  res.json({ autenticado: false });
};
