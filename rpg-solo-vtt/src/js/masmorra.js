// Masmorras em salas: um mapa de salas que se revela conforme o grupo explora. Cada sala tem um tipo (monstro, tesouro, armadilha…).
// Dados: camp.masmorra = { ativa, nome, salas:[{id,x,y,tipo,nome,lig:[ids],vista,feita,txt}], atual, log }
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const d = (n) => 1 + Math.floor(Math.random() * n);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  const camp = () => RPG.getCamp();
  const TIPOS = { entrada: ['🚪', 'Entrada'], vazia: ['⬜', 'Vazia'], monstro: ['👹', 'Criaturas'], tesouro: ['💰', 'Tesouro'], armadilha: ['🪤', 'Armadilha'], enigma: ['❓', 'Enigma'], descanso: ['🛏️', 'Descanso'], chefe: ['💀', 'Chefe'] };
  const PESOS = [['vazia', 25], ['monstro', 30], ['tesouro', 15], ['armadilha', 12], ['enigma', 8], ['descanso', 10]];
  const TEMAS = {
    cripta: { nome: 'Cripta', subs: ['dos Ossos', 'dos Sussurros', 'do Sarcófago', 'das Velas', 'do Ossuário', 'do Silêncio'] },
    caverna: { nome: 'Caverna', subs: ['do Gotejar', 'dos Cristais', 'do Eco', 'Lamacenta', 'dos Morcegos', 'Estreita'] },
    ruina: { nome: 'Ruína', subs: ['do Salão Caído', 'da Biblioteca', 'do Trono', 'da Guarda', 'do Altar', 'do Pátio'] },
    esgoto: { nome: 'Esgoto', subs: ['do Fluxo', 'das Grades', 'da Comporta', 'do Lodo', 'do Cruzamento', 'dos Ratos'] },
    laboratorio: { nome: 'Laboratório', subs: ['dos Tubos', 'do Reator', 'da Quarentena', 'das Amostras', 'do Servidor', 'de Testes'] },
  };
  const VAZIAS = ['Poeira e silêncio. Nada se mexe.', 'Restos de um acampamento antigo, há muito abandonado.', 'Marcas de garras nas paredes, mas nada à vista.', 'Um corredor largo, com ecos estranhos.', 'Móveis quebrados e teias por todo lado.'];
  const ENIGMAS = ['Uma porta com três estátuas: só uma está certa.', 'Símbolos brilham no chão e pedem uma ordem.', 'Uma voz pergunta: “o que cresce quando se come, mas morre quando se bebe?”'];
  const ARMADILHAS = ['Um piso falso cede!', 'Dardos saem da parede!', 'Uma lâmina oscila do teto!', 'Gás venenoso escapa de um cano!'];
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  function normalizar(x) {
    if (!x || typeof x !== 'object' || !x.ativa || !Array.isArray(x.salas)) return { ativa: false, nome: '', salas: [], atual: '', log: [] };
    const salas = x.salas.filter((s) => s && s.id).slice(0, 40).map((s) => ({ id: String(s.id), x: lim(parseInt(s.x, 10) || 0, -40, 40), y: lim(parseInt(s.y, 10) || 0, -40, 40), tipo: TIPOS[s.tipo] ? s.tipo : 'vazia', nome: String(s.nome || 'Sala').slice(0, 60), lig: (Array.isArray(s.lig) ? s.lig : []).map(String).slice(0, 4), vista: !!s.vista, feita: !!s.feita, txt: String(s.txt || '').slice(0, 400) }));
    const ids = new Set(salas.map((s) => s.id));
    for (const s of salas) s.lig = s.lig.filter((i) => ids.has(i));
    return { ativa: !!salas.length, nome: String(x.nome || 'Masmorra').slice(0, 60), salas, atual: ids.has(x.atual) ? x.atual : (salas[0] || {}).id || '', log: (Array.isArray(x.log) ? x.log : []).slice(0, 30).map((l) => String(l).slice(0, 300)) };
  }
  const db = () => { const c = camp(); if (!c.masmorra || typeof c.masmorra !== 'object') c.masmorra = normalizar(null); return c.masmorra; };

  function gerar(n, tema) {
    const T = TEMAS[tema] || TEMAS.cripta;
    const salas = [{ id: RPG.uid(), x: 0, y: 0, tipo: 'entrada', nome: 'Entrada da ' + T.nome, lig: [], vista: true, feita: true, txt: 'A porta pesada range atrás de vocês.' }];
    const em = (x, y) => salas.find((s) => s.x === x && s.y === y);
    const lig = (a, b) => { if (!a.lig.includes(b.id)) { a.lig.push(b.id); b.lig.push(a.id); } };
    let tent = 0;
    while (salas.length < n && tent++ < 500) {
      const base = pick(salas);
      const [dx, dy] = pick(DIR);
      if (em(base.x + dx, base.y + dy)) continue;
      const s = { id: RPG.uid(), x: base.x + dx, y: base.y + dy, tipo: 'vazia', nome: '', lig: [], vista: false, feita: false, txt: '' };
      salas.push(s); lig(base, s);
    }
    // laços: algumas ligações extras entre salas vizinhas
    for (const a of salas) for (const [dx, dy] of DIR) { const b = em(a.x + dx, a.y + dy); if (b && !a.lig.includes(b.id) && Math.random() < 0.18) lig(a, b); }
    // distância a partir da entrada → chefe na mais distante
    const dist = { [salas[0].id]: 0 }; const fila = [salas[0]];
    while (fila.length) { const a = fila.shift(); for (const i of a.lig) if (dist[i] === undefined) { dist[i] = dist[a.id] + 1; fila.push(salas.find((s) => s.id === i)); } }
    const ordem = [...salas].sort((a, b) => dist[b.id] - dist[a.id]);
    const total = PESOS.reduce((s, p) => s + p[1], 0);
    for (const s of salas) {
      if (s === salas[0]) continue;
      if (s === ordem[0]) s.tipo = 'chefe';
      else { let r = Math.random() * total; for (const [t, p] of PESOS) { if ((r -= p) < 0) { s.tipo = t; break; } } }
      s.nome = `${TIPOS[s.tipo][1] === 'Vazia' ? 'Sala' : TIPOS[s.tipo][1]} ${pick(T.subs)}`;
    }
    const m = { ativa: true, nome: `${T.nome} ${pick(['Esquecida', 'Maldita', 'Profunda', 'Silenciosa', 'Antiga'])}`, salas, atual: salas[0].id, log: [] };
    camp().masmorra = m;
    RPG.diario.registrar(`🗝️ O grupo entra na masmorra: ${m.nome} (${salas.length} salas).`);
    return m;
  }
  const sala = (M, id) => M.salas.find((s) => s.id === id);
  const criaturas = () => {
    const out = [];
    for (const s of camp().wiki.secoes) for (const k of s.categorias) for (const e of [...k.entradas, ...(k.grupos || []).flatMap((g) => g.entradas)]) if (e.criatura) out.push(e);
    return out;
  };
  function ferir(f, n) { const b = (f.blocos || []).find((x) => x.auto === 'vida'); if (b) b.marcados = Math.max(1, (b.marcados || 0) - n); }
  const D = () => RPG.diario;

  // resolve o que acontece ao entrar pela primeira vez
  function resolver(M, s) {
    const f = D().ativa();
    const A = RPG.eventos.aplicar;
    const nota = (t) => { s.txt = t; M.log.unshift(`${s.nome}: ${t}`); D().registrar('🗝️ ' + s.nome + ': ' + t); };
    if (s.tipo === 'vazia' || s.tipo === 'entrada') { nota(pick(VAZIAS)); }
    else if (s.tipo === 'monstro' || s.tipo === 'chefe') {
      const cr = criaturas();
      const chefe = s.tipo === 'chefe';
      if (cr.length) {
        const e = chefe ? [...cr].sort((a, b) => (b.criatura.vida || 0) - (a.criatura.vida || 0))[0] : pick(cr);
        const q = chefe ? 1 : d(3);
        A({ criaturaRef: e.id, criaturaQtd: q }, s.nome);
        nota(`${chefe ? 'O guardião da masmorra!' : 'Criaturas atacam!'} ${q}× ${e.nome} ${q > 1 ? 'foram' : 'foi'} para a aba Batalha.`);
        RPG.toast('⚔️ Combate! Vá à aba Batalha.');
      } else nota(`${chefe ? 'O guardião da masmorra surge!' : 'Criaturas hostis!'} (Crie criaturas na Wiki e elas virão automaticamente para a Batalha.)`);
      if (chefe) { const o = 50 + d(6) * 10; if (f) { A({ ouro: o }, s.nome); } s.txt += ` Tesouro do chefe: ${o} de ouro.`; }
    } else if (s.tipo === 'tesouro') {
      const o = d(6) * 10;
      if (f) A({ ouro: o }, s.nome);
      nota(`Um baú! ${o} de ouro para ${f ? f.nome : 'o grupo'}.`);
    } else if (s.tipo === 'armadilha') {
      const r = d(20);
      if (r >= 10) nota(`${pick(ARMADILHAS)} Mas o grupo percebeu a tempo [d20 ${r}].`);
      else { const dano = d(2); (RPG.getCamp().grupo || []).forEach((p) => ferir(p, dano)); RPG.getCamp().grupo.forEach((p) => RPG.blocos.recalcularVida && RPG.blocos.recalcularVida(p)); nota(`${pick(ARMADILHAS)} Todos sofrem −${dano} de vida [d20 ${r}].`); }
    } else if (s.tipo === 'enigma') {
      const r = d(20);
      if (r >= 12) { const o = 20 + d(4) * 10; if (f) A({ ouro: o }, s.nome); nota(`${pick(ENIGMAS)} O grupo decifrou! +${o} de ouro [d20 ${r}].`); }
      else nota(`${pick(ENIGMAS)} Ninguém soube a resposta; a porta se abre assim mesmo, mas sem recompensa [d20 ${r}].`);
    } else if (s.tipo === 'descanso') {
      nota('Uma sala segura, com uma fonte e um canto seco. Dá para descansar aqui (botão abaixo).');
    }
    s.feita = true;
  }
  function entrar(M, s, salvar) {
    M.atual = s.id;
    const primeira = !s.vista;
    s.vista = true;
    RPG.relogio.avancar(camp(), 10);
    if (primeira && !s.feita) resolver(M, s);
    salvar();
  }

  function render(container, c0, o) {
    const salvar = () => o.mudou();
    const redesenhar = () => render(container, c0, o);
    const M = db();
    if (!M.ativa) {
      const n = h('input', { type: 'number', min: 5, max: 20, value: 9, class: 'we-peso', 'aria-label': 'Número de salas' });
      const t = h('select', { class: 'sel' }, ...Object.entries(TEMAS).map(([k, v]) => h('option', { value: k }, v.nome)));
      container.replaceChildren(h('div', { class: 'or-pagina' }, h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, '🗝️ Masmorra')),
        h('section', { class: 'or-card' }, h('p', { class: 'dica' }, 'Gera um mapa de salas ligadas por portas. As salas só aparecem quando o grupo chega perto; cada uma guarda uma surpresa: criaturas (vão para a Batalha), tesouros, armadilhas, enigmas e salas de descanso. A sala mais distante abriga o chefe.'),
          h('div', { class: 'or-linha' }, h('label', {}, 'Tema ', t), h('label', {}, 'Salas ', n), h('button', { type: 'button', class: 'btn primario', onClick: () => { gerar(lim(+n.value || 9, 5, 20), t.value); salvar(); redesenhar(); } }, '🎲 Gerar masmorra')))));
      return;
    }
    const atual = sala(M, M.atual);
    const visiveis = new Set();
    for (const s of M.salas) if (s.vista) { visiveis.add(s.id); s.lig.forEach((i) => visiveis.add(i)); }
    const lista = M.salas.filter((s) => visiveis.has(s.id));
    const xs = lista.map((s) => s.x), ys = lista.map((s) => s.y);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0 + 1, H = Math.max(...ys) - y0 + 1;
    const vizinhas = new Set(atual.lig);
    const cell = (s) => {
      const v = s.vista;
      const ehAtual = s.id === M.atual;
      const portas = DIR.map(([dx, dy], i) => { const o2 = M.salas.find((q) => q.x === s.x + dx && q.y === s.y + dy); return o2 && s.lig.includes(o2.id) && (v || o2.vista) ? ['▲', '▶', '▼', '◀'][i] : ''; });
      return h('button', { type: 'button', class: 'md-sala md-' + (v ? s.tipo : 'oculta') + (ehAtual ? ' atual' : '') + (vizinhas.has(s.id) && !ehAtual ? ' alcance' : ''), style: `grid-column:${s.x - x0 + 1};grid-row:${s.y - y0 + 1}`, disabled: !(vizinhas.has(s.id) || ehAtual), title: v ? s.nome : 'Sala desconhecida', 'aria-label': v ? s.nome : 'Sala desconhecida', onClick: () => { if (ehAtual) return; if (RPG.emBatalha && RPG.emBatalha()) return RPG.avisoBatalha(); entrar(M, s, salvar); redesenhar(); } },
        h('span', { class: 'md-ic' }, ehAtual ? '🧍' : v ? TIPOS[s.tipo][0] : '❔'), h('small', {}, v ? s.nome : '???'),
        ...portas.map((p, i) => (p ? h('i', { class: 'md-porta md-p' + i }, p) : null)).filter(Boolean));
    };
    const exploradas = M.salas.filter((s) => s.vista).length;
    const chefe = M.salas.find((s) => s.tipo === 'chefe');
    const descObs = atual.tipo === 'descanso' && !atual.descansou;
    container.replaceChildren(h('div', { class: 'or-pagina' },
      h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, '🗝️ ' + M.nome), h('span', { class: 'dica' }, `${exploradas}/${M.salas.length} salas exploradas${chefe && chefe.vista ? ' · chefe encontrado' : ''}`)),
      h('div', { class: 'or-grade' },
        h('div', { class: 'or-col' }, h('section', { class: 'or-card' }, h('h3', {}, 'Mapa'), h('div', { class: 'md-grade', style: `grid-template-columns:repeat(${W},minmax(86px,1fr))` }, ...lista.map(cell)), h('small', { class: 'dica' }, 'Clique numa sala ligada (brilhando) para entrar. Cada passo leva 10 minutos.'))),
        h('div', { class: 'or-col' },
          h('section', { class: 'or-card' }, h('h3', {}, `${TIPOS[atual.tipo][0]} ${atual.nome}`), h('p', {}, atual.txt || '—'),
            descObs ? h('button', { type: 'button', class: 'btn', onClick: () => { (camp().grupo || []).forEach((p) => { const b = (p.blocos || []).find((x) => x.auto === 'vida'); if (b && b.total) b.marcados = Math.min(b.total, (b.marcados || 0) + 2); }); atual.descansou = true; RPG.relogio.avancar(camp(), 60); D().registrar('🛏️ O grupo descansou na masmorra (+2 de vida).'); salvar(); redesenhar(); } }, '🛏️ Descansar aqui (+2 de vida, 1 h)') : null),
          h('section', { class: 'or-card' }, h('h3', {}, '📜 Diário da masmorra'), ...(M.log.length ? M.log.slice(0, 10).map((l) => h('div', { class: 'or-item' }, h('div', { class: 'or-item-txt' }, h('span', {}, l)))) : [h('p', { class: 'vazio' }, 'Nada ainda.')]),
            h('button', { type: 'button', class: 'btn-mini', onClick: async () => { if (await RPG.confirmar('Encerrar e apagar esta masmorra?', 'Encerrar')) { camp().masmorra = normalizar(null); salvar(); redesenhar(); } } }, 'Encerrar masmorra'))))));
  }
  RPG.masmorra = { render, gerar, normalizar, db, TIPOS };
})();
