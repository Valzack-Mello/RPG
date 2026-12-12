// Página da Raça na Wiki (1.59): abas Visão geral · Mecânicas · Criação · Estados.
// Mecânicas viram cards (arte preenchendo o quadro; sem arte, um ícone por tipo), com filtros e um card grande ao clicar.
// Este arquivo só DESENHA: não muda dados da Wiki (editar continua pelos formulários de sempre).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, norm } = RPG;
  const camp = () => RPG.getCamp();

  const sem = (t) => norm(String(t || '')).replace(/[^a-z]/g, '');
  const ICONE_TAG = { ataque: '💥', defesa: '🛡️', efeito: '🌀', cura: '💊', especial: '⭐', arma: '🗡️', implante: '🦾', consumivel: '🧴' };
  const ICONE_BONUS = [[/armadura/, '🛡️'], [/vida/, '❤️'], [/iniciativa/, '⚡'], [/capacidade|peso/, '🎒']];

  // ícone do card quando não há imagem: pelo primeiro efeito, pelo bônus, pela tag ou pela seção
  function iconeDe(e, sx) {
    const C = RPG.blocos.CONDICOES || {};
    const ef = (e.efeitosExtra || []).concat(e.condicao ? [e.condicao] : []).find((x) => x && x.tipo !== 'Ganhar recurso' && C[x.tipo]);
    if (ef) return C[ef.tipo].ic;
    const b = (e.bonus || [])[0];
    if (b) {
      const m = ICONE_BONUS.find(([re]) => re.test(norm(b.pericia || '')));
      return m ? m[1] : '🧪';
    }
    if (ICONE_TAG[sem(e.tag)]) return ICONE_TAG[sem(e.tag)];
    return sx.id === 'implantes' ? '🦾' : sx.id === 'tracos' ? '🎭' : sx.tipo === 'magias' ? '✨' : '✨';
  }

  // selos do card: dano, custos, efeitos, bônus (no máximo 4; o resto fica no card grande)
  function selosDe(e) {
    const C = RPG.blocos.CONDICOES || {};
    const out = [];
    const campos = (e.campos || []).filter((k) => String(k.valor == null ? '' : k.valor).trim() !== '');
    const dano = campos.find((k) => /^dano/i.test(String(k.rotulo).trim()));
    const tipo = campos.find((k) => /^tipo/i.test(String(k.rotulo).trim()));
    if (dano) out.push({ t: `${dano.valor}${tipo ? ' ' + tipo.valor : ''}` });
    for (const c of e.custos || []) {
      if (c.tipo === 'recurso') out.push({ t: `⚡${c.valor} ${c.recurso}`, k: 'custo' });
      else if (c.tipo === 'recarga') out.push({ t: `⏳ ${c.valor} rod.`, k: 'custo' });
      else if (c.tipo === 'vida') out.push({ t: `❤️ ${c.valor} Vida`, k: 'custo' });
      else if (c.tipo === 'usos') out.push({ t: `↻ ${c.valor}/batalha`, k: 'custo' });
      else out.push({ t: `⚡ ${c.tipo}`, k: 'custo' });
    }
    for (const b of e.bonus || []) out.push({ t: `${Number(b.valor) > 0 ? '+' : ''}${b.valor} ${b.pericia}` });
    for (const x of (e.efeitosExtra || []).concat(e.condicao ? [e.condicao] : [])) {
      if (!x) continue;
      const ic = (C[x.tipo] || { ic: '✨' }).ic;
      out.push({ t: `${ic} ${x.tipo === 'Ganhar recurso' ? '+' + x.valor + ' ' + x.recurso : x.tipo}${Number(x.chance) > 0 && Number(x.chance) < 100 ? ' ' + x.chance + '%' : ''}` });
    }
    if (e.passiva) out.unshift({ t: 'PASSIVA', k: 'passiva' });
    if (e.verso) out.push({ t: '↻ Verso' });
    return out;
  }

  // o que vale para a raça: Implantes, Traços e Magias de mecânica (mesma regra da criação do personagem)
  function coletar(raca) {
    const blocos = [];
    for (const sx of camp().wiki.secoes.filter((y) => y.tipo === 'mecanicas' || y.tipo === 'magias')) {
      for (const k of sx.categorias) {
        if (sx.tipo === 'magias' && !k.mecanica) continue;
        if (raca && (raca.listasFora || []).includes(sx.id + '|' + k.id + '|')) continue; // lista que o editor da raça tirou (✕)
        const uteis = k.entradas.filter((e) => !(e.usa || []).length || (raca && e.usa.includes(raca.id)));
        if (uteis.length) blocos.push({ sx, k, itens: uteis, lado: /positiv/.test(sem(k.nome)) ? 'p' : /negativ/.test(sem(k.nome)) ? 'n' : '' });
      }
    }
    return blocos;
  }

  // avisos úteis para quem cria raças
  function saude(raca, blocos) {
    const av = [];
    const recs = new Set((raca.recursos || []).map((r) => norm(r.nome)));
    const embutidos = new Set(['vida', 'armadura', 'furia', 'autodestruicao']);
    const todas = blocos.flatMap((b) => b.itens.map((e) => [b, e]));
    for (const [, e] of todas) {
      const falta = new Set();
      for (const c of e.custos || []) if (c.tipo === 'recurso' && c.recurso && !recs.has(norm(c.recurso)) && !embutidos.has(norm(c.recurso))) falta.add(c.recurso);
      for (const x of e.efeitosExtra || []) if (x.tipo === 'Ganhar recurso' && x.recurso && !recs.has(norm(x.recurso)) && !embutidos.has(norm(x.recurso))) falta.add(x.recurso);
      if (falta.size) av.push({ n: 'er', t: `"${e.nome}" usa ${[...falta].join(', ')}, mas esta raça não tem esse recurso.` });
    }
    if (!todas.length) av.push({ n: 'av', t: 'Nenhuma magia, traço ou implante vale para esta raça ainda. Crie em Magias, Traços ou Implantes e marque esta raça em "Raças que podem usar".' });
    if (blocos.length && !blocos.some((b) => b.lado === 'p')) av.push({ n: 'av', t: 'Esta raça não tem Traços Positivos.' });
    const semImg = todas.filter(([, e]) => !e.imagem).length;
    if (!av.some((a) => a.n === 'er') && todas.length) av.unshift({ n: 'ok', t: 'Tudo o que as mecânicas usam existe nos recursos da raça.' });
    return { av, total: todas.length + (raca.imagem ? 1 : 0), comArte: todas.length - semImg + (raca.imagem ? 1 : 0), semImg };
  }

  // ---------- card ----------
  function card(e, sx, aoClicar, k) {
    const tag = sem(e.tag);
    const selos = selosDe(e);
    const neg = sx.id === 'tracos' && /negativ/.test(sem((k && k.nome) || ''));
    const el = h('button', { type: 'button', class: 'rc-card rc-t-' + (tag || 'sem') + (neg ? ' rc-neg' : '') + (e.corCard ? ' rc-cor' : ''), title: e.nome, onClick: aoClicar },
      e.imagem ? h('img', { class: 'rc-img', src: e.imagem, alt: '', loading: 'lazy', decoding: 'async' }) : h('div', { class: 'rc-ic' }, iconeDe(e, sx)),
      e.tag && sx.id !== 'tracos' ? h('span', { class: 'rc-tag' }, e.tag) : null,
      h('div', { class: 'rc-nome' }, e.nome || 'Sem nome'),
      h('div', { class: 'rc-base' },
        e.descricao ? h('div', { class: 'rc-desc' }, e.descricao) : null,
        h('div', { class: 'rc-selos' }, ...selos.slice(0, 4).map((s) => h('b', { class: s.k || '' }, s.t)), selos.length > 4 ? h('b', {}, '+' + (selos.length - 4)) : null)));
    if (e.corCard) el.style.setProperty('--c', e.corCard);
    return el;
  }

  // card grande (clique): arte à esquerda, informações à direita
  function cardGrande(e, sx, k, ir) {
    const selos = selosDe(e);
    const campos = (e.campos || []).filter((c) => String(c.valor == null ? '' : c.valor).trim() !== '');
    const esq = h('div', { class: 'rc-card rc-grande rc-t-' + (sem(e.tag) || 'sem') },
      e.imagem ? h('img', { class: 'rc-img', src: e.imagem, alt: '' }) : h('div', { class: 'rc-ic' }, iconeDe(e, sx)));
    const dir = h('div', { class: 'rc-gr-inf' },
      e.tag ? h('div', { class: 'rc-gr-tag' }, e.tag) : null,
      e.descricao ? h('p', {}, e.descricao) : null,
      campos.length ? h('dl', { class: 'rc-gr-campos' }, ...campos.flatMap((c) => [h('dt', {}, c.rotulo), h('dd', {}, String(c.valor))])) : null,
      selos.length ? h('div', { class: 'rc-selos grande' }, ...selos.map((s) => h('b', { class: s.k || '' }, s.t))) : null,
      e.verso ? h('div', { class: 'rc-verso' }, h('b', {}, '↻ Verso: ' + (e.verso.nome || '')), e.verso.descricao ? h('p', {}, e.verso.descricao) : null) : null,
      h('small', { class: 'dica' }, `${sx.nome} › ${k.nome}`));
    RPG.modal({
      titulo: e.nome || 'Sem nome', classe: 'rc-modal', corpo: h('div', { class: 'rc-gr' }, esq, dir),
      botoes: [{ texto: 'Abrir na seção para editar', tipo: 'primario', onClick: () => ir(sx.id, k.id) }, { texto: 'Fechar' }],
    });
  }

  // ---------- as abas ----------
  // opts: { raca, cat, est, ir, estadosChips, onAba }
  function criar(opts) {
    const { raca, est, ir } = opts;
    const blocos = coletar(raca);
    const total = blocos.reduce((a, b) => a + b.itens.length, 0);
    const abas = [['visao', '📖 Visão geral'], ['mec', '🧩 Mecânicas', total + ((opts.cat && opts.cat.grupos) || []).reduce((a, g) => a + (g.entradas || []).length, 0)], ['cri', '🧭 Criação'], ['est', '🌡️ Estados']];
    est.abaRaca = abas.some(([id]) => id === est.abaRaca) ? est.abaRaca : 'mec';
    const paineis = {};
    const nav = h('nav', { class: 'rc-abas', role: 'tablist' });
    const nGr = ((opts.cat && opts.cat.grupos) || []).reduce((a, g) => a + (g.entradas || []).length, 0);
    const legado = h('details', { class: 'rc-legado', open: true, hidden: true }, h('summary', {}, '📚 Listas da raça ', h('small', {}, nGr + (nGr === 1 ? ' entrada' : ' entradas'))));
    const raiz = h('div', { class: 'rc-pagina' }, nav);
    const mostrar = (id) => {
      est.abaRaca = id;
      nav.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.a === id); b.setAttribute('aria-selected', b.dataset.a === id ? 'true' : 'false'); });
      for (const [k, p] of Object.entries(paineis)) p.hidden = k !== id;
      if (!paineis[id].dataset.pronto) { paineis[id].dataset.pronto = '1'; desenhar[id] && desenhar[id](); }
    };
    for (const [id, nome, n] of abas) {
      nav.append(h('button', { type: 'button', role: 'tab', 'data-a': id, class: 'rc-aba', onClick: () => mostrar(id) }, nome, n != null ? h('span', { class: 'rc-n' }, String(n)) : null));
      paineis[id] = h('section', { class: 'rc-painel', role: 'tabpanel', hidden: true });
      raiz.append(paineis[id]);
      if (id === 'mec') paineis[id].append(legado);
    }

    const desenhar = {
      // ----- Visão geral -----
      visao() {
        const p = paineis.visao;
        const s = saude(raca, blocos);
        const recs = raca.recursos || [];
        p.append(h('div', { class: 'rc-cols' },
          h('div', { class: 'rc-bx' },
            h('h3', {}, 'História e cultura'),
            raca.historia ? h('p', { class: 'rc-historia' }, raca.historia) : h('p', { class: 'vazio' }, 'Ainda sem história. Em Editar › Identidade você escreve a origem, os costumes e como a raça vê o mundo.'),
            recs.length ? h('h3', { style: 'margin-top:16px' }, 'Recursos') : null,
            recs.length ? h('div', { class: 'rc-recs' }, ...recs.map((r) => h('div', { class: 'rc-rec' }, h('strong', { style: `color:${r.cor || 'inherit'}` }, r.nome),
              h('span', { class: 'rc-cx' }, ...Array.from({ length: Math.min(12, Number(r.total) || 0) }, () => h('u', { style: `--c:${r.cor || '#d4a94f'};${r.modo === 'enche' ? '' : 'background:' + (r.cor || '#d4a94f')}` }))),
              h('small', {}, `${r.modo === 'enche' ? 'começa vazia e enche' : 'começa cheia e se gasta'} · ${({ batalha: 'volta a cada batalha', descanso: 'volta no descanso', rodada: 'muda a cada rodada', nunca: 'não volta sozinha' })[r.recupera] || r.recupera || ''}`)))) : null),
          h('div', { class: 'rc-bx' },
            h('h3', {}, 'Saúde da raça'),
            ...s.av.map((a) => h('div', { class: 'rc-aviso ' + a.n }, (a.n === 'ok' ? '✅ ' : a.n === 'er' ? '⛔ ' : '⚠️ ') + a.t)),
            s.semImg ? h('div', { class: 'rc-aviso av' }, `⚠️ ${s.semImg} entrada(s) sem imagem (usam um ícone por enquanto).`) : null,
            h('div', { class: 'dica' }, `Artes: ${s.comArte} de ${s.total}`), h('div', { class: 'rc-prog' }, h('i', { style: `width:${s.total ? Math.round((s.comArte / s.total) * 100) : 0}%` })))));
      },
      // ----- Mecânicas (cards) -----
      mec() {
        let passosCache = null;
        const regraDe = (g) => {
          if (g.id === 'tracos') return 'Cada traço positivo tem um negativo: é o preço da vantagem.';
          if (passosCache == null) { try { passosCache = RPG.criacao.passos(raca, RPG.modelo.especsDaRaca(raca)); } catch (err) { passosCache = []; } }
          const st = passosCache.find((x) => sem(x.nome) === sem(g.nome)) || passosCache.find((x) => sem(x.nome).includes(sem(g.nome)) || sem(g.nome).includes(sem(x.nome)));
          return st ? `Na criação: ${st.min ? 'obrigatório' : 'opcional'}, escolha ${st.max > 1 ? 'até ' + st.max : '1'}.` : '';
        };
        const resumoDe = (itens) => {
          const soma = new Map(), custo = new Map();
          for (const e of itens) {
            for (const b of e.bonus || []) { const v = parseFloat(b.valor); if (b.pericia && Number.isFinite(v)) soma.set(b.pericia, (soma.get(b.pericia) || 0) + v); }
            for (const c of e.custos || []) if (c.tipo === 'recurso' && c.recurso) { const v = parseFloat(c.valor) || 0; const x = custo.get(c.recurso) || [v, v]; x[0] = Math.min(x[0], v); x[1] = Math.max(x[1], v); custo.set(c.recurso, x); }
          }
          return [...soma].filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${k}`).concat([...custo].map(([k, [a2, b2]]) => `⚡ ${a2 === b2 ? a2 + ' ' + k + ' cada' : a2 + '–' + b2 + ' ' + k}`));
        };
        const p = paineis.mec;
        const filtros = h('div', { class: 'rc-filtros' });
        const corpo = h('div', { class: 'rc-corpo' });
        // um filtro por categoria; Traços Positivos e Negativos juntam-se em "Traços"
        const grupos = [];
        for (const b of blocos) {
          const id = b.lado ? 'tracos' : b.sx.id + '/' + b.k.id;
          let g = grupos.find((x) => x.id === id);
          if (!g) grupos.push((g = { id, nome: b.lado ? 'Traços' : b.k.nome || b.sx.nome, ic: b.lado ? '🎭' : b.sx.id === 'implantes' ? '🦾' : '✨', blocos: [] }));
          g.blocos.push(b);
        }
        const tags = [...new Set(blocos.flatMap((b) => b.itens.map((e) => e.tag).filter(Boolean)).filter((t) => !/traco|trago/.test(sem(t))))];
        est.rcCat = est.rcCat || 'todas';
        est.rcTag = est.rcTag || '';
        const desenharCorpo = () => {
          if (!total) { filtros.replaceChildren(); filtros.hidden = true; corpo.replaceChildren(); corpo.hidden = true; return; }
          filtros.replaceChildren(
            h('button', { type: 'button', class: 'rc-f' + (est.rcCat === 'todas' && !est.rcTag ? ' on' : ''), onClick: () => ((est.rcCat = 'todas'), (est.rcTag = ''), desenharCorpo()) }, 'Todas'),
            ...grupos.map((g) => h('button', { type: 'button', class: 'rc-f' + (est.rcCat === g.id ? ' on' : ''), onClick: () => ((est.rcCat = est.rcCat === g.id ? 'todas' : g.id), desenharCorpo()) }, `${g.ic} ${g.nome}`, h('small', {}, String(g.blocos.reduce((a, b) => a + b.itens.length, 0))))),
            tags.length ? h('span', { class: 'rc-sep' }) : null,
            ...tags.map((t) => h('button', { type: 'button', class: 'rc-f' + (est.rcTag === t ? ' on' : ''), onClick: () => ((est.rcTag = est.rcTag === t ? '' : t), desenharCorpo()) }, t)));
          const filhos = [];
          for (const g of grupos) {
            if (est.rcCat !== 'todas' && est.rcCat !== g.id) continue;
            const ok = (e) => !est.rcTag || sem(e.tag) === sem(est.rcTag);
            const itens = g.blocos.flatMap((b) => b.itens.filter(ok));
            if (!itens.length) continue;
            const secao = g.blocos[0];
            const lista = (bs) => h('div', { class: 'rc-grade' }, ...bs.flatMap((b) => b.itens.filter(ok).map((e) => card(e, b.sx, () => cardGrande(e, b.sx, b.k, ir), b.k))));
            const pos = g.blocos.filter((b) => b.lado === 'p'), neg = g.blocos.filter((b) => b.lado === 'n');
            const regra = regraDe(g);
            const pill = resumoDe(itens);
            const interno = g.id === 'tracos' && pos.length && neg.length
              ? h('div', { class: 'rc-par' },
                  h('div', { class: 'rc-pos' }, h('h4', {}, '＋ Positivos'), lista(pos)),
                  h('div', { class: 'rc-meio' }, h('em', {}, '⚖️'), h('span', {}, 'o preço')),
                  h('div', { class: 'rc-neg-col' }, h('h4', {}, '－ Negativos'), lista(neg)))
              : lista(g.blocos);
            filhos.push(h('section', { class: 'rc-pag' },
              h('div', { class: 'rc-pag-topo' }, h('h3', {}, `${g.ic} ${g.nome}`), h('span', { class: 'rc-pag-n' }, String(itens.length)),
                h('button', { type: 'button', class: 'btn pequeno', title: 'Criar e editar na seção ' + secao.sx.nome, onClick: () => ir(secao.sx.id, secao.k.id) }, 'Abrir em ' + secao.sx.nome + ' ›')),
              regra ? h('p', { class: 'rc-regra' }, regra) : null,
              pill.length ? h('div', { class: 'rc-resumo' }, ...pill.map((t) => h('span', {}, t))) : null,
              interno));
          }
          corpo.replaceChildren(...(filhos.length ? filhos : [h('p', { class: 'vazio' }, total ? 'Nada com esse filtro.' : 'Nada nas seções Implantes, Traços ou nas Magias de mecânica vale para esta raça ainda. Crie por lá e marque esta raça em "Raças que podem usar".')]));
        };
        desenharCorpo();
        p.prepend(filtros, corpo);
      },
      // ----- Criação: o que o jogador vê ao criar -----
      cri() {
        const p = paineis.cri;
        let passos = [];
        try { passos = RPG.criacao.passos(raca, RPG.modelo.especsDaRaca(raca)); } catch (err) { passos = []; }
        p.append(h('div', { class: 'rc-bx' }, h('h3', {}, 'O que o jogador vê ao criar um ' + (raca.nome || 'personagem')),
          passos.length ? h('div', { class: 'rc-trilha' }, ...passos.map((s, i) => h('div', { class: 'rc-passo', 'data-n': String(i + 1) },
            h('b', {}, s.nome),
            h('small', {}, (s.min ? 'Obrigatório' : 'Opcional') + ' · escolha ' + (s.max > 1 ? `até ${s.max}` : '1') + (s.ajuda ? ' · ' + s.ajuda : '')),
            h('div', { class: 'rc-ops' }, ...s.opcoes.slice(0, 8).map((o2) => h('span', {}, o2.nome || '?')), s.opcoes.length > 8 ? h('span', {}, '+' + (s.opcoes.length - 8)) : null))))
            : h('p', { class: 'vazio' }, 'Nenhuma etapa de escolha. O personagem sai só com o que a raça dá.'),
          h('p', { class: 'dica' }, 'Para mudar a ordem e as regras das etapas: Editar › Criação.')));
      },
      // ----- Estados -----
      est() {
        const p = paineis.est;
        const r = RPG.medidores.resumoRaca(raca);
        p.append(h('div', { class: 'rc-bx' },
          r.nVitais ? h('h3', {}, 'Essenciais') : null, r.nVitais ? h('div', { class: 'raca-chips' }, ...r.vitais) : null,
          r.nOutros ? h('h3', { style: 'margin-top:14px' }, 'Bem-estar') : null, r.nOutros ? h('div', { class: 'raca-chips' }, ...r.outros) : null,
          !r.nVitais && !r.nOutros ? h('p', { class: 'vazio' }, 'Esta raça não tem Estados.') : null,
          h('p', { class: 'dica' }, 'Para criar ou mudar Estados e gatilhos: Editar › Estados.')));
      },
    };
    raiz.legado = legado; // a Wiki coloca aqui as "listas da raça" antigas (aba Mecânicas)
    raiz.abrir = mostrar;
    raiz.mostrarInicial = () => mostrar(est.abaRaca);
    return raiz;
  }

  // Ilustração da raça (1.60): grande, no lado direito da página, como num livro de RPG.
  // A engrenagem (canto inferior direito) muda opacidade, tamanho, esmaecer e efeitos; fica salvo na raça (arteCfg).
  const ARTE_PADRAO = { op: 100, larg: 40, borda: 35, pos: 0, pb: 0, sepia: 0, brilho: 100, blur: 0, espelhar: false, hover: 'realcar', bordaD: 0 };
  const HOVERS = [['nenhum', 'Nenhum'], ['realcar', 'Realçar (opacidade total e brilho)'], ['cor', 'Revelar a cor (tira P&B, sépia e desfoque)'], ['zoom', 'Zoom suave'], ['mouse', 'Acompanhar o mouse']];
  function arte(raca, mudou) {
    const cfg = () => Object.assign({}, ARTE_PADRAO, raca.arteCfg || {});
    const img = h('img', { class: 'rc-arte-img', alt: '' });
    const pop = h('div', { class: 'rc-arte-pop oculto' });
    const engr = h('button', { type: 'button', class: 'rc-arte-eng', title: 'Ilustração: opacidade e efeitos', onClick: () => pop.classList.toggle('oculto') }, '⚙');
    const arq = h('input', { type: 'file', accept: 'image/*', class: 'oculto', onChange: async (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      try { RPG.aplicarImagem(raca, await RPG.importarImagem(f)); mudou(); raiz.atualizar(); } catch (err) { RPG.toast('Não consegui ler essa imagem.'); }
    } });
    const dentro = h('div', { class: 'rc-arte-in' }, img, h('div', { class: 'rc-arte-ferr' }, pop, engr, arq));
    const raiz = h('div', { class: 'rc-arte' }, dentro);
    const aplicar = () => {
      const c = cfg();
      raiz.style.setProperty('--aw', c.larg + '%');
      raiz.style.setProperty('--a-op', String(c.op / 100));
      raiz.style.setProperty('--a-fil', `grayscale(${c.pb}%) sepia(${c.sepia}%) brightness(${c.brilho}%)${c.blur ? ` blur(${c.blur}px)` : ''}`);
      raiz.style.setProperty('--a-sx', c.espelhar ? '-1' : '1');
      raiz.className = raiz.className.replace(/\brc-h-\S+/g, '').trim() + ' rc-h-' + c.hover;
      img.style.objectPosition = `50% ${c.pos}%`;
      const m = `linear-gradient(to right, transparent 0, #000 ${c.borda}%), linear-gradient(to left, transparent 0, #000 ${c.bordaD}%), linear-gradient(to top, transparent 0, #000 12%)`;
      img.style.webkitMaskImage = m; img.style.maskImage = m;
      img.style.webkitMaskComposite = 'source-in'; img.style.maskComposite = 'intersect';
      raiz.classList.toggle('vazia', !raca.imagem);
    };
    const slider = (rot, k, min, max, un) => {
      const v = h('b', {}, cfg()[k] + un);
      const inp = h('input', { type: 'range', min: String(min), max: String(max), value: String(cfg()[k]), onInput: (ev) => { raca.arteCfg = Object.assign({}, raca.arteCfg || {}, { [k]: Number(ev.target.value) }); v.textContent = ev.target.value + un; aplicar(); }, onChange: () => mudou() });
      return h('label', { class: 'rc-arte-lin' }, h('span', {}, rot, ' ', v), inp);
    };
    const montarPop = () => pop.replaceChildren(
      h('div', { class: 'rc-arte-tit' }, 'Ilustração da raça'),
      slider('Opacidade', 'op', 5, 100, '%'),
      slider('Tamanho (largura)', 'larg', 20, 65, '%'),
      slider('Esmaecer a borda esquerda', 'borda', 0, 90, '%'),
      slider('Esmaecer a borda direita', 'bordaD', 0, 90, '%'),
      slider('Enquadramento (cima ↔ baixo)', 'pos', 0, 100, '%'),
      h('div', { class: 'rc-arte-sub' }, 'Efeitos'),
      slider('Preto e branco', 'pb', 0, 100, '%'),
      slider('Sépia', 'sepia', 0, 100, '%'),
      slider('Brilho', 'brilho', 40, 160, '%'),
      slider('Desfoque', 'blur', 0, 8, 'px'),
      h('label', { class: 'rc-arte-lin' }, h('span', {}, 'Ao passar o mouse na imagem'),
        h('select', { onChange: (ev) => { raca.arteCfg = Object.assign({}, raca.arteCfg || {}, { hover: ev.target.value }); aplicar(); mudou(); } }, ...HOVERS.map(([v, t]) => h('option', { value: v, selected: cfg().hover === v }, t)))),
      h('label', { class: 'rc-arte-chk' }, h('input', { type: 'checkbox', checked: cfg().espelhar, onChange: (ev) => { raca.arteCfg = Object.assign({}, raca.arteCfg || {}, { espelhar: ev.target.checked }); aplicar(); mudou(); } }), ' Espelhar'),
      h('div', { class: 'rc-arte-bt' },
        h('button', { type: 'button', class: 'btn pequeno', onClick: () => arq.click() }, raca.imagem ? '🖼️ Trocar imagem' : '🖼️ Carregar imagem'),
        h('button', { type: 'button', class: 'btn pequeno', onClick: () => { delete raca.arteCfg; mudou(); montarPop(); aplicar(); } }, '↺ Restaurar')));
    dentro.addEventListener('mousemove', (ev) => {
      if (cfg().hover !== 'mouse') return;
      const r = dentro.getBoundingClientRect();
      raiz.style.setProperty('--mx', (((ev.clientX - r.left) / r.width - 0.5) * -22).toFixed(1) + 'px');
      raiz.style.setProperty('--my', (((ev.clientY - r.top) / r.height - 0.5) * -22).toFixed(1) + 'px');
    });
    dentro.addEventListener('mouseleave', () => { raiz.style.setProperty('--mx', '0px'); raiz.style.setProperty('--my', '0px'); });
    // vai até a borda da janela: mede quanto falta entre o "livro" e a borda direita da área rolável
    const ajustar = () => {
      const livro = raiz.parentNode;
      if (!livro) return;
      let a = livro.parentNode;
      while (a && a !== document.body && !/(auto|scroll)/.test(getComputedStyle(a).overflowY)) a = a.parentNode;
      const dir = a && a !== document.body ? a.getBoundingClientRect().right - (a.offsetWidth - a.clientWidth) : document.documentElement.clientWidth;
      raiz.style.setProperty('--ex', Math.max(0, Math.round(dir - livro.getBoundingClientRect().right)) + 'px');
    };
    const quandoMuda = () => { if (!raiz.isConnected) { window.removeEventListener('resize', quandoMuda); return; } ajustar(); };
    window.addEventListener('resize', quandoMuda);
    raiz.atualizar = () => {
      requestAnimationFrame(ajustar);
      const tem = !!raca.imagem;
      if (tem) img.src = raca.imagem; else img.removeAttribute('src');
      raiz.classList.toggle('vazia', !tem);
      if (raiz.parentNode) raiz.parentNode.classList.toggle('tem-arte', tem);
      montarPop();
      aplicar();
    };
    return raiz;
  }

  RPG.racaPagina = { criar, iconeDe, selosDe, arte };
})();
