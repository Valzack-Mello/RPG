// Processo principal do Electron: cria a janela e cuida de ler/gravar arquivos.
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const armazem = require('./armazem');

// Evita os avisos "Unable to move the cache / Acesso negado" no Windows:
// 1) só uma janela do programa por vez (a segunda apenas traz a primeira para a frente);
// 2) sem o cache de GPU em disco (ele não faz falta e é o que costuma travar).
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
app.commandLine.appendSwitch('disk-cache-size', '1');
// Modo de teste (Iniciar-Teste.bat): usa dados separados e pode rodar junto do jogo normal
const TESTE = process.argv.includes('--teste');
if (TESTE) app.setPath('userData', app.getPath('userData') + ' Teste');
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) {
      if (w.isMinimized()) w.restore();
      w.focus();
    }
  });
}

// Seus dados ficam numa pasta visivel: Documentos/RPG Solo
const PASTA_REAL = process.env.RPG_PASTA_TESTES || path.join(app.getPath('documents'), 'RPG Solo'); // RPG_PASTA_TESTES: só para os testes automáticos (testes/)
const PASTA = TESTE ? PASTA_REAL + ' Teste' : PASTA_REAL;
// na primeira vez, o teste começa com uma CÓPIA das campanhas (o original nunca é alterado)
if (TESTE && !fs.existsSync(PASTA) && fs.existsSync(PASTA_REAL)) {
  try { fs.cpSync(PASTA_REAL, PASTA, { recursive: true }); } catch (e) { console.error(e); }
}
const ARQUIVO = path.join(PASTA, 'campanha.json');
const BACKUP = path.join(PASTA, 'campanha.backup.json');
// várias campanhas: a primeira ('principal') continua em campanha.json; as outras ficam em campanhas/<id>.json
const PASTA_CAMP = path.join(PASTA, 'campanhas');
const LIXEIRA = path.join(PASTA, 'lixeira');
const CONFIG = path.join(PASTA, 'config.json');
const idOk = (id) => typeof id === 'string' && /^[\w-]{1,40}$/.test(id);
const arq = (id) => (id === 'principal' ? ARQUIVO : path.join(PASTA_CAMP, id + '.json'));
const pastaBkp = (id) => (id === 'principal' ? path.join(PASTA, 'backups') : path.join(PASTA, 'backups', id));


// ---------- registro de erros: Documentos/RPG Solo/registro-de-erros.log ----------
const LOG = path.join(PASTA, 'registro-de-erros.log');
function registrar(tipo, msg) {
  try {
    fs.mkdirSync(PASTA, { recursive: true });
    try {
      if (fs.statSync(LOG).size > 500 * 1024) fs.renameSync(LOG, LOG.replace('.log', '.antigo.log')); // não cresce sem fim
    } catch (e) {}
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const hora = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    fs.appendFileSync(LOG, `[${hora}] [${tipo}] ${String((msg && msg.stack) || msg)}\n`, 'utf8');
  } catch (e) {}
}
process.on('uncaughtException', (e) => registrar('erro no programa', e));
process.on('unhandledRejection', (e) => registrar('promessa recusada', e));

function garantirPasta() {
  fs.mkdirSync(PASTA, { recursive: true });
}

// A interface manda o texto JSON já pronto (compacto); aceitamos objeto também, por segurança.
const comoTexto = (dados) => (typeof dados === 'string' ? dados : JSON.stringify(dados));
const geracao = {}; // sobe a cada gravação síncrona (ao fechar), para uma gravação assíncrona atrasada não sobrescrever a mais nova

