// Poker (ranking de mãos e potes laterais) e Sinuca (regras e física), sem abrir o programa.
// Usa o código real de src/js/. NJ_SINUCA=400 para rodar mais partidas (padrão 100).
const fs = require('fs'), vm = require('vm'), path = require('path');
const SRC = path.join(__dirname, '..', 'src', 'js') + path.sep;
const res = [];
const ok = (n, c, x = '') => { res.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  -> ' + x : '')); };
const rnd = (n) => Math.floor(Math.random() * n);

function carregar(arq, extra = '') {
  const win = {}; const ctx = { window: win, console, Math, Set, Map, Object, Array, Number, String, JSON, setTimeout, clearTimeout };
  vm.createContext(ctx);
  let src = fs.readFileSync(SRC + arq, 'utf8');
  src = src.replace(/\}\)\(\);\s*$/, extra + '\n})();');
  vm.runInContext(src, ctx);
  return win.RPG;
}

// ======================= POKER =======================
const pk = carregar('poker.js');
const { eval5, melhor, catDe } = pk.poker._teste;

// --- referencia independente para ranking de maos ---
function refCat5(cs) {
  const r = cs.map((c) => c.r).sort((a, b) => b - a), flush = cs.every((c) => c.s === cs[0].s);
  const cnt = {}; r.forEach((x) => (cnt[x] = (cnt[x] || 0) + 1));
  const g = Object.entries(cnt).map(([k, v]) => [+k, v]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  let straight = 0; const u = [...new Set(r)];
  if (u.length === 5) { if (r[0] - r[4] === 4) straight = r[0]; else if (r.join() === '14,5,4,3,2') straight = 5; }
  const kick = g.map((x) => x[0]);
  if (straight && flush) return [8, straight];
  if (g[0][1] === 4) return [7, ...kick];
  if (g[0][1] === 3 && g[1][1] === 2) return [6, ...kick];
  if (flush) return [5, ...r];
  if (straight) return [4, straight];
  if (g[0][1] === 3) return [3, ...kick];
  if (g[0][1] === 2 && g[1][1] === 2) return [2, ...kick];
  if (g[0][1] === 2) return [1, ...kick];
  return [0, ...r];
}
const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) return Math.sign(d); } return 0; };
function refBest(sete) {
  let best = null; const n = sete.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const mao = sete.filter((_, i) => i !== a && i !== b); const v = refCat5(mao); if (!best || cmp(v, best) > 0) best = v; }
  return best;
}
const baralho = () => { const b = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) b.push({ r, s }); return b; };
const sorteia = (n) => { const b = baralho(); for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b.slice(0, n); };
const C = (s) => ({ r: { A: 14, K: 13, Q: 12, J: 11, T: 10 }[s[0]] || +s[0], s: '♠♥♦♣'.indexOf(s[1]) });
const H = (...x) => x.map(C);
// casos conhecidos
const casos = [
  ['roda (A-2-3-4-5) perde para 6 alto', melhor(H('A♠', '2♥', '3♦', '4♣', '5♠', 'K♦', '9♣')) < melhor(H('2♠', '3♥', '4♦', '5♣', '6♠', 'K♦', '9♣'))],
  ['roda é sequência (cat 4)', catDe(melhor(H('A♠', '2♥', '3♦', '4♣', '5♠', 'K♦', '9♣'))) === 4],
  ['straight flush de roda é cat 8', catDe(melhor(H('A♠', '2♠', '3♠', '4♠', '5♠', 'K♦', '9♣'))) === 8],
  ['royal > quadra', melhor(H('A♠', 'K♠', 'Q♠', 'J♠', 'T♠', '2♦', '3♣')) > melhor(H('9♠', '9♥', '9♦', '9♣', 'A♠', 'K♦', '3♣'))],
  ['full house > flush', melhor(H('K♠', 'K♥', 'K♦', '2♣', '2♠', '7♦', '9♣')) > melhor(H('A♠', '9♠', '7♠', '5♠', '3♠', 'K♦', 'K♣'))],
  ['kicker decide par', melhor(H('K♠', 'K♥', 'A♦', '7♣', '4♠', '3♦', '2♣')) > melhor(H('K♦', 'K♣', 'Q♦', '7♣', '4♠', '3♦', '2♣'))],
  ['empate real: mesa joga', melhor(H('2♠', '3♥', 'A♠', 'A♥', 'K♦', 'Q♣', 'J♠')) === melhor(H('4♠', '5♥', 'A♠', 'A♥', 'K♦', 'Q♣', 'J♠'))],
  ['dois pares: terceiro par vira kicker', melhor(H('K♠', 'K♥', '9♦', '9♣', 'A♠', '4♦', '4♣')) === melhor(H('K♠', 'K♥', '9♦', '9♣', 'A♠', '5♦', '5♣')) ],
];
for (const [n, c] of casos) ok('P0 ' + n, c);
let difs = 0, T = 30000;
for (let i = 0; i < T; i++) {
  const m = sorteia(5); const a = sorteia(7), b = sorteia(7); // maos independentes (podem repetir cartas entre si: so comparamos ordem)
  const va = melhor(a), vb = melhor(b), ra = refBest(a), rb = refBest(b);
  if (Math.sign(va - vb) !== cmp(ra, rb)) { difs++; if (difs < 3) console.log('   divergiu', JSON.stringify(a), JSON.stringify(b)); }
  if (catDe(va) !== ra[0]) { difs++; }
}
ok(`P1 ranking de maos: ${T} pares de 7 cartas contra avaliador independente`, difs === 0, difs + ' divergencias');

