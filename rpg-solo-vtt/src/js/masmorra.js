// Masmorras em salas (1.151: entrada ilustrada, Luz, Ameaça, dificuldade 1–5, Desfecho se o grupo cai).
// Dados: camp.masmorra = { ativa, nome, salas:[{id,x,y,tipo,nome,lig:[ids],vista,feita,txt}], atual, log, pontoId, pontoNome, dif(1-5), tema, criaturas:[ids], chefe, luz:{min,fonte}, ameaca(0-10), acum, tempo, conf:[confiscado] }
// Local da Wiki (aba Geral): masmorra:true, masmorraTema, masmorraDif (1–5), masmorraCriaturas[], masmorraChefe. A imagem do local é o fundo da entrada.
// LUZ: tocha 2 h, vela 1 h (gastam 1 do inventário/Materiais), lampião/lamparina/lanterna 6 h (não gasta). Passa com o relógio dentro da masmorra; ao apagar, acende a próxima fonte sozinho. Sem luz: armadilha dispara sem chance de perceber e cada passo soma +1 de Ameaça.
// AMEAÇA 0–10: +1 a cada (90/75/60/45/30 min conforme a dificuldade), +1 por combate de sala, +1 por passo no escuro, +1 por enigma errado. Cruzar 4 = ronda; 7 = ronda reforçada; 10 = O Despertar (o chefe vem atrás do grupo; Ameaça cai a 5). Descansar numa sala de descanso tira 3; esperar em silêncio (30 min) tira 1.
// DESFECHO (todos caídos na masmorra): 2d6 + ajuste (Ameaça 4+ −1, 7+ −2; dificuldade 4+ −1, 1 +1): 8+ resgate (paga 25% do ouro, sai com 1 de Vida) · 5–7 capturados (acordam na cela com itens e ouro confiscados, guardados no Depósito dos guardas) · 4 ou menos morte (só no Modo de jogo; fora dele, captura).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const d = (n) => 1 + Math.floor(Math.random() * n);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const camp = () => RPG.getCamp();
  const TIPOS = { entrada: ['🚪', 'Entrada'], vazia: ['⬜', 'Vazia'], monstro: ['👹', 'Criaturas'], tesouro: ['💰', 'Tesouro'], armadilha: ['🪤', 'Armadilha'], enigma: ['❓', 'Enigma'], descanso: ['🛏️', 'Descanso'], chefe: ['💀', 'Chefe'], deposito: ['🔒', 'Depósito dos guardas'], escada: ['🪜', 'Escada'], altar: ['🩸', 'Altar de sangue'], biblioteca: ['📚', 'Biblioteca'], forja: ['⚒️', 'Forja antiga'], prisioneiro: ['⛓️', 'Prisioneiro'], mercador: ['🛒', 'Mercador'], eco: ['🔔', 'Câmara de eco'], poco: ['🕳️', 'Poço'], cofre: ['🔐', 'Cofre'] };
  const ESPECIAIS = ['altar', 'biblioteca', 'forja', 'prisioneiro', 'mercador', 'eco', 'poco', 'cofre'];
  const REGRAS = { cripta: ['Chamado dos mortos', 'o guardião ergue servos: mais criaturas chegam junto.'], caverna: ['Treva do guardião', 'a luz do grupo se apaga e o combate é no escuro.'], ruina: ['Salão guardado', 'uma armadilha do salão pega alguém antes da luta.'], esgoto: ['Miasma', 'o ar venenoso tira 1 de vida de cada um.'], laboratorio: ['Alarme', 'um alarme dispara: +3 de Ameaça.'] };
  const PESOS = [['vazia', 25], ['monstro', 30], ['tesouro', 15], ['armadilha', 12], ['enigma', 8], ['descanso', 10]];
  const TEMAS = {
    cripta: { nome: 'Cripta', subs: ['dos Ossos', 'dos Sussurros', 'do Sarcófago', 'das Velas', 'do Ossuário', 'do Silêncio'] },
    caverna: { nome: 'Caverna', subs: ['do Gotejar', 'dos Cristais', 'do Eco', 'Lamacenta', 'dos Morcegos', 'Estreita'] },
    ruina: { nome: 'Ruína', subs: ['do Salão Caído', 'da Biblioteca', 'do Trono', 'da Guarda', 'do Altar', 'do Pátio'] },
    esgoto: { nome: 'Esgoto', subs: ['do Fluxo', 'das Grades', 'da Comporta', 'do Lodo', 'do Cruzamento', 'dos Ratos'] },
    laboratorio: { nome: 'Laboratório', subs: ['dos Tubos', 'do Reator', 'da Quarentena', 'das Amostras', 'do Servidor', 'de Testes'] },
  };
  const VAZIAS = ['Poeira e silêncio. Nada se mexe.', 'Restos de um acampamento antigo, há muito abandonado.', 'Marcas de garras nas paredes, mas nada à vista.', 'Um corredor largo, com ecos estranhos.', 'Móveis quebrados e teias por todo lado.'];
  const ENIGMAS = ['Uma porta com três estátuas: só uma está certa.', 'Símbolos brilham no chão e pedem uma ordem.', 'Uma voz pergunta: “o que cresce quando se come, mas morre quando se bebe?”'];
  const ARMADILHAS = ['Um piso falso cede!', 'Dardos saem da parede!', 'Uma lâmina oscila do teto!', 'Gás venenoso escapa de um cano!'];
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  const DIFS = { 1: ['Fácil', '#6fbf73'], 2: ['Moderada', '#c9d36a'], 3: ['Difícil', '#e8b33a'], 4: ['Mortal', '#e0703a'], 5: ['Lendária', '#d6455d'] };
  const POR_AMEACA = [0, 90, 75, 60, 45, 30]; // minutos por +1 de Ameaça, por dificuldade
  const FONTES = [
    { k: 'lampiao', nome: 'Lampião', re: /\b(lampiao|lamparina|lanterna)s?\b/i, min: 360, gasta: false },
    { k: 'tocha', nome: 'Tocha', re: /\btochas?\b/i, min: 120, gasta: true },
    { k: 'vela', nome: 'Vela', re: /\bvelas?\b/i, min: 60, gasta: true },
  ];
  const urlCss = (u) => `background-image:url("${String(u).replace(/"/g, '%22')}")`;
  const dur = (m) => { m = Math.max(0, Math.round(m)); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };
  function dfA(M) { return Math.min(5, M.dif + Math.max(0, (M.andar || 1) - 1)); }
  const dif = (n) => lim(parseInt(n, 10) || 2, 1, 5);

  function normalizar(x) {
    if (!x || typeof x !== 'object' || !x.ativa || !Array.isArray(x.salas)) return { ativa: false, nome: '', salas: [], atual: '', log: [], pontoId: '', pontoNome: '', dif: 2, tema: 'cripta', criaturas: [], chefe: '', luz: { min: 0, fonte: '' }, ameaca: 0, acum: 0, tempo: 0, conf: [], form: {}, papeis: { batedor: '', luz: '', mapa: '' }, portas: {}, chaves: 0, ant: '', andar: 1, andares: 1, butim: 0, maldicao: 0, bencao: 0, aliado: false };
    const salas = x.salas.filter((s) => s && s.id).slice(0, 120).map((s) => ({ a: lim(parseInt(s.a, 10) || 1, 1, 6), ...(s.sobe ? { sobe: true } : {}), ...(s.desce ? { desce: true } : {}), ...(s.uso ? { uso: true } : {}), id: String(s.id), x: lim(parseInt(s.x, 10) || 0, -40, 40), y: lim(parseInt(s.y, 10) || 0, -40, 40), tipo: TIPOS[s.tipo] ? s.tipo : 'vazia', nome: String(s.nome || 'Sala').slice(0, 60), lig: (Array.isArray(s.lig) ? s.lig : []).map(String), vista: !!s.vista, feita: !!s.feita, txt: String(s.txt || '').slice(0, 400), ...(s.descansou ? { descansou: true } : {}), ...(s.seg === 'tesouro' ? { seg: 'tesouro' } : {}), ...(s.segAchado ? { segAchado: true } : {}), ...(s.chave ? { chave: true } : {}), ...(s.ouvida ? { ouvida: true } : {}), ...(s.pend === 'monstro' || s.pend === 'armadilha' ? { pend: s.pend } : {}), ...(['vista', 'desarmada', 'disparada'].includes(s.armad) ? { armad: s.armad } : {}), ...(typeof s.ref === 'string' && s.ref ? { ref: s.ref.slice(0, 80), qtd: lim(parseInt(s.qtd, 10) || 1, 1, 8) } : {}), ...(s.evitada ? { evitada: true } : {}) }));
    const ids = new Set(salas.map((s) => s.id));
    for (const s of salas) s.lig = s.lig.filter((i) => ids.has(i));
    const pos = ['van', 'meio', 'reta'];
    const form = {}; if (x.form && typeof x.form === 'object') for (const [k, v] of Object.entries(x.form).slice(0, 8)) if (pos.includes(v)) form[String(k)] = v;
    const pap = x.papeis && typeof x.papeis === 'object' ? x.papeis : {}; const papeis = { batedor: String(pap.batedor || ''), luz: String(pap.luz || ''), mapa: String(pap.mapa || '') };
    const portas = {}; if (x.portas && typeof x.portas === 'object') for (const [k, v] of Object.entries(x.portas).slice(0, 240)) { const [a, b] = String(k).split('|'); if (ids.has(a) && ids.has(b) && v && ['trancada', 'emperrada', 'secreta', 'aberta'].includes(v.t)) portas[[a, b].sort().join('|')] = { t: v.t }; }
    const ok = (v) => (Array.isArray(v) ? v.filter((i) => typeof i === 'string').slice(0, 30) : []);
    const conf = (Array.isArray(x.conf) ? x.conf : []).slice(0, 8).filter((c) => c && c.fid).map((c) => ({ fid: String(c.fid), ouro: Math.max(0, Math.floor(Number(c.ouro) || 0)), blocos: (Array.isArray(c.blocos) ? c.blocos : []).slice(0, 12).filter((b) => b && b.bid && Array.isArray(b.itens)).map((b) => ({ bid: String(b.bid), itens: JSON.parse(JSON.stringify(b.itens.slice(0, 200))) })) }));
    return { ativa: !!salas.length, nome: String(x.nome || 'Masmorra').slice(0, 60), salas, atual: ids.has(x.atual) ? x.atual : (salas[0] || {}).id || '', log: (Array.isArray(x.log) ? x.log : []).slice(0, 30).map((l) => String(l).slice(0, 300)),
      pontoId: String(x.pontoId || ''), pontoNome: String(x.pontoNome || '').slice(0, 60), dif: dif(x.dif), tema: TEMAS[x.tema] ? x.tema : 'cripta', criaturas: ok(x.criaturas), chefe: typeof x.chefe === 'string' ? x.chefe : '',
      luz: { min: lim(Math.round(Number(x.luz && x.luz.min) || 0), 0, 720), fonte: String((x.luz && x.luz.fonte) || '').slice(0, 30) }, ameaca: lim(Math.round(Number(x.ameaca) || 0), 0, 10), acum: lim(Math.round(Number(x.acum) || 0), 0, 200), tempo: Math.max(0, Math.round(Number(x.tempo) || 0)), conf, form, papeis, portas, chaves: lim(parseInt(x.chaves, 10) || 0, 0, 20), andares: lim(parseInt(x.andares, 10) || 1, 1, 6), andar: lim(parseInt(x.andar, 10) || 1, 1, Math.max(1, parseInt(x.andares, 10) || 1)), butim: Math.max(0, Math.floor(Number(x.butim) || 0)), maldicao: lim(parseInt(x.maldicao, 10) || 0, 0, 5), bencao: lim(parseInt(x.bencao, 10) || 0, 0, 9), aliado: !!x.aliado, ant: ids.has(x.ant) ? x.ant : '' };
  }
  const db = () => { const c = camp(); if (!c.masmorra || typeof c.masmorra !== 'object' || !('luz' in c.masmorra)) c.masmorra = normalizar(c.masmorra); return c.masmorra; };

  // gera um andar: árvore de salas, laços, portas, chaves e segredos
  function andarDe(f, N, T, df, nSalas, usados) {
    const ini = f === 1 ? { tipo: 'entrada', nome: 'Entrada da ' + T.nome, txt: 'A porta pesada range atrás de vocês.' } : { tipo: 'escada', nome: 'Escada para cima', txt: 'Uma escada de pedra sobe daqui, de volta ao andar ' + (f - 1) + '.', sobe: true };
    const salas = [{ id: RPG.uid(), a: f, x: 0, y: 0, ...ini, lig: [], vista: f === 1, feita: true }];
    const em = (x, y) => salas.find((s) => s.x === x && s.y === y);
    const arvore = [], lacos = [];
    const lig = (a, b, lista) => { if (!a.lig.includes(b.id)) { a.lig.push(b.id); b.lig.push(a.id); if (lista) lista.push([a.id, b.id]); } };
    let tent = 0;
    while (salas.length < nSalas && tent++ < 500) {
      const base = pick(salas);
      const [dx, dy] = pick(DIR);
      if (em(base.x + dx, base.y + dy)) continue;
      const s = { id: RPG.uid(), a: f, x: base.x + dx, y: base.y + dy, tipo: 'vazia', nome: '', lig: [], vista: false, feita: false, txt: '' };
      salas.push(s); lig(base, s, arvore);
    }
    for (const a of salas) for (const [dx, dy] of DIR) { const b = em(a.x + dx, a.y + dy); if (b && !a.lig.includes(b.id) && Math.random() < 0.18) lig(a, b, lacos); }
    const dist = { [salas[0].id]: 0 }; const fila = [salas[0]];
    while (fila.length) { const a = fila.shift(); for (const i of a.lig) if (dist[i] === undefined) { dist[i] = dist[a.id] + 1; fila.push(salas.find((s) => s.id === i)); } }
    const ordem = [...salas].sort((a, b) => dist[b.id] - dist[a.id]);
    const pesos = PESOS.map(([t, p]) => [t, t === 'monstro' ? p + df * 3 : t === 'armadilha' ? p + df * 2 : t === 'descanso' ? Math.max(3, p + 4 - df * 2) : p]);
    const total = pesos.reduce((s, p) => s + p[1], 0);
    for (const s of salas) {
      if (s === salas[0]) continue;
      if (s === ordem[0]) {
        if (f === N) s.tipo = 'chefe';
        else { s.tipo = 'escada'; s.desce = true; s.nome = 'Escada para baixo'; s.txt = 'Uma escada de pedra desce para o escuro. Mais fundo, mais perigoso (e mais ouro).'; s.feita = true; continue; }
      } else { let r = Math.random() * total; for (const [t, p] of pesos) { if ((r -= p) < 0) { s.tipo = t; break; } } }
      s.nome = `${TIPOS[s.tipo][1] === 'Vazia' ? 'Sala' : TIPOS[s.tipo][1]} ${pick(T.subs)}`;
    }
    // salas especiais (1 por andar pequeno, 2 nos maiores), sem repetir na masmorra
    const livres = salas.filter((s) => s !== salas[0] && s.tipo !== 'chefe' && !s.desce);
    for (let q = 0; q < (nSalas >= 8 ? 2 : 1); q++) {
      const op = ESPECIAIS.filter((t) => !usados.includes(t)); if (!op.length || !livres.length) break;
      const t = pick(op), s = livres.splice(Math.floor(Math.random() * livres.length), 1)[0];
      s.tipo = t; s.nome = TIPOS[t][1]; usados.push(t);
    }
    const portas = {};
    const pk2 = (a, b) => [a, b].sort().join('|');
    for (const [a, b] of lacos) if (df >= 2 && Math.random() < 0.4) portas[pk2(a, b)] = { t: 'secreta' };
    for (const [a, b] of arvore) { const r = Math.random(); if (r < 0.08 + 0.04 * df) portas[pk2(a, b)] = { t: 'trancada' }; else if (r < 0.18 + 0.04 * df) portas[pk2(a, b)] = { t: 'emperrada' }; }
    const alc = new Set([salas[0].id]); const fq = [salas[0]];
    while (fq.length) { const a = fq.shift(); for (const i of a.lig) { const t = (portas[pk2(a.id, i)] || {}).t; if (alc.has(i) || t === 'trancada' || t === 'secreta') continue; alc.add(i); fq.push(salas.find((q) => q.id === i)); } }
    const cand = salas.filter((q) => alc.has(q.id) && ['vazia', 'monstro', 'tesouro', 'armadilha', 'enigma', 'descanso'].includes(q.tipo));
    for (const k of Object.keys(portas)) if (portas[k].t === 'trancada') { const q = cand.splice(Math.floor(Math.random() * cand.length), 1)[0]; if (q) q.chave = true; else portas[k].t = 'emperrada'; }
    for (const q of salas) if (['vazia', 'monstro', 'tesouro', 'armadilha', 'enigma', 'descanso'].includes(q.tipo) && Math.random() < 0.2) q.seg = 'tesouro';
    return { salas, portas };
  }
  function gerar(op) {
    op = op || {};
    const tema = TEMAS[op.tema] ? op.tema : 'cripta', T = TEMAS[tema], df = dif(op.dif);
    const total = lim(op.n || 6 + df * 2, 5, 20);
    const N = lim(op.andares || (total < 8 ? 1 : df >= 5 ? 4 : df >= 3 ? 3 : 2), 1, 5);
    const nSalas = lim(Math.ceil(total / N) + (N > 1 ? 1 : 0), 5, 20);
    const usados = []; let salas = []; const portas = {};
    for (let f = 1; f <= N; f++) { const a = andarDe(f, N, T, df, nSalas, usados); salas = salas.concat(a.salas); Object.assign(portas, a.portas); }
    const m = { ativa: true, portas, andar: 1, andares: N, butim: 0, maldicao: 0, bencao: 0, aliado: false, nome: op.nome || `${T.nome} ${pick(['Esquecida', 'Maldita', 'Profunda', 'Silenciosa', 'Antiga'])}`, salas, atual: salas[0].id, log: [], pontoId: op.pontoId || '', pontoNome: op.pontoNome || '', dif: df, tema, criaturas: op.criaturas || [], chefe: op.chefe || '', luz: { min: 0, fonte: '' }, ameaca: 0, acum: 0, tempo: 0, conf: [] };
    camp().masmorra = normalizar(m);
    const M = camp().masmorra;
    RPG.diario.registrar(`🗝️ O grupo entra na masmorra: ${M.nome} (${N} andar${N > 1 ? 'es' : ''}, ${salas.length} salas, dificuldade ${DIFS[df][0]}).`);
    acender(M, true);
    return M;
  }
  const sala = (M, id) => M.salas.find((s) => s.id === id);
  const criaturas = () => {
    const out = [];
    for (const s of camp().wiki.secoes) for (const k of s.categorias) for (const e of [...k.entradas, ...(k.grupos || []).flatMap((g) => g.entradas)]) if (e.criatura) out.push(e);
    return out;
  };
  const pool = (M) => { const todas = criaturas(), ids = M.criaturas.map((i) => todas.find((e) => e.id === i)).filter(Boolean); return ids.length ? ids : todas; };
  const chefeDe = (M) => { const todas = criaturas(); return todas.find((e) => e.id === M.chefe) || [...pool(M)].sort((a, b) => (b.criatura.vida || 0) - (a.criatura.vida || 0))[0] || null; };
  function ferir(f, n) { const b = (f.blocos || []).find((x) => x.auto === 'vida'); if (b) { b.marcados = Math.max(1, (b.marcados || 0) - n); if (RPG.blocos.recalcularVida) RPG.blocos.recalcularVida(f); } }
  const D = () => RPG.diario;
  const F = () => RPG.forja;
  const aBatalha = () => { if (RPG.app && RPG.app.mudou) RPG.app.mudou(); if (RPG.irPara) RPG.irPara('batalha'); };

  // ---------- Luz ----------
  const fontes = () => FONTES.map((f) => ({ ...f, qtd: F() ? F().total(f.re) : 0 }));
  function acender(M, silencioso) {
    for (const f of fontes()) {
      if (f.qtd <= 0) continue;
      if (f.gasta) F().gastar(f.re, 1);
      const ex = porId(M.papeis && M.papeis.luz) ? 1.25 : 1;
      M.luz = { min: Math.round(f.min * ex), fonte: f.nome };
      const t = `🔥 ${f.nome} acesa: ${dur(M.luz.min)} de luz${ex > 1 ? ' (o Carregador de Luz rende mais)' : ''}.`;
      M.log.unshift(t); D().registrar('🗝️ ' + t); if (!silencioso) RPG.toast(t);
      return true;
    }
    return false;
  }
  function subirAmeaca(M, n, motivo) {
    const antes = M.ameaca;
    M.ameaca = lim(antes + n, 0, 10);
    if (n > 0 && motivo) M.log.unshift(`☠️ Ameaça ${M.ameaca}/10 (${motivo}).`);
    for (const marco of [4, 7, 10]) if (antes < marco && M.ameaca >= marco) disparar(M, marco);
  }
  function chamar(M, ent, q, titulo) {
    RPG.eventos.aplicar({ criaturaRef: ent.id, criaturaQtd: q }, titulo);
    camp().batalha.masmorra = true;
  }
  function disparar(M, marco) {
    const cr = pool(M); if (!cr.length) { M.log.unshift('👣 Passos ecoam ao longe… (crie criaturas na Wiki para elas virem).'); return; }
    const base = 1 + Math.floor(dfA(M) / 2);
    if (marco === 4) { const e = pick(cr); chamar(M, e, base, 'Ronda'); aviso(M, `👣 RONDA! ${base}× ${e.nome} ouviram o grupo e atacam. Vá à Batalha.`); }
    else if (marco === 7) { const e = pick(cr), e2 = pick(cr); chamar(M, e, base + 1, 'Ronda reforçada'); if (e2.id !== e.id) chamar(M, e2, 1, 'Ronda reforçada'); aviso(M, `🪨 RONDA REFORÇADA! O barulho acordou a masmorra: ${base + 1}× ${e.nome}${e2.id !== e.id ? ` e 1× ${e2.nome}` : ''}.`); }
    else { const c = chefeDe(M); if (c) { chamar(M, c, 1, 'O Despertar'); const g = pick(cr); chamar(M, g, 1, 'O Despertar'); } M.ameaca = 5; aviso(M, `💀 O DESPERTAR! ${c ? c.nome : 'O guardião'} saiu do seu covil atrás do grupo. A Ameaça volta a 5.`); }
  }
  const aviso = (M, t) => { M.log.unshift(t); D().registrar('🗝️ ' + t); RPG.toast(t); M.irBatalha = true; };

  // o tempo passa dentro da masmorra: relógio, luz e Ameaça
  function passar(M, min, quieto) {
    RPG.relogio.avancar(camp(), min);
    M.tempo += min;
    const usa = Math.min(min, M.luz.min);
    M.luz.min -= usa;
    if (usa > 0 && M.luz.min <= 0) {
      M.log.unshift(`🌑 ${M.luz.fonte || 'A luz'} se apagou.`);
      if (!acender(M, false)) { RPG.toast('🌑 Sem luz! Cada passo no escuro soma Ameaça.'); M.luz.fonte = ''; }
    }
    if (quieto) return; // descansar ou esperar em silêncio: não soma Ameaça pelo tempo
    M.acum += min;
    const por = Math.max(15, POR_AMEACA[dfA(M)] - 10 * (M.maldicao || 0));
    while (M.acum >= por) { M.acum -= por; subirAmeaca(M, 1, 'o tempo passa'); }
  }
  const escuro = (M) => M.luz.min <= 0;

  // estado só da tela (não é salvo)
  let verAndar = 0, ultimoTeste = null, formAberta = false;
  // chance (%) de 2d6 + bônus alcançar a dificuldade, com os mesmos modificadores do teste real
  function chance(M, dc, bonus) {
    const b = bonus + (M.bencao > 0 ? 2 : 0) + (M.aliado ? 1 : 0) + (escuro(M) ? -2 : 0), need = dc - b;
    let c = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (x + y >= need) c++;
    return Math.round((c / 36) * 100);
  }
  const ch = (M, dc, bonus) => `${chance(M, dc, bonus)}%`;

  // ---------- testes, portas e formação (parte 2) ----------
  const pk = (a, b) => [a, b].sort().join('|');
  const portaDe = (M, a, b) => M.portas[pk(a, b)] || {};
  const membros = () => camp().grupo || [];
  const porId = (id) => (id ? membros().find((f) => f.id === id) : null);
  const ator = (M) => porId(M.papeis.batedor) || D().ativa();
  const temFerr = () => !!(F() && F().total(/ferramentas?/i) > 0);
  const bonBat = (M, ferr) => (porId(M.papeis.batedor) ? 2 : 0) + (ferr && temFerr() ? 2 : 0);
  const vias = (M, s) => s.lig.filter((i) => portaDe(M, s.id, i).t !== 'secreta');
  // rola 2d6 + bônus contra a dificuldade e escreve tudo no diário da masmorra
  function teste(M, dc, bonus, rotulo) {
    const r = RPG.dados.lancar('2d6');
    const t = r && r.total ? r.total : d(6) + d(6);
    let ex = ''; let bn = 0;
    if (M.bencao > 0) { bn += 2; M.bencao--; ex += ' [bênção +2]'; }
    if (M.aliado) { bn += 1; ex += ' [guia +1]'; }
    const b = bonus + bn + (escuro(M) ? -2 : 0);
    const total = t + b;
    const ok = total >= dc;
    const txt = `🎲 ${rotulo}: 2d6 = ${t}${b ? (b > 0 ? ' +' : ' ') + b : ''} = ${total} (precisa de ${dc}) → ${ok ? 'deu certo' : 'falhou'}${ex}${escuro(M) ? ' [no escuro −2]' : ''}`;
    M.log.unshift(txt);
    ultimoTeste = { ok, t, total, dc, rot: rotulo, b };
    return { ok, t, total, dc, txt };
  }
  function alvoForm(M, so) {
    const m = membros(); if (!m.length) return null;
    const peso = { van: 3, meio: 2, reta: 1 };
    const l = (so ? m.filter((f) => M.form[f.id] === so) : []);
    const base = l.length ? l : m;
    const ws = base.map((f) => (l.length ? 1 : peso[M.form[f.id] || 'meio']));
    let x = Math.random() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < base.length; i++) { x -= ws[i]; if (x <= 0) return base[i]; }
    return base[0];
  }
  function danoArmad(M, metade) {
    const alvo = alvoForm(M), base = dfA(M) + d(2), n = metade ? Math.ceil(base / 2) : base;
    if (alvo) ferir(alvo, n);
    return `${alvo ? alvo.nome : 'Alguém'} sofre −${n} de vida`;
  }

  // ---------- butim (o ouro só vira do grupo quando sai da masmorra) ----------
  const capac = () => 12 * Math.max(1, membros().length);
  const pesoButim = (M) => Math.ceil((M.butim || 0) / 25);
  const pesado = (M) => pesoButim(M) > capac();
  function ganhar(M, o, titulo) { M.butim += o; return `💰 +${o} de ouro no butim`; }

  // ---------- salas ----------
  function resolver(M, s) {
    const f = D().ativa(), df = dfA(M);
    const A = RPG.eventos.aplicar;
    const nota = (t) => { s.txt = t; M.log.unshift(`${s.nome}: ${t}`); D().registrar('🗝️ ' + s.nome + ': ' + t); };
    const r2 = () => { const a = d(6), b = d(6); return { a, b, t: a + b }; };
    if (s.tipo === 'vazia' || s.tipo === 'entrada') { nota(pick(VAZIAS)); }
    else if (s.tipo === 'monstro' || s.tipo === 'chefe') {
      const cr = pool(M), chefe = s.tipo === 'chefe';
      if (cr.length) {
        const e = chefe ? chefeDe(M) : pick(cr);
        const q = chefe ? 1 : d(1 + Math.ceil(df / 2));
        if (chefe) {
          chamar(M, e, q, s.nome);
          nota(`O guardião da masmorra! ${q}× ${e.nome} foi para a Batalha.`);
          subirAmeaca(M, 1, 'combate');
          M.irBatalha = true;
        } else {
          s.pend = 'monstro'; s.ref = e.id; s.qtd = q;
          nota(`${q}× ${e.nome} ${q > 1 ? 'estão' : 'está'} nesta sala e ainda não ${q > 1 ? 'viram' : 'viu'} o grupo. Atacar, esgueirar-se ou recuar?`);
        }
      } else nota(`${chefe ? 'O guardião da masmorra surge!' : 'Criaturas hostis!'} (Crie criaturas na Wiki e elas virão automaticamente para a Batalha.)`);
      if (chefe) { const o = (50 + d(6) * 10) * df; ganhar(M, o); s.txt += ` Tesouro do chefe: ${o} de ouro (no butim).`; regraChefe(M); }
    } else if (s.tipo === 'tesouro') {
      const mald = Math.random() < 0.15, o = d(6) * 10 * df * (mald ? 2 : 1);
      ganhar(M, o);
      if (mald) { M.maldicao = Math.min(5, M.maldicao + 1); nota(`Um baú com uma relíquia AMALDIÇOADA! ${o} de ouro no butim, mas a Ameaça agora sobe mais rápido. (Um Altar de sangue pode purificar.)`); }
      else nota(`Um baú! ${o} de ouro no butim.`);
    } else if (s.tipo === 'armadilha') {
      if (escuro(M)) { s.armad = 'disparada'; nota(`${pick(ARMADILHAS)} No escuro não deu para perceber: ${danoArmad(M)}.`); }
      else {
        const r = teste(M, 5 + df, bonBat(M, false), 'Perceber a armadilha');
        if (r.ok) { s.armad = 'vista'; s.pend = 'armadilha'; nota(`${pick(ARMADILHAS)} O grupo percebeu a tempo! Desarmar, contornar ou atravessar?`); }
        else { s.armad = 'disparada'; nota(`${pick(ARMADILHAS)} Ninguém percebeu: ${danoArmad(M)}.`); }
      }
    } else if (s.tipo === 'enigma') {
      const r = r2(), dc = 6 + Math.floor(df / 2);
      if (r.t >= dc) { const o = (20 + d(4) * 10) * df; ganhar(M, o); nota(`${pick(ENIGMAS)} O grupo decifrou! +${o} de ouro no butim [2d6 ${r.a}+${r.b} = ${r.t}, precisava de ${dc}].`); }
      else { nota(`${pick(ENIGMAS)} Ninguém soube a resposta; a porta se abre assim mesmo, mas o esforço faz barulho [2d6 ${r.a}+${r.b} = ${r.t}, precisava de ${dc}].`); subirAmeaca(M, 1, 'enigma errado'); }
    } else if (s.tipo === 'descanso') {
      nota('Uma sala segura, com uma fonte e um canto seco. Dá para descansar aqui (botão ao lado).');
    } else if (s.tipo === 'escada') {
      nota(s.sobe ? 'A escada sobe de volta.' : 'A escada desce.');
    } else if (ESPECIAIS.includes(s.tipo)) {
      if (s.tipo === 'eco') subirAmeaca(M, 2, 'o eco devolve cada passo');
      if (s.tipo !== 'mercador') s.pend = 'especial';
      nota(DESC_ESP[s.tipo]);
    } else if (s.tipo === 'deposito') {
      devolver(M, s);
    }
    s.feita = true;
  }
  function entrar(M, s, salvar) {
    if (M.atual !== s.id) M.ant = M.atual;
    M.atual = s.id; M.andar = s.a || M.andar;
    const primeira = !s.vista;
    s.vista = true;
    const eraEscuro = escuro(M);
    passar(M, 10);
    if (pesado(M)) { passar(M, 10); M.log.unshift('🎒 O peso do butim atrasa o grupo (+10 min).'); }
    if (eraEscuro) subirAmeaca(M, 1, 'andando no escuro');
    if (primeira && s.chave) { s.chave = false; M.chaves = Math.min(20, M.chaves + 1); M.log.unshift('🗝️ O grupo achou uma chave!'); D().registrar('🗝️ O grupo achou uma chave em ' + s.nome + '.'); }
    if (primeira && !s.feita) resolver(M, s);
    else if (s.tipo === 'deposito' && M.conf.length) devolver(M, s);
    salvar();
    if (M.irBatalha) { M.irBatalha = false; aBatalha(); return true; }
    return false;
  }



  const DESC_ESP = {
    altar: 'Um altar manchado de sangue seco. Ele aceita sangue (vida) ou ouro do butim em troca de proteção.',
    biblioteca: 'Estantes tombadas e livros roídos. Talvez haja um mapa do lugar entre eles.',
    forja: 'Uma forja antiga ainda quente. Dá para acender uma luz de graça.',
    prisioneiro: 'Um prisioneiro acorrentado pede ajuda. Ele conhece estes corredores.',
    mercador: 'Um mercador encapuzado vende o que o grupo precisa, por ouro do bolso.',
    eco: 'Uma câmara redonda onde cada passo ecoa e sobe a Ameaça. Quem escuta com calma entende a planta do andar.',
    poco: 'Um poço fundo, de água escura. Dá para beber ou pular (atalho para o andar de baixo).',
    cofre: 'Um cofre de ferro, cheio de ouro, com uma fechadura pesada.',
  };
  function regraChefe(M) {
    const r = REGRAS[M.tema] || REGRAS.cripta, cr = pool(M);
    M.log.unshift(`👑 Regra do chefe — ${r[0]}: ${r[1]}`);
    if (M.tema === 'cripta' && cr.length) { chamar(M, pick(cr), 2, 'Servos do guardião'); }
    else if (M.tema === 'caverna') { M.luz.min = 0; }
    else if (M.tema === 'ruina') { M.log.unshift(`🪤 ${danoArmad(M)}.`); }
    else if (M.tema === 'esgoto') { membros().forEach((f) => ferir(f, 1)); }
    else if (M.tema === 'laboratorio') { subirAmeaca(M, 3, 'alarme do laboratório'); }
  }
  // botões de cada sala especial: [texto, função, desabilitado]
  function botoesEsp(M, s) {
    const f = D().ativa(), ouro = f ? Math.floor(Number(f.ouro) || 0) : 0;
    const uso = (t) => { s.uso = true; delete s.pend; M.log.unshift(t); D().registrar('🗝️ ' + s.nome + ': ' + t); };
    const todas = () => M.salas.filter((q) => q.a === M.andar);
    const O = () => RPG.oficios.db();
    if (s.uso) return [];
    switch (s.tipo) {
      case 'altar': return [
        ['🩸 Oferecer sangue (−2 de vida de alguém)', () => { const v = alvoForm(M); if (v) ferir(v, 2); M.bencao = 3; uso(`${v ? v.nome : 'Alguém'} oferece sangue. Bênção: +2 nos próximos 3 testes.`); }],
        ['🪙 Oferecer 50 de butim', () => { M.butim -= 50; M.maldicao = 0; subirAmeaca(M, -3); uso('O altar aceita o ouro: −3 de Ameaça e a maldição some.'); }, M.butim < 50]];
      case 'biblioteca': return [[`📖 Estudar os livros (30 min · ${ch(M, 7, bonBat(M, false))})`, () => { passar(M, 30); const r = teste(M, 7, bonBat(M, false), 'Estudar o mapa'); if (r.ok) { todas().forEach((q) => { q.ouvida = true; }); uso('Um mapa antigo! O tipo de todas as salas deste andar ficou conhecido.'); } }]];
      case 'forja': return [['🔥 Acender a forja (20 min, luz de 2 h)', () => { M.luz = { min: 120, fonte: 'Forja antiga' }; passar(M, 20, true); M.luz.min = 120; uso('A forja acende uma luz de graça (2 h).'); }]];
      case 'prisioneiro': return [[`🔓 Libertar o prisioneiro (10 min · ${ch(M, 5, bonBat(M, true))})`, () => { passar(M, 10); const r = teste(M, 5, bonBat(M, true), 'Soltar as correntes'); if (r.ok) { M.aliado = true; uso('O prisioneiro vira guia do grupo: +1 em todos os testes até o fim da masmorra.'); } else subirAmeaca(M, 1, 'correntes barulhentas'); }]];
      case 'mercador': return [
        [`🔦 Tocha (25 de ouro)`, () => { f.ouro -= 25; RPG.oficios.mexerMat(O(), 'Tocha', 1); M.log.unshift('🛒 Comprou uma tocha.'); }, ouro < 25],
        [`🕯️ Vela (10 de ouro)`, () => { f.ouro -= 10; RPG.oficios.mexerMat(O(), 'Vela', 1); M.log.unshift('🛒 Comprou uma vela.'); }, ouro < 10],
        [`🗝️ Chave (40 de ouro)`, () => { f.ouro -= 40; M.chaves = Math.min(20, M.chaves + 1); M.log.unshift('🛒 Comprou uma chave.'); }, ouro < 40]];
      case 'eco': return [['👂 Ouvir os ecos (10 min)', () => { passar(M, 10, true); todas().forEach((q) => { q.ouvida = true; }); uso('Os ecos desenham a planta: o tipo das salas deste andar ficou conhecido.'); }]];
      case 'poco': return [
        [`💧 Beber (10 min · ${ch(M, 7, 0)})`, () => { passar(M, 10); const r = teste(M, 7, 0, 'Beber do poço'); if (r.ok) membros().forEach((p) => { const b = (p.blocos || []).find((x) => x.auto === 'vida'); if (b && b.total) b.marcados = Math.min(b.total, (b.marcados || 0) + 3); }); else if (r.total <= 4) membros().forEach((p) => ferir(p, 1)); uso(r.ok ? 'Água limpa: +3 de vida para todos.' : r.total <= 4 ? 'Água podre: −1 de vida para todos.' : 'Só água parada.'); }],
        ['🪂 Pular no poço (desce 1 andar, −dano)', () => { uso(`O grupo pulou no poço: ${danoArmad(M, true)}.`); descerPara(M, M.andar + 1, 'poco'); }, M.andar >= M.andares]];
      case 'cofre': return [
        [temFerr() ? `🔧 Arrombar o cofre (25 min · ${ch(M, 7 + dfA(M), bonBat(M, true))})` : '🔧 Arrombar (precisa de Ferramentas)', () => { passar(M, 25); const r = teste(M, 7 + dfA(M), bonBat(M, true), 'Arrombar o cofre'); if (r.ok) { const o = 150 * dfA(M); ganhar(M, o); uso(`O cofre abriu! +${o} de ouro no butim.`); } else subirAmeaca(M, 1, 'ferros rangendo'); }, !temFerr()],
        [`💪 Forçar o cofre (10 min · ${ch(M, 9 + dfA(M), 0)} · muito barulho)`, () => { passar(M, 10); const r = teste(M, 9 + dfA(M), 0, 'Forçar o cofre'); if (r.ok) { const o = 150 * dfA(M); ganhar(M, o); uso(`O cofre cedeu! +${o} de ouro no butim.`); } else subirAmeaca(M, 2, 'pancadas no cofre'); }]];
    }
    return [];
  }
  // muda de andar: coloca o grupo na escada de cima (ou de baixo) do destino
  function descerPara(M, novo, como) {
    const subindo = novo < M.andar;
    const alvo = M.salas.find((q) => q.a === novo && (subindo ? q.desce : q.sobe)) || M.salas.find((q) => q.a === novo);
    if (!alvo) return;
    verAndar = 0; M.ant = M.atual; M.andar = novo; M.atual = alvo.id; alvo.vista = true;
    M.log.unshift(subindo ? `🪜 O grupo sobe ao andar ${novo}.` : como === 'poco' ? `🕳️ O grupo cai no andar ${novo}.` : `🪜 O grupo desce ao andar ${novo}: mais perigo e mais ouro.`);
    D().registrar(`🗝️ O grupo ${subindo ? 'sobe' : 'desce'} ao andar ${novo} da masmorra ${M.nome}.`);
  }

  // ---------- ações da sala (parte 2) ----------
  const A2 = () => RPG.eventos.aplicar;
  function escutar(M, a) {
    passar(M, 10);
    const r = teste(M, 6 + Math.floor(dfA(M) / 2), bonBat(M, false), 'Escutar');
    if (r.ok) {
      const viz = vias(M, a).map((i) => sala(M, i)).filter(Boolean);
      viz.forEach((q) => { q.ouvida = true; });
      M.log.unshift('🔊 Ouviu: ' + (viz.map((q) => TIPOS[q.tipo][0] + ' ' + TIPOS[q.tipo][1]).join(' · ') || 'silêncio.'));
    } else if (r.total <= 3) subirAmeaca(M, 1, 'barulho ao escutar');
  }
  function procurar(M, a) {
    passar(M, 20);
    const r = teste(M, 6 + dfA(M), bonBat(M, false), 'Procurar');
    if (!r.ok) return;
    const f = D().ativa(); let achou = false;
    if (a.seg === 'tesouro' && !a.segAchado) { const o = (30 + d(6) * 10) * dfA(M); a.segAchado = true; achou = true; ganhar(M, o); const t = `🔍 Um esconderijo! +${o} de ouro no butim.`; M.log.unshift(t); D().registrar('🗝️ ' + a.nome + ': ' + t); }
    for (const i of a.lig) if (portaDe(M, a.id, i).t === 'secreta') { M.portas[pk(a.id, i)] = { t: 'aberta' }; achou = true; M.log.unshift('🔍 Uma porta secreta se revelou!'); }
    if (!achou) M.log.unshift('🔍 Nada de especial por aqui.');
  }
  function resolverPend(M, s, acao) {
    const df = dfA(M);
    if (s.pend === 'monstro') {
      const ent = criaturas().find((e) => e.id === s.ref);
      const atacar = (extra) => { if (ent) chamar(M, ent, s.qtd || 1, s.nome); subirAmeaca(M, 1, 'combate'); s.pend = ''; delete s.pend; M.irBatalha = true; if (extra) M.log.unshift(extra); };
      if (acao === 'atacar') { M.log.unshift('⚔️ O grupo ataca primeiro!'); atacar(); }
      else if (acao === 'esgueirar') {
        passar(M, 10);
        const r = teste(M, 6 + df, bonBat(M, false), 'Esgueirar-se');
        if (r.ok) { s.evitada = true; delete s.pend; M.log.unshift(`🥷 O grupo passou sem ser visto por ${ent ? ent.nome : 'eles'}.`); }
        else { const v = alvoForm(M, 'van'); if (v) ferir(v, 1); atacar(`🥷 Foram vistos! Emboscada: ${v ? v.nome : 'alguém'} sofre −1 de vida.`); }
      }
    } else if (s.pend === 'armadilha') {
      if (acao === 'desarmar') {
        passar(M, 15);
        const r = teste(M, 6 + df, bonBat(M, true) + 0, 'Desarmar');
        if (r.ok) {
          s.armad = 'desarmada'; delete s.pend;
          let t = '🔧 Armadilha desarmada.';
          if (r.total >= r.dc + 3 && RPG.carpintaria && RPG.carpintaria.entregar) { const rec = RPG.carpintaria.RECEITAS.find((x) => x.id === 'espinhos'), f = ator(M); if (rec && f) { RPG.carpintaria.entregar(rec, 1, f); t += ' Ainda deu para levar a Armadilha de espinhos!'; } }
          M.log.unshift(t); D().registrar('🗝️ ' + s.nome + ': ' + t);
        } else { s.armad = 'disparada'; delete s.pend; M.log.unshift(`💥 Falhou e disparou! ${danoArmad(M)}.`); }
      } else if (acao === 'contornar') {
        passar(M, 15);
        const r = teste(M, 6 + df, bonBat(M, false), 'Contornar');
        delete s.pend; s.armad = r.ok ? 'desarmada' : 'disparada';
        M.log.unshift(r.ok ? '🥾 O grupo contornou a armadilha.' : `🥾 Escorregaram e a armadilha pegou de raspão: ${danoArmad(M, true)}.`);
      } else if (acao === 'atravessar') {
        passar(M, 5); delete s.pend; s.armad = 'disparada';
        M.log.unshift(`💥 O grupo atravessou correndo: ${danoArmad(M)}.`);
      }
    }
  }
  // porta trancada ou emperrada: janela com as formas de passar
  function janelaPorta(M, a, b, salvar, depois) {
    const k = pk(a.id, b.id), p = M.portas[k] || {};
    const res = h('p', { class: 'md-res' }, '');
    const corpo = h('div', { class: 'md-porta-corpo' });
    const fechar = () => { const f = corpo.closest('.modal-fundo'); if (f) f.remove(); };
    const abrir = (t) => { M.portas[k] = { t: 'aberta' }; M.log.unshift(t); D().registrar('🗝️ ' + t); salvar(); fechar(); entrar(M, b, salvar); depois(); };
    const tenta = (min, dc, bon, rot, ruido) => {
      passar(M, min);
      const r = teste(M, dc, bon, rot);
      if (r.ok) { if (ruido) subirAmeaca(M, 1, 'barulho na porta'); abrir(`A porta cedeu (${rot.toLowerCase()}).`); return; }
      subirAmeaca(M, ruido ? 1 : (r.total <= 3 ? 2 : 1), 'barulho na porta');
      res.textContent = r.txt; salvar();
      if (M.irBatalha) { M.irBatalha = false; fechar(); aBatalha(); }
    };
    const btn = (txt, fn, desab) => h('button', { type: 'button', class: 'btn pequeno', disabled: !!desab, onClick: fn }, txt);
    const bs = [];
    if (p.t === 'trancada') {
      bs.push(btn(`🗝️ Usar chave (${M.chaves})`, () => { M.chaves--; abrir('Uma chave abriu a porta.'); }, M.chaves <= 0));
      bs.push(btn(`🔧 Arrombar (20 min · ${ch(M, 6 + dfA(M), bonBat(M, true))})`, () => tenta(20, 6 + dfA(M), bonBat(M, true), 'Arrombar', false)));
      bs.push(btn(`💪 Forçar (10 min · ${ch(M, 8 + dfA(M), 0)} · faz barulho)`, () => tenta(10, 8 + dfA(M), 0, 'Forçar', true)));
    } else bs.push(btn(`💪 Forçar (10 min · ${ch(M, 5 + dfA(M), 0)} · faz barulho)`, () => tenta(10, 5 + dfA(M), 0, 'Forçar', true)));
    add(corpo, h('p', {}, p.t === 'trancada' ? '🔒 A porta está trancada. Chave, ferramentas ou força bruta (que faz barulho).' : '⚠️ A porta está emperrada. Só força bruta, e isso faz barulho.'), h('p', { class: 'dica' }, `Ferramentas ${temFerr() ? 'no grupo: +2 para arrombar.' : 'não encontradas (ajudam a arrombar).'}`), h('div', { class: 'md-acoes' }, ...bs), res);
    RPG.modal({ titulo: '🚪 ' + (p.t === 'trancada' ? 'Porta trancada' : 'Porta emperrada'), corpo, botoes: [{ texto: 'Fechar' }] });
  }

  // ---------- Desfecho: o grupo caiu ----------
  const blocosEq = (f) => f.blocos.filter((b) => (b.tipo === 'lista' || b.tipo === 'ataques') && !b.deRaca);
  function limparBatalha() { const bt = camp().batalha; bt.inimigos = []; bt.selIni = ''; bt.emCombate = false; bt.caidos = {}; bt.rodada = 0; bt.masmorra = false; }
  function levantar(f) { const v = (f.blocos || []).find((b) => b.auto === 'vida'); if (v) v.marcados = 1; if (RPG.blocos.recalcularVida) RPG.blocos.recalcularVida(f); }
  function confiscar(M) {
    M.conf = [];
    for (const f of camp().grupo) {
      const c = { fid: f.id, ouro: Math.max(0, Math.floor(Number(f.ouro) || 0)), blocos: [] };
      for (const b of blocosEq(f)) if ((b.itens || []).length) { c.blocos.push({ bid: b.id, itens: b.itens }); b.itens = []; }
      f.ouro = 0; M.conf.push(c);
    }
    // o Depósito dos guardas: sala que já existia vira depósito; senão, a mais distante que não seja o chefe
    let dep = M.salas.find((s) => s.tipo === 'deposito');
    if (!dep) { const cand = M.salas.filter((s) => s.a === 1 && ['vazia', 'monstro', 'tesouro', 'armadilha', 'enigma', 'descanso'].includes(s.tipo)); dep = cand[cand.length - 1] || M.salas[M.salas.length - 1]; if (dep && dep.tipo !== 'entrada') { dep.tipo = 'deposito'; dep.nome = 'Depósito dos guardas'; dep.feita = false; dep.vista = false; } }
    return dep;
  }
  function devolver(M, s) {
    if (!M.conf.length) { s.txt = 'Prateleiras vazias: o que era do grupo já foi recuperado.'; return; }
    let n = 0, ouro = 0;
    for (const c of M.conf) {
      const f = (camp().grupo || []).find((x) => x.id === c.fid); if (!f) continue;
      ouro += c.ouro; f.ouro = (Number(f.ouro) || 0) + c.ouro;
      for (const bl of c.blocos) { const b = f.blocos.find((x) => x.id === bl.bid); if (b) { b.itens = [...(b.itens || []), ...bl.itens]; n += bl.itens.length; } }
    }
    M.conf = [];
    s.txt = `O grupo recupera tudo o que os guardas confiscaram: ${n} item(ns) e ${ouro} de ouro.`;
    M.log.unshift(`${s.nome}: ${s.txt}`); D().registrar('🗝️ ' + s.txt);
  }
  function aoDerrota() {
    const M = db(); if (!M.ativa) return;
    const dr = RPG.dados.lancar('2d6'), roll = dr ? dr.total : d(6) + d(6);
    const modA = M.ameaca >= 7 ? -2 : M.ameaca >= 4 ? -1 : 0, modD = dfA(M) >= 4 ? -1 : dfA(M) <= 1 ? 1 : 0;
    const tot = roll + modA + modD, morte = RPG.jogo && RPG.jogo.ativo && RPG.jogo.ativo();
    const res = tot >= 8 ? 'resgate' : tot >= 5 ? 'captura' : morte ? 'morte' : 'captura';
    const quem = (camp().grupo || []).map((f) => f.nome).join(', ');
    const aplicar = () => {
      limparBatalha();
      if (res === 'resgate') {
        const f = D().ativa(); const tot2 = (camp().grupo || []).reduce((a, p) => a + (Math.floor(Number(p.ouro) || 0)), 0);
        const custo = Math.floor(tot2 * 0.25);
        let falta = custo; for (const p of camp().grupo) { const t = Math.min(falta, Math.floor(Number(p.ouro) || 0)); if (t > 0) { p.ouro -= t; falta -= t; } }
        camp().grupo.forEach(levantar);
        D().registrar(`🗝️ Resgatados da masmorra ${M.nome}: ${quem} acordam do lado de fora com 1 de Vida. Resgate pago: ${custo} ${RPG.moeda().nl}.`);
        camp().masmorra = normalizar(null);
      } else if (res === 'captura') {
        const dep = confiscar(M);
        camp().grupo.forEach(levantar);
        M.andar = 1; M.butim = 0; M.atual = M.salas[0].id; M.luz = { min: 0, fonte: '' }; M.ameaca = Math.max(M.ameaca, 5); M.acum = 0;
        M.log.unshift(`⛓️ Capturados! Itens e ouro foram para ${dep ? dep.nome : 'o depósito'}. Recuperem tudo e fujam.`);
        D().registrar(`🗝️ ${quem} foram capturados na masmorra ${M.nome}: itens e ouro confiscados (Depósito dos guardas).`);
      } else {
        D().registrar(`🗝️ ${quem} morreram na masmorra ${M.nome}.`);
        camp().masmorra = normalizar(null);
        RPG.jogo.aoDerrota();
      }
      if (RPG.app && RPG.app.mudou) RPG.app.mudou();
      if (res !== 'morte' && RPG.irPara) RPG.irPara('masmorra');
    };
    const txt = { resgate: `🚑 RESGATADOS. Alguém da cidade encontrou o grupo e o arrastou para fora. Os resgatadores cobraram 25% do ouro. Todos acordam com 1 de Vida.`, captura: `⛓️ CAPTURADOS. Os guardas da masmorra arrastam o grupo para uma cela. Itens e ouro foram confiscados e estão no Depósito dos guardas. Todos têm 1 de Vida: recuperem as coisas e fujam.`, morte: `💀 MORTOS. Ninguém viu o grupo cair. (Modo de jogo: a morte vale.)` }[res];
    RPG.modal({ titulo: '🗝️ Todos caíram…', corpo: h('div', { class: 'local-dialogo' }, h('p', { class: 'alq-dado' }, `🎲 2d6 = ${roll}${modA ? ` ${modA} (Ameaça ${M.ameaca})` : ''}${modD ? ` ${modD > 0 ? '+' : ''}${modD} (dificuldade ${DIFS[M.dif][0]})` : ''} = ${tot}. (8+ resgate · 5–7 captura · 4 ou menos ${morte ? 'morte' : 'captura, pois o Modo de jogo está desligado'})`), h('p', {}, txt)), botoes: [{ texto: 'Continuar', tipo: 'primario', onClick: aplicar }] });
  }

  // ---------- entrada ilustrada ----------
  function entrada(ponto, ctx, volta) {
    const corpo = h('div', { class: 'cl-cena md-cena-entrada' + (ponto.imagem ? '' : ' sem-img'), style: ponto.imagem ? urlCss(ponto.imagem) : '' });
    const M = db(), df = dif(ponto.masmorraDif), tema = TEMAS[ponto.masmorraTema] ? ponto.masmorraTema : 'cripta';
    const mesma = M.ativa && M.pontoId === ponto.id, outra = M.ativa && !mesma;
    const tira = () => { const m = corpo.closest('.modal-fundo'); if (m) m.remove(); };
    const fs = fontes(), temLuz = fs.some((f) => f.qtd > 0);
    const cartaLuz = h('div', { class: 'md-luzes' }, ...fs.map((f) => h('div', { class: 'md-luz-item' + (f.qtd ? '' : ' zero') }, h('span', { class: 'md-luz-ic', 'aria-hidden': 'true' }, f.k === 'lampiao' ? '🏮' : f.k === 'tocha' ? '🔥' : '🕯️'), h('strong', {}, f.nome), h('small', {}, `${f.qtd} · ${dur(f.min)}${f.gasta ? '' : ' (não gasta)'}`))));
    const descer = () => {
      const ir = () => { tira(); gerar({ nome: ponto.nome, tema, dif: df, criaturas: (ponto.masmorraCriaturas || []).filter(Boolean), chefe: ponto.masmorraChefe || '', pontoId: ponto.id, pontoNome: ponto.nome || '' }); if (RPG.app && RPG.app.mudou) RPG.app.mudou(); RPG.irPara('masmorra'); };
      if (!temLuz) RPG.modal({ titulo: '🌑 Sem luz', corpo: h('p', {}, 'O grupo não tem tocha, vela nem lampião. No escuro as armadilhas pegam de surpresa e a Ameaça sobe a cada passo. Descer assim mesmo?'), botoes: [{ texto: 'Voltar' }, { texto: 'Descer no escuro', tipo: 'primario', onClick: ir }] });
      else ir();
    };
    add(corpo, h('div', { class: 'cl-topo' }, h('h2', { class: 'cl-nome' }, ponto.nome || 'Masmorra'), h('span', { class: 'cl-rank md-dif', style: `color:${DIFS[df][1]}` }, `${'★'.repeat(df)}${'☆'.repeat(5 - df)} ${DIFS[df][0]}`)),
      h('p', { class: 'md-sub' }, `${TEMAS[tema].nome} · quanto mais tempo e barulho, mais a Ameaça sobe. Levem luz.`),
      h('div', { class: 'md-painel' }, h('strong', {}, '🔥 Luz do grupo'), cartaLuz, !temLuz ? h('p', { class: 'cl-trava' }, 'Nenhuma fonte de luz no inventário nem nos Materiais.') : null),
      h('div', { class: 'md-painel' }, h('strong', {}, '☠️ Ameaça'), h('small', {}, 'Sobe com o tempo, os combates e o barulho. Em 4 vem uma ronda, em 7 uma ronda reforçada e em 10 o chefe sai atrás do grupo.')),
      outra ? h('p', { class: 'cl-trava' }, `O grupo já está em outra masmorra (${M.nome}).`) : null,
      h('div', { class: 'md-botoes' }, mesma ? h('button', { type: 'button', class: 'btn primario', onClick: () => { tira(); RPG.irPara('masmorra'); } }, '🗝️ Continuar a descida') : h('button', { type: 'button', class: 'btn primario', disabled: outra, onClick: descer }, '🪜 Descer')));
    RPG.modal({ titulo: '🗝️ Masmorra', corpo, botoes: [{ texto: '‹ Voltar', onClick: volta }], classe: 'coliseu-modal' });
  }
  const add = (el, ...c) => el.append(...c.filter((x) => x !== null && x !== undefined && x !== false));

  // ---------- tela da masmorra ativa ----------
  function render(container, c0, o) {
    const salvar = () => o.mudou();
    const redesenhar = () => render(container, c0, o);
    const M = db();
    if (!M.ativa) {
      const n = h('input', { type: 'number', min: 5, max: 20, value: 10, class: 'we-peso', 'aria-label': 'Número de salas' });
      const t = h('select', { class: 'sel' }, ...Object.entries(TEMAS).map(([k, v]) => h('option', { value: k }, v.nome)));
      const dd = h('select', { class: 'sel', 'aria-label': 'Dificuldade' }, ...Object.entries(DIFS).map(([k, v]) => h('option', { value: k, selected: k === '2' }, `${'★'.repeat(+k)} ${v[0]}`)));
      container.replaceChildren(h('div', { class: 'or-pagina' }, h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, '🗝️ Masmorra')),
        h('section', { class: 'or-card' }, h('p', { class: 'dica' }, 'As masmorras de verdade ficam nos locais da cidade ou do mapa que você marcar na Wiki como "masmorra" (com imagem, dificuldade e criaturas). Aqui você também pode gerar uma masmorra rápida, só para jogar agora. Leve tocha, vela ou lampião: a luz acaba e a Ameaça sobe com o tempo.'),
          h('div', { class: 'or-linha' }, h('label', {}, 'Tema ', t), h('label', {}, 'Dificuldade ', dd), h('label', {}, 'Salas ', n), h('button', { type: 'button', class: 'btn primario', onClick: () => { gerar({ n: lim(+n.value || 10, 5, 20), tema: t.value, dif: +dd.value }); salvar(); redesenhar(); } }, '🎲 Gerar masmorra rápida')))));
      return;
    }
    const atual = sala(M, M.atual);
    const nada = escuro(M);
    const va = verAndar && verAndar !== M.andar && M.salas.some((q) => q.a === verAndar && q.vista) ? verAndar : M.andar;
    const outro = va !== M.andar;
    const visiveis = new Set();
    for (const q of M.salas) if (q.vista && q.a === va) { visiveis.add(q.id); vias(M, q).forEach((k) => visiveis.add(k)); }
    const lista = M.salas.filter((q) => visiveis.has(q.id) && q.a === va);
    const xs = lista.map((q) => q.x), ys = lista.map((q) => q.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0 + 1;
    const vizinhas = new Set(outro ? [] : vias(M, atual));
    const cell = (q) => {
      const v = q.vista, ehAtual = q.id === M.atual && !outro;
      const portas = DIR.map(([dx, dy], k) => { const o2 = M.salas.find((z) => z.a === q.a && z.x === q.x + dx && z.y === q.y + dy); if (!(o2 && q.lig.includes(o2.id) && portaDe(M, q.id, o2.id).t !== 'secreta' && (v || o2.vista))) return null; return h('i', { class: 'md-porta md-p' + k + ' md-t-' + (portaDe(M, q.id, o2.id).t || 'normal') }); }).filter(Boolean);
      const pt = vizinhas.has(q.id) && !ehAtual ? portaDe(M, M.atual, q.id).t : '';
      const dica = v || q.ouvida || (M.papeis.mapa && vizinhas.has(q.id));
      return h('button', { type: 'button', class: 'md-sala md-' + (v ? q.tipo : 'oculta') + (ehAtual ? ' atual' : '') + (vizinhas.has(q.id) && !ehAtual ? ' alcance' : ''), style: `grid-column:${q.x - x0 + 1};grid-row:${q.y - y0 + 1}`, disabled: !(vizinhas.has(q.id) || ehAtual), title: v ? q.nome : dica ? 'Sala ' + TIPOS[q.tipo][1].toLowerCase() + ' (ouvida)' : 'Sala desconhecida', 'aria-label': v ? q.nome + (ehAtual ? ' (aqui)' : '') : 'Sala desconhecida',
        onClick: () => { if (ehAtual) return; if (pt === 'trancada' || pt === 'emperrada') { janelaPorta(M, atual, q, salvar, () => { if (container.isConnected) redesenhar(); }); return; } entrar(M, q, salvar); if (container.isConnected) redesenhar(); } },
        h('span', { class: 'md-ic' }, ehAtual ? '🧍' : v ? TIPOS[q.tipo][0] : dica ? TIPOS[q.tipo][0] + '?' : '❔'), h('small', {}, v ? q.nome : '???'),
        pt === 'trancada' ? h('i', { class: 'md-chv', title: 'Porta trancada' }, '🔒') : pt === 'emperrada' ? h('i', { class: 'md-chv', title: 'Porta emperrada' }, '⚠️') : null,
        ...portas);
    };
    const exploradas = M.salas.filter((q) => q.vista).length;
    const chefe = M.salas.find((q) => q.tipo === 'chefe'); const regra = REGRAS[M.tema] || REGRAS.cripta;
    const descObs = atual.tipo === 'descanso' && !atual.descansou;
    const fs = fontes();
    const semFontes = fs.every((f) => f.qtd <= 0);
    const pips = Array.from({ length: 10 }, (_, k) => h('i', { class: 'md-pip' + (k < M.ameaca ? ' on' : '') + ([3, 6, 9].includes(k) ? ' marco' : '') }));
    const POS = { van: '🛡️', meio: '⚔️', reta: '🏹' };
    const selForm = (f) => h('select', { class: 'sel', 'aria-label': 'Posição de ' + f.nome, onChange: (e) => { M.form[f.id] = e.target.value; salvar(); } }, ...[['van', '🛡️ Vanguarda'], ['meio', '⚔️ Meio'], ['reta', '🏹 Retaguarda']].map(([k, t]) => h('option', { value: k, selected: (M.form[f.id] || 'meio') === k }, t)));
    const selPapel = (chave, rot) => h('label', { class: 'md-papel' }, rot + ' ', h('select', { class: 'sel', onChange: (e) => { M.papeis[chave] = e.target.value; salvar(); } }, h('option', { value: '' }, '— ninguém —'), ...membros().map((f) => h('option', { value: f.id, selected: M.papeis[chave] === f.id }, f.nome))));
    const nomeDe = (id) => { const f = porId(id); return f ? f.nome : ''; };
    const resumoForm = membros().map((f) => `${f.nome} ${POS[M.form[f.id] || 'meio']}`).join(' · ') + [['batedor', '🥷'], ['luz', '🔥'], ['mapa', '🗺️']].filter(([k]) => nomeDe(M.papeis[k])).map(([k, e]) => ` · ${e} ${nomeDe(M.papeis[k])}`).join('');
    const formacao = membros().length ? h('details', { class: 'or-card md-form md-o4', open: formAberta },
      h('summary', { onClick: () => { formAberta = !formAberta; } }, h('strong', {}, '🛡️ Formação do grupo'), h('small', { class: 'md-resumo' }, resumoForm)),
      h('p', { class: 'dica' }, 'A vanguarda leva mais golpes e armadilhas; a retaguarda leva menos. Os papéis dão bônus.'),
      ...membros().map((f) => h('div', { class: 'md-membro' }, h('strong', {}, f.nome), selForm(f))),
      selPapel('batedor', '🥷 Batedor (+2 em escutar, procurar, esgueirar…)'), selPapel('luz', '🔥 Carregador de Luz (+25% de luz ao acender)'), selPapel('mapa', '🗺️ Mapeador (vê o tipo das salas vizinhas)')) : null;
    const luzPct = M.luz.min > 0 ? Math.min(100, (M.luz.min / 360) * 100) : 0;
    const luzNivel = nada ? 'zero' : M.luz.min < 60 ? 'baixa' : 'ok';
    const acaoBtn = (txt, fn, desab) => h('button', { type: 'button', class: 'btn pequeno', disabled: !!desab || outro, onClick: () => { fn(); salvar(); if (M.irBatalha) { M.irBatalha = false; aBatalha(); } else if (container.isConnected) redesenhar(); } }, txt);
    // ações agrupadas
    const gSala = [], gExp = [], gDesc = [], gSaida = [];
    if (atual.pend === 'monstro') {
      const e = criaturas().find((x) => x.id === atual.ref);
      gSala.push(acaoBtn(`⚔️ Atacar ${atual.qtd || 1}× ${e ? e.nome : 'eles'}`, () => resolverPend(M, atual, 'atacar')));
      gSala.push(acaoBtn(`🥷 Esgueirar-se (10 min · ${ch(M, 6 + dfA(M), bonBat(M, false))})`, () => resolverPend(M, atual, 'esgueirar')));
      if (M.ant && M.ant !== atual.id) gSala.push(acaoBtn('↩️ Recuar (10 min)', () => { passar(M, 10); M.atual = M.ant; M.log.unshift('↩️ O grupo recuou em silêncio.'); }));
    }
    if (atual.pend === 'armadilha') {
      gSala.push(acaoBtn(temFerr() ? `🔧 Desarmar (15 min · ${ch(M, 6 + dfA(M), bonBat(M, true))})` : '🔧 Desarmar (precisa de Ferramentas)', () => resolverPend(M, atual, 'desarmar'), !temFerr()));
      gSala.push(acaoBtn(`🥾 Contornar (15 min · ${ch(M, 6 + dfA(M), bonBat(M, false))})`, () => resolverPend(M, atual, 'contornar')));
      gSala.push(acaoBtn('💥 Atravessar correndo (5 min · leva o dano)', () => resolverPend(M, atual, 'atravessar')));
    }
    if (atual.desce && M.andar < M.andares) gSala.push(acaoBtn(`🪜 Descer ao andar ${M.andar + 1}`, () => { passar(M, 10); subirAmeaca(M, 1, 'descendo mais fundo'); descerPara(M, M.andar + 1); }));
    if (atual.sobe && M.andar > 1) gSala.push(acaoBtn(`🪜 Subir ao andar ${M.andar - 1} (${dur(10 * M.andar * (pesado(M) ? 2 : 1))})`, () => { passar(M, 10 * M.andar * (pesado(M) ? 2 : 1)); descerPara(M, M.andar - 1); }));
    if (ESPECIAIS.includes(atual.tipo)) for (const [t, fn, ds] of botoesEsp(M, atual)) gSala.push(acaoBtn(t, fn, ds));
    if (atual.pend !== 'monstro' && atual.pend !== 'armadilha') {
      gExp.push(acaoBtn(`🔊 Escutar (10 min · ${ch(M, 6 + Math.floor(dfA(M) / 2), bonBat(M, false))})`, () => escutar(M, atual)));
      gExp.push(acaoBtn(`🔍 Procurar (20 min · ${ch(M, 6 + dfA(M), bonBat(M, false))})`, () => procurar(M, atual)));
    }
    if (descObs) gDesc.push(acaoBtn('🛏️ Descansar (1 h · +2 vida, −3 Ameaça)', () => { (camp().grupo || []).forEach((q) => { const b = (q.blocos || []).find((x) => x.auto === 'vida'); if (b && b.total) b.marcados = Math.min(b.total, (b.marcados || 0) + 2); }); atual.descansou = true; subirAmeaca(M, -3); passar(M, 60, true); D().registrar('🗝️ O grupo descansou em ' + atual.nome + ' (+2 de vida, −3 de Ameaça).'); }));
    gDesc.push(acaoBtn('🤫 Esperar em silêncio (30 min · −1 Ameaça)', () => { passar(M, 30, true); subirAmeaca(M, -1); M.log.unshift('🤫 O grupo espera em silêncio: −1 de Ameaça.'); }));
    if (nada || M.luz.min < 60) gDesc.push(acaoBtn('🔥 Acender uma luz', () => { if (!acender(M, false)) RPG.toast('Não há tocha, vela nem lampião.'); }, semFontes));
    if (atual.tipo === 'entrada') gSaida.push(h('button', { type: 'button', class: 'btn pequeno', disabled: outro, onClick: async () => { if (await RPG.confirmar(`Sair da masmorra? O que o grupo carrega fica com ele${M.butim ? `, e o butim (${M.butim} de ouro) vira ouro do grupo` : ''}; a masmorra é encerrada.`, 'Sair')) { const fa = D().ativa(); if (M.butim > 0 && fa) RPG.eventos.aplicar({ ouro: M.butim }, 'Butim da masmorra'); D().registrar(`🗝️ O grupo saiu da masmorra ${M.nome} (${dur(M.tempo)} lá dentro)${M.butim ? ` com ${M.butim} de ouro de butim` : ''}.`); camp().masmorra = normalizar(null); salvar(); redesenhar(); } } }, '🚪 Sair da masmorra'));
    const grupo = (tit, l) => (l.length ? h('div', { class: 'md-grupo' }, h('small', { class: 'md-grupo-t' }, tit), h('div', { class: 'md-acoes' }, ...l)) : null);
    const img = imagemDe(M);
    const fundo = img ? `background-image:linear-gradient(rgba(12,9,6,.84),rgba(12,9,6,.92)),url("${String(img).replace(/"/g, '%22')}");background-size:cover;background-position:center;` : '';
    const abas = M.andares > 1 ? h('div', { class: 'md-abas', role: 'tablist', 'aria-label': 'Andares' }, ...Array.from({ length: M.andares }, (_, k) => k + 1).map((f) => { const vis = M.salas.some((q) => q.a === f && q.vista); return h('button', { type: 'button', role: 'tab', class: 'md-aba' + (f === va ? ' on' : '') + (f === M.andar ? ' aqui' : ''), disabled: !vis, 'aria-selected': f === va ? 'true' : 'false', onClick: () => { verAndar = f === M.andar ? 0 : f; redesenhar(); } }, `Andar ${f}${f === M.andar ? ' 🧍' : ''}`); })) : null;
    const dado = ultimoTeste ? h('div', { class: 'md-dado-card ' + (ultimoTeste.ok ? 'ok' : 'falha') }, h('b', { class: 'md-dado-n' }, `🎲 ${ultimoTeste.total}`), h('span', {}, `${ultimoTeste.rot}: 2d6 = ${ultimoTeste.t}${ultimoTeste.b ? (ultimoTeste.b > 0 ? ' +' : ' ') + ultimoTeste.b : ''} contra ${ultimoTeste.dc}`), h('strong', {}, ultimoTeste.ok ? '✔ deu certo' : '✘ falhou')) : null;
    const estrelas = h('span', { class: 'cl-rank md-dif md-estrelas', style: `color:${DIFS[M.dif][1]}`, 'aria-label': `Dificuldade ${DIFS[M.dif][0]}` }, h('span', {}, '★'.repeat(M.dif)), h('span', { class: 'vazia' }, '★'.repeat(5 - M.dif)), ' ' + DIFS[M.dif][0]);
    const chips = [
      h('span', { class: 'md-chip' }, `🗝️ Chaves ${M.chaves}`),
      h('span', { class: 'md-chip' + (pesado(M) ? ' ruim' : '') }, `💰 Butim ${M.butim} · peso ${pesoButim(M)}/${capac()}${pesado(M) ? ' (+10 min por passo)' : ''}`),
      M.maldicao ? h('span', { class: 'md-chip ruim' }, `☠️ Maldição ×${M.maldicao}`) : null,
      M.bencao ? h('span', { class: 'md-chip bom' }, `✨ Bênção ${M.bencao}`) : null,
      M.aliado ? h('span', { class: 'md-chip bom' }, '🧭 Guia +1') : null,
      chefe && chefe.vista ? h('span', { class: 'md-chip ruim', title: regra[1] }, `👑 ${regra[0]}: ${regra[1]}`) : null].filter(Boolean);
    container.replaceChildren(h('div', { class: 'or-pagina md-pagina md-luz-' + luzNivel + (M.ameaca >= 9 ? ' md-perigo' : '') },
      h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, '🗝️ ' + M.nome), estrelas, h('span', { class: 'cl-rank md-dif' }, `Andar ${M.andar}/${M.andares}`), h('span', { class: 'dica' }, `${exploradas}/${M.salas.length} salas · ${dur(M.tempo)} lá dentro`)),
      h('div', { class: 'md-hud2' },
        h('div', { class: 'md-medidor md-forte' + (nada ? ' apagada' : '') }, h('strong', {}, nada ? '🌑 Sem luz' : `🔥 ${M.luz.fonte || 'Luz'}: ${dur(M.luz.min)}`), h('div', { class: 'md-barra-luz' }, h('i', { style: `width:${luzPct}%` })), h('small', {}, fs.map((f) => `${f.nome}s ${f.qtd}`).join(' · '))),
        h('div', { class: 'md-medidor md-forte' }, h('strong', {}, `☠️ Ameaça ${M.ameaca}/10`), h('div', { class: 'md-pips', role: 'img', 'aria-label': `Ameaça ${M.ameaca} de 10` }, ...pips), h('small', {}, 'Ronda em 4 · reforçada em 7 · Despertar em 10'))),
      h('div', { class: 'md-fita' }, ...chips),
      nada && semFontes ? h('p', { class: 'cl-aviso' }, '🌑 O grupo não tem luz (tocha, vela ou lampião). No escuro, cada passo soma Ameaça e os testes têm −2. Saiam e comprem luz, ou arrisquem.') : nada ? h('p', { class: 'cl-aviso' }, '🌑 A luz se apagou. Use "🔥 Acender uma luz" para não somar Ameaça a cada passo.') : null,
      M.conf.length ? h('p', { class: 'cl-aviso' }, '⛓️ Itens e ouro do grupo estão confiscados no Depósito dos guardas. Encontrem a sala e recuperem tudo.') : null,
      h('div', { class: 'or-grade' },
        h('div', { class: 'or-col' },
          h('section', { class: 'or-card md-perg md-o1', style: fundo }, h('div', { class: 'md-topo-mapa' }, h('h3', {}, outro ? `Mapa do andar ${va}` : 'Mapa'), abas),
            M.luz.min > 0 ? h('i', { class: 'md-tocha esq', 'aria-hidden': 'true' }) : null, M.luz.min > 0 ? h('i', { class: 'md-tocha dir', 'aria-hidden': 'true' }) : null,
            h('div', { class: 'md-grade', style: `grid-template-columns:repeat(${W},minmax(104px,1fr));--md-w:${W}` }, ...lista.map(cell)),
            h('small', { class: 'dica' }, outro ? 'Você está vendo outro andar. O grupo está no andar ' + M.andar + '.' : 'Clique numa sala ligada (brilhando) para entrar. Cada passo leva 10 minutos.')),
          h('section', { class: 'or-card md-o3 md-diario' }, h('h3', {}, '📜 Diário da masmorra'), ...(M.log.length ? M.log.slice(0, 12).map((l) => h('div', { class: 'md-linha' + (l.startsWith('🎲') ? ' md-dado' : '') }, l)) : [h('p', { class: 'vazio' }, 'Nada ainda.')]),
            h('button', { type: 'button', class: 'btn-mini', onClick: async () => { if (await RPG.confirmar(M.butim ? `Encerrar e apagar esta masmorra? O butim (${M.butim} de ouro) será perdido.` : 'Encerrar e apagar esta masmorra?', 'Encerrar')) { camp().masmorra = normalizar(null); salvar(); redesenhar(); } } }, 'Encerrar masmorra'))),
        h('div', { class: 'or-col' },
          h('section', { class: 'or-card md-sala-card md-o2 md-tipo-' + atual.tipo }, h('div', { class: 'md-sala-topo' }, h('span', { class: 'md-grande', 'aria-hidden': 'true' }, TIPOS[atual.tipo][0]), h('div', {}, h('h3', {}, atual.nome), h('small', { class: 'dica' }, `${TIPOS[atual.tipo][1]} · andar ${atual.a || 1}`))),
            h('p', { class: 'md-texto' }, atual.txt || '—'), dado, grupo('Nesta sala', gSala), grupo('Explorar', gExp), grupo('Descanso e luz', gDesc), grupo('Saída', gSaida)),
          formacao))));
  }
  function imagemDe(M) {
    if (!M.pontoId) return '';
    try {
      const e = RPG.wiki.achaEntrada(M.pontoId); if (e && e.imagem) return e.imagem;
      for (const sc of camp().wiki.secoes) for (const k of sc.categorias) for (const en of [...k.entradas, ...(k.grupos || []).flatMap((g) => g.entradas)]) for (const pt of (en.pontos || [])) if (pt.id === M.pontoId && pt.imagem) return pt.imagem;
    } catch (e) { /* sem imagem */ }
    return '';
  }
  RPG.masmorra = { render, gerar, normalizar, db, TIPOS, entrada, aoDerrota, passar, subirAmeaca, acender, fontes, DIFS, disparar, confiscar, devolver };
})();