// Antes da primeira gravação sem imagens embutidas, guarda uma cópia do arquivo antigo
const preservados = new Set();
function preservar(id) {
  if (preservados.has(id)) return;
  const copia = path.join(PASTA, 'antes-das-imagens', id + '.json');
  if (!fs.existsSync(copia) && fs.existsSync(arq(id)) && fs.readFileSync(arq(id), 'utf8').includes('"data:image/')) {
    fs.mkdirSync(path.dirname(copia), { recursive: true });
    fs.copyFileSync(arq(id), copia);
  }
  preservados.add(id);
}
const paraDisco = (id, dados) => (preservar(id), armazem.separar(comoTexto(dados), PASTA));
const lerDados = (arquivo) => JSON.parse(armazem.juntar(fs.readFileSync(arquivo, 'utf8'), PASTA));

// gravação síncrona: usada ao fechar a janela
function gravar(id, dados) {
  if (!idOk(id)) throw new Error('id inválido');
  garantirPasta();
  fs.mkdirSync(path.dirname(arq(id)), { recursive: true });
  geracao[id] = (geracao[id] || 0) + 1;
  const tmp = arq(id) + '.tmp-sync'; // nome próprio: não colide com a gravação normal em andamento
  fs.writeFileSync(tmp, paraDisco(id, dados), 'utf8');
  armazem.renomear(tmp, arq(id)); // troca atomica: nunca deixa arquivo pela metade (repete se o Windows bloquear)
  fazerBackup(id, false);
}

// gravação normal: não trava a janela enquanto escreve no disco; uma de cada vez
let filaGravar = Promise.resolve();
function gravarAsync(id, dados) {
  if (!idOk(id)) return Promise.reject(new Error('id inválido'));
  const minha = geracao[id] || 0; // a geração é lida na hora do pedido, não quando a fila chega nele
  const tarefa = filaGravar.then(async () => {
    await fs.promises.mkdir(path.dirname(arq(id)), { recursive: true });
    const tmp = arq(id) + '.tmp';
    await fs.promises.writeFile(tmp, paraDisco(id, dados), 'utf8');
    if ((geracao[id] || 0) !== minha) { await fs.promises.unlink(tmp).catch(() => {}); return; } // já houve uma gravação mais nova
    // repete se o Windows bloquear o arquivo; desiste se, enquanto isso, uma gravação mais nova (ao fechar) já foi feita
    const trocou = await armazem.renomearAsync(tmp, arq(id), () => (geracao[id] || 0) === minha);
    if (!trocou) { await fs.promises.unlink(tmp).catch(() => {}); return; }
    fazerBackup(id, false);
  });
  filaGravar = tarefa.catch(() => {});
  return tarefa;
}

// ---------- backups datados (10 recentes + 1 por dia nos últimos 14 dias) ----------
const INTERVALO_BKP = 10 * 60 * 1000; // no maximo 1 copia a cada 10 min
const ultimoBkp = {};

function carimbo() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}
function listarBackups(id) {
  try {
    return fs
      .readdirSync(pastaBkp(id))
      .filter((n) => /^campanha_.*\.json$/.test(n))
      .sort()
      .reverse()
      .map((n) => {
        const st = fs.statSync(path.join(pastaBkp(id), n));
        return { nome: n, tamanho: st.size, data: st.mtimeMs };
      });
  } catch (e) {
    return [];
  }
}
function fazerBackup(id, forcar) {
  try {
    if (!fs.existsSync(arq(id))) return;
    if (!forcar && Date.now() - (ultimoBkp[id] || 0) < INTERVALO_BKP) return;
    fs.mkdirSync(pastaBkp(id), { recursive: true });
    const ultimo = listarBackups(id)[0];
    // nada mudou desde a última cópia: não gasta uma vaga do histórico
    if (ultimo && fs.readFileSync(path.join(pastaBkp(id), ultimo.nome)).equals(fs.readFileSync(arq(id)))) return;
    fs.copyFileSync(arq(id), path.join(pastaBkp(id), `campanha_${carimbo()}.json`));
    ultimoBkp[id] = Date.now();
    for (const n of armazem.sobrando(listarBackups(id).map((b) => b.nome))) fs.unlinkSync(path.join(pastaBkp(id), n));
  } catch (e) {
    console.error('Falha no backup:', e);
  }
}
function lerConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
  } catch (e) {
    return {};
  }
}

