const { db } = require('../database/db');

exports.stats = (req, res) => {
  const totalInscritos = db.prepare('SELECT COUNT(*) AS n FROM candidatos').get().n;
  const presentes = db.prepare('SELECT COUNT(*) AS n FROM presencas').get().n;
  const ausentes = totalInscritos - presentes;

  const homens = db.prepare("SELECT COUNT(*) AS n FROM candidatos WHERE sexo = 'M'").get().n;
  const mulheres = db.prepare("SELECT COUNT(*) AS n FROM candidatos WHERE sexo = 'F'").get().n;

  const homensPresentes = db.prepare(`
    SELECT COUNT(*) AS n
    FROM presencas p
    JOIN candidatos c ON c.id = p.candidato_id
    WHERE c.sexo = 'M'
  `).get().n;

  const mulheresPresentes = db.prepare(`
    SELECT COUNT(*) AS n
    FROM presencas p
    JOIN candidatos c ON c.id = p.candidato_id
    WHERE c.sexo = 'F'
  `).get().n;

  res.json({
    totalInscritos,
    presentes,
    ausentes,
    homens,
    mulheres,
    homensPresentes,
    mulheresPresentes
  });
};
