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
// 1.149: APOSTAS (duelo de 2 criaturas; chances por 3000 simulações da mesma função; margem da casa fixa 8% (Wiki: coliseuMargem 1–30); empate devolve; coliseuSemApostas desliga).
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

  // ---------- 1.149: APOSTAS ----------
  // Duelo entre duas criaturas da arena. As regras são simples e mostradas na tela:
  //  · cada rodada, quem tem mais iniciativa (empate: sorteio) ataca primeiro; cada um escolhe 1 ataque ao acaso;
  //  · golpe 2d6: 2 ou 3 erra, 11 ou 12 acerta com +1 de dano; o dano é o do ataque (fixo ou NdM) menos a armadura do alvo (mínimo 0);
  //  · acaba quando alguém chega a 0 de Vida. Passou de 30 rodadas: empate (a aposta volta).
  // As chances mostradas vêm de 3000 duelos simulados com ESTA MESMA função. O pagamento = 0,92 ÷ chance (margem da casa fixa, visível);
  // empate devolve a aposta. O duelo mostrado é sorteado de verdade com os dados na tela; nada é decidido antes.
  const MAX_RODADAS = 30, SIMS = 3000;
  const danoDe = (atk) => {
    const c = (atk.campos || []).find((x) => /dano/i.test(x.rotulo || ''));
    const t = c ? String(c.valor || '') : '';
    const m = t.match(/(\d+)\s*d\s*(\d+)/i);
    if (m) return { n: Math.min(20, +m[1]), d: Math.max(2, Math.min(100, +m[2])), f: 0 };
    const f = parseInt(t, 10);
    return { n: 0, d: 0, f: Number.isFinite(f) ? Math.max(0, f) : 0 };
  };
  function lutador(id, sufixo) {
    const e = achaCr(id); if (!e) return null;
    const cr = e.criatura, atq = (cr.ataques || []).map((a) => ({ nome: a.nome || 'Ataque', ...danoDe(a) })).filter((a) => a.n > 0 || a.f > 0);
    if (!atq.length) return null;
    return { id, img: String(cr.imagem || ''), nome: e.nome + (sufixo || ''), vida: Math.max(1, inteiro(cr.vida) || 1), arm: inteiro(cr.armadura), ini: Number(cr.iniciativa) || 0, atq };
  }
  const d6 = (rnd) => 1 + Math.floor(rnd() * 6);
  function duelo(A, B, rnd) {
    rnd = rnd || Math.random;
    const L = [{ ...A, v: A.vida }, { ...B, v: B.vida }], log = [];
    for (let r = 1; r <= MAX_RODADAS; r++) {
      const ordem = L[0].ini === L[1].ini ? (rnd() < 0.5 ? [0, 1] : [1, 0]) : L[0].ini > L[1].ini ? [0, 1] : [1, 0];
      log.push({ r, t: `— Rodada ${r} —` });
      for (const i of ordem) {
        const a = L[i], o = L[1 - i]; if (a.v <= 0 || o.v <= 0) continue;
        const atk = a.atq[Math.floor(rnd() * a.atq.length)];
        const g1 = d6(rnd), g2 = d6(rnd), g = g1 + g2;
        if (g <= 3) { log.push({ r, t: `${a.nome} usa ${atk.nome}: 🎲 ${g1}+${g2} = ${g} — errou!` }); continue; }
        let dano = atk.f, txt = String(atk.f);
        if (atk.n) { const ds = Array.from({ length: atk.n }, () => 1 + Math.floor(rnd() * atk.d)); dano = ds.reduce((x, y) => x + y, 0); txt = `${atk.n}d${atk.d} [${ds.join('+')}]`; }
        const crit = g >= 11 ? 1 : 0;
        const final = Math.max(0, dano + crit - o.arm);
        o.v = Math.max(0, o.v - final);
        log.push({ r, t: `${a.nome} usa ${atk.nome}: 🎲 ${g1}+${g2} = ${g}${crit ? ' (crítico +1)' : ''} · dano ${txt}${o.arm ? ` − armadura ${o.arm}` : ''} = ${final}. ${o.nome}: ${o.v}/${o.vida} de Vida.` });
        if (o.v <= 0) { log.push({ r, t: `💥 ${o.nome} caiu!` }); break; }
      }
      if (L[0].v <= 0 || L[1].v <= 0) break;
    }
    const venc = L[0].v <= 0 && L[1].v <= 0 ? 'empate' : L[1].v <= 0 ? 'a' : L[0].v <= 0 ? 'b' : 'empate';
    if (venc === 'empate') log.push({ r: 99, t: '🤝 Empate: ninguém caiu a tempo.' });
    return { venc, log };
  }
  function chances(A, B, n, rnd) {
    n = n || SIMS; const c = { a: 0, b: 0, empate: 0 };
    for (let i = 0; i < n; i++) c[duelo(A, B, rnd).venc]++;
    return { a: c.a / n, b: c.b / n, empate: c.empate / n, n };
  }
  const margemDe = (ponto) => (ponto.coliseuMargem > 0 ? Math.min(30, ponto.coliseuMargem) : 8) / 100;
  // multiplicador pago (aposta inclusa) para uma chance p; empate devolve a aposta, então a chance conta só entre quem ganha
  const pagamento = (p, empate, margem) => { const cond = p / Math.max(0.0001, 1 - empate); return cond > 0 ? (1 - margem) / cond : 0; };
  const MIN_CHANCE = 0.03, MIN_PAGA = 1.01;
  const aposta_ok = (p, empate, margem) => p >= MIN_CHANCE && pagamento(p, empate, margem) >= MIN_PAGA;

  function poolApostas(ponto) {
    const ids = [...new Set(['bronze', 'prata', 'ouro', 'campeao'].flatMap((k) => cfgDe(ponto, k).criaturas))];
    return ids.filter((id) => lutador(id));
  }
  function novoPar(ponto) {
    const ids = poolApostas(ponto); if (!ids.length) return null;
    // sorteia alguns pares e fica com o mais parelho (as chances mostradas continuam sendo as reais daquele par)
    let melhor = null;
    for (let q = 0; q < (ids.length > 1 ? 8 : 1); q++) {
      const i1 = ids[Math.floor(Math.random() * ids.length)], i2 = ids[Math.floor(Math.random() * ids.length)];
      const A = lutador(i1, i1 === i2 ? ' (azul)' : ''), B = lutador(i2, i1 === i2 ? ' (vermelho)' : ''), ch = chances(A, B, 600);
      const dif = Math.abs(ch.a - ch.b);
      if (!melhor || dif < melhor.dif) melhor = { A, B, dif };
    }
    return { A: melhor.A, B: melhor.B, ch: chances(melhor.A, melhor.B) };
  }
  const pct = (x) => (x * 100).toFixed(1).replace('.', ',') + '%';
  const fmtX = (x) => '×' + x.toFixed(2).replace('.', ',');

  // aposta: tira o ouro, sorteia o duelo, paga/devolve; retorna o resultado (o replay na tela é só a leitura do log)
  function resolverAposta(ponto, par, lado, valor) {
    const f = RPG.diario.ativa(), margem = margemDe(ponto);
    valor = Math.floor(valor);
    if (!f || !(valor >= 1)) return { erro: 'Escolha um valor de pelo menos 1.' };
    if (valor > inteiro(f.ouro)) return { erro: `${f.nome} só tem ${inteiro(f.ouro)} ${nl()} no bolso.` };
    const p = par.ch[lado];
    if (p < MIN_CHANCE) return { erro: 'A chance desse lado é baixa demais para apostar.' };
    if (pagamento(p, par.ch.empate, margem) < MIN_PAGA) return { erro: 'Favorito demais: pagaria menos que a aposta.' };
    RPG.diario.darOuro(f, -valor, 'aposta no coliseu');
    RPG.relogio.avancar(camp(), 15);
    const r = duelo(par.A, par.B);
    const mult = pagamento(p, par.ch.empate, margem);
    let ganho = 0, texto;
    if (r.venc === 'empate') { ganho = valor; texto = `Empate: a aposta de ${valor} ${nl()} volta inteira.`; }
    else if (r.venc === lado) { ganho = Math.floor(valor * mult); texto = `Você acertou! Pagamento ${fmtX(mult)}: recebe ${ganho} ${nl()} (lucro ${ganho - valor}).`; }
    else texto = `Você errou: perdeu ${valor} ${nl()}.`;
    if (ganho > 0) RPG.diario.darOuro(f, ganho, 'aposta no coliseu');
    const nomeLado = lado === 'a' ? par.A.nome : par.B.nome;
    RPG.diario.registrar(`🎲 ${f.nome} apostou ${valor} ${nl()} em ${nomeLado} no ${ponto.nome || 'coliseu'} (${par.A.nome} × ${par.B.nome}): ${r.venc === 'empate' ? 'empate, aposta devolvida' : r.venc === lado ? `ganhou ${ganho - valor}` : `perdeu ${valor}`}.`);
    return { ...r, ganho, texto, valor, mult, lado };
  }


  // ---------- visual (1.150) ----------
  const urlCss = (u) => `background-image:url("${String(u).replace(/"/g, '%22')}")`;
  const retrato = (img, classe, nome) => h('div', { class: 'cl-ret ' + (classe || ''), role: img ? 'img' : null, 'aria-label': nome || null, style: img ? urlCss(img) : '' }, img ? null : h('span', { class: 'cl-ret-ic', 'aria-hidden': 'true' }, '👹'));
  const imgDe = (id) => { const e = achaCr(id); return e ? String(e.criatura.imagem || '') : ''; };
  const add = (el, ...c) => el.append(...c.filter((x) => x !== null && x !== undefined && x !== false));

  function apostas(ponto, ctx, volta) {
    const corpo = h('div', { class: 'cl-cena cl-apostas' + (ponto.imagem ? '' : ' sem-img'), style: ponto.imagem ? urlCss(ponto.imagem) : '' }), margem = margemDe(ponto);
    let par = novoPar(ponto), valor = 10;
    const aqui = () => apostas(ponto, ctx, volta);
    const f = RPG.diario.ativa();
    if (!par) { RPG.toast('Este coliseu ainda não tem lutadores com ataque de dano na Wiki.'); return volta && volta(); }
    const tira = () => { const m = corpo.closest('.modal-fundo'); if (m) m.remove(); };
    const logBox = h('div', { class: 'cl-pergaminho cl-log', 'aria-live': 'polite' }, h('span', { class: 'dica' }, 'O duelo aparece aqui depois da aposta.'));
    const entrada = h('input', { type: 'number', class: 'cr-num', min: 1, step: 1, value: valor, 'aria-label': 'Valor da aposta', onInput: (ev) => { valor = Math.floor(Number(ev.target.value) || 0); } });
    const lado = (L, k, rot, cor) => {
      const p = par.ch[k], ok = aposta_ok(p, par.ch.empate, margem);
      return h('div', { class: 'cl-lutador ' + cor },
        retrato(L.img, 'grande', L.nome),
        h('strong', { class: 'cl-lut-nome' }, `${rot} ${L.nome}`),
        h('div', { class: 'cl-chips' }, h('span', {}, `❤ ${L.vida}`), h('span', {}, `🛡 ${L.arm}`), h('span', {}, `⚡ ${L.ini}`)),
        h('div', { class: 'dica' }, L.atq.map((a) => `${a.nome} (${a.n ? a.n + 'd' + a.d : a.f})`).join(' · ')),
        h('div', { class: 'cl-chance' }, pct(p)),
        h('div', { class: 'dica' }, ok ? `paga ${fmtX(pagamento(p, par.ch.empate, margem))}` : p < MIN_CHANCE ? 'chance baixa demais' : 'favorito demais: pagaria menos que a aposta'),
        h('button', { type: 'button', class: 'btn pequeno', disabled: !ok, onClick: () => apostar(k) }, 'Apostar'));
    };
    function apostar(k) {
      valor = Math.floor(Number(entrada.value) || 0);
      const r = resolverAposta(ponto, par, k, valor);
      if (r.erro) return RPG.toast(r.erro);
      if (RPG.app && RPG.app.mudou) RPG.app.mudou();
      [...corpo.querySelectorAll('button')].forEach((b) => (b.disabled = true));
      const linhas = r.log;
      const fim = () => { logBox.replaceChildren(...linhas.map((l) => h('div', { class: l.t.startsWith('—') ? 'cl-rod' : '' }, l.t)), h('p', { class: 'cl-resultado ' + (r.venc === 'empate' ? 'emp' : r.venc === k ? 'ganhou' : 'perdeu') }, `🏁 ${r.venc === 'empate' ? 'Empate' : (r.venc === 'a' ? par.A.nome : par.B.nome) + ' venceu'}. ${r.texto}`), h('button', { type: 'button', class: 'btn pequeno', onClick: () => { tira(); aqui(); } }, 'Outro duelo')); logBox.scrollTop = 0; };
      const rapido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (rapido) return fim();
      logBox.replaceChildren(); let i = 0;
      const pular = h('button', { type: 'button', class: 'btn pequeno', onClick: () => { clearInterval(tm); fim(); } }, 'Pular');
      const tm = setInterval(() => { if (!document.body.contains(corpo)) return clearInterval(tm); if (i >= linhas.length) { clearInterval(tm); return fim(); } logBox.append(h('div', { class: linhas[i].t.startsWith('—') ? 'cl-rod' : '' }, linhas[i++].t)); logBox.scrollTop = logBox.scrollHeight; }, 650);
      logBox.append(pular);
    }
    const pa = Math.round(par.ch.a * 100), pe = Math.round(par.ch.empate * 100), pb = Math.max(0, 100 - pa - pe);
    add(corpo, h('div', { class: 'cl-topo' }, h('h2', { class: 'cl-nome' }, '🎲 Apostas'), h('span', { class: 'cl-bolso' }, `${f ? f.nome : ''}: ${f ? inteiro(f.ouro) : 0} ${nl()}`)),
      h('div', { class: 'cl-vs-grade' }, lado(par.A, 'a', '🔵', 'azul'), h('div', { class: 'cl-vs' }, 'VS'), lado(par.B, 'b', '🔴', 'vermelho')),
      h('div', { class: 'cl-barra-chance', role: 'img', 'aria-label': `Chances: ${pct(par.ch.a)} azul, ${pct(par.ch.empate)} empate, ${pct(par.ch.b)} vermelho` }, h('i', { class: 'azul', style: `width:${pa}%` }), h('i', { class: 'emp', style: `width:${pe}%` }), h('i', { class: 'verm', style: `width:${pb}%` })),
      h('div', { class: 'cl-aposta-linha' }, h('label', { class: 'we-linha' }, 'Valor ', entrada, ' ' + nl()), h('span', { class: 'dica' }, `Empate: ${pct(par.ch.empate)} (devolve a aposta) · ${par.ch.n} duelos simulados · casa fica com ${Math.round(margem * 100)}%`)),
      logBox,
      h('details', { class: 'cl-regras' }, h('summary', {}, 'Como é o duelo'), h('p', { class: 'dica' }, `Iniciativa maior ataca primeiro; golpe 2d6 (2–3 erra, 11–12 crítico +1); dano do ataque menos a armadura; 30 rodadas sem vencedor = empate. Pagamento = ${(1 - margem).toFixed(2).replace('.', ',')} ÷ chance. Cada duelo leva 15 min.`)));
    RPG.modal({ titulo: '🎲 Apostas do coliseu', corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'coliseu-modal' });
  }

  function tela(ponto, ctx, volta) {
    const D = db(), corpo = h('div', { class: 'cl-cena' + (ponto.imagem ? '' : ' sem-img'), style: ponto.imagem ? urlCss(ponto.imagem) : '' });
    const t = D.torneio, ra = rankAtual();
    const aqui = () => tela(ponto, ctx, volta);
    const pat = patrocinar(ponto);
    const tira = () => { const m = corpo.closest('.modal-fundo'); if (m) m.remove(); };
    const marco = (n) => h('span', { class: 'cl-marco' + (D.fama >= n ? ' ok' : ''), style: `left:${(n / 70) * 100}%` }, h('i', {}), h('small', {}, n));
    add(corpo, h('div', { class: 'cl-topo' },
      h('h2', { class: 'cl-nome' }, ponto.nome || 'Coliseu'),
      h('span', { class: 'cl-rank ' + ra.k }, `${ra.ic} ${ra.nome}`)),
      h('div', { class: 'cl-fama' },
        h('div', { class: 'cl-fama-txt' }, h('strong', {}, `Fama ${D.fama}`), h('span', {}, `${D.vitorias} vitória${D.vitorias === 1 ? '' : 's'}`), D.treino ? h('span', { class: 'cl-treinado' }, `🏋️ treinado (+${D.treino} de dano)`) : null),
        h('div', { class: 'cl-barra', role: 'img', 'aria-label': `Fama ${D.fama} de 70` }, h('div', { class: 'cl-barra-cheia', style: `width:${Math.min(100, (D.fama / 70) * 100)}%` }), marco(10), marco(30), marco(70))),
      pat ? h('p', { class: 'cl-aviso' }, pat) : null);
    if (t) {
      const total = TOTAL(t);
      add(corpo, h('div', { class: 'cl-andamento' },
        h('p', { class: 'cl-andamento-t' }, `${NOME_TIPO[t.tipo][0].toUpperCase() + NOME_TIPO[t.tipo].slice(1)} em andamento`),
        total > 1 ? h('div', { class: 'cl-chave', role: 'img', 'aria-label': `Luta ${t.luta} de ${total}` }, ...Array.from({ length: total }, (_, k) => [k ? h('b', { class: 'liga' + (k < t.luta ? ' ok' : '') }) : null, h('i', { class: k + 1 < t.luta ? 'feita' : k + 1 === t.luta ? 'atual' : '' }, k + 1)]).flat()) : null,
        h('button', { type: 'button', class: 'btn', onClick: () => { tira(); if (RPG.irPara) RPG.irPara('batalha'); } }, '⚔️ Ir à arena')));
    } else {
      const grade = h('div', { class: 'cl-ranks' });
      for (const r of RANKS) {
        const cfg = cfgDe(ponto, r.k), tem = cfg.criaturas.length > 0, livre = aberto(ponto, r) && tem, rival = cfg.rival ? achaCr(cfg.rival) : null;
        const precisaRival = !!rival && r.k !== 'bronze' && fama() >= r.fama && D.promovido[r.k] !== true;
        const unicos = [...new Set(cfg.criaturas)];
        const estado = fama() < r.fama ? 'tranc' : precisaRival ? 'rival' : !tem ? 'vazio' : 'livre';
        add(grade, h('div', { class: `cl-carta ${r.k} ${estado}` },
          h('div', { class: 'cl-carta-topo' }, h('strong', {}, `${r.ic} ${r.nome}`), h('span', { class: 'cl-ganho' }, `+${r.ganho} fama`)),
          tem ? h('div', { class: 'cl-retratos' }, ...unicos.slice(0, 4).map((id) => h('div', { class: 'cl-lut' }, retrato(imgDe(id), '', RPG.wiki.achaEntrada(id).nome), h('small', {}, RPG.wiki.achaEntrada(id).nome)))) : h('p', { class: 'dica' }, 'Sem lutadores na Wiki.'),
          h('div', { class: 'cl-valores' }, h('span', {}, `🪙 Taxa ${cfg.taxa}`), h('span', {}, `🏆 Prêmio ${cfg.premio}`)),
          fama() < r.fama ? h('p', { class: 'cl-trava' }, `🔒 Precisa de ${r.fama} de fama`) : null,
          precisaRival ? h('div', { class: 'cl-rival' }, retrato(imgDe(cfg.rival), 'peq', rival.nome), h('span', { class: 'cl-vs-peq' }, 'VS'), h('div', {}, h('small', {}, 'Rival do rank'), h('strong', {}, rival.nome))) : null,
          rival && D.promovido[r.k] === true ? h('p', { class: 'cl-ok' }, `✅ Rival ${rival.nome} derrotado`) : null,
          precisaRival ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { tira(); desafiarRival(ponto, r.k); } }, `Desafiar o rival (${cfg.taxa})`)
            : h('button', { type: 'button', class: 'btn pequeno', disabled: !livre, onClick: () => { tira(); inscrever(ponto, r.k); } }, `Inscrever (${cfg.taxa})`)));
      }
      add(corpo, grade, h('p', { class: 'cl-regra-geral' }, 'Torneio de 3 lutas seguidas (a última com 2 lutadores). Quem desmaia perde a taxa, mas não morre. Sem fuga, sem saque e sem butim.'));
      const H = ponto.coliseuHonra || {}, hon = achaCr(H.criatura), custo = ponto.coliseuTreino != null ? inteiro(ponto.coliseuTreino) : 20;
      const camp_ = achaCr((ponto.coliseuCampeao || {}).criatura), patro = (ponto.coliseuPatrocinio != null ? inteiro(ponto.coliseuPatrocinio) : 20) * (fama() >= 70 ? 2 : 1);
      const placa = (ic, tit, txt, botao) => h('div', { class: 'cl-placa' }, h('span', { class: 'cl-placa-ic', 'aria-hidden': 'true' }, ic), h('div', { class: 'cl-placa-t' }, h('strong', {}, tit), h('small', {}, txt)), botao || null);
      add(corpo, h('div', { class: 'cl-placas' },
        hon ? placa('⚔️', 'Luta de honra', D.honra.prox > hoje() ? `De novo no dia ${D.honra.prox}.` : `Duelo contra ${hon.nome}: +${inteiro(H.fama) || 5} de fama${inteiro(H.premio) ? ` e ${inteiro(H.premio)} ${nl()}` : ''}.`, h('button', { type: 'button', class: 'btn pequeno', disabled: D.honra.prox > hoje(), onClick: () => { tira(); lutaDeHonra(ponto); } }, 'Lutar')) : null,
        placa('🏋️', 'Treino', `${custo} ${nl()} e 2 h. 2d6: 7+ = +1 de dano, 11+ = +2 na próxima luta.`, h('button', { type: 'button', class: 'btn pequeno', disabled: D.treino > 0, onClick: () => { tira(); treinar(ponto, aqui); } }, D.treino ? 'Já treinado' : 'Treinar')),
        !ponto.coliseuSemApostas && poolApostas(ponto).length ? placa('🎲', 'Apostas', `Duelo entre duas criaturas, chances à vista. A casa fica com ${Math.round(margemDe(ponto) * 100)}%.`, h('button', { type: 'button', class: 'btn pequeno', onClick: () => { tira(); apostas(ponto, ctx, aqui); } }, 'Apostar')) : null,
        camp_ ? placa('🏆', 'Campeão do mês', fama() < 30 ? 'Aparece de vez em quando, a partir de 30 de fama.' : D.campeaoMes.prox > hoje() ? `Só volta depois do dia ${D.campeaoMes.prox}.` : `${camp_.nome} pode aparecer a qualquer visita.`) : null,
        placa('💸', 'Patrocínio', fama() >= 30 ? `Um cheque de ${patro} ${nl()} por semana (até 4 semanas acumuladas).` : 'Com 30 de fama você ganha um patrocinador.')));
    }
    RPG.modal({ titulo: '🏟️ Coliseu', corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'coliseu-modal' });
  }

  RPG.coliseu = { apostas, duelo, chances, lutador, pagamento, resolverAposta, novoPar, abrir, inscrever, desafiarRival, lutaDeHonra, lutaDoCampeao, treinar, patrocinar, campeaoDoMes, resolver, bonusDano, normalizar, db, fama, RANKS, MODS, cfgDe, aberto };
})();
