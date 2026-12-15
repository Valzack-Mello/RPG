// Coliseu (1.143): torneios em 3 lutas na arena, usando a tela de Batalha. Local da Wiki com o quadrinho "Este local é um coliseu" (campo coliseu:true).
// Config no local (e.coliseuRanks = { bronze|prata|ouro|campeao: { taxa, premio, criaturas:[ids da Wiki] } }): o jogador escolhe as criaturas de cada rank.
// Fama mínima para entrar: Bronze 0 · Prata 10 · Ouro 30 · Campeão 70. Ganha ao vencer o torneio: +3 / +5 / +8 / +12. Desistir ou perder: −1 (nunca abaixo de 0).
// Torneio: 3 lutas seguidas. Lutas 1 e 2 sorteiam 1 criatura da lista do rank; a luta 3 (final) sorteia 2. Entre as lutas: cada personagem recupera 25% da Vida máxima.
//   Desistir no intervalo: leva 30% (depois da luta 1) ou 60% (depois da luta 2) do prêmio. Vencer a final: prêmio inteiro + fama.
// REGRAS DE ARENA (camp.batalha.arena): sem saque de criaturas, sem butim nem loot, criaturas não fogem. Derrota = todos desmaiam: ficam com 1 de Vida, perdem a taxa e −1 de fama.
// Uma regra de arena por luta, sorteada e mostrada: nenhuma · 🏹 Chuva de flechas (1 de dano a todos no fim de cada rodada, nunca mata) · 👏 Plateia a favor (+1 de dano dos personagens; só com fama 10+).
// Dados: camp.coliseu = { fama, vitorias, torneio:{ pontoId, pontoNome, rank, luta, taxa, premio, mod } | null }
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
    const t = x.torneio && typeof x.torneio === 'object' && RANKS.some((r) => r.k === x.torneio.rank) ? { pontoId: String(x.torneio.pontoId || ''), pontoNome: String(x.torneio.pontoNome || '').slice(0, 60), rank: x.torneio.rank, luta: Math.max(1, Math.min(3, inteiro(x.torneio.luta) || 1)), taxa: inteiro(x.torneio.taxa), premio: inteiro(x.torneio.premio), mod: MODS[x.torneio.mod] ? x.torneio.mod : 'nenhum' } : null;
    return { fama: Math.min(9999, inteiro(x.fama)), vitorias: Math.min(99999, inteiro(x.vitorias)), torneio: t };
  }
  function db() { const c = camp(); if (!c.coliseu || typeof c.coliseu.fama !== 'number') c.coliseu = normalizar(c.coliseu); return c.coliseu; }
  const fama = () => db().fama;
  const rankAtual = () => [...RANKS].reverse().find((r) => fama() >= r.fama) || RANKS[0];
  const cfgDe = (ponto, k) => { const r = (ponto.coliseuRanks || {})[k] || {}; return { taxa: inteiro(r.taxa), premio: inteiro(r.premio), criaturas: (Array.isArray(r.criaturas) ? r.criaturas : []).filter((id) => { const e = RPG.wiki.achaEntrada(id); return e && e.criatura; }) }; };
  const vidaDe = (f) => f.blocos.find((b) => b.auto === 'vida');

  function sortearMod() {
    const pool = fama() >= 10 ? ['nenhum', 'flechas', 'plateia', 'plateia'] : ['nenhum', 'flechas'];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function curar(f, pct) { const v = vidaDe(f); if (v) v.marcados = Math.min(v.total, v.marcados + Math.max(1, Math.ceil(v.total * pct))); }

  function iniciarLuta(ponto, t) {
    const c = camp(), cfg = cfgDe(ponto, t.rank), qtd = QTD[t.luta - 1];
    const bt = c.batalha || (c.batalha = { inimigos: [], selJog: '', selIni: '', emCombate: false, rodada: 0, log: [], desempate: {} });
    bt.inimigos = [];
    t.mod = sortearMod();
    for (let q = 0; q < qtd; q++) {
      const ent = RPG.wiki.achaEntrada(cfg.criaturas[Math.floor(Math.random() * cfg.criaturas.length)]);
      const mesmos = bt.inimigos.filter((x) => x.ref === ent.id).length;
      const novo = { id: RPG.uid(), ref: ent.id, nome: ent.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: ent.criatura.vida, arm: ent.criatura.armadura || 0, saqueado: true };
      bt.inimigos.push(novo);
      if (!bt.selIni) bt.selIni = novo.id;
    }
    bt.emCombate = false; bt.rodada = 0; bt.caidos = {};
    bt.arena = { pontoId: ponto.id, rank: t.rank, luta: t.luta, mod: t.mod, pendente: '' };
    bt.log.push({ k: 'info', t: `🏟️ ${ponto.nome || 'Coliseu'}: luta ${t.luta} de 3 (${RANKS.find((r) => r.k === t.rank).nome}). ${MODS[t.mod][1]} ${MODS[t.mod][0]}.` });
    RPG.toast(`🏟️ Luta ${t.luta} de 3. ${MODS[t.mod][0]}.`);
    if (RPG.app && RPG.app.mudou) RPG.app.mudou();
    if (RPG.irPara) RPG.irPara('batalha');
  }

  function inscrever(ponto, k, volta) {
    const c = camp(), D = db(), r = RANKS.find((x) => x.k === k), cfg = cfgDe(ponto, k);
    if (D.torneio) return RPG.toast('Já há um torneio em andamento.');
    if (!cfg.criaturas.length) return RPG.toast('Este rank ainda não tem criaturas lutadoras na Wiki.');
    if (fama() < r.fama) return RPG.toast(`Precisa de ${r.fama} de fama (você tem ${fama()}).`);
    if (c.batalha && c.batalha.inimigos && c.batalha.inimigos.length) return RPG.toast('Limpe a batalha atual antes de entrar na arena.');
    const quem = [RPG.diario.ativa(), ...(c.grupo || [])].filter(Boolean).find((f) => inteiro(f.ouro) >= cfg.taxa);
    if (!quem) return RPG.toast(`Ninguém do grupo tem ${cfg.taxa} ${nl()} para a taxa.`);
    if (cfg.taxa > 0) RPG.diario.darOuro(quem, -cfg.taxa, 'taxa do coliseu');
    D.torneio = { pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: k, luta: 1, taxa: cfg.taxa, premio: cfg.premio, mod: 'nenhum' };
    RPG.diario.registrar(`🏟️ O grupo se inscreveu no torneio ${r.nome} do ${ponto.nome || 'coliseu'} (taxa ${cfg.taxa} ${nl()}, paga por ${quem.nome}).`);
    iniciarLuta(ponto, D.torneio);
  }

  function limpar(bt) { bt.arena = null; bt.inimigos = []; bt.selIni = ''; bt.emCombate = false; bt.caidos = {}; }
  const fechar = () => { if (RPG.app && RPG.app.mudou) RPG.app.mudou(); };

  // chamado por batalha.js depois da narração, quando bt.arena.pendente != ''
  function resolver(bt) {
    const a = bt.arena, D = db(), t = D.torneio, c = camp();
    if (!a || !a.pendente) return;
    const p = a.pendente; a.pendente = '';
    if (!t) return limpar(bt);
    const ponto = RPG.wiki.achaEntrada(t.pontoId) || { id: t.pontoId, nome: t.pontoNome, coliseuRanks: {} };
    const r = RANKS.find((x) => x.k === t.rank);
    if (p === 'derrota') {
      for (const f of c.grupo) { const v = vidaDe(f); if (v && v.marcados < 1) v.marcados = 1; }
      D.fama = Math.max(0, D.fama - 1); D.torneio = null; limpar(bt);
      RPG.diario.registrar(`🏟️ O grupo desmaiou na luta ${t.luta} do torneio ${r.nome}. Perdeu a taxa (${t.taxa} ${nl()}) e 1 de fama.`);
      return RPG.modal({ titulo: '🏟️ Derrotados', corpo: h('div', {}, h('p', {}, `Todos desmaiaram na luta ${t.luta} de 3. Os atendentes arrastam o grupo para fora, vivo mas dolorido (1 de Vida).`), h('p', { class: 'dica' }, `Perdeu a taxa de ${t.taxa} ${nl()} e 1 de fama. Fama agora: ${D.fama}.`)), botoes: [{ texto: 'Sair da arena', tipo: 'primario', onClick: fechar }] });
    }
    if (t.luta >= 3) {
      const premio = t.premio;
      const quem = RPG.diario.ativa() || c.grupo[0];
      if (quem && premio > 0) RPG.diario.darOuro(quem, premio, 'prêmio do coliseu');
      D.fama = Math.min(9999, D.fama + r.ganho); D.vitorias++; D.torneio = null; limpar(bt);
      RPG.diario.registrar(`🏆 O grupo venceu o torneio ${r.nome} do ${t.pontoNome}! Prêmio: ${premio} ${nl()}, +${r.ganho} de fama (agora ${D.fama}).`);
      return RPG.modal({ titulo: '🏆 Campeões do torneio!', corpo: h('div', {}, h('p', {}, `A plateia ruge! O grupo venceu o torneio ${r.nome}.`), h('p', {}, `Prêmio: ${premio} ${nl()} (com ${quem ? quem.nome : 'o grupo'}). Fama: +${r.ganho} (agora ${D.fama}).`)), botoes: [{ texto: 'Sair da arena', tipo: 'primario', onClick: fechar }] });
    }
    for (const f of c.grupo) curar(f, 0.25);
    const parcial = Math.floor(t.premio * PARCIAL[t.luta]);
    RPG.diario.registrar(`🏟️ Luta ${t.luta} do torneio ${r.nome} vencida.`);
    RPG.modal({ titulo: `🏟️ Luta ${t.luta} vencida!`, corpo: h('div', {}, h('p', {}, `O grupo respira e recupera 25% da Vida máxima. Próxima: luta ${t.luta + 1} de 3${t.luta + 1 === 3 ? ' (a final, com 2 lutadores)' : ''}.`), h('p', { class: 'dica' }, `Desistir agora leva ${parcial} ${nl()} (${Math.round(PARCIAL[t.luta] * 100)}% do prêmio de ${t.premio}) e custa 1 de fama.`)),
      botoes: [{ texto: `Desistir (${parcial})`, tipo: 'perigo', onClick: () => {
        const quem = RPG.diario.ativa() || c.grupo[0];
        if (quem && parcial > 0) RPG.diario.darOuro(quem, parcial, 'prêmio parcial do coliseu');
        D.fama = Math.max(0, D.fama - 1); D.torneio = null; limpar(bt);
        RPG.diario.registrar(`🏟️ O grupo desistiu do torneio ${r.nome} depois da luta ${t.luta}: ${parcial} ${nl()}, −1 de fama.`); fechar();
      } }, { texto: `Continuar (luta ${t.luta + 1})`, tipo: 'primario', onClick: () => { t.luta++; iniciarLuta(ponto, t); } }] });
  }

  const bonusDano = (bt) => (bt && bt.arena && bt.arena.mod === 'plateia' ? 1 : 0);

  function abrir(ponto, ctx, volta) {
    const D = db(), corpo = h('div', { class: 'local-dialogo' });
    const t = D.torneio;
    const ra = rankAtual();
    corpo.append(h('p', {}, `🏟️ ${ponto.nome || 'Coliseu'} · Fama ${D.fama} · Rank ${ra.ic} ${ra.nome} · ${D.vitorias} torneio${D.vitorias === 1 ? '' : 's'} vencido${D.vitorias === 1 ? '' : 's'}.`));
    if (t) {
      corpo.append(h('p', {}, `Torneio ${RANKS.find((x) => x.k === t.rank).nome} em andamento: luta ${t.luta} de 3.`), h('button', { type: 'button', class: 'btn', onClick: () => { corpo.closest('.modal-fundo').remove(); if (RPG.irPara) RPG.irPara('batalha'); } }, '⚔️ Ir à arena'));
    } else {
      corpo.append(h('p', { class: 'dica' }, 'Cada torneio tem 3 lutas seguidas (a última com 2 lutadores). Quem desmaia perde a taxa, mas não morre. Sem fuga, sem saque e sem butim na arena.'));
      for (const r of RANKS) {
        const cfg = cfgDe(ponto, r.k), livre = fama() >= r.fama && cfg.criaturas.length > 0;
        const nomes = cfg.criaturas.map((id) => RPG.wiki.achaEntrada(id).nome);
        corpo.append(h('div', { class: 'banco-linha' }, h('div', {}, h('strong', {}, `${r.ic} ${r.nome}`), h('div', { class: 'dica' }, cfg.criaturas.length ? `Lutadores: ${[...new Set(nomes)].join(', ')}. Taxa ${cfg.taxa} · Prêmio ${cfg.premio} ${nl()} · +${r.ganho} de fama.` : 'Ainda sem lutadores definidos na Wiki.'), fama() < r.fama ? h('div', { class: 'dica' }, `🔒 Precisa de ${r.fama} de fama.`) : null),
          h('button', { type: 'button', class: 'btn pequeno', disabled: !livre, onClick: () => { corpo.closest('.modal-fundo').remove(); inscrever(ponto, r.k, volta); } }, `Inscrever (${cfg.taxa})`)));
      }
    }
    RPG.modal({ titulo: '🏟️ Coliseu', corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }] });
  }

  RPG.coliseu = { abrir, inscrever, resolver, bonusDano, normalizar, db, fama, RANKS, MODS, cfgDe };
})();
