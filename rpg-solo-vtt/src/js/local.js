// Locais do Mapa: lista de pontos de interesse de uma vila, janela do ponto (Negociar, diálogos) e negociação.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, norm } = RPG;
  const camp = () => RPG.getCamp();
  const B = () => RPG.blocos;
  const ativa = () => {
    const c = camp();
    return c.grupo.find((f) => f.id === c.ativo) || c.grupo[0];
  };

  // faixa do local: imagem (se vertical, o layout vira "imagem à esquerda, o resto à direita"), efeito do hexágono
  // por cima e etiquetas (tipo, tag, zona, hora do dia)
  const IC = () => RPG.wiki.ICONE_TIPO;
  // "LojaArmas" → "Loja Armas" (só na exibição)
  const tagBonita = (t) => String(t || '').replace(/([a-zà-ú0-9])([A-ZÀ-Ú])/g, '$1 $2');
  function faixaLocal(ent, raiz) {
    const bairro = ent.bairroRef ? RPG.wiki.achaEntrada(ent.bairroRef) : null;
    const efeito = ent.efeito || (bairro && bairro.efeito) || '';
    const cor = ent.corBorda || (bairro && bairro.corBorda) || '';
    const tipo = RPG.wiki.tipoLocalDe(ent);
    const min = camp().relogio.min;
    const per = RPG.relogio.periodo(min);
    const noite = per.nome === 'Noite';
    const chips = [
      h('span', { class: 'bn-chip' }, (IC()[tipo] || '') + ' ' + (RPG.wiki.NOME_TIPO[tipo] || 'Local')),
      ent.tag ? h('span', { class: 'bn-chip' }, tagBonita(ent.tag)) : null,
      bairro ? h('span', { class: 'bn-chip' }, h('i', { class: 'bn-ponto', style: cor ? 'background:' + cor : '' }), bairro.nome) : null,
      ent.horario ? h('span', { class: 'bn-chip' }, '🕒 ' + ent.horario) : null,
      h('span', { class: 'bn-chip' }, per.icone + ' ' + per.nome + ' · ' + RPG.relogio.hora(min)),
    ];
    const fx = efeito ? h('div', { class: 'banner-fx bfx-' + efeito + (ent.efeitoSempre || (bairro && bairro.efeitoSempre) ? ' bfx-sempre' : '') }) : null;
    const caixa = h('div', { class: 'local-banner' + (ent.imagem ? '' : ' sem-img') + (noite ? ' noite' : '') + ' per-' + norm(per.nome), style: cor ? '--borda:' + cor : '' });
    if (ent.imagem) {
      const img = h('img', { class: 'local-img', src: ent.imagem, alt: '' });
      const checar = () => {
        if (!img.naturalWidth || img.naturalHeight <= img.naturalWidth * 1.05) return;
        raiz.classList.add('vertical');
        const m = raiz.closest('.modal');
        if (m) m.classList.add('modal-larga');
      };
      img.addEventListener('load', checar);
      setTimeout(checar, 0);
      caixa.append(img);
    }
    caixa.append(...[fx, h('div', { class: 'banner-info' }, chips)].filter(Boolean));
    return caixa;
  }
  const montarLocal = (raiz, ent, ...resto) => {
    raiz.append(faixaLocal(ent, raiz), h('div', { class: 'local-resto' }, ...resto.filter(Boolean)));
    return raiz;
  };

  // gente que está num local: personagens da Wiki ligados a ele (+ donos dos comércios que há nele)
  function pessoasAqui(ent) {
    const lista = [];
    const tem = (p) => lista.some((x) => x.p.id === p.id);
    for (const sec of camp().wiki.secoes) if (sec.tipo === 'personagens') for (const c of sec.categorias) for (const p of c.entradas) if ((RPG.agenda ? RPG.agenda.onde(p) : p.localRef) === ent.id && !tem(p) && p.residenciaRef !== ent.id) lista.push({ p, motivo: '' });
    for (const x of ent.pontos || []) {
      const e = x.ref ? RPG.wiki.achaEntrada(x.ref) : null;
      const d = e && e.proprietarioRef ? RPG.wiki.achaEntrada(e.proprietarioRef) : null;
      if (d && !tem(d)) lista.push({ p: d, motivo: 'Dono: ' + e.nome });
    }
    return lista;
  }
  // 1.108.1 — missões que a Wiki marcou com "Quem pede" = este personagem
  function missoesDoNpc(npc) {
    const l = [];
    if (npc) for (const sec of camp().wiki.secoes) if (sec.tipo === 'missoes') for (const c of sec.categorias) for (const w of c.entradas) if (w.doador === npc.id) l.push(w);
    return l;
  }
  function janelaMissoesNpc(npc, onde, volta) {
    const D = RPG.diario;
    const ref = {};
    const refaz = () => (ref.f(), janelaMissoesNpc(npc, onde, volta));
    const linhas = missoesDoNpc(npc).map((w) => {
      const m = (camp().missoes || []).find((x) => x.wikiRef === w.id);
      const prem = [w.recompensa ? `${RPG.moeda().s} ${w.recompensa}` : '', w.recompensaMG ? `🏅 ${w.recompensaMG} M.G.` : ''].filter(Boolean).join(' · ');
      let acao;
      if (m && m.status === 'concluida') acao = h('span', { class: 'dica' }, '✔ Concluída');
      else if (m && m.status === 'ativa') acao = h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => { const l = D.concluir(m); RPG.toast('Missão concluída!' + (l.length ? ' ' + l.join(' · ') : '')); RPG.aoMudarRelogio && RPG.aoMudarRelogio(); refaz(); } }, 'Concluir');
      else acao = h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => { if (D.aceitarDaWiki(w, onde || npc.nome)) { RPG.toast('Missão aceita! Veja no Diário.'); RPG.aoMudarRelogio && RPG.aoMudarRelogio(); } refaz(); } }, 'Aceitar');
      return h('div', { class: 'quadro-linha', style: 'display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--borda,#3a3f55)' },
        h('div', {}, h('strong', {}, w.nome), w.descricao ? h('div', { class: 'dica' }, w.descricao) : null, prem ? h('div', { class: 'dica' }, prem) : null), acao);
    });
    const corpo = h('div', { class: 'local-dialogo' }, h('div', { class: 'dialogo-quem' }, npc.nome), h('h4', { class: 'sub-titulo' }, 'Tem alguma missão para mim?'), ...(linhas.length ? linhas : [h('p', { class: 'dica' }, 'Nenhuma missão por agora.')]));
    ref.f = RPG.modal({ titulo: npc.nome || 'Personagem', corpo, botoes: [{ texto: 'Voltar', onClick: volta }] });
  }
  // 1.123 — rumores da cidade: o que se ouve nos locais e os boatos sobre o grupo
  function ouvirRumores(vila, volta) {
    const pool = [];
    for (const x of vila.pontos || []) {
      const e = x.ref ? RPG.wiki.achaEntrada(x.ref) : null;
      if (e) for (const r of e.rumores || []) pool.push({ txt: r, de: e.nome });
    }
    if (RPG.noticias) pool.push(...RPG.noticias.boatos(vila));
    const corpo = h('div', { class: 'local-dialogo' });
    let ultimo = -1;
    const sorteia = () => {
      if (!pool.length) return corpo.replaceChildren(h('p', { class: 'dica' }, 'Ninguém tem nada de novo para contar. Adicione rumores nos locais da cidade (editor, aba Serviços) ou faça algo que dê o que falar.'));
      let i = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && i === ultimo) i = (i + 1) % pool.length;
      ultimo = i;
      corpo.replaceChildren(h('p', { class: 'dialogo-texto' }, '🗣️ “' + pool[i].txt + '”'), h('p', { class: 'dica' }, 'Ouvido em: ' + pool[i].de), pool.length > 1 ? h('button', { type: 'button', class: 'btn pequeno', onClick: sorteia }, 'Ouvir outro') : null);
    };
    sorteia();
    RPG.modal({ titulo: '🗣️ Rumores — ' + (vila.nome || 'cidade'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }] });
  }
  // 1.109 — residência: o jogador bate na porta e o morador pode (ou não) atender
  const moradores = (ent) => { const l = []; for (const sec of camp().wiki.secoes) if (sec.tipo === 'personagens') for (const c of sec.categorias) for (const p of c.entradas) if (p.residenciaRef === ent.id) l.push(p); return l; };
  function baterNaPorta(ponto, volta) {
    const A = RPG.agenda;
    const lista = moradores(ponto);
    const r = camp().relogio;
    const res = lista.map((p) => ({ p, b: A.bater(p) }));
    const quem = res.find((x) => x.b.atende);
    const corpo = h('div', { class: 'local-dialogo' }, h('h4', { class: 'sub-titulo' }, '🚪 Você bate na porta…'),
      h('p', { class: 'dialogo-texto' }, quem
        ? (quem.b.motivo === 'sono' ? `${quem.p.nome} abre a porta, com cara de sono.` : `${quem.p.nome} abre a porta.`)
        : res.some((x) => x.b.motivo === 'hostil') ? 'Ninguém responde. Dá para ouvir alguém lá dentro, mas a porta não se abre.' : res.some((x) => x.b.motivo === 'casa') ? 'Há movimento lá dentro, mas ninguém vem abrir.' : 'Ninguém atende. Talvez não haja ninguém em casa agora.'));
    const botoes = [{ texto: 'Voltar', onClick: volta }];
    if (RPG.casa && !RPG.casa.minha(ponto)) botoes.unshift({ texto: '🔓 Arrombar', onClick: () => RPG.casa.arrombar(ponto, { mudou: () => RPG.aoMudarRelogio && RPG.aoMudarRelogio() }, () => baterNaPorta(ponto, volta)) });
    if (quem) botoes.unshift({ texto: 'Conversar com ' + quem.p.nome, tipo: 'primario', onClick: () => {
      if (quem.b.acordou) { const reg = A.reg(quem.p.id); const chave = r.dia + '|' + Math.floor(r.min / 120); if (!reg || reg.acordou !== chave) { A.conhecer(quem.p.id, ponto.nome); A.reg(quem.p.id).acordou = chave; A.ganhar(quem.p.id, -1, 'você o acordou'); RPG.aoMudarRelogio && RPG.aoMudarRelogio(); } }
      conversa(quem.p, () => baterNaPorta(ponto, volta));
    } });
    RPG.modal({ titulo: ponto.nome || 'Casa', corpo, botoes });
  }
  function conversa(p, voltar) {
    const rel = p.relacao || 'Desconhecido';
    const fala = RPG.falaNpc(p, rel);
    if (RPG.agenda) RPG.agenda.conhecer(p.id, (RPG.wiki.achaEntrada(p.localRef) || {}).nome || '');
    RPG.modal({
      titulo: p.nome || 'Personagem',
      corpo: h(
        'div',
        { class: 'dono' },
        p.imagem ? h('img', { class: 'dono-img', src: p.imagem, alt: '' }) : null,
        h('div', { class: 'dono-txt' }, h('strong', {}, p.nome || ''), h('span', { class: 'rel-chip rel-' + norm(rel) }, rel), [p.idade ? p.idade + ' anos' : '', p.profissao || ''].filter(Boolean).length ? h('span', { class: 'dica' }, [p.idade ? p.idade + ' anos' : '', p.profissao || ''].filter(Boolean).join(' · ')) : null, p.descricao ? h('p', { class: 'we-desc' }, p.descricao) : null, fala ? h('p', { class: 'dono-fala' }, '“' + fala + '”') : null)
      ),
      botoes: [...(missoesDoNpc(p).length ? [{ texto: '📜 Missões (' + missoesDoNpc(p).length + ')', onClick: () => janelaMissoesNpc(p, (RPG.wiki.achaEntrada(p.localRef) || {}).nome || '', () => conversa(p, voltar)) }] : []), { texto: 'Voltar', tipo: 'primario', onClick: voltar }],
    });
  }
  const cartoesPessoas = (lista, fechar, reabrir) =>
    h(
      'div',
      { class: 'ponto-cards' },
      lista.map(({ p, motivo }) =>
        h(
          'button',
          { type: 'button', class: 'ponto-card', onClick: () => (fechar(), conversa(p, reabrir)) },
          p.imagem ? h('img', { class: 'pc-img', src: p.imagem, alt: '' }) : h('div', { class: 'pc-img pc-vazio' }, '👤'),
          h('div', { class: 'pc-txt' }, h('strong', { class: 'pc-nome' }, p.nome || 'Sem nome'), h('span', { class: 'rel-chip rel-' + norm(p.relacao || 'Desconhecido') }, p.relacao || 'Desconhecido'), p.profissao ? h('span', { class: 'dica' }, p.profissao) : null, motivo ? h('span', { class: 'dica' }, motivo) : null)
        )
      )
    );

  // dono do local: um Personagem da Wiki (com Relação) ou só um nome digitado
  function dono(ponto) {
    const ent = ponto.proprietarioRef ? RPG.wiki.achaEntrada(ponto.proprietarioRef) : null;
    return { ent, nome: ent ? ent.nome : ponto.proprietario || '', relacao: ent ? ent.relacao || 'Desconhecido' : null };
  }
  const sing = (t) => norm(t).replace(/s$/, ''); // "Armas" = "Arma"
  const FATOR = { Amigo: 0.9, Aliado: 0.85, Rival: 1.1 }; // preço de compra conforme a Relação (Inimigo recusa negociar)

  // nome da categoria da Wiki onde a entrada está ('' se não achar)
  function catDe(id) {
    for (const sec of camp().wiki.secoes) for (const k of sec.categorias) if (k.entradas.some((x) => x.id === id) || (k.grupos || []).some((g) => g.entradas.some((x) => x.id === id))) return k.nome || '';
    return '';
  }
  // ---------- 1) janela do local Externo: faixa, caminho, abas (Comércio · Interno · Locais · Quem está aqui) ----------
  function missaoSelo(ent) {
    if (!(ent.missaoRef || ent.dialogoMissao || ent.missaoTitulo)) return null;
    const m = RPG.diario.missaoDe(ent.id);
    if (m && m.status === 'concluida') return null;
    return h('span', { class: 'selo-missao', title: m ? 'Missão em andamento' : 'Tem missão disponível' }, m ? '📖' : '❗');
  }
  function abrirVila(vila, ctx, voltar, trilha) {
    trilha = trilha || [];
    const reabrir = () => abrirVila(vila, ctx, voltar, trilha);
    const itens = (vila.pontos || []).map((p) => ({ p, ent: p.ref ? RPG.wiki.achaEntrada(p.ref) : null, info: RPG.wiki.pontoInfo(p) }));
    const tipoDe = (x) => (x.ent ? RPG.wiki.tipoLocalDe(x.ent) : 'ponto');
    // as abas são as categorias da Wiki (ex.: Comércio, Residência, Cavernas), na ordem em que os locais aparecem
    const porCat = {}, ordem = [];
    for (const x of itens) {
      const nome = (x.ent && catDe(x.ent.id)) || (tipoDe(x) === 'lugar' ? 'Locais' : 'Comércio');
      const k = norm(nome);
      if (!porCat[k]) { porCat[k] = { nome, lista: [], icone: IC()[tipoDe(x)] || '📍' }; ordem.push(k); }
      porCat[k].lista.push(x);
    }
    const gente = pessoasAqui(vila);
    const abas = ordem.map((k) => [k, porCat[k].icone + ' ' + porCat[k].nome, porCat[k].lista.length]);
    const min = camp().relogio.min;
    const per = RPG.relogio.periodo(min);
    const bairro = vila.bairroRef ? RPG.wiki.achaEntrada(vila.bairroRef) : null;
    const tipoVila = RPG.wiki.tipoLocalDe(vila);
    // um lugar da cidade, já pronto para a carta
    const descreve = ({ ent, info }) => {
      if (!ent) return { nome: info.nome || 'Sem nome', icone: '📍' };
      const tipo = RPG.wiki.tipoLocalDe(ent);
      const aberto = !ent.horario || RPG.relogio.estaAberto(ent.horario, min);
      const j = ent.horario ? RPG.relogio.lerHorario(ent.horario) : null;
      const filhos = (ent.pontos || []).length;
      const nVenda = (ent.venda || []).length;
      const m = RPG.diario.missaoDe(ent.id);
      const temMissao = !!(ent.missaoRef || ent.dialogoMissao || ent.missaoTitulo) && !(m && m.status === 'concluida');
      return {
        nome: info.nome || 'Sem nome',
        imagem: ent.imagem || '',
        icone: IC()[tipo] || '📍',
        tag: ent.tag ? tagBonita(ent.tag) : '',
        estado: ent.horario ? (aberto ? 'aberto' : 'fechado') : '',
        estadoTxt: ent.horario ? (aberto ? 'Aberto · ' + ent.horario : 'Fechado' + (j ? ' · abre às ' + RPG.relogio.hora(j.de) : '')) : '',
        extra: [dicaCasa(ent) || (tipo === 'ponto' && nVenda ? '🛒 ' + nVenda + (nVenda > 1 ? ' itens à venda' : ' item à venda') : tipo === 'lugar' && filhos ? filhos + (filhos > 1 ? ' locais' : ' local') : ''), tipo !== 'lugar' && pessoasAqui(ent).length ? '👥 ' + pessoasAqui(ent).length : ''].filter(Boolean).join(' · '),
        missao: temMissao ? { icone: m ? '📖' : '❗', titulo: m ? 'Missão em andamento' : 'Tem missão disponível' } : null,
        abrir: () => {
          if (tipo === 'ponto') (RPG.batedor ? RPG.batedor.checar(vila, ent, ctx, () => janelaLocal(ent, ctx, reabrir), trilha) : janelaLocal(ent, ctx, reabrir));
          else if (tipo === 'interno') janelaInterno(ent, ctx, reabrir);
          else abrirVila(ent, ctx, reabrir, [...trilha, { ent: vila, abrir: reabrir }]);
        },
      };
    };
    const lugares = {};
    for (const k of ordem) lugares[k] = porCat[k].lista.map(descreve);
    const missoes = itens.map((x, i) => ({ d: descreve(x), x })).filter(({ d }) => d.missao).map(({ d }) => ({ nome: d.nome + (d.missao.icone === '📖' ? ' (em andamento)' : ''), abrir: d.abrir }));
    const aqui = ctx && ctx.aqui;
    const acoes = [];
    const cidade = RPG.wiki.ehCidade(vila); // 1.111: cidade não tem acampar nem mapa próprio
    if (aqui && aqui.grupoAqui && !cidade) acoes.push({ texto: '😴 Descansar aqui', onClick: () => aqui.acampar() });
    if (aqui && aqui.podeMapa && !cidade) acoes.push({ texto: aqui.temMapa ? '🗺️ Abrir mapa deste local' : '🗺️ Criar mapa deste local', onClick: () => aqui.entrar() });
    if (cidade) acoes.push({ texto: '🗣️ Ouvir rumores', onClick: () => ouvirRumores(vila, reabrir) });
    if (cidade && RPG.noticias) { const n = RPG.noticias.contar(vila); acoes.push({ texto: '📰 Quadro de avisos' + (n ? ` (${n} ${n === 1 ? 'novo' : 'novos'})` : ''), onClick: () => RPG.noticias.abrir(vila, ctx, reabrir) }); }
    // 1.119 — painel "Hoje em <cidade>" (só em cidade): clima, festas, promoções e fama do grupo
    let hojeInfo = null;
    if (cidade) {
      const linhas = [];
      const mp = camp().mapa || {};
      const est = RPG.clima && RPG.mapaExtra ? RPG.mapaExtra.ESTACOES[RPG.clima.estacao(camp())] : null;
      linhas.push([per.icone, per.nome + ' · ' + RPG.relogio.hora(min) + ' · Dia ' + camp().relogio.dia]);
      const nomeClima = RPG.clima && RPG.clima.NOMES[mp.clima || ''];
      if (nomeClima) linhas.push([nomeClima.split(' ')[0], nomeClima.replace(/^\S+\s/, '') + (est ? ' · ' + est.nome : '')]);
      const hj = RPG.noticias ? RPG.noticias.hoje(vila) : null;
      if (hj) {
        hj.festas.forEach((a) => linhas.push(['🎉', 'Festival: ' + a.titulo]));
        hj.promos.forEach((a) => linhas.push(['🏷️', 'Promoção: ' + a.titulo]));
        if (hj.breve) linhas.push(['⏳', hj.breve.titulo + ' em ' + hj.breve.emBreve + (hj.breve.emBreve === 1 ? ' dia' : ' dias')]);
        linhas.push(['🏅', hj.feitos ? `O grupo tem ${hj.feitos} feito${hj.feitos > 1 ? 's' : ''} conhecido${hj.feitos > 1 ? 's' : ''} por aqui` : 'Ninguém conhece o grupo por aqui ainda']);
      }
      // 1.123 — o que o povo está fazendo agora (pela Agenda dos personagens)
      const ocup = [];
      const nomeLocal = (id) => { const e = RPG.wiki.achaEntrada(id); return e ? e.nome : ''; };
      const idsCidade = new Set(itens.map((x) => x.p.ref).filter(Boolean));
      for (const sec of camp().wiki.secoes) if (sec.tipo === 'personagens') for (const c of sec.categorias) for (const p of c.entradas) {
        const e = RPG.agenda ? RPG.agenda.estado(p) : null;
        if (!e || !e.local || e.tipo === 'sono' || !idsCidade.has(e.local)) continue;
        ocup.push(`${p.nome} (${nomeLocal(e.local)})`);
      }
      if (ocup.length) linhas.push(['👥', 'Na cidade agora: ' + ocup.slice(0, 4).join(', ') + (ocup.length > 4 ? ` e mais ${ocup.length - 4}` : '')]);
      hojeInfo = { titulo: 'Hoje em ' + (vila.nome || 'cidade'), linhas };
    }
    RPG.cidade.abrir({
      nome: vila.nome || 'Local',
      imagem: vila.imagem || '',
      efeito: vila.efeito || (bairro && bairro.efeito) || '',
      efeitoSempre: !!(vila.efeitoSempre || (bairro && bairro.efeitoSempre)),
      noite: per.nome === 'Noite',
      periodo: cidade ? RPG.wiki && ({ Amanhecer: 'amanhecer', 'Manhã': 'manha', Tarde: 'tarde', Entardecer: 'entardecer', Noite: 'noite' })[per.nome] : '',
      clima: cidade ? (camp().mapa || {}).clima || '' : '',
      hoje: hojeInfo,
      som: cidade ? { clima: (camp().mapa || {}).clima || '', periodo: ({ Amanhecer: 'amanhecer', 'Manhã': 'manha', Tarde: 'tarde', Entardecer: 'entardecer', Noite: 'noite' })[per.nome] || 'dia' } : null,
      chips: [(IC()[tipoVila] || '') + ' ' + (RPG.wiki.NOME_TIPO[tipoVila] || 'Local'), vila.tag ? tagBonita(vila.tag) : '', per.icone + ' ' + per.nome + ' · ' + RPG.relogio.hora(min)].filter(Boolean),
      zona: bairro ? { nome: bairro.nome, cor: vila.corBorda || bairro.corBorda || '' } : null,
      trilha: trilha.map((t) => ({ nome: t.ent.nome, abrir: t.abrir })),
      descricao: vila.descricao || '',
      gente,
      abas,
      itens: lugares,
      missoes,
      acoes,
      voltar,
      falar: (p) => conversa(p, reabrir),
      vazio: 'Nada por aqui ainda. Na Wiki, abra este local em Registro de Viagens e use "Locais dentro" para colocar casas, lojas e outros locais aqui.',
    });
  }

  // janela de um local Interno (residência, galpão, beco…)
  // 1.109.1 — card de residência: mostra uma pista de fora (luz acesa ou janelas escuras)
  function dicaCasa(ent) {
    if (!RPG.agenda || !ent) return '';
    const l = moradores(ent);
    if (!l.length) return '';
    const emCasa = l.some((p) => { const e = RPG.agenda.estado(p); return e.local === ent.id && e.tipo !== 'sono'; });
    return '🚪 Residência · ' + (emCasa ? '💡 luz acesa' : '🌑 janelas escuras');
  }
  function janelaInterno(ent, ctx, voltar) {
    let fechar = () => {};
    const gente = pessoasAqui(ent);
    const corpo = montarLocal(
      h('div', { class: 'local-info' }),
      ent,
      ent.descricao ? h('p', { class: 'we-desc' }, ent.descricao) : h('p', { class: 'dica' }, 'Sem descrição ainda.'),
      gente.length ? [h('h4', { class: 'sub-titulo' }, '👥 Quem está aqui'), cartoesPessoas(gente, () => fechar(), () => janelaInterno(ent, ctx, voltar))] : null
    );
    const porta = moradores(ent).length ? [{ texto: '🚪 Bater na porta', onClick: () => baterNaPorta(ent, () => janelaInterno(ent, ctx, voltar)) }] : [];
    fechar = RPG.modal({ titulo: ent.nome || 'Local', corpo, botoes: [...porta, { texto: voltar ? '‹ Voltar' : 'Fechar', tipo: 'primario', onClick: voltar }] });
  }

  // ---------- 2) janela do ponto de interesse ----------
  function janelaLocal(ponto, ctx, voltarLocal) {
    let fechar = () => {};
    const op = (txt, fn) => h('button', { type: 'button', class: 'btn local-opcao', onClick: () => (fechar(), fn()) }, txt);
    const volta = () => janelaLocal(ponto, ctx, voltarLocal);
    const dialogo = (titulo, texto) => () =>
      RPG.modal({
        titulo: ponto.nome || 'Local',
        corpo: h('div', { class: 'local-dialogo' }, dono(ponto).nome ? h('div', { class: 'dialogo-quem' }, dono(ponto).nome) : null, h('h4', { class: 'sub-titulo' }, titulo), h('p', { class: 'dialogo-texto' }, texto)),
        botoes: [{ texto: 'Voltar', tipo: 'primario', onClick: volta }],
      });
    const dn = dono(ponto);
    const hostil = dn.relacao === 'Inimigo';
    if (dn.ent && RPG.agenda) RPG.agenda.conhecer(dn.ent.id, ponto.nome || '');
    const fala = RPG.falaNpc(dn.ent, dn.relacao);
    const cartaoDono = dn.ent
      ? h(
          'div',
          { class: 'dono' },
          dn.ent.imagem ? h('img', { class: 'dono-img', src: dn.ent.imagem, alt: '' }) : null,
          h('div', { class: 'dono-txt' }, h('strong', {}, dn.nome), h('span', { class: 'rel-chip rel-' + norm(dn.relacao) }, dn.relacao), fala ? h('p', { class: 'dono-fala' }, '“' + fala + '”') : null)
        )
      : null;
    const aberto = RPG.relogio.estaAberto(ponto.horario, camp().relogio.min);
    const espera = RPG.relogio.esperaAteAbrir(ponto.horario, camp().relogio.min);
    const temNegocio = (ponto.venda || []).length || (ponto.compra || []).length;
    const internos = (ponto.pontos || []).map((x) => (x.ref ? RPG.wiki.achaEntrada(x.ref) : null)).filter(Boolean);
    const gente = pessoasAqui({ id: ponto.id, pontos: [] }).filter((x) => !dn.ent || x.p.id !== dn.ent.id);
    const corpo = montarLocal(
      h('div', { class: 'local-info' }),
      ponto,
      ponto.descricao ? h('p', { class: 'we-desc' }, ponto.descricao) : null,
      patenteChip(ponto) ? h('p', { class: 'dica' }, patenteChip(ponto)) : null,
      cartaoDono,
      gente.length ? [h('h4', { class: 'sub-titulo' }, '👥 Também aqui'), cartoesPessoas(gente, () => fechar(), volta)] : null,
      h(
        'div',
        { class: 'local-opcoes' },
        hostil ? h('p', { class: 'local-fechado' }, `${dn.nome} é seu inimigo e se recusa a negociar com você.`) : null,
        !aberto ? h('p', { class: 'local-fechado' }, `🌙 Fechado agora (${ponto.horario}). Hora atual: ${RPG.relogio.hora(camp().relogio.min)}.`) : null,
        !aberto ? op(`Esperar até abrir (${RPG.relogio.duracao(espera)})`, () => (RPG.relogio.avancar(camp(), espera), volta())) : null,
        aberto && !hostil && temNegocio ? op('Negociar', () => negociar(ponto, ctx, volta)) : null,
        aberto && !hostil && (ponto.servicos || []).length ? op('🛏️ Serviços: quarto, comida e bebida', () => servicos(ponto, ctx, volta, { voltarLocal })) : null,
        aberto && !hostil && ponto.cassino && RPG.cassino ? op('🎰 Entrar no cassino', () => RPG.cassino.abrir(ponto, volta)) : null,
        aberto && !hostil && !ponto.banco && !ponto.naoAceitaCheque && (ponto.venda || []).length && RPG.banco && RPG.banco.chequesPortador().length ? op('📜 Trocar cheque por ouro', () => RPG.banco.trocarNaLoja(ponto, volta)) : null,
        aberto && !hostil && ponto.banco && RPG.banco ? op('🏦 Entrar no banco', () => RPG.banco.abrir(ponto, volta)) : null,
        aberto && !hostil && ponto.masmorra && RPG.masmorra ? op('🗝️ Entrar na masmorra', () => RPG.masmorra.entrada(ponto, ctx, volta)) : null,
        aberto && !hostil && ponto.coliseu && RPG.coliseu ? op('🏟️ Entrar no coliseu', () => RPG.coliseu.abrir(ponto, ctx, volta)) : null,
        aberto && (ponto.dialogoMissao || ponto.missaoRef) ? op('Tem alguma missão para mim?', () => missao(ponto, volta)) : null,
        ...(RPG.casa ? RPG.casa.opcoes(ponto, ctx, volta).map((o) => op(o.txt, o.fn)) : []),
        moradores(ponto).length ? op('🚪 Bater na porta', () => baterNaPorta(ponto, volta)) : null,
        aberto && !hostil && missoesDoNpc(dn.ent).length ? op('📜 Missões de ' + dn.nome, () => janelaMissoesNpc(dn.ent, ponto.nome, volta)) : null,
        aberto && !hostil && (ponto.quadro || []).length ? op('📜 Quadro de missões', () => quadro(ponto, ctx, volta)) : null,
        aberto && ponto.dialogoSobre ? op('Me fale mais sobre esse lugar', dialogo('Me fale mais sobre esse lugar', ponto.dialogoSobre)) : null,
        ...internos.map((e) => op('🚪 Entrar: ' + (e.nome || 'Interno'), () => janelaInterno(e, ctx, volta))),
        voltarLocal ? op('‹ Voltar', voltarLocal) : null,
        op('Sair', () => {})
      )
    );
    // comércio aberto: tela cheia (mercadorias à esquerda, dono à direita, opções no meio)
    if (aberto && !hostil && temNegocio) {
      const min = camp().relogio.min;
      const per = RPG.relogio.periodo(min);
      const opcoes = [];
      if ((ponto.servicos || []).length) opcoes.push({ txt: '🛏️ Serviços: quarto, comida e bebida', fn: () => servicos(ponto, ctx, volta, { voltarLocal }) });
      if (ponto.dialogoMissao || ponto.missaoRef) opcoes.push({ txt: 'Tem alguma missão para mim?', fn: () => missao(ponto, volta) });
      if (moradores(ponto).length) opcoes.push({ txt: '🚪 Bater na porta', fn: () => baterNaPorta(ponto, volta) });
      if (!hostil && missoesDoNpc(dn.ent).length) opcoes.push({ txt: '📜 Missões de ' + dn.nome, fn: () => janelaMissoesNpc(dn.ent, ponto.nome, volta) });
      if ((ponto.quadro || []).length) opcoes.push({ txt: '📜 Quadro de missões', fn: () => quadro(ponto, ctx, volta) });
      if (ponto.dialogoSobre) opcoes.push({ txt: 'Me fale mais sobre esse lugar', fala: ponto.dialogoSobre });
      internos.forEach((e) => opcoes.push({ txt: '🚪 Entrar: ' + (e.nome || 'Interno'), fn: () => janelaInterno(e, ctx, volta) }));
      gente.forEach(({ p }) => opcoes.push({ txt: '💬 Falar com ' + (p.nome || 'alguém'), fn: () => conversa(p, volta) }));
      negociar(ponto, ctx, () => {}, {
        opcoes,
        fala: fala || '',
        imagemLocal: ponto.imagem || '',
        voltarLocal,
        chips: [patenteChip(ponto), ponto.tag ? tagBonita(ponto.tag) : '', ponto.horario ? '🕒 ' + ponto.horario : '', per.icone + ' ' + per.nome + ' · ' + RPG.relogio.hora(min)].filter(Boolean),
      });
      return;
    }
    // pousada (só serviços, sem loja): tela cheia própria
    if (aberto && !hostil && !temNegocio && (ponto.servicos || []).length) {
      const opcoes = [];
      if (ponto.dialogoMissao || ponto.missaoRef) opcoes.push({ txt: 'Tem alguma missão para mim?', fn: () => missao(ponto, volta) });
      if (moradores(ponto).length) opcoes.push({ txt: '🚪 Bater na porta', fn: () => baterNaPorta(ponto, volta) });
      if (!hostil && missoesDoNpc(dn.ent).length) opcoes.push({ txt: '📜 Missões de ' + dn.nome, fn: () => janelaMissoesNpc(dn.ent, ponto.nome, volta) });
      if ((ponto.quadro || []).length) opcoes.push({ txt: '📜 Quadro de missões', fn: () => quadro(ponto, ctx, volta) });
      if (ponto.dialogoSobre) opcoes.push({ txt: 'Me fale mais sobre esse lugar', fala: ponto.dialogoSobre });
      internos.forEach((e) => opcoes.push({ txt: '🚪 Entrar: ' + (e.nome || 'Interno'), fn: () => janelaInterno(e, ctx, volta) }));
      gente.forEach(({ p }) => opcoes.push({ txt: '💬 Falar com ' + (p.nome || 'alguém'), fn: () => conversa(p, volta) }));
      servicos(ponto, ctx, () => {}, { opcoes, voltarLocal });
      return;
    }
    fechar = RPG.modal({ titulo: ponto.nome || 'Local', corpo, botoes: [] });
  }

  // diálogo de missão: aceitar / concluir (guardado no Diário)
  function missao(ponto, volta) {
    const D = RPG.diario;
    const m = D.missaoDe(ponto.id);
    const wm = ponto.missaoRef ? RPG.wiki.achaEntrada(ponto.missaoRef) : null;
    const fecharMissao = {};
    const refaz = () => (fecharMissao.f(), missao(ponto, volta));
    const sai = (fn) => () => (fn(), RPG.aoMudarRelogio && RPG.aoMudarRelogio());
    const corpo = h(
      'div',
      { class: 'local-dialogo' },
      dono(ponto).nome ? h('div', { class: 'dialogo-quem' }, dono(ponto).nome) : null,
      h('h4', { class: 'sub-titulo' }, 'Tem alguma missão para mim?'),
      h('p', { class: 'dialogo-texto' }, ponto.dialogoMissao || (wm && wm.descricao) || ''),
      wm || ponto.missaoTitulo || ponto.missaoRecompensa ? h('p', { class: 'dica' }, `📜 ${(wm && wm.nome) || ponto.missaoTitulo || 'Missão'}` + ((wm ? wm.recompensa : ponto.missaoRecompensa) ? ` — recompensa: ${wm ? wm.recompensa : ponto.missaoRecompensa} ${RPG.moeda().nl}` : '')) : null,
      m && m.status === 'concluida' ? h('p', { class: 'dica' }, '✔ Você já concluiu essa missão.') : null,
      m && m.status === 'ativa' ? h('p', { class: 'dica' }, '📖 Missão em andamento (veja no Diário).') : null
    );
    const botoes = [{ texto: 'Voltar', onClick: volta }];
    if (!m) botoes.unshift({ texto: 'Aceitar missão', tipo: 'primario', onClick: sai(() => (D.aceitar(ponto), RPG.toast('Missão aceita! Veja no Diário.'))) });
    else if (m.status === 'ativa') botoes.unshift({ texto: 'Concluir missão' + (m.recompensa || m.mg ? ` (+${[m.recompensa ? m.recompensa + ' ' + RPG.moeda().nl : '', m.mg ? m.mg + ' M.G.' : ''].filter(Boolean).join(' e ')})` : ''), tipo: 'primario', onClick: sai(() => { const l = D.concluir(m); RPG.toast('Missão concluída!' + (l.length ? ' ' + l.join(' · ') : '')); }) });
    fecharMissao.f = RPG.modal({ titulo: ponto.nome || 'Local', corpo, botoes });
  }

  // chip "🏅 Sombra · faltam 70 M.G. para Lâmina" (só em Guildas)
  const patenteChip = (ponto) => {
    if (!(RPG.wiki.ehGuilda && RPG.wiki.ehGuilda(ponto))) return '';
    const p = RPG.guildaPatente(ponto, ativa());
    return '🏅 ' + p.atual.nome + (p.prox ? ` · faltam ${p.falta} M.G. para ${p.prox.nome}` : ' · patente máxima');
  };
  // quadro de missões da Guilda: várias missões, cada uma com patente mínima
  function quadro(ponto, ctx, volta) {
    const D = RPG.diario;
    const f = ativa();
    const ref = {};
    const refaz = () => (ref.f(), quadro(ponto, ctx, volta));
    const linhas = (ponto.quadro || []).map((q) => {
      const w = RPG.wiki.achaEntrada(q.ref);
      if (!w) return null;
      const m = (camp().missoes || []).find((x) => x.wikiRef === w.id);
      const trava = travaPatente(ponto, f, q);
      const prem = [w.recompensa ? `${RPG.moeda().s} ${w.recompensa}` : '', w.recompensaMG ? `🏅 ${w.recompensaMG} M.G.` : ''].filter(Boolean).join(' · ');
      let acao;
      if (m && m.status === 'concluida') acao = h('span', { class: 'dica' }, '✔ Concluída');
      else if (m && m.status === 'ativa') acao = h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => { const l = D.concluir(m); ctx.mudou(); RPG.toast('Missão concluída!' + (l.length ? ' ' + l.join(' · ') : '')); RPG.aoMudarRelogio && RPG.aoMudarRelogio(); refaz(); } }, 'Concluir');
      else if (trava) acao = h('span', { class: 'dica' }, '🔒 ' + trava);
      else acao = h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => { const nm = D.aceitarDaWiki(w, ponto.nome); if (nm) { nm.guilda = ponto.id; ctx.mudou(); RPG.toast('Missão aceita! Veja no Diário.'); } refaz(); } }, 'Aceitar');
      return h('div', { class: 'quadro-linha', style: 'display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--borda,#3a3f55)' },
        h('div', {}, h('strong', {}, w.nome), w.descricao ? h('div', { class: 'dica' }, w.descricao) : null, prem ? h('div', { class: 'dica' }, prem) : null), acao);
    }).filter(Boolean);
    const corpo = h('div', { class: 'local-dialogo' }, h('h4', { class: 'sub-titulo' }, '📜 Quadro de missões'), patenteChip(ponto) ? h('p', { class: 'dica' }, patenteChip(ponto)) : null, ...(linhas.length ? linhas : [h('p', { class: 'dica' }, 'Nenhuma missão no quadro.')]));
    ref.f = RPG.modal({ titulo: ponto.nome || 'Guilda', corpo, botoes: [{ texto: 'Voltar', onClick: volta }] });
  }

  // ---------- 3) negociação ----------
  // a Guilda sempre paga em M.G.; outros locais podem escolher
  const moedaDe = (ponto) => (ponto.moeda === 'mg' || (RPG.wiki.ehGuilda && RPG.wiki.ehGuilda(ponto)) ? 'mg' : undefined);
  // texto do bloqueio por patente ('' = liberado) para um item da venda, serviço ou missão do quadro
  const travaPatente = (ponto, ficha, x) => {
    if (!x || !x.patente || !(RPG.wiki.ehGuilda && RPG.wiki.ehGuilda(ponto)) || RPG.guildaAlcancou(ponto, ficha, x.patente)) return '';
    const p = RPG.guildaPatentes(ponto).find((q) => q.id === x.patente);
    return 'Exige a patente ' + (p ? p.nome : '?');
  };
  const ouroLoja = (ponto) => {
    if (moedaDe(ponto) === 'mg') return 999999; // a loja da Guilda nunca fica sem M.G.
    const m = camp().mapa;
    return m.ouro && m.ouro[ponto.id] != null ? m.ouro[ponto.id] : Number(ponto.ouro) || 0;
  };
  const setOuroLoja = (ponto, v) => {
    if (moedaDe(ponto) === 'mg') return;
    const m = camp().mapa;
    m.ouro = m.ouro || {};
    m.ouro[ponto.id] = Math.max(0, v);
  };
  const PORC_COMPRA = 0.5; // o comerciante paga metade do preço de tabela

  function negociar(ponto, ctx, voltar, extra) {
    const ficha = ativa();
    const M = RPG.moeda(moedaDe(ponto));
    const catArma = (id) => {
      const sec = RPG.wiki.achaSecao('ataques');
      const c = sec && sec.categorias.find((k) => k.entradas.some((e) => e.id === id));
      return !!c && c.id === 'armas';
    };
    const salvar = () => ctx.mudou();
    // 1.120 — estoque, item do dia, promoção do Quadro e regateio
    const C = camp();
    const hoje = () => C.relogio.dia || 1;
    const com = () => { C.comercio = C.comercio || {}; return (C.comercio[ponto.id] = C.comercio[ponto.id] || { est: {}, reg: { dia: 0, pct: 0, tent: false }, vis: 0 }); };
    const repoe = Number(ponto.reposicaoDias) >= 1 ? Number(ponto.reposicaoDias) : 3;
    const vendaDe = (ent) => (ponto.venda || []).find((v) => v.ref === ent.id);
    // { n, voltaEm } ou null (sem limite)
    const estoqueDe = (v) => {
      if (!v || !(v.estoque >= 1)) return null;
      const c = com();
      let s = c.est[v.id];
      if (!s) s = c.est[v.id] = { n: v.estoque, dia: hoje() };
      if (s.n > v.estoque) s.n = v.estoque;
      if (s.n < v.estoque && hoje() - s.dia >= repoe) { s.n = v.estoque; s.dia = hoje(); }
      return { n: s.n, voltaEm: s.n < v.estoque ? Math.max(1, repoe - (hoje() - s.dia)) : 0 };
    };
    // um item por dia fica 15% mais barato (precisa de 3 ou mais itens à venda e ainda ter estoque)
    const itemDoDia = () => {
      const lista = (ponto.venda || []).filter((v) => { const e = estoqueDe(v); return RPG.wiki.achaEntrada(v.ref) && (!e || e.n > 0); });
      if (lista.length < 3) return '';
      let hsh = 0;
      for (const ch of ponto.id + '|' + hoje()) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
      return lista[hsh % lista.length].id;
    };
    const promo = RPG.noticias ? RPG.noticias.descontoEm(ponto) : { pct: 0, nome: '' };
    const regPct = () => { const r = com().reg; return r.dia === hoje() ? r.pct : 0; };
    const precoDe = (e) => {
      if (!e.preco) return 0;
      const v = vendaDe(e);
      const f = (FATOR[dono(ponto).relacao] || 1) * (RPG.mundo ? RPG.mundo.fatorPreco(C) : 1) * (1 - promo.pct / 100) * (1 - regPct() / 100) * (v && v.id === itemDoDia() ? 0.85 : 1);
      return Math.max(1, Math.round(e.preco * f));
    };
    let compras = 0; // itens comprados nesta visita (muda a fala do dono)
    let ultima = { esgotou: false, doDia: false };
    const bonusRel = { Amigo: 2, Aliado: 3, Rival: -2 }[dono(ponto).relacao] || 0;


    function comprar(ent) {
      const preco = precoDe(ent);
      const trav = travaPatente(ponto, ficha, (ponto.venda || []).find((v) => v.ref === ent.id));
      if (trav) return RPG.toast(trav + '.'), false;
      const est0 = estoqueDe(vendaDe(ent));
      if (est0 && est0.n < 1) return RPG.toast('Esgotado. Volta ao estoque em ' + est0.voltaEm + ' dia(s).'), false;
      if ((ficha[M.campo] || 0) < preco) return RPG.toast(M.nome + ' insuficiente.'), false;
      const arma = catArma(ent.id);
      const bloco = arma ? B().blocoArmas(ficha) : B().blocoItens(ficha);
      if (!bloco) return RPG.toast('Esta ficha não tem onde guardar uma arma.'), false;
      const it = { ...B().copiarDaWiki(arma ? 'ataques' : 'lista', ent), ...(arma ? { equipado: false } : {}) };
      bloco.itens.push(it);
      if (it.bonus) B().registrarBonus(ficha, { tipo: 'item', origem: it.bonusOrigem || it.nome }, it.id, it.bonus);
      B().recalcularVida(ficha);
      ficha[M.campo] = (ficha[M.campo] || 0) - preco;
      setOuroLoja(ponto, ouroLoja(ponto) + preco);
      const vv = vendaDe(ent);
      if (est0) { const s = com().est[vv.id]; if (s.n === vv.estoque) s.dia = hoje(); s.n -= 1; }
      compras += 1;
      ultima = { esgotou: !!est0 && est0.n - 1 < 1, doDia: !!vv && vv.id === itemDoDia() };
      salvar();
      RPG.toast(`Comprou ${ent.nome} por ${preco} ${M.nl}.`);
      return true;
    }
    function vender({ it, bloco, preco }, quieto) {
      if (ouroLoja(ponto) < preco) return RPG.toast(`${dono(ponto).nome || 'O comerciante'} não tem ${M.nl} suficiente.`), false;
      B().desfazerBonus(ficha, it.id);
      bloco.itens.splice(bloco.itens.indexOf(it), 1);
      B().recalcularVida(ficha);
      ficha[M.campo] = (ficha[M.campo] || 0) + preco;
      setOuroLoja(ponto, ouroLoja(ponto) - preco);
      salvar();
      if (!quieto) RPG.toast(`Vendeu ${it.nome} por ${preco} ${M.nl}.`);
      return true;
    }
    // mercadorias do comerciante
    const venda = () =>
      (ponto.venda || []).map((v) => ({ e: RPG.wiki.achaEntrada(v.ref), v })).filter((x) => x.e)
        .map(({ e, v }) => ({ travado: travaPatente(ponto, ficha, v), ent: e, nome: e.nome, tag: e.tag || '', tipo: e.tipoItem || (catArma(e.id) ? 'Arma' : ''), imagem: e.imagem || '', peso: Number(e.peso) || 0, preco: precoDe(e), tabela: e.preco || 0, raridade: e.raridade || '', ...(() => { const est = estoqueDe(v); const selos = []; if (v.id === itemDoDia()) selos.push('⭐ Item do dia −15%'); if (promo.pct) selos.push('🏷️ Promoção −' + promo.pct + '%'); if (regPct()) selos.push('🤝 Regateio −' + regPct() + '%'); return { restam: est ? est.n : null, esgotado: !!est && est.n < 1, voltaEm: est ? est.voltaEm : 0, selos }; })() }));
    // a mochila do personagem: tudo aparece, mas só vende o que o comerciante aceita (tags da lista "Compra")
    const seus = () => {
      const compra = (ponto.compra || []).map(sing);
      const lista = [];
      for (const bloco of [B().blocoArmas(ficha), B().blocoItens(ficha)].filter(Boolean))
        for (const it of bloco.itens || []) {
          const ent = it.wikiId ? RPG.wiki.achaEntrada(it.wikiId) : null;
          const tag = it.tag || (ent && ent.tag) || '';
          // o "Tipo do item" (Arma, Armadura, Poção…) é o que as lojas compram; tudo que está no bloco de armas conta como Arma
          const tipo = (ent && ent.tipoItem) || it.tipoItem || (bloco === B().blocoArmas(ficha) ? 'Arma' : '');
          let tabela = ent && ent.preco ? ent.preco : 0;
          const gasto = !!(tabela && RPG.blocos.itemGasto(it));
          // item de usos que acabou: vale o preço de "gasto" (se a Wiki não disser, um quarto do preço normal)
          if (gasto) tabela = ent.precoGasto > 0 ? ent.precoGasto : Math.max(1, Math.floor(tabela / 4));
          lista.push({
            it, ent, bloco, tag, tipo, nome: it.nome, imagem: B().imagemDoItem(it) || '', peso: Number(it.peso) || 0, gasto, equipado: !!it.equipado,
            raridade: (ent && ent.raridade) || it.raridade || '', aceita: [tipo, tag].some((t) => t && compra.includes(sing(t))), preco: tabela ? Math.max(1, Math.floor(tabela * PORC_COMPRA)) : 0,
          });
        }
      return lista;
    };
    const d = dono(ponto);
    const regatear = () => {
      const c = com();
      const d0 = dono(ponto);
      if (c.reg.dia === hoje() && c.reg.tent) return c.reg.pct ? `Já fechamos ${c.reg.pct}% de desconto hoje. Não abuse.` : 'Já tentamos hoje. Preço é preço.';
      const r = RPG.dados.lancar('2d6');
      const total = r ? r.total + bonusRel : 7 + bonusRel;
      c.reg = { dia: hoje(), pct: 0, tent: true };
      let fala;
      if (total >= 8) { c.reg.pct = Math.min(15, 5 + 5 * Math.floor((total - 8) / 3)); fala = `Está bem, está bem… ${c.reg.pct}% de desconto, mas só por hoje!`; }
      else if (total <= 4) { fala = 'Já deu! Não me insulte com essas ofertas.'; if (d0.ent && RPG.agenda) RPG.agenda.ganhar(d0.ent.id, -1, 'regateio ruim'); }
      else fala = 'Esse é o meu preço. Pegar ou largar.';
      salvar();
      return `${fala}  (2d6${bonusRel ? (bonusRel > 0 ? '+' : '') + bonusRel : ''} = ${total}, precisa de 8)`;
    };
    const regateioTxt = () => (com().reg.dia === hoje() && com().reg.tent ? (com().reg.pct ? `🤝 Regateio: −${com().reg.pct}% hoje` : '🤝 Regatear (já tentou hoje)') : '🤝 Regatear o preço');
    const situacao = () => {
      const c = com();
      const min = C.relogio.min;
      const primeira = c.vis === 0;
      c.vis += 1;
      if (primeira) return 'Ah, um rosto novo! Fique à vontade e dê uma olhada.';
      if (promo.pct) return `Chegou na hora certa! ${promo.nome}: ${promo.pct}% de desconto em tudo.`;
      if (ponto.horario && RPG.relogio.estaAberto(ponto.horario, min) && !RPG.relogio.estaAberto(ponto.horario, min + 90)) return 'Estou quase fechando. Decida logo!';
      return '';
    };
    const falaSit = (d.relacao === 'Inimigo') ? '' : situacao();
    const opcoesLoja = [...(((extra || {}).opcoes) || [])];
    if ((ponto.venda || []).length && d.relacao !== 'Inimigo') opcoesLoja.unshift({ txt: regateioTxt, acao: regatear });
    const falaCompra = (ent) => {
      if (ultima.esgotou) return 'Esse era o último! Boa compra.';
      if (ultima.doDia) return 'Bom olho! Esse é o item do dia.';
      if (compras >= 3) return 'Está levando metade da loja, hein? Gosto de freguês assim!';
      if (d.relacao === 'Amigo' || d.relacao === 'Aliado') return 'Para você, sempre! Volte sempre.';
      return 'Negócio fechado!';
    };
    RPG.mercado.abrir({ ponto, ficha, moeda: M, nomeDono: d.nome, relacao: d.relacao, imagemDono: d.ent && d.ent.imagem, olhaPara: d.ent && d.ent.olhaPara, textura: ponto.textura, mudarOlhar: d.ent ? (v) => { d.ent.olhaPara = v; salvar(); } : null, venda, seus, ouroLoja: () => ouroLoja(ponto), comprar, vender, voltar, podeComprar: (ponto.venda || []).length > 0, podeVender: (ponto.compra || []).length > 0, compra: ponto.compra || [], ...(extra || {}), ...(falaSit && !(extra && extra.fala) ? { fala: falaSit } : {}), falaCompra, opcoes: opcoesLoja });
  }

  // ---------- 4) pousada (1.57): a cena (tela cheia) fica em pousada.js; aqui fica a regra de contratar, por personagem ----------
  const ICONE_SERV = { quarto: '🛏️', refeicao: '🍲', bebida: '🍺', pacote: '🏨', outro: '✨' };
  function servicos(ponto, ctx, voltar, extra) {
    const C = camp();
    const grupo = C.grupo || [];
    const d = dono(ponto);
    const M = RPG.moeda(moedaDe(ponto));
    const moeda = () => M.nl;
    const unit = (sv) => (sv.preco > 0 ? Math.max(1, Math.round(sv.preco * (FATOR[d.relacao] || 1) * (RPG.mundo ? RPG.mundo.fatorPreco(C) : 1))) : 0);
    const efeitos = (sv) => [
      travaPatente(ponto, ativa(), sv) ? '🔒 ' + travaPatente(ponto, ativa(), sv) : null,
      sv.horas > 0 ? '⏱ ' + RPG.relogio.duracao(Math.round(sv.horas * 60)) : null,
      sv.descanso === 'longo' ? '🌙 descanso longo' : sv.descanso === 'curto' ? '💤 descanso curto' : null,
      sv.comida ? '🍖 fome +' + sv.comida : null,
      sv.agua ? '💧 sede +' + sv.agua : null,
    ].filter(Boolean);
    // devolve false (e avisa) se não deu; senão { total, apos } — "apos" dispara o evento de acampar depois da animação
    function contratar(sv, lista, pagador) {
      if (!lista.length) return RPG.toast('Marque pelo menos um personagem.'), false;
      for (const f of lista) { const t = travaPatente(ponto, f, sv); if (t) return RPG.toast(`${f.nome}: ${t.charAt(0).toLowerCase() + t.slice(1)}.`), false; }
      const u = unit(sv);
      const total = u * lista.length;
      const pagantes = pagador === 'cada' ? lista.map((f) => [f, u]) : [[grupo.find((f) => f.id === pagador) || ativa(), total]];
      const falta = pagantes.find(([f, v]) => (f[M.campo] || 0) < v);
      if (falta) return RPG.toast(`${falta[0].nome} não tem ${M.nome} suficiente (${falta[1]} ${moeda()}).`), false;
      pagantes.forEach(([f, v]) => v && RPG.diario.darOuro(f, -v, `${sv.nome} em ${ponto.nome || 'local'}`, M.campo));
      setOuroLoja(ponto, ouroLoja(ponto) + total);
      if (sv.horas > 0) RPG.relogio.avancar(C, Math.round(sv.horas * 60), { semDescanso: true });
      for (const f of lista) for (const m of RPG.medidores.lista(f)) {
        if (m.tipo === 'comida' && sv.comida) RPG.medidores.mexer(f, m, sv.comida);
        if (m.tipo === 'agua' && sv.agua) RPG.medidores.mexer(f, m, sv.agua);
      }
      if (sv.descanso !== 'nenhum') {
        const h2 = sv.descanso === 'longo' ? Math.max(8, sv.horas) : Math.max(1, sv.horas);
        if (sv.descanso === 'longo') lista.forEach((f) => RPG.blocos.descansar(f));
        RPG.medidores.descansar(C, h2, { comida: sv.comida > 0 || sv.tipo === 'pacote', agua: sv.agua > 0 || sv.tipo === 'pacote' }, lista);
        if (C.mapa) {
          const vv = RPG.viagem.cfg(C.mapa);
          vv.fadiga = sv.descanso === 'longo' && lista.length === grupo.length ? 0 : Math.max(0, vv.fadiga - Math.max(1, Math.floor(h2 / 2)));
        }
      }
      const nomes = lista.map((f) => f.nome).join(', ');
      RPG.diario.registrar(`${ICONE_SERV[sv.tipo] || ''} ${sv.nome} em ${ponto.nome || 'local'} para ${nomes} (${total} ${moeda()}).`);
      RPG.toast(`${sv.nome}: ${nomes} (${total} ${moeda()}).`);
      ctx.mudou();
      return { total, apos: () => sv.descanso !== 'nenhum' && RPG.eventos && RPG.eventos.disparar('acampar', RPG.eventos.ctxBase({ local: ponto.nome })) };
    }
    const min = C.relogio.min;
    const per = RPG.relogio.periodo(min);
    RPG.pousada.abrir({
      ponto, grupo, ativo: C.ativo, nomeDono: d.nome, relacao: d.relacao,
      imagemDono: d.ent && d.ent.imagem, olhaPara: d.ent && d.ent.olhaPara, textura: ponto.textura,
      mudarOlhar: d.ent ? (v) => { d.ent.olhaPara = v; ctx.mudou(); } : null,
      fala: RPG.falaNpc(d.ent, d.relacao), imagemLocal: ponto.imagem || '',
      servicos: ponto.servicos || [], rumores: ponto.rumores || [], unit, efeitos, contratar, moeda: M, ouroDe: (f) => f[M.campo] || 0,
      relogio: () => ({ dia: C.relogio.dia, min: C.relogio.min }),
      opcoes: (extra && extra.opcoes) || [], voltar, voltarLocal: extra && extra.voltarLocal,
      chips: [patenteChip(ponto), ponto.tag ? tagBonita(ponto.tag) : '', ponto.horario ? '🕒 ' + ponto.horario : '', per.icone + ' ' + per.nome + ' · ' + RPG.relogio.hora(min)].filter(Boolean),
    });
  }

  RPG.local = { abrirVila, janelaLocal, janelaInterno, conversa, pessoasAqui, missoesDoNpc };
})();
