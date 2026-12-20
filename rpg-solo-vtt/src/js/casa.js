// Casa do grupo e residências: comprar, ALUGAR (por semana), tela da casa com estações, dormir, baú, convidar amigos e arrombar portas.
// Campos do local na Wiki: casaGrupo, casaPreco (compra), casaAluguel (ouro por semana), casaEstacoes (lista de chaves de ESTACOES; sem lista = cama, baú, fogão e visitas).
// Aluguel: camp.casas[id].ate = último dia pago (pago adiantado, no máximo 4 semanas à frente). Vencido: a porta se tranca (itens ficam no baú); renovar depois do vencimento custa +10%.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, p, ...k) => RPG.h(t, p, ...k.filter((x) => x != null && x !== false));
  const camp = () => RPG.getCamp();
  const hoje = () => (camp().relogio && camp().relogio.dia) || 1;
  const salva = () => RPG.aoMudarRelogio && RPG.aoMudarRelogio();
  const dados = (id) => { const c = camp(); c.casas = c.casas || {}; const d = (c.casas[id] = c.casas[id] || { bau: [], ouro: 0, convites: {}, comprada: false, saque: false }); d.bau = d.bau || []; d.convites = d.convites || {}; d.ouro = d.ouro || 0; return d; };
  const alugando = (ponto) => !!ponto && Number(ponto.casaAluguel) > 0 && (dados(ponto.id).ate || 0) >= hoje();
  const minha = (ponto) => !!ponto && (ponto.casaGrupo === true || dados(ponto.id).comprada === true || alugando(ponto));
  const ESTACOES = [
    { k: 'cama', ic: '🛏️', nome: 'Cama', dica: 'Dormir 8h e descansar o grupo' },
    { k: 'fogao', ic: '🍲', nome: 'Fogão', dica: 'Cozinhar (ponto perfeito mais largo)' },
    { k: 'bau', ic: '📦', nome: 'Baú', dica: 'Guardar itens e ouro' },
    { k: 'visitas', ic: '🎉', nome: 'Sala de visitas', dica: 'Convidar amigos e aliados' },
    { k: 'alquimia', ic: '⚗️', nome: 'Bancada de alquimia', dica: 'Poções e bombas', nivel: true },
    { k: 'forja', ic: '🔨', nome: 'Forja e bigorna', dica: 'Reparar e melhorar equipamento', nivel: true },
    { k: 'carpintaria', ic: '🪚', nome: 'Bancada de carpintaria', dica: 'Flechas, ferramentas e armadilhas', nivel: true },
    { k: 'estudo', ic: '📚', nome: 'Mesa de estudo', dica: 'Estudar criaturas: bônus de dano', nivel: true },
  ];
  const PADRAO = ['cama', 'bau', 'fogao', 'visitas'];
  const estacoesDe = (ponto) => (Array.isArray(ponto.casaEstacoes) ? ponto.casaEstacoes : PADRAO);
  const nivelDe = (ponto, k) => Math.max(1, Math.min(3, parseInt(ponto.casaNiveis && ponto.casaNiveis[k], 10) || 1));
  const SEMANA = 7, MAX_ADIANTADO = 28;
  const moedaNl = () => RPG.moeda().nl;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const moradoresDe = (ent) => { const l = []; for (const sec of camp().wiki.secoes) if (sec.tipo === 'personagens') for (const c of sec.categorias) for (const p of c.entradas) if (p.residenciaRef === ent.id) l.push(p); return l; };

  function comprar(ponto, ctx, volta) {
    const f = RPG.diario.ativa(), preco = Number(ponto.casaPreco) || 0;
    RPG.modal({
      titulo: '🏠 ' + (ponto.nome || 'Casa'),
      corpo: h('div', { class: 'local-dialogo' }, h('p', {}, `Comprar esta casa por ${preco} ${moedaNl()}? Ela vira a casa do grupo: cama, baú e visitas.`), h('p', { class: 'dica' }, `${f.nome} tem ${f.ouro || 0} ${moedaNl()}.`)),
      botoes: [{ texto: 'Voltar', onClick: volta }, { texto: `Comprar (${preco})`, tipo: 'primario', onClick: () => {
        if ((f.ouro || 0) < preco) { RPG.toast('Ouro insuficiente.'); return volta(); }
        RPG.diario.darOuro(f, -preco, 'compra de ' + (ponto.nome || 'casa'));
        dados(ponto.id).comprada = true;
        RPG.diario.registrar(`🏠 O grupo comprou ${ponto.nome || 'uma casa'} (${preco} ${moedaNl()}).`);
        RPG.toast('Casa comprada!'); ctx.mudou(); salva(); volta();
      } }],
    });
  }

  function alugar(ponto, ctx, volta) {
    const f = RPG.diario.ativa(), d = dados(ponto.id), preco = Number(ponto.casaAluguel) || 0;
    const vencida = (d.ate || 0) > 0 && d.ate < hoje();
    const multa = vencida ? Math.ceil(preco * 0.1) : 0, custo = preco + multa;
    const base = d.ate >= hoje() ? d.ate : hoje() - 1;
    const cheio = base + SEMANA - hoje() + 1 > MAX_ADIANTADO;
    RPG.modal({
      titulo: '🔑 ' + (ponto.nome || 'Casa'),
      corpo: h('div', { class: 'local-dialogo' },
        h('p', {}, `Aluguel: ${preco} ${moedaNl()} por semana, pago adiantado. Uma semana paga vai até o dia ${base + SEMANA}.`),
        vencida ? h('p', { class: 'dica' }, `O aluguel venceu no dia ${d.ate}: renovar agora custa +10% de multa (${multa} ${moedaNl()}).`) : null,
        cheio ? h('p', { class: 'dica' }, 'Já está pago por quatro semanas: não dá para adiantar mais.') : null,
        h('p', { class: 'dica' }, `${f.nome} tem ${f.ouro || 0} ${moedaNl()}.`)),
      botoes: [{ texto: 'Voltar', onClick: volta }, ...(cheio ? [] : [{ texto: `Pagar uma semana (${custo})`, tipo: 'primario', onClick: () => {
        if ((f.ouro || 0) < custo) { RPG.toast('Ouro insuficiente.'); return volta(); }
        RPG.diario.darOuro(f, -custo, 'aluguel de ' + (ponto.nome || 'casa'));
        d.ate = base + SEMANA;
        RPG.diario.registrar(`🔑 O grupo pagou o aluguel de ${ponto.nome || 'uma casa'} (${custo} ${moedaNl()}), pago até o dia ${d.ate}.`);
        RPG.toast(`Aluguel pago até o dia ${d.ate}.`); ctx.mudou(); salva(); volta();
      } }])],
    });
  }

  // ---------- 1.165: tela grande da casa ----------
  const WORK = ['alquimia', 'forja', 'carpintaria', 'estudo'];
  // conforto 1 a 5: +1 por cama, fogão, baú e sala de visitas que a casa tem, +1 a cada 3 níveis somados das bancadas; mínimo 1
  function confortoDe(ponto) {
    const t = estacoesDe(ponto), pts = ['cama', 'fogao', 'bau', 'visitas'].filter((k) => t.includes(k)).length;
    const niv = WORK.filter((k) => t.includes(k)).reduce((n, k) => n + nivelDe(ponto, k), 0), extra = Math.floor(niv / 3);
    return { n: Math.max(1, Math.min(5, pts + extra)), pts, niv, extra };
  }
  // conforto 1 a 4: 8 h de sono (como sempre); conforto 5: 7 h (descansa igual, só gasta menos tempo)
  const HORAS_SONO = (n) => (n >= 5 ? 7 : 8);
  const periodoDe = () => { const hr = Math.floor((((camp().relogio && camp().relogio.min) || 480) % 1440) / 60); return hr < 5 ? 'noite' : hr < 8 ? 'amanhecer' : hr < 17 ? 'dia' : hr < 20 ? 'entardecer' : 'noite'; };
  const horaTxt = () => { const m = ((camp().relogio && camp().relogio.min) || 480) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const vidaGrupo = (f) => { const b = (f.blocos || []).find((x) => x.auto === 'vida'); return b ? `${b.marcados}/${b.total}` : '—'; };
  const JANELA = '<svg viewBox="0 0 120 100" width="120" height="100" aria-hidden="true"><rect x="4" y="4" width="112" height="92" rx="4" fill="#3b2a1a"/><rect class="cj-ceu" x="10" y="10" width="46" height="80"/><rect class="cj-ceu" x="64" y="10" width="46" height="80"/><circle class="cj-astro" cx="33" cy="34" r="9"/><path d="M10 78h46v12H10zM64 78h46v12H64z" fill="#2c4a2c" opacity=".75"/></svg>';
  const LAREIRA = '<svg viewBox="0 0 120 100" width="120" height="100" aria-hidden="true"><rect x="6" y="14" width="108" height="82" rx="3" fill="#5a5148"/><rect x="2" y="8" width="116" height="10" rx="2" fill="#7a6f62"/><rect x="26" y="40" width="68" height="56" rx="4" fill="#1c140e"/><path class="cj-fogo" d="M60 52c8 10 16 14 16 26a16 16 0 0 1-32 0c0-8 4-12 7-17 1 5 4 7 6 7-1-10 0-14 3-16z" fill="#f5a623"/><path class="cj-fogo2" d="M60 66c4 6 8 8 8 14a8 8 0 0 1-16 0c0-4 3-6 4-9 1 3 2 4 4 4-1-4-1-6 0-9z" fill="#fff2a8"/></svg>';
  const svgDiv = (cls, svg) => { const d = h('div', { class: cls, 'aria-hidden': 'true' }); d.innerHTML = svg; return d; };

  function abrirCasa(ponto, ctx, volta) {
    const d = dados(ponto.id), tem = estacoesDe(ponto), conf = confortoDe(ponto), horas = HORAS_SONO(conf.n);
    const aqui = () => abrirCasa(ponto, ctx, volta);
    const sair = (corpo, fn) => { const m = corpo.closest('.modal-fundo'); if (m) m.remove(); fn(); };
    const acao = {
      cama: () => dormir(ponto, ctx, aqui),
      bau: () => bau(ponto, ctx, aqui),
      visitas: () => convidar(ponto, ctx, aqui),
      alquimia: () => RPG.alquimia.abrir({ salvar: ctx.mudou, nivel: nivelDe(ponto, 'alquimia'), local: { nome: ponto.nome || 'Casa' }, aoFechar: aqui }),
      forja: () => RPG.forja.abrir({ salvar: ctx.mudou, nivel: nivelDe(ponto, 'forja'), local: { nome: ponto.nome || 'Casa' }, aoFechar: aqui }),
      carpintaria: () => RPG.carpintaria.abrir({ salvar: ctx.mudou, nivel: nivelDe(ponto, 'carpintaria'), local: { nome: ponto.nome || 'Casa' }, aoFechar: aqui }),
      estudo: () => RPG.estudo.abrir({ salvar: ctx.mudou, nivel: nivelDe(ponto, 'estudo'), local: { nome: ponto.nome || 'Casa' }, aoFechar: aqui }),
      fogao: () => RPG.cozinha.abrir({ salvar: ctx.mudou, local: { nome: ponto.nome || 'Casa', bonus: 0.06 }, aoFechar: aqui }),
    };
    const per = periodoDe();
    const corpo = h('div', { class: `casa-cena casa-grande per-${per}` + (ponto.imagem ? '' : ' sem-img'), style: ponto.imagem ? `background-image:url("${String(ponto.imagem).replace(/"/g, '%22')}")` : '' });
    const falta = (d.ate || 0) - hoje();
    const alugada = Number(ponto.casaAluguel) > 0 && !ponto.casaGrupo && !d.comprada;
    const grupo = camp().grupo || [];
    const estrelas = '★'.repeat(conf.n) + '☆'.repeat(5 - conf.n);
    corpo.append(
      h('div', { class: 'casa-topo' },
        h('div', { class: 'casa-topo-t' }, h('span', { class: 'casa-sub' }, alugada ? 'Casa alugada' : 'Casa do grupo'), h('h2', { class: 'casa-nome' }, ponto.nome || 'Casa')),
        h('div', { class: 'casa-topo-d' },
          h('span', { class: 'casa-chip', title: 'Dia e hora no jogo' }, `📅 Dia ${hoje()} · ${horaTxt()}`),
          h('span', { class: 'casa-chip conforto', title: `Conforto: ${conf.pts} móveis básicos${conf.extra ? ' + ' + conf.extra + ' das bancadas (3 níveis somados = +1)' : ''}. Dormir leva ${horas} h.` }, `🛋️ Conforto ${estrelas}`),
          alugada ? h('span', { class: 'casa-prazo casa-chip' + (falta <= 2 ? ' alerta' : '') }, `🔑 Pago até o dia ${d.ate} (${falta <= 0 ? 'vence hoje' : falta + ' dia' + (falta === 1 ? '' : 's')})`) : null,
          alugada ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => sair(corpo, () => alugar(ponto, ctx, aqui)) }, 'Renovar') : null)),
      h('div', { class: 'casa-grupo' }, ...grupo.slice(0, 4).map((f) => h('span', { class: 'casa-membro' }, h('strong', {}, f.nome), h('small', {}, `❤️ ${vidaGrupo(f)}`)))),
      h('div', { class: 'casa-parede', 'aria-hidden': 'true' }, svgDiv('casa-janela', JANELA), h('div', { class: 'casa-parede-meio' }), svgDiv('casa-lareira', LAREIRA)),
      h('div', { class: 'casa-comodo' }, ESTACOES.map((s) => {
        const ok = tem.includes(s.k), niv = s.nivel ? nivelDe(ponto, s.k) : 0;
        const dica = s.k === 'cama' ? `Dormir ${horas} h e descansar o grupo` : s.dica;
        return h('button', { type: 'button', 'data-k': s.k, class: 'casa-est casa-movel' + (ok ? '' : ' falta'), disabled: !ok, title: ok ? dica : 'Esta casa não tem ' + s.nome.toLowerCase(), onClick: () => {
          if (s.breve) return RPG.toast(`${s.nome}: ainda sem função, chega numa próxima versão.`);
          sair(corpo, acao[s.k]);
        } }, h('span', { class: 'ic' }, ok ? s.ic : '🔒'), h('span', { class: 'nm' }, s.nome), h('small', {}, ok ? dica : 'não tem'),
          ok && s.nivel ? h('span', { class: 'casa-niv', 'aria-label': `Nível ${niv} de 3` }, '●'.repeat(niv) + '○'.repeat(3 - niv)) : null,
          ok && s.k === 'bau' ? h('span', { class: 'casa-niv' }, `${d.bau.length} ${d.bau.length === 1 ? 'item' : 'itens'}${d.ouro ? ' · ' + d.ouro + ' ' + moedaNl() : ''}`) : null);
      })));
    RPG.modal({ titulo: '🏠 ' + (ponto.nome || 'Casa'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'casa-modal casa-grande-modal' });
  }

  function dormir(ponto, ctx, volta) {
    const C = camp(), grupo = C.grupo;
    const horas = HORAS_SONO(confortoDe(ponto).n), conf = confortoDe(ponto).n;
    RPG.relogio.avancar(C, horas * 60, { semDescanso: true });
    grupo.forEach((f) => RPG.blocos.descansar(f));
    RPG.medidores.descansar(C, 8, { comida: false, agua: false }, grupo);
    if (C.mapa) RPG.viagem.cfg(C.mapa).fadiga = 0;
    RPG.diario.registrar(`🛏️ O grupo dormiu em ${ponto.nome || 'casa'} (${horas}h, conforto ${conf}).`);
    RPG.toast(horas < 8 ? `O grupo dormiu e descansou em ${horas}h (conforto ${conf}).` : 'O grupo dormiu e descansou.');
    ctx.mudou();
    if (RPG.eventos) RPG.eventos.disparar('acampar', RPG.eventos.ctxBase({ local: ponto.nome }));
    volta();
  }

  let abaBau = 'itens', buscaBau = '';
  function bau(ponto, ctx, volta) {
    const B = RPG.blocos, D = RPG.diario, d = dados(ponto.id);
    const corpo = h('div', { class: 'casa-bau casa-bau-v2' });
    const f = () => D.ativa();
    const guardar = (bloco, it, semRender) => {
      const ff = f(), arma = bloco === B.blocoArmas(ff);
      B.desfazerBonus(ff, it.id); bloco.itens.splice(bloco.itens.indexOf(it), 1); B.recalcularVida(ff);
      d.bau.push({ arma, it: { ...clone(it), equipado: false } }); if (!semRender) { salva(); ctx.mudou(); desenhar(); }
    };
    const pegar = (x) => {
      const ff = f(), bloco = x.arma ? B.blocoArmas(ff) : B.blocoItens(ff);
      if (!bloco) return RPG.toast('Este personagem não tem onde carregar isso.');
      d.bau.splice(d.bau.indexOf(x), 1); bloco.itens.push(x.it);
      if (x.it.bonus) B.registrarBonus(ff, { tipo: 'item', origem: x.it.bonusOrigem || x.it.nome }, x.it.id, x.it.bonus);
      B.recalcularVida(ff); salva(); ctx.mudou(); desenhar();
    };
    const ouro = (n) => {
      const ff = f();
      if (n > 0 && (ff.ouro || 0) < n) return RPG.toast('Ouro insuficiente.');
      if (n < 0 && d.ouro < -n) return RPG.toast('Não há tanto no baú.');
      D.darOuro(ff, -n, n > 0 ? 'guardou no baú' : 'tirou do baú'); d.ouro += n; salva(); ctx.mudou(); desenhar();
    };
    const casa = (nome) => String(nome || 'Item').toLowerCase().includes(buscaBau.trim().toLowerCase());
    function desenhar() {
      const ff = f(), ehArma = abaBau === 'armas';
      const blocoAtual = ehArma ? B.blocoArmas(ff) : B.blocoItens(ff);
      const mochila = ((blocoAtual && blocoAtual.itens) || []).filter((it) => casa(it.nome));
      const noBau = d.bau.filter((x) => (abaBau === 'itens' ? !x.arma : abaBau === 'armas' ? x.arma : false) && casa(x.it.nome));
      const nArmas = d.bau.filter((x) => x.arma).length, nItens = d.bau.length - nArmas;
      const abas = [['itens', `🎒 Itens (${nItens})`], ['armas', `⚔️ Armas (${nArmas})`], ...(ponto.semOuro ? [] : [['ouro', `🪙 Ouro (${d.ouro})`]])];
      if (!abas.some((a) => a[0] === abaBau)) abaBau = 'itens';
      const lista = (cabeca, linhas, vazio) => h('div', { class: 'casa-col' }, h('h4', { class: 'sub-titulo' }, cabeca), ...(linhas.length ? linhas : [h('p', { class: 'dica' }, vazio)]));
      corpo.replaceChildren(
        h('div', { class: 'casa-bau-abas', role: 'tablist' }, ...abas.map(([k, rot]) => h('button', { type: 'button', role: 'tab', class: 'cl-aba' + (abaBau === k ? ' on' : ''), 'aria-selected': abaBau === k ? 'true' : 'false', onClick: () => { abaBau = k; desenhar(); } }, rot))),
        h('p', { class: 'dica' }, `Mochila de ${ff.nome}${ponto.semOuro ? '' : ` · ouro: ${ff.ouro || 0} · no baú: ${d.ouro}`} · ${d.bau.length} ${d.bau.length === 1 ? 'objeto guardado' : 'objetos guardados'} no baú`),
        abaBau === 'ouro'
          ? h('div', { class: 'casa-ouro' }, h('p', {}, `Você tem ${ff.ouro || 0} e o baú guarda ${d.ouro}.`), h('div', { class: 'cs-lote' }, ...[10, 100, 1000].map((n) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => ouro(n) }, `Guardar ${n}`)), h('button', { type: 'button', class: 'btn pequeno', disabled: !(ff.ouro > 0), onClick: () => ouro(ff.ouro || 0) }, 'Guardar tudo')), h('div', { class: 'cs-lote' }, ...[10, 100, 1000].map((n) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => ouro(-n) }, `Tirar ${n}`)), h('button', { type: 'button', class: 'btn pequeno', disabled: !(d.ouro > 0), onClick: () => ouro(-d.ouro) }, 'Tirar tudo')))
          : h('div', {},
            h('input', { type: 'search', class: 'casa-busca', placeholder: 'Buscar pelo nome...', value: buscaBau, 'aria-label': 'Buscar no baú e na mochila', onInput: (e) => { buscaBau = e.target.value; const pos = e.target.selectionStart; desenhar(); const n = corpo.querySelector('.casa-busca'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } } }),
            h('div', { class: 'casa-duas' },
              lista(`📦 No baú (${noBau.length})`, noBau.map((x) => h('div', { class: 'casa-linha' }, h('span', {}, x.it.nome || 'Item'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => pegar(x) }, 'Pegar'))), buscaBau ? 'Nada com esse nome.' : 'Vazio.'),
              h('div', { class: 'casa-col' }, h('h4', { class: 'sub-titulo' }, `🎒 Na mochila (${mochila.length})`),
                ...(mochila.length ? mochila.map((it) => h('div', { class: 'casa-linha' }, h('span', {}, it.nome || 'Item', it.equipado ? h('small', { class: 'dica' }, ' (equipado)') : null), h('button', { type: 'button', class: 'btn pequeno', onClick: () => guardar(blocoAtual, it) }, 'Guardar'))) : [h('p', { class: 'dica' }, buscaBau ? 'Nada com esse nome.' : 'Mochila vazia.')]),
                mochila.some((it) => !it.equipado) ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { mochila.filter((it) => !it.equipado).forEach((it) => guardar(blocoAtual, it, true)); salva(); ctx.mudou(); desenhar(); } }, 'Guardar tudo (menos equipados)') : null))));
    }
    desenhar();
    RPG.modal({ titulo: '📦 Baú — ' + (ponto.nome || 'Casa'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'casa-modal casa-bau-modal' });
  }

  // convida um amigo ou aliado: Aliado sempre vem; Amigo vem com 2d6 ≥ 5. Uma visita por pessoa por dia.
  function convidar(ponto, ctx, volta) {
    const d = dados(ponto.id), L = RPG.local;
    const amigos = [];
    for (const sec of camp().wiki.secoes) if (sec.tipo === 'personagens') for (const c of sec.categorias) for (const p of c.entradas) if (['Amigo', 'Aliado'].includes(p.relacao)) amigos.push(p);
    const corpo = h('div', { class: 'casa-bau' });
    const convida = (p) => {
      if (d.convites[p.id] === hoje()) return RPG.toast(`${p.nome} já visitou hoje.`);
      let ok = p.relacao === 'Aliado', det = '';
      if (!ok) { const r = RPG.dados.lancar('2d6'); ok = !!r && r.total >= 5; det = r ? ` (2d6 = ${r.total}, precisa de 5)` : ''; }
      d.convites[p.id] = hoje();
      if (!ok) { salva(); RPG.toast(`${p.nome} não pôde vir hoje.` + det); return desenhar(); }
      if (RPG.agenda) { RPG.agenda.conhecer(p.id, ponto.nome || ''); RPG.agenda.ganhar(p.id, 1, 'visita na casa do grupo'); }
      RPG.diario.registrar(`🎉 ${p.nome} visitou ${ponto.nome || 'a casa do grupo'}.`);
      salva(); ctx.mudou(); RPG.toast(`${p.nome} aceitou o convite!` + det);
      L.conversa(p, () => convidar(ponto, ctx, volta));
    };
    function desenhar() {
      corpo.replaceChildren(h('p', { class: 'dica' }, 'Só amigos e aliados aceitam. Aliado sempre vem; amigo vem com 2d6 ≥ 5. A visita rende +1 de afeto.'),
        ...(amigos.length ? amigos.map((p) => h('div', { class: 'casa-linha' }, h('span', {}, p.nome, ' ', h('span', { class: 'rel-chip rel-' + RPG.norm(p.relacao) }, p.relacao)), h('button', { type: 'button', class: 'btn pequeno', disabled: d.convites[p.id] === hoje(), onClick: () => convida(p) }, d.convites[p.id] === hoje() ? 'Já veio hoje' : 'Convidar'))) : [h('p', { class: 'dica' }, 'Você ainda não tem amigos nem aliados na Agenda.')]));
    }
    desenhar();
    RPG.modal({ titulo: '🎉 Convidar — ' + (ponto.nome || 'Casa'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }] });
  }

  // arrombar a casa de outra pessoa: 2d6 contra a dificuldade da fechadura (padrão 9)
  function arrombar(ponto, ctx, volta) {
    const A = RPG.agenda, d = dados(ponto.id);
    const dc = Number(ponto.fechadura) >= 4 ? Number(ponto.fechadura) : 9;
    const dentro = moradoresDe(ponto).filter((p) => A && A.estado(p).local === ponto.id);
    const acordados = dentro.filter((p) => A.estado(p).tipo !== 'sono'), dormindo = dentro.filter((p) => A.estado(p).tipo === 'sono');
    const r = RPG.dados.lancar('2d6'), total = r ? r.total : 7;
    RPG.relogio.avancar(camp(), 15);
    const mal = (lista, n, motivo) => lista.forEach((p) => { A.conhecer(p.id, ponto.nome || ''); A.ganhar(p.id, -n, motivo); });
    const linhas = [];
    if (total < dc) {
      linhas.push('A fechadura resiste e o barulho ecoa pela rua.');
      if (total <= dc - 4 && dentro.length) { mal(dentro, 2, 'tentou arrombar a casa'); linhas.push(`${dentro.map((p) => p.nome).join(', ')} ouviu e ficou furioso.`); }
      RPG.diario.registrar(`🔓 O grupo falhou ao arrombar ${ponto.nome || 'uma casa'}.`);
    } else if (acordados.length) {
      mal(acordados, 3, 'arrombou a casa');
      linhas.push(`A porta cede, mas ${acordados.map((p) => p.nome).join(', ')} está acordado lá dentro e te vê!`);
      RPG.diario.registrar(`🔓 O grupo foi flagrado arrombando ${ponto.nome || 'uma casa'}.`);
    } else {
      linhas.push('A porta cede e você entra sem ser visto.');
      if (dormindo.length) { if (total < dc + 2) { mal(dormindo, 2, 'acordou com um arrombamento'); linhas.push(`O barulho acorda ${dormindo.map((p) => p.nome).join(', ')}, que te encara com raiva.`); } else linhas.push(`${dormindo.map((p) => p.nome).join(', ')} dorme profundamente.`); }
      const tesouro = Number(ponto.tesouro) || 0;
      if (tesouro > 0 && !d.saque) { d.saque = true; RPG.diario.darOuro(RPG.diario.ativa(), tesouro, 'saque em ' + (ponto.nome || 'casa')); linhas.push(`Você encontra ${tesouro} ${moedaNl()} escondidos.`); } else linhas.push('Você vasculha tudo e não encontra nada de valor.');
      RPG.diario.registrar(`🔓 O grupo arrombou ${ponto.nome || 'uma casa'}.`);
    }
    salva(); ctx.mudou();
    RPG.modal({ titulo: '🔓 Arrombar', corpo: h('div', { class: 'local-dialogo' }, ...linhas.map((t) => h('p', { class: 'dialogo-texto' }, t)), h('p', { class: 'dica' }, `2d6 = ${total} (precisa de ${dc})`)), botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }] });
  }

  // opções para a janela do local: [{ txt, fn }]
  function opcoes(ponto, ctx, volta) {
    const l = [];
    if (minha(ponto)) l.push({ txt: '🏠 Entrar na casa', fn: () => abrirCasa(ponto, ctx, volta) });
    else if (Number(ponto.casaAluguel) > 0) { const v = (dados(ponto.id).ate || 0) > 0; l.push({ txt: `🔑 ${v ? 'Renovar aluguel' : 'Alugar'} (${ponto.casaAluguel} ${moedaNl()} por semana)`, fn: () => alugar(ponto, ctx, volta) }); }
    if (!minha(ponto) && Number(ponto.casaPreco) > 0) l.push({ txt: `🏠 Comprar esta casa (${ponto.casaPreco} ${moedaNl()})`, fn: () => comprar(ponto, ctx, volta) });
    return l;
  }
  RPG.casa = { confortoDe, minha, opcoes, arrombar, dados, bau, abrirCasa, alugar, alugando, ESTACOES, PADRAO, nivelDe };
})();
