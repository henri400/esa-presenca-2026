(function () {
  const form = document.getElementById('form-login');
  const erroEl = document.getElementById('erro-login');

  function destinoPorPapel(role) {
    return role === 'admin' ? 'dashboard.html' : 'recepcao.html';
  }

  // Se ja estiver autenticado, vai direto pra tela certa
  fetch('/api/auth/check')
    .then((r) => r.json())
    .then((data) => {
      if (data.autenticado) {
        window.location.href = destinoPorPapel(data.role);
      }
    });

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    erroEl.textContent = '';

    const username = document.getElementById('username').value.trim();
    const senha = document.getElementById('senha').value;

    try {
      const resposta = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, senha })
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        erroEl.textContent = dados.erro || 'Nao foi possivel entrar.';
        return;
      }

      window.location.href = destinoPorPapel(dados.role);
    } catch (e) {
      erroEl.textContent = 'Erro de conexao com o servidor.';
    }
  });
})();
