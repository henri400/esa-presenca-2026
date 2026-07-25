# ESA Presenca 2026

Sistema web de controle de presenca de candidatos, com login administrativo,
importacao de candidatos via CSV, busca por CPF/inscricao, confirmacao de
presenca com horario automatico e dashboard com estatisticas em tempo real.

## Tecnologias

- Node.js + Express
- SQLite (via `better-sqlite3`)
- HTML, CSS e JavaScript puro (sem frameworks no front-end)

## Estrutura do projeto

```
esa-presenca-2026/
├── server.js               # ponto de entrada da aplicacao
├── database/
│   ├── db.js                # conexao e criacao das tabelas SQLite
│   └── esa.db                # banco de dados (criado automaticamente)
├── controllers/
│   ├── authController.js     # login, logout, checagem de sessao
│   ├── candidatoController.js# busca por CPF ou inscricao
│   ├── presencaController.js # confirmacao de presenca
│   ├── importController.js   # importacao e cadastro automatico via CSV
│   ├── dashboardController.js# estatisticas do dashboard
│   └── exportController.js   # exportacao da lista em CSV
├── routes/
│   ├── authRoutes.js
│   ├── candidatoRoutes.js
│   ├── presencaRoutes.js
│   ├── importRoutes.js
│   ├── dashboardRoutes.js
│   └── exportRoutes.js
├── middleware/
│   └── authMiddleware.js     # protege rotas que exigem login
├── public/
│   ├── index.html             # tela de login
│   ├── dashboard.html         # painel administrativo
│   ├── css/style.css
│   └── js/
│       ├── login.js
│       └── dashboard.js
└── uploads/                  # arquivos CSV temporarios durante a importacao
```

## Como rodar

1. Instale as dependencias:

   ```bash
   npm install
   ```

2. Inicie o servidor:

   ```bash
   npm start
   ```

3. Acesse `http://localhost:3000` no navegador.

O banco SQLite (`database/esa.db`) e criado automaticamente na primeira
execucao, junto com dois usuarios padrao — um para voce (admin) e um
compartilhado para toda a equipe de recepcao:

| Papel | Usuario | Senha | O que acessa |
|---|---|---|---|
| Administrador | `admin` | `esa2026` | Painel completo: dashboard, importar CSV, exportar CSV, e tambem a tela de recepcao |
| Recepcao (compartilhado) | `recepcao` | `recepcao2026` | Somente a tela de busca/confirmacao de presenca (`recepcao.html`) |

O login de recepcao e **um unico usuario compartilhado** — nao precisa criar
uma conta por militar. Varias pessoas podem logar com as mesmas credenciais
ao mesmo tempo, em terminais diferentes, sem conflito (cada navegador recebe
sua propria sessao). Mesmo que alguem do time de recepcao digite a URL do
painel administrativo diretamente no navegador, o sistema bloqueia o acesso
(erro 403 na API e redirecionamento automatico no front-end).

> Recomenda-se trocar as duas senhas (ou criar outros usuarios e remover os
> padroes diretamente no banco) antes de usar em producao. Tambem troque o
> `secret` da sessao em `server.js`.

## Formato do CSV de importacao

O arquivo deve ter cabecalho com as colunas abaixo (aceita `,` ou `;` como
separador):

```
nome,cpf,inscricao,sexo,area,setor
Ana Souza,12345678900,INS0001,F,Saude,Recepcao
Carlos Lima,98765432100,INS0002,M,Logistica,Estoque
```

- `cpf` e usado como chave de identificacao: se ja existir um candidato com o
  mesmo CPF, o cadastro e **atualizado** em vez de duplicado.
- `sexo` aceita `M`, `F`, `Masculino` ou `Feminino` (normalizado automaticamente).
- Linhas sem `nome`, `cpf` ou `inscricao` sao ignoradas e reportadas no
  resultado da importacao.

Um arquivo de exemplo esta disponivel em `exemplo_candidatos.csv`.

## Fluxo de uso

1. Faca login no painel administrativo.
2. Va em **Importar CSV** e envie a planilha de candidatos.
3. Em **Confirmar presenca**, busque o candidato pelo CPF ou numero de
   inscricao. O sistema exibe nome, CPF, inscricao, sexo, area e setor.
4. Clique em **Confirmar presenca** — o horario e gravado automaticamente e
   uma nova tentativa para o mesmo candidato e bloqueada (presenca duplicada
   nao e permitida).
5. Acompanhe os numeros em **Dashboard** (total, presentes, ausentes, homens,
   mulheres, homens presentes e mulheres presentes).
6. Em **Exportar**, baixe a lista completa em CSV com o status de presenca de
   cada candidato.

## Tela de recepcao (`recepcao.html`)

Pensada para quem so precisa bater presenca o dia todo, sem o resto do painel
administrativo. Fluxo: digitar CPF ou inscricao, ver nome + area + setor em
destaque, confirmar presenca, e a tela ja limpa sozinha para o proximo
candidato.

- Login proprio e compartilhado: `recepcao` / `recepcao2026` (ver tabela
  acima). Quem loga com esse usuario cai direto em `recepcao.html` e nao ve
  nem consegue abrir o painel administrativo.
- O admin tambem pode abrir essa tela pelo atalho "Tela de recepcao" no
  cabecalho do painel — ele enxerga as duas.
- Suporta varios terminais/militares confirmando presenca ao mesmo tempo: o
  banco roda em modo WAL (SQLite) e a coluna `candidato_id` em `presencas` e
  `UNIQUE`, entao mesmo que dois terminais busquem o mesmo candidato no
  mesmo instante, apenas a primeira confirmacao e aceita — a segunda recebe
  o erro de presenca ja confirmada.
- Nao existe (nem e necessario) um botao de "marcar como ausente": todo
  candidato sem presenca registrada ja aparece como **Ausente** automatica e
  corretamente no CSV exportado em **Exportar**.

## Seguranca

- Senhas de administrador sao armazenadas com hash (`bcryptjs`).
- Sessao via cookie `httpOnly` (`express-session`).
- Todas as rotas de API (exceto login) exigem sessao autenticada.
