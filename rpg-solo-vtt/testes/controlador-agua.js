// Raça Controlador da Água (extras/wiki-controlador-da-agua.json): importar junto com Fogo, Gelo e Areia sem colidir,
// criar o personagem, Domínio, fontes de água com usos (alternativas) e batalhas reais (cura, barreira, invocação, afogar).
const fs = require('fs'), path = require('path');
const { ROOT, preparar, lancar, relator, sleep } = require('./lib');
const { ok, fim } = relator();
const ARQ = (x) => path.join(ROOT, 'extras', `wiki-controlador-d${x === 'areia' || x === 'agua' ? 'a' : 'o'}-${x}.json`);
const contar = (j) => j.wiki.secoes.reduce((n, s) => n + s.categorias.reduce((m, c) => m + c.entradas.length, 0), 0);

(async () => {
  const app = await lancar(preparar('controlador-agua'));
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
  const J = Object.fromEntries(['fogo', 'gelo', 'areia', 'agua'].map((x) => [x, JSON.parse(fs.readFileSync(ARQ(x), 'utf8'))]));
  const t3 = [await importar(ARQ('fogo')), await importar(ARQ('gelo')), await importar(ARQ('areia'))];
  ok('I1 importa Fogo, Gelo e Areia primeiro (como na campanha do Gledson)', t3.every((t, i) => t.includes(`${contar(J[['fogo', 'gelo', 'areia'][i]])} entrada`)), t3.join(' | '));
  const ta = await importar(ARQ('agua'));
  ok('I2 importa a Água na mesma campanha: só as entradas da água, sem colidir com as outras três', ta.includes(`${contar(J.agua)} entrada`), `${ta} | esperado ${contar(J.agua)}`);
  const tb = await importar(ARQ('agua'));
  ok('I3 importar a água de novo não duplica', /Nada novo/.test(tb), tb);
  const nomes = [...new Set(Object.values(J).flatMap((j) => j.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas.map((e) => e.nome)))))];
  const dup = await win.evaluate((nomes) => {
    const w = RPG.getCamp().wiki; const todas = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)); const ids = todas.map((e) => e.id);
    return { repetidos: nomes.filter((n) => todas.filter((e) => e.nome === n).length !== 1), idsRepetidos: ids.length - new Set(ids).size, sangromante: todas.filter((e) => e.nome === 'Sangromante').length, racas: ['Fogo', 'Gelo', 'Areia', 'Água'].map((n) => todas.filter((e) => e.nome === 'Controlador d' + (n === 'Fogo' || n === 'Gelo' ? 'o ' : 'a ') + n).length) };
  }, nomes);
  ok('I4 com as 4 raças na Wiki: nenhum nome de entrada repetido, nenhum id repetido, nada padrão duplicado', dup.repetidos.length === 0 && dup.idsRepetidos === 0 && dup.sangromante === 1 && dup.racas.join() === '1,1,1,1', JSON.stringify(dup));

  // ---- a raça no formato certo ----
  const R = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const acha = (sec, cat) => w.secoes.find((s) => s.id === sec).categorias.find((c) => c.id === cat);
    const raca = acha('racas', 'cagua-racas').entradas[0];
    const item = (n) => acha('ataques', 'itens').entradas.find((e) => e.nome === n);
    return { raca, itens: Object.fromEntries(['Cantil de Orvalho', 'Odre de Água Limpa', 'Barril de Chuva', 'Pérola da Maré'].map((n) => [n, item(n) && { usosMax: item(n).usosMax, peso: item(n).peso }])), passos: RPG.criacao.passos(raca, RPG.modelo.especsDaRaca(raca)).map((p) => [p.nome, p.min, p.max, p.opcoes.length]) };
  });
  const rc = R.raca;
  ok('R1 Domínio: 8 caixas, gasta, recupera só ao descansar', rc.recursos.length === 1 && rc.recursos[0].nome === 'Domínio' && rc.recursos[0].total === 8 && rc.recursos[0].modo === 'gasta' && rc.recursos[0].recupera === 'descanso');
  ok('R2 base: Vida 4, Capacidade 3, Iniciativa 0; resiste a Água (−2) e é fraca a Elétrico (+2)', rc.vidaBase === 4 && rc.capacidadeBase === 3 && !rc.iniciativaBase && rc.fraquezas.some((f) => f.tipo === 'Água' && f.valor === -2) && rc.fraquezas.some((f) => f.tipo === 'Elétrico' && f.valor === 2), JSON.stringify({ v: rc.vidaBase, c: rc.capacidadeBase, i: rc.iniciativaBase, f: rc.fraquezas }));
  ok('R3 fontes de água têm usos (cantil 5, odre 8, barril 16, pérola 12) e o barril pesa 3', R.itens['Cantil de Orvalho'].usosMax === 5 && R.itens['Odre de Água Limpa'].usosMax === 8 && R.itens['Barril de Chuva'].usosMax === 16 && R.itens['Pérola da Maré'].usosMax === 12 && R.itens['Barril de Chuva'].peso === 3 && R.itens['Odre de Água Limpa'].peso === 1, JSON.stringify(R.itens));
  ok('R4 criação: habilidades (3 de 3), magias (2 de 6), traços e profissão', JSON.stringify(R.passos.slice(0, 4)) === JSON.stringify([['Habilidades do Controlador', 3, 3, 3], ['Magias da Água', 2, 2, 6], ['Traços Positivos', 0, 1, 2], ['Traços Negativos', 0, 1, 2]]) && R.passos[4][0] === 'Profissão', JSON.stringify(R.passos));

  // ---- integridade ----
  const integ = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const todas = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador da Água'); const rec = raca.recursos.map((r) => r.nome);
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
  ok('R5 todos os custos e o Elemental de Água apontam para algo que existe (9 habilidades e magias)', integ.n === 9 && integ.probs.length === 0, `${integ.n}; problemas: ${integ.probs.join('; ') || 'nenhum'}`);
  const efs = await win.evaluate(() => { const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)); const e = (n) => (todas.find((x) => x.nome === n).efeitosExtra || []).map((x) => x.tipo + ':' + x.valor + '/' + x.rodadas + '/' + (x.alvo || 'alvo') + '/' + x.chance); return { jato: e("Jato d'Água"), curativa: e('Água Curativa'), purificar: e('Purificar'), chuva: e('Chuva Curativa'), redemoinho: e('Redemoinho'), mare: e('Maré Revigorante') }; });
  ok('R6 efeitos ficaram como desenhados depois de normalizar (Drenar iniciativa 50%, Cura 1d3 em si, Antídoto e Cura 1d4 em aliados, Dano por rodada)', efs.jato.join() === 'Drenar iniciativa:1/2/alvo/50' && efs.curativa.join() === 'Cura imediata:1d3/0/eu/100' && efs.purificar.join() === 'Antídoto:0/0/aliados/100' && efs.chuva.join() === 'Cura imediata:1d4/0/aliados/100' && efs.redemoinho.join() === 'Dano por rodada:1/3/alvo/100' && efs.mare.join() === 'Cura por rodada:1/3/aliados/100', JSON.stringify(efs));

  // ---- personagem criado com a raça ----
  const F = await win.evaluate(() => {
    const todas = RPG.getCamp().wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador da Água'); const porId = (id) => todas.find((e) => e.id === id);
    const f = RPG.modelo.fichaEmBranco();
    const r = RPG.modelo.aplicarRaca(f, raca, { habilidades: ['cagua-h1', 'cagua-h2', 'cagua-h3'].map(porId), 'magias-agua': ['cagua-m1', 'cagua-m6'].map(porId) });
    window.__f = f; window.__todas = todas;
    const dom = f.blocos.find((b) => b.titulo === 'Domínio');
    return { faltam: r.faltam, dom: dom && [dom.total, dom.marcados], nHab: f.blocos.find((b) => b.deRaca === 'habilidades').itens.length, nMag: f.blocos.find((b) => b.deRaca === 'magias-agua').itens.length };
  });
  ok('P1 personagem nasce com Domínio 8/8, 3 habilidades e 2 magias', F.dom && F.dom[0] === 8 && F.dom[1] === 8 && F.nHab === 3 && F.nMag === 2 && F.faltam.length === 0, JSON.stringify(F));

  // ---- custos: Domínio + uso da fonte de água ----
  const ev = (fn, arg) => win.evaluate(fn, arg);
  const estado = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); return B.estadoCustos(f, it).itens.map((r) => ({ ok: r.ok, txt: r.txt, motivo: r.motivo })); }, nome);
  const pagar = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const e = window.__todas.find((x) => x.nome === n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); B.pagarCustos(f, it); const dom = f.blocos.find((b) => b.titulo === 'Domínio'); return { dominio: dom.marcados }; }, nome);
  const dar = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; B.blocoItens(f).itens.push(B.copiarDaWiki('lista', window.__todas.find((e) => e.nome === n && e.usosMax))); return true; }, nome);
  const usosDe = (nome) => ev((n) => { const f = window.__f, B = RPG.blocos; const it = B.blocoItens(f).itens.find((i) => i.nome === n); const u = it && B.usosInfo(it); return u && u.restam; }, nome);

  let e = await estado("Jato d'Água");
  ok('C1 sem nenhuma fonte de água, bloqueia e diz o que falta (com rótulo "Fonte de água −1")', e.some((c) => !c.ok && /Cantil de Orvalho, Odre de Água Limpa, Barril de Chuva, Pérola da Maré/.test(c.motivo)) && e.some((c) => /Fonte de água −1/.test(c.txt)), JSON.stringify(e.map((c) => c.motivo || c.txt)));
  await dar('Odre de Água Limpa'); await dar('Cantil de Orvalho');
  e = await estado("Jato d'Água");
  ok('C2 com água no inventário a habilidade libera', e.every((c) => c.ok), JSON.stringify(e.map((c) => c.txt)));
  let p = await pagar("Jato d'Água");
  ok("C3 Jato d'Água gasta 1 de Domínio e 1 uso do cantil (o primeiro da lista), poupando o odre", p.dominio === 7 && (await usosDe('Cantil de Orvalho')) === 4 && (await usosDe('Odre de Água Limpa')) === 8, `Domínio ${p.dominio}/8, cantil ${await usosDe('Cantil de Orvalho')}/5, odre ${await usosDe('Odre de Água Limpa')}/8`);
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) if (i.nome === 'Cantil de Orvalho') i.usosGastos = 5; });
  await pagar("Jato d'Água");
  ok('C4 cantil acabou: passa a gastar o odre (8 -> 7)', (await usosDe('Odre de Água Limpa')) === 7);
  p = await pagar('Purificar');
  ok('C5 Purificar custa só 1 de Domínio (+1 uso): é a habilidade mais barata', p.dominio === 5 && (await usosDe('Odre de Água Limpa')) === 6, `Domínio ${p.dominio}/8, odre ${await usosDe('Odre de Água Limpa')}/8`);
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) i.usosGastos = 99; });
  e = await estado("Jato d'Água");
  ok('C6 todas as fontes sem usos: bloqueia mesmo com Domínio sobrando', e.some((c) => !c.ok && /Nenhuma fonte tem usos sobrando/.test(c.motivo)), JSON.stringify(e.map((c) => c.motivo).filter(Boolean)));
  await ev(() => { const f = window.__f, B = RPG.blocos; for (const i of B.blocoItens(f).itens) i.usosGastos = 0; f.blocos.find((b) => b.titulo === 'Domínio').marcados = 3; });
  e = await estado('Chuva Curativa');
  ok('C7 Domínio insuficiente (3 de 4) bloqueia a Chuva Curativa', e.some((c) => !c.ok && /Domínio/.test(c.txt + c.motivo)), JSON.stringify(e.map((c) => c.motivo || c.txt)));

  // ---- batalha de verdade ----
  await win.setViewportSize({ width: 1400, height: 900 }).catch(() => {});
  await win.evaluate(() => {
    const C = RPG.getCamp(), B = RPG.blocos, todas = C.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador da Água'), f = C.grupo[0];
    const porId = (id) => todas.find((e) => e.id === id);
    RPG.modelo.aplicarRaca(f, raca, { habilidades: ['cagua-h1', 'cagua-h2', 'cagua-h3'].map(porId), 'magias-agua': ['cagua-m3', 'cagua-m6'].map(porId) });
    // a Chamar Maré entra como terceira magia só para o teste (a criação real limita a 2): o quadro de combate leva 4 de qualquer jeito
    f.blocos.find((b) => b.deRaca === 'magias-agua').itens.push(B.copiarDaWiki('ataques', porId('cagua-m4')));
    B.blocoItens(f).itens.push(B.copiarDaWiki('lista', todas.find((e) => e.nome === 'Odre de Água Limpa')));
    f.raca = raca.nome;
    const dela = () => f.blocos.filter((b) => b.deRaca).flatMap((b) => b.itens || []);
    f.ordemCombate = ['Água Curativa', 'Bolha Protetora', 'Chamar Maré', 'Redemoinho'].map((n) => dela().find((i) => i.nome === n).id);
    // inimigo só do teste: 200 de Vida e 1 de dano, para não depender de sorte
    const cat = C.wiki.secoes.find((x) => x.id === 'perigos').categorias.find((c) => c.id === 'inimigos');
    cat.entradas.push({ id: 'teste-boneco', nome: 'Boneco de Treino', pericia: '', descricao: '', campos: [], permite: [], criatura: { ouro: 0, loot: [], lootModo: 'cada', vida: 200, armadura: 0, imagem: '', iniciativa: 1, ataques: [{ id: 'teste-cutucada', tipo: 'ataque', descricao: '', chance: 100, dado: 'd1', nome: 'Cutucada', campos: [{ id: 'teste-c1', rotulo: 'Dano', valor: '1' }, { id: 'teste-c2', rotulo: 'Tipo', valor: 'Impacto' }] }] } });
    RPG.app.mudou && RPG.app.mudou();
  });
  await sleep(500); await win.click('text=Batalha'); await sleep(800);
  await win.locator('select[aria-label="Ritmo da batalha"]').selectOption({ label: 'Rápida' }).catch(() => {});
  await win.click('.bat-mais'); await sleep(600);
  await win.click('button:has-text("Boneco de Treino")'); await sleep(800);
  const est = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0], B = RPG.blocos; const d = f.blocos.find((b) => b.titulo === 'Domínio'); const it = B.blocoItens(f).itens.find((i) => i.nome === 'Odre de Água Limpa'); const u = B.usosInfo(it); return { dominio: d.marcados, odre: u.restam }; });
  const log = () => win.evaluate(() => document.body.innerText);
  const refaz = (machucado) => win.evaluate((m) => { const f = RPG.getCamp().grupo[0], B = RPG.blocos; f.blocos.find((b) => b.titulo === 'Domínio').marcados = 8; const v = f.blocos.find((b) => b.auto === 'vida'); if (v) v.marcados = m ? Math.max(1, v.total - 2) : v.total; for (const i of B.blocoItens(f).itens) i.usosGastos = 0; }, !!machucado);
  const usar = async (nome, espera, machucado) => {
    await refaz(machucado); const antes = await est();
    try { await win.locator('button, div').filter({ hasText: new RegExp('^' + nome) }).last().click({ timeout: 8000 }); }
    catch (err) { await win.screenshot({ path: path.join(require('os').tmpdir(), 'falha-' + nome.replace(/\W/g, '') + '.png') }).catch(() => {}); throw err; }
    const pular = win.locator('button.bat-pular:not([hidden])'); let tela = '';
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pular.count()) await pular.first().click({ timeout: 2000 }).catch(() => {}); tela = await log(); if (espera.test(tela)) break; }
    await sleep(800); return { antes, depois: await est(), tela: await log() };
  };
  let u = await usar('Água Curativa', /💖|recupera/i, true);
  ok('B1 Água Curativa em combate (Vida baixa): gasta 2 de Domínio e 1 uso, e o histórico mostra a cura', u.depois.dominio === 6 && u.depois.odre === 7 && /💖|recupera/i.test(u.tela), `Domínio ${u.depois.dominio}/8, odre ${u.depois.odre}/8`);
  u = await usar('Bolha Protetora', /ganhou\s+Barreira/i);
  ok('B2 Bolha Protetora em combate: gasta 3 de Domínio e 1 uso, e dá Barreira', u.depois.dominio === 5 && u.depois.odre === 7 && /Barreira/i.test(u.tela), `Domínio ${u.depois.dominio}/8, odre ${u.depois.odre}/8`);
  u = await usar('Chamar Maré', /Elemental de Água/);
  ok('B3 Chamar Maré em combate: gasta 4 de Domínio e 1 uso, e o Elemental de Água surge', u.depois.dominio === 4 && u.depois.odre === 7 && /Elemental de Água/.test(u.tela), `Domínio ${u.depois.dominio}/8, odre ${u.depois.odre}/8`);
  u = await usar('Redemoinho', /usa Redemoinho/);
  ok('B4 Redemoinho em combate: gasta 3 de Domínio e 1 uso, e o inimigo passa a perder Vida por rodada', u.depois.dominio === 5 && u.depois.odre === 7 && /usa Redemoinho/.test(u.tela) && /Dano por rodada/i.test(u.tela), `Domínio ${u.depois.dominio}/8, odre ${u.depois.odre}/8`);

  ok('F1 sem erros de JS durante o teste', erros.length === 0, erros.slice(0, 3).join(' || '));
  await app.close();
  process.exit(fim() ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(1); });
