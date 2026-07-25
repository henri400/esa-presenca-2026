(function () {
  let candidatoAtual = null;

  const inputBusca = document.getElementById('termo-busca');
  const formBusca = document.getElementById('form-busca-recepcao');
  const buscaErro = document.getElementById('busca-erro');
  const resultadoCandidato = document.getElementById('resultado-candidato');
  const statusPresenca = document.getElementById('status-presenca');
  const btnConfirmar = document.getElementById('btn-confirmar-presenca');
  const btnNovo = document.getElementById('btn-novo');

  async function verificarAutenticacao() {
    const resposta = await fetch('/api/auth/check');
    const dados = await resposta.json();
    if (!dados.autenticado) {
      window.location.href = 'index.html';
      return;
    }
    document.getElementById('usuario-logado').textContent = dados.username;
    if (dados.role !== 'admin') {
      const linkAdmin = document.getElementById('link-painel-admin');
      if (linkAdmin) linkAdmin.remove();
    }
  }

  document.getElementById('btn-logout').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = 'index.html';
  });

  function formatarHorario(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString('pt-BR');
  }

  function limparBusca() {
    resultadoCandidato.classList.add('escondido');
    candidatoAtual = null;
    buscaErro.textContent = '';
    inputBusca.value = '';
    inputBusca.focus();
  }

  function exibirCandidato(c) {
    candidatoAtual = c;
    document.getElementById('c-setor-label').textContent =
      (c.area || '-') + ' - Setor ' + (c.setor || '-');
    document.getElementById('c-nome').textContent = c.nome;
    document.getElementById('c-cpf').textContent = 'CPF ' + c.cpf;
    document.getElementById('c-inscricao').textContent = 'Inscricao ' + c.inscricao;
    document.getElementById('c-sexo').textContent = c.sexo || '-';

    atualizarStatus(c.horario_presenca);
    resultadoCandidato.classList.remove('escondido');
  }

  function atualizarStatus(horario) {
    if (horario) {
      statusPresenca.textContent = 'Presenca ja confirmada as ' + formatarHorario(horario);
      statusPresenca.className = 'recepcao-status status-presente';
      btnConfirmar.disabled = true;
      btnConfirmar.textContent = 'Presenca ja confirmada';
    } else {
      statusPresenca.textContent = 'Presenca ainda nao confirmada';
      statusPresenca.className = 'recepcao-status status-ausente';
      btnConfirmar.disabled = false;
      btnConfirmar.textContent = 'Confirmar presenca';
    }
  }

  formBusca.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    buscaErro.textContent = '';
    resultadoCandidato.classList.add('escondido');
    candidatoAtual = null;

    const termo = inputBusca.value.trim();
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
        atualizarStatus(dados.horario || null);
        if (dados.erro) buscaErro.textContent = dados.erro;
        return;
      }

      atualizarStatus(dados.horario);
      setTimeout(limparBusca, 1200);
    } catch (e) {
      buscaErro.textContent = 'Erro de conexao com o servidor.';
      btnConfirmar.disabled = false;
    }
  });

  btnNovo.addEventListener('click', limparBusca);

  // --- Inicializacao ---
  verificarAutenticacao().then(() => {
    inputBusca.focus();
  });
})();
