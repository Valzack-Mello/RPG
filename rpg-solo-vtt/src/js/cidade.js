// Tela cheia de um local Externo (cidade, praça, bairro…): arte ao fundo, cartas dos lugares, personagens e painel lateral.
// Quem monta os dados é local.js (abrirVila); aqui só se desenha e anima.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, norm } = RPG;

  // api: { nome, imagem, efeito, efeitoSempre, chips[], trilha[{nome, abrir}], descricao, zona{nome, cor}, noite,
  //        gente[{p, rel}], abas[[id, nome, n]], itens{id: [item]}, missoes[{nome, abrir}], acoes[{texto, onClick}], voltar, falar(p), vazio }
  // item: { nome, imagem, icone, tag, estado ('aberto'|'fechado'|''), estadoTxt, venda, filhos, missao, abrir }
  function abrir(api) {
    document.querySelectorAll('.cidade').forEach((x) => x.remove());
    let aba = (api.abas[0] || [])[0] || '';
    let fechado = false;
    const raiz = h('div', { class: 'cidade' + (api.noite ? ' noite' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': api.nome || 'Local' });
    if (api.periodo) raiz.dataset.periodo = api.periodo; // 1.119: o fundo muda com a hora e o clima
    if (api.clima) raiz.dataset.clima = api.clima;
    // sai da tela; "depois" roda já (a tela seguinte abre por cima)
    const sair = (depois) => {
      if (fechado) return;
      fechado = true;
      document.removeEventListener('keydown', tecla, true);
      raiz.classList.remove('on');
      if (api.som && RPG.mapaSom) RPG.mapaSom.parar();
      setTimeout(() => raiz.remove(), 220);
      if (depois) depois();
    };
    const tecla = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      sair(api.voltar);
    };
    document.addEventListener('keydown', tecla, true);

    // ---------- cena ao fundo ----------
    const fundo = h('div', { class: 'cid-fundo' },
      api.imagem ? h('img', { src: api.imagem, alt: '' }) : null,
      api.efeito ? h('div', { class: 'banner-fx bfx-' + api.efeito + (api.efeitoSempre ? ' bfx-sempre' : '') }) : null,
      api.periodo ? h('div', { class: 'cid-luz' }) : null,
      api.clima ? h('div', { class: 'cid-clima' }) : null,
      api.periodo === 'noite' && !api.clima ? h('div', { class: 'cid-vagalumes' }, h('i'), h('i'), h('i'), h('i'), h('i'), h('i')) : null);

    // 1.123 — som ambiente da cidade (WebAudio, sem arquivos). A escolha fica guardada neste computador.
    const somLigado = () => { try { return localStorage.getItem('rpg.somCidade') === '1'; } catch (e) { return false; } };
    const aplicaSom = () => {
      if (!api.som || !RPG.mapaSom) return;
      const per = ({ manha: 'dia', tarde: 'dia' })[api.som.periodo] || api.som.periodo || 'dia';
      RPG.mapaSom.definir(somLigado() ? { ligado: true, vol: 50, terreno: 'cidade', clima: api.som.clima, periodo: per } : { ligado: false });
    };
    const btnSom = api.som && RPG.mapaSom ? h('button', { type: 'button', class: 'btn cid-fechar cid-som', 'aria-pressed': String(somLigado()), title: 'Som ambiente da cidade', onClick: () => { try { localStorage.setItem('rpg.somCidade', somLigado() ? '0' : '1'); } catch (e) {} btnSom.setAttribute('aria-pressed', String(somLigado())); btnSom.textContent = somLigado() ? '🔊 Som ligado' : '🔈 Som desligado'; aplicaSom(); } }, somLigado() ? '🔊 Som ligado' : '🔈 Som desligado') : null;

    // ---------- topo: caminho, título e etiquetas ----------
    const topo = h('header', { class: 'cid-topo' },
      api.trilha.length
        ? h('nav', { class: 'cid-trilha', 'aria-label': 'Caminho' }, ...api.trilha.flatMap((t) => [h('button', { type: 'button', onClick: () => sair(t.abrir) }, t.nome || 'Local'), h('span', {}, '›')]))
        : null,
      h('h1', { class: 'cid-titulo' }, api.nome || 'Local'),
      h('div', { class: 'cid-chips' }, ...api.chips.map((c) => h('span', { class: 'bn-chip' }, c)), api.zona ? h('span', { class: 'bn-chip' }, h('i', { class: 'bn-ponto', style: api.zona.cor ? 'background:' + api.zona.cor : '' }), api.zona.nome) : null),
      btnSom,
      h('button', { type: 'button', class: 'btn cid-fechar', onClick: () => sair(api.voltar) }, api.voltar ? '‹ Voltar (Esc)' : '✕ Fechar (Esc)'));

    // ---------- painel lateral ----------
    const lateral = h('aside', { class: 'cid-lateral' },
      api.hoje ? h('section', { class: 'cid-hoje' }, h('h3', {}, api.hoje.titulo), ...api.hoje.linhas.map((l) => h('div', { class: 'cid-hoje-l' }, h('span', { class: 'cid-hoje-i' }, l[0]), h('span', {}, l[1])))) : null,
      api.descricao ? h('section', {}, h('h3', {}, 'Sobre'), h('p', { class: 'cid-desc' }, api.descricao)) : null,
      api.missoes.length
        ? h('section', {}, h('h3', {}, '❗ Missões disponíveis'), h('div', { class: 'cid-missoes' }, ...api.missoes.map((m) => h('button', { type: 'button', class: 'cid-missao', onClick: () => sair(m.abrir) }, m.nome))))
        : null,
      api.acoes.length
        ? h('section', { class: 'cid-acoes' }, h('h3', {}, 'O grupo'), ...api.acoes.map((a) => h('button', { type: 'button', class: 'btn cid-acao', onClick: () => sair(a.onClick) }, a.texto)))
        : null);
    if (!lateral.children.length) lateral.classList.add('vazia');

    // ---------- personagens ----------
    const gente = api.gente.length
      ? h('section', { class: 'cid-gente' }, h('h3', {}, '👥 Quem está aqui'),
          h('div', { class: 'cid-gente-fila' }, ...api.gente.map(({ p }, i) =>
            h('button', { type: 'button', class: 'cid-pessoa', style: '--i:' + i, title: p.profissao || '', onClick: () => sair(() => api.falar(p)) },
              p.imagem ? h('img', { src: p.imagem, alt: '' }) : h('span', { class: 'cid-pessoa-v' }, '👤'),
              h('span', { class: 'cid-pessoa-n' }, h('strong', {}, p.nome || 'Sem nome'), h('span', { class: 'rel-chip rel-' + norm(p.relacao || 'Desconhecido') }, p.relacao || 'Desconhecido'))))))
      : null;

    // ---------- cartas dos lugares ----------
    const abasEl = h('div', { class: 'cid-abas', role: 'tablist' });
    const fila = h('div', { class: 'cid-fila' });
    function carta(it, i) {
      const cls = 'cid-carta' + (it.estado === 'fechado' ? ' fechada' : it.estado === 'aberto' ? ' aberta' : '');
      return h('button', { type: 'button', class: cls, style: '--i:' + i, disabled: !it.abrir, onClick: () => it.abrir && sair(it.abrir) },
        it.imagem ? h('img', { class: 'cid-carta-img', src: it.imagem, alt: '' }) : h('div', { class: 'cid-carta-img vazio' }, it.icone || '📍'),
        it.estado === 'fechado' ? h('span', { class: 'cid-cadeado', 'aria-hidden': 'true' }, '🔒') : null,
        it.missao ? h('span', { class: 'cid-selo', title: it.missao.titulo }, it.missao.icone) : null,
        h('div', { class: 'cid-carta-txt' },
          h('strong', {}, it.nome || 'Sem nome'),
          it.tag ? h('span', { class: 'tag-chip' }, it.tag) : null,
          it.estadoTxt ? h('span', { class: 'pc-estado ' + (it.estado || '') }, it.estadoTxt) : null,
          it.extra ? h('span', { class: 'cid-extra' }, it.extra) : null));
    }
    function desenhar() {
      abasEl.hidden = api.abas.length < 2;
      abasEl.replaceChildren(...api.abas.map(([id, nome, n]) => h('button', { type: 'button', role: 'tab', class: 'cid-aba' + (id === aba ? ' ativa' : ''), onClick: () => { aba = id; desenhar(); } }, nome, h('span', { class: 'aba-n' }, String(n)))));
      // abertos primeiro, depois os sem horário, por último os fechados (a ordem da Wiki é mantida dentro de cada grupo)
      const peso = (it) => (it.estado === 'aberto' ? 0 : it.estado === 'fechado' ? 2 : 1);
      const lista = (api.itens[aba] || []).map((it, i) => [it, i]).sort((a, b) => peso(a[0]) - peso(b[0]) || a[1] - b[1]).map((x) => x[0]);
      fila.replaceChildren(...(lista.length ? lista.map(carta) : [h('p', { class: 'cid-vazio' }, api.vazio)]));
      fila.scrollLeft = 0;
    }
    // a roda do mouse rola a fila na horizontal
    fila.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && fila.scrollWidth > fila.clientWidth) { fila.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    desenhar();

    raiz.append(fundo, h('div', { class: 'cid-veu' }), topo, lateral, h('div', { class: 'cid-palco' }, gente, abasEl, fila));
    document.body.append(raiz);
    aplicaSom();
    requestAnimationFrame(() => raiz.classList.add('on'));
    return () => sair();
  }

  RPG.cidade = { abrir };
})();
