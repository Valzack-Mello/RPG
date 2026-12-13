// Menu inicial de Nivillan: Continuar, Novo jogo, Carregar e Sair.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (...a) => RPG.h(...a);

  async function abrir() {
    if (document.querySelector('.menu-ini')) return;
    const M = RPG.modelo;
    const resto = [...document.body.children].filter((el) => !el.inert);
    const caixa = h('div', { class: 'menu-opcoes' });
    const fundo = h('div', { class: 'menu-ini', role: 'dialog', 'aria-label': 'Menu inicial' },
      h('h1', {}, 'Nivillan'), caixa, h('small', { class: 'menu-versao' }, RPG.versao ? 'v' + RPG.versao : ''));
    const semAtalhos = (e) => {
      if (e.key === 'Escape') principal();
      e.stopPropagation(); // os atalhos do jogo não agem por trás do menu
    };
    const fechar = () => {
      removeEventListener('keydown', semAtalhos, true);
      resto.forEach((el) => (el.inert = false));
      fundo.remove();
    };
    const botao = (rot, fn, classe) => h('button', { type: 'button', class: 'menu-btn' + (classe ? ' ' + classe : ''), onClick: fn }, rot);
    const mostrar = (...els) => {
      caixa.replaceChildren(...els);
      const primeiro = caixa.querySelector('input, button');
      if (primeiro) primeiro.focus();
    };
    const entrar = async (id) => {
      await RPG.app.trocarCampanha(id);
      fechar();
    };

    function principal() {
      mostrar(
        botao('Continuar', fechar, 'destaque'),
        botao('Novo jogo', novo),
        botao('Carregar', carregar),
        botao('Sair', async () => {
          await RPG.app.salvar();
          window.close();
        })
      );
    }
    function novo() {
      const nome = h('input', { type: 'text', maxlength: 60, placeholder: 'Nome da aventura', 'aria-label': 'Nome da aventura' });
      const tema = h('select', { class: 'sel', 'aria-label': 'Tema' }, ...Object.entries(M.TEMAS).map(([id, t]) => h('option', { value: id }, t.nome)));
      let criando = false;
      mostrar(
        nome,
        tema,
        botao('Começar', async () => {
          if (criando) return;
          criando = true;
          const id = 'c' + Date.now().toString(36);
          const n = M.novaCampanhaTema(tema.value);
          n.nome = nome.value.trim() || M.TEMAS[tema.value].nome;
          await RPG.store.salvarEm(id, n);
          await entrar(id);
        }, 'destaque'),
        botao('Voltar', principal)
      );
    }
    async function carregar() {
      const lista = (await RPG.store.listarCampanhas()).filter((c) => !RPG.jogo.ehPartida(c.id));
      lista.sort((a, b) => (b.data || 0) - (a.data || 0));
      mostrar(
        h('div', { class: 'menu-lista' },
          ...lista.map((c) =>
            botao(c.nome + (c.data ? ' · ' + new Date(c.data).toLocaleDateString('pt-BR') : ''), () => entrar(c.id)))),
        botao('Voltar', principal)
      );
    }

    resto.forEach((el) => (el.inert = true));
    addEventListener('keydown', semAtalhos, true);
    document.body.append(fundo);
    // arte opcional: só é pedida quando o arquivo existe
    if (window.api && window.api.temArteMenu) window.api.temArteMenu().then((tem) => {
      if (tem) fundo.style.background = "url('img/menu.webp') center / cover";
    });
    principal();
  }
  RPG.menu = { abrir };
})();
