// Coliseu (1.143): torneios em 3 lutas na arena, usando a tela de Batalha. Local da Wiki com o quadrinho "Este local é um coliseu" (campo coliseu:true).
// Config no local (e.coliseuRanks = { bronze|prata|ouro|campeao: { taxa, premio, criaturas:[ids da Wiki] } }): o jogador escolhe as criaturas de cada rank.
// Fama mínima para entrar: Bronze 0 · Prata 10 · Ouro 30 · Campeão 70. Ganha ao vencer o torneio: +3 / +5 / +8 / +12. Desistir ou perder: −1 (nunca abaixo de 0).
// Torneio: 3 lutas seguidas. Lutas 1 e 2 sorteiam 1 criatura da lista do rank; a luta 3 (final) sorteia 2. Entre as lutas: cada personagem recupera 25% da Vida máxima.
//   Desistir no intervalo: leva 30% (depois da luta 1) ou 60% (depois da luta 2) do prêmio. Vencer a final: prêmio inteiro + fama.
// REGRAS DE ARENA (camp.batalha.arena): sem saque de criaturas, sem butim nem loot, criaturas não fogem. Derrota = todos desmaiam: ficam com 1 de Vida, perdem a taxa e −1 de fama.
// Uma regra de arena por luta, sorteada e mostrada: nenhuma · 🏹 Chuva de flechas (1 de dano a todos no fim de cada rodada, nunca mata) · 👏 Plateia a favor (+1 de dano dos personagens; só com fama 10+).
// 1.144: RIVAIS (cada rank acima de Bronze pode ter um rival na Wiki: sem vencê-lo numa luta de PROMOÇÃO, o rank fica fechado; vitória = +2 de fama) · LUTA DE HONRA (1 duelo contra a criatura da Wiki,
//   fama + prêmio, 1 vez por semana) · CAMPEÃO DO MÊS (evento raro com fama 30+: 25% por dia de visita a cada 30 dias; aceitar = 1 luta contra o campeão, prêmio grande e +10 de fama; recusar adia 15 dias)
//   · TREINO (paga a taxa e rola 2d6: 7+ = +1 de dano no próximo torneio, 11+ = +2; abaixo disso não rende; vale até o fim do próximo torneio/luta de arena) · PATROCÍNIO (fama 30+: a cada 7 dias vale um cheque
//   ao portador de coliseuPatrocinio ouro, dobrado para Campeão; acumula até 4 semanas e é entregue ao entrar no coliseu).
// Dados: camp.coliseu = { fama, vitorias, promovido:{prata,ouro,campeao}, treino, patroc:{ultimo}, honra:{prox}, campeaoMes:{prox,chk}, torneio:{ tipo, pontoId, pontoNome, rank, luta, taxa, premio, ganho, ref, mod } | null }
// Campos do local: coliseuRanks[rank].rival · coliseuHonra{criatura,fama,premio} · coliseuCampeao{criatura,premio,taxa} · coliseuTreino (custo, padrão 20) · coliseuPatrocinio (ouro/semana, padrão 20)
// Ganchos em batalha.js: bt.arena (marca a batalha), saquearCaidos/fuga/butim desligados, modA no dano, 'flechas' no fim da rodada, RPG.coliseu.resolver(bt) depois da narração.
// API: RPG.coliseu.abrir(ponto, ctx, volta) · inscrever(ponto, rank) · resolver(bt) · bonusDano(bt) · aoFimRodadaFlechas(bt) · normalizar(x) · RANKS · fama()
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const nl = () => RPG.moeda().nl;
  const inteiro = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const RANKS = [
    { k: 'bronze', nome: 'Bronze', ic: '🥉', fama: 0, ganho: 3 },
    { k: 'prata', nome: 'Prata', ic: '🥈', fama: 10, ganho: 5 },
    { k: 'ouro', nome: 'Ouro', ic: '🥇', fama: 30, ganho: 8 },
    { k: 'campeao', nome: 'Campeão', ic: '🏆', fama: 70, ganho: 12 },
  ];
  const PARCIAL = [0, 0.3, 0.6], QTD = [1, 1, 2];
  const MODS = { nenhum: ['Sem regra especial', '🏟️'], flechas: ['Chuva de flechas: todos levam 1 de dano no fim de cada rodada (nunca mata)', '🏹'], plateia: ['Plateia a favor: +1 de dano dos personagens', '👏'] };

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    const T = ['torneio', 'promocao', 'honra', 'campeao'];
    const t = x.torneio && typeof x.torneio === 'object' && RANKS.some((r) => r.k === x.torneio.rank) ? { tipo: T.includes(x.torneio.tipo) ? x.torneio.tipo : 'torneio', ref: String(x.torneio.ref || ''), ganho: inteiro(x.torneio.ganho), pontoId: String(x.torneio.pontoId || ''), pontoNome: String(x.torneio.pontoNome || '').slice(0, 60), rank: x.torneio.rank, luta: Math.max(1, Math.min(3, inteiro(x.torneio.luta) || 1)), taxa: inteiro(x.torneio.taxa), premio: inteiro(x.torneio.premio), mod: MODS[x.torneio.mod] ? x.torneio.mod : 'nenhum' } : null;
    const pr = x.promovido || {}, dia = (o, k) => inteiro((o || {})[k]);
    return { fama: Math.min(9999, inteiro(x.fama)), vitorias: Math.min(99999, inteiro(x.vitorias)), promovido: { prata: pr.prata === true, ouro: pr.ouro === true, campeao: pr.campeao === true }, treino: Math.min(2, inteiro(x.treino)), patroc: { ultimo: dia(x.patroc, 'ultimo') }, honra: { prox: dia(x.honra, 'prox') }, campeaoMes: { prox: dia(x.campeaoMes, 'prox'), chk: dia(x.campeaoMes, 'chk') }, torneio: t };
  }
  function db() { const c = camp(); if (!c.coliseu || typeof c.coliseu.fama !== 'number') c.coliseu = normalizar(c.coliseu); return c.coliseu; }
  const fama = () => db().fama;
  const hoje = () => (camp().relogio && camp().relogio.dia) || 1;
  const rankAtual = () => [...RANKS].reverse().find((r) => fama() >= r.fama) || RANKS[0];
  const achaCr = (id) => { const e = id ? RPG.wiki.achaEntrada(id) : null; return e && e.criatura ? e : null; };
  const cfgDe = (ponto, k) => { const r = (ponto.coliseuRanks || {})[k] || {}; return { taxa: inteiro(r.taxa), premio: inteiro(r.premio), criaturas: (Array.isArray(r.criaturas) ? r.criaturas : []).filter((id) => achaCr(id)), rival: achaCr(r.rival) ? r.rival : '' }; };
  const vidaDe = (f) => f.blocos.find((b) => b.auto === 'vida');
  const TOTAL = (t) => (t.tipo === 'torneio' ? 3 : 1);
  const NOME_TIPO = { torneio: 'torneio', promocao: 'luta de promoção', honra: 'luta de honra', campeao: 'luta contra o Campeão do mês' };
  // rank aberto = fama suficiente e (sem rival configurado, ou rival já vencido)
  const aberto = (ponto, r) => fama() >= r.fama && (r.k === 'bronze' || !cfgDe(ponto, r.k).rival || db().promovido[r.k] === true);

  function sortearMod() {
    const pool = fama() >= 10 ? ['nenhum', 'flechas', 'plateia', 'plateia'] : ['nenhum', 'flechas'];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function curar(f, pct) { const v = vidaDe(f); if (v) v.marcados = Math.min(v.total, v.marcados + Math.max(1, Math.ceil(v.total * pct))); }

  function iniciarLuta(ponto, t) {
    const c = camp(), cfg = cfgDe(ponto, t.rank), qtd = t.tipo === 'torneio' ? QTD[t.luta - 1] : 1;
    const bt = c.batalha || (c.batalha = { inimigos: [], selJog: '', selIni: '', emCombate: false, rodada: 0, log: [], desempate: {} });
    bt.inimigos = [];
    t.mod = sortearMod();
    for (let q = 0; q < qtd; q++) {
      const ent = RPG.wiki.achaEntrada(t.tipo === 'torneio' ? cfg.criaturas[Math.floor(Math.random() * cfg.criaturas.length)] : t.ref);
      const mesmos = bt.inimigos.filter((x) => x.ref === ent.id).length;
      const novo = { id: RPG.uid(), ref: ent.id, nome: ent.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: ent.criatura.vida, arm: ent.criatura.armadura || 0, saqueado: true };
      bt.inimigos.push(novo);
      if (!bt.selIni) bt.selIni = novo.id;
    }
    bt.emCombate = false; bt.rodada = 0; bt.caidos = {};
    bt.arena = { pontoId: ponto.id, rank: t.rank, luta: t.luta, mod: t.mod, pendente: '' };
    const D = db();
    bt.log.push({ k: 'info', t: `🏟️ ${ponto.nome || 'Coliseu'}: ${t.tipo === 'torneio' ? `luta ${t.luta} de 3 (${RANKS.find((r) => r.k === t.rank).nome})` : NOME_TIPO[t.tipo]}. ${MODS[t.mod][1]} ${MODS[t.mod][0]}.${D.treino ? ` 🏋️ Treino: +${D.treino} de dano.` : ''}` });
    RPG.toast(`🏟️ ${t.tipo === 'torneio' ? `Luta ${t.luta} de 3` : NOME_TIPO[t.tipo]}. ${MODS[t.mod][0]}.`);
    if (RPG.app && RPG.app.mudou) RPG.app.mudou();
    if (RPG.irPara) RPG.irPara('batalha');
  }

  // pré-condições comuns; devolve quem paga a taxa ou null (já avisou)
  function podeEntrar(taxa) {
    const c = camp(), D = db();
    if (D.torneio) { RPG.toast('Já há uma luta de arena em andamento.'); return null; }
    if (c.batalha && c.batalha.inimigos && c.batalha.inimigos.length) { RPG.toast('Limpe a batalha atual antes de entrar na arena.'); return null; }
    const quem = [RPG.diario.ativa(), ...(c.grupo || [])].filter(Boolean).find((f) => inteiro(f.ouro) >= taxa);
    if (!quem) { RPG.toast(`Ninguém do grupo tem ${taxa} ${nl()} para a taxa.`); return null; }
    return quem;
  }
  function comecar(ponto, t, quem) {
    const D = db();
    if (t.taxa > 0) RPG.diario.darOuro(quem, -t.taxa, 'taxa do coliseu');
    D.torneio = t;
    RPG.diario.registrar(`🏟️ O grupo entrou na arena do ${ponto.nome || 'coliseu'}: ${NOME_TIPO[t.tipo]} ${RANKS.find((r) => r.k === t.rank).nome} (taxa ${t.taxa} ${nl()}, paga por ${quem.nome}).`);
    iniciarLuta(ponto, t);
  }
  function inscrever(ponto, k) {
    const D = db(), r = RANKS.find((x) => x.k === k), cfg = cfgDe(ponto, k);
    if (!cfg.criaturas.length) return RPG.toast('Este rank ainda não tem criaturas lutadoras na Wiki.');
    if (!aberto(ponto, r)) return RPG.toast(fama() < r.fama ? `Precisa de ${r.fama} de fama (você tem ${fama()}).` : 'Vença o rival deste rank primeiro.');
    const quem = podeEntrar(cfg.taxa); if (!quem) return;
    comecar(ponto, { tipo: 'torneio', ref: '', ganho: r.ganho, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: k, luta: 1, taxa: cfg.taxa, premio: cfg.premio, mod: 'nenhum' }, quem);
  }
  function desafiarRival(ponto, k) {
    const r = RANKS.find((x) => x.k === k), cfg = cfgDe(ponto, k);
    if (!cfg.rival) return RPG.toast('Este rank não tem rival na Wiki.');
    if (fama() < r.fama) return RPG.toast(`Precisa de ${r.fama} de fama.`);
    const quem = podeEntrar(cfg.taxa); if (!quem) return;
    comecar(ponto, { tipo: 'promocao', ref: cfg.rival, ganho: 2, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: k, luta: 1, taxa: cfg.taxa, premio: 0, mod: 'nenhum' }, quem);
  }
  function lutaDeHonra(ponto) {
    const H = ponto.coliseuHonra || {}, D = db();
    if (!achaCr(H.criatura)) return RPG.toast('A luta de honra ainda não foi configurada na Wiki.');
    if (D.honra.prox > hoje()) return RPG.toast(`A próxima luta de honra é no dia ${D.honra.prox}.`);
    const quem = podeEntrar(0); if (!quem) return;
    comecar(ponto, { tipo: 'honra', ref: H.criatura, ganho: inteiro(H.fama) || 5, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: rankAtual().k, luta: 1, taxa: 0, premio: inteiro(H.premio), mod: 'nenhum' }, quem);
  }
  function lutaDoCampeao(ponto) {
    const C = ponto.coliseuCampeao || {};
    const quem = podeEntrar(inteiro(C.taxa)); if (!quem) return;
    comecar(ponto, { tipo: 'campeao', ref: C.criatura, ganho: 10, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: 'campeao', luta: 1, taxa: inteiro(C.taxa), premio: inteiro(C.premio), mod: 'nenhum' }, quem);
  }

  // treino: paga e rola 2d6; vale para a próxima luta de arena
  function treinar(ponto, volta) {
    const D = db(), custo = ponto.coliseuTreino != null ? inteiro(ponto.coliseuTreino) : 20, f = RPG.diario.ativa();
    if (D.treino > 0) return RPG.toast(`Você já está treinado (+${D.treino} de dano) para a próxima luta.`);
    if (!f || inteiro(f.ouro) < custo) return RPG.toast(`Precisa de ${custo} ${nl()} no bolso de quem treina.`);
    if (custo > 0) RPG.diario.darOuro(f, -custo, 'treino no coliseu');
    RPG.relogio.avancar(camp(), 120);
    const r = RPG.dados.lancar('2d6'), roll = r ? r.total : 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6);
    D.treino = roll >= 11 ? 2 : roll >= 7 ? 1 : 0;
    RPG.diario.registrar(`🏋️ ${f.nome} treinou no coliseu (${custo} ${nl()}): 2d6 = ${roll} → ${D.treino ? '+' + D.treino + ' de dano na próxima luta' : 'sem proveito'}.`);
    RPG.modal({ titulo: '🏋️ Treino', corpo: h('div', {}, h('p', { class: 'alq-dado' }, `🎲 2d6 = ${roll} (7+ = +1 de dano, 11+ = +2)`), h('p', {}, D.treino ? `Bom treino! Na próxima luta de arena o grupo ganha +${D.treino} de dano.` : 'O treino não rendeu nada desta vez.'), h('p', { class: 'dica' }, `Levou 2 h e custou ${custo} ${nl()}.`)), botoes: [{ texto: 'Voltar', tipo: 'primario', onClick: volta }] });
  }

  // patrocínio: a cada 7 dias (acumula até 4) com fama 30+; entregue como cheque ao portador
  function patrocinar(ponto) {
    const D = db(), f = RPG.diario.ativa();
    if (fama() < 30 || !f || !RPG.banco) return '';
    const base = ponto.coliseuPatrocinio != null ? inteiro(ponto.coliseuPatrocinio) : 20, semanal = base * (fama() >= 70 ? 2 : 1);
    if (!D.patroc.ultimo) { D.patroc.ultimo = hoje(); return ''; }
    const reais = Math.floor((hoje() - D.patroc.ultimo) / 7), semanas = Math.min(4, reais);
    if (semanas < 1 || semanal <= 0) return '';
    D.patroc.ultimo += reais * 7; // semanas além de 4 se perdem (não acumulam)
    const total = semanal * semanas;
    if (!RPG.banco.darCheque(f, total, ponto.nome || 'Coliseu')) return '';
    RPG.diario.registrar(`💸 Patrocínio do ${ponto.nome || 'coliseu'}: cheque de ${total} ${nl()} (${semanas} semana${semanas > 1 ? 's' : ''}).`);
    return `💸 Os patrocinadores pagam ${semanas} semana${semanas > 1 ? 's' : ''}: um cheque ao portador de ${total} ${nl()} foi para o inventário de ${f.nome}.`;
  }

  function limpar(bt) { bt.arena = null; bt.inimigos = []; bt.selIni = ''; bt.emCombate = false; bt.caidos = {}; }
  const fechar = () => { if (RPG.app && RPG.app.mudou) RPG.app.mudou(); };
  const fim = (D, bt) => { D.torneio = null; D.treino = 0; limpar(bt); };

  // chamado por batalha.js depois da narração, quando bt.arena.pendente != ''
  function resolver(bt) {
    const a = bt.arena, D = db(), t = D.torneio, c = camp();
    if (!a || !a.pendente) return;
    const p = a.pendente; a.pendente = '';
    if (!t) return limpar(bt);
    const r = RANKS.find((x) => x.k === t.rank), tot = TOTAL(t), quem = () => RPG.diario.ativa() || c.grupo[0];
    if (p === 'derrota') {
      for (const f of c.grupo) { const v = vidaDe(f); if (v && v.marcados < 1) v.marcados = 1; }
      D.fama = Math.max(0, D.fama - 1); fim(D, bt);
      if (t.tipo === 'campeao') D.campeaoMes.prox = hoje() + 30;
      if (t.tipo === 'honra') D.honra.prox = hoje() + 7;
      RPG.diario.registrar(`🏟️ O grupo desmaiou na ${t.tipo === 'torneio' ? 'luta ' + t.luta + ' do torneio ' + r.nome : NOME_TIPO[t.tipo]}. Perdeu a taxa (${t.taxa} ${nl()}) e 1 de fama.`);
      return RPG.modal({ titulo: '🏟️ Derrotados', corpo: h('div', {}, h('p', {}, `Todos desmaiaram${t.tipo === 'torneio' ? ` na luta ${t.luta} de 3` : ''}. Os atendentes arrastam o grupo para fora, vivo mas dolorido (1 de Vida).`), h('p', { class: 'dica' }, `Perdeu a taxa de ${t.taxa} ${nl()} e 1 de fama. Fama agora: ${D.fama}.`)), botoes: [{ texto: 'Sair da arena', tipo: 'primario', onClick: fechar }] });
    }
    if (t.luta >= tot) {
      const premio = t.premio, q = quem();
      if (q && premio > 0) RPG.diario.darOuro(q, premio, 'prêmio do coliseu');
      D.fama = Math.min(9999, D.fama + t.ganho);
      let extra = '';
      if (t.tipo === 'torneio') D.vitorias++;
      if (t.tipo === 'promocao') { D.promovido[t.rank] = true; extra = `Rank ${r.nome} liberado!`; }
      if (t.tipo === 'honra') { D.honra.prox = hoje() + 7; extra = 'Nova luta de honra só daqui a 7 dias.'; }
      if (t.tipo === 'campeao') { D.campeaoMes.prox = hoje() + 30; D.vitorias++; extra = 'O Campeão do mês foi derrotado!'; }
      fim(D, bt);
      RPG.diario.registrar(`🏆 O grupo venceu: ${NOME_TIPO[t.tipo]} ${r.nome} no ${t.pontoNome}. Prêmio ${premio} ${nl()}, +${t.ganho} de fama (agora ${D.fama}). ${extra}`);
      return RPG.modal({ titulo: '🏆 Vitória!', corpo: h('div', {}, h('p', {}, `A plateia ruge! O grupo venceu: ${NOME_TIPO[t.tipo]} (${r.nome}).`), h('p', {}, `Prêmio: ${premio} ${nl()}${q ? ` (com ${q.nome})` : ''}. Fama: +${t.ganho} (agora ${D.fama}).`), extra ? h('p', { class: 'cz-bonus' }, extra) : null), botoes: [{ texto: 'Sair da arena', tipo: 'primario', onClick: fechar }] });
    }
    const ponto = RPG.wiki.achaEntrada(t.pontoId) || { id: t.pontoId, nome: t.pontoNome, coliseuRanks: {} };
    for (const f of c.grupo) curar(f, 0.25);
    const parcial = Math.floor(t.premio * PARCIAL[t.luta]);
    RPG.diario.registrar(`🏟️ Luta ${t.luta} do torneio ${r.nome} vencida.`);
    RPG.modal({ titulo: `🏟️ Luta ${t.luta} vencida!`, corpo: h('div', {}, h('p', {}, `O grupo respira e recupera 25% da Vida máxima. Próxima: luta ${t.luta + 1} de 3${t.luta + 1 === 3 ? ' (a final, com 2 lutadores)' : ''}.`), h('p', { class: 'dica' }, `Desistir agora leva ${parcial} ${nl()} (${Math.round(PARCIAL[t.luta] * 100)}% do prêmio de ${t.premio}) e custa 1 de fama.`)),
      botoes: [{ texto: `Desistir (${parcial})`, tipo: 'perigo', onClick: () => {
        const q = quem();
        if (q && parcial > 0) RPG.diario.darOuro(q, parcial, 'prêmio parcial do coliseu');
        D.fama = Math.max(0, D.fama - 1); fim(D, bt);
        RPG.diario.registrar(`🏟️ O grupo desistiu do torneio ${r.nome} depois da luta ${t.luta}: ${parcial} ${nl()}, −1 de fama.`); fechar();
      } }, { texto: `Continuar (luta ${t.luta + 1})`, tipo: 'primario', onClick: () => { t.luta++; iniciarLuta(ponto, t); } }] });
  }

  const bonusDano = (bt) => (bt && bt.arena ? (bt.arena.mod === 'plateia' ? 1 : 0) + (db().treino || 0) : 0);

  // evento raro: o Campeão do mês aparece (fama 30+, 25% por dia de visita, a cada 30 dias)
  function campeaoDoMes(ponto, depois) {
    const D = db(), C = ponto.coliseuCampeao || {}, ent = achaCr(C.criatura);
    if (!ent || fama() < 30 || D.torneio || D.campeaoMes.prox > hoje() || D.campeaoMes.chk === hoje()) return depois();
    D.campeaoMes.chk = hoje();
    if (Math.random() >= 0.25) return depois();
    RPG.diario.registrar(`🏆 O Campeão do mês, ${ent.nome}, desafiou o grupo no ${ponto.nome || 'coliseu'}.`);
    RPG.modal({ titulo: '🏆 O Campeão do mês!', corpo: h('div', {}, h('p', {}, `${ent.nome}, o campeão da arena, entra no salão e aponta para o grupo: "Quem me enfrenta?"`), h('p', { class: 'dica' }, `Aceitar: 1 luta contra ${ent.nome}. Taxa ${inteiro(C.taxa)} ${nl()}, prêmio ${inteiro(C.premio)} ${nl()} e +10 de fama. Recusar: ele volta em 15 dias.`)),
      botoes: [{ texto: 'Recusar', onClick: () => { D.campeaoMes.prox = hoje() + 15; depois(); } }, { texto: '⚔️ Aceitar', tipo: 'primario', onClick: () => lutaDoCampeao(ponto) }] });
  }

  function abrir(ponto, ctx, volta) {
    campeaoDoMes(ponto, () => tela(ponto, ctx, volta));
  }
  function tela(ponto, ctx, volta) {
    const D = db(), corpo = h('div', { class: 'local-dialogo' });
    const t = D.torneio, ra = rankAtual();
    const aqui = () => tela(ponto, ctx, volta);
    const pat = patrocinar(ponto);
    const tira = () => corpo.closest('.modal-fundo').remove();
    corpo.append(h('p', {}, `🏟️ ${ponto.nome || 'Coliseu'} · Fama ${D.fama} · Rank ${ra.ic} ${ra.nome} · ${D.vitorias} vitória${D.vitorias === 1 ? '' : 's'}${D.treino ? ` · 🏋️ treinado (+${D.treino} de dano)` : ''}.`), pat ? h('p', { class: 'cz-bonus' }, pat) : null);
    if (t) {
      corpo.append(h('p', {}, `${NOME_TIPO[t.tipo][0].toUpperCase() + NOME_TIPO[t.tipo].slice(1)} em andamento${t.tipo === 'torneio' ? `: luta ${t.luta} de 3` : ''}.`), h('button', { type: 'button', class: 'btn', onClick: () => { tira(); if (RPG.irPara) RPG.irPara('batalha'); } }, '⚔️ Ir à arena'));
    } else {
      corpo.append(h('p', { class: 'dica' }, 'Cada torneio tem 3 lutas seguidas (a última com 2 lutadores). Quem desmaia perde a taxa, mas não morre. Sem fuga, sem saque e sem butim na arena.'));
      for (const r of RANKS) {
        const cfg = cfgDe(ponto, r.k), livre = aberto(ponto, r) && cfg.criaturas.length > 0, rival = cfg.rival ? achaCr(cfg.rival) : null;
        const precisaRival = rival && r.k !== 'bronze' && fama() >= r.fama && D.promovido[r.k] !== true;
        const nomes = cfg.criaturas.map((id) => RPG.wiki.achaEntrada(id).nome);
        corpo.append(h('div', { class: 'banco-linha' }, h('div', {}, h('strong', {}, `${r.ic} ${r.nome}`), h('div', { class: 'dica' }, cfg.criaturas.length ? `Lutadores: ${[...new Set(nomes)].join(', ')}. Taxa ${cfg.taxa} · Prêmio ${cfg.premio} ${nl()} · +${r.ganho} de fama.` : 'Ainda sem lutadores definidos na Wiki.'), fama() < r.fama ? h('div', { class: 'dica' }, `🔒 Precisa de ${r.fama} de fama.`) : null, precisaRival ? h('div', { class: 'dica' }, `🔒 Vença o rival ${rival.nome} para entrar.`) : null, rival && D.promovido[r.k] === true ? h('div', { class: 'dica' }, `✅ Rival ${rival.nome} derrotado.`) : null),
          precisaRival ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { tira(); desafiarRival(ponto, r.k); } }, `Desafiar o rival (${cfg.taxa})`) : h('button', { type: 'button', class: 'btn pequeno', disabled: !livre, onClick: () => { tira(); inscrever(ponto, r.k); } }, `Inscrever (${cfg.taxa})`)));
      }
      const H = ponto.coliseuHonra || {}, hon = achaCr(H.criatura), custo = ponto.coliseuTreino != null ? inteiro(ponto.coliseuTreino) : 20;
      corpo.append(h('p', { class: 'dica' }, 'Extras'),
        hon ? h('div', { class: 'banco-linha' }, h('div', {}, h('strong', {}, '⚔️ Luta de honra'), h('div', { class: 'dica' }, D.honra.prox > hoje() ? `Disponível de novo no dia ${D.honra.prox}.` : `Duelo contra ${hon.nome}: +${inteiro(H.fama) || 5} de fama${inteiro(H.premio) ? ' e ' + inteiro(H.premio) + ' ' + nl() : ''}. Sem taxa; 1 vez por semana.`)), h('button', { type: 'button', class: 'btn pequeno', disabled: D.honra.prox > hoje(), onClick: () => { tira(); lutaDeHonra(ponto); } }, 'Duelar')) : null,
        h('div', { class: 'banco-linha' }, h('div', {}, h('strong', {}, '🏋️ Treino'), h('div', { class: 'dica' }, `${custo} ${nl()} e 2 h. Rola 2d6: 7+ = +1 de dano, 11+ = +2, na próxima luta de arena.`)), h('button', { type: 'button', class: 'btn pequeno', disabled: D.treino > 0, onClick: () => { tira(); treinar(ponto, aqui); } }, D.treino ? 'Já treinado' : 'Treinar')),
        fama() >= 30 ? h('p', { class: 'dica' }, `💸 Patrocínio ativo: um cheque de ${(ponto.coliseuPatrocinio != null ? inteiro(ponto.coliseuPatrocinio) : 20) * (fama() >= 70 ? 2 : 1)} ${nl()} por semana (até 4 semanas acumuladas), entregue ao visitar o coliseu.`) : h('p', { class: 'dica' }, '💸 Com 30 de fama você ganha um patrocinador.'));
    }
    RPG.modal({ titulo: '🏟️ Coliseu', corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }] });
  }

  RPG.coliseu = { abrir, inscrever, desafiarRival, lutaDeHonra, lutaDoCampeao, treinar, patrocinar, campeaoDoMes, resolver, bonusDano, normalizar, db, fama, RANKS, MODS, cfgDe, aberto };
})();
