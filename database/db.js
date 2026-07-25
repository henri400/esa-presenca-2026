const path = require('path');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, 'esa.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      senha_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin'
    );

    CREATE TABLE IF NOT EXISTS candidatos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cpf TEXT UNIQUE NOT NULL,
      inscricao TEXT UNIQUE NOT NULL,
      sexo TEXT,
      area TEXT,
      setor TEXT,
      criado_em TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS presencas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      candidato_id INTEGER UNIQUE NOT NULL,
      horario TEXT NOT NULL,
      FOREIGN KEY (candidato_id) REFERENCES candidatos(id)
    );

    CREATE INDEX IF NOT EXISTS idx_candidatos_cpf ON candidatos(cpf);
    CREATE INDEX IF NOT EXISTS idx_candidatos_inscricao ON candidatos(inscricao);
  `);

  // Migracao segura: bancos criados antes da existencia da coluna "role"
  const colunas = db.prepare("PRAGMA table_info(usuarios)").all();
  const temColunaRole = colunas.some((c) => c.name === 'role');
  if (!temColunaRole) {
    db.exec("ALTER TABLE usuarios ADD COLUMN role TEXT NOT NULL DEFAULT 'admin'");
    console.log('Migracao aplicada: coluna "role" adicionada em usuarios.');
  }

  const adminExiste = db.prepare('SELECT id FROM usuarios WHERE username = ?').get('admin');
  if (!adminExiste) {
    const hash = bcrypt.hashSync('esa2026', 10);
    db.prepare('INSERT INTO usuarios (username, senha_hash, role) VALUES (?, ?, ?)').run('admin', hash, 'admin');
    console.log('Usuario administrador padrao criado: admin / esa2026');
  }

  const recepcaoExiste = db.prepare('SELECT id FROM usuarios WHERE username = ?').get('recepcao');
  if (!recepcaoExiste) {
    const hash = bcrypt.hashSync('recepcao2026', 10);
    db.prepare('INSERT INTO usuarios (username, senha_hash, role) VALUES (?, ?, ?)').run('recepcao', hash, 'recepcao');
    console.log('Usuario de recepcao padrao criado: recepcao / recepcao2026 (uso compartilhado)');
  }
}

module.exports = { db, initDB };
