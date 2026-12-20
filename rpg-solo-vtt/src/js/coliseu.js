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
  const QTD = [1, 1, 2];
  // prêmio parcial ao desistir: até 60% do prêmio, crescendo a cada luta vencida
  const PARCIAL_DE = (t) => (TOTAL(t) > 1 ? (0.6 * t.luta) / (TOTAL(t) - 1) : 0);
  const MODS = { nenhum: ['Sem regra especial', '🏟️'], flechas: ['Chuva de flechas: todos levam 1 de dano no fim de cada rodada (nunca mata)', '🏹'], plateia: ['Plateia a favor: +1 de dano dos personagens', '👏'] };

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    const T = ['torneio', 'promocao', 'honra', 'campeao', 'melee', 'duelo', 'grande'];
    const t = x.torneio && typeof x.torneio === 'object' && RANKS.some((r) => r.k === x.torneio.rank) ? { tipo: T.includes(x.torneio.tipo) ? x.torneio.tipo : 'torneio', ref: String(x.torneio.ref || ''), ganho: inteiro(x.torneio.ganho), pontoId: String(x.torneio.pontoId || ''), pontoNome: String(x.torneio.pontoNome || '').slice(0, 60), rank: x.torneio.rank, luta: Math.max(1, Math.min(5, inteiro(x.torneio.luta) || 1)), qtds: Array.isArray(x.torneio.qtds) ? x.torneio.qtds.slice(0, 5).map((q) => Math.max(1, Math.min(3, inteiro(q) || 1))) : null, hist: Array.isArray(x.torneio.hist) ? x.torneio.hist.slice(0, 5).map((l) => (Array.isArray(l) ? l.slice(0, 3).map((o) => ({ nome: String((o && o.nome) || '').slice(0, 60), ref: String((o && o.ref) || '') })) : [])) : [], taxa: inteiro(x.torneio.taxa), premio: inteiro(x.torneio.premio), mod: MODS[x.torneio.mod] ? x.torneio.mod : 'nenhum' } : null;
    const pr = x.promovido || {}, dia = (o, k) => inteiro((o || {})[k]);
    return { fama: Math.min(9999, inteiro(x.fama)), vitorias: Math.min(99999, inteiro(x.vitorias)), promovido: { prata: pr.prata === true, ouro: pr.ouro === true, campeao: pr.campeao === true }, treino: Math.min(2, inteiro(x.treino)), patroc: { ultimo: dia(x.patroc, 'ultimo') }, honra: { prox: dia(x.honra, 'prox') }, campeaoMes: { prox: dia(x.campeaoMes, 'prox'), chk: dia(x.campeaoMes, 'chk') }, torneio: t, grande: { prox: dia(x.grande, 'prox') }, torcida: { v: Math.min(100, inteiro((x.torcida || {}).v) || 30), dia: dia(x.torcida, 'dia') }, hist: Array.isArray(x.hist) ? x.hist.slice(0, 60).map((l) => ({ dia: inteiro(l && l.dia), tipo: String((l && l.tipo) || '').slice(0, 12), rank: String((l && l.rank) || '').slice(0, 10), res: ['vitoria', 'derrota', 'desistiu'].includes(l && l.res) ? l.res : 'vitoria', premio: inteiro(l && l.premio), fama: Number(l && l.fama) || 0, adv: String((l && l.adv) || '').slice(0, 120) })) : [], rec: { seq: inteiro((x.rec || {}).seq), melhor: inteiro((x.rec || {}).melhor), derrotas: inteiro((x.rec || {}).derrotas), premio: inteiro((x.rec || {}).premio) }, taverna: dia(x, 'taverna'), loja: { pocao: Math.min(3, inteiro((x.loja || {}).pocao)) }, treinador: { ate: dia(x.treinador, 'ate') } };
  }
  function db() { const c = camp(); if (!c.coliseu || typeof c.coliseu.fama !== 'number') c.coliseu = normalizar(c.coliseu); return c.coliseu; }
  const fama = () => db().fama;
  const hoje = () => (camp().relogio && camp().relogio.dia) || 1;
  const rankAtual = () => [...RANKS].reverse().find((r) => fama() >= r.fama) || RANKS[0];
  const achaCr = (id) => { const e = id ? RPG.wiki.achaEntrada(id) : null; return e && e.criatura ? e : null; };
  const cfgDe = (ponto, k) => { const r = (ponto.coliseuRanks || {})[k] || {}; return { taxa: inteiro(r.taxa), premio: inteiro(r.premio), criaturas: (Array.isArray(r.criaturas) ? r.criaturas : []).filter((id) => achaCr(id)), rival: achaCr(r.rival) ? r.rival : '' }; };
  const vidaDe = (f) => f.blocos.find((b) => b.auto === 'vida');
  const TOTAL = (t) => (t.qtds ? t.qtds.length : t.tipo === 'torneio' ? 3 : 1);
  const CONTA_VITORIA = ['torneio', 'grande', 'melee', 'duelo'];
  const NOME_TIPO = { torneio: 'torneio', promocao: 'luta de promoção', honra: 'luta de honra', campeao: 'luta contra o Campeão do mês', melee: 'melee (vários contra o grupo)', duelo: 'duelo', grande: 'Grande Torneio' };
  // rank aberto = fama suficiente e (sem rival configurado, ou rival já vencido)
  const aberto = (ponto, r) => fama() >= r.fama && (r.k === 'bronze' || !cfgDe(ponto, r.k).rival || db().promovido[r.k] === true);

  // 1.162: evento da arena = 1d6 rolado com os dados (a torcida animada dá +1 no dado, no máximo 6)
  const EVENTOS = ['flechas', 'nenhum', 'nenhum', 'plateia', 'plateia', 'plateia'];
  function sortearMod() {
    const r = RPG.dados.lancar('1d6'), base = r && r.total ? r.total : 1 + Math.floor(Math.random() * 6);
    const bonus = torcidaV() >= 60 ? 1 : 0, roll = Math.min(6, base + bonus);
    let mod = EVENTOS[roll - 1];
    if (mod === 'plateia' && fama() < 10) mod = 'nenhum';
    return { mod, roll: base, bonus };
  }
  function curar(f, pct) { const v = vidaDe(f); if (v) v.marcados = Math.min(v.total, v.marcados + Math.max(1, Math.ceil(v.total * pct))); }

  // ---------- 1.162: torcida, narrador, rivais, histórico ----------
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
  function torcidaV() { const T = db().torcida, d = hoje() - T.dia; if (T.dia && d > 0) { T.v = clamp(Math.max(Math.min(T.v, 30), T.v - 5 * d)); } T.dia = hoje(); return T.v; }
  function mudaTorcida(n) { torcidaV(); const T = db().torcida; T.v = clamp(T.v + n); }
  const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
  const NARRA = {
    inicio: ['A areia está quente e a plateia não para de gritar!', 'Os portões rangem e os lutadores entram sob aplausos.', 'Os tambores batem fundo. Que comecem as lutas!', 'Um silêncio rápido... e então o gongo soa!'],
    vitoria: ['O último golpe ecoa pela arena e a multidão se levanta!', 'Chuva de moedas e gritos: a plateia é toda sua!', 'Ele cai, o grupo fica de pé. Que luta!'],
    derrota: ['A multidão suspira. Hoje a areia venceu.', 'Os atendentes correm para dentro da arena. Foi uma luta dura.', 'Cai o silêncio. A glória fica para outro dia.'],
  };
  const narra = (k) => sorteia(NARRA[k]);
  const PERSONAL = [
    ['Orgulhoso', '“Vocês nem merecem pisar na minha areia.”'], ['Honrado', '“Que vença o melhor, e que seja uma luta limpa.”'],
    ['Brutal', '“Vou quebrar cada osso de vocês.”'], ['Provocador', '“Vão correr como na última vez? Ah, é verdade, não houve última vez.”'],
    ['Calmo', '“Respirem fundo. Vai acabar rápido.”'], ['Vingativo', '“A arena me deve muito. Vocês vão pagar.”'],
  ];
  const personalidade = (id) => { let x = 0; for (const ch of String(id)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return PERSONAL[x % PERSONAL.length]; };
  function registraHist(t, res, premio, ganho) {
    const D = db(), r = D.rec, c = camp(), b = c.batalha || {};
    const adv = ((t.hist && t.hist[t.hist.length - 1]) || []).map((o) => o.nome).join(', ');
    D.hist.unshift({ dia: hoje(), tipo: t.tipo, rank: t.rank, res, premio: premio || 0, fama: ganho || 0, adv });
    if (D.hist.length > 60) D.hist.length = 60;
    if (res === 'vitoria') { r.seq++; r.melhor = Math.max(r.melhor, r.seq); r.premio = Math.max(r.premio, premio || 0); mudaTorcida(15); }
    else if (res === 'derrota') { r.seq = 0; r.derrotas++; mudaTorcida(-10); } else { r.seq = 0; mudaTorcida(-5); }
  }

  function iniciarLuta(ponto, t) {
    const c = camp(), cfg = cfgDe(ponto, t.rank), qtd = t.qtds ? t.qtds[t.luta - 1] : t.tipo === 'torneio' ? QTD[t.luta - 1] : 1;
    const bt = c.batalha || (c.batalha = { inimigos: [], selJog: '', selIni: '', emCombate: false, rodada: 0, log: [], desempate: {} });
    bt.inimigos = [];
    const ev = sortearMod(); t.mod = ev.mod;
    for (let q = 0; q < qtd; q++) {
      const ent = RPG.wiki.achaEntrada(t.ref ? t.ref : cfg.criaturas[Math.floor(Math.random() * cfg.criaturas.length)]);
      const mesmos = bt.inimigos.filter((x) => x.ref === ent.id).length;
      const novo = { id: RPG.uid(), ref: ent.id, nome: ent.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: ent.criatura.vida, arm: ent.criatura.armadura || 0, saqueado: true };
      bt.inimigos.push(novo);
      if (!bt.selIni) bt.selIni = novo.id;
    }
    t.hist = Array.isArray(t.hist) ? t.hist : []; t.hist[t.luta - 1] = bt.inimigos.map((i) => ({ nome: i.nome, ref: i.ref }));
    bt.emCombate = false; bt.rodada = 0; bt.caidos = {};
    bt.arena = { pontoId: ponto.id, rank: t.rank, luta: t.luta, mod: t.mod, pendente: '' };
    const D = db();
    bt.log.push({ k: 'info', t: `🏟️ ${ponto.nome || 'Coliseu'}: ${TOTAL(t) > 1 ? `luta ${t.luta} de ${TOTAL(t)} (${RANKS.find((r) => r.k === t.rank).nome})` : NOME_TIPO[t.tipo]}. 🎲 Evento da arena (d6): ${ev.roll}${ev.bonus ? ' +1 da torcida' : ''}. ${MODS[t.mod][1]} ${MODS[t.mod][0]}.${D.treino ? ` 🏋️ Treino: +${D.treino} de dano.` : ''}${treinadorAtivo() ? ' 🎓 Treinador: +1 de dano.' : ''}` });
    bt.log.push({ k: 'info', t: '🎙️ ' + narra('inicio', t) });
    RPG.toast(`🏟️ ${TOTAL(t) > 1 ? `Luta ${t.luta} de ${TOTAL(t)}` : NOME_TIPO[t.tipo]}. ${MODS[t.mod][0]}.`);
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

  // ---------- 1.160: tela "VS" antes de cada luta ----------
  const dmgTxt = (a) => { const d = danoDe(a); return d.n ? `${d.n}d${d.d}` : String(d.f); };
  function cartaoInimigo(id) {
    const e = achaCr(id); if (!e) return null; const cr = e.criatura;
    return h('div', { class: 'cl-lutador vermelho' }, retrato(imgDe(id), 'grande', e.nome), h('strong', { class: 'cl-lut-nome' }, e.nome),
      h('div', { class: 'cl-chips' }, h('span', {}, `❤️ Vida ${inteiro(cr.vida)}`), h('span', {}, `🛡️ Armadura ${inteiro(cr.armadura)}`)),
      h('small', { class: 'dica' }, (cr.ataques || []).slice(0, 3).map((a) => `${a.nome || 'Ataque'} (${dmgTxt(a)})`).join(' · ') || 'Sem ataques cadastrados'));
  }
  function vs(ponto, info, onOk) {
    const grupo = camp().grupo || [], unicos = [...new Set(info.ids)];
    const pers = info.rival ? personalidade(info.rival) : null;
    const corpo = h('div', { class: 'cl-cena cl-vs-cena sem-img' },
      h('h2', { class: 'cl-nome' }, info.titulo), pers ? h('p', { class: 'cl-fala-rival' }, h('strong', {}, `${nomeDe(info.rival)} (${pers[0]}): `), pers[1]) : null,
      h('div', { class: 'cl-vs-grade' },
        h('div', { class: 'cl-lutador' }, h('div', { class: 'cl-grupo-ret' }, ...grupo.slice(0, 4).map((f) => retrato(f.imagem || '', 'peq', f.nome))), h('strong', { class: 'cl-lut-nome' }, grupo.map((f) => f.nome).join(', ') || 'O grupo'), h('small', { class: 'dica' }, 'Você luta com os seus dados.')),
        h('div', { class: 'cl-vs' }, 'VS'),
        h('div', { class: 'cl-inimigos' }, info.possiveis ? h('small', { class: 'dica' }, 'Adversários possíveis (um é sorteado a cada luta):') : null, h('div', { class: 'cl-inimigos-grade' }, ...unicos.slice(0, 4).map(cartaoInimigo)))),
      h('div', { class: 'cl-chips' }, h('span', {}, `🪙 Taxa ${info.taxa}`), h('span', {}, `🏆 Prêmio ${info.premio}`), h('span', {}, `⭐ +${info.ganho} de fama`), h('span', {}, info.lutas > 1 ? `⚔️ ${info.lutas} lutas seguidas` : '⚔️ 1 luta')),
      h('p', { class: 'cl-regra-geral' }, 'Chance de vitória: não calculada de propósito. A luta é jogada com os seus dados e escolhas na tela de Batalha, e cada rolagem aparece lá. Quem desmaia na arena perde a taxa, mas não morre.'));
    RPG.modal({ titulo: '🏟️ Antes da luta', corpo, botoes: [{ texto: 'Desistir', onClick: info.volta }, { texto: '⚔️ Entrar na arena', tipo: 'primario', onClick: onOk }], classe: 'coliseu-modal' });
  }
  function inscrever(ponto, k, volta0) {
    const D = db(), r = RANKS.find((x) => x.k === k), cfg = cfgDe(ponto, k);
    if (!cfg.criaturas.length) return RPG.toast('Este rank ainda não tem criaturas lutadoras na Wiki.');
    if (!aberto(ponto, r)) return RPG.toast(fama() < r.fama ? `Precisa de ${r.fama} de fama (você tem ${fama()}).` : 'Vença o rival deste rank primeiro.');
    const quem = podeEntrar(cfg.taxa); if (!quem) return;
    const t = { tipo: 'torneio', ref: '', ganho: r.ganho, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: k, luta: 1, taxa: cfg.taxa, premio: cfg.premio, mod: 'nenhum' };
    vs(ponto, { titulo: `Torneio ${r.nome}`, ids: cfg.criaturas, possiveis: true, taxa: cfg.taxa, premio: cfg.premio, ganho: r.ganho, lutas: 3, volta: volta0 }, () => comecar(ponto, t, quem));
  }
  function desafiarRival(ponto, k, volta0) {
    const r = RANKS.find((x) => x.k === k), cfg = cfgDe(ponto, k);
    if (!cfg.rival) return RPG.toast('Este rank não tem rival na Wiki.');
    if (fama() < r.fama) return RPG.toast(`Precisa de ${r.fama} de fama.`);
    const quem = podeEntrar(cfg.taxa); if (!quem) return;
    const t = { tipo: 'promocao', ref: cfg.rival, ganho: 2, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: k, luta: 1, taxa: cfg.taxa, premio: 0, mod: 'nenhum' };
    vs(ponto, { titulo: `Rival do rank ${r.nome}`, ids: [cfg.rival], rival: cfg.rival, taxa: cfg.taxa, premio: 0, ganho: 2, lutas: 1, volta: volta0 }, () => comecar(ponto, t, quem));
  }
  function lutaDeHonra(ponto, volta0) {
    const H = ponto.coliseuHonra || {}, D = db();
    if (!achaCr(H.criatura)) return RPG.toast('A luta de honra ainda não foi configurada na Wiki.');
    if (D.honra.prox > hoje()) return RPG.toast(`A próxima luta de honra é no dia ${D.honra.prox}.`);
    const quem = podeEntrar(0); if (!quem) return;
    const t = { tipo: 'honra', ref: H.criatura, ganho: inteiro(H.fama) || 5, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: rankAtual().k, luta: 1, taxa: 0, premio: inteiro(H.premio), mod: 'nenhum' };
    vs(ponto, { titulo: 'Luta de honra', ids: [H.criatura], taxa: 0, premio: t.premio, ganho: t.ganho, lutas: 1, volta: volta0 }, () => comecar(ponto, t, quem));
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
      D.fama = Math.max(0, D.fama - 1); registraHist(t, 'derrota', 0, -1); fim(D, bt);
      if (t.tipo === 'campeao') D.campeaoMes.prox = hoje() + 30;
      if (t.tipo === 'honra') D.honra.prox = hoje() + 7;
      if (t.tipo === 'grande') D.grande.prox = hoje() + 30;
      RPG.diario.registrar(`🏟️ O grupo desmaiou na ${TOTAL(t) > 1 ? 'luta ' + t.luta + ' do ' + NOME_TIPO[t.tipo] + ' ' + r.nome : NOME_TIPO[t.tipo]}. Perdeu a taxa (${t.taxa} ${nl()}) e 1 de fama.`);
      return RPG.modal({ titulo: '🏟️ Derrotados', corpo: h('div', {}, h('p', { class: 'dica' }, '🎙️ ' + narra('derrota')), h('p', {}, `Todos desmaiaram${TOTAL(t) > 1 ? ` na luta ${t.luta} de ${TOTAL(t)}` : ''}. Os atendentes arrastam o grupo para fora, vivo mas dolorido (1 de Vida).`), h('p', { class: 'dica' }, `Perdeu a taxa de ${t.taxa} ${nl()} e 1 de fama. Fama agora: ${D.fama}.`)), botoes: [{ texto: 'Sair da arena', tipo: 'primario', onClick: fechar }] });
    }
    if (t.luta >= tot) {
      const premio = t.premio, q = quem();
      if (q && premio > 0) RPG.diario.darOuro(q, premio, 'prêmio do coliseu');
      D.fama = Math.min(9999, D.fama + t.ganho);
      let extra = '';
      if (CONTA_VITORIA.includes(t.tipo)) D.vitorias++;
      if (t.tipo === 'grande') { D.grande.prox = hoje() + 30; extra = 'O Grande Torneio só acontece de novo daqui a 30 dias.'; }
      if (t.tipo === 'promocao') { D.promovido[t.rank] = true; extra = `Rank ${r.nome} liberado!`; }
      if (t.tipo === 'honra') { D.honra.prox = hoje() + 7; extra = 'Nova luta de honra só daqui a 7 dias.'; }
      if (t.tipo === 'campeao') { D.campeaoMes.prox = hoje() + 30; D.vitorias++; extra = 'O Campeão do mês foi derrotado!'; }
      registraHist(t, 'vitoria', premio, t.ganho); fim(D, bt);
      RPG.diario.registrar(`🏆 O grupo venceu: ${NOME_TIPO[t.tipo]} ${r.nome} no ${t.pontoNome}. Prêmio ${premio} ${nl()}, +${t.ganho} de fama (agora ${D.fama}). ${extra}`);
      return RPG.modal({ titulo: '🏆 Vitória!', corpo: h('div', {}, h('p', { class: 'dica' }, '🎙️ ' + narra('vitoria')), h('p', {}, `A plateia ruge! O grupo venceu: ${NOME_TIPO[t.tipo]} (${r.nome}).`), h('p', {}, `Prêmio: ${premio} ${nl()}${q ? ` (com ${q.nome})` : ''}. Fama: +${t.ganho} (agora ${D.fama}).`), extra ? h('p', { class: 'cz-bonus' }, extra) : null), botoes: [{ texto: 'Sair da arena', tipo: 'primario', onClick: fechar }] });
    }
    const ponto = RPG.wiki.achaEntrada(t.pontoId) || { id: t.pontoId, nome: t.pontoNome, coliseuRanks: {} };
    for (const f of c.grupo) curar(f, 0.25);
    const parcial = Math.floor(t.premio * PARCIAL_DE(t));
    mudaTorcida(5);
    RPG.diario.registrar(`🏟️ Luta ${t.luta} do torneio ${r.nome} vencida.`);
    RPG.modal({ titulo: `🏟️ Luta ${t.luta} vencida!`, corpo: h('div', {}, h('p', {}, `O grupo respira e recupera 25% da Vida máxima. Próxima: luta ${t.luta + 1} de ${TOTAL(t)}${t.luta + 1 === TOTAL(t) ? ' (a final)' : ''}, com ${t.qtds ? t.qtds[t.luta] : QTD[t.luta]} lutador${(t.qtds ? t.qtds[t.luta] : QTD[t.luta]) > 1 ? 'es' : ''}.`), h('p', { class: 'dica' }, `Desistir agora leva ${parcial} ${nl()} (${Math.round(PARCIAL_DE(t) * 100)}% do prêmio de ${t.premio}) e custa 1 de fama.`)),
      botoes: [{ texto: `Desistir (${parcial})`, tipo: 'perigo', onClick: () => {
        const q = quem();
        if (q && parcial > 0) RPG.diario.darOuro(q, parcial, 'prêmio parcial do coliseu');
        D.fama = Math.max(0, D.fama - 1); registraHist(t, 'desistiu', parcial, -1); fim(D, bt);
        RPG.diario.registrar(`🏟️ O grupo desistiu do torneio ${r.nome} depois da luta ${t.luta}: ${parcial} ${nl()}, −1 de fama.`); fechar();
      } }, { texto: `Continuar (luta ${t.luta + 1})`, tipo: 'primario', onClick: () => { t.luta++; iniciarLuta(ponto, t); } }] });
  }

  const treinadorAtivo = () => db().treinador.ate >= hoje();
  const bonusDano = (bt) => (bt && bt.arena ? (bt.arena.mod === 'plateia' ? 1 : 0) + (db().treino || 0) + (treinadorAtivo() ? 1 : 0) : 0);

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
    abaCl = 'arena';
    campeaoDoMes(ponto, () => tela(ponto, ctx, volta));
  }


  // ---------- 1.161: modalidades extras, programação do dia e chave ----------
  const MODAL = {
    melee: { nome: 'Melee', ic: '🗡️', txt: '3 lutadores de uma vez contra o grupo. 1 luta só.', fama: 10 },
    duelo: { nome: 'Duelo', ic: '🤺', txt: '1 lutador, taxa e prêmio menores. 1 luta só.', fama: 0 },
    grande: { nome: 'Grande Torneio', ic: '👑', txt: '5 lutas seguidas (a última com 3 lutadores). Taxa dobrada, prêmio triplo. A cada 30 dias.', fama: 30 },
  };
  // o rank mais alto que o grupo já pode lutar e que tem criaturas cadastradas
  function rankDeLuta(ponto) { return [...RANKS].reverse().find((r) => aberto(ponto, r) && cfgDe(ponto, r.k).criaturas.length) || null; }
  function paramModal(ponto, tipo) {
    const r = rankDeLuta(ponto); if (!r) return null;
    const cfg = cfgDe(ponto, r.k);
    if (tipo === 'melee') return { r, cfg, taxa: cfg.taxa, premio: Math.round(cfg.premio * 1.2), ganho: r.ganho, qtds: [3] };
    if (tipo === 'duelo') return { r, cfg, taxa: Math.round(cfg.taxa / 2), premio: Math.round(cfg.premio * 0.6), ganho: Math.max(1, Math.round(r.ganho / 2)), qtds: [1] };
    return { r, cfg, taxa: cfg.taxa * 2, premio: cfg.premio * 3, ganho: r.ganho * 3, qtds: [1, 1, 2, 2, 3] };
  }
  function modalidade(ponto, tipo, volta0) {
    const D = db(), m = MODAL[tipo], p = paramModal(ponto, tipo);
    if (!p) return RPG.toast('Cadastre criaturas lutadoras na Wiki para este coliseu.');
    if (fama() < m.fama) return RPG.toast(`Precisa de ${m.fama} de fama (você tem ${fama()}).`);
    if (tipo === 'grande' && D.grande.prox > hoje()) return RPG.toast(`O próximo Grande Torneio é no dia ${D.grande.prox}.`);
    const quem = podeEntrar(p.taxa); if (!quem) return;
    const t = { tipo, ref: '', ganho: p.ganho, pontoId: ponto.id, pontoNome: ponto.nome || 'Coliseu', rank: p.r.k, luta: 1, taxa: p.taxa, premio: p.premio, mod: 'nenhum', qtds: p.qtds, hist: [] };
    vs(ponto, { titulo: `${m.nome} (${p.r.nome})`, ids: p.cfg.criaturas, possiveis: true, taxa: p.taxa, premio: p.premio, ganho: p.ganho, lutas: p.qtds.length, volta: volta0 }, () => comecar(ponto, t, quem));
  }

  // programação do dia: sorteio com semente do dia (sempre igual no mesmo dia). Só ambiente: não paga nem muda nada.
  function semente(n) { let x = (n * 2654435761) >>> 0; return () => { x = (x + 0x6d2b79f5) >>> 0; let y = x; y = Math.imul(y ^ (y >>> 15), y | 1); y ^= y + Math.imul(y ^ (y >>> 7), y | 61); return ((y ^ (y >>> 14)) >>> 0) / 4294967296; }; }
  function programa(ponto) {
    const dia = hoje(), rnd = semente(dia * 97 + 13), ids = [];
    for (const r of RANKS) { const c = cfgDe(ponto, r.k); for (const id of [...c.criaturas, c.rival]) if (id && achaCr(id) && !ids.includes(id)) ids.push(id); }
    if (ids.length < 2) return [];
    const pega = () => ids[Math.floor(rnd() * ids.length)];
    const tipos = [['Duelo', '🤺'], ['Duelo', '🤺'], ['Melee', '🗡️'], ['Combate de feras', '🐺'], ['Duelo de equipes', '🛡️'], ['Duelo', '🤺']];
    const qtd = 5 + Math.floor(rnd() * 4), lista = [];
    for (let k = 0; k < qtd; k++) {
      const [tipo, ic] = k === qtd - 1 ? ['Luta principal', '🏆'] : tipos[Math.floor(rnd() * tipos.length)];
      let a = pega(), b = pega(), g = 0; while (b === a && g++ < 12) b = pega();
      const lados = tipo === 'Melee' ? [a, b, pega()] : [a, b];
      lista.push({ min: 10 * 60 + k * 90, tipo, ic, ids: lados });
    }
    return lista;
  }
  const nomeDe = (id) => { const e = achaCr(id); return e ? e.nome : '?'; };
  const hh = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  function paineProg(ponto) {
    const lista = programa(ponto), agora = (camp().relogio && camp().relogio.min) || 0, mind = agora % 1440;
    if (!lista.length) return h('div', { class: 'cl-vazio' }, h('p', { class: 'dica' }, 'Cadastre ao menos 2 lutadores na Wiki para a arena ter programação.'));
    const prox = lista.findIndex((l) => l.min + 60 > mind);
    return h('div', { class: 'cl-prog-dia' }, h('p', { class: 'cl-regra-geral' }, `Programação do dia ${hoje()}. São lutas de outros competidores, só para ambientar. As suas lutas vêm na aba Arena.`),
      ...lista.map((l, k) => h('div', { class: 'cl-prog-item' + (k < prox || prox < 0 ? ' passou' : k === prox ? ' agora' : '') },
        h('span', { class: 'cl-hora' }, hh(l.min)), h('span', { class: 'cl-prog-ic', 'aria-hidden': 'true' }, l.ic),
        h('div', { class: 'cl-prog-t' }, h('strong', {}, l.tipo), h('small', {}, l.ids.map(nomeDe).join(l.ids.length > 2 ? ' × ' : ' × '))),
        h('div', { class: 'cl-prog-ret' }, ...l.ids.slice(0, 3).map((id) => retrato(imgDe(id), 'peq', nomeDe(id)))),
        h('span', { class: 'cl-prog-st' }, k < prox || prox < 0 ? 'Encerrada' : k === prox ? (mind >= l.min ? 'Acontecendo' : 'Próxima') : 'Em breve'))));
  }
  // chave do torneio: colunas por luta, com os adversários já enfrentados
  function chave(t) {
    const total = TOTAL(t), qtds = t.qtds || QTD;
    return h('div', { class: 'cl-bracket', role: 'img', 'aria-label': `Chave: luta ${t.luta} de ${total}` }, ...Array.from({ length: total }, (_, k) => {
      const feita = k + 1 < t.luta, atual = k + 1 === t.luta, h_ = (t.hist && t.hist[k]) || [];
      const ult = k + 1 === total;
      return h('div', { class: 'cl-col' + (feita ? ' feita' : atual ? ' atual' : '') },
        h('small', { class: 'cl-col-t' }, ult ? (total > 1 ? 'Final' : 'Luta') : `Luta ${k + 1}`),
        h('div', { class: 'cl-col-c' }, ...(feita || atual ? h_ : Array.from({ length: qtds[k] || 1 }, () => null)).map((o) => h('div', { class: 'cl-adv' }, o ? retrato(imgDe(o.ref), 'peq', o.nome) : h('span', { class: 'cl-interr' }, '?'), h('small', {}, o ? o.nome : 'a sortear')))),
        feita ? h('b', { class: 'cl-sel ok' }, '✔') : atual ? h('b', { class: 'cl-sel' }, '⚔️') : null);
    }).flatMap((c, k) => (k ? [h('i', { class: 'cl-lig' + (k < t.luta ? ' ok' : '') }), c] : [c])));
  }

  // ---------- 1.162: Hall da fama e bastidores ----------
  const TROFEUS = [
    ['🥇', 'Primeira vitória', (D) => D.vitorias >= 1], ['🔟', 'Dez vitórias', (D) => D.vitorias >= 10], ['🥈', 'Rival de Prata derrotado', (D) => D.promovido.prata === true],
    ['🥇', 'Rival de Ouro derrotado', (D) => D.promovido.ouro === true], ['🏆', 'Rival Campeão derrotado', (D) => D.promovido.campeao === true],
    ['👑', 'Grande Torneio vencido', (D) => D.hist.some((l) => l.tipo === 'grande' && l.res === 'vitoria')], ['🔥', 'Cinco vitórias seguidas', (D) => D.rec.melhor >= 5],
  ];
  const RES = { vitoria: '✅ Vitória', derrota: '❌ Derrota', desistiu: '🏳️ Desistiu' };
  // 1.163: acabamento visual. Tocha em SVG (a chama pisca por CSS, só se o sistema permitir movimento) e poeira leve
  const TOCHA = '<svg viewBox="0 0 40 90" width="40" height="90" aria-hidden="true"><defs><linearGradient id="clf" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d9531e"/><stop offset=".55" stop-color="#f5a623"/><stop offset="1" stop-color="#fff2a8"/></linearGradient></defs><path class="cl-chama" d="M20 4c6 10 12 16 12 26a12 12 0 0 1-24 0c0-6 3-9 5-13 1 4 3 5 4 5-1-8 0-12 3-18z" fill="url(#clf)"/><rect x="12" y="40" width="16" height="8" rx="2" fill="#5b4a3a"/><path d="M14 48h12l-3 38h-6z" fill="#7a5a3a"/><rect x="12" y="44" width="16" height="3" fill="#2d2118"/></svg>';
  const tocha = (lado) => { const d = h('div', { class: 'cl-tocha ' + lado, 'aria-hidden': 'true' }); d.innerHTML = TOCHA; return d; };
  const poeira = () => h('div', { class: 'cl-poeira', 'aria-hidden': 'true' }, ...Array.from({ length: 12 }, (_, k) => h('i', { style: `--x:${(k * 83) % 100}%;--d:${7 + (k * 5) % 8}s;--a:${(k * 1.3) % 7}s;--s:${2 + (k % 3)}px` })));
  function estatua(ponto) {
    const grupo = (camp().grupo || []).map((f) => f.nome).join(', ') || 'O grupo';
    return h('div', { class: 'cl-estatua' },
      h('div', { class: 'cl-estatua-svg', 'aria-hidden': 'true' }),
      h('div', {}, h('strong', {}, 'Estátua dos campeões'), h('small', {}, `${grupo}, campeões do ${ponto.nome || 'Coliseu'}.`)));
  }
  function paineHall(ponto) {
    const D = db(), r = D.rec, tot = D.vitorias + r.derrotas;
    const chip = (a, b) => h('span', { class: 'cl-stat' }, h('b', {}, a), h('small', {}, b));
    const svg = estatua(ponto);
    const s_ = svg.querySelector('.cl-estatua-svg');
    if (s_) s_.innerHTML = '<svg viewBox="0 0 110 150" width="110" height="150"><defs><linearGradient id="mm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2ead6"/><stop offset="1" stop-color="#a89c80"/></linearGradient></defs><rect x="8" y="132" width="94" height="14" rx="2" fill="#6f6450"/><rect x="18" y="118" width="74" height="16" rx="2" fill="#8a7e66"/><rect x="28" y="104" width="54" height="16" rx="2" fill="#a89c80"/><circle cx="55" cy="30" r="12" fill="url(#mm)"/><path d="M42 24c2-12 24-12 26 0" fill="none" stroke="#c9a94a" stroke-width="3"/><path d="M40 46c5-4 25-4 30 0l6 30-8 4v24H42V80l-8-4z" fill="url(#mm)"/><path d="M76 52l16-38" stroke="#d9d4c4" stroke-width="4" stroke-linecap="round"/><path d="M87 20l10 5" stroke="#c9a94a" stroke-width="4" stroke-linecap="round"/><path d="M34 52c-8 6-10 18-6 26l10-6z" fill="#8a7e66"/></svg>';
    return h('div', { class: 'cl-hall' },
      h('div', { class: 'cl-recordes' }, chip(D.vitorias, 'vitórias'), chip(r.derrotas, 'derrotas'), chip(r.seq, 'sequência atual'), chip(r.melhor, 'melhor sequência'), chip(r.premio, `maior prêmio (${nl()})`), chip(tot ? Math.round((D.vitorias / tot) * 100) + '%' : '—', 'aproveitamento')),
      h('h3', { class: 'cl-sec' }, 'Troféus'),
      h('div', { class: 'cl-trofeus' }, ...TROFEUS.map(([ic, nome, f]) => { const ok = f(D); return h('div', { class: 'cl-trofeu' + (ok ? ' ok' : '') }, h('span', { class: 'cl-trofeu-ic', 'aria-hidden': 'true' }, ok ? ic : '🔒'), h('small', {}, nome)); })),
      h('h3', { class: 'cl-sec' }, 'Estátua'),
      fama() >= 70 ? svg : h('p', { class: 'dica' }, `Com 70 de fama o grupo ganha uma estátua na praça da arena (você tem ${fama()}).`),
      h('h3', { class: 'cl-sec' }, 'Últimas lutas'),
      D.hist.length ? h('div', { class: 'cl-historico' }, ...D.hist.slice(0, 15).map((l) => h('div', { class: 'cl-hist ' + l.res }, h('span', {}, `Dia ${l.dia}`), h('strong', {}, (MODAL[l.tipo] ? MODAL[l.tipo].nome : NOME_TIPO[l.tipo] || l.tipo)), h('span', {}, RES[l.res]), h('small', {}, [l.adv ? 'contra ' + l.adv : '', l.premio ? `${l.premio} ${nl()}` : ''].filter(Boolean).join(' · '))))) : h('p', { class: 'dica' }, 'Nenhuma luta ainda. O histórico começa na primeira luta que o grupo terminar.'));
  }
  function enfermaria(volta) {
    const c = camp(), D = db(); if (D.torneio) return RPG.toast('A enfermaria não atende durante um torneio.');
    const falta = (c.grupo || []).reduce((n, f) => { const v = vidaDe(f); return n + (v ? Math.max(0, v.total - v.marcados) : 0); }, 0);
    if (!falta) return RPG.toast('O grupo já está com a Vida cheia.');
    const custo = falta * 3, quem = [RPG.diario.ativa(), ...(c.grupo || [])].filter(Boolean).find((f) => inteiro(f.ouro) >= custo);
    if (!quem) return RPG.toast(`A enfermaria cobra ${custo} ${nl()} (3 por ponto de Vida). Ninguém tem tanto no bolso.`);
    RPG.diario.darOuro(quem, -custo, 'enfermaria do coliseu');
    for (const f of c.grupo || []) { const v = vidaDe(f); if (v) v.marcados = v.total; }
    RPG.relogio.avancar(c, 60);
    RPG.diario.registrar(`🩹 A enfermaria do coliseu curou o grupo (${falta} de Vida por ${custo} ${nl()}, pagos por ${quem.nome}).`);
    RPG.toast(`🩹 Grupo curado por ${custo} ${nl()}.`); fechar(); if (volta) volta();
  }
  function ferreiro(volta) {
    const D = db(), f = RPG.diario.ativa(), custo = 40;
    if (D.treino >= 2) return RPG.toast('As armas já estão no máximo (+2 de dano).');
    if (!f || inteiro(f.ouro) < custo) return RPG.toast(`O ferreiro cobra ${custo} ${nl()}.`);
    RPG.diario.darOuro(f, -custo, 'ferreiro do coliseu'); D.treino++;
    RPG.diario.registrar(`🔨 O ferreiro do coliseu afiou as armas do grupo (${custo} ${nl()}): +1 de dano na próxima luta (agora +${D.treino}).`);
    RPG.toast(`🔨 Armas afiadas: +${D.treino} de dano na próxima luta.`); fechar(); if (volta) volta();
  }
  function taverna(volta) {
    const D = db(), f = RPG.diario.ativa(), custo = 10;
    if (D.taverna === hoje()) return RPG.toast('Hoje o grupo já pagou uma rodada.');
    if (!f || inteiro(f.ouro) < custo) return RPG.toast(`A rodada custa ${custo} ${nl()}.`);
    RPG.diario.darOuro(f, -custo, 'taverna do coliseu'); D.taverna = hoje(); mudaTorcida(10); RPG.relogio.avancar(camp(), 60);
    RPG.diario.registrar(`🍻 ${f.nome} pagou uma rodada na taverna da arena (${custo} ${nl()}): a torcida vibra (+10).`);
    RPG.toast('🍻 A torcida adorou a rodada! +10 de torcida.'); fechar(); if (volta) volta();
  }

  // ---------- 1.164: loja e treinador ----------
  const PRECO_POCAO = 25, PRECO_TREINADOR = 80;
  function compraPocao(volta) {
    const c = camp(), D = db();
    if (D.loja.pocao >= 3) return RPG.toast('A mochila só leva 3 poções de arena.');
    const quem = [RPG.diario.ativa(), ...(c.grupo || [])].filter(Boolean).find((f) => inteiro(f.ouro) >= PRECO_POCAO);
    if (!quem) return RPG.toast(`A poção custa ${PRECO_POCAO} ${nl()}.`);
    RPG.diario.darOuro(quem, -PRECO_POCAO, 'loja do coliseu'); D.loja.pocao++;
    RPG.diario.registrar(`🧪 ${quem.nome} comprou uma poção de arena (${PRECO_POCAO} ${nl()}). Estoque: ${D.loja.pocao}.`);
    RPG.toast(`🧪 Poção comprada (${D.loja.pocao}/3).`); fechar(); if (volta) volta();
  }
  // poção: só entre lutas de uma luta de arena em andamento (a enfermaria fecha durante o torneio)
  function usaPocao(volta) {
    const c = camp(), D = db(), bt = c.batalha || {};
    if (!D.torneio) return RPG.toast('A poção de arena só se usa entre lutas de um torneio.');
    if (bt.emCombate) return RPG.toast('Espere a luta acabar ou use antes de começar o combate.');
    if (D.loja.pocao < 1) return RPG.toast('Sem poções. Compre na loja dos bastidores.');
    D.loja.pocao--; for (const f of c.grupo || []) curar(f, 0.5);
    RPG.diario.registrar(`🧪 O grupo bebeu uma poção de arena (+50% da Vida máxima). Restam ${D.loja.pocao}.`);
    RPG.toast('🧪 Poção usada: +50% da Vida máxima para todos.'); fechar(); if (volta) volta();
  }
  function contrataTreinador(volta) {
    const c = camp(), D = db();
    if (fama() < 10) return RPG.toast(`Treinadores só atendem com 10 de fama (você tem ${fama()}).`);
    if (treinadorAtivo()) return RPG.toast(`O treinador já está contratado até o dia ${D.treinador.ate}.`);
    const quem = [RPG.diario.ativa(), ...(c.grupo || [])].filter(Boolean).find((f) => inteiro(f.ouro) >= PRECO_TREINADOR);
    if (!quem) return RPG.toast(`O treinador cobra ${PRECO_TREINADOR} ${nl()} por 7 dias.`);
    RPG.diario.darOuro(quem, -PRECO_TREINADOR, 'treinador do coliseu'); D.treinador.ate = hoje() + 6;
    RPG.diario.registrar(`🎓 ${quem.nome} contratou um treinador por 7 dias (${PRECO_TREINADOR} ${nl()}): +1 de dano em toda luta de arena até o dia ${D.treinador.ate}.`);
    RPG.toast(`🎓 Treinador contratado até o dia ${D.treinador.ate}.`); fechar(); if (volta) volta();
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
    RPG.modal({ titulo: '🎲 Apostas do coliseu', corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'coliseu-modal coliseu-medio' });
  }

  let abaCl = 'arena';
  function tela(ponto, ctx, volta) {
    const D = db(), corpo = h('div', { class: 'cl-cena cl-grande' + (ponto.imagem ? '' : ' sem-img'), style: ponto.imagem ? urlCss(ponto.imagem) : '' });
    const t = D.torneio, ra = rankAtual();
    const aqui = () => tela(ponto, ctx, volta);
    const pat = patrocinar(ponto);
    const tira = () => { const m = corpo.closest('.modal-fundo'); if (m) m.remove(); };
    const prox = RANKS.find((r) => r.fama > D.fama);
    const escada = h('div', { class: 'cl-escada', role: 'img', 'aria-label': `Fama ${D.fama}. Rank atual ${ra.nome}` }, ...RANKS.map((r, k) => {
      const nx = RANKS[k + 1], atingido = D.fama >= r.fama, atual = ra.k === r.k;
      const pc = atual && nx ? Math.round(((D.fama - r.fama) / (nx.fama - r.fama)) * 100) : atingido ? 100 : 0;
      return h('div', { class: `cl-degrau ${r.k}${atingido ? ' ok' : ''}${atual ? ' atual' : ''}`, style: `--alt:${46 + k * 28}px` },
        atual ? h('span', { class: 'cl-voce' }, '🧍 Você') : null,
        h('div', { class: 'cl-degrau-corpo' }, h('strong', {}, `${r.ic} ${r.nome}`), h('small', {}, r.fama ? `${r.fama} de fama` : 'começo'), h('i', { class: 'cl-prog' }, h('b', { style: `width:${pc}%` }))));
    }));
    add(corpo,
      h('div', { class: 'cl-banner' }, tocha('esq'), tocha('dir'), poeira(),
        h('div', { class: 'cl-banner-t' }, h('span', { class: 'cl-sub' }, 'Arena de combate'), h('h2', { class: 'cl-nome' }, ponto.nome || 'Coliseu')),
        h('div', { class: 'cl-banner-d' }, h('span', { class: 'cl-rank ' + ra.k }, `${ra.ic} ${ra.nome}`),
          h('span', { class: 'cl-stat' }, h('b', {}, D.fama), h('small', {}, 'fama')), h('span', { class: 'cl-stat' }, h('b', {}, D.vitorias), h('small', {}, D.vitorias === 1 ? 'vitória' : 'vitórias')),
          D.treino ? h('span', { class: 'cl-treinado' }, `🏋️ treinado (+${D.treino} de dano)`) : null)),
      h('div', { class: 'cl-fama' }, escada, h('p', { class: 'cl-fala' }, prox ? `Faltam ${prox.fama - D.fama} de fama para o rank ${prox.nome}.` : 'Você chegou ao topo: é o maior campeão desta arena.')),
      h('div', { class: 'cl-torcida', title: 'Torcida: com 60+ o dado do evento da arena ganha +1' }, h('span', {}, '📣 Torcida'), h('i', { class: 'cl-tc-barra', role: 'img', 'aria-label': `Torcida ${torcidaV()} de 100` }, h('b', { style: `width:${torcidaV()}%` })), h('small', {}, `${torcidaV()}/100${torcidaV() >= 60 ? ' · animada: +1 no dado do evento' : ''}`)),
      pat ? h('p', { class: 'cl-aviso' }, pat) : null);
    const abas = [['arena', '⚔️ Arena'], ['programa', '📅 Hoje'], ['apostas', '🎲 Apostas'], ['hall', '🏛️ Hall'], ['bastidores', '🛠️ Bastidores']];
    add(corpo, h('div', { class: 'cl-abas', role: 'tablist' }, ...abas.map(([k, rot]) => h('button', { type: 'button', role: 'tab', class: 'cl-aba' + (abaCl === k ? ' on' : ''), 'aria-selected': abaCl === k ? 'true' : 'false', onClick: () => { abaCl = k; tira(); aqui(); } }, rot))));
    const placa = (ic, tit, txt, botao) => h('div', { class: 'cl-placa' }, h('span', { class: 'cl-placa-ic', 'aria-hidden': 'true' }, ic), h('div', { class: 'cl-placa-t' }, h('strong', {}, tit), h('small', {}, txt)), botao || null);
    const H = ponto.coliseuHonra || {}, hon = achaCr(H.criatura), custo = ponto.coliseuTreino != null ? inteiro(ponto.coliseuTreino) : 20;
    const camp_ = achaCr((ponto.coliseuCampeao || {}).criatura), patro = (ponto.coliseuPatrocinio != null ? inteiro(ponto.coliseuPatrocinio) : 20) * (fama() >= 70 ? 2 : 1);
    if (t && abaCl !== 'apostas') {
      const total = TOTAL(t);
      add(corpo, h('div', { class: 'cl-andamento' },
        h('p', { class: 'cl-andamento-t' }, `${NOME_TIPO[t.tipo][0].toUpperCase() + NOME_TIPO[t.tipo].slice(1)} em andamento`),
        total > 1 ? chave(t) : null,
        D.loja.pocao > 0 ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { tira(); usaPocao(aqui); } }, `🧪 Usar poção (${D.loja.pocao})`) : null,
        h('button', { type: 'button', class: 'btn', onClick: () => { tira(); if (RPG.irPara) RPG.irPara('batalha'); } }, '⚔️ Ir à arena')));
    } else if (abaCl === 'arena') {
      const grade = h('div', { class: 'cl-ranks' });
      for (const r of RANKS) {
        const cfg = cfgDe(ponto, r.k), tem = cfg.criaturas.length > 0, livre = aberto(ponto, r) && tem, rival = cfg.rival ? achaCr(cfg.rival) : null;
        const precisaRival = !!rival && r.k !== 'bronze' && fama() >= r.fama && D.promovido[r.k] !== true;
        const unicos = [...new Set(cfg.criaturas)];
        const estado = fama() < r.fama ? 'tranc' : precisaRival ? 'rival' : !tem ? 'vazio' : 'livre';
        add(grade, h('div', { class: `cl-carta ${r.k} ${estado}` },
          h('div', { class: 'cl-carta-topo' }, h('strong', {}, `${r.ic} ${r.nome}`), h('span', { class: 'cl-ganho' }, `+${r.ganho} fama`)),
          tem ? h('div', { class: 'cl-elenco' }, retrato(imgDe(unicos[0]), 'grande', RPG.wiki.achaEntrada(unicos[0]).nome),
              h('div', { class: 'cl-retratos' }, ...unicos.slice(1, 5).map((id) => h('div', { class: 'cl-lut' }, retrato(imgDe(id), '', RPG.wiki.achaEntrada(id).nome)))),
              h('small', { class: 'cl-nomes' }, unicos.slice(0, 5).map((id) => RPG.wiki.achaEntrada(id).nome).join(' · ')))
            : h('div', { class: 'cl-vazio' }, h('p', { class: 'dica' }, 'Nenhum lutador cadastrado neste rank.'), h('button', { type: 'button', class: 'btn-mini', onClick: () => { tira(); if (RPG.irPara) RPG.irPara('wikis'); } }, 'Cadastrar na Wiki')),
          h('div', { class: 'cl-valores' }, h('span', {}, `🪙 Taxa ${cfg.taxa}`), h('span', {}, `🏆 Prêmio ${cfg.premio}`)),
          fama() < r.fama ? h('p', { class: 'cl-trava' }, `🔒 Precisa de ${r.fama} de fama`) : null,
          precisaRival ? h('div', { class: 'cl-rival' }, retrato(imgDe(cfg.rival), 'peq', rival.nome), h('span', { class: 'cl-vs-peq' }, 'VS'), h('div', {}, h('small', {}, 'Rival do rank'), h('strong', {}, rival.nome))) : null,
          rival && D.promovido[r.k] === true ? h('p', { class: 'cl-ok' }, `✅ Rival ${rival.nome} derrotado`) : null,
          precisaRival ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { tira(); desafiarRival(ponto, r.k, aqui); } }, `Desafiar o rival (${cfg.taxa})`)
            : h('button', { type: 'button', class: 'btn pequeno', disabled: !livre, onClick: () => { tira(); inscrever(ponto, r.k, aqui); } }, `Inscrever (${cfg.taxa})`)));
      }
      add(corpo, grade, h('p', { class: 'cl-regra-geral' }, 'Torneio de 3 lutas seguidas (a última com 2 lutadores). Quem desmaia perde a taxa, mas não morre. Sem fuga, sem saque e sem butim.'));
      const mods = ['duelo', 'melee', 'grande'].map((k) => { const m = MODAL[k], p = paramModal(ponto, k), trava = fama() < m.fama ? `🔒 Precisa de ${m.fama} de fama.` : k === 'grande' && D.grande.prox > hoje() ? `De novo no dia ${D.grande.prox}.` : null;
        return placa(m.ic, m.nome, p ? `${m.txt} Taxa ${p.taxa}, prêmio ${p.premio}, +${p.ganho} de fama (rank ${p.r.nome}).${trava ? ' ' + trava : ''}` : `${m.txt} Cadastre lutadores na Wiki.`, h('button', { type: 'button', class: 'btn pequeno', disabled: !p || !!trava, onClick: () => { tira(); modalidade(ponto, k, aqui); } }, 'Inscrever')); });
      add(corpo, h('h3', { class: 'cl-sec' }, 'Outras modalidades'), h('div', { class: 'cl-placas' }, ...mods));
      if (hon || camp_) add(corpo, h('div', { class: 'cl-placas' },
        hon ? placa('⚔️', 'Luta de honra', D.honra.prox > hoje() ? `De novo no dia ${D.honra.prox}.` : `Duelo contra ${hon.nome}: +${inteiro(H.fama) || 5} de fama${inteiro(H.premio) ? ` e ${inteiro(H.premio)} ${nl()}` : ''}.`, h('button', { type: 'button', class: 'btn pequeno', disabled: D.honra.prox > hoje(), onClick: () => { tira(); lutaDeHonra(ponto, aqui); } }, 'Lutar')) : null,
        camp_ ? placa('🏆', 'Campeão do mês', fama() < 30 ? 'Aparece de vez em quando, a partir de 30 de fama.' : D.campeaoMes.prox > hoje() ? `Só volta depois do dia ${D.campeaoMes.prox}.` : `${camp_.nome} pode aparecer a qualquer visita.`) : null));
    } else if (abaCl === 'hall') {
      add(corpo, paineHall(ponto));
    } else if (abaCl === 'programa') {
      add(corpo, paineProg(ponto));
    } else if (abaCl === 'apostas') {
      const tem = !ponto.coliseuSemApostas && poolApostas(ponto).length;
      add(corpo, h('div', { class: 'cl-placas' }, placa('🎲', 'Mesa de apostas', tem ? `Duelo entre duas criaturas, chances à vista. A casa fica com ${Math.round(margemDe(ponto) * 100)}%. O duelo é sorteado de verdade, com os dados na tela.` : 'Este coliseu não aceita apostas (ou não há criaturas suficientes na Wiki).', h('button', { type: 'button', class: 'btn pequeno', disabled: !tem, onClick: () => { tira(); apostas(ponto, ctx, aqui); } }, 'Apostar'))));
    } else {
      add(corpo, h('div', { class: 'cl-placas' },
        placa('🏋️', 'Treino', `${custo} ${nl()} e 2 h. 2d6: 7+ = +1 de dano, 11+ = +2 na próxima luta.`, h('button', { type: 'button', class: 'btn pequeno', disabled: D.treino > 0, onClick: () => { tira(); treinar(ponto, aqui); } }, D.treino ? 'Já treinado' : 'Treinar')),
        placa('🩹', 'Enfermaria', D.torneio ? 'Fechada durante o torneio.' : '3 ' + nl() + ' por ponto de Vida que falta; cura o grupo todo e leva 1 h.', h('button', { type: 'button', class: 'btn pequeno', disabled: !!D.torneio, onClick: () => { tira(); enfermaria(aqui); } }, 'Curar o grupo')),
        placa('🔨', 'Ferreiro', `40 ${nl()}: afia as armas, +1 de dano na próxima luta (soma com o treino, máximo +2).`, h('button', { type: 'button', class: 'btn pequeno', disabled: D.treino >= 2, onClick: () => { tira(); ferreiro(aqui); } }, D.treino >= 2 ? 'No máximo' : 'Afiar')),
        placa('🍻', 'Taverna', `10 ${nl()} por dia: uma rodada para a plateia, +10 de torcida.`, h('button', { type: 'button', class: 'btn pequeno', disabled: D.taverna === hoje(), onClick: () => { tira(); taverna(aqui); } }, D.taverna === hoje() ? 'Já pagou hoje' : 'Pagar rodada')),
        placa('🧪', 'Loja', `Poção de arena: ${PRECO_POCAO} ${nl()} (máx. 3, você tem ${D.loja.pocao}). Cura 50% da Vida máxima de todos, só entre as lutas de um torneio.`, h('button', { type: 'button', class: 'btn pequeno', disabled: D.loja.pocao >= 3, onClick: () => { tira(); compraPocao(aqui); } }, D.loja.pocao >= 3 ? 'Mochila cheia' : 'Comprar poção')),
        placa('🎓', 'Treinador', treinadorAtivo() ? `Contratado até o dia ${D.treinador.ate}: +1 de dano em toda luta de arena.` : fama() < 10 ? 'Com 10 de fama você pode contratar um treinador.' : `${PRECO_TREINADOR} ${nl()} por 7 dias: +1 de dano em toda luta de arena (soma com treino e ferreiro).`, h('button', { type: 'button', class: 'btn pequeno', disabled: treinadorAtivo() || fama() < 10, onClick: () => { tira(); contrataTreinador(aqui); } }, treinadorAtivo() ? 'Contratado' : 'Contratar')),
        placa('💸', 'Patrocínio', fama() >= 30 ? `Um cheque de ${patro} ${nl()} por semana (até 4 semanas acumuladas).` : 'Com 30 de fama você ganha um patrocinador.')));
    }
    RPG.modal({ titulo: '🏟️ Coliseu', corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'coliseu-modal coliseu-grande' });
  }

  RPG.coliseu = { apostas, duelo, chances, lutador, pagamento, resolverAposta, novoPar, abrir, inscrever, desafiarRival, lutaDeHonra, lutaDoCampeao, modalidade, enfermaria, ferreiro, taverna, torcidaV, compraPocao, usaPocao, contrataTreinador, programa, treinar, patrocinar, campeaoDoMes, resolver, bonusDano, normalizar, db, fama, RANKS, MODS, cfgDe, aberto };
})();