// --- potes laterais: extrai o bloco real de fim() ---
const poker = fs.readFileSync(SRC + 'poker.js', 'utf8');
const ini = poker.indexOf('const niveis ='), fimB = poker.indexOf('txt = [...vencedores]');
const bloco = poker.slice(ini, fimB);
const side = new Function('J', 'vv', 'placar', 'ganhos', bloco + '\n return ganhos;');
function refPotes(J, placar) {
  // referencia "ficha a ficha": camada l recebe 1 ficha de cada jogador com total >= l
  const max = Math.max(...J.map((j) => j.totalMao)); const g = new Map(J.map((j) => [j, 0])); let perdidas = 0;
  for (let l = 1; l <= max; l++) {
    const chips = J.filter((j) => j.totalMao >= l).length;
    const el = J.filter((j) => !j.fold && j.totalMao >= l);
    if (!el.length) { perdidas += chips; continue; }
    const top = Math.max(...el.map((j) => placar.get(j))), ws = el.filter((j) => placar.get(j) === top);
    ws.forEach((w) => g.set(w, g.get(w) + chips / ws.length));
  }
  return { g, perdidas };
}
let falhas = { conserv: 0, dobrado: 0, ref: 0, perdidas: 0 }, N = 60000, amostra = null;
for (let it = 0; it < N; it++) {
  const n = 2 + rnd(3) + (rnd(2) ? 1 : 0); // 2..5 jogadores
  const J = Array.from({ length: n }, (_, i) => ({ id: i, totalMao: [0, 5, 10, 20, 40, 75, 100, 150][rnd(8)] + (rnd(3) ? 0 : rnd(30)), fold: false }));
  // regras do jogo: quem desiste ja pagou algo e o maior total pertence a alguem que nao desistiu
  J.forEach((j) => { if (j.totalMao === 0) j.totalMao = 5; });
  const dobrados = J.filter(() => rnd(3) === 0);
  dobrados.forEach((j) => (j.fold = true));
  if (J.filter((j) => !j.fold).length < 2) { J[0].fold = false; J[1].fold = false; }
  const vv = J.filter((j) => !j.fold);
  const maxVivo = Math.max(...vv.map((j) => j.totalMao));
  J.forEach((j) => { if (j.fold && j.totalMao > maxVivo) j.totalMao = rnd(maxVivo) + 1; });
  const placar = new Map(vv.map((j) => [j, rnd(4)])); // poucas faixas => muitos empates
  const ganhos = side(J, vv, placar, new Map(J.map((j) => [j, 0])));
  const tot = J.reduce((s, j) => s + j.totalMao, 0), pago = [...ganhos.values()].reduce((s, x) => s + x, 0);
  if (pago !== tot) { falhas.conserv++; if (!amostra) amostra = JSON.stringify({ J, placar: [...placar].map(([j, v]) => [j.id, v]), pago, tot }); }
  for (const j of J) { const teto = J.reduce((s, o) => s + Math.min(o.totalMao, j.totalMao), 0); if (ganhos.get(j) > teto || (j.fold && ganhos.get(j) > 0)) { falhas.dobrado++; break; } }
  const { g: ref, perdidas } = refPotes(J, placar); if (perdidas) falhas.perdidas++;
  for (const j of J) if (Math.abs(ganhos.get(j) - ref.get(j)) > n + 1) { falhas.ref++; break; }
}
ok(`P2 potes laterais: ${N} cenarios, nenhuma ficha criada ou perdida`, falhas.conserv === 0, JSON.stringify(falhas) + (amostra ? ' ex: ' + amostra : ''));
ok('P2 ninguem leva mais do que o pote que cobriu; quem desistiu nunca ganha', falhas.dobrado === 0);
ok('P2 resultado confere com a referencia ficha a ficha (±arredondamento)', falhas.ref === 0);

