// Raça Controlador do Fogo (extras/wiki-controlador-do-fogo.json): importação sem duplicar nada,
// criação do personagem, Domínio e fontes de fogo com usos (custo "Requer item" com alternativas).
const fs = require('fs'), path = require('path');
const { ROOT, preparar, lancar, relator, sleep } = require('./lib');
const { ok, fim } = relator();
const ARQ = path.join(ROOT, 'extras', 'wiki-controlador-do-fogo.json');

(async () => {
  const app = await lancar(preparar('controlador'));
  const win = await app.firstWindow(); const erros = [];
  win.on('pageerror', (e) => erros.push(e.message));
  win.on('console', (m) => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await win.waitForSelector('.menu-ini'); await win.click('text=Novo jogo'); await win.click('text=Começar');
  await win.waitForFunction(() => !document.querySelector('.menu-ini') && window.RPG.getCamp && RPG.getCamp(), null, { timeout: 15000 });

  const json = fs.readFileSync(ARQ, 'utf8');
  const bruto = JSON.parse(json);
  const noArquivo = bruto.wiki.secoes.reduce((n, s) => n + s.categorias.reduce((m, c) => m + c.entradas.length, 0), 0);
  const antes = await win.evaluate(() => window.__n0 = JSON.stringify(RPG.getCamp().wiki.secoes.map((s) => [s.id, s.categorias.map((c) => [c.id, c.entradas.length])])));

  // ---- importar pela tela da Wiki (só o seletor de arquivo é simulado) ----
  const importar = async () => {
    await win.evaluate((j) => { RPG.store.importarFicha = async () => JSON.parse(j); }, json);
    await win.click('text=Wikis'); await sleep(500);
    await win.click('.wiki-ferr-topo >> text=⋯'); await sleep(200);
    await win.click('text=Importar Wiki'); await sleep(1200);
    return win.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');
  };
  const t1 = await importar();
  ok('I1 importar traz só as entradas do arquivo (sem recriar Felinus, Sangromante etc.)', t1.includes(`${noArquivo} entrada`), `${t1} | esperado ${noArquivo}`);
  const dup = await win.evaluate(() => { const w = RPG.getCamp().wiki; const conta = (n) => w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas)).filter((e) => e.nome === n).length; return { Sangromante: conta('Sangromante'), Felinus: conta('Felinus'), Hellcao: conta('Hellcão'), Controlador: conta('Controlador do Fogo') }; });
  ok('I2 nada do conteúdo padrão ficou duplicado', dup.Sangromante === 1 && dup.Felinus === 1 && dup.Hellcao === 1 && dup.Controlador === 1, JSON.stringify(dup));
  const t2 = await importar();
  ok('I3 importar de novo não duplica (tudo já existe)', /Nada novo/.test(t2), t2);

  // ---- a raça no formato certo ----
  const R = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const acha = (sec, cat) => w.secoes.find((s) => s.id === sec).categorias.find((c) => c.id === cat);
    const raca = acha('racas', 'cfogo-racas').entradas[0];
    const item = (n) => acha('ataques', 'itens').entradas.find((e) => e.nome === n);
    return { raca, itens: Object.fromEntries(['Caixa de Fósforos', 'Isqueiro', 'Tocha', 'Lamparina de Óleo'].map((n) => [n, item(n) && { usosMax: item(n).usosMax, preco: item(n).preco, peso: item(n).peso }])), passos: RPG.criacao.passos(raca, RPG.modelo.especsDaRaca(raca)).map((p) => [p.nome, p.min, p.max, p.opcoes.length]) };
  });
  const rc = R.raca;
  ok('R1 Domínio: 8 caixas, gasta, recupera só ao descansar', rc.recursos.length === 1 && rc.recursos[0].nome === 'Domínio' && rc.recursos[0].total === 8 && rc.recursos[0].modo === 'gasta' && rc.recursos[0].recupera === 'descanso');
  ok('R2 base: Vida 4, Capacidade 3; resiste a Fogo (−2) e é fraca a Água (+2)', rc.vidaBase === 4 && rc.capacidadeBase === 3 && rc.fraquezas.some((f) => f.tipo === 'Fogo' && f.valor === -2) && rc.fraquezas.some((f) => f.tipo === 'Água' && f.valor === 2));
  ok('R3 fontes de fogo têm usos (isqueiro = 10)', R.itens['Isqueiro'].usosMax === 10 && R.itens['Caixa de Fósforos'].usosMax === 15 && R.itens['Tocha'].usosMax === 6 && R.itens['Lamparina de Óleo'].usosMax === 12, JSON.stringify(R.itens));
  ok('R4 criação: habilidades (3 de 3), magias (2 de 6), traços e profissão', JSON.stringify(R.passos.slice(0, 4)) === JSON.stringify([['Habilidades do Controlador', 3, 3, 3], ['Magias do Fogo', 2, 2, 6], ['Traços Positivos', 0, 1, 2], ['Traços Negativos', 0, 1, 2]]) && R.passos[4][0] === 'Profissão', JSON.stringify(R.passos));

  // ---- integridade: tudo que as habilidades citam existe ----
  const integ = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const todas = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador do Fogo'); const rec = raca.recursos.map((r) => r.nome);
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
  ok('R5 todos os custos e a criatura invocada apontam para algo que existe', integ.n === 9 && integ.probs.length === 0, `${integ.n} habilidades/magias; problemas: ${integ.probs.join('; ') || 'nenhum'}`);

  // ---- personagem criado com a raça ----
  const F = await win.evaluate(() => {
    const w = RPG.getCamp().wiki; const todas = w.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador do Fogo'); const hab = todas.filter((e) => (e.usa || []).includes(raca.id) && e.tag).slice(0, 3);
    const mag = ['Labareda', 'Explosão'].map((n) => todas.find((e) => e.nome === n));
    const f = RPG.modelo.fichaEmBranco();
    const r = RPG.modelo.aplicarRaca(f, raca, { habilidades: hab, 'magias-fogo': [mag[0], mag[1]] });
    window.__f = f; window.__w = { hab, mag, todas };
    const dom = f.blocos.find((b) => b.titulo === 'Domínio');
    return { faltam: r.faltam, dom: dom && [dom.total, dom.marcados], nHab: f.blocos.find((b) => b.deRaca === 'habilidades').itens.length, nMag: f.blocos.find((b) => b.deRaca === 'magias-fogo').itens.length, base: f.base };
  });
  ok('P1 personagem nasce com Domínio 8/8, 3 habilidades e 2 magias', F.dom && F.dom[0] === 8 && F.dom[1] === 8 && F.nHab === 3 && F.nMag === 2 && F.faltam.length === 0, JSON.stringify(F));

  // ---- custos: Domínio + uso da fonte de fogo ----
  const ev = (fn, arg) => win.evaluate(fn, arg);
  const prep = () => ev(() => {
    const f = window.__f, B = RPG.blocos, w = window.__w;
    const por = (nome) => w.todas.find((e) => e.nome === nome);
    const item = (blocoDe, nome) => blocoDe.itens.find((i) => i.nome === nome);
    window.__ctx = { f, B, por };
    return true;
  });
  await prep();
  const estado = (nome) => ev((n) => { const { f, B, por } = window.__ctx; const e = por(n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id) || B.copiarDaWiki('ataques', e); return B.estadoCustos(f, it).itens.map((r) => ({ ok: r.ok, txt: r.txt, motivo: r.motivo })); }, nome);
  const pagar = (nome) => ev((n) => { const { f, B, por } = window.__ctx; const e = por(n); const it = f.blocos.flatMap((b) => b.itens || []).find((i) => i.wikiId === e.id); const msgs = B.pagarCustos(f, it); const bote = B.tomarBote ? B.tomarBote() : null; const dom = f.blocos.find((b) => b.titulo === 'Domínio'); return { msgs, bote, dominio: dom.marcados }; }, nome);
  const dar = (nome) => ev((n) => { const { f, B, por } = window.__ctx; B.blocoItens(f).itens.push(B.copiarDaWiki('lista', por(n))); return true; }, nome);
  const usosDe = (nome) => ev((n) => { const { f, B } = window.__ctx; const it = B.blocoItens(f).itens.find((i) => i.nome === n); const u = it && B.usosInfo(it); return u && u.restam; }, nome);

  let e = await estado('Dardo de Brasa');
  ok('C1 sem nenhuma fonte de fogo, a habilidade fica bloqueada e diz o que falta', e.some((c) => !c.ok && /Caixa de Fósforos, Isqueiro, Tocha, Lamparina de Óleo/.test(c.motivo)), JSON.stringify(e.map((c) => c.motivo).filter(Boolean)));
  await dar('Isqueiro');
  e = await estado('Dardo de Brasa');
  ok('C2 com o isqueiro no inventário a habilidade libera', e.every((c) => c.ok), JSON.stringify(e.map((c) => c.txt)));
  let p = await pagar('Dardo de Brasa');
  ok('C3 usar Dardo de Brasa gasta 1 de Domínio e 1 uso do isqueiro (10 -> 9)', p.dominio === 7 && (await usosDe('Isqueiro')) === 9, `Domínio ${p.dominio}/8, isqueiro ${await usosDe('Isqueiro')}/10`);
  await dar('Caixa de Fósforos');
  p = await pagar('Dardo de Brasa');
  ok('C4 com várias fontes, gasta a primeira da lista (fósforos) e poupa o isqueiro', (await usosDe('Caixa de Fósforos')) === 14 && (await usosDe('Isqueiro')) === 9 && p.dominio === 6, `fósforos ${await usosDe('Caixa de Fósforos')}/15, isqueiro ${await usosDe('Isqueiro')}/10`);
  await ev(() => { const { f, B } = window.__ctx; for (const i of B.blocoItens(f).itens) if (i.nome === 'Caixa de Fósforos') i.usosGastos = 15; });
  e = await estado('Dardo de Brasa');
  ok('C5 fósforos acabaram: usa o isqueiro automaticamente', e.every((c) => c.ok));
  await pagar('Dardo de Brasa');
  ok('C5 ...e o isqueiro paga (9 -> 8)', (await usosDe('Isqueiro')) === 8);
  await ev(() => { const { f, B } = window.__ctx; for (const i of B.blocoItens(f).itens) i.usosGastos = 99; });
  e = await estado('Dardo de Brasa');
  ok('C6 todas as fontes sem usos: bloqueia, mesmo com Domínio sobrando', e.some((c) => !c.ok && /Nenhuma fonte tem usos sobrando/.test(c.motivo)), JSON.stringify(e.map((c) => c.motivo).filter(Boolean)));
  await ev(() => { const { f, B } = window.__ctx; for (const i of B.blocoItens(f).itens) i.usosGastos = 0; const d = f.blocos.find((b) => b.titulo === 'Domínio'); d.marcados = 3; });
  e = await estado('Labareda');
  ok('C7 Domínio insuficiente (3 de 4) bloqueia a Labareda', e.some((c) => !c.ok && /Domínio/.test(c.txt + c.motivo)), JSON.stringify(e.map((c) => c.motivo || c.txt)));
  p = await pagar('Explosão');
  ok('C8 Explosão gasta TODO o Domínio restante (3) e 2 usos da fonte, com +2 de dano por ponto (+6)', p.dominio === 0 && (await usosDe('Caixa de Fósforos')) === 13 && p.bote === 6, `Domínio ${p.dominio}, fósforos ${await usosDe('Caixa de Fósforos')}/15, dano extra ${p.bote}`);
  e = await estado('Explosão');
  ok('C9 sem Domínio nada mais funciona até descansar', e.some((c) => !c.ok));

  // ---- recuperação: só descansando ----
  const rec = await ev(() => { const b = window.__f.blocos.find((x) => x.titulo === 'Domínio'); return b.recurso && b.recurso.recupera; });
  ok('D1 Domínio só se recupera ao descansar (a fonte de fogo não enche sozinha)', rec === 'descanso');

  // ---- batalha de verdade (tela): custos cobrados e efeitos acontecendo ----
  await win.setViewportSize({ width: 1400, height: 900 }).catch(() => {});
  await win.evaluate(() => {
    const C = RPG.getCamp(), B = RPG.blocos, todas = C.wiki.secoes.flatMap((s) => s.categorias.flatMap((c) => c.entradas));
    const raca = todas.find((e) => e.nome === 'Controlador do Fogo'), f = C.grupo[0];
    const porId = (id) => todas.find((e) => e.id === id);
    RPG.modelo.aplicarRaca(f, raca, { habilidades: ['cfogo-h1', 'cfogo-h2', 'cfogo-h3'].map(porId), 'magias-fogo': ['cfogo-m1', 'cfogo-m3'].map(porId) });
    B.blocoItens(f).itens.push(B.copiarDaWiki('lista', todas.find((e) => e.nome === 'Isqueiro')));
    f.raca = raca.nome;
    // o quadro de combate tem 4 vagas (2x2): o jogador escolhe quais 4 das 5 ações levar, arrastando os cartões na ficha
    const dela = () => f.blocos.filter((b) => b.deRaca).flatMap((b) => b.itens || []);
    const ids = (n) => dela().find((i) => i.nome === n).id;
    f.ordemCombate = ['Chama Viva', 'Labareda', 'Cortina de Calor', 'Dardo de Brasa'].map(ids);
    window.__cinco = dela().length;
    window.__slots = B.slotsCombate(f).map((x) => x.it.nome);
    RPG.app.mudou && RPG.app.mudou();
  });
  const sl = await win.evaluate(() => ({ cinco: window.__cinco, slots: window.__slots }));
  ok('B0 a ficha tem 5 ações da raça mas o quadro de combate só leva 4 (o jogador escolhe a ordem)', sl.cinco === 5 && sl.slots.length === 4 && sl.slots[0] === 'Chama Viva' && !sl.slots.includes('Véu de Fumaça'), JSON.stringify(sl));
  await sleep(500); await win.click('text=Batalha'); await sleep(800);
  await win.locator('select[aria-label="Ritmo da batalha"]').selectOption({ label: 'Rápida' }).catch(() => {});
  // inimigo só do teste: não morre no meio da bateria (200 de Vida) e quase não machuca (1 de dano), para o resultado não depender de sorte
  await win.evaluate(() => {
    const cat = RPG.getCamp().wiki.secoes.find((x) => x.id === 'perigos').categorias.find((c) => c.id === 'inimigos');
    cat.entradas.push({ id: 'teste-boneco', nome: 'Boneco de Treino', pericia: '', descricao: '', campos: [], permite: [], criatura: { ouro: 0, loot: [], lootModo: 'cada', vida: 200, armadura: 0, imagem: '', iniciativa: 1, ataques: [{ id: 'teste-cutucada', tipo: 'ataque', descricao: '', chance: 100, dado: 'd1', nome: 'Cutucada', campos: [{ id: 'teste-c1', rotulo: 'Dano', valor: '1' }, { id: 'teste-c2', rotulo: 'Tipo', valor: 'Impacto' }] }] } });
  });
  await win.click('.bat-mais'); await sleep(600);
  await win.click('button:has-text("Boneco de Treino")'); await sleep(800);
  const est = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0], B = RPG.blocos; const d = f.blocos.find((b) => b.titulo === 'Domínio'); const it = B.blocoItens(f).itens.find((i) => i.nome === 'Isqueiro'); const u = B.usosInfo(it); return { dominio: d.marcados, isqueiro: u.restam }; });
  const log = () => win.evaluate(() => document.body.innerText);
  const refaz = () => win.evaluate(() => { const f = RPG.getCamp().grupo[0], B = RPG.blocos; const d = f.blocos.find((b) => b.titulo === 'Domínio'); d.marcados = 8; const v = f.blocos.find((b) => b.auto === 'vida'); if (v) v.marcados = v.total; for (const i of B.blocoItens(f).itens) i.usosGastos = 0; });
  const usar = async (nome, espera) => {
    await refaz(); const antes = await est();
    try { await win.locator('button, div').filter({ hasText: new RegExp('^' + nome) }).last().click({ timeout: 8000 }); }
    catch (e) { await win.screenshot({ path: path.join(require('os').tmpdir(), 'falha-' + nome.replace(/\W/g, '') + '.png') }).catch(() => {}); throw e; }
    // a batalha narra em passos (o inimigo pode agir primeiro): pula e espera aparecer o que esperamos
    const pular = win.locator('button.bat-pular:not([hidden])'); let tela = '';
    for (let i = 0; i < 40; i++) {
      await sleep(400); if (await pular.count()) await pular.first().click({ timeout: 2000 }).catch(() => {});
      tela = await log(); if (espera.test(tela)) break;
    }
    await sleep(800); return { antes, depois: await est(), tela: await log() };
  };
  let u = await usar('Cortina de Calor', /ganhou\s+Barreira/);
  ok('B1 Cortina de Calor em combate: gasta 2 de Domínio e 1 uso do isqueiro, e dá Barreira', u.depois.dominio === 6 && u.depois.isqueiro === 9 && /Barreira/i.test(u.tela), `Domínio ${u.depois.dominio}/8, isqueiro ${u.depois.isqueiro}/10`);
  u = await usar('Labareda', /queimad/i);
  ok('B2 Labareda em combate: gasta 4 de Domínio e 1 uso, fere e queima o inimigo', u.depois.dominio === 4 && u.depois.isqueiro === 9 && /queimad|Queimadura/i.test(u.tela), `Domínio ${u.depois.dominio}/8, isqueiro ${u.depois.isqueiro}/10`);
  u = await usar('Chama Viva', /Chama Aliada/);
  ok('B3 Chama Viva em combate: gasta 4 de Domínio e 1 uso, e a Chama Aliada surge', u.depois.dominio === 4 && u.depois.isqueiro === 9 && /Chama Aliada/.test(u.tela), `Domínio ${u.depois.dominio}/8, isqueiro ${u.depois.isqueiro}/10`);
  u = await usar('Dardo de Brasa', /usa Dardo de Brasa/);
  ok('B4 Dardo de Brasa em combate: gasta 1 de Domínio e 1 uso', u.depois.dominio === 7 && u.depois.isqueiro === 9, `Domínio ${u.depois.dominio}/8, isqueiro ${u.depois.isqueiro}/10`);

  ok('F1 sem erros de JS durante o teste', erros.length === 0, erros.slice(0, 3).join(' || '));
  await app.close();
  process.exit(fim() ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(1); });
