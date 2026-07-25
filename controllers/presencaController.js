const { db } = require('../database/db');

exports.confirmar = (req, res) => {
  const { candidato_id } = req.body;

  if (!candidato_id) {
    return res.status(400).json({ erro: 'candidato_id e obrigatorio.' });
  }

  const candidato = db.prepare('SELECT * FROM candidatos WHERE id = ?').get(candidato_id);
  if (!candidato) {
    return res.status(404).json({ erro: 'Candidato nao encontrado.' });
  }

  const jaPresente = db.prepare('SELECT * FROM presencas WHERE candidato_id = ?').get(candidato_id);
  if (jaPresente) {
    return res.status(409).json({
      erro: 'Presenca ja registrada para este candidato.',
      horario: jaPresente.horario
    });
  }

  const horario = new Date().toISOString();

  try {
    db.prepare('INSERT INTO presencas (candidato_id, horario) VALUES (?, ?)').run(candidato_id, horario);
  } catch (e) {
    return res.status(409).json({ erro: 'Presenca ja registrada para este candidato.' });
  }

  res.json({ sucesso: true, horario });
};