function criarJanela() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1000,
    minHeight: 640,
    backgroundColor: '#14161b',
    title: 'Nivillan',
    autoHideMenuBar: true, // tecla Alt mostra o menu (View > Toggle Developer Tools = F12)
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  // tudo que der errado na tela vai para o arquivo de registro
  win.webContents.on('console-message', (ev, level, message, line, source) => {
    const d = ev && ev.message !== undefined ? ev : { level, message, lineNumber: line, sourceId: source };
    const nivel = typeof d.level === 'string' ? d.level : ['info', 'aviso', 'erro'][Math.min(2, Math.max(0, Number(d.level) - 1))] || 'info';
    if (nivel === 'error' || nivel === 'erro' || Number(d.level) === 3) registrar('erro na tela', `${d.message} (${String(d.sourceId || '').split('/').pop()}:${d.lineNumber})`);
  });
  win.webContents.on('render-process-gone', (_e, det) => registrar('tela travou', det && det.reason));
  win.webContents.on('did-fail-load', (_e, cod, desc) => registrar('falha ao carregar', `${cod} ${desc}`));
  win.on('unresponsive', () => registrar('janela sem resposta', ''));
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(() => {
  ipcMain.handle('carregar', (_e, id) => {
    try {
      if (!idOk(id)) return null;
      if (!fs.existsSync(arq(id))) return null;
      const dados = lerDados(arq(id));
      if (id === 'principal') fs.copyFileSync(ARQUIVO, BACKUP); // copia de seguranca a cada abertura
      fazerBackup(id, true);
      return dados;
    } catch (e) {
      console.error('Falha ao carregar campanha:', e);
      return { __erro: String(e.message || e) }; // o programa avisa e oferece os backups
    }
  });

  ipcMain.handle('salvar', async (_e, id, dados) => {
    await gravarAsync(id, dados);
    return true;
  });

  // usado ao fechar a janela, para nao perder a ultima edicao
  ipcMain.on('salvar-sync', (e, id, dados) => {
    try {
      gravar(id, dados);
      e.returnValue = true;
    } catch (err) {
      registrar('falha ao salvar ao fechar', err);
      e.returnValue = false;
    }
  });

  ipcMain.handle('obter-atual', () => {
    const id = lerConfig().atual;
    return idOk(id) && fs.existsSync(arq(id)) ? id : 'principal';
  });
  ipcMain.handle('definir-atual', (_e, id) => {
    if (!idOk(id)) return false;
    garantirPasta();
    fs.writeFileSync(CONFIG, JSON.stringify({ ...lerConfig(), atual: id }), 'utf8');
    return true;
  });
  ipcMain.handle('listar-campanhas', () => {
    const ids = [];
    if (fs.existsSync(ARQUIVO)) ids.push('principal');
    try {
      for (const n of fs.readdirSync(PASTA_CAMP)) if (/^[\w-]{1,40}\.json$/.test(n)) ids.push(n.replace(/\.json$/, ''));
    } catch (e) {}
    return ids.map((id) => {
      let nome = id;
      let tema = '';
      try {
        const d = JSON.parse(fs.readFileSync(arq(id), 'utf8'));
        nome = d.nome || id;
        tema = (d.config && d.config.tema) || '';
      } catch (e) {}
      return { id, nome, tema, data: fs.statSync(arq(id)).mtimeMs };
    });
  });
  // não apaga de verdade: move para a pasta "lixeira"
  ipcMain.handle('excluir-campanha', (_e, id) => {
    try {
      if (!idOk(id) || !fs.existsSync(arq(id))) return false;
      fs.mkdirSync(LIXEIRA, { recursive: true });
      armazem.renomear(arq(id), path.join(LIXEIRA, `${id}_${carimbo()}.json`));
      return true;
    } catch (e) {
      return false;
    }
  });

  ipcMain.handle('exportar-ficha', async (e, ficha, opc = {}) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const nome = String(opc.nome || ficha.nome || 'ficha').replace(/[\\/:*?"<>|]/g, '_');
    const r = await dialog.showSaveDialog(win, {
      title: opc.titulo || 'Exportar ficha',
      defaultPath: path.join(PASTA, nome + '.' + (opc.sufixo || 'ficha') + '.json'),
      filters: [{ name: opc.sufixo === 'wiki' ? 'Wiki (JSON)' : opc.sufixo === 'campanha' ? 'Campanha (JSON)' : 'Ficha (JSON)', extensions: ['json'] }],
    });
    if (r.canceled || !r.filePath) return false;
    fs.writeFileSync(r.filePath, JSON.stringify(ficha, null, 2), 'utf8');
    return true;
  });

  ipcMain.handle('importar-ficha', async (e, opc = {}) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    garantirPasta();
    const r = await dialog.showOpenDialog(win, {
      title: opc.titulo || 'Importar ficha',
      defaultPath: PASTA,
      properties: ['openFile'],
      filters: [{ name: opc.sufixo === 'campanha' ? 'Campanha (JSON)' : 'Ficha (JSON)', extensions: ['json'] }],
    });
    if (r.canceled || !r.filePaths[0]) return null;
    try {
      return lerDados(r.filePaths[0]);
    } catch (err) {
      return { __erro: 'Arquivo inválido' };
    }
  });

  ipcMain.handle('listar-backups', (_e, id) => (idOk(id) ? listarBackups(id) : []));
  ipcMain.handle('ler-backup', (_e, id, nome) => {
    try {
      if (!idOk(id) || !/^campanha_[\w-]+\.json$/.test(nome)) return null;
      return lerDados(path.join(pastaBkp(id), nome));
    } catch (e) {
      return null;
    }
  });

  ipcMain.handle('versao', () => app.getVersion() + (TESTE ? ' · TESTE' : ''));
  // catálogo da fauna: conteúdo do jogo, dentro do projeto
  const FAUNA = path.join(__dirname, 'src', 'conteudo', 'fauna.json');
  ipcMain.handle('tem-arte-menu', () => fs.existsSync(path.join(__dirname, 'src', 'img', 'menu.webp')));
  ipcMain.handle('fauna-ler', () => {
    if (!fs.existsSync(FAUNA)) return null;
    try { return JSON.parse(fs.readFileSync(FAUNA, 'utf8')); } catch (e) { registrar('fauna ilegível', e); return { __erro: true }; }
  });
  ipcMain.handle('fauna-salvar', (_e, texto) => {
    try {
      fs.mkdirSync(path.dirname(FAUNA), { recursive: true });
      fs.writeFileSync(FAUNA + '.tmp', texto, 'utf8');
      armazem.renomear(FAUNA + '.tmp', FAUNA);
      return true;
    } catch (e) { registrar('falha ao salvar a fauna', e); return false; }
  });
  ipcMain.handle('fauna-arte', (_e, id, url) => {
    try {
      const b64 = /^data:image\/webp;base64,(.+)$/.exec(url);
      // Windows não grava arquivo com nome reservado (con, prn, aux, nul, com1-9, lpt1-9)
      if (!idOk(id) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(id) || !b64) return false;
      const dir = path.join(__dirname, 'src', 'img', 'fauna');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, id + '.webp'), Buffer.from(b64[1], 'base64'));
      return true;
    } catch (e) { registrar('falha ao salvar arte', e); return false; }
  });

  ipcMain.handle('abrir-pasta', () => {
    garantirPasta();
    return shell.openPath(PASTA);
  });

  registrar('início', 'RPG Solo VTT aberto');
  criarJanela();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
