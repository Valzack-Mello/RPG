// Modo Campanha: joga uma cópia ("partida") da campanha feita no VTT, sem as ferramentas de autor.
// Morte do grupo: tela preta, perde ouro e equipamentos, renasce no templo e ganha uma Marca da Morte (3 = morte definitiva).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const MAX_MARCAS = 3;

  const camp = () => (RPG.getCamp && RPG.getCamp()) || null;
  const ativo = () => { const c = camp(); return !!(c && c.jogo && c.jogo.ativo); };
  const ehPartida = (id) => /^j/.test(String(id));

  // ---------- trava das ferramentas de autor ----------
  const TEXTO_AUTOR = /^(✎|\+|＋|🗑|✕|⬆|⬇|↑|↓|⧉|Excluir|Editar|Duplicar|Mover|Remover|Importar|Exportar|Nova|Novo)/;
  let obs = null;
  function travarWiki(raiz) {
    if (!raiz) return;
    raiz.querySelectorAll('button:not(.autor-oculto)').forEach((b) => {
      const t = (b.textContent || '').trim();
      const r = ((b.getAttribute('aria-label') || '') + ' ' + (b.title || '')).trim();
      if (TEXTO_AUTOR.test(t) || /^(Editar|Excluir|Remover|Duplicar)/.test(r)) b.classList.add('autor-oculto');
    });
    raiz.querySelectorAll('input[type=file]').forEach((i) => i.closest('label') && i.closest('label').classList.add('autor-oculto'));
  }
  function aplicar() {
    document.body.classList.toggle('modo-campanha', ativo());
    if (RPG.abertura) RPG.abertura();
    if (obs) { obs.disconnect(); obs = null; }
    const raiz = document.querySelector('main.conteudo');
    if (ativo() && raiz) {
      const rodar = () => { if (ativo() && RPG.viewAtual && RPG.viewAtual() === 'wikis') travarWiki(raiz); };
      obs = new MutationObserver(rodar);
      obs.observe(raiz, { childList: true, subtree: true });
      rodar();
    }
    if (ativo() && camp().jogo.fim) telaFim();
  }

  // ---------- janelas de tela cheia (preta) ----------
  function telaPreta(filhos) {
    document.querySelectorAll('.jogo-preta').forEach((x) => x.remove());
    const t = h('div', { class: 'jogo-preta', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'jogo-caixa' }, ...filhos));
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add('on'));
    return () => t.remove();
  }
  function telaFim() {
    const c = camp();
    telaPreta([
      h('div', { class: 'jogo-cr' }, '☠'),
      h('h1', {}, 'Fim da jornada'),
      h('p', {}, 'O demônio cobrou o pacto de todos. Ninguém restou para continuar a história.'),
      c.jogo.cemiterio.length ? h('ul', { class: 'jogo-lista' }, ...c.jogo.cemiterio.map((x) => h('li', {}, '☠ ' + x.nome + (x.raca ? ' (' + x.raca + ')' : '')))) : null,
      h('div', { class: 'jogo-bts' }, h('button', { type: 'button', class: 'btn primario', onClick: () => (document.querySelectorAll('.jogo-preta').forEach((x) => x.remove()), janelaModo()) }, 'Abrir o menu de modos')),
    ]);
  }

  // ---------- morte ----------
  const equipamentos = (f) => f.blocos.filter((b) => (b.tipo === 'lista' || b.tipo === 'ataques') && !b.deRaca);
  function templo(c) {
    const mp = c.mapa || {};
    for (const [k, id] of Object.entries(mp.locais || {})) {
      const e = RPG.wiki.achaEntrada(id);
      if (e && /templo/i.test(e.nome || '')) return k;
    }
    return (c.jogo && c.jogo.inicio) || mp.grupo || '';
  }
  function aoDerrota() {
    const c = camp();
    if (!ativo() || c.jogo.fim || !c.grupo.length) return;
    const linhas = [];
    const mortos = [];
    for (const f of c.grupo) {
      f.marcasMorte = Math.min(MAX_MARCAS, (f.marcasMorte || 0) + 1);
      f.ouro = 0;
      let n = 0;
      for (const b of equipamentos(f)) { n += (b.itens || []).length; b.itens = []; }
      const v = f.blocos.find((b) => b.auto === 'vida');
      if (v) v.marcados = Math.max(1, parseInt(v.total, 10) || v.marcados || 1);
      if (RPG.blocos && RPG.blocos.recalcularVida) RPG.blocos.recalcularVida(f);
      if (f.marcasMorte >= MAX_MARCAS) mortos.push(f);
      linhas.push({ f, definitiva: f.marcasMorte >= MAX_MARCAS });
    }
    for (const f of mortos) {
      c.jogo.cemiterio.push({ nome: f.nome, raca: f.raca || '' });
      c.grupo.splice(c.grupo.indexOf(f), 1);
    }
    if (c.grupo.length && !c.grupo.some((f) => f.id === c.ativo)) c.ativo = c.grupo[0].id;
    if (!c.grupo.length) c.ativo = null;
    c.jogo.mortes++;
    if (!c.grupo.length) c.jogo.fim = true;
    // batalha encerrada e grupo de volta ao templo
    const bt = c.batalha;
    Object.assign(bt, { inimigos: [], butim: [], selIni: '', selJog: '', emCombate: false, rodada: 0, log: [], desempate: {} });
    c.pilhaMapa = [];
    const mp = c.mapa;
    const t = templo(c);
    if (t) { mp.grupo = t; mp.acampado = ''; mp.reveladas && (mp.reveladas[t] = 1); mp.visitadas && (mp.visitadas[t] = 1); }
    RPG.app.salvar();
    RPG.app.mudou();
    if (RPG.som) RPG.som.tocar('morte');
    telaPreta([
      h('div', { class: 'jogo-cr' }, '☠'),
      h('h1', {}, 'Vocês morreram'),
      h('p', {}, 'Todo o ' + RPG.moeda().nome.toLowerCase() + ' e todos os equipamentos foram perdidos.'),
      h('ul', { class: 'jogo-lista' }, ...linhas.map(({ f, definitiva }) => h('li', { class: definitiva ? 'def' : '' }, definitiva ? `☠ ${f.nome} morreu definitivamente — a terceira Marca da Morte cobrou o pacto.` : `${f.nome}: Marca da Morte ${f.marcasMorte}/${MAX_MARCAS}`))),
      c.jogo.fim ? null : h('p', { class: 'jogo-dica' }, 'Por causa do pacto com o demônio, vocês renascem no templo.'),
      h('div', { class: 'jogo-bts' },
        h('button', {
          type: 'button', class: 'btn primario',
          onClick: () => {
            document.querySelectorAll('.jogo-preta').forEach((x) => x.remove());
            if (c.jogo.fim) return telaFim();
            RPG.irPara('mapa');
          },
        }, c.jogo.fim ? 'Continuar' : 'Renascer no templo')),
    ]);
  }

  // ---------- menu de modos ----------
  async function janelaModo() {
    await RPG.app.salvar();
    const lista = await RPG.store.listarCampanhas();
    const c = camp();
    const emJogo = ativo();
    const vtts = lista.filter((x) => !ehPartida(x.id));
    const partidas = lista.filter((x) => ehPartida(x.id));
    let fechar = () => {};
    const ir = (id) => (fechar(), RPG.app.trocarCampanha(id));

    const sel = h('select', { class: 'sel' }, vtts.map((x) => h('option', { value: x.id }, x.id === RPG.store.id ? (c.nome || x.nome) : x.nome)));
    if (!emJogo) sel.value = RPG.store.id;
    const novaPartida = async () => {
      const id0 = sel.value;
      if (!id0) return RPG.toast('Crie uma campanha no Modo VTT primeiro.');
      const origem = id0 === RPG.store.id && !emJogo ? c : await RPG.store.carregarDe(id0);
      if (!origem || !Array.isArray(origem.grupo)) return RPG.toast('Não consegui abrir essa campanha.');
      const n = RPG.modelo.normalizarCampanha(JSON.parse(JSON.stringify(origem)));
      n.jogo = { ativo: true, origem: n.nome, origemId: id0, inicio: (n.mapa && n.mapa.grupo) || '', fim: false, mortes: 0, cemiterio: [] };
      n.nome = n.nome + ' — Campanha';
      n.grupo.forEach((f) => (f.marcasMorte = 0));
      const id = 'j' + Date.now().toString(36);
      await RPG.store.salvarEm(id, RPG.modelo.normalizarCampanha(n));
      ir(id);
      RPG.toast('Partida criada. O progresso é salvo sozinho.');
    };

    const cartaoVtt = h('div', { class: 'jogo-modo' + (!emJogo ? ' atual' : '') },
      h('h3', {}, '🛠 Modo VTT'),
      h('p', {}, 'Tudo liberado: editar mapa, criar armas, criaturas e Wikis, mexer na ficha e salvar como quiser. É onde você monta a sua campanha.'),
      emJogo
        ? h('button', { type: 'button', class: 'btn', onClick: () => (vtts.some((x) => x.id === c.jogo.origemId) ? ir(c.jogo.origemId) : (fechar(), RPG.app.janelaCampanhas())) }, 'Sair para o Modo VTT')
        : h('button', { type: 'button', class: 'btn', onClick: () => (fechar(), RPG.app.janelaCampanhas()) }, 'Minhas campanhas…'));

    const cartaoCamp = h('div', { class: 'jogo-modo' + (emJogo ? ' atual' : '') },
      h('h3', {}, '⚔ Modo Campanha'),
      h('p', {}, 'Joga a aventura que você montou, sem editar mapa nem Wiki e sem se curar por conta própria. Hardcore: só salva sozinho, sem salvar/voltar. Morrer custa o ouro, os equipamentos e uma Marca da Morte (3 = morte definitiva).'),
      partidas.length ? h('h4', { class: 'sub-titulo' }, 'Partidas em andamento') : null,
      ...partidas.map((p) => h('div', { class: 'bkp-linha' + (p.id === RPG.store.id ? ' camp-atual' : '') },
        h('span', {}, h('strong', {}, p.id === RPG.store.id ? c.nome : p.nome), p.id === RPG.store.id ? h('small', {}, ' · aberta') : null),
        p.id === RPG.store.id ? null : h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => ir(p.id) }, 'Continuar'),
        p.id === RPG.store.id ? null : h('button', {
          type: 'button', class: 'btn pequeno',
          onClick: async () => {
            if (!(await RPG.confirmar(`Apagar a partida "${p.nome}"? Não dá para desfazer.`, 'Apagar'))) return;
            await RPG.store.excluirCampanha(p.id);
            fechar();
            janelaModo();
          },
        }, 'Apagar'))),
      h('h4', { class: 'sub-titulo' }, 'Nova partida a partir de'),
      sel,
      h('button', { type: 'button', class: 'btn primario', onClick: novaPartida }, 'Começar nova partida'),
      h('p', { class: 'dica' }, 'A partida é uma cópia: a sua campanha do VTT não é alterada.'));

    fechar = RPG.modal({ titulo: 'Modo de jogo', corpo: h('div', { class: 'jogo-modos' }, cartaoVtt, cartaoCamp), botoes: [{ texto: 'Fechar' }] });
  }

  RPG.jogo = { ativo, ehPartida, aplicar, aoDerrota, janelaModo, MAX_MARCAS };
})();
