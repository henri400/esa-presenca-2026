const fs = require('fs');
const { parse } = require('csv-parse/sync');
const { db } = require('../database/db');

function normalizarSexo(valor) {
  if (!valor) return '';
  const v = String(valor).trim().toUpperCase();
  if (v === 'M' || v === 'MASCULINO') return 'M';
  if (v === 'F' || v === 'FEMININO') return 'F';
  return String(valor).trim();
}

function pegarCampo(linha, ...chaves) {
  for (const chave of chaves) {
    if (linha[chave] !== undefined && linha[chave] !== null && String(linha[chave]).trim() !== '') {
      return String(linha[chave]).trim();
    }
  }
  return '';
}

exports.importarCSV = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ erro: 'Nenhum arquivo CSV foi enviado.' });
  }

  const caminhoArquivo = req.file.path;
  let registros;

  try {
    const conteudo = fs.readFileSync(caminhoArquivo, 'utf8');
    const primeiraLinha = conteudo.split('\n')[0];
    const delimitador = primeiraLinha.includes(';') ? ';' : ',';

    registros = parse(conteudo, {
      columns: (header) => header.map((h) => h.trim().toLowerCase()),
      skip_empty_lines: true,
      trim: true,
      delimiter: delimitador,
      bom: true
    });
  } catch (e) {
    fs.unlinkSync(caminhoArquivo);
    return res.status(400).json({ erro: 'Nao foi possivel ler o arquivo CSV. Verifique o formato e a codificacao.' });
  }

  if (!registros.length) {
    fs.unlinkSync(caminhoArquivo);
    return res.status(400).json({ erro: 'O arquivo CSV esta vazio.' });
  }

  const upsert = db.prepare(`
    INSERT INTO candidatos (nome, cpf, inscricao, sexo, area, setor)
    VALUES (@nome, @cpf, @inscricao, @sexo, @area, @setor)
    ON CONFLICT(cpf) DO UPDATE SET
      nome = excluded.nome,
      inscricao = excluded.inscricao,
      sexo = excluded.sexo,
      area = excluded.area,
      setor = excluded.setor
  `);

  const buscarPorCpf = db.prepare('SELECT id FROM candidatos WHERE cpf = ?');

  let inseridos = 0;
  let atualizados = 0;
  const erros = [];

  const transacao = db.transaction((linhas) => {
    linhas.forEach((linha, index) => {
      const nome = pegarCampo(linha, 'nome');
      const cpf = pegarCampo(linha, 'cpf').replace(/\D/g, '');
      const inscricao = pegarCampo(linha, 'inscricao', 'inscrição', 'nº inscricao', 'numero de inscricao');
      const sexo = normalizarSexo(pegarCampo(linha, 'sexo'));
      const area = pegarCampo(linha, 'area', 'área');
      const setor = pegarCampo(linha, 'setor');

      if (!nome || !cpf || !inscricao) {
        erros.push(`Linha ${index + 2}: faltando nome, cpf ou inscricao.`);
        return;
      }

      const existente = buscarPorCpf.get(cpf);

      try {
        upsert.run({ nome, cpf, inscricao, sexo, area, setor });
        if (existente) {
          atualizados++;
        } else {
          inseridos++;
        }
      } catch (e) {
        erros.push(`Linha ${index + 2}: erro ao gravar (${e.message}).`);
      }
    });
  });

  transacao(registros);

  fs.unlinkSync(caminhoArquivo);

  res.json({
    sucesso: true,
    totalLinhas: registros.length,
    inseridos,
    atualizados,
    erros
  });
};
