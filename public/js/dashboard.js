(function () {
  let candidatoAtual = null;

  // --- Autenticacao ---
  async function verificarAutenticacao() {
    const resposta = await fetch('/api/auth/check');
    const dados = await resposta.json();
    if (!dados.autenticado) {
      window.location.href = 'index.html';
      return;
    }
    if (dados.role !== 'admin') {
      // Recepcao nao tem acesso ao painel administrativo
      window.location.href = 'recepcao.html';
      return;
    }
    document.getElementById('usuario-logado').textContent = dados.username;
  }

  document.getElementById('btn-logout').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = 'index.html';
  });

  // --- Abas ---
  const botoesTab = document.querySelectorAll('nav.tabs button');
  const secoesTab = document.querySelectorAll('.tab-conteudo');

  botoesTab.forEach((botao) => {
    botao.addEventListener('click', () => {
      botoesTab.forEach((b) => b.classList.remove('tab-ativa'));
      botao.classList.add('tab-ativa');

      const alvo = botao.dataset.tab;
      secoesTab.forEach((secao) => {
        secao.classList.toggle('escondido', secao.id !== 'tab-' + alvo);
      });

      if (alvo === 'dashboard') {
        carregarDashboard();
      }
    });
  });

  // --- Dashboard ---
  async function carregarDashboard() {
    try {
      const resposta = await fetch('/api/dashboard/stats');
      if (!resposta.ok) return;
      const s = await resposta.json();

      document.getElementById('stat-total').textContent = s.totalInscritos;
      document.getElementById('stat-presentes').textContent = s.presentes;
      document.getElementById('stat-ausentes').textContent = s.ausentes;
      document.getElementById('stat-homens').textContent = s.homens;
      document.getElementById('stat-mulheres').textContent = s.mulheres;
      document.getElementById('stat-homens-presentes').textContent = s.homensPresentes;
      document.getElementById('stat-mulheres-presentes').textContent = s.mulheresPresentes;
    } catch (e) {
      // silencioso: dashboard atualiza na proxima tentativa
    }
  }

  document.getElementById('btn-atualizar-dashboard').addEventListener('click', carregarDashboard);

  // --- Busca de candidato / presenca ---
  const formBusca = document.getElementById('form-busca');
  const buscaErro = document.getElementById('busca-erro');
  const resultadoCandidato = document.getElementById('resultado-candidato');
  const statusPresenca = document.getElementById('status-presenca');
  const btnConfirmar = document.getElementById('btn-confirmar-presenca');

  function formatarHorario(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString('pt-BR');
  }

  function exibirCandidato(c) {
    candidatoAtual = c;
    document.getElementById('c-nome').textContent = c.nome;
    document.getElementById('c-cpf').textContent = c.cpf;
    document.getElementById('c-inscricao').textContent = c.inscricao;
    document.getElementById('c-sexo').textContent = c.sexo || '-';
    document.getElementById('c-area').textContent = c.area || '-';
    document.getElementById('c-setor').textContent = c.setor || '-';

    atualizarStatusPresenca(c.horario_presenca);
    resultadoCandidato.classList.remove('escondido');
  }

  function atualizarStatusPresenca(horario) {
    if (horario) {
      statusPresenca.textContent = 'Presenca confirmada em ' + formatarHorario(horario);
      statusPresenca.className = 'status-presente';
      btnConfirmar.disabled = true;
      btnConfirmar.textContent = 'Presenca ja confirmada';
    } else {
      statusPresenca.textContent = 'Presenca ainda nao confirmada';
      statusPresenca.className = 'status-ausente';
      btnConfirmar.disabled = false;
      btnConfirmar.textContent = 'Confirmar presenca';
    }
  }

  formBusca.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    buscaErro.textContent = '';
    resultadoCandidato.classList.add('escondido');
    candidatoAtual = null;

    const termo = document.getElementById('termo-busca').value.trim();
    if (!termo) return;

    try {
      const resposta = await fetch('/api/candidatos/buscar?termo=' + encodeURIComponent(termo));
      const dados = await resposta.json();

      if (!resposta.ok) {
        buscaErro.textContent = dados.erro || 'Candidato nao encontrado.';
        return;
      }

      exibirCandidato(dados.candidato);
    } catch (e) {
      buscaErro.textContent = 'Erro de conexao com o servidor.';
    }
  });

  btnConfirmar.addEventListener('click', async () => {
    if (!candidatoAtual) return;

    btnConfirmar.disabled = true;

    try {
      const resposta = await fetch('/api/presenca/confirmar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidato_id: candidatoAtual.id })
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        atualizarStatusPresenca(dados.horario || null);
        if (dados.erro) buscaErro.textContent = dados.erro;
        return;
      }

      atualizarStatusPresenca(dados.horario);
    } catch (e) {
      buscaErro.textContent = 'Erro de conexao com o servidor.';
      btnConfirmar.disabled = false;
    }
  });

  // --- Importacao de CSV ---
  const formImportar = document.getElementById('form-importar');
  const resultadoImportacao = document.getElementById('resultado-importacao');

  formImportar.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    resultadoImportacao.innerHTML = '<p>Importando...</p>';

    const arquivo = document.getElementById('arquivo-csv').files[0];
    if (!arquivo) return;

    const formData = new FormData();
    formData.append('arquivo', arquivo);

    try {
      const resposta = await fetch('/api/import/csv', {
        method: 'POST',
        body: formData
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        resultadoImportacao.innerHTML = '<p class="erro">' + (dados.erro || 'Erro ao importar.') + '</p>';
        return;
      }

      let html = '<div class="relatorio-importacao">';
      html += '<p class="sucesso">Importacao concluida: ' + dados.totalLinhas + ' linha(s) lida(s), ';
      html += dados.inseridos + ' novo(s) candidato(s), ' + dados.atualizados + ' atualizado(s).</p>';

      if (dados.erros && dados.erros.length) {
        html += '<p class="erro">' + dados.erros.length + ' linha(s) com problema:</p>';
        html += '<ul>' + dados.erros.slice(0, 20).map((e) => '<li>' + e + '</li>').join('') + '</ul>';
      }

      html += '</div>';
      resultadoImportacao.innerHTML = html;
      formImportar.reset();
    } catch (e) {
      resultadoImportacao.innerHTML = '<p class="erro">Erro de conexao com o servidor.</p>';
    }
  });

  // --- Inicializacao ---
  verificarAutenticacao().then(() => {
    carregarDashboard();
  });
})();
