// Utilidades comuns dos testes automáticos do Nivillan (IA3).
// Os testes rodam numa CÓPIA do app em uma pasta temporária e com a pasta de dados trocada
// (variável RPG_PASTA_TESTES): nunca tocam nos seus saves, na fauna nem em src/conteudo.
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.resolve(__dirname, '..');

function playwright() {
  try { return require('playwright-core'); } catch (e) {
    console.error('Falta o playwright-core. Na pasta do projeto rode:  npm i --no-save playwright-core');
    process.exit(2);
  }
}

function preparar(nome) {
  const base = path.join(os.tmpdir(), 'nivillan-teste-' + nome);
  fs.rmSync(base, { recursive: true, force: true });
  const app = path.join(base, 'app');
  const fora = ['node_modules', '.git', 'testes', 'src/conteudo', 'src/img/fauna'];
  fs.cpSync(ROOT, app, {
    recursive: true,
    filter: (s) => { const r = path.relative(ROOT, s).split(path.sep).join('/'); return !fora.some((f) => r === f || r.startsWith(f + '/')); },
  });
  const dados = path.join(base, 'dados');
  fs.mkdirSync(dados, { recursive: true });
  return { base, app, pasta: dados, userData: path.join(base, 'userdata') };
}

async function lancar(amb) {
  const { _electron } = playwright();
  let exe;
  try { exe = require(path.join(ROOT, 'node_modules', 'electron')); } catch (e) { console.error('Rode "npm install" na pasta do projeto antes (falta o Electron).'); process.exit(2); }
  const flags = ['--user-data-dir=' + amb.userData];
  if (process.platform === 'linux') flags.unshift('--no-sandbox');
  return _electron.launch({ executablePath: exe, args: [...flags, amb.app], env: { ...process.env, RPG_PASTA_TESTES: amb.pasta } });
}

function relator() {
  const res = [];
  const ok = (nome, cond, extra = '') => { res.push(!!cond); console.log((cond ? 'PASS ' : 'FAIL ') + nome + (extra ? '  -> ' + extra : '')); };
  const fim = () => { const f = res.filter((x) => !x).length; console.log(`\n== ${res.length - f}/${res.length} passaram ==`); return f; };
  return { ok, fim };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { ROOT, preparar, lancar, relator, sleep, playwright };
