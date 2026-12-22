// Raça Umbral (extras/wiki-raca-umbral.json): importar junto com as 4 raças Controlador sem colidir, criar o personagem,
// recurso Sombra, Estado "Consumido" (gatilhos ao usar habilidades e extremos) e batalhas reais com clones.
const fs = require('fs'), path = require('path');
const { ROOT, preparar, lancar, relator, sleep } = require('./lib');
const { ok, fim } = relator();
const ARQ = {
  fogo: path.join(ROOT, 'extras', 'wiki-controlador-do-fogo.json'), gelo: path.join(ROOT, 'extras', 'wiki-controlador-do-gelo.json'),
  areia: path.join(ROOT, 'extras', 'wiki-controlador-da-areia.json'), agua: path.join(ROOT, 'extras', 'wiki-controlador-da-agua.json'),
  umbral: path.join(ROOT, 'extras', 'wiki-raca-umbral.json'),
};
const contar = (j) => j.wiki.secoes.reduce((n, s) => n + s.categorias.reduce((m, c) => m + c.entradas.length, 0), 0);

(async () => {
  const app = await lancar(preparar('umbral'));
  const win = await app.firstWindow(); const erros = [];
  win.on('pageerror', (e) => erros.push(e.message));
  win.on('console', (m) => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await win.waitForSelector('.menu-ini'); await win.click('text=Novo jogo'); await win.click('text=Começar');
  await win.waitForFunction(() => !document.querySelector('.menu-ini') && window.RPG.getCamp && RPG.getCamp(), null, { timeout: 15000 });

  const importar = async (arq) => {
    const json = fs.readFileSync(arq, 'utf8');
    await win.evaluate((j) => { RPG.store.importarFicha = async () => JSON.parse(j); }, json);
    await win.click('text=Wikis'); await sleep(500);
    await win.click('.wiki-ferr-topo >> text=⋯'); await sleep(200);
    await win.click('text=Importar Wiki'); await sleep(1200);
    return win.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');
  };
  const J = Object.fromEntries(Object.entries(ARQ).map(([k, v]) => [k, JSON.parse(fs.readFileSync(v, 'utf8'))]));
  const t4 = []; for (const k of ['fogo', 'gelo', 'areia', 'agua']) t4.push(await importar(ARQ[k]));
  ok('I1 importa as 4 raças Controlador primeiro (como na campanha do Gledson)', t4.every((t, i) => t.includes(`${contar(J[['fogo', 'gelo', 'areia', 'agua'][i]])} entrada`)), t4.join(' | '));
  const tu = await importar(ARQ.umbral);
  ok('I2 importa a Umbral na mesma campanha: só as entradas dela, sem colidir com as outras quatro', tu.includes(`${contar(J.umbral)} entrada`), `${tu} | esperado ${contar(J.umbral)}`);
  const tb = await importar(ARQ.umbral);
  ok('I3 importar a Umbral de novo não duplica', /Nada novo/.test(tb), tb);
  const nomes = [...new Set(Object.values(J).flatMap((j) => j.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas.map((e) => e.nome)))))];
  const dup = await win.evaluate((nomes) => {
    const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)); const ids = todas.map((e) => e.id);
    return { repetidos: nomes.filter((n) => todas.filter((e) => e.nome === n).length !== 1), idsRepetidos: ids.length - new Set(ids).size, sangromante: todas.filter((e) => e.nome === 'Sangromante').length };
  }, nomes);
  ok('I4 com as 5 raças na Wiki: nenhum nome de entrada repetido, nenhum id repetido, nada padrão duplicado', dup.repetidos.length === 0 && dup.idsRepetidos === 0 && dup.sangromante === 1, JSON.stringify(dup));

  // ---- a raça no formato certo ----
  const R = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const raca = w.secoes.find((s) => s.id === 'racas').categorias.find((c) => c.id === 'umb-racas').entradas[0];
    return { raca, passos: RPG.criacao.passos(raca, RPG.modelo.especsDaRaca(raca)).map((p) => [p.nome, p.min, p.max, p.opcoes.length]) };
  });
  const rc = R.raca;
  ok('R1 Sombra: 6 caixas, gasta, recupera só ao descansar', rc.recursos.length === 1 && rc.recursos[0].nome === 'Sombra' && rc.recursos[0].total === 6 && rc.recursos[0].modo === 'gasta' && rc.recursos[0].recupera === 'descanso');
  ok('R2 base: Vida 4, Capacidade 3, Iniciativa +1; resiste a Sombra (−2) e é fraca a Luz (+2)', rc.vidaBase === 4 && rc.capacidadeBase === 3 && rc.iniciativaBase === 1 && rc.fraquezas.some((f) => f.tipo === 'Sombra' && f.valor === -2) && rc.fraquezas.some((f) => f.tipo === 'Luz' && f.valor === 2), JSON.stringify({ v: rc.vidaBase, c: rc.capacidadeBase, i: rc.iniciativaBase, f: rc.fraquezas }));
  const est = (rc.estados || []).find((x) => x.mau === 'Consumido');
  ok('R3 Estado "Consumido ↔ Inteiro" com 3 gatilhos de "usar" e Vida perdida por dia no extremo', est && est.bom === 'Inteiro' && est.mauDano === 1 && est.desc === 0.5 && est.gatilhos.length === 3 && est.gatilhos.every((g) => g.quando === 'usar') && est.gatilhos.map((g) => g.v).join() === '-1,-1,-2', JSON.stringify(est && { m: est.mau, d: est.mauDano, desc: est.desc, g: est.gatilhos.map((g) => g.nome + ':' + g.v) }));
  ok('R4 criação: habilidades (3 de 3), magias (2 de 6), traços e profissão', JSON.stringify(R.passos.slice(0, 4)) === JSON.stringify([['Habilidades do Umbral', 3, 3, 3], ['Magias das Sombras', 2, 2, 6], ['Traços Positivos', 0, 1, 2], ['Traços Negativos', 0, 1, 2]]) && R.passos[4][0] === 'Profissão', JSON.stringify(R.passos));

  // ---- integridade ----
  const integ = await win.evaluate(() => {
    const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Umbral'); const rec = raca.recursos.map((r) => r.nome);
    const habs = todas.filter((e) => (e.usa || []).includes(raca.id) && e.custos); const probs = []; let invocacoes = 0;
    for (const h of habs) {
      for (const c of h.custos) if (c.tipo === 'recurso' && !rec.includes(c.recurso)) probs.push(h.nome + ': recurso ' + c.recurso);
      for (const x of h.efeitosExtra || []) if (x.tipo === 'Aliado invocado') { invocacoes++; if (!todas.some((e) => e.id === x.contra && e.criatura)) probs.push(h.nome + ': criatura ' + x.contra); }
    }
    return { n: habs.length, probs, invocacoes };
  });
  ok('R5 todos os custos e as 6 invocações (clones) apontam para algo que existe (9 habilidades e magias)', integ.n === 9 && integ.probs.length === 0 && integ.invocacoes === 5, `${integ.n}; invocações ${integ.invocacoes}; problemas: ${integ.probs.join('; ') || 'nenhum'}`);
  const efs = await win.evaluate(() => { const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)); const e = (n) => (todas.find((x) => x.nome === n).efeitosExtra || []).map((x) => x.tipo + ':' + x.valor + '/' + x.rodadas + '/' + (x.alvo || 'alvo') + '/' + x.chance); return { clone: e('Clone de Sombra'), elo: e('Elo de Sombra'), troca: e('Troca de Sombra'), legiao: e('Legião de Sombras'), posse: e('Possessão da Sombra'), dardo: e('Dardo de Sombra') }; });
  ok('R6 efeitos ficaram como desenhados depois de normalizar (clone dura 3 rodadas, Elo 50%, Duplo de Pano, 3 clones de 2 rodadas, Controle 1 rodada)', efs.clone.join() === 'Aliado invocado:3/0/eu/100' && efs.elo.join() === 'Elo protetor:50/3/eu/100' && efs.troca.join() === 'Duplo de Pano:0/4/eu/100' && efs.legiao.length === 3 && efs.legiao.every((x) => x === 'Aliado invocado:2/0/eu/100') && efs.posse.join() === 'Controle:0/1/alvo/100' && efs.dardo.join() === 'Drenar armadura:1/0/alvo/40', JSON.stringify(efs));

  // ---- personagem criado com a raça ----
  const F = await win.evaluate(() => {
    const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Umbral'); const porId = (id) => todas.find((e) => e.id === id);
    const f = RPG.modelo.fichaEmBranco();
    const r = RPG.modelo.aplicarRaca(f, raca, { habilidades: ['umb-h1', 'umb-h2', 'umb-h3'].map(porId), 'magias-sombras': ['umb-m4', 'umb-m6'].map(porId) });
    window.__f = f; window.__todas = todas;
    const som = f.blocos.find((b) => b.titulo === 'Sombra'); const cons = (f.medidores || []).find((m) => m.mau === 'Consumido');
    return { faltam: r.faltam, som: som && [som.total, som.marcados], nHab: f.blocos.find((b) => b.deRaca === 'habilidades').itens.length, nMag: f.blocos.find((b) => b.deRaca === 'magias-sombras').itens.length, cons: cons && [cons.v, cons.bom], chaves: Object.keys(RPG.medidores || {}).filter((k) => /gatilho|Extremos/.test(k)) };
  });
  ok('P1 personagem nasce com Sombra 6/6, 3 habilidades, 2 magias e o Estado Consumido', F.som && F.som[0] === 6 && F.som[1] === 6 && F.nHab === 3 && F.nMag === 2 && F.faltam.length === 0 && F.cons && F.cons[1] === 'Inteiro', JSON.stringify(F));

  // ---- Estado Consumido: gatilhos ao usar habilidades ----
  const vCons = () => win.evaluate(() => (window.__f.medidores.find((m) => m.mau === 'Consumido') || {}).v);
  const usarGat = (nome) => win.evaluate((n) => { const f = window.__f; f.medidores.find((m) => m.mau === 'Consumido').v = 8; RPG.medidores.gatilho('usar', n, [f]); return f.medidores.find((m) => m.mau === 'Consumido').v; }, nome);
  const g = { clone: await usarGat('Clone de Sombra'), dardo: await usarGat('Dardo de Sombra'), legiao: await usarGat('Legião de Sombras'), posse: await usarGat('Possessão da Sombra'), espada: await usarGat('Espada Comprida') };
  ok('G1 cada habilidade de sombra gasta 1 do Estado (8 -> 7); Legião gasta 2 e Possessão gasta 3; outras coisas não mexem', g.clone === 7 && g.dardo === 7 && g.legiao === 6 && g.posse === 5 && g.espada === 8, JSON.stringify(g));
  const ext = await win.evaluate(() => { const f = window.__f; const vida = f.blocos.find((b) => b.auto === 'vida'); const t0 = vida.total, m0 = vida.marcados; vida.total = 4; vida.marcados = 4; const antes = vida.marcados; f.medidores.find((m) => m.mau === 'Consumido').v = 0; RPG.medidores.aoPassarDiasExtremos({ grupo: [f] }, 2); const depois = vida.marcados; f.medidores.find((m) => m.mau === 'Consumido').v = 8; vida.total = t0; vida.marcados = m0; return { antes, depois }; });
  ok('G2 no extremo "Consumido" (0), cada dia que passa tira 1 de Vida (2 dias: 4 -> 2) sem nunca matar', ext.antes === 4 && ext.depois === 2, JSON.stringify(ext));

  // ---- custos: só Sombra ----
  const ev = (fn, arg) => win.evaluate(fn, arg);
  const estado = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); return B.estadoCustos(f, it).itens.map((r) => ({ ok: r.ok, txt: r.txt, motivo: r.motivo })); }, nome);
  const pagar = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); B.pagarCustos(f, it); return { sombra: f.blocos.find((b) => b.titulo === 'Sombra').marcados }; }, nome);
  let e = await estado('Clone de Sombra');
  ok('C1 Clone de Sombra custa só 2 de Sombra (não há fonte nem item: a limitação é o Estado e a Luz)', e.length >= 1 && e.every((c) => c.ok) && !e.some((c) => /🔧/.test(c.txt)), JSON.stringify(e.map((c) => c.txt)));
  let p = await pagar('Clone de Sombra');
  ok('C2 pagar o clone gasta 2 de Sombra (6 -> 4)', p.sombra === 4, JSON.stringify(p));
  await ev(() => { window.__f.blocos.find((b) => b.titulo === 'Sombra').marcados = 4; });
  e = await estado('Possessão da Sombra');
  ok('C3 Possessão da Sombra (5) está bloqueada com 4 de Sombra', e.some((c) => !c.ok && /Sombra/.test(c.txt + c.motivo)), JSON.stringify(e.map((c) => c.motivo || c.txt)));

  // ---- batalha de verdade ----
  await win.setViewportSize({ width: 1400, height: 900 }).catch(() => {});
  await win.evaluate(() => {
    const C = RPG.getCamp(), B = RPG.blocos, todas = C.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Umbral'), f = C.grupo[0];
    const porId = (id) => todas.find((e) => e.id === id);
    RPG.modelo.aplicarRaca(f, raca, { habilidades: ['umb-h1', 'umb-h2', 'umb-h3'].map(porId), 'magias-sombras': ['umb-m2', 'umb-m5'].map(porId) });
    f.raca = raca.nome;
    const dela = () => f.blocos.filter((b) => b.deRaca).flatMap((b) => b.itens || []);
    f.ordemCombate = ['Clone de Sombra', 'Elo de Sombra', 'Troca de Sombra', 'Legião de Sombras'].map((n) => dela().find((i) => i.nome === n).id);
    // inimigo só do teste: 200 de Vida e 1 de dano, para não depender de sorte
    const cat = C.wiki.secoes.find((x) => x.id === 'perigos').categorias.find((c) => c.id === 'inimigos');
    cat.entradas.push({ id: 'teste-boneco', nome: 'Boneco de Treino', pericia: '', descricao: '', campos: [], permite: [], criatura: { ouro: 0, loot: [], lootModo: 'cada', vida: 200, armadura: 0, imagem: '', iniciativa: 1, ataques: [{ id: 'teste-cutucada', tipo: 'ataque', descricao: '', chance: 100, dado: 'd1', nome: 'Cutucada', campos: [{ id: 'teste-c1', rotulo: 'Dano', valor: '1' }, { id: 'teste-c2', rotulo: 'Tipo', valor: 'Impacto' }] }] } });
    RPG.app.mudou && RPG.app.mudou();
  });
  await sleep(500); await win.click('text=Batalha'); await sleep(800);
  await win.locator('select[aria-label="Ritmo da batalha"]').selectOption({ label: 'Rápida' }).catch(() => {});
  await win.click('.bat-mais'); await sleep(600);
  await win.click('button:has-text("Boneco de Treino")'); await sleep(800);
  const est2 = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0]; return { sombra: f.blocos.find((b) => b.titulo === 'Sombra').marcados, consumido: f.medidores.find((m) => m.mau === 'Consumido').v }; });
  const log = () => win.evaluate(() => document.body.innerText);
  const refaz = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0]; f.blocos.find((b) => b.titulo === 'Sombra').marcados = 6; f.medidores.find((m) => m.mau === 'Consumido').v = 8; const v = f.blocos.find((b) => b.auto === 'vida'); if (v) v.marcados = v.total; });
  const usar = async (nome, espera) => {
    await refaz(); const antes = await est2();
    try { await win.locator('button, div').filter({ hasText: new RegExp('^' + nome) }).last().click({ timeout: 8000 }); }
    catch (err) { await win.screenshot({ path: path.join(require('os').tmpdir(), 'falha-' + nome.replace(/\W/g, '') + '.png') }).catch(() => {}); throw err; }
    const pular = win.locator('button.bat-pular:not([hidden])'); let tela = '';
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pular.count()) await pular.first().click({ timeout: 2000 }).catch(() => {}); tela = await log(); if (espera.test(tela)) break; }
    await sleep(800); return { antes, depois: await est2(), tela: await log() };
  };
  let u = await usar('Clone de Sombra', /invoca Duplo Sombrio/);
  ok('B1 Clone de Sombra em combate: gasta 2 de Sombra, sobe 1 de "Consumido" e o Duplo Sombrio surge e ataca', u.depois.sombra === 4 && u.depois.consumido === 7 && /invoca Duplo Sombrio/.test(u.tela) && /Duplo Sombrio usa Golpe Sombrio/.test(u.tela), `Sombra ${u.depois.sombra}/6, Estado ${u.depois.consumido}/10`);
  u = await usar('Elo de Sombra', /Elo protetor/i);
  ok('B2 Elo de Sombra em combate: gasta 2 de Sombra e liga o corpo aos clones (Elo protetor)', u.depois.sombra === 4 && u.depois.consumido === 7 && /Elo protetor/i.test(u.tela), `Sombra ${u.depois.sombra}/6, Estado ${u.depois.consumido}/10`);
  u = await usar('Troca de Sombra', /Duplo de Pano/i);
  ok('B3 Troca de Sombra em combate: gasta 3 de Sombra e dá o Duplo de Pano', u.depois.sombra === 3 && u.depois.consumido === 7 && /Duplo de Pano/i.test(u.tela), `Sombra ${u.depois.sombra}/6, Estado ${u.depois.consumido}/10`);
  u = await usar('Legião de Sombras', /invoca Duplo Sombrio/);
  const n = (u.tela.match(/invoca Duplo Sombrio/g) || []).length;
  ok('B4 Legião de Sombras em combate: gasta 5 de Sombra, sobe 2 de "Consumido" e invoca 3 Duplos de uma vez', u.depois.sombra === 1 && u.depois.consumido === 6 && n >= 3, `Sombra ${u.depois.sombra}/6, Estado ${u.depois.consumido}/10, clones no histórico: ${n}`);

  ok('F1 sem erros de JS durante o teste', erros.length === 0, erros.slice(0, 3).join(' || '));
  await app.close();
  process.exit(fim() ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(1); });
