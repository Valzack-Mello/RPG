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

  // tela da casa: imagem do local ao fundo e as estações como cartões por cima
  function abrirCasa(ponto, ctx, volta) {
    const d = dados(ponto.id), tem = estacoesDe(ponto);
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
    const corpo = h('div', { class: 'casa-cena' + (ponto.imagem ? '' : ' sem-img'), style: ponto.imagem ? `background-image:url("${String(ponto.imagem).replace(/"/g, '%22')}")` : '' });
    const falta = (d.ate || 0) - hoje();
    const alugada = Number(ponto.casaAluguel) > 0 && !ponto.casaGrupo && !d.comprada;
    corpo.append(h('div', { class: 'casa-faixa' },
      h('strong', {}, ponto.nome || 'Casa'),
      alugada ? h('span', { class: 'casa-prazo' + (falta <= 2 ? ' alerta' : '') }, `Aluguel pago até o dia ${d.ate} (${falta === 0 ? 'vence hoje' : falta + ' dia' + (falta === 1 ? '' : 's')})`) : null,
      alugada ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => sair(corpo, () => alugar(ponto, ctx, aqui)) }, 'Renovar') : null),
      h('div', { class: 'casa-estacoes' }, ESTACOES.map((s) => {
        const ok = tem.includes(s.k);
        return h('button', { type: 'button', class: 'casa-est' + (ok ? '' : ' falta'), disabled: !ok, title: ok ? s.dica : 'Esta casa não tem ' + s.nome.toLowerCase(), onClick: () => {
          if (s.breve) return RPG.toast(`${s.nome}: ainda sem função, chega numa próxima versão.`);
          sair(corpo, acao[s.k]);
        } }, h('span', { class: 'ic' }, ok ? s.ic : '🔒'), h('span', { class: 'nm' }, s.nome), h('small', {}, ok ? (s.breve ? 'em breve' : s.dica + (s.nivel ? ' · nível ' + nivelDe(ponto, s.k) : '')) : 'não tem'));
      })));
    RPG.modal({ titulo: '🏠 ' + (ponto.nome || 'Casa'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'casa-modal' });
  }

  function dormir(ponto, ctx, volta) {
    const C = camp(), grupo = C.grupo;
    RPG.relogio.avancar(C, 480, { semDescanso: true });
    grupo.forEach((f) => RPG.blocos.descansar(f));
    RPG.medidores.descansar(C, 8, { comida: false, agua: false }, grupo);
    if (C.mapa) RPG.viagem.cfg(C.mapa).fadiga = 0;
    RPG.diario.registrar(`🛏️ O grupo dormiu em ${ponto.nome || 'casa'} (8h).`);
    RPG.toast('O grupo dormiu e descansou.');
    ctx.mudou();
    if (RPG.eventos) RPG.eventos.disparar('acampar', RPG.eventos.ctxBase({ local: ponto.nome }));
    volta();
  }

  function bau(ponto, ctx, volta) {
    const B = RPG.blocos, D = RPG.diario, d = dados(ponto.id);
    const corpo = h('div', { class: 'casa-bau' });
    const f = () => D.ativa();
    const guardar = (bloco, it) => {
      const ff = f(), arma = bloco === B.blocoArmas(ff);
      B.desfazerBonus(ff, it.id); bloco.itens.splice(bloco.itens.indexOf(it), 1); B.recalcularVida(ff);
      d.bau.push({ arma, it: { ...clone(it), equipado: false } }); salva(); ctx.mudou(); desenhar();
    };
    const pegar = (i) => {
      const ff = f(), x = d.bau[i], bloco = x.arma ? B.blocoArmas(ff) : B.blocoItens(ff);
      if (!bloco) return RPG.toast('Este personagem não tem onde carregar isso.');
      d.bau.splice(i, 1); bloco.itens.push(x.it);
      if (x.it.bonus) B.registrarBonus(ff, { tipo: 'item', origem: x.it.bonusOrigem || x.it.nome }, x.it.id, x.it.bonus);
      B.recalcularVida(ff); salva(); ctx.mudou(); desenhar();
    };
    const ouro = (n) => {
      const ff = f();
      if (n > 0 && (ff.ouro || 0) < n) return RPG.toast('Ouro insuficiente.');
      if (n < 0 && d.ouro < -n) return RPG.toast('Não há tanto no baú.');
      D.darOuro(ff, -n, n > 0 ? 'guardou no baú' : 'tirou do baú'); d.ouro += n; salva(); ctx.mudou(); desenhar();
    };
    function desenhar() {
      const ff = f();
      const itens = [B.blocoArmas(ff), B.blocoItens(ff)].filter(Boolean).flatMap((bl) => (bl.itens || []).map((it) => ({ bl, it })));
      corpo.replaceChildren(...[
        h('p', { class: 'dica' }, ponto.semOuro ? `Mochila de ${ff.nome}.` : `Mochila de ${ff.nome}. Ouro: ${ff.ouro || 0} · no baú: ${d.ouro}`),
        ponto.semOuro ? null : h('div', { class: 'cs-lote' }, [10, 100].map((n) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => ouro(n) }, `Guardar ${n}`)), [10, 100].map((n) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => ouro(-n) }, `Tirar ${n}`))),
        h('h4', { class: 'sub-titulo' }, `📦 No baú (${d.bau.length})`),
        ...(d.bau.length ? d.bau.map((x, i) => h('div', { class: 'casa-linha' }, h('span', {}, x.it.nome || 'Item'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => pegar(i) }, 'Pegar'))) : [h('p', { class: 'dica' }, 'Vazio.')]),
        h('h4', { class: 'sub-titulo' }, '🎒 Na mochila'),
        ...(itens.length ? itens.map(({ bl, it }) => h('div', { class: 'casa-linha' }, h('span', {}, it.nome || 'Item'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => guardar(bl, it) }, 'Guardar'))) : [h('p', { class: 'dica' }, 'Mochila vazia.')])].filter(Boolean));
    }
    desenhar();
    RPG.modal({ titulo: '📦 Baú — ' + (ponto.nome || 'Casa'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }] });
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
  RPG.casa = { minha, opcoes, arrombar, dados, bau, abrirCasa, alugar, alugando, ESTACOES, PADRAO, nivelDe };
})();
