// Criação do personagem: etapas montadas por você em Wikis > Raças (ordem, quantas opções, etapas compartilhadas),
// e o assistente "Etapa X de Y" que a ficha usa ao escolher uma raça.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, norm } = RPG;
  const camp = () => RPG.getCamp();
  const biblioteca = () => camp().wiki.etapas || (camp().wiki.etapas = []);
  const copia = (x) => JSON.parse(JSON.stringify(x));

  // ---------- as etapas ----------
  // Sem personalização, a raça usa o que o programa sempre fez: o que é obrigatório primeiro, depois os opcionais, e a Profissão.
  function padrao(e, especs) {
    especs = especs || RPG.modelo.especsDaRaca(e);
    const ordem = [...especs].sort((a, b) => !!a.opcional - !!b.opcional);
    const l = ordem
      .filter((sp) => sp.escolherUm || sp.opcional)
      .map((sp) => ({ id: 'auto-' + sp.chave, nome: sp.titulo, fonte: { tipo: 'lista', chave: sp.chave }, min: sp.escolherUm ? 1 : 0, max: 1, ajuda: sp.escolherUm ? 'Escolha só um.' : 'Escolha uma opção ou pule.' }));
    l.push({ id: 'auto-prof', nome: 'Profissão', fonte: { tipo: 'profissao' }, min: 1, max: 1 });
    // raças de demônios: primeiro o pacto (qual demônio), depois uma magia desse pacto
    if (e.escolhePacto && RPG.wiki.demonios().length) {
      l.unshift(
        { id: 'auto-pacto', nome: 'Pacto', fonte: { tipo: 'pacto' }, min: 1, max: 1, ajuda: 'Escolha o demônio do seu pacto: ele define as magias e habilidades que você terá.' },
        { id: 'auto-magia-pacto', nome: 'Magia do pacto', fonte: { tipo: 'magiaPacto' }, min: 1, max: 1, ajuda: 'Escolha a magia inicial do pacto que você fez.' }
      );
    }
    return l;
  }
  const efetivas = (e, especs) => (Array.isArray(e.etapas) ? e.etapas : padrao(e, especs));

  // transforma uma etapa em algo que o assistente entende (ou null se não há o que escolher)
  function resolver(e, et, especs) {
    const d = et.comumId ? biblioteca().find((x) => x.id === et.comumId) : et;
    if (!d) return null;
    const f = d.fonte || {};
    let opcoes = [];
    let destino = null;
    let nome = d.nome;
    if (f.tipo === 'profissao') {
      opcoes = camp().wiki.secoes.filter((s) => s.tipo === 'profissoes').flatMap((s) => s.categorias.flatMap((c) => c.entradas));
      destino = { tipo: 'prof' };
      nome = nome || 'Profissão';
    } else if (f.tipo === 'pacto') {
      opcoes = RPG.wiki.demonios().map((dm) => ({ id: 'pacto-' + dm.cat.id, nome: dm.nome, tag: dm.pacto, descricao: dm.descricao, imagem: dm.imagem, campos: dm.pacto ? [{ rotulo: 'Pacto', valor: dm.pacto }] : [], _demonio: dm }));
      destino = { tipo: 'pacto' };
      nome = nome || 'Pacto';
    } else if (f.tipo === 'magiaPacto') {
      // as opções dependem do demônio escolhido: o assistente preenche quando o jogador escolhe o pacto
      if (!RPG.wiki.demonios().length) return null;
      return { id: et.id, nome: nome || 'Magia do pacto', ajuda: d.ajuda || '', min: d.min || 0, max: d.max || 1, min0: d.min || 0, max0: d.max || 1, opcoes: [], destino: { tipo: 'magiaPacto' }, comum: !!et.comumId };
    } else if (f.tipo === 'categoria') {
      opcoes = RPG.wiki.listaEntradas({ secao: f.secao, categoria: f.categoria });
      destino = { tipo: 'cat', secao: f.secao, categoria: f.categoria };
    } else {
      const sp = f.chave ? especs.find((s) => s.chave === f.chave) : especs.find((s) => norm(s.titulo) === norm(f.grupoNome || ''));
      if (!sp) return null;
      opcoes = RPG.wiki.listaEntradas({ secao: sp.secaoWiki, categoria: sp.categoriaWiki, grupo: sp.grupoWiki, raca: e });
      destino = { tipo: 'spec', chave: sp.chave };
      nome = nome || sp.titulo;
    }
    if (!opcoes.length) return null;
    const max = Math.min(d.max || 1, opcoes.length);
    const min = Math.min(d.min || 0, max);
    return { id: et.id, nome: nome || 'Etapa', ajuda: d.ajuda || '', min, max, opcoes, destino, comum: !!et.comumId };
  }
  const passos = (e, especs) => {
    const l = efetivas(e, especs).map((et) => resolver(e, et, especs)).filter(Boolean);
    return l.some((p) => p.destino.tipo === 'pacto') ? l : l.filter((p) => p.destino.tipo !== 'magiaPacto'); // sem escolher o pacto não há magia do pacto
  };

  // ---------- o assistente (etapas nomeadas · cartões · prévia do personagem · resumo) ----------
  const NEG_RE = /[+\-−–]\s?\d+\s+(?:de\s+)?[A-ZÀ-Ý][A-Za-zÀ-ÿ]+(?:\s[A-ZÀ-Ý][A-Za-zÀ-ÿ]+)?/g;
  // etiquetas de efeito de uma entrada: bônus de perícia + números do texto ("-1 de Vida")
  function efeitosDe(e) {
    const out = [];
    const add = (txt, v) => { if (!out.some((x) => x.txt === txt) && out.length < 4) out.push({ txt, pos: v > 0 }); };
    for (const b of e.bonus || []) if (b && b.pericia && b.valor) add(`${b.valor > 0 ? '+' : '−'}${Math.abs(b.valor)} ${b.pericia}`, b.valor);
    const texto = [e.descricao || '', ...(e.campos || []).map((c) => `${c.rotulo || ''} ${c.valor || ''}`)].join(' ');
    for (const m of texto.match(NEG_RE) || []) add(m.replace(/^-/, '−').replace(/\s+/g, ' '), /^\+/.test(m) ? 1 : -1);
    return out;
  }
  // Estados da raça: o que ela precisa para se sentir bem (essenciais em destaque + bem-estar)
  function estadosResumo(e) {
    if (!RPG.medidores || !e) return null;
    const r = RPG.medidores.resumoRaca(e);
    return h('div', { class: 'cr-estados' },
      h('div', { class: 'cr-prev-rot' }, 'Necessidades essenciais'),
      r.nVitais ? h('div', { class: 'cr-chips' }, ...r.vitais) : h('p', { class: 'dica' }, 'Esta raça não tem necessidades essenciais.'),
      r.nOutros ? h('div', { class: 'cr-prev-rot' }, 'Bem-estar') : null,
      r.nOutros ? h('div', { class: 'cr-chips' }, ...r.outros) : null);
  }
  const textoLongo = (e) => String(e.descricao || '').trim() || (e.campos || []).filter((c) => c.rotulo || c.valor).map((c) => `${c.rotulo}: ${c.valor}`).join(' · ');

  function assistente(raca, ps, inicial = {}) {
    return new Promise((res) => {
      const sel = ps.map(() => []); // por etapa: entradas escolhidas
      let i = 0;
      let visto = 0; // até onde já chegou (a trilha de etapas deixa voltar/pular para as já vistas)
      let busca = '';
      let filtroTag = '';
      let feito = false;
      let fechar = () => {};
      const corpo = h('div', { class: 'criacao' });
      const ident = { nome: inicial.nome || '', img: null }; // nome e imagem do personagem (editáveis em qualquer etapa)
      const arq = h('input', { type: 'file', accept: 'image/*', class: 'oculto', onChange: async (ev) => { const f = ev.target.files[0]; if (!f) return; try { ident.img = await RPG.importarImagem(f); desenhar(); } catch (e) { RPG.toast('Não consegui ler essa imagem.'); } } });
      const total = ps.length + 1; // + resumo
      // Regra dos traços: quem escolhe um traço positivo DEVE escolher também um negativo
      const tipoTraco = (p) => {
        const n = norm(p.nome) + ' ' + norm((p.destino && p.destino.chave) || '');
        if (!/traco/.test(n)) return '';
        return /negativ/.test(n) ? 'neg' : /positiv/.test(n) ? 'pos' : '';
      };
      const temPositivo = () => ps.some((q, k) => tipoTraco(q) === 'pos' && sel[k].length > 0);
      const forcaNeg = (k) => tipoTraco(ps[k]) === 'neg' && temPositivo();
      const minDe = (k) => Math.max(ps[k].min, forcaNeg(k) ? 1 : 0);
      const pendente = () => ps.findIndex((q, k) => sel[k].length < minDe(k));
      const ir = (k) => { i = k; visto = Math.max(visto, k); busca = ''; filtroTag = ''; desenhar(); };
      const fim = (ok) => {
        feito = true;
        fechar();
        if (!ok) return res(null);
        const escolhas = {};
        let prof = null;
        const extras = [];
        ps.forEach((p, k) => {
          if (!sel[k].length) return;
          if (p.destino.tipo === 'spec') escolhas[p.destino.chave] = [...(escolhas[p.destino.chave] || []), ...sel[k]];
          else if (p.destino.tipo === 'prof') prof = sel[k][0];
          else extras.push({ destino: p.destino, itens: sel[k] });
        });
        res({ escolhas, prof, extras, nome: ident.nome.trim(), imagem: ident.img });
      };

      const etiquetas = (e) => h('div', { class: 'cr-chips' }, e.tag ? h('span', { class: 'cr-chip tag' }, e.tag) : null, ...efeitosDe(e).map((x) => h('span', { class: 'cr-chip ' + (x.pos ? 'pos' : 'neg') }, x.txt)));

      // trilha com os nomes das etapas
      const trilha = () =>
        h(
          'ol',
          { class: 'cr-prog' },
          ...ps.map((p, k) => h('li', { class: 'cr-passo' + (k === i ? ' atual' : k < i || sel[k].length ? ' feito' : '') }, h('button', { type: 'button', class: 'cr-passo-bt', disabled: k > visto, title: k > visto ? 'Avance até aqui primeiro' : 'Ir para ' + p.nome, onClick: () => ir(k) }, h('span', { class: 'cr-passo-n' }, k < i || (sel[k].length && k !== i) ? '✓' : String(k + 1)), h('span', { class: 'cr-passo-t' }, p.nome)))),
          h('li', { class: 'cr-passo' + (i >= ps.length ? ' atual' : '') }, h('button', { type: 'button', class: 'cr-passo-bt', disabled: ps.length > visto, onClick: () => ir(ps.length) }, h('span', { class: 'cr-passo-n' }, String(total)), h('span', { class: 'cr-passo-t' }, 'Resumo')))
        );


      const previa = () => {
        const bonus = {};
        sel.flat().forEach((e) => (e.bonus || []).forEach((b) => b && b.pericia && b.valor && (bonus[b.pericia] = (bonus[b.pericia] || 0) + b.valor)));
        const bl = Object.entries(bonus);
        const base = [];
        if (Number(raca.vidaBase)) base.push(['Vida base', String(raca.vidaBase)]);
        if (Number(raca.capacidadeBase)) base.push(['Capacidade', String(raca.capacidadeBase)]);
        return h(
          'aside',
          { class: 'cr-previa' },
          h('div', { class: 'cr-ident' },
            h('button', { type: 'button', class: 'cr-ident-img', title: 'Escolher a imagem do personagem', onClick: () => arq.click() },
              ident.img ? h('img', { src: ident.img.imagem, alt: '' }) : raca.imagem ? h('img', { class: 'raca', src: raca.imagem, alt: '' }) : h('span', { class: 'letra' }, (raca.nome || '?').charAt(0).toUpperCase()),
              h('small', {}, ident.img ? '📷 Trocar imagem' : '📷 Imagem do personagem')),
            h('input', { type: 'text', class: 'cr-ident-nome', placeholder: 'Nome do personagem', maxlength: 60, value: ident.nome, onInput: (ev) => { ident.nome = ev.target.value; } }),
            h('div', { class: 'cr-prev-raca' }, raca.nome),
            h('div', { class: 'cr-prev-sub' }, 'Seu personagem até agora'), arq),
          base.length ? h('div', { class: 'cr-prev-base' }, ...base.map(([r, v]) => h('span', { class: 'cr-chip tag' }, `${r}: ${v}`))) : null,
          estadosResumo(raca),
          h('div', { class: 'cr-prev-lista' }, ...ps.map((p, k) => h('button', { type: 'button', class: 'cr-prev-lin' + (k === i ? ' atual' : ''), disabled: k > visto, onClick: () => ir(k) }, h('span', { class: 'cr-prev-rot' }, p.nome), h('span', { class: 'cr-prev-val' + (sel[k].length ? '' : ' vazio') }, sel[k].length ? sel[k].map((x) => x.nome).join(', ') : minDe(k) > 0 ? 'a escolher' : '—')))),
          bl.length ? h('div', { class: 'cr-prev-bon' }, h('div', { class: 'cr-prev-rot' }, 'Bônus de perícia'), h('div', { class: 'cr-chips' }, ...bl.map(([n, v]) => h('span', { class: 'cr-chip ' + (v > 0 ? 'pos' : 'neg') }, `${v > 0 ? '+' : '−'}${Math.abs(v)} ${n}`)))) : null
        );
      };

      // "Magia do pacto": as opções são as magias do demônio escolhido na etapa "Pacto"
      const sincPacto = () => {
        const kp = ps.findIndex((q) => q.destino.tipo === 'pacto');
        ps.forEach((p, k) => {
          if (p.destino.tipo !== 'magiaPacto') return;
          const dm = kp >= 0 && sel[kp][0] ? sel[kp][0]._demonio : null;
          const chave = dm ? dm.cat.id : '';
          if (p._chave === chave) return;
          p._chave = chave;
          p.opcoes = dm ? dm.magias.filter((m) => m.nome) : [];
          p.min = p.opcoes.length ? Math.min(p.min0, p.opcoes.length) : 0;
          p.max = Math.max(1, Math.min(p.max0, p.opcoes.length));
          p.ajuda = p.opcoes.length ? (p.ajudaOrig = p.ajudaOrig || p.ajuda) : 'Este demônio ainda não tem magias cadastradas na Wiki (Pactos). Você pode pular e adicioná-las depois.';
          sel[k] = [];
        });
      };
      const desenhar = () => {
        sincPacto();
        const moldura = (conteudo, nav) => corpo.replaceChildren(trilha(), h('div', { class: 'cr-layout' }, h('div', { class: 'cr-principal' }, ...conteudo), previa()), nav);

        // ----- resumo final -----
        if (i >= ps.length) {
          const pend = pendente();
          moldura(
            [
              h('h3', { class: 'cr-titulo' }, `Resumo — ${raca.nome}`),
              h('p', { class: 'dica' }, 'Confira as escolhas. Clique em ✎ Alterar para voltar a uma etapa.'),
              pend >= 0 ? h('p', { class: 'cr-aviso' }, `⚠️ Falta escolher: ${ps[pend].nome}.${tipoTraco(ps[pend]) === 'neg' ? ' Quem escolhe um traço positivo precisa escolher um negativo.' : ''}`) : null,
              h(
                'div',
                { class: 'cr-resumo' },
                ps.map((p, k) =>
                  h(
                    'div',
                    { class: 'cr-res-bloco' + (sel[k].length < minDe(k) ? ' falta' : '') },
                    h('div', { class: 'cr-res-topo' }, h('strong', {}, p.nome), h('button', { type: 'button', class: 'btn pequeno', onClick: () => ir(k) }, '✎ Alterar')),
                    sel[k].length
                      ? sel[k].map((e) => h('div', { class: 'cr-res-item' }, e.imagem ? h('img', { class: 'cr-res-img', src: e.imagem, alt: '' }) : null, h('div', { class: 'cr-res-txt' }, h('span', { class: 'cr-res-nome' }, e.nome), etiquetas(e))))
                      : h('span', { class: 'cr-res-nada' }, minDe(k) > 0 ? 'Falta escolher' : '— nada —')
                  )
                )
              ),
            ],
            h('div', { class: 'cr-nav' }, h('button', { type: 'button', class: 'btn cr-cancelar', onClick: () => fim(false) }, 'Cancelar'), h('span', { class: 'cr-esp' }), h('button', { type: 'button', class: 'btn', onClick: () => ir(ps.length - 1) }, '‹ Voltar'), h('button', { type: 'button', class: 'btn primario', disabled: pend >= 0, title: pend >= 0 ? 'Falta escolher: ' + ps[pend].nome : '', onClick: () => fim(true) }, '✔ Criar personagem'))
          );
          return;
        }

        // ----- uma etapa -----
        const p = ps[i];
        const atual = sel[i];
        const minimo = minDe(i);
        const alternar = (e) => {
          const k = atual.findIndex((x) => x.id === e.id);
          if (k >= 0) atual.splice(k, 1);
          else if (p.max === 1) atual.splice(0, atual.length, e);
          else if (atual.length >= p.max) return RPG.toast(`Você pode escolher no máximo ${p.max} nesta etapa.`);
          else atual.push(e);
          desenhar();
        };
        const quantas = p.min === p.max || minimo === p.max ? `Escolha ${p.max}` : minimo === 0 ? `Escolha até ${p.max}` : `Escolha de ${minimo} a ${p.max}`;
        const regra = h('div', { class: 'cr-regra' }, h('span', {}, `${quantas} · ${atual.length}/${p.max} escolhido${atual.length === 1 ? '' : 's'}`), forcaNeg(i) ? h('span', { class: 'cr-chip neg' }, 'Obrigatório: você escolheu um traço positivo') : minimo === 0 ? h('span', { class: 'cr-chip tag' }, 'opcional') : null);

        const tags = [...new Set(p.opcoes.map((e) => e.tag).filter(Boolean))];
        const gradeEl = h('div', { class: 'cr-opcoes' });
        const cartao = (e) => {
          const marcado = atual.some((x) => x.id === e.id);
          return h(
            'button',
            { type: 'button', class: 'crc-card' + (marcado ? ' marcado' : '') + (e.imagem ? '' : ' sem-img'), 'aria-pressed': marcado ? 'true' : 'false', onClick: () => alternar(e) },
            h('span', { class: 'crc-card-sel' }, '✓'),
            e.imagem ? h('img', { class: 'crc-card-img', src: e.imagem, alt: '' }) : null,
            h('div', { class: 'crc-card-corpo' }, h('strong', { class: 'crc-card-nome' }, e.nome || 'Sem nome'), etiquetas(e), h('p', { class: 'crc-card-desc' }, textoLongo(e)))
          );
        };
        const preencher = () => {
          const q = norm(busca);
          const lista = p.opcoes.filter((e) => (!filtroTag || e.tag === filtroTag) && (!q || norm([e.nome, e.tag, e.descricao].join(' ')).includes(q)));
          gradeEl.replaceChildren(...(lista.length ? lista.map(cartao) : [h('p', { class: 'dica' }, 'Nada encontrado.')]));
        };
        preencher();
        const filtros =
          p.opcoes.length >= 8
            ? h(
                'div',
                { class: 'cr-filtros' },
                h('input', { type: 'search', class: 'cr-busca', placeholder: '🔎 Buscar…', value: busca, 'aria-label': 'Buscar opções', onInput: (ev) => ((busca = ev.target.value), preencher()) }),
                tags.length > 1 ? h('div', { class: 'cr-tags' }, [['', 'Todos'], ...tags.map((t) => [t, t])].map(([v, t]) => h('button', { type: 'button', class: 'cr-tag' + (filtroTag === v ? ' on' : ''), onClick: (ev) => ((filtroTag = v), [...ev.currentTarget.parentNode.children].forEach((b) => b.classList.toggle('on', b === ev.currentTarget)), preencher()) }, t))) : null
              )
            : null;

        const sortear = () => {
          const pool = [...p.opcoes].sort(() => Math.random() - 0.5);
          sel[i] = pool.slice(0, Math.max(minDe(i), 1));
          desenhar();
        };
        const vazio = !atual.length && minimo === 0;
        moldura(
          [h('h3', { class: 'cr-titulo' }, p.nome), p.ajuda ? h('p', { class: 'dica' }, p.ajuda) : null, regra, filtros, gradeEl],
          h(
            'div',
            { class: 'cr-nav' },
            h('button', { type: 'button', class: 'btn cr-cancelar', onClick: () => fim(false) }, 'Cancelar'),
            h('span', { class: 'cr-esp' }),
            h('button', { type: 'button', class: 'btn', disabled: i === 0, onClick: () => ir(i - 1) }, '‹ Voltar'),
            h('button', { type: 'button', class: 'btn', title: 'Escolher ao acaso', onClick: sortear }, '🎲 Sortear'),
            h('button', { type: 'button', class: 'btn' + (vazio ? ' cr-pular' : ' primario'), disabled: atual.length < minimo, title: atual.length < minimo ? 'Escolha uma opção para continuar' : '', onClick: () => ir(i + 1) }, vazio ? 'Pular ›' : 'Avançar ›')
          )
        );
      };
      desenhar();
      fechar = RPG.modal({ titulo: 'Criação do personagem — ' + raca.nome, corpo, botoes: [], aoFechar: () => { if (!feito) res(null); } });
      const cx = document.querySelectorAll('.modal-fundo .modal');
      if (cx.length) cx[cx.length - 1].classList.add('criacao-modal');
    });
  }

  // itens de etapas "categoria da Wiki" (ex.: uma arma inicial) entram no bloco certo da ficha
  function aplicarExtras(ficha, extras) {
    const B = RPG.blocos;
    const faltam = [];
    for (const { destino, itens } of extras || []) {
      if (destino.tipo === 'pacto') { // bloco do pacto: as magias do demônio escolhido
        const dm = itens[0] && itens[0]._demonio;
        if (!dm) continue;
        if (!ficha.blocos.some((b) => b.deRaca === 'pacto')) ficha.blocos.push({ ...B.novo('ataques'), id: RPG.uid(), titulo: 'Pacto: ' + (dm.pacto || dm.nome), etiqueta: dm.nome, largura: 3, secaoWiki: dm.secao.id, categoriaWiki: dm.cat.id, grupoWiki: '', itens: [], deRaca: 'pacto' });
        continue;
      }
      if (destino.tipo === 'magiaPacto') {
        const bp = ficha.blocos.find((b) => b.deRaca === 'pacto');
        if (!bp) { faltam.push(...itens.map((x) => x.nome)); continue; }
        for (const e of itens) {
          const it = { ...B.copiarDaWiki('ataques', e), deRaca: true };
          bp.itens.push(it);
          if (it.bonus) B.registrarBonus(ficha, { tipo: 'item', origem: it.bonusOrigem || it.nome }, it.id, it.bonus);
        }
        continue;
      }
      const bl =
        ficha.blocos.find((b) => (b.tipo === 'ataques' || b.tipo === 'lista') && b.secaoWiki === destino.secao && b.categoriaWiki === destino.categoria) ||
        ficha.blocos.find((b) => (b.tipo === 'ataques' || b.tipo === 'lista') && b.secaoWiki === destino.secao && !b.categoriaWiki && !b.deRaca) ||
        ficha.blocos.find((b) => b.tipo === 'lista' && !b.secaoWiki && !b.deRaca);
      if (!bl) {
        faltam.push(...itens.map((x) => x.nome));
        continue;
      }
      bl.itens = bl.itens || [];
      for (const e of itens) {
        const it = { ...B.copiarDaWiki(bl.tipo, e), deRaca: true };
        bl.itens.push(it);
        if (it.bonus) B.registrarBonus(ficha, { tipo: 'item', origem: it.bonusOrigem || it.nome }, it.id, it.bonus);
      }
    }
    return faltam;
  }

  // ---------- o editor (Wikis > Raças) ----------
  function editor(e, o) {
    const raiz = h('div', { class: 'we-etapas' });
    const especs = () => RPG.modelo.especsDaRaca(e);
    const materializar = () => {
      if (!Array.isArray(e.etapas)) e.etapas = copia(padrao(e, especs()));
      return e.etapas;
    };
    const cats = () =>
      camp().wiki.secoes
        .filter((s) => s.tipo === 'ataques')
        .flatMap((s) => s.categorias.map((c) => ({ v: 'C:' + s.id + '/' + c.id, rot: `Categoria: ${s.nome} › ${c.nome}` })));
    const valorFonte = (f) => (f.tipo === 'pacto' ? 'PACTO' : f.tipo === 'magiaPacto' ? 'MPACTO' : f.tipo === 'profissao' ? 'P' : f.tipo === 'categoria' ? 'C:' + f.secao + '/' + f.categoria : f.chave ? 'L:' + f.chave : 'N');
    const mudaFonte = (d, v) => {
      if (v === 'P') d.fonte = { tipo: 'profissao' };
      else if (v === 'PACTO') d.fonte = { tipo: 'pacto' };
      else if (v === 'MPACTO') d.fonte = { tipo: 'magiaPacto' };
      else if (v === 'N') d.fonte = { tipo: 'lista', grupoNome: (d.fonte && d.fonte.grupoNome) || '' };
      else if (v.startsWith('L:')) d.fonte = { tipo: 'lista', chave: v.slice(2) };
      else {
        const [secao, categoria] = v.slice(2).split('/');
        d.fonte = { tipo: 'categoria', secao, categoria };
      }
    };
    const real = (et) => (et.comumId ? biblioteca().find((x) => x.id === et.comumId) : materializar().find((x) => x.id === et.id));
    const mexer = (et, dir) => {
      const l = materializar();
      const k = l.findIndex((x) => x.id === et.id);
      const j = k + dir;
      if (k < 0 || j < 0 || j >= l.length) return;
      l.splice(j, 0, l.splice(k, 1)[0]);
      o.mudou();
      desenhar();
    };
    const remover = (et) => {
      const l = materializar();
      l.splice(l.findIndex((x) => x.id === et.id), 1);
      o.mudou();
      desenhar();
    };
    const compartilhar = (et) => {
      const d = real(et);
      const f = { ...d.fonte };
      if (f.tipo === 'lista' && f.chave) {
        const sp = especs().find((s) => s.chave === f.chave);
        delete f.chave;
        f.grupoNome = sp ? sp.titulo : d.nome || '';
      }
      const novo = { id: RPG.uid(), nome: d.nome, fonte: f, min: d.min, max: d.max, ...(d.ajuda ? { ajuda: d.ajuda } : {}) };
      biblioteca().push(novo);
      const l = materializar();
      l[l.findIndex((x) => x.id === et.id)] = { id: et.id, comumId: novo.id };
      o.mudou();
      desenhar();
    };
    const soDestaRaca = (et) => {
      const d = real(et);
      if (!d) return remover(et);
      const f = { ...d.fonte };
      if (f.tipo === 'lista' && !f.chave) {
        const sp = especs().find((s) => norm(s.titulo) === norm(f.grupoNome || ''));
        if (sp) (f.chave = sp.chave), delete f.grupoNome;
      }
      const l = materializar();
      l[l.findIndex((x) => x.id === et.id)] = { id: et.id, nome: d.nome, fonte: f, min: d.min, max: d.max, ...(d.ajuda ? { ajuda: d.ajuda } : {}) };
      o.mudou();
      desenhar();
    };
    const excluirDaBiblioteca = async (et) => {
      if (!(await RPG.confirmar('Excluir esta etapa compartilhada? Ela sai de TODAS as raças que a usam.', 'Excluir'))) return;
      const k = biblioteca().findIndex((x) => x.id === et.comumId);
      if (k >= 0) biblioteca().splice(k, 1);
      o.mudou();
      desenhar();
    };
    const linha = (et, k, total) => {
      const d = real(et);
      if (!d) return h('div', { class: 'we-etapa' }, h('span', { class: 'dica' }, 'Etapa compartilhada que não existe mais.'), h('button', { type: 'button', class: 'btn-mini perigo', onClick: () => remover(et) }, '✕'));
      const comum = !!et.comumId;
      const opcoes = [];
      if (!comum) for (const sp of especs()) opcoes.push({ v: 'L:' + sp.chave, rot: 'Lista desta raça: ' + sp.titulo });
      else opcoes.push({ v: 'N', rot: 'Lista da raça com o nome…' });
      opcoes.push({ v: 'P', rot: 'Profissão' }, { v: 'PACTO', rot: 'Pacto (escolher o demônio)' }, { v: 'MPACTO', rot: 'Magia do pacto escolhido' }, ...cats());
      const atual = valorFonte(d.fonte || {});
      if (!opcoes.some((x) => x.v === atual)) opcoes.unshift({ v: atual, rot: '(origem não encontrada)' });
      const num = (campo, minimo, maximo) => h('input', { type: 'number', class: 'we-peso', min: minimo, max: maximo, step: 1, value: d[campo], onInput: (ev) => { const n = parseInt(ev.target.value, 10); const r = real(et); if (!Number.isNaN(n)) { r[campo] = Math.max(minimo, Math.min(maximo, n)); if (r.min > r.max) campo === 'min' ? (r.max = r.min) : (r.min = r.max); } o.mudou(); } });
      return h(
        'div',
        { class: 'we-etapa' + (comum ? ' comum' : '') },
        h(
          'div',
          { class: 'we-etapa-topo' },
          h('span', { class: 'we-etapa-n' }, String(k + 1)),
          h('input', { type: 'text', class: 'we-etapa-nome', value: d.nome || '', placeholder: 'Nome da etapa (o jogador vê)', onInput: (ev) => { real(et).nome = ev.target.value; o.mudou(); } }),
          comum ? h('span', { class: 'tag-chip' }, 'compartilhada') : null,
          h('button', { type: 'button', class: 'btn-mini', disabled: k === 0, 'aria-label': 'Subir etapa', onClick: () => mexer(et, -1) }, '↑'),
          h('button', { type: 'button', class: 'btn-mini', disabled: k === total - 1, 'aria-label': 'Descer etapa', onClick: () => mexer(et, 1) }, '↓'),
          h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover etapa', onClick: () => remover(et) }, '✕')
        ),
        h(
          'div',
          { class: 'we-etapa-campos' },
          h('label', { class: 'we-linha' }, 'Opções vêm de ', h('select', { class: 'sel', onChange: (ev) => { mudaFonte(real(et), ev.target.value); o.mudou(); desenhar(); } }, opcoes.map((x) => h('option', { value: x.v, selected: x.v === atual }, x.rot)))),
          atual === 'N' ? h('label', { class: 'we-linha' }, 'Nome da lista ', h('input', { type: 'text', value: (d.fonte || {}).grupoNome || '', placeholder: 'ex.: Traços', onInput: (ev) => { real(et).fonte.grupoNome = ev.target.value; o.mudou(); } })) : null,
          h('label', { class: 'we-linha' }, 'Mínimo ', num('min', 0, 12)),
          h('label', { class: 'we-linha' }, 'Máximo ', num('max', 1, 12))
        ),
        h('input', { type: 'text', class: 'we-etapa-ajuda', value: d.ajuda || '', placeholder: 'Texto de ajuda (opcional)', onInput: (ev) => { const r = real(et); ev.target.value.trim() ? (r.ajuda = ev.target.value) : delete r.ajuda; o.mudou(); } }),
        h(
          'div',
          { class: 'we-etapa-rodape' },
          comum
            ? [h('button', { type: 'button', class: 'btn pequeno', onClick: () => soDestaRaca(et) }, 'Deixar só desta raça'), h('button', { type: 'button', class: 'btn pequeno perigo', onClick: () => excluirDaBiblioteca(et) }, 'Excluir para todas'), h('span', { class: 'dica' }, 'Mudar aqui muda em todas as raças que usam.')]
            : h('button', { type: 'button', class: 'btn pequeno', onClick: () => compartilhar(et) }, 'Compartilhar com outras raças')
        )
      );
    };
    const novaEtapa = () => {
      const l = materializar();
      const sp = especs().find((s) => !l.some((x) => x.fonte && x.fonte.chave === s.chave));
      l.push({ id: RPG.uid(), nome: 'Nova etapa', fonte: sp ? { tipo: 'lista', chave: sp.chave } : { tipo: 'profissao' }, min: 0, max: 1 });
      o.mudou();
      desenhar();
    };
    const etapaComum = () => {
      const usadas = new Set((e.etapas || efetivas(e, especs())).map((x) => x.comumId).filter(Boolean));
      const livres = biblioteca().filter((x) => !usadas.has(x.id));
      if (!livres.length) return RPG.toast(biblioteca().length ? 'Esta raça já usa todas as etapas compartilhadas.' : 'Ainda não há etapas compartilhadas. Use "Compartilhar com outras raças" em uma etapa.');
      let fechar = () => {};
      fechar = RPG.modal({
        titulo: 'Adicionar etapa compartilhada',
        corpo: h('div', { class: 'tipos' }, livres.map((x) => h('button', { type: 'button', class: 'tipo', onClick: () => { fechar(); materializar().push({ id: RPG.uid(), comumId: x.id }); o.mudou(); desenhar(); } }, h('div', { class: 'tipo-txt' }, h('strong', {}, x.nome || 'Etapa'), h('span', {}, `Escolher de ${x.min} a ${x.max}`))))),
        botoes: [{ texto: 'Cancelar' }],
      });
    };
    function desenhar() {
      const l = efetivas(e, especs());
      raiz.replaceChildren(
        h('strong', {}, 'Etapas da criação do personagem'),
        h('p', { class: 'dica' }, Array.isArray(e.etapas) ? 'Você personalizou as etapas desta raça.' : 'Usando a ordem padrão do programa (obrigatórias, opcionais e Profissão). Mexer em qualquer etapa personaliza a lista.'),
        ...l.map((et, k) => linha(et, k, l.length)),
        h(
          'div',
          { class: 'we-etapas-botoes' },
          h('button', { type: 'button', class: 'btn pequeno', onClick: novaEtapa }, '+ Etapa'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: etapaComum }, '+ Etapa compartilhada'),
          Array.isArray(e.etapas) ? h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { if (await RPG.confirmar('Voltar às etapas padrão desta raça?', 'Restaurar')) { delete e.etapas; o.mudou(); desenhar(); } } }, 'Restaurar padrão') : null
        )
      );
    }
    desenhar();
    return raiz;
  }

  // ---------- escolha da raça: tela grande com tabela ----------
  // Mostra todas as raças da Wiki lado a lado (imagem, Vida, Capacidade, Iniciativa e descrição) e devolve a entrada escolhida.
  function escolherRaca(atual) {
    return new Promise((res) => {
      const base = RPG.modelo.BASE_PADRAO || { vida: 3, capacidade: 5, iniciativa: 0 };
      const num = (x, pad) => (x == null || x === '' || Number.isNaN(Number(x)) ? pad : Math.round(Number(x)));
      // quantos cards das seções Implantes / Traços esta raça pode escolher
      const conta = (secId, r) => {
        const sx = camp().wiki.secoes.find((x) => x.id === secId);
        return sx ? sx.categorias.reduce((n, k) => n + k.entradas.filter((x) => !(x.usa || []).length || x.usa.includes(r.id)).length, 0) : 0;
      };
      const racas = camp().wiki.secoes.filter((x) => x.tipo === 'racas').flatMap((x) => x.categorias.flatMap((k) => k.entradas)).map((e) => ({
        e, nome: e.nome || 'Sem nome', desc: String(e.descricao || ''),
        vida: Math.max(0, Math.min(30, num(e.vidaBase, base.vida))), cap: Math.max(0, num(e.capacidadeBase, base.capacidade)), ini: num(e.iniciativaBase, base.iniciativa),
        arm: Math.max(0, num(e.armaduraBase, base.armadura || 0)),
        imp: conta('implantes', e), tra: conta('tracos', e),
      }));
      const nomeOri = RPG.origem ? RPG.origem() : { nome: 'Raça', plural: 'Raças' };
      let ordem = { k: 'nome', d: 1 };
      let busca = '';
      let sel = racas.find((r) => r.nome === atual) || racas[0] || null;
      let feito = false;
      let fechar = () => {};
      const corpo = h('div', { class: 'criacao rc-tela' });
      const escolher = (r) => { feito = true; fechar(); res(r.e); };
      const lista = () => {
        const q = norm(busca);
        const l = racas.filter((r) => !q || norm(r.nome + ' ' + r.desc).includes(q));
        l.sort((a, b) => {
          const va = a[ordem.k], vb = b[ordem.k];
          return (typeof va === 'string' ? va.localeCompare(vb, 'pt', { sensitivity: 'base' }) : va - vb) * ordem.d;
        });
        return l;
      };
      const desenhar = () => {
        const l = lista();
        if (sel && !l.includes(sel) && l.length) sel = l[0];
        const cab = (k, rot, cls) => h('th', { class: cls || '' }, h('button', { type: 'button', class: 'rc-ord' + (ordem.k === k ? ' on' : ''), onClick: () => ((ordem = { k, d: ordem.k === k ? -ordem.d : 1 }), desenhar()) }, rot, ordem.k === k ? (ordem.d > 0 ? ' ▲' : ' ▼') : ''));
        const tabela = h('table', { class: 'rc-tabela' },
          h('thead', {}, h('tr', {}, h('th', { class: 'rc-c-img' }), cab('nome', nomeOri.nome), cab('vida', 'Vida', 'num'), cab('cap', 'Capacidade', 'num'), cab('ini', 'Iniciativa', 'num'), cab('arm', 'Armadura', 'num'), cab('imp', 'Implantes', 'num'), cab('tra', 'Traços', 'num'), h('th', {}, 'Descrição'))),
          h('tbody', {}, ...l.map((r) => h('tr', { class: 'rc-lin' + (sel === r ? ' sel' : ''), tabindex: '0', onClick: () => ((sel = r), desenhar()), onDblclick: () => escolher(r), onKeydown: (ev) => { if (ev.key === 'Enter') escolher(r); } },
            h('td', { class: 'rc-c-img' }, r.e.imagem ? h('img', { class: 'rc-mini', src: r.e.imagem, alt: '' }) : h('div', { class: 'rc-mini vazio' }, (r.nome || '?').charAt(0).toUpperCase())),
            h('td', { class: 'rc-nome' }, r.nome, atual === r.nome ? h('small', { class: 'rc-atual' }, ' (atual)') : null),
            h('td', { class: 'num' }, String(r.vida)), h('td', { class: 'num' }, String(r.cap)), h('td', { class: 'num' }, (r.ini > 0 ? '+' : '') + r.ini),
            h('td', { class: 'num' }, String(r.arm)), h('td', { class: 'num' }, r.imp ? String(r.imp) : '—'), h('td', { class: 'num' }, r.tra ? String(r.tra) : '—'),
            h('td', { class: 'rc-desc' }, r.desc || '—')))));
        const previa = sel ? h('aside', { class: 'rc-previa' },
          sel.e.imagem ? h('img', { class: 'rc-img', src: sel.e.imagem, alt: '' }) : h('div', { class: 'rc-img vazio' }, sel.nome.charAt(0).toUpperCase()),
          h('h3', {}, sel.nome),
          h('div', { class: 'cr-chips' }, h('span', { class: 'cr-chip' }, 'Vida ' + sel.vida), h('span', { class: 'cr-chip' }, 'Capacidade ' + sel.cap), h('span', { class: 'cr-chip' }, 'Iniciativa ' + (sel.ini > 0 ? '+' : '') + sel.ini), h('span', { class: 'cr-chip' }, 'Armadura ' + sel.arm), h('span', { class: 'cr-chip' }, sel.imp + ' implantes'), h('span', { class: 'cr-chip' }, sel.tra + ' traços')),
          h('p', { class: 'rc-texto' }, sel.desc || 'Sem descrição.'),
          estadosResumo(sel.e),
          h('button', { type: 'button', class: 'btn primario rc-ok', onClick: () => escolher(sel) }, 'Escolher ' + sel.nome + ' ›')) : h('aside', { class: 'rc-previa' }, h('p', { class: 'vazio' }, 'Nenhuma raça encontrada.'));
        corpo.replaceChildren(
          h('p', { class: 'dica' }, 'Clique numa linha para ver os detalhes; duplo clique (ou Enter) escolhe. Clique no título de uma coluna para ordenar.'),
          h('input', { type: 'search', class: 'cr-busca rc-busca', placeholder: 'Buscar ' + nomeOri.nome.toLowerCase() + '…', value: busca, onInput: (ev) => { busca = ev.target.value; const pos = ev.target.selectionStart; desenhar(); const i = corpo.querySelector('.rc-busca'); i.focus(); i.setSelectionRange(pos, pos); } }),
          h('div', { class: 'rc-layout' }, h('div', { class: 'rc-esq' }, l.length ? tabela : h('p', { class: 'vazio' }, 'Nenhuma ' + nomeOri.nome.toLowerCase() + ' encontrada.')), previa),
          h('div', { class: 'cr-nav' }, h('button', { type: 'button', class: 'btn cr-cancelar', onClick: () => fechar() }, 'Cancelar')));
      };
      desenhar();
      fechar = RPG.modal({ titulo: 'Escolha sua ' + nomeOri.nome.toLowerCase(), corpo, botoes: [], aoFechar: () => { if (!feito) res(null); } });
      const cx = document.querySelectorAll('.modal-fundo .modal');
      if (cx.length) cx[cx.length - 1].classList.add('criacao-modal', 'racas-tela');
    });
  }

  RPG.criacao = { padrao, efetivas, passos, assistente, aplicarExtras, editor, escolherRaca };
})();