// ======================= SINUCA =======================
const sn = carregar('sinuca.js', 'RPG.sinuca._Jogo = Jogo; RPG.sinuca._const = { L, R, BOCAS, grupoDe };');
const Jogo = sn.sinuca._Jogo, { L, R } = sn.sinuca._const;
// regras (avaliar)
function cenario({ vez = 0, grupo = [null, null], afund = [], primeiro = null, limpoAntes = false }) {
  const g = Jogo('medio', 'medio'); g.vez = vez; g.grupo = grupo; g.afund = afund; g.primeiro = primeiro; g.limpoAntes = limpoAntes; g.fase = 'rolando'; g.avaliar(); return g;
}
let g;
g = cenario({ afund: [3], primeiro: 3 }); ok('S1 mesa aberta: encaçapar lisa atribui grupos e joga de novo', g.grupo[0] === 'lisa' && g.grupo[1] === 'listrada' && g.vez === 0 && g.fase === 'mirar');
g = cenario({ afund: [11], primeiro: 11 }); ok('S1 mesa aberta: listrada atribui listradas', g.grupo[0] === 'listrada' && g.grupo[1] === 'lisa');
g = cenario({ afund: [0], primeiro: 4 }); ok('S2 branca cai: falta, vez do adversário com bola na mão', g.vez === 1 && g.fase === 'colocar' && /branca/.test(g.msg));
g = cenario({ afund: [], primeiro: null }); ok('S2 não acertar nada: falta', g.vez === 1 && g.fase === 'colocar');
g = cenario({ grupo: ['lisa', 'listrada'], afund: [], primeiro: 12 }); ok('S2 acertar bola do adversário primeiro: falta', g.vez === 1 && g.fase === 'colocar');
g = cenario({ grupo: ['lisa', 'listrada'], afund: [], primeiro: 2 }); ok('S3 nada cai, sem falta: a vez passa (sem bola na mão)', g.vez === 1 && g.fase === 'mirar');
g = cenario({ grupo: ['lisa', 'listrada'], afund: [12], primeiro: 2 }); ok('S3 encaçapar só a bola do adversário: vez passa', g.vez === 1 && g.fase === 'mirar');
g = cenario({ grupo: ['lisa', 'listrada'], afund: [2, 12], primeiro: 2 }); ok('S3 encaçapar a sua (e a dele) junto: continua jogando', g.vez === 0 && g.fase === 'mirar');
g = cenario({ grupo: ['lisa', 'listrada'], afund: [8], primeiro: 2, limpoAntes: false }); ok('S4 bola 8 antes da hora: derrota', g.fase === 'fim' && g.vencedor === 1);
g = cenario({ grupo: ['lisa', 'listrada'], afund: [8], primeiro: 8, limpoAntes: true }); ok('S4 bola 8 depois de limpar: vitória', g.fase === 'fim' && g.vencedor === 0);
g = cenario({ grupo: ['lisa', 'listrada'], afund: [8, 0], primeiro: 8, limpoAntes: true }); ok('S4 bola 8 junto com a branca: derrota', g.fase === 'fim' && g.vencedor === 1);
g = cenario({ vez: 1, grupo: ['lisa', 'listrada'], afund: [8], primeiro: 8, limpoAntes: true }); ok('S4 vitória do NPC (lado 1) aponta vencedor=1', g.vencedor === 1);
g = cenario({ grupo: [null, null], afund: [], primeiro: 8 }); ok('S5 mesa aberta batendo na 8 primeiro: falta', g.vez === 1 && g.fase === 'colocar');
g = cenario({ grupo: ['lisa', 'listrada'], afund: [], primeiro: 3, limpoAntes: true }); ok('S5 limpou e bateu em outra bola que não a 8: falta', g.vez === 1 && g.fase === 'colocar');

