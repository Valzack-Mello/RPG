// Simula o que o Windows faz quando antivírus/OneDrive seguram um arquivo por um instante: o rename
// falha com EPERM. Injeta a falha no processo principal e confere que o salvamento se recupera.
const fs = require('fs'), path = require('path');
const { preparar, lancar, relator, sleep } = require('./lib');
const { ok, fim } = relator();
(async () => {
  const amb = preparar('bloqueio'), DOCS = amb.pasta;
  const app = await lancar(amb);
  const win = await app.firstWindow(); await win.waitForSelector('.menu-ini');
  await app.evaluate(() => {
    const fs = process.getBuiltinModule('fs');
    global.__f = { quota: 0, bloqAsync: false, falhas: 0 };
    const falha = (a, b) => { const e = new Error(`EPERM: operation not permitted, rename '${a}' -> '${b}'`); e.code = 'EPERM'; global.__f.falhas++; return e; };
    const dec = () => { if (global.__f.quota > 0) { global.__f.quota--; return true; } return false; };
    const oS = fs.renameSync, oA = fs.promises.rename;
    fs.renameSync = function (a, b) { if (String(b).includes('lock') && dec()) throw falha(a, b); return oS.apply(this, arguments); };
    fs.promises.rename = function (a, b) {
      if (String(b).includes('lock') && (dec() || (global.__f.bloqAsync && String(a).endsWith('.tmp')))) return Promise.reject(falha(a, b));
      return oA.apply(this, arguments);
    };
  });
  const quota = (n) => app.evaluate((_, n) => { global.__f.quota = n; }, n);
  const bloqAsync = (v) => app.evaluate((_, v) => { global.__f.bloqAsync = v; }, v);
  const lerCamp = (id) => { try { return fs.readFileSync(path.join(DOCS, 'campanhas', id + '.json'), 'utf8'); } catch (e) { return null; } };
  const sobras = () => fs.readdirSync(path.join(DOCS, 'campanhas')).filter((n) => n.includes('.tmp'));

  await quota(2);
  const r1 = await win.evaluate(() => window.api.salvar('lock1', JSON.stringify({ v: 1 })).then(() => 'gravou', (e) => 'rejeitou'));
  ok('W1 salvar normal com 2 bloqueios EPERM seguidos: repete e grava', r1 === 'gravou' && lerCamp('lock1') === '{"v":1}', r1);

  await quota(3);
  const r2 = await win.evaluate(() => window.api.salvarSync('lock2', JSON.stringify({ v: 'ultima edicao' })));
  ok('W2 salvar ao FECHAR (sync) com 3 bloqueios: repete e grava', r2 === true && lerCamp('lock2') === '{"v":"ultima edicao"}', String(r2));

  await quota(1000);
  const t0 = Date.now();
  const r3 = await win.evaluate(() => window.api.salvar('lock3', JSON.stringify({ v: 3 })).then(() => 'gravou', (e) => 'rejeitou'));
  ok('W3 bloqueio que não passa: desiste com erro (não trava para sempre)', r3 === 'rejeitou' && Date.now() - t0 < 8000, r3 + ' em ' + (Date.now() - t0) + ' ms');
  const t1 = Date.now();
  const r4 = await win.evaluate(() => window.api.salvarSync('lock4', JSON.stringify({ v: 4 })));
  ok('W3 salvar ao fechar com bloqueio que não passa: devolve false em < 3 s', r4 === false && Date.now() - t1 < 3000, String(r4) + ' em ' + (Date.now() - t1) + ' ms');
  await quota(0);
  const r5 = await win.evaluate(() => window.api.salvar('lock3', JSON.stringify({ v: 'depois' })).then(() => 'gravou', () => 'rejeitou'));
  ok('W3 depois que o bloqueio passa, volta a gravar', r5 === 'gravou' && lerCamp('lock3') === '{"v":"depois"}');

  // corrida: gravação normal esperando para repetir + gravação síncrona mais nova (fechar o app)
  await bloqAsync(true);
  const pend = win.evaluate(() => window.api.salvar('lock5', JSON.stringify({ v: 'VELHA' })).then(() => 'gravou', () => 'rejeitou'));
  await sleep(150);
  const rs = await win.evaluate(() => window.api.salvarSync('lock5', JSON.stringify({ v: 'NOVA' })));
  await bloqAsync(false);
  const rp = await pend; await sleep(300);
  ok('W4 gravação atrasada NÃO sobrescreve a gravação mais nova feita ao fechar', rs === true && lerCamp('lock5') === '{"v":"NOVA"}', 'sync=' + rs + ' async=' + rp + ' final=' + lerCamp('lock5'));
  // (o .tmp-sync do caso W3, em que o bloqueio nunca passou, fica de propósito: guarda a edição mais nova)
  ok('W4 nenhum .tmp sobrando da corrida', sobras().filter((n) => n.startsWith('lock5')).length === 0, sobras().join(','));
  await app.close();
  process.exit(fim() ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(1); });
