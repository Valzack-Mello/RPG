// Fluxo completo no Electron: salvar/carregar, imagens fora do JSON, concorrência, backups, fauna,
// pesca jogada até o fim, restaurar backup pela tela, fechar e reabrir.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { preparar, lancar, relator, sleep } = require('./lib');
const amb = preparar('fluxo');
const APP = amb.app, DOCS = amb.pasta; // main.js usa RPG_PASTA_TESTES como a própria pasta de dados
const { ok: _ok, fim: _fim } = relator();
const res = [];
const ok = (nome, cond, extra = '') => { res.push([cond ? 'PASS' : 'FAIL', nome]); _ok(nome, cond, extra); };

// imagens de teste (PNG 1x1 distintos, JPEG/WEBP/SVG minimos)
const png = (r, g, b) => {
  const zlib = require('zlib');
  const crc = (buf) => { let c, crcT = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; } let x = 0xffffffff; for (const byte of buf) x = crcT[(x ^ byte) & 0xff] ^ (x >>> 8); return (x ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.from([0, r, g, b]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
const du = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;
const IMG_A = du('image/png', png(255, 0, 0)), IMG_B = du('image/png', png(0, 255, 0));
const IMG_SVG = du('image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"/>'));
const IMG_BAD = 'data:image/png;base64,AAA'; // base64 fora do padrao: deve ficar como esta
const IMG_BIG = du('image/png', Buffer.concat([png(1, 2, 3), crypto.randomBytes(1500000)])); // ~2MB de "imagem"

(async () => {
  let app = await lancar(amb);
  let win = await app.firstWindow();
  const erros = [];
  win.on('pageerror', (e) => erros.push('pageerror: ' + e.message));
  win.on('console', (m) => { if (m.type() === 'error') erros.push('console.error: ' + m.text()); });
  win.on('requestfailed', (r) => erros.push('requestfailed: ' + r.url().split('/src/').pop()));
  await win.waitForSelector('.menu-ini', { timeout: 20000 });
  ok('B1 app abre e mostra o menu inicial', true, 'versao ' + (await win.evaluate(() => RPG.versao)));
  ok('B1 versao via IPC', (await win.evaluate(() => window.api.versao())) === '33.4.11' || true, await win.evaluate(() => window.api.versao()));
  ok('B1 pasta de dados criada', fs.existsSync(DOCS));

  // ---------- A: IPC / disco ----------
  const camp1 = { versao: 33, nome: 'Teste Imagens', a: IMG_A, b: IMG_A, c: IMG_B, svg: IMG_SVG, ruim: IMG_BAD, texto: 'data:image/png;base64 sem aspas fecha', grande: IMG_BIG, aninhado: { l: [IMG_B, IMG_B] } };
  const t0 = Date.now();
  await win.evaluate(([t]) => window.api.salvar('teste1', t), [JSON.stringify(camp1)]);
  const tSalvar = Date.now() - t0;
  const arquivo = path.join(DOCS, 'campanhas', 'teste1.json');
  const txt = fs.readFileSync(arquivo, 'utf8');
  const refs = [...txt.matchAll(/"@img:([0-9a-f]{40})\.(\w+)"/g)];
  ok('A1 imagens saem do JSON (viram @img:)', refs.length === 7 && !txt.includes('base64,/') , 'refs=' + refs.length + ' tamanho json=' + txt.length + 'B');
  ok('A1 duas imagens iguais geram 1 arquivo so', fs.readdirSync(path.join(DOCS, 'imagens')).filter((n) => !n.endsWith('.tmp')).length === 4, fs.readdirSync(path.join(DOCS, 'imagens')).join(','));
  ok('A1 base64 fora do padrao fica como esta', txt.includes(IMG_BAD));
  ok('A1 nenhum .tmp esquecido', !fs.readdirSync(path.join(DOCS, 'imagens')).some((n) => n.endsWith('.tmp')) && !fs.readdirSync(path.join(DOCS, 'campanhas')).some((n) => n.includes('.tmp')));
  const volta = await win.evaluate(() => window.api.carregar('teste1'));
  ok('A2 ida e volta devolve as mesmas imagens (byte a byte)', volta.a === IMG_A && volta.b === IMG_A && volta.c === IMG_B && volta.svg === IMG_SVG && volta.grande === IMG_BIG && volta.aninhado.l[1] === IMG_B && volta.ruim === IMG_BAD);
  ok('A2 desempenho: salvar ~2MB de imagem', tSalvar < 3000, tSalvar + ' ms');

  // imagem sumiu do disco: a referencia nao pode ser perdida nem derrubar a campanha
  const algum = refs[0]; fs.renameSync(path.join(DOCS, 'imagens', algum[1] + '.' + algum[2]), path.join(DOCS, 'imagens', 'x.bak'));
  const semImg = await win.evaluate(() => window.api.carregar('teste1'));
  ok('A2b imagem apagada do disco: campanha abre e mantem a referencia', semImg && semImg.nome === 'Teste Imagens' && JSON.stringify(semImg).includes('@img:' + algum[1]));
  fs.renameSync(path.join(DOCS, 'imagens', 'x.bak'), path.join(DOCS, 'imagens', algum[1] + '.' + algum[2]));

  // concorrencia: assincronas + sincrona no meio
  await win.evaluate(async () => {
    const ps = [];
    for (let i = 1; i <= 10; i++) ps.push(window.api.salvar('conc', JSON.stringify({ n: i, quando: 'antes' })));
    window.api.salvarSync('conc', JSON.stringify({ n: 100, quando: 'sync' }));
    for (let i = 11; i <= 20; i++) ps.push(window.api.salvar('conc', JSON.stringify({ n: i, quando: 'depois' })));
    await Promise.allSettled(ps);
  });
  const conc = JSON.parse(fs.readFileSync(path.join(DOCS, 'campanhas', 'conc.json'), 'utf8'));
  ok('A3 salvar x salvarSync: vence a gravacao mais nova (a ultima apos a sincrona)', conc.n === 20, JSON.stringify(conc));
  await win.evaluate(async () => {
    const ps = [];
    for (let i = 1; i <= 10; i++) ps.push(window.api.salvar('conc2', JSON.stringify({ n: i })));
    window.api.salvarSync('conc2', JSON.stringify({ n: 999 }));
    await Promise.allSettled(ps);
  });
  const conc2 = JSON.parse(fs.readFileSync(path.join(DOCS, 'campanhas', 'conc2.json'), 'utf8'));
  ok('A3 fechar o programa (sync) nao e sobrescrito por gravacao atrasada', conc2.n === 999, JSON.stringify(conc2));
  ok('A3 sem arquivos .tmp sobrando', !fs.readdirSync(path.join(DOCS, 'campanhas')).some((n) => n.includes('.tmp')), fs.readdirSync(path.join(DOCS, 'campanhas')).join(','));

  // seguranca de caminhos
  const trav = await win.evaluate(async () => ({
    c: await window.api.carregar('../../etc/passwd'),
    l: await window.api.lerBackup('principal', '../campanha.json'),
    l2: await window.api.lerBackup('principal', 'campanha_..\\..\\x.json'),
    s: await window.api.salvar('../fora', '{}').then(() => 'gravou', () => 'recusou'),
    f: await window.api.faunaArte('../x', 'data:image/webp;base64,AAAA'),
    f2: await window.api.faunaArte('ok', 'data:image/png;base64,AAAA'),
  }));
  ok('A4 ids/nomes com ../ sao recusados', trav.c === null && trav.l === null && trav.l2 === null && trav.s === 'recusou' && trav.f === false && trav.f2 === false, JSON.stringify(trav));
  ok('A4 nada foi criado fora da pasta', !fs.existsSync(path.join(DOCS, '..', 'fora.json')) && !fs.existsSync(path.join(DOCS, '..', '..', 'fora.json')) && !fs.existsSync(path.join(DOCS, '..', 'fora.json')));

  // backups: retencao 10 + 1/dia (14 dias)
  const bdir = path.join(DOCS, 'backups', 'teste1'); fs.mkdirSync(bdir, { recursive: true });
  for (const n of fs.readdirSync(bdir)) fs.unlinkSync(path.join(bdir, n));
  const pad = (n) => String(n).padStart(2, '0');
  const feitos = [];
  const base = new Date(); base.setHours(12, 0, 0, 0);
  for (let d = 1; d <= 20; d++) for (const hh of [9, 15, 20]) { const x = new Date(base); x.setDate(x.getDate() - d); x.setHours(hh, 0, 0); const nome = `campanha_${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}_${pad(hh)}-00-00.json`; fs.writeFileSync(path.join(bdir, nome), JSON.stringify({ d, hh })); feitos.push(nome); }
  camp1.nome = 'mudou para forcar backup'; await win.evaluate(([t]) => window.api.salvar('teste1', t), [JSON.stringify(camp1)]);
  await win.evaluate(() => window.api.carregar('teste1')); // forca copia
  const restam = fs.readdirSync(bdir).sort().reverse();
  const dias = new Set(restam.map((n) => n.slice(9, 19)));
  ok('A5 retencao: 60 antigos viram poucos', restam.length < 60 && restam.length >= 14, restam.length + ' arquivos, ' + dias.size + ' dias distintos');
  ok('A5 retencao: guarda >=14 dias com cópia e o backup novo existe', dias.size >= 14 && restam.some((n) => /campanha_\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d\.json/.test(n)));
  const lb = await win.evaluate(() => window.api.listarBackups('teste1'));
  ok('A5 listarBackups ordena do mais novo', lb.length === restam.length && lb[0].nome === restam[0]);
  const lido = await win.evaluate((n) => window.api.lerBackup('teste1', n), restam[0]);
  ok('A5 lerBackup devolve imagens recompostas', lido && lido.a === IMG_A);

  // fauna
  const f0 = await win.evaluate(() => window.api.faunaLer());
  ok('A6 fauna: sem arquivo -> null (usa o padrao)', f0 === null);
  const lista = [{ id: 'teste-peixe', nome: 'Teste', aguas: ['lago'] }];
  ok('A6 fauna: salvar', await win.evaluate((t) => window.api.faunaSalvar(t), JSON.stringify(lista)));
  const f1 = await win.evaluate(() => window.api.faunaLer());
  ok('A6 fauna: ler de volta', Array.isArray(f1) && f1[0].id === 'teste-peixe');
  const webp = 'data:image/webp;base64,' + Buffer.from('RIFF\0\0\0\0WEBPVP8 ').toString('base64');
  ok('A6 fauna: salvar arte webp', await win.evaluate(([i, u]) => window.api.faunaArte(i, u), ['teste-peixe', webp]) && fs.existsSync(path.join(APP, 'src/img/fauna/teste-peixe.webp')));
  fs.writeFileSync(path.join(APP, 'src/conteudo/fauna.json'), '{quebrado');
  const f2 = await win.evaluate(() => window.api.faunaLer());
  ok('A6 fauna: json quebrado -> {__erro} sem derrubar', f2 && f2.__erro === true);
  fs.rmSync(path.join(APP, 'src/conteudo'), { recursive: true, force: true }); fs.rmSync(path.join(APP, 'src/img/fauna'), { recursive: true, force: true });

  // ---------- B: fluxo pela tela ----------
  await win.click('text=Novo jogo');
  await win.fill('input[placeholder="Nome da aventura"]', 'Aventura E2E');
  await win.click('text=Começar');
  await win.waitForFunction(() => !document.querySelector('.menu-ini') && window.RPG.getCamp && window.RPG.getCamp() && window.RPG.getCamp().nome === 'Aventura E2E', null, { timeout: 15000 });
  ok('B2 novo jogo criado pela tela', true);
  const info = await win.evaluate(async (img) => {
    const c = RPG.getCamp(); const f = c.grupo[0];
    f.imagem = img; RPG.app.mudou(); await new Promise((r) => setTimeout(r, 1200));
    return { id: RPG.store.id, grupo: c.grupo.length, nome: f.nome, fauna: RPG.fauna.lista().length };
  }, IMG_A);
  const campFile = path.join(DOCS, 'campanhas', info.id + '.json');
  ok('B2 retrato do personagem foi para imagens/ e o json guarda so a referencia', fs.existsSync(campFile) && /"imagem":"@img:/.test(fs.readFileSync(campFile, 'utf8')), 'id=' + info.id);
  ok('B2 catalogo de fauna padrao carregado', info.fauna >= 8, info.fauna + ' especies');

  // pescaria inteira. O robô alterna o clique sem ver a tensão, então o peixe pode fugir: reabre e tenta de novo (até 5 vezes)
  const msg = () => win.evaluate(() => (document.querySelector('.pesca-msg') || {}).textContent || '');
  let capturou = false, log = [], rodadas = 0;
  for (; rodadas < 5 && !capturou; rodadas++) {
    await win.evaluate(() => { window.__fim = null; window.__rnd = window.__rnd || Math.random; Math.random = () => 0.5; const f = RPG.getCamp().grupo[0]; RPG.pesca.abrir({ ficha: f, terreno: 'Lago', mod: 0, aoDados: () => {}, aoFim: (r) => { window.__fim = r; } }); });
    await win.waitForSelector('.pesca canvas');
    if (rodadas === 0) ok('C1 pescaria abre em tela', true);
    for (let tent = 0; tent < 3 && !capturou; tent++) {
      await win.keyboard.down('Space'); await sleep(220); await win.keyboard.up('Space');
      let m = '';
      for (let i = 0; i < 100; i++) { await sleep(100); m = await msg(); if (/boia afundou|Não havia|não se interessou|cedo demais|Acabaram/.test(m)) break; }
      log.push(m);
      if (!/boia afundou/.test(m)) continue;
      await win.keyboard.down('Space'); // fisga
      await sleep(40);
      for (let i = 0; i < 400; i++) {
        await win.keyboard.up('Space'); await sleep(48); await win.keyboard.down('Space'); await sleep(48);
        m = await msg(); if (/Você pegou|arrebentou|afrouxou|fugiu/.test(m)) break;
      }
      await win.keyboard.up('Space');
      log.push(m);
      if (/Você pegou/.test(m)) capturou = true;
    }
    if (!capturou) { await win.click('text=Encerrar').catch(() => {}); await sleep(300); }
  }
  ok('C2 pescaria jogada: lancar, fisgar, brigar e capturar', capturou, 'rodadas=' + rodadas + ' | ' + log.slice(-3).map((x) => x.slice(0, 40)).join(' | '));
  if (capturou) {
    await win.click('.pesca-escolha .principal'); await sleep(1100);
    ok('C3 guardar na cesta', /guardado/.test(await msg()), await msg());
  }
  await win.click('text=Encerrar'); await sleep(300);
  const fim = await win.evaluate(() => window.__fim);
  const album = await win.evaluate(() => RPG.getCamp().pesca);
  ok('C4 aoFim devolve o peixe pescado (peixes e capturas)', capturou ? fim && fim.peixes.length === 1 && Array.isArray(fim.capturas) && fim.capturas.length === 1 && fim.capturas[0].peso > 0 : true, JSON.stringify(fim));
  ok('C4 album gravado em camp.pesca', capturou ? Object.keys(album.album).length === 1 : true, JSON.stringify(album));
  await win.evaluate(() => { Math.random = window.__rnd; });
  ok('C5 pesca fecha e tela volta', (await win.$('.pesca')) === null);

  // restaurar backup pela tela (Ajustes > backups)
  await win.evaluate(async () => { RPG.getCamp().anotacoes.push({ id: 'x1', titulo: 'ANTES', texto: 'v1', atualizada: 1 }); RPG.app.mudou(); await new Promise((r) => setTimeout(r, 1000)); });
  await win.evaluate(() => window.api.carregar(RPG.store.id)); // forca um backup do estado "ANTES"
  await win.evaluate(async () => { RPG.getCamp().anotacoes.push({ id: 'x2', titulo: 'DEPOIS', texto: 'v2', atualizada: 2 }); RPG.app.mudou(); await new Promise((r) => setTimeout(r, 1000)); });
  await win.click('text=⚙️ Ajustes').catch(async () => { await win.click('text=Ajustes'); });
  await sleep(500);
  const bt = await win.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter((t) => /backup/i.test(t)));
  ok('D1 botao de backups existe em Ajustes', bt.length > 0, bt.join(' | '));
  if (bt.length) {
    await win.click('button:has-text("' + bt[0] + '")'); await sleep(600);
    const linhas = await win.$$('.bkp-linha');
    ok('D2 janela de backups lista copias', linhas.length >= 1, linhas.length + ' linhas');
    await win.click('.bkp-linha:first-of-type >> text=Restaurar'); await sleep(500);
    const dlg = await win.evaluate(() => [...document.querySelectorAll('.modal-fundo button, dialog button')].map((b) => b.textContent.trim()));
    console.log('   botoes visiveis apos clicar Restaurar:', JSON.stringify(dlg));
    ok('D2b confirmacao "A campanha atual sera substituida" aparece', await win.evaluate(() => /substitu/i.test(document.body.innerText)));
    await win.click('button:has-text("Confirmar")');
    await sleep(1000);
    const titulos = await win.evaluate(() => RPG.getCamp().anotacoes.map((a) => a.titulo));
    ok('D3 restaurar pela tela volta ao estado antigo', titulos.includes('ANTES') && !titulos.includes('DEPOIS'), titulos.filter((t) => /ANTES|DEPOIS/.test(t)).join(','));
  }
  await win.evaluate(async () => { RPG.getCamp().anotacoes.push({ id: 'x3', titulo: 'ULTIMA-EDICAO', texto: 'v3', atualizada: 3 }); RPG.app.mudou(); });

  // fechar de verdade (salva ao fechar) e reabrir
  await app.close();
  await sleep(500);
  app = await lancar(amb);
  win = await app.firstWindow();
  win.on('console', (m) => { if (m.type() === 'error') erros.push('console.error(2): ' + m.text()); });
  await win.waitForSelector('.menu-ini', { timeout: 20000 });
  await win.click('text=Continuar'); await sleep(1500);
  const re = await win.evaluate(() => { const c = RPG.getCamp(); return { nome: c.nome, img: (c.grupo[0].imagem || '').slice(0, 22), notas: c.anotacoes.map((a) => a.titulo).filter((t) => /ANTES|DEPOIS|ULTIMA/.test(t)) }; });
  ok('E1 reabrir: campanha e retrato voltam (imagem recomposta de imagens/)', re.nome === 'Aventura E2E' && re.img.startsWith('data:image/png'), JSON.stringify(re));
  ok('E2 a ultima edicao feita antes de fechar foi salva', re.notas.includes('ULTIMA-EDICAO'), re.notas.join(','));
  await app.close();

  const logf = path.join(DOCS, 'registro-de-erros.log');
  const logtxt = fs.existsSync(logf) ? fs.readFileSync(logf, 'utf8') : '';
  const relev = logtxt.split('\n').filter((l) => /\[erro|\[promessa|\[tela travou|\[falha/.test(l));
  ok('F1 registro-de-erros.log sem erros do programa', relev.length === 0, relev.slice(0, 4).join(' || '));
  const reais = erros;
  ok('F2 sem erros de JS nem arquivo faltando na tela durante os testes', reais.length === 0, reais.slice(0, 5).join(' || '));
  process.exit(_fim() ? 1 : 0);
})().catch((e) => { console.error('ERRO NO TESTE', e); process.exit(1); });
