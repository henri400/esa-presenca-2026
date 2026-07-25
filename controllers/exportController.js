const { db } = require('../database/db');

function escaparCSV(valor) {
  if (valor === null || valor === undefined) return '';
  const texto = String(valor);
  if (texto.includes(',') || texto.includes('"') || texto.includes('\n')) {
    return '"' + texto.replace(/"/g, '""') + '"';
  }
  return texto;
}

exports.exportarCSV = (req, res) => {
  const linhas = db.prepare(`
    SELECT c.nome, c.cpf, c.inscricao, c.sexo, c.area, c.setor,
           CASE WHEN p.id IS NOT NULL THEN 'Presente' ELSE 'Ausente' END AS status,
           p.horario
    FROM candidatos c
    LEFT JOIN presencas p ON p.candidato_id = c.id
    ORDER BY c.nome COLLATE NOCASE
  `).all();

  const cabecalho = ['Nome', 'CPF', 'Inscricao', 'Sexo', 'Area', 'Setor', 'Status', 'Horario'];
  const corpo = linhas.map((l) =>
    [l.nome, l.cpf, l.inscricao, l.sexo, l.area, l.setor, l.status, l.horario || '']
      .map(escaparCSV)
      .join(',')
  );

  const csv = [cabecalho.join(','), ...corpo].join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="esa_presenca_2026.csv"');
  res.send('\uFEFF' + csv);
};
