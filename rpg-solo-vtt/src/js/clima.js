// Clima automático por estação: a cada dia que passa o tempo pode mudar (sorteio com pesos da estação). Dados: camp.mapa.climaAuto (liga/desliga).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const NOMES = { '': '☀️ Céu limpo', chuva: '🌧️ Chuva', tempestade: '⛈️ Tempestade', neblina: '🌫️ Neblina', neve: '❄️ Neve', acida: '☣️ Chuva ácida' };
  // pesos: [limpo, chuva, tempestade, neblina, neve]
  const CHAVES = ['', 'chuva', 'tempestade', 'neblina', 'neve'];
  const TABELA = { primavera: [50, 30, 5, 15, 0], verao: [65, 10, 15, 10, 0], outono: [35, 30, 10, 25, 0], inverno: [30, 0, 10, 20, 40] };
  const estacao = (c) => (RPG.mapaExtra && RPG.mapaExtra.estacaoDe(c)) || '';
  function sortear(est) {
    const pesos = TABELA[est] || TABELA.primavera;
    let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pesos.length; i++) { r -= pesos[i]; if (r < 0) return CHAVES[i]; }
    return '';
  }
  const mundoMandando = (mp) => !!(mp.mundo && Array.isArray(mp.mundo.ativos) && RPG.mundo && mp.mundo.ativos.some((a) => { const e = RPG.mundo.EVENTOS.find((x) => x.id === a.tipo); return e && e.clima; }));
  function aoPassarDias(c, n) {
    const mp = c.mapa;
    if (!mp || !mp.climaAuto || mundoMandando(mp)) return;
    const antes = mp.clima || '';
    let novo = antes;
    for (let i = 0; i < Math.min(n, 10); i++) if (Math.random() < 0.55) novo = sortear(estacao(c));
    if (novo !== antes) { mp.clima = novo; RPG.diario.registrar(`🌦️ O tempo mudou: ${NOMES[novo].replace(/^\S+\s/, '')}.`); if (RPG.mapaProv) RPG.mapaProv(); }
  }
  // modificador nas atividades do fogo: tempo ruim atrapalha; terreno de facção hostil/aliada também
  function modFogo(c) {
    const mp = c.mapa || {};
    let m = mp.clima === 'tempestade' || mp.clima === 'neve' || mp.clima === 'acida' ? -1 : 0;
    const t = mp.grupo && RPG.mundo ? RPG.mundo.faccaoEm(mp, mp.grupo) : null;
    if (t) m += t.rel >= 2 ? 1 : t.rel <= -1 ? -1 : 0;
    return m;
  }
  function card(salvar, redesenhar) {
    const c = RPG.getCamp();
    const mp = c.mapa;
    if (!mp) return h('section', { class: 'or-card' }, h('h3', {}, '🌦️ Clima'), h('p', { class: 'vazio' }, 'Abra o Mapa uma vez para liberar o clima.'));
    const est = estacao(c);
    const E = RPG.mapaExtra && RPG.mapaExtra.ESTACOES[est];
    const m = modFogo(c);
    return h('section', { class: 'or-card' }, h('h3', {}, '🌦️ Clima e estação'),
      h('div', { class: 'cl-linha' }, h('b', {}, NOMES[mp.clima || ''] || '—'), h('span', { class: 'dica' }, E ? E.nome : 'estação desligada (ligue em Mapa › Ambiente)')),
      h('label', { class: 'or-auto' }, h('input', { type: 'checkbox', checked: !!mp.climaAuto, onChange: (e) => { mp.climaAuto = e.target.checked; salvar(); redesenhar(); } }), ' Clima muda sozinho a cada dia, conforme a estação'),
      h('div', { class: 'cl-linha' }, h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const n = sortear(est); mp.clima = n; salvar(); RPG.diario.registrar('🌦️ O tempo mudou: ' + NOMES[n].replace(/^\S+\s/, '') + '.'); redesenhar(); } }, '🎲 Sortear o tempo agora')),
      h('p', { class: 'dica' }, m ? `Nas atividades do fogo: ${m > 0 ? '+' : ''}${m} (tempo e território).` : 'Tempo e território não atrapalham as atividades do fogo.'));
  }
  RPG.clima = { NOMES, TABELA, sortear, aoPassarDias, modFogo, card, estacao };
})();
