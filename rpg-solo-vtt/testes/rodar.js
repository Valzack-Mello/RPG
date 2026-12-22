// Roda toda a bateria e mostra o resumo. Uso (na pasta do projeto):  node testes/rodar.js
// Antes, uma vez:  npm install   e   npm i --no-save playwright-core
// No Linux sem tela, o Electron precisa de um display virtual: o script usa xvfb-run se existir.
const { spawnSync } = require('child_process');
const path = require('path');
const testes = [
  ['poker-sinuca.js', 'Poker (mãos e potes laterais) e Sinuca (regras e física)'],
  ['fluxo.js', 'Fluxo no Electron: salvar, imagens, backups, fauna, pesca, restaurar, reabrir'],
  ['bloqueio-windows.js', 'Arquivo bloqueado (EPERM do Windows) e salvar ao fechar'],
  ['controlador.js', 'Raça Controlador do Fogo: importar, criar, custos e batalha real'],
  ['controlador-gelo.js', 'Raça Controlador do Gelo: importar junto com o Fogo, criar, custos e batalha real'],
  ['controlador-areia.js', 'Raça Controlador da Areia: importar com Fogo e Gelo, criar, custos e batalha real'],
  ['controlador-agua.js', 'Raça Controlador da Água: importar com as outras três, criar, custos e batalha real'],
  ['umbral.js', 'Raça Umbral (sombras e clones): importar com as 4 anteriores, Estado Consumido e batalha real'],
  ['poker-maos.js', 'Poker: centenas de mãos completas com robô'],
];
const semTela = process.platform === 'linux' && !process.env.DISPLAY;
const resumo = [];
for (const [arq, nome] of testes) {
  console.log(`\n######## ${nome} (${arq})`);
  const args = [path.join(__dirname, arq)];
  const r = semTela && arq !== 'poker-sinuca.js'
    ? spawnSync('xvfb-run', ['-a', process.execPath, ...args], { stdio: 'inherit' })
    : spawnSync(process.execPath, args, { stdio: 'inherit' });
  resumo.push([arq, r.status === 0]);
}
console.log('\n================ RESUMO ================');
for (const [a, ok] of resumo) console.log((ok ? 'PASSOU  ' : 'FALHOU  ') + a);
process.exit(resumo.every((x) => x[1]) ? 0 : 1);
