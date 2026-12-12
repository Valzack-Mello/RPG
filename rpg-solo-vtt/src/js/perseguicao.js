// Perseguição e fuga: barra de distância. 10 = o grupo escapou; 0 = foi alcançado. Dados: camp.perseguicao
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const d = (n) => 1 + Math.floor(Math.random() * n);
  const camp = () => RPG.getCamp();
  const VEL = { lento: ['Mais lento', [0, 0, 1]], igual: ['Igual', [0, 1, 1]], rapido: ['Mais rápido', [1, 1, 2]] };
  const OBST = ['Um tronco caído no caminho: −1 de distância.', 'Terreno escorregadio: −1 de distância.', 'Uma multidão atrapalha: −1 de distância.', 'Um atalho aparece: +1 de distância!', 'Um portão se fecha atrás do grupo: +1 de distância!'];
  function normalizar(x) {
    if (!x || typeof x !== 'object' || !x.ativa) return { ativa: false, nome: '', dist: 5, vel: 'igual', rodada: 0, log: [], fim: '' };
    return { ativa: true, nome: String(x.nome || 'Perseguidores').slice(0, 60), dist: lim(parseInt(x.dist, 10) || 5, 0, 10), vel: VEL[x.vel] ? x.vel : 'igual', rodada: lim(parseInt(x.rodada, 10) || 0, 0, 99), log: (Array.isArray(x.log) ? x.log : []).slice(0, 30).map((l) => String(l).slice(0, 200)), fim: ['fugiu', 'alcancado'].includes(x.fim) ? x.fim : '' };
  }
  const db = () => { const c = camp(); if (!c.perseguicao || typeof c.perseguicao !== 'object') c.perseguicao = normalizar(null); return c.perseguicao; };
  function iniciar(nome, dist, vel) {
    const c = camp();
    c.perseguicao = normalizar({ ativa: true, nome, dist: dist == null || dist === '' ? 5 : dist, vel });
    RPG.diario.registrar(`🏃 Perseguição! ${c.perseguicao.nome} (distância ${c.perseguicao.dist}/10).`);
  }
  // bônus do grupo: transporte, moral, exaustão
  function bonus() {
    const c = camp();
    let b = 0;
    if (RPG.transporte && RPG.transporte.db().lista.some((v) => v.ativo && v.saude > 0)) b += 2;
    if (RPG.acampamento) b += RPG.acampamento.modMoral(RPG.acampamento.db());
    if (c.mapa && RPG.viagem.exausto(c, c.mapa)) b -= 2;
    if (RPG.transporte && RPG.transporte.sobrecarga(c)) b -= 1;
    return b;
  }
  const ACOES = {
    correr: { rot: '🏃 Correr', dica: 'Seguro: d20, avança 0 a 2.', fazer: (r) => (r >= 15 ? 2 : r >= 8 ? 1 : r >= 4 ? 0 : -1) },
    atalho: { rot: '🌿 Atalho arriscado', dica: 'Pode render muito ou nada.', fazer: (r) => (r >= 14 ? 3 : r >= 8 ? 0 : -2) },
    esconder: { rot: '🫥 Esconder-se', dica: 'Só funciona com distância 3 ou mais.', fazer: (r, dist) => (dist < 3 ? -1 : r >= 14 ? 4 : r >= 9 ? 1 : -1) },
  };
  function rodada(chave, salvar) {
    const P = db();
    const c = camp();
    const a = ACOES[chave];
    const b = bonus();
    const r = d(20) + b;
    let g = a.fazer(r, P.dist);
    const ganho = VEL[P.vel][1][d(3) - 1];
    let linha = `Rodada ${P.rodada + 1}: ${a.rot} [d20 ${r - b}${b ? (b > 0 ? ' +' + b : ' −' + Math.abs(b)) : ''}] → ${g >= 0 ? '+' : ''}${g}; ${P.nome} ${ganho ? 'ganha ' + ganho : 'não ganha terreno'}.`;
    P.dist = lim(P.dist + g - ganho, 0, 10);
    if (d(6) === 1) { const o = OBST[d(OBST.length) - 1]; P.dist = lim(P.dist + (o.includes('+1') ? 1 : -1), 0, 10); linha += ' ⚠️ ' + o; }
    P.rodada += 1;
    P.log.unshift(linha);
    RPG.relogio.avancar(c, 5);
    if (P.dist >= 10) { P.fim = 'fugiu'; RPG.diario.registrar(`🏃 O grupo escapou de ${P.nome}!`); }
    else if (P.dist <= 0) { P.fim = 'alcancado'; RPG.diario.registrar(`💥 ${P.nome} alcançou o grupo!`); }
    salvar();
  }
  function card(salvar, redesenhar) {
    const P = db();
    if (!P.ativa) {
      const nome = h('input', { type: 'text', placeholder: 'Quem persegue (ex.: Lobos famintos)' });
      const vel = h('select', { class: 'sel' }, ...Object.entries(VEL).map(([k, [n]]) => h('option', { value: k, selected: k === 'igual' }, n)));
      const dist = h('input', { type: 'number', min: 1, max: 9, value: 5, class: 'we-peso', 'aria-label': 'Distância inicial' });
      return h('section', { class: 'or-card' }, h('h3', {}, '🏃 Perseguição e fuga'), h('p', { class: 'dica' }, 'Quando algo vem atrás do grupo: a distância vai de 0 (alcançados) a 10 (escaparam). A cada rodada escolha como fugir.'),
        h('div', { class: 'or-linha' }, nome, vel, h('label', {}, 'Distância ', dist), h('button', { type: 'button', class: 'btn primario', onClick: () => { iniciar(nome.value.trim() || 'Perseguidores', +dist.value, vel.value); salvar(); redesenhar(); } }, '🏃 Começar')));
    }
    const fim = P.fim;
    return h('section', { class: 'or-card' }, h('h3', {}, `🏃 Perseguição: ${P.nome}`),
      h('div', { class: 'ps-pista' }, h('span', {}, '💥'), h('div', { class: 'ps-barra', role: 'img', 'aria-label': `Distância ${P.dist} de 10` }, h('i', { style: `left:${P.dist * 10}%` }, '🏃')), h('span', {}, '🏁')),
      h('small', { class: 'dica' }, `Distância ${P.dist}/10 · ${VEL[P.vel][0]} que o grupo · bônus do grupo ${bonus() >= 0 ? '+' : ''}${bonus()}`),
      fim ? h('div', { class: 'or-resp ' + (fim === 'fugiu' ? 'or-sim' : 'or-nao') }, fim === 'fugiu' ? 'ESCAPARAM!' : 'ALCANÇADOS!') : h('div', { class: 'or-linha' }, ...Object.entries(ACOES).map(([k, a]) => h('button', { type: 'button', class: 'btn pequeno', title: a.dica, onClick: () => { rodada(k, salvar); redesenhar(); } }, a.rot))),
      h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn-mini', onClick: () => { camp().perseguicao = normalizar(null); salvar(); redesenhar(); } }, fim ? 'Encerrar' : 'Cancelar perseguição')),
      ...P.log.slice(0, 6).map((l) => h('small', { class: 'dica' }, l)));
  }
  RPG.perseguicao = { normalizar, iniciar, db, card, bonus, VEL };
})();
