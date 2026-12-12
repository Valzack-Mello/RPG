/* Medidores de condição ("termômetros") do personagem: Estresse ┃ Calmo, Fome ┃ Saciado etc.
   Cada ficha tem uma lista ficha.medidores = [{id, mau, bom, v (0–10), porDia, desc, tipo, acc, desc2}]
   - v: valor atual (0 = só o lado "mau", 10 = só o lado "bom")
   - porDia: quanto o medidor cai por dia de jogo (tempo passando)
   - desc: quanto sobe por hora de descanso
   - tipo: 'comida' | 'agua' = ligado aos mantimentos do grupo (muda por dia, não por hora) */
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = RPG.h;
  const lim = (n, a, b) => Math.max(a, Math.min(b, n));
  const uid = () => Math.random().toString(36).slice(2, 10);

  const PADRAO = [
    { mau: 'Estresse', bom: 'Calmo', porDia: 0, desc: 0.6, tipo: '' },
    { mau: 'Medo', bom: 'Coragem', porDia: 0, desc: 0.5, tipo: '' },
    { mau: 'Solidão', bom: 'Apaixonado', porDia: 0, desc: 0, tipo: '' },
    { mau: 'Sedento', bom: 'Hidratado', porDia: 3, desc: 0, tipo: 'agua', vital: true, ic: '💧' },
    { mau: 'Fome', bom: 'Saciado', porDia: 2, desc: 0, tipo: 'comida', vital: true, ic: '🍖' },
    { mau: 'Cansado', bom: 'Descansado', porDia: 1, desc: 1.25, tipo: '', andar: 0.4, vital: true, ic: '🌙' },
  ];
  const MODELOS = [
    { mau: 'Karma ruim', bom: 'Karma bom', porDia: 0, desc: 0, tipo: '' },
    { mau: 'Insanidade', bom: 'Sanidade', porDia: 0, desc: 0.4, tipo: '' },
    { mau: 'Sujo', bom: 'Limpo', porDia: 1, desc: 0, tipo: '' },
    { mau: 'Frio', bom: 'Aquecido', porDia: 0, desc: 0.5, tipo: '' },
    { mau: 'Ferido na alma', bom: 'Esperançoso', porDia: 0, desc: 0.3, tipo: '' },
    { mau: 'Desonra', bom: 'Honra', porDia: 0, desc: 0, tipo: '' },
    { mau: 'Tédio', bom: 'Animação', porDia: 1, desc: 0, tipo: '' },
    { mau: 'Culpa', bom: 'Paz', porDia: 0, desc: 0.2, tipo: '' },
    { mau: 'Sede de Sangue', bom: 'Saciado de Sangue', porDia: 1, desc: 0, tipo: '', vital: true, ic: '🩸', fonte: 'Sangue', ganho: 5 },
    { mau: 'Bateria baixa', bom: 'Carregado', porDia: 2, desc: 0, tipo: '', vital: true, ic: '🔋', fonte: 'Bateria', ganho: 5 },
  ];
  function novo(m, v) {
    return { id: uid(), mau: m.mau, bom: m.bom, v: v == null ? 8 : v, porDia: m.porDia || 0, desc: m.desc || 0, tipo: m.tipo || '', andar: m.andar || 0, acc: 0, gatilhos: [], ...extras(m) };
  }
  // campos 1.40: vital (essencial), ícone, fonte (nome/tag do item que sacia) e quanto cada uso da fonte sobe
  const ICONE_LEGADO = (m) => (m.tipo === 'agua' ? '💧' : m.tipo === 'comida' ? '🍖' : /^cansad/i.test(m.mau || '') ? '🌙' : '');
  function extras(m) {
    const vital = m.vital === true || (m.vital === undefined && !!(m.tipo === 'comida' || m.tipo === 'agua' || Number(m.andar) > 0 || /^cansad/i.test(m.mau || '')));
    const ic = m.ic !== undefined ? String(m.ic || '').slice(0, 4) : vital ? ICONE_LEGADO(m) : '';
    return {
      vital, ic, fonte: String(m.fonte || '').slice(0, 24), ganho: lim(Math.round(Number(m.ganho) || 4), 1, 10),
      // consequências nos extremos (1.103): ponta ruim = caixas vazias, ponta boa = caixas cheias
      mauDano: lim(Math.round(Number(m.mauDano) || 0), 0, 5), mauMal: String(m.mauMal || '').slice(0, 50), mauTexto: String(m.mauTexto || '').slice(0, 160),
      bomCura: lim(Math.round(Number(m.bomCura) || 0), 0, 5), bomTexto: String(m.bomTexto || '').slice(0, 160),
    };
  }
  const padrao = () => PADRAO.map((m) => novo(m));
  function normalizar(lista) {
    if (!Array.isArray(lista)) return padrao();
    return lista.filter((m) => m && typeof m === 'object').slice(0, 14).map((m) => ({
      id: m.id ? String(m.id) : uid(),
      mau: String(m.mau || 'Mau').slice(0, 24),
      bom: String(m.bom || 'Bom').slice(0, 24),
      v: lim(Math.round(Number(m.v) || 0), 0, 10),
      porDia: lim(Number(m.porDia) || 0, 0, 10),
      desc: lim(Number(m.desc) || 0, 0, 10),
      tipo: m.tipo === 'comida' || m.tipo === 'agua' ? m.tipo : '',
      andar: lim(m.andar != null ? Number(m.andar) || 0 : /^cansad/i.test(m.mau || '') ? 0.4 : 0, 0, 10),
      acc: Number(m.acc) || 0,
      ...(m.rid ? { rid: String(m.rid).slice(0, 40) } : {}),
      gatilhos: gatilhosLimpos(m.gatilhos),
      ...extras(m),
    }));
  }
  // Gatilhos de um Estado: { quando, nome, v } — "quando" diz o que dispara; v é o quanto muda (−10 a +10)
  const QUANDO = {
    usar: 'Usar uma habilidade ou item (pelo nome)',
    atividade: 'Atividade de acampamento (pelo nome)',
    vitoria: 'Vencer uma batalha',
    derrota: 'Perder uma batalha',
  };
  function gatilhosLimpos(l) {
    return (Array.isArray(l) ? l : []).filter((g) => g && QUANDO[g.quando]).slice(0, 20).map((g) => ({
      id: g.id ? String(g.id) : uid(),
      quando: g.quando,
      nome: String(g.nome || '').slice(0, 60),
      v: lim(Math.round(Number(g.v) || 0), -10, 10),
    }));
  }
  // Modelos de Estado guardados na Wiki da raça (sem o valor atual)
  function normalizarModelos(lista) {
    return (Array.isArray(lista) ? lista : []).filter((m) => m && typeof m === 'object').slice(0, 14).map((m) => {
      const n = normalizar([{ ...m, v: 8 }])[0];
      return { id: m.id ? String(m.id) : uid(), mau: n.mau, bom: n.bom, porDia: n.porDia, desc: n.desc, tipo: n.tipo, andar: n.andar, gatilhos: n.gatilhos, vital: n.vital, ic: n.ic, fonte: n.fonte, ganho: n.ganho, mauDano: n.mauDano, mauMal: n.mauMal, mauTexto: n.mauTexto, bomCura: n.bomCura, bomTexto: n.bomTexto };
    });
  }
  // Monta os Estados da ficha a partir do conjunto da raça. Quem já existia (mesmo id ou mesmo nome) mantém o valor.
  function daRaca(modelos, atuais) {
    const lista = Array.isArray(modelos) ? modelos : PADRAO;
    const nm = (x) => String(x || '').trim().toLowerCase();
    return lista.map((md, i) => {
      const id = md.id || 'pad' + i;
      const ant = (atuais || []).find((x) => x.rid === id) || (atuais || []).find((x) => nm(x.mau) === nm(md.mau));
      const m = novo(md, ant ? ant.v : 8);
      m.rid = id;
      m.gatilhos = gatilhosLimpos(md.gatilhos);
      if (ant) { m.id = ant.id; m.acc = ant.acc || 0; }
      return m;
    });
  }
  // Dispara os gatilhos: tipo ('usar', 'atividade', 'vitoria', 'derrota'), nome de quem foi usado e quem recebe
  const nm2 = (x) => String(x || '').trim().toLowerCase();
  function gatilho(tipo, nome, fichas, tag) {
    const alvo = nm2(nome);
    const etq = nm2(tag);
    for (const f of fichas || []) {
      for (const m of lista(f)) {
        // fonte própria (ex.: Sangue): usar um item com esse nome ou essa tag sacia o Estado
        if (tipo === 'usar' && m.fonte) {
          const fo = nm2(m.fonte);
          if (alvo && (alvo === fo || alvo.includes(fo)) || (etq && etq === fo)) {
            const d = mexer(f, m, m.ganho || 4);
            if (d) RPG.toast(`${m.ic || '😊'} ${f.nome}: ${m.bom} (+${d})`);
          }
        }
        for (const g of m.gatilhos || []) {
          if (g.quando !== tipo || !g.v) continue;
          if (g.nome && !(alvo && (alvo === nm2(g.nome) || alvo.includes(nm2(g.nome))))) continue;
          const d = mexer(f, m, g.v);
          if (d) RPG.toast(`${g.v > 0 ? '😊' : '😣'} ${f.nome}: ${g.v > 0 ? m.bom : m.mau} (${d > 0 ? '+' : ''}${d})`);
        }
      }
    }
  }
  const lista = (f) => (f.medidores = Array.isArray(f.medidores) ? f.medidores : (f.medidores = padrao()));

  // ---------- efeitos do jogo ----------
  function mexer(f, m, delta, grupoNome) {
    const antes = m.v;
    m.v = lim(m.v + delta, 0, 10);
    if (m.v === 0 && antes > 0) {
      RPG.toast(`⚠️ ${f.nome}: ${m.mau} no máximo!`);
      if (m.mauTexto) RPG.toast(`${m.ic || '⚠️'} ${f.nome}: ${m.mauTexto}`);
      if (m.mauMal && RPG.males) { const base = RPG.males.preset(m.mauMal); if (base) RPG.males.dar(f, base); }
      RPG.eventos && RPG.eventos.disparar('medidor', RPG.eventos.ctxBase({ modo: 'zero', nomeMedidor: m.mau, bomNome: m.bom, personagem: f.nome }));
    } else if (m.v === 10 && antes < 10 && m.bomTexto) {
      RPG.toast(`${m.ic || '😊'} ${f.nome}: ${m.bomTexto}`);
      RPG.eventos && RPG.eventos.disparar('medidor', RPG.eventos.ctxBase({ modo: 'cheio', nomeMedidor: m.mau, bomNome: m.bom, personagem: f.nome }));
    } else if (m.v === 10 && antes < 10 && RPG.eventos) RPG.eventos.disparar('medidor', RPG.eventos.ctxBase({ modo: 'cheio', nomeMedidor: m.mau, bomNome: m.bom, personagem: f.nome }));
    return m.v - antes;
  }
  // passagem de tempo (só enquanto há um grupo viajando): derrubam os medidores comuns
  function aoAvancar(camp, minutos) {
    if (!camp.mapa || !camp.mapa.grupo || !(minutos > 0)) return;
    for (const f of camp.grupo || []) {
      for (const m of lista(f)) {
        if (m.tipo || !m.porDia) continue;
        m.acc = (m.acc || 0) + (m.porDia * minutos) / 1440;
        const q = Math.floor(m.acc);
        if (q >= 1) {
          m.acc -= q;
          mexer(f, m, -q);
        }
      }
    }
  }
  // viajar cansa: cada hora andando derruba os medidores com "Cansa/h" (ritmo: cauteloso ×0,6 · forçado ×1,5)
  const MULT_RITMO = { cauteloso: 0.6, normal: 1, forcado: 1.5 };
  const perdaAndar = (m, minutos, ritmo) => ((m.andar || 0) * (minutos / 60)) * (MULT_RITMO[ritmo] || 1);
  function andar(camp, minutos, ritmo) {
    for (const f of camp.grupo || [])
      for (const m of lista(f)) {
        if (!m.andar) continue;
        m.acc = (m.acc || 0) + perdaAndar(m, minutos, ritmo);
        const q = Math.floor(m.acc);
        if (q >= 1) { m.acc -= q; mexer(f, m, -q); }
      }
  }
  // o medidor de cansaço da ficha (o que tem "Cansa/h")
  const cansaco = (f) => lista(f).find((m) => m.andar > 0) || null;
  // a cada dia que passa: quem está na ponta ruim perde Vida (nunca morre sozinho); quem está na ponta boa se cura
  function aoPassarDiasExtremos(camp, dias) {
    const n = Math.min(30, Math.max(0, dias | 0));
    for (const f of camp.grupo || []) {
      const b = (f.blocos || []).find((x) => x.auto === 'vida');
      if (!b) continue;
      for (const m of lista(f)) {
        if (m.v === 0 && m.mauDano) b.marcados = Math.max(1, (b.marcados || 0) - m.mauDano * n);
        else if (m.v === 10 && m.bomCura) b.marcados = Math.min(b.total || 0, (b.marcados || 0) + m.bomCura * n);
      }
    }
  }
  // quantos do grupo precisam de 'comida' ou 'agua' (quem tem um Estado ligado a esse mantimento); raça sem o Estado não consome
  function quemConsome(camp, tipo) {
    const g = camp.grupo || [];
    return { n: g.filter((f) => lista(f).some((m) => m.tipo === tipo)).length, total: g.length };
  }
  // mantimentos do dia: com comida/água o medidor ligado sobe; sem, cai
  function aoPassarDia(camp, dias, falta) {
    for (const f of camp.grupo || []) {
      for (const m of lista(f)) {
        if (!m.tipo) continue;
        const faltou = falta.includes(m.tipo === 'comida' ? 'comida' : 'água');
        mexer(f, m, faltou ? -Math.max(1, Math.round(m.porDia)) * dias : +1);
      }
    }
  }
  // descanso escolhido: horas e se os mantimentos foram pagos
  function descansar(camp, horas, pago, quem) {
    const linhas = [];
    for (const f of quem || camp.grupo || []) {
      for (const m of lista(f)) {
        let g = 0;
        if (m.tipo) {
          if (pago[m.tipo]) g = 4;
        } else if (m.desc) g = Math.round(m.desc * horas * (pago.comida && pago.agua ? 1 : 0.5));
        if (g) mexer(f, m, g);
      }
    }
    return linhas;
  }
  // quanto cada medidor ganharia (para a prévia do diálogo de descanso)
  function previa(f, m, horas, pago) {
    if (m.tipo) return pago[m.tipo] ? 4 : 0;
    return m.desc ? Math.round(m.desc * horas * (pago.comida && pago.agua ? 1 : 0.5)) : 0;
  }

  // 1.115 — projeta os valores dos medidores depois de uma viagem (só para a prévia; não mexe em nada)
  // p = prévia da viagem { min, dias, sobraComida, sobraAgua }. Devolve { 'idFicha|idMedidor': valorFinal }
  function projetar(camp, p, ritmo) {
    const r = {};
    if (!p || !(p.min > 0)) return r;
    for (const f of camp.grupo || []) {
      for (const m of lista(f)) {
        let v = m.v, acc = m.acc || 0;
        if (m.tipo) {
          if (p.dias > 0) {
            const falta = m.tipo === 'comida' ? p.sobraComida < 0 : p.sobraAgua < 0;
            v = lim(v + (falta ? -Math.max(1, Math.round(m.porDia)) * p.dias : 1), 0, 10);
          }
        } else {
          if (m.porDia) { acc += (m.porDia * p.min) / 1440; const q = Math.floor(acc); if (q >= 1) { acc -= q; v = lim(v - q, 0, 10); } }
          if (m.andar) { acc += perdaAndar(m, p.min, ritmo); const q = Math.floor(acc); if (q >= 1) { acc -= q; v = lim(v - q, 0, 10); } }
        }
        r[(f.id || f.nome || '') + '|' + m.id] = v;
      }
    }
    return r;
  }

  // ---------- interface na ficha ----------
  function cor(v) {
    const t = v / 10;
    return `hsl(${Math.round(t * 120)}, 62%, ${t < 0.5 ? 46 : 42}%)`;
  }
  // Piscar: compara o valor de agora com o último que apareceu na tela. Se mudou, as caixas que mudaram piscam
  // (verde = ganhou, vermelho = perdeu). Funciona para qualquer origem da mudança (descanso, evento, andar, clique).
  const ultimo = new Map();
  const pisca = new Map();
  function efeito(f, m) {
    const k = (f.id || f.nome || '') + '|' + m.id;
    const ant = ultimo.get(k);
    ultimo.set(k, m.v);
    const agora = Date.now();
    if (ant != null && ant !== m.v) pisca.set(k, { dir: m.v > ant ? 'up' : 'down', lo: Math.min(ant, m.v), hi: Math.max(ant, m.v), t: agora });
    const p = pisca.get(k);
    return p && agora - p.t < 1500 ? { ...p, atraso: -(agora - p.t) } : null;
  }
  const daRaca_ = (f) => { const r = f.raca && RPG.wiki && RPG.wiki.achaRaca ? RPG.wiki.achaRaca(f.raca) : null; return !!(r && Array.isArray(r.estados)); };
  // uma fileira de 10 caixas (clique para mudar o valor)
  function linhaEstado(m, ficha, ctx, desenhar) {
    const ef = efeito(ficha, m);
    const pips = Array.from({ length: 10 }, (_, i) => {
      const pisca = ef && i >= ef.lo && i < ef.hi;
      return h('button', { type: 'button', class: 'med-pip' + (i < m.v ? ' on' : '') + (pisca ? ' pisca-' + ef.dir : ''), style: (i < m.v ? `background:${cor(m.v)};` : '') + (pisca ? `animation-delay:${ef.atraso}ms;` : ''), title: `${i + 1}/10`, onClick: () => ((m.v = m.v === i + 1 ? i : i + 1), ctx.mudou(), desenhar()) });
    });
    return h('div', { class: 'med-lin' + (m.vital ? ' vital' : '') + (m.v <= 2 ? ' critico' : '') },
      h('div', { class: 'med-rot' },
        h('span', { class: 'med-mau' + (m.v <= 4 ? ' ativo' : ''), title: 'Ponta ruim: caixas vazias' }, m.vital && m.ic ? m.ic + ' ' + m.mau : m.mau),
        h('small', { class: 'med-val' }, `${m.v}/10`),
        h('span', { class: 'med-bom' + (m.v >= 6 ? ' ativo' : ''), title: 'Ponta boa: caixas cheias' }, m.bom)),
      h('div', { class: 'med-pips' }, ...pips),
      m.vital && m.fonte ? h('small', { class: 'med-fonte', title: 'Usar um item com este nome ou tag sacia o Estado' }, `Fonte: ${m.fonte} (+${m.ganho || 4} por uso)`) : null);
  }
  // Essenciais (vitais) em destaque e, abaixo, os de bem-estar
  function secoes(l, ficha, ctx, desenhar) {
    const vitais = l.filter((m) => m.vital);
    const outros = l.filter((m) => !m.vital);
    const sec = (titulo, lista, classe) => (lista.length ? h('div', { class: 'med-sec ' + classe }, vitais.length && outros.length ? h('small', { class: 'med-sec-tit' }, titulo) : null, ...lista.map((m) => linhaEstado(m, ficha, ctx, desenhar))) : null);
    return [sec('Essenciais', vitais, 'med-vitais'), sec('Bem-estar', outros, 'med-outros')];
  }
  // resumo curto dos Estados de uma raça (Wiki e criação): essenciais com ícone e bem-estar em chips
  function resumoRaca(entrada) {
    const modelos = Array.isArray(entrada && entrada.estados) ? normalizarModelos(entrada.estados) : PADRAO.map((m) => ({ ...m, ...extras(m) }));
    const vit = modelos.filter((m) => m.vital);
    const out = modelos.filter((m) => !m.vital);
    const chip = (m, v) => h('span', { class: 'raca-recurso est-chip' + (v ? ' vital' : ''), title: m.fonte ? `Fonte: ${m.fonte}` : '' }, (v && m.ic ? m.ic + ' ' : '') + `${m.mau} ┃ ${m.bom}`);
    return { vitais: vit.map((m) => chip(m, true)), outros: out.map((m) => chip(m, false)), nVitais: vit.length, nOutros: out.length };
  }

  function bloco(ficha, ctx) {
    const caixa = h('div', { class: 'med-caixa' });
    const desenhar = () => {
      const l = lista(ficha);
      caixa.replaceChildren(
        h('div', { class: 'med-topo' }, h('b', {}, '🌡️ Estado'), daRaca_(ficha) ? h('small', { class: 'dica', title: 'Para mudar, edite a raça na Wiki' }, '📖 definidos pela raça') : h('button', { type: 'button', class: 'btn pequeno', title: 'Renomear, remover ou adicionar medidores', onClick: () => editar(ficha, ctx, desenhar) }, '⚙ Editar')),
        ...secoes(l, ficha, ctx, desenhar).filter(Boolean)
      );
    };
    desenhar();
    return h('section', { class: 'bloco med-bloco' }, caixa);
  }
  function editar(ficha, ctx, aoFechar) {
    const l = lista(ficha);
    const corpo = h('div', { class: 'med-ed' });
    const num = (m, k, max, passo) => h('input', { type: 'number', class: 'we-peso', min: 0, max, step: passo, value: m[k], onChange: (e) => (m[k] = lim(Number(e.target.value) || 0, 0, max)) });
    const desenhar = () => {
      corpo.replaceChildren(
        h('p', { class: 'dica' }, '“Cai/dia” = quanto o medidor cai a cada dia de jogo (só em viagem). “Sobe/h” = quanto ele recupera por hora de descanso. “Cansa/h” = quanto cai a cada hora andando. “Mantimento” liga o medidor à comida ou à água do grupo.'),
        ...l.map((m, i) =>
          h('div', { class: 'med-ed-lin' },
            h('input', { type: 'text', value: m.mau, maxlength: 24, title: 'Lado ruim', onInput: (e) => (m.mau = e.target.value) }),
            h('span', {}, '┃'),
            h('input', { type: 'text', value: m.bom, maxlength: 24, title: 'Lado bom', onInput: (e) => (m.bom = e.target.value) }),
            h('label', {}, 'Cai/dia', num(m, 'porDia', 10, 0.5)),
            h('label', {}, 'Sobe/h', num(m, 'desc', 10, 0.25)),
            h('label', { title: 'Quanto cai a cada hora andando' }, 'Cansa/h', num(m, 'andar', 10, 0.1)),
            h('select', { class: 'sel', onChange: (e) => (m.tipo = e.target.value) }, [['', 'Sem mantimento'], ['comida', 'Come: comida'], ['agua', 'Bebe: água']].map(([v, t]) => h('option', { value: v, selected: m.tipo === v }, t))),
            h('label', { title: 'Essencial: aparece em destaque, acima dos demais' }, h('input', { type: 'checkbox', checked: !!m.vital, onChange: (e) => ((m.vital = e.target.checked), desenhar()) }), ' ⭐'),
            h('input', { type: 'text', value: m.ic || '', maxlength: 4, placeholder: 'Ícone', title: 'Ícone (um emoji)', style: 'width:56px', onInput: (e) => (m.ic = e.target.value) }),
            h('input', { type: 'text', value: m.fonte || '', maxlength: 24, placeholder: 'Fonte (ex.: Sangue)', title: 'Usar um item com este nome ou tag sacia o Estado', onInput: (e) => (m.fonte = e.target.value) }),
            h('button', { type: 'button', class: 'btn pequeno perigo', title: 'Remover', onClick: () => (l.splice(i, 1), desenhar()) }, '✕'))),
        h('div', { class: 'med-ed-add' },
          h('select', { class: 'sel', id: 'med-novo' }, h('option', { value: '' }, '➕ Adicionar medidor…'), ...MODELOS.map((m, i) => h('option', { value: String(i) }, `${m.mau} ┃ ${m.bom}`)), h('option', { value: 'x' }, '✏️ Em branco (personalizado)')),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => {
            const v = corpo.querySelector('#med-novo').value;
            if (!v || l.length >= 14) return;
            l.push(novo(v === 'x' ? { mau: 'Mau', bom: 'Bom' } : MODELOS[+v]));
            desenhar();
          } }, 'Adicionar'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => (l.splice(0, l.length, ...padrao()), desenhar()) }, '↺ Restaurar padrão')));
    };
    desenhar();
    RPG.modal({ titulo: '🌡️ Medidores de ' + ficha.nome, corpo, botoes: [{ texto: 'Pronto', tipo: 'primario' }], aoFechar: () => { ficha.medidores = normalizar(ficha.medidores); ctx.mudou(); aoFechar(); } });
  }

  RPG.medidores = { projetar, aoPassarDiasExtremos, quemConsome, mexer, PADRAO, MODELOS, padrao, normalizar, lista, aoAvancar, andar, perdaAndar, cansaco, aoPassarDia, descansar, previa, bloco, cor, efeito, resumoRaca, QUANDO, gatilhosLimpos, normalizarModelos, daRaca, gatilho, novoModelo: novo };
})();
