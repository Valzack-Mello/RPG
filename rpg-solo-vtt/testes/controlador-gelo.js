// Raça Controlador do Gelo (extras/wiki-controlador-do-gelo.json): importar junto com o Controlador do Fogo sem
// colidir, criar o personagem, Domínio, fontes de gelo com usos (alternativas) e batalhas reais.
const fs = require('fs'), path = require('path');
const { ROOT, preparar, lancar, relator, sleep } = require('./lib');
const { ok, fim } = relator();
const ARQ_FOGO = path.join(ROOT, 'extras', 'wiki-controlador-do-fogo.json');
const ARQ_GELO = path.join(ROOT, 'extras', 'wiki-controlador-do-gelo.json');
const contar = (j) => j.wiki.secoes.reduce((n, s) => n + s.categorias.reduce((m, c) => m + c.entradas.length, 0), 0);

(async () => {
  const app = await lancar(preparar('controlador-gelo'));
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
  const fogo = JSON.parse(fs.readFileSync(ARQ_FOGO, 'utf8')), gelo = JSON.parse(fs.readFileSync(ARQ_GELO, 'utf8'));
  const t1 = await importar(ARQ_FOGO);
  ok('I1 importa o Controlador do Fogo primeiro (como na campanha do Gledson)', t1.includes(`${contar(fogo)} entrada`), t1);
  const t2 = await importar(ARQ_GELO);
  ok('I2 importa o Controlador do Gelo na mesma campanha: só as entradas do gelo, sem colidir com o fogo', t2.includes(`${contar(gelo)} entrada`), `${t2} | esperado ${contar(gelo)}`);
  const t3 = await importar(ARQ_GELO);
  ok('I3 importar o gelo de novo não duplica', /Nada novo/.test(t3), t3);
  const dup = await win.evaluate(() => { const w = RPG.getCamp().wiki; const conta = (n) => w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)).filter((e) => e.nome === n).length; const ids = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)).map((e) => e.id); return { Sangromante: conta('Sangromante'), Fogo: conta('Controlador do Fogo'), Gelo: conta('Controlador do Gelo'), idsRepetidos: ids.length - new Set(ids).size }; });
  ok('I4 nada duplicado e nenhum id repetido na Wiki com as duas raças', dup.Sangromante === 1 && dup.Fogo === 1 && dup.Gelo === 1 && dup.idsRepetidos === 0, JSON.stringify(dup));

  // ---- a raça no formato certo ----
  const R = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const acha = (sec, cat) => w.secoes.find((s) => s.id === sec).categorias.find((c) => c.id === cat);
    const raca = acha('racas', 'cgelo-racas').entradas[0];
    const item = (n) => acha('ataques', 'itens').entradas.find((e) => e.nome === n);
    return { raca, itens: Object.fromEntries(['Odre de Neve', 'Bloco de Gelo', 'Frasco de Geada', 'Cristal de Gelo Eterno'].map((n) => [n, item(n) && { usosMax: item(n).usosMax, peso: item(n).peso }])), passos: RPG.criacao.passos(raca, RPG.modelo.especsDaRaca(raca)).map((p) => [p.nome, p.min, p.max, p.opcoes.length]) };
  });
  const rc = R.raca;
  ok('R1 Domínio: 8 caixas, gasta, recupera só ao descansar', rc.recursos.length === 1 && rc.recursos[0].nome === 'Domínio' && rc.recursos[0].total === 8 && rc.recursos[0].modo === 'gasta' && rc.recursos[0].recupera === 'descanso');
  ok('R2 base: Vida 5, Capacidade 3, Iniciativa −1; resiste a Gelo (−2) e é fraca a Fogo (+2)', rc.vidaBase === 5 && rc.capacidadeBase === 3 && rc.iniciativaBase === -1 && rc.fraquezas.some((f) => f.tipo === 'Gelo' && f.valor === -2) && rc.fraquezas.some((f) => f.tipo === 'Fogo' && f.valor === 2), JSON.stringify({ v: rc.vidaBase, c: rc.capacidadeBase, i: rc.iniciativaBase, f: rc.fraquezas }));
  ok('R3 fontes de gelo têm usos (neve 8, bloco 6, frasco 12, cristal 20) e o bloco pesa 2', R.itens['Odre de Neve'].usosMax === 8 && R.itens['Bloco de Gelo'].usosMax === 6 && R.itens['Frasco de Geada'].usosMax === 12 && R.itens['Cristal de Gelo Eterno'].usosMax === 20 && R.itens['Bloco de Gelo'].peso === 2, JSON.stringify(R.itens));
  ok('R4 criação: habilidades (3 de 3), magias (2 de 6), traços e profissão', JSON.stringify(R.passos.slice(0, 4)) === JSON.stringify([['Habilidades do Controlador', 3, 3, 3], ['Magias do Gelo', 2, 2, 6], ['Traços Positivos', 0, 1, 2], ['Traços Negativos', 0, 1, 2]]) && R.passos[4][0] === 'Profissão', JSON.stringify(R.passos));

  // ---- integridade ----
  const integ = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const todas = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador do Gelo'); const rec = raca.recursos.map((r) => r.nome);
    const habs = todas.filter((e) => (e.usa || []).includes(raca.id) && e.custos);
    const nomesItens = new Set(todas.filter((e) => e.usosMax).map((e) => e.nome));
    const nomes = todas.map((e) => e.nome); const repetidos = [...new Set(nomes.filter((n, i) => nomes.indexOf(n) !== i))];
    const probs = [];
    for (const h of habs) {
      for (const c of h.custos) {
        if (c.tipo === 'recurso' && !rec.includes(c.recurso)) probs.push(h.nome + ': recurso ' + c.recurso);
        if (c.tipo === 'requisito') for (const n of c.recurso.split('|')) if (!nomesItens.has(n.trim())) probs.push(h.nome + ': item ' + n);
      }
      for (const x of h.efeitosExtra || []) if (x.tipo === 'Aliado invocado' && !todas.some((e) => e.id === x.contra && e.criatura)) probs.push(h.nome + ': criatura ' + x.contra);
    }
    return { n: habs.length, probs, repetidos: repetidos.filter((n) => /Gelo|Golem|Geada|Neve|Frasco|Cristal|Pele|Calma|Coração|Calor/.test(n)) };
  });
  ok('R5 todos os custos e o Golem apontam para algo que existe (9 habilidades e magias)', integ.n === 9 && integ.probs.length === 0, `${integ.n}; problemas: ${integ.probs.join('; ') || 'nenhum'}`);
  ok('R6 nenhum nome repetido na Wiki (a magia e a criatura que ela invoca têm nomes diferentes)', integ.repetidos.length === 0, integ.repetidos.join(', ') || 'nenhum');
  const efs = await win.evaluate(() => { const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)); const e = (n) => (todas.find((x) => x.nome === n).efeitosExtra || []).map((x) => x.tipo + ':' + x.valor + '/' + x.rodadas + '/' + (x.alvo || 'alvo')); return { dardo: e('Dardo de Gelo'), prisao: e('Prisão de Gelo'), tempestade: e('Tempestade de Gelo') }; });
  ok('R7 efeitos de controle ficaram como desenhados depois de normalizar (Lentidão, Atordoamento)', efs.dardo.join() === 'Lentidão:1/2/alvo' && efs.prisao[0].startsWith('Atordoamento:') && efs.prisao[0].endsWith('/2/alvo') && efs.tempestade.length === 2, JSON.stringify(efs));

  // ---- personagem criado com a raça ----
  const F = await win.evaluate(() => {
    const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador do Gelo'); const porId = (id) => todas.find((e) => e.id === id);
    const f = RPG.modelo.fichaEmBranco();
    const r = RPG.modelo.aplicarRaca(f, raca, { habilidades: ['cgelo-h1', 'cgelo-h2', 'cgelo-h3'].map(porId), 'magias-gelo': ['cgelo-m2', 'cgelo-m4'].map(porId) });
    window.__f = f; window.__todas = todas;
    const dom = f.blocos.find((b) => b.titulo === 'Domínio');
    return { faltam: r.faltam, dom: dom && [dom.total, dom.marcados], nHab: f.blocos.find((b) => b.deRaca === 'habilidades').itens.length, nMag: f.blocos.find((b) => b.deRaca === 'magias-gelo').itens.length };
  });
  ok('P1 personagem nasce com Domínio 8/8, 3 habilidades e 2 magias', F.dom && F.dom[0] === 8 && F.dom[1] === 8 && F.nHab === 3 && F.nMag === 2 && F.faltam.length === 0, JSON.stringify(F));

  // ---- custos: Domínio + uso da fonte de gelo ----
  const ev = (fn, arg) => win.evaluate(fn, arg);
  const estado = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); return B.estadoCustos(f, it).itens.map((r) => ({ ok: r.ok, txt: r.txt, motivo: r.motivo })); }, nome);
  const pagar = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); B.pagarCustos(f, it); const dom = f.blocos.find((b) => b.titulo === 'Domínio'); return { dominio: dom.marcados }; }, nome);
  const dar = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; B.blocoItens(f).itens.push(B.copiarDaWiki('lista', window.__todas.find((e) => e.nome === n && e.usosMax))); return true; }, nome);
  const usosDe = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const it = B.blocoItens(f).itens.find((i) => i.nome === n); const u = it && B.usosInfo(it); return u && u.restam; }, nome);

  let e = await estado('Dardo de Gelo');
  ok('C1 sem nenhuma fonte de gelo, bloqueia e diz o que falta', e.some((c) => !c.ok && /Odre de Neve, Bloco de Gelo, Frasco de Geada, Cristal de Gelo Eterno/.test(c.motivo)), JSON.stringify(e.map((c) => c.motivo).filter(Boolean)));
  ok('C1 o cartão mostra o rótulo curto "Fonte de gelo −1"', e.some((c) => /Fonte de gelo −1/.test(c.txt)), JSON.stringify(e.map((c) => c.txt)));
  await dar('Bloco de Gelo'); await dar('Odre de Neve');
  e = await estado('Dardo de Gelo');
  ok('C2 com gelo no inventário a habilidade libera', e.every((c) => c.ok), JSON.stringify(e.map((c) => c.txt)));
  let p = await pagar('Dardo de Gelo');
  ok('C3 Dardo de Gelo gasta 1 de Domínio e 1 uso do odre de neve (o mais barato da lista), poupando o bloco', p.dominio === 7 && (await usosDe('Odre de Neve')) === 7 && (await usosDe('Bloco de Gelo')) === 6, `Domínio ${p.dominio}/8, neve ${await usosDe('Odre de Neve')}/8, bloco ${await usosDe('Bloco de Gelo')}/6`);
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) if (i.nome === 'Odre de Neve') i.usosGastos = 8; });
  await pagar('Dardo de Gelo');
  ok('C4 neve acabou: passa a gastar o bloco de gelo (6 -> 5)', (await usosDe('Bloco de Gelo')) === 5);
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) i.usosGastos = 99; });
  e = await estado('Dardo de Gelo');
  ok('C5 todas as fontes sem usos: bloqueia mesmo com Domínio sobrando', e.some((c) => !c.ok && /Nenhuma fonte tem usos sobrando/.test(c.motivo)), JSON.stringify(e.map((c) => c.motivo).filter(Boolean)));
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) i.usosGastos = 0; f.blocos.find((b) => b.titulo === 'Domínio').marcados = 4; });
  e = await estado('Prisão de Gelo');
  ok('C6 Domínio insuficiente (4 de 5) bloqueia a Prisão de Gelo', e.some((c) => !c.ok && /Domínio/.test(c.txt + c.motivo)), JSON.stringify(e.map((c) => c.motivo || c.txt)));

  // ---- batalha de verdade ----
  await win.setViewportSize({ width: 1400, height: 900 }).catch(() => {});
  await win.evaluate(() => {
    const C = RPG.getCamp(), B = RPG.blocos, todas = C.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador do Gelo'), f = C.grupo[0];
    const porId = (id) => todas.find((e) => e.id === id);
    RPG.modelo.aplicarRaca(f, raca, { habilidades: ['cgelo-h1', 'cgelo-h2', 'cgelo-h3'].map(porId), 'magias-gelo': ['cgelo-m2', 'cgelo-m4'].map(porId) });
    B.blocoItens(f).itens.push(B.copiarDaWiki('lista', todas.find((e) => e.nome === 'Odre de Neve')));
    f.raca = raca.nome;
    const dela = () => f.blocos.filter((b) => b.deRaca).flatMap((b) => b.itens || []);
    f.ordemCombate = ['Prisão de Gelo', 'Erguer Golem', 'Pele de Geada', 'Dardo de Gelo'].map((n) => dela().find((i) => i.nome === n).id);
    // inimigo só do teste: 200 de Vida e 1 de dano, para não depender de sorte
    const cat = C.wiki.secoes.find((x) => x.id === 'perigos').categorias.find((c) => c.id === 'inimigos');
    cat.entradas.push({ id: 'teste-boneco', nome: 'Boneco de Treino', pericia: '', descricao: '', campos: [], permite: [], criatura: { ouro: 0, loot: [], lootModo: 'cada', vida: 200, armadura: 0, imagem: '', iniciativa: 1, ataques: [{ id: 'teste-cutucada', tipo: 'ataque', descricao: '', chance: 100, dado: 'd1', nome: 'Cutucada', campos: [{ id: 'teste-c1', rotulo: 'Dano', valor: '1' }, { id: 'teste-c2', rotulo: 'Tipo', valor: 'Impacto' }] }] } });
    RPG.app.mudou && RPG.app.mudou();
  });
  await sleep(500); await win.click('text=Batalha'); await sleep(800);
  await win.locator('select[aria-label="Ritmo da batalha"]').selectOption({ label: 'Rápida' }).catch(() => {});
  await win.click('.bat-mais'); await sleep(600);
  await win.click('button:has-text("Boneco de Treino")'); await sleep(800);
  const est = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0], B = RPG.blocos; const d = f.blocos.find((b) => b.titulo === 'Domínio'); const it = B.blocoItens(f).itens.find((i) => i.nome === 'Odre de Neve'); const u = B.usosInfo(it); return { dominio: d.marcados, neve: u.restam }; });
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
  let u = await usar('Pele de Geada', /ganhou\s+Armadura/i);
  ok('B1 Pele de Geada em combate: gasta 2 de Domínio e 1 uso de neve, e dá Armadura', u.depois.dominio === 6 && u.depois.neve === 7 && /Armadura/i.test(u.tela), `Domínio ${u.depois.dominio}/8, neve ${u.depois.neve}/8`);
  u = await usar('Prisão de Gelo', /atordoad/i);
  ok('B2 Prisão de Gelo em combate: gasta 5 de Domínio e 1 uso, e o inimigo fica atordoado', u.depois.dominio === 3 && u.depois.neve === 7 && /atordoad/i.test(u.tela), `Domínio ${u.depois.dominio}/8, neve ${u.depois.neve}/8`);
  u = await usar('Erguer Golem', /Golem de Gelo/);
  ok('B3 Erguer Golem em combate: gasta 4 de Domínio e 1 uso, e o Golem de Gelo surge', u.depois.dominio === 4 && u.depois.neve === 7 && /Golem de Gelo/.test(u.tela), `Domínio ${u.depois.dominio}/8, neve ${u.depois.neve}/8`);
  u = await usar('Dardo de Gelo', /usa Dardo de Gelo/);
  ok('B4 Dardo de Gelo em combate: gasta 1 de Domínio e 1 uso', u.depois.dominio === 7 && u.depois.neve === 7, `Domínio ${u.depois.dominio}/8, neve ${u.depois.neve}/8`);

  ok('F1 sem erros de JS durante o teste', erros.length === 0, erros.slice(0, 3).join(' || '));
  await app.close();
  process.exit(fim() ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(1); });
