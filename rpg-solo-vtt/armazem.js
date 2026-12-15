// Armazenamento em disco: imagens fora do JSON e retenção de backups.
// Dentro do programa nada muda: a campanha continua com as imagens embutidas (data:).
// Só o arquivo gravado guarda "@img:<hash>.<ext>", com a imagem em <pasta>/imagens/.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
const MIME = Object.fromEntries(Object.entries(EXT).map(([m, e]) => [e, m]));
const EMBUTIDA = /"data:(image\/(?:png|jpeg|webp|gif|svg\+xml));base64,([A-Za-z0-9+/]+={0,2})"/g;
const REFERENCIA = /"@img:([0-9a-f]{40})\.(png|jpg|webp|gif|svg)"/g;

// ---------- trocar o arquivo temporário pelo definitivo, com novas tentativas ----------
// No Windows, antivírus, OneDrive e o indexador seguram o arquivo por instantes: o rename falha com
// EPERM/EBUSY/EACCES e, sem repetir, a gravação (e a última edição ao fechar) se perdia.
const BLOQUEIO = new Set(['EPERM', 'EBUSY', 'EACCES']);
const ESPERAS_SYNC = [10, 20, 40, 80, 160, 320, 640]; // ~1,3 s no pior caso (usado ao fechar a janela)
const ESPERAS_ASYNC = [20, 40, 80, 160, 320, 640, 1000, 1000]; // ~3,3 s
const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function renomear(de, para) {
  for (let i = 0; ; i++) {
    try {
      return fs.renameSync(de, para);
    } catch (e) {
      if (!BLOQUEIO.has(e.code) || i >= ESPERAS_SYNC.length) throw e;
      dormir(ESPERAS_SYNC[i]);
    }
  }
}
// `continuar` (opcional) é consultado antes de CADA tentativa: se devolver false, desiste e devolve false
// (usado para não gravar por cima de uma gravação mais nova feita enquanto esta esperava)
async function renomearAsync(de, para, continuar) {
  for (let i = 0; ; i++) {
    if (continuar && !continuar()) return false;
    try {
      await fs.promises.rename(de, para);
      return true;
    } catch (e) {
      if (!BLOQUEIO.has(e.code) || i >= ESPERAS_ASYNC.length) throw e;
      await new Promise((r) => setTimeout(r, ESPERAS_ASYNC[i]));
    }
  }
}

// troca as imagens embutidas por referências, gravando os arquivos que faltarem
function separar(texto, pasta) {
  const dir = path.join(pasta, 'imagens');
  return texto.replace(EMBUTIDA, (tudo, mime, b64) => {
    const bytes = Buffer.from(b64, 'base64');
    if (bytes.toString('base64') !== b64) return tudo; // formato incomum: fica como está
    const nome = crypto.createHash('sha1').update(bytes).update(mime).digest('hex') + '.' + EXT[mime];
    const destino = path.join(dir, nome);
    if (!fs.existsSync(destino)) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(destino + '.tmp', bytes);
      renomear(destino + '.tmp', destino);
    }
    return `"@img:${nome}"`;
  });
}

// o caminho de volta; se o arquivo sumiu, a referência é mantida (não se perde o vínculo)
function juntar(texto, pasta) {
  return texto.replace(REFERENCIA, (tudo, hash, ext) => {
    try {
      const bytes = fs.readFileSync(path.join(pasta, 'imagens', `${hash}.${ext}`));
      return `"data:${MIME[ext]};base64,${bytes.toString('base64')}"`;
    } catch (e) {
      return tudo;
    }
  });
}

// nomes "campanha_AAAA-MM-DD_HH-MM-SS.json": guarda os 10 mais novos + o último de cada um dos 14 dias mais recentes
function sobrando(nomes, recentes = 10, dias = 14) {
  const ordem = [...nomes].sort().reverse();
  const manter = new Set(ordem.slice(0, recentes));
  const vistos = new Set();
  for (const n of ordem) {
    const dia = n.slice(9, 19);
    if (!vistos.has(dia) && vistos.size < dias) {
      vistos.add(dia);
      manter.add(n);
    }
  }
  return ordem.filter((n) => !manter.has(n));
}

module.exports = { separar, juntar, sobrando, renomear, renomearAsync };
