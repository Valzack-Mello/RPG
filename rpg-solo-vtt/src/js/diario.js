// Ouro, missões e Diário da campanha.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const camp = () => RPG.getCamp();
  const uid = () => Math.random().toString(36).slice(2, 10);
  const salvarTudo = () => (RPG.aoMudarRelogio ? RPG.aoMudarRelogio() : null);

  function ativa() {
    const c = camp();
    return c.grupo.find((f) => f.id === c.ativo) || c.grupo[0];
  }
  // registra uma linha no diário, com a data do relógio
  function registrar(texto) {
    const c = camp();
    c.diario = c.diario || [];
    c.diario.unshift({ id: uid(), dia: c.relogio.dia, min: c.relogio.min, texto });
    if (RPG.mapaExtra) RPG.mapaExtra.deDiario(c, texto);
    c.diario = c.diario.slice(0, 1000);
  }
  function darOuro(ficha, n, motivo, campo) {
    campo = campo === 'mg' ? 'mg' : 'ouro';
    ficha[campo] = Math.max(0, (ficha[campo] || 0) + n);
    if (campo === 'mg' && n > 0) ficha.mgTotal = (ficha.mgTotal || 0) + n; // só o que se ganha conta para o posto
    if (n > 0 && RPG.som) RPG.som.tocar('moeda');
    if (motivo) registrar(`${n >= 0 ? '+' : ''}${n} ${RPG.moeda(campo).nl} — ${motivo} (${ficha.nome})`);
  }

  // ---------- missões ----------
  const missaoDe = (pontoId) => (camp().missoes || []).find((m) => m.pontoId === pontoId);
  const copiaEtapas = (w) => ((w && w.etapas) || []).map((x) => ({ id: uid(), texto: x.texto, feita: false }));
  const copiaPremio = (w) => ({ ...((w && w.premio) || {}) });
  function criar(dados) {
    const c = camp();
    c.missoes = c.missoes || [];
    const m = { id: uid(), pontoId: '', wikiRef: '', titulo: 'Missão', descricao: '', origem: '', recompensa: 0, mg: 0, etapas: [], premio: {}, status: 'ativa', dia: c.relogio.dia, ...dados };
    c.missoes.push(m);
    registrar(`Missão aceita: ${m.titulo}` + (m.origem ? ` (${m.origem})` : ''));
    if (RPG.eventos && m.wikiRef) RPG.eventos.disparar('missao_aceita', { ref: m.wikiRef });
    return m;
  }
  function aceitar(ponto) {
    const w = ponto.missaoRef ? RPG.wiki.achaEntrada(ponto.missaoRef) : null;
    return criar({
      pontoId: ponto.id, wikiRef: w ? w.id : '', titulo: (w && w.nome) || ponto.missaoTitulo || 'Missão de ' + (ponto.nome || 'um local'),
      descricao: ponto.dialogoMissao || (w && w.descricao) || '', origem: ponto.nome || '',
      recompensa: w ? Number(w.recompensa) || 0 : Number(ponto.missaoRecompensa) || 0, mg: w ? Number(w.recompensaMG) || 0 : 0, etapas: copiaEtapas(w), premio: copiaPremio(w),
    });
  }
  // aceita uma missão da Wiki (por evento ou pelo Diário); não repete a mesma
  function aceitarDaWiki(w, origem) {
    if ((camp().missoes || []).some((m) => m.wikiRef === w.id)) return null;
    return criar({ wikiRef: w.id, titulo: w.nome, descricao: w.descricao || '', origem: origem || '', recompensa: Number(w.recompensa) || 0, mg: Number(w.recompensaMG) || 0, etapas: copiaEtapas(w), premio: copiaPremio(w) });
  }
  // devolve as linhas do que foi recebido
  function concluir(m) {
    if (m.status !== 'ativa') return [];
    m.status = 'concluida';
    registrar(`Missão concluída: ${m.titulo}`);
    const gld = m.guilda ? RPG.wiki.achaEntrada(m.guilda) : null;
    const fa = ativa();
    const antes = gld && fa ? RPG.guildaPatente(gld, fa).atual.id : '';
    const r = RPG.eventos.aplicar({ ...(m.premio || {}), ouro: m.recompensa || 0, mg: m.mg || 0 }, `recompensa de "${m.titulo}"`);
    if (gld && fa && m.mg) {
      fa.guildas = fa.guildas || {};
      fa.guildas[gld.id] = (fa.guildas[gld.id] || 0) + m.mg;
      const dep = RPG.guildaPatente(gld, fa).atual;
      if (dep.id !== antes) { registrar(`🏅 ${fa.nome} agora é ${dep.nome} em ${gld.nome}`); r.linhas.push(`🏅 Nova patente em ${gld.nome}: ${dep.nome}`); }
    }
    const wm = m.wikiRef ? RPG.wiki.achaEntrada(m.wikiRef) : null;
    if (wm && wm.doador && RPG.agenda) { const pa = wm.afeto || 10; RPG.agenda.ganhar(wm.doador, pa, 'missão "' + m.titulo + '"'); r.linhas.push(`💞 ${(RPG.wiki.achaEntrada(wm.doador) || {}).nome || '?'}: +${pa} de afeto`); }
    if (RPG.eventos && m.wikiRef) RPG.eventos.disparar('missao_concluida', { ref: m.wikiRef });
    return r.linhas;
  }
  const premioTexto = (m) => {
    const p = m.premio || {};
    const l = [];
    if (m.recompensa) l.push(`${RPG.moeda().s} ${m.recompensa}`);
    if (m.mg) l.push(`${RPG.moeda('mg').s} ${m.mg}`);
    if (p.itemRef) l.push('🎁 ' + ((RPG.wiki.achaEntrada(p.itemRef) || {}).nome || 'item'));
    if (p.relPers && p.relNova) l.push(`🤝 ${(RPG.wiki.achaEntrada(p.relPers) || {}).nome || '?'}: ${p.relNova}`);
    return l;
  };

  // ---------- chip de ouro (Ficha e Batalha) ----------
  function ouroChip(ficha, aoMudar, campo) {
    campo = campo === 'mg' ? 'mg' : 'ouro';
    const M = RPG.moeda(campo);
    const inp = h('input', {
      type: 'number', min: 0, step: 1, class: 'ouro-in', readOnly: RPG.jogo ? RPG.jogo.ativo() : false, value: ficha[campo] || 0, 'aria-label': M.nome,
      onInput: (e) => ((ficha[campo] = Math.max(0, parseInt(e.target.value, 10) || 0)), aoMudar && aoMudar()),
    });
    return h('label', { class: 'ouro-chip', title: M.nome + ' do personagem' }, h('span', { class: 'ouro-ico' }, M.s), inp);
  }

  // ---------- tela Diário ----------
  function render(raiz, c, ctx) {
    const missoes = c.missoes || [];
    const quando = (d) => `Dia ${d.dia} · ${RPG.relogio.hora(d.min)}`;
    const ativas = missoes.filter((m) => m.status === 'ativa');
    const feitas = missoes.filter((m) => m.status !== 'ativa');
    const cartao = (m) => {
      const pend = (m.etapas || []).filter((x) => !x.feita).length;
      return h(
        'div',
        { class: 'missao ' + m.status },
        h('div', { class: 'missao-cab' }, h('strong', {}, m.titulo), ...premioTexto(m).map((t) => h('span', { class: 'tag-chip' }, t)), m.status === 'concluida' ? h('span', { class: 'pc-estado aberto' }, 'Concluída') : null),
        m.origem ? h('small', { class: 'dica' }, 'De: ' + m.origem + ' · aceita no dia ' + m.dia) : null,
        m.status === 'ativa' && m.prazo > 0 ? h('small', { class: 'dica' + (RPG.mundo.restante(c, m) <= 360 ? ' ms-urg' : '') }, '⏳ Prazo: ' + RPG.mundo.textoPrazo(RPG.mundo.restante(c, m))) : null,
        m.descricao ? h('p', { class: 'missao-desc' }, m.descricao) : null,
        (m.etapas || []).length
          ? h(
              'ul',
              { class: 'etapas' },
              m.etapas.map((x) =>
                h('li', {}, h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!x.feita, disabled: m.status !== 'ativa', onChange: (e) => ((x.feita = e.target.checked), registrar((x.feita ? 'Etapa cumprida: ' : 'Etapa reaberta: ') + x.texto + ` (${m.titulo})`), ctx.mudou(), refazer()) }), ' ', h('span', { class: x.feita ? 'etapa-feita' : '' }, x.texto)))
              )
            )
          : null,
        h(
          'div',
          { class: 'missao-acoes' },
          m.status === 'ativa'
            ? h(
                'button',
                {
                  type: 'button', class: 'btn pequeno primario',
                  onClick: async () => {
                    if (pend && !(await RPG.confirmar(`Ainda há ${pend} etapa(s) pendente(s). Concluir a missão mesmo assim?`, 'Concluir'))) return;
                    const l = concluir(m);
                    RPG.toast('Missão concluída!' + (l.length ? ' ' + l.join(' · ') : ''));
                    ctx.mudou();
                    refazer();
                  },
                },
                'Concluir'
              )
            : null,
          m.status === 'ativa'
            ? h('button', { type: 'button', class: 'btn pequeno', title: 'Definir um prazo: o jogo avisa quando faltar 1 dia, 6h e quando esgotar', onClick: () => {
                const rest = RPG.mundo.restante(c, m);
                const di = h('input', { type: 'number', min: 0, max: 365, value: rest > 0 ? Math.floor(rest / 1440) : 3, class: 'we-peso' });
                const ho = h('input', { type: 'number', min: 0, max: 23, value: rest > 0 ? Math.floor((rest % 1440) / 60) : 0, class: 'we-peso' });
                RPG.modal({ titulo: '⏳ Prazo da missão', corpo: h('div', { class: 'marca-form' }, h('p', { class: 'dica' }, 'Quanto tempo o grupo tem, a partir de agora. Zero nos dois campos remove o prazo.'), h('label', {}, 'Dias', di), h('label', {}, 'Horas', ho)),
                  botoes: [{ texto: 'Cancelar' }, { texto: 'Salvar', tipo: 'primario', onClick: () => { RPG.mundo.definirPrazo(c, m, parseInt(di.value, 10) || 0, parseInt(ho.value, 10) || 0); registrar(m.prazo ? `Prazo da missão "${m.titulo}": ${RPG.mundo.textoPrazo(RPG.mundo.restante(c, m))}` : `Prazo removido: ${m.titulo}`); ctx.mudou(); setTimeout(refazer, 0); } }] });
              } }, '⏳ Prazo')
            : null,
          h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { if (await RPG.confirmar(`Remover a missão "${m.titulo}" do diário?`, 'Remover')) (c.missoes.splice(c.missoes.indexOf(m), 1), ctx.mudou(), refazer()); } }, 'Remover')
        )
      );
    };
    // missões da Wiki ainda não aceitas + eventos manuais
    function secaoDisponiveis() {
      const aceitas = new Set((c.missoes || []).map((m) => m.wikiRef));
      const wm = c.wiki.secoes.filter((x) => x.tipo === 'missoes').flatMap((x) => x.categorias.flatMap((k) => k.entradas)).filter((e) => !aceitas.has(e.id));
      const ev = RPG.eventos.manuais();
      if (!wm.length && !ev.length) return null;
      return h(
        'section',
        {},
        h('h3', {}, 'Mestre solo'),
        h('p', { class: 'dica' }, 'Atalhos para conduzir a história sem sair do Diário.'),
        wm.length
          ? h('div', { class: 'ms-bloco' }, h('strong', {}, 'Aceitar missão da Wiki'), wm.map((e) => h('div', { class: 'bkp-linha' }, h('span', {}, e.nome), h('button', { type: 'button', class: 'btn pequeno', onClick: () => (aceitarDaWiki(e, 'Diário'), ctx.mudou(), refazer()) }, 'Aceitar'))))
          : null,
        ev.length
          ? h('div', { class: 'ms-bloco' }, h('strong', {}, 'Eventos manuais'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => (RPG.eventos.sortearManual(), setTimeout(refazer, 300)) }, '🎲 Sortear um'), ev.map((e) => h('div', { class: 'bkp-linha' }, h('span', {}, e.nome), h('button', { type: 'button', class: 'btn pequeno', onClick: () => (RPG.eventos.disparar1(e), setTimeout(refazer, 300)) }, 'Disparar'))))
          : null
      );
    }
    function refazer() {
      raiz.replaceChildren(
        h(
          'div',
          { class: 'diario' },
          h('h2', { class: 'diario-t' }, 'Diário'),
          h('section', {}, h('h3', {}, 'Missões ativas'), ativas.length ? ativas.map(cartao) : h('p', { class: 'vazio' }, 'Nenhuma missão ativa. Pergunte nos locais do Mapa: "Tem alguma missão para mim?"')),
          feitas.length ? h('section', {}, h('h3', {}, 'Concluídas'), feitas.map(cartao)) : null,
          secaoDisponiveis(),
          RPG.cronica.secao(c, ctx)
        )
      );
    }
    // recalcula as listas ao redesenhar
    const base = refazer;
    refazer = function () {
      ativas.length = 0; feitas.length = 0;
      (c.missoes || []).forEach((m) => (m.status === 'ativa' ? ativas : feitas).push(m));
      base();
    };
    refazer();
  }

  RPG.diario = { registrar, darOuro, missaoDe, aceitar, aceitarDaWiki, concluir, ouroChip, render, ativa };
})();
