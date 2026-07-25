const { db } = require('../database/db');

exports.buscar = (req, res) => {
  const termo = (req.query.termo || '').trim();

  if (!termo) {
    return res.status(400).json({ erro: 'Informe um CPF ou numero de inscricao para buscar.' });
  }

  const termoLimpo = termo.replace(/[.\-\s]/g, '');

  const candidato = db.prepare(`
    SELECT c.id, c.nome, c.cpf, c.inscricao, c.sexo, c.area, c.setor,
           p.horario AS horario_presenca
    FROM candidatos c
    LEFT JOIN presencas p ON p.candidato_id = c.id
    WHERE c.cpf = ? OR c.inscricao = ?
  `).get(termoLimpo, termo);

  if (!candidato) {
    return res.status(404).json({ erro: 'Nenhum candidato encontrado com esse CPF ou inscricao.' });
  }

  res.json({ candidato });
};
