// Raça Controlador da Areia (extras/wiki-controlador-da-areia.json): importar junto com Fogo e Gelo sem colidir,
// criar o personagem, Domínio, fontes de areia com usos (alternativas) e batalhas reais (Sono, Confusão, Corroer armadura, Sentinela).
const fs = require('fs'), path = require('path');
const { ROOT, preparar, lancar, relator, sleep } = require('./lib');
const { ok, fim } = relator();
const ARQ = (x) => path.join(ROOT, 'extras', `wiki-controlador-d${x === 'areia' ? 'a' : 'o'}-${x}.json`);
const contar = (j) => j.wiki.secoes.reduce((n, s) => n + s.categorias.reduce((m, c) => m + c.entradas.length, 0), 0);

(async () => {
  const app = await lancar(preparar('controlador-areia'));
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
  const J = { fogo: JSON.parse(fs.readFileSync(ARQ('fogo'), 'utf8')), gelo: JSON.parse(fs.readFileSync(ARQ('gelo'), 'utf8')), areia: JSON.parse(fs.readFileSync(ARQ('areia'), 'utf8')) };
  const tf = await importar(ARQ('fogo')), tg = await importar(ARQ('gelo'));
  ok('I1 importa Fogo e Gelo primeiro (como na campanha do Gledson)', tf.includes(`${contar(J.fogo)} entrada`) && tg.includes(`${contar(J.gelo)} entrada`), `${tf} | ${tg}`);
  const ta = await importar(ARQ('areia'));
  ok('I2 importa a Areia na mesma campanha: só as entradas da areia, sem colidir com as outras duas', ta.includes(`${contar(J.areia)} entrada`), `${ta} | esperado ${contar(J.areia)}`);
  const tb = await importar(ARQ('areia'));
  ok('I3 importar a areia de novo não duplica', /Nada novo/.test(tb), tb);
  const nomesDosArquivos = [...new Set(Object.values(J).flatMap((j) => j.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas.map((e) => e.nome)))))];
  const dup = await win.evaluate((nomes) => {
    const w = RPG.getCamp().wiki; const todas = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)); const ids = todas.map((e) => e.id);
    return { repetidosDasRacas: nomes.filter((n) => todas.filter((e) => e.nome === n).length !== 1), idsRepetidos: ids.length - new Set(ids).size, sangromante: todas.filter((e) => e.nome === 'Sangromante').length, racas: ['Controlador do Fogo', 'Controlador do Gelo', 'Controlador da Areia'].map((n) => todas.filter((e) => e.nome === n).length) };
  }, nomesDosArquivos);
  ok('I4 com as 3 raças na Wiki: nenhum nome de entrada repetido, nenhum id repetido, nada padrão duplicado', dup.repetidosDasRacas.length === 0 && dup.idsRepetidos === 0 && dup.sangromante === 1 && dup.racas.join() === '1,1,1', JSON.stringify(dup));

  // ---- a raça no formato certo ----
  const R = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const acha = (sec, cat) => w.secoes.find((s) => s.id === sec).categorias.find((c) => c.id === cat);
    const raca = acha('racas', 'careia-racas').entradas[0];
    const item = (n) => acha('ataques', 'itens').entradas.find((e) => e.nome === n);
    return { raca, itens: Object.fromEntries(['Punhado de Areia', 'Bolsa de Areia', 'Saco de Areia', 'Ampulheta de Areia Viva'].map((n) => [n, item(n) && { usosMax: item(n).usosMax, peso: item(n).peso }])), passos: RPG.criacao.passos(raca, RPG.modelo.especsDaRaca(raca)).map((p) => [p.nome, p.min, p.max, p.opcoes.length]) };
  });
  const rc = R.raca;
  ok('R1 Domínio: 8 caixas, gasta, recupera só ao descansar', rc.recursos.length === 1 && rc.recursos[0].nome === 'Domínio' && rc.recursos[0].total === 8 && rc.recursos[0].modo === 'gasta' && rc.recursos[0].recupera === 'descanso');
  ok('R2 base: Vida 4, Capacidade 3, Iniciativa +1; resiste a Areia (−2) e é fraca a Água (+2)', rc.vidaBase === 4 && rc.capacidadeBase === 3 && rc.iniciativaBase === 1 && rc.fraquezas.some((f) => f.tipo === 'Areia' && f.valor === -2) && rc.fraquezas.some((f) => f.tipo === 'Água' && f.valor === 2), JSON.stringify({ v: rc.vidaBase, c: rc.capacidadeBase, i: rc.iniciativaBase, f: rc.fraquezas }));
  ok('R3 fontes de areia têm usos (punhado 3, bolsa 10, saco 20, ampulheta 15) e as comuns pesam (bolsa 2, saco 3)', R.itens['Punhado de Areia'].usosMax === 3 && R.itens['Bolsa de Areia'].usosMax === 10 && R.itens['Saco de Areia'].usosMax === 20 && R.itens['Ampulheta de Areia Viva'].usosMax === 15 && R.itens['Bolsa de Areia'].peso === 2 && R.itens['Saco de Areia'].peso === 3, JSON.stringify(R.itens));
  ok('R4 criação: habilidades (3 de 3), magias (2 de 6), traços e profissão', JSON.stringify(R.passos.slice(0, 4)) === JSON.stringify([['Habilidades do Controlador', 3, 3, 3], ['Magias da Areia', 2, 2, 6], ['Traços Positivos', 0, 1, 2], ['Traços Negativos', 0, 1, 2]]) && R.passos[4][0] === 'Profissão', JSON.stringify(R.passos));

  // ---- integridade ----
  const integ = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const todas = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador da Areia'); const rec = raca.recursos.map((r) => r.nome);
    const habs = todas.filter((e) => (e.usa || []).includes(raca.id) && e.custos);
    const nomesItens = new Set(todas.filter((e) => e.usosMax).map((e) => e.nome));
    const probs = [];
    for (const h of habs) {
      for (const c of h.custos) {
        if (c.tipo === 'recurso' && !rec.includes(c.recurso)) probs.push(h.nome + ': recurso ' + c.recurso);
        if (c.tipo === 'requisito') for (const n of c.recurso.split('|')) if (!nomesItens.has(n.trim())) probs.push(h.nome + ': item ' + n);
      }
      for (const x of h.efeitosExtra || []) if (x.tipo === 'Aliado invocado' && !todas.some((e) => e.id === x.contra && e.criatura)) probs.push(h.nome + ': criatura ' + x.contra);
    }
    return { n: habs.length, probs };
  });
  ok('R5 todos os custos e a Sentinela apontam para algo que existe (9 habilidades e magias)', integ.n === 9 && integ.probs.length === 0, `${integ.n}; problemas: ${integ.probs.join('; ') || 'nenhum'}`);
  const efs = await win.evaluate(() => { const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)); const e = (n) => (todas.find((x) => x.nome === n).efeitosExtra || []).map((x) => x.tipo + ':' + x.valor + '/' + x.rodadas + '/' + (x.alvo || 'alvo') + '/' + x.chance); return { rajada: e('Rajada de Areia'), sono: e('Areia do Sono'), movedica: e('Areia Movediça'), muralha: e('Muralha de Dunas') }; });
  ok('R6 efeitos ficaram como desenhados depois de normalizar (Corroer 50%, Sono, Armadilha + Lentidão, Redução em aliados)', efs.rajada.join() === 'Corroer armadura:1/0/alvo/50' && efs.sono.join() === 'Sono:0/3/alvo/100' && efs.movedica.join() === 'Armadilha:1d6/3/alvo/100,Lentidão:1/3/alvo/100' && efs.muralha.join() === 'Redução de dano:1/3/aliados/100', JSON.stringify(efs));

  // ---- personagem criado com a raça ----
  const F = await win.evaluate(() => {
    const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador da Areia'); const porId = (id) => todas.find((e) => e.id === id);
    const f = RPG.modelo.fichaEmBranco();
    const r = RPG.modelo.aplicarRaca(f, raca, { habilidades: ['careia-h1', 'careia-h2', 'careia-h3'].map(porId), 'magias-areia': ['careia-m1', 'careia-m6'].map(porId) });
    window.__f = f; window.__todas = todas;
    const dom = f.blocos.find((b) => b.titulo === 'Domínio');
    return { faltam: r.faltam, dom: dom && [dom.total, dom.marcados], nHab: f.blocos.find((b) => b.deRaca === 'habilidades').itens.length, nMag: f.blocos.find((b) => b.deRaca === 'magias-areia').itens.length };
  });
  ok('P1 personagem nasce com Domínio 8/8, 3 habilidades e 2 magias', F.dom && F.dom[0] === 8 && F.dom[1] === 8 && F.nHab === 3 && F.nMag === 2 && F.faltam.length === 0, JSON.stringify(F));

  // ---- custos: Domínio + uso da fonte de areia ----
  const ev = (fn, arg) => win.evaluate(fn, arg);
  const estado = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); return B.estadoCustos(f, it).itens.map((r) => ({ ok: r.ok, txt: r.txt, motivo: r.motivo })); }, nome);
  const pagar = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); B.pagarCustos(f, it); const dom = f.blocos.find((b) => b.titulo === 'Domínio'); return { dominio: dom.marcados }; }, nome);
  const dar = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; B.blocoItens(f).itens.push(B.copiarDaWiki('lista', window.__todas.find((e) => e.nome === n && e.usosMax))); return true; }, nome);
  const usosDe = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const it = B.blocoItens(f).itens.find((i) => i.nome === n); const u = it && B.usosInfo(it); return u && u.restam; }, nome);

  let e = await estado('Rajada de Areia');
  ok('C1 sem nenhuma fonte de areia, bloqueia e diz o que falta (com rótulo "Fonte de areia −1")', e.some((c) => !c.ok && /Punhado de Areia, Bolsa de Areia, Saco de Areia, Ampulheta de Areia Viva/.test(c.motivo)) && e.some((c) => /Fonte de areia −1/.test(c.txt)), JSON.stringify(e.map((c) => c.motivo || c.txt)));
  await dar('Bolsa de Areia'); await dar('Punhado de Areia');
  e = await estado('Rajada de Areia');
  ok('C2 com areia no inventário a habilidade libera', e.every((c) => c.ok), JSON.stringify(e.map((c) => c.txt)));
  let p = await pagar('Rajada de Areia');
  ok('C3 Rajada de Areia gasta 1 de Domínio e 1 uso do punhado (o primeiro da lista), poupando a bolsa', p.dominio === 7 && (await usosDe('Punhado de Areia')) === 2 && (await usosDe('Bolsa de Areia')) === 10, `Domínio ${p.dominio}/8, punhado ${await usosDe('Punhado de Areia')}/3, bolsa ${await usosDe('Bolsa de Areia')}/10`);
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) if (i.nome === 'Punhado de Areia') i.usosGastos = 3; });
  await pagar('Rajada de Areia');
  ok('C4 punhado acabou: passa a gastar a bolsa de areia (10 -> 9)', (await usosDe('Bolsa de Areia')) === 9);
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) i.usosGastos = 99; });
  e = await estado('Rajada de Areia');
  ok('C5 todas as fontes sem usos: bloqueia mesmo com Domínio sobrando', e.some((c) => !c.ok && /Nenhuma fonte tem usos sobrando/.test(c.motivo)), JSON.stringify(e.map((c) => c.motivo).filter(Boolean)));
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) i.usosGastos = 0; f.blocos.find((b) => b.titulo === 'Domínio').marcados = 3; });
  e = await estado('Tempestade de Areia');
  ok('C6 Domínio insuficiente (3 de 4) bloqueia a Tempestade de Areia', e.some((c) => !c.ok && /Domínio/.test(c.txt + c.motivo)), JSON.stringify(e.map((c) => c.motivo || c.txt)));

  // ---- batalha de verdade ----
  await win.setViewportSize({ width: 1400, height: 900 }).catch(() => {});
  await win.evaluate(() => {
    const C = RPG.getCamp(), B = RPG.blocos, todas = C.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador da Areia'), f = C.grupo[0];
    const porId = (id) => todas.find((e) => e.id === id);
    RPG.modelo.aplicarRaca(f, raca, { habilidades: ['careia-h1', 'careia-h2', 'careia-h3'].map(porId), 'magias-areia': ['careia-m5', 'careia-m6'].map(porId) });
    // a Moldar Sentinela entra como terceira magia só para o teste (a criação real limita a 2): o quadro de combate leva 4 de qualquer jeito
    const blocoMag = f.blocos.find((b) => b.deRaca === 'magias-areia'); blocoMag.itens.push(B.copiarDaWiki('ataques', porId('careia-m4')));
    B.blocoItens(f).itens.push(B.copiarDaWiki('lista', todas.find((e) => e.nome === 'Bolsa de Areia')));
    f.raca = raca.nome;
    const dela = () => f.blocos.filter((b) => b.deRaca).flatMap((b) => b.itens || []);
    f.ordemCombate = ['Areia Corrosiva', 'Areia do Sono', 'Moldar Sentinela', 'Areia nos Olhos'].map((n) => dela().find((i) => i.nome === n).id);
    // inimigo só do teste: 200 de Vida, 3 de Armadura (para a Areia Corrosiva ter o que corroer) e 1 de dano
    const cat = C.wiki.secoes.find((x) => x.id === 'perigos').categorias.find((c) => c.id === 'inimigos');
    cat.entradas.push({ id: 'teste-boneco', nome: 'Boneco de Treino', pericia: '', descricao: '', campos: [], permite: [], criatura: { ouro: 0, loot: [], lootModo: 'cada', vida: 200, armadura: 3, imagem: '', iniciativa: 1, ataques: [{ id: 'teste-cutucada', tipo: 'ataque', descricao: '', chance: 100, dado: 'd1', nome: 'Cutucada', campos: [{ id: 'teste-c1', rotulo: 'Dano', valor: '1' }, { id: 'teste-c2', rotulo: 'Tipo', valor: 'Impacto' }] }] } });
    RPG.app.mudou && RPG.app.mudou();
  });
  await sleep(500); await win.click('text=Batalha'); await sleep(800);
  await win.locator('select[aria-label="Ritmo da batalha"]').selectOption({ label: 'Rápida' }).catch(() => {});
  await win.click('.bat-mais'); await sleep(600);
  await win.click('button:has-text("Boneco de Treino")'); await sleep(800);
  const est = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0], B = RPG.blocos; const d = f.blocos.find((b) => b.titulo === 'Domínio'); const it = B.blocoItens(f).itens.find((i) => i.nome === 'Bolsa de Areia'); const u = B.usosInfo(it); return { dominio: d.marcados, bolsa: u.restam }; });
  const log = () => win.evaluate(() => document.body.innerText);
  const refaz = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0], B = RPG.blocos; f.blocos.find((b) => b.titulo === 'Domínio').marcados = 8; const v = f.blocos.find((b) => b.auto === 'vida'); if (v) v.marcados = v.total; for (const i of B.blocoItens(f).itens) i.usosGastos = 0; });
  const usar = async (nome, espera) => {
    await refaz(); const antes = await est();
    try { await win.locator('button, div').filter({ hasText: new RegExp('^' + nome) }).last().click({ timeout: 8000 }); }
    catch (err) { await win.screenshot({ path: path.join(require('os').tmpdir(), 'falha-' + nome.replace(/\W/g, '') + '.png') }).catch(() => {}); throw err; }
    const pular = win.locator('button.bat-pular:not([hidden])'); let tela = '';
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pular.count()) await pular.first().click({ timeout: 2000 }).catch(() => {}); tela = await log(); if (espera.test(tela)) break; }
    await sleep(800); return { antes, depois: await est(), tela: await log() };
  };
  let u = await usar('Areia Corrosiva', /corrói/);
  ok('B1 Areia Corrosiva em combate: gasta 3 de Domínio e 1 uso, e corrói a Armadura do inimigo', u.depois.dominio === 5 && u.depois.bolsa === 9 && /corrói/.test(u.tela), `Domínio ${u.depois.dominio}/8, bolsa ${u.depois.bolsa}/10`);
  u = await usar('Areia do Sono', /adormecid/i);
  ok('B2 Areia do Sono em combate: gasta 3 de Domínio e 1 uso, e o inimigo adormece', u.depois.dominio === 5 && u.depois.bolsa === 9 && /adormecid/i.test(u.tela), `Domínio ${u.depois.dominio}/8, bolsa ${u.depois.bolsa}/10`);
  u = await usar('Moldar Sentinela', /Sentinela de Areia/);
  ok('B3 Moldar Sentinela em combate: gasta 4 de Domínio e 1 uso, e a Sentinela de Areia surge', u.depois.dominio === 4 && u.depois.bolsa === 9 && /Sentinela de Areia/.test(u.tela), `Domínio ${u.depois.dominio}/8, bolsa ${u.depois.bolsa}/10`);
  u = await usar('Areia nos Olhos', /ficou confuso|confus/i);
  ok('B4 Areia nos Olhos em combate: gasta 2 de Domínio e 1 uso, e o inimigo fica confuso', u.depois.dominio === 6 && u.depois.bolsa === 9 && /confus/i.test(u.tela), `Domínio ${u.depois.dominio}/8, bolsa ${u.depois.bolsa}/10`);

  ok('F1 sem erros de JS durante o teste', erros.length === 0, erros.slice(0, 3).join(' || '));
  await app.close();
  process.exit(fim() ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(1); });
