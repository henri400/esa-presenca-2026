function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.status(401).json({ erro: 'Sessao expirada. Faca login novamente.' });
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.userId && req.session.role === 'admin') {
    return next();
  }
  if (req.session && req.session.userId) {
    return res.status(403).json({ erro: 'Esta area e restrita ao administrador.' });
  }
  return res.status(401).json({ erro: 'Sessao expirada. Faca login novamente.' });
}

module.exports = { requireAuth, requireAdmin };