// fisica: partidas NPC x NPC
const NJ = Number(process.env.NJ_SINUCA) || 100; let fins = 0, erros = [], tiros = [], overlaps = 0, travadas = 0, fora = 0, dur = 0, maiorPasso = 0;
const t0 = Date.now();
for (let k = 0; k < NJ; k++) {
  const gm = Jogo('medio', 'medio'); gm.nivel = ['medio', 'medio']; let t = 0;
  while (gm.fase !== 'fim' && t < 300) {
    if (gm.fase === 'colocar') gm.npcColoca();
    const v = gm.vez; if (v === 0) gm.grupo.reverse(); const ti = gm.npcTiro(); if (v === 0) gm.grupo.reverse();
    gm.tacada(ti.ang, ti.pot); let n = 0; while (gm.passo() && n++ < 20000); maiorPasso = Math.max(maiorPasso, n);
    if (n >= 20000) { travadas++; break; }
    gm.avaliar(); t++;
    const vivas = gm.bolas.filter((b) => b.on);
    for (let i = 0; i < vivas.length; i++) {
      const b = vivas[i];
      if (b.x < L.x0 - 1 || b.x > L.x1 + 1 || b.y < L.y0 - 1 || b.y > L.y1 + 1 || !isFinite(b.x + b.y)) fora++;
      for (let j = i + 1; j < vivas.length; j++) if (Math.hypot(b.x - vivas[j].x, b.y - vivas[j].y) < 2 * R - 2.5) overlaps++;
    }
  }
  if (gm.fase === 'fim') { fins++; tiros.push(t); }
}
dur = Date.now() - t0;
tiros.sort((a, b) => a - b);
ok(`S6 ${NJ} partidas NPC x NPC: nenhuma travou na fisica`, travadas === 0, 'maior movimento = ' + maiorPasso + ' passos');
ok('S6 nenhuma bola saiu da mesa / valor invalido', fora === 0, fora + ' ocorrencias');
ok('S6 bolas não ficam sobrepostas ao parar', overlaps === 0, overlaps + ' sobreposicoes (>2.5px)');
ok('S7 partidas chegam ao fim (<=300 tacadas)', fins / NJ > 0.9, `${fins}/${NJ} terminaram; tacadas mediana=${tiros[tiros.length >> 1]}, p90=${tiros[Math.floor(tiros.length * 0.9)]}, max=${tiros[tiros.length - 1]}; ${dur}ms`);
console.log(`\n== ${res.filter(Boolean).length}/${res.length} passaram ==`);
process.exit(res.every(Boolean) ? 0 : 1);
