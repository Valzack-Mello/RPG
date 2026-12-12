// Agenda: os personagens (NPCs) que o grupo já conheceu. O afeto é do grupo todo e as informações aparecem aos poucos:
// o personagem descobre perguntando (se o afeto for alto o bastante) ou dando presentes.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { norm } = RPG;
  const h = (t, p, ...k) => RPG.h(t, p, ...k.filter((x) => x != null && x !== false)); // o h() do app não ignora null
  const camp = () => RPG.getCamp();
  const dia = () => (camp().relogio || {}).dia || 1;
  const ach = (id) => (id && RPG.wiki ? RPG.wiki.achaEntrada(id) : null);
  const cabe = (c) => (c.agenda && typeof c.agenda === 'object' ? c.agenda : (c.agenda = {}));

  // o que dá para descobrir: [chave, rótulo, nível mínimo (posição na lista de níveis), função que devolve o texto]
  const FATOS = [
    ['profissao', 'Profissão', 1, (e) => e.profissao || ''],
    ['idade', 'Idade', 1, (e) => (e.idade ? e.idade + ' anos' : '')],
    ['genero', 'Gênero', 1, (e) => e.genero || ''],
    ['personalidade', 'Personalidade', 1, (e) => e.personalidade || ''],
    ['local', 'Costuma estar em', 1, (e) => ((ach(e.localRef) || {}).nome || '')],
    ['aniversario', 'Aniversário', 2, (e) => e.aniversario || ''],
    ['estado', 'Estado civil', 2, (e) => (e.estadoCivil ? e.estadoCivil + (ach(e.parceiro) ? ' com ' + ach(e.parceiro).nome : '') : 'Solteiro')],
    ['pres:ama', '💖 Ama', 2, (e) => listaPres(e, 'ama')],
    ['pres:gosta', '🙂 Gosta', 2, (e) => listaPres(e, 'gosta')],
    ['pres:naogosta', '😒 Não gosta', 3, (e) => listaPres(e, 'naogosta')],
    ['pres:odeia', '🤢 Odeia', 3, (e) => listaPres(e, 'odeia')],
    ['casa', 'Mora em', 2, (e) => ((ach(e.residenciaRef) || {}).nome || '')],
    ['rotina', 'Rotina', 3, (e) => ((e.rotina || []).length || (e.livre || []).length || e.sono ? '*' : '')],
  ];
  const listaPres = (e, k) => ((e.presentes || {})[k] || []).map((id) => (ach(id) || {}).nome).filter(Boolean).join(', ');

  const reg = (id) => cabe(camp())[id] || null;
  function nivel(ent, pts) {
    const l = RPG.afetoNiveis(ent).slice().sort((a, b) => a.pts - b.pts);
    let idx = 0;
    l.forEach((n, i) => { if (pts >= n.pts) idx = i; });
    return { idx, atual: l[idx], prox: l[idx + 1] || null, total: l.length };
  }
  const nomePt = (ent, idx) => { const l = RPG.afetoNiveis(ent).slice().sort((a, b) => a.pts - b.pts); return (l[Math.min(idx, l.length - 1)] || {}).nome || ''; };
  const hist = (r, txt) => { r.hist = r.hist || []; r.hist.unshift({ dia: dia(), txt }); if (r.hist.length > 60) r.hist.length = 60; };

  // o grupo conheceu este personagem (primeira vez que o vê, fala ou recebe missão dele)
  function conhecer(id, onde) {
    const ent = ach(id);
    if (!ent || reg(id)) return false;
    const r = (cabe(camp())[id] = { pts: ent.afetoInicial || 0, desde: { dia: dia(), onde: onde || '' }, fatos: {}, itens: {}, hist: [], nota: '' });
    hist(r, onde ? 'Conheceram-se: ' + onde : 'Conheceram-se');
    RPG.toast('📖 Agenda: você conheceu ' + ent.nome);
    return true;
  }
  function ganhar(id, n, motivo) {
    const ent = ach(id);
    if (!ent || !n) return;
    conhecer(id, '');
    const r = reg(id);
    const antes = nivel(ent, r.pts).idx;
    r.pts = Math.max(0, r.pts + n);
    const dep = nivel(ent, r.pts);
    hist(r, (n > 0 ? '+' : '') + n + ' de afeto' + (motivo ? ': ' + motivo : ''));
    if (dep.idx !== antes) { hist(r, (dep.idx > antes ? '⬆ ' : '⬇ ') + 'Agora é ' + dep.atual.nome); RPG.toast((dep.idx > antes ? '💞 ' : '💔 ') + ent.nome + ': ' + dep.atual.nome); }
  }
  // onde o personagem está agora. Ordem: horário fixo → sono (na residência) → lugar de sempre; se o lugar de sempre
  // estiver fechado (ou não existir), ele passa o tempo livre num lugar sorteado da lista (o sorteio muda a cada 2 horas)
  const hm = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : -1; };
  const dentro = (min, a, b) => a >= 0 && b >= 0 && (a === b || (a < b ? min >= a && min < b : min >= a || min < b));
  function sorteio(seed) { // número de 0 a 1, sempre o mesmo para a mesma semente
    let x = 2166136261;
    for (let i = 0; i < seed.length; i++) { x ^= seed.charCodeAt(i); x = Math.imul(x, 16777619); }
    x ^= x >>> 15; x = Math.imul(x, 2246822507); x ^= x >>> 13;
    return ((x >>> 0) % 100000) / 100000;
  }
  function estado(ent, c) {
    const C = c || camp();
    const r = C.relogio || {};
    const min = r.min || 0, d = r.dia || 1;
    for (const t of ent.rotina || []) if (t.localRef && dentro(min, hm(t.de), hm(t.ate))) return { tipo: 'trabalho', local: t.localRef };
    if (ent.residenciaRef && ent.sono && dentro(min, hm(ent.sono.de), hm(ent.sono.ate))) return { tipo: 'sono', local: ent.residenciaRef };
    const base = ent.localRef ? ach(ent.localRef) : null;
    const fechado = base && base.horario && RPG.relogio.estaAberto && !RPG.relogio.estaAberto(base.horario, min);
    const livre = (ent.livre || []).filter((x) => x.localRef);
    if (livre.length && (!base || fechado)) {
      const tot = livre.reduce((a, x) => a + (x.peso || 1), 0);
      let v = sorteio(`${ent.id}|${d}|${Math.floor(min / 120)}`) * tot;
      for (const x of livre) { v -= x.peso || 1; if (v < 0) return { tipo: 'livre', local: x.localRef }; }
      return { tipo: 'livre', local: livre[0].localRef };
    }
    return { tipo: 'base', local: ent.localRef || ent.residenciaRef || '' };
  }
  const onde = (ent, c) => estado(ent, c).local;
  // bater na porta da residência: { atende, motivo, acordou }
  function bater(ent, c) {
    const C = c || camp();
    const e = estado(ent, C);
    const r = C.relogio || {};
    const sem = `${ent.id}|porta|${r.dia}|${Math.floor((r.min || 0) / 120)}`;
    if (ent.relacao === 'Inimigo') return { atende: false, motivo: 'hostil' };
    if (e.local !== ent.residenciaRef) return { atende: false, motivo: 'fora' };
    const reg1 = reg(ent.id);
    const idx = reg1 ? nivel(ent, reg1.pts).idx : 0;
    if (e.tipo === 'sono') return { atende: sorteio(sem) < 0.2 + 0.05 * idx, motivo: 'sono', acordou: true };
    return { atende: sorteio(sem) < Math.min(0.95, 0.55 + 0.1 * idx), motivo: 'casa' };
  }

  // reação a um presente: 'ama' | 'gosta' | 'naogosta' | 'odeia' | 'neutro'
  const reacao = (ent, itemId) => (RPG.PRESENTES.find(([k]) => ((ent.presentes || {})[k] || []).includes(itemId)) || ['neutro'])[0];

  function darPresente(ent, depois) {
    const C = camp();
    const f = C.grupo.find((x) => x.id === C.ativo) || C.grupo[0];
    const B = RPG.blocos;
    const lista = [];
    for (const bloco of [B.blocoItens(f), B.blocoArmas(f)].filter(Boolean)) for (const it of bloco.itens || []) if (it.wikiId) lista.push({ bloco, it });
    const r = reg(ent.id);
    if (r.presente && r.presente.dia === dia()) return RPG.toast(ent.nome + ' já recebeu um presente hoje.');
    let fechar;
    const corpo = lista.length
      ? h('div', { class: 'tipos' }, lista.map(({ bloco, it }) => h('button', { type: 'button', class: 'tipo', onClick: () => {
          fechar();
          bloco.itens.splice(bloco.itens.indexOf(it), 1);
          if (B.desfazerBonus) B.desfazerBonus(f, it.id);
          B.recalcularVida(f);
          const k = reacao(ent, it.wikiId);
          const P = RPG.PRESENTES.find(([x]) => x === k);
          const pts = P ? P[2] : 0;
          r.presente = { dia: dia() };
          r.itens[it.wikiId] = k;
          const frase = { ama: 'adorou!', gosta: 'gostou.', naogosta: 'não gostou muito.', odeia: 'odiou!', neutro: 'recebeu sem muita emoção.' }[k];
          hist(r, `🎁 ${it.nome}: ${ent.nome} ${frase}`);
          if (pts) ganhar(ent.id, pts, 'presente (' + it.nome + ')'); else RPG.toast(`🎁 ${ent.nome} ${frase}`);
          if (RPG.mudouCampanha) RPG.mudouCampanha();
          depois();
        } }, h('div', { class: 'tipo-txt' }, h('strong', {}, it.nome)))))
      : h('p', { class: 'vazio' }, f.nome + ' não tem itens da Wiki na mochila.');
    fechar = RPG.modal({ titulo: '🎁 Dar presente a ' + ent.nome, corpo, botoes: [{ texto: 'Cancelar' }] });
  }

  function render(container, c, o) {
    const ag = cabe(c);
    let sel = null, filtro = 'todos', busca = '';
    const conhecidos = () => Object.keys(ag).map((id) => ({ id, ent: ach(id), r: ag[id] })).filter((x) => x.ent);
    const lista = h('div', { class: 'ag-lista' });
    const ficha = h('div', { class: 'ag-ficha' });
    const tela = (txt) => h('span', { class: 'tag-chip' }, txt);

    function filtrar() {
      const q = norm(busca);
      return conhecidos().filter((x) => {
        const n = nivel(x.ent, x.r.pts);
        if (q && !norm(x.ent.nome).includes(q)) return false;
        if (filtro === 'amigos') return n.idx >= 2;
        if (filtro === 'romance') return RPG.ESTADOS_PAR.includes(x.ent.estadoCivil) && x.r.fatos.estado;
        if (filtro === 'rivais') return x.ent.relacao === 'Rival' || x.ent.relacao === 'Inimigo';
        return true;
      }).sort((a, b) => b.r.pts - a.r.pts);
    }
    function desenhaLista() {
      const itens = filtrar();
      lista.replaceChildren(...(itens.length ? itens.map((x) => {
        const n = nivel(x.ent, x.r.pts);
        return h('button', { type: 'button', class: 'ag-item' + (x.id === sel ? ' ativo' : ''), onClick: () => ((sel = x.id), desenhaLista(), desenhaFicha()) },
          x.ent.imagem ? h('img', { class: 'ag-foto', src: x.ent.imagem, alt: '' }) : h('span', { class: 'ag-foto vazio-foto' }, '👤'),
          h('span', { class: 'ag-nome' }, h('strong', {}, x.ent.nome), h('small', {}, n.atual.nome + ' · ' + x.r.pts + ' pts')));
      }) : [h('p', { class: 'vazio' }, conhecidos().length ? 'Ninguém neste filtro.' : 'Você ainda não conheceu ninguém. Visite lugares e fale com as pessoas.')]));
    }
    function fato(ent, r, f) {
      const [k, rot, min, get] = f;
      const txt = get(ent);
      if (!txt && k !== 'estado') return null;
      const n = nivel(ent, r.pts);
      const sabe = !!r.fatos[k];
      let valor;
      if (sabe) {
        if (k === 'rotina') valor = h('div', { class: 'ag-rotina' },
          (ent.rotina || []).map((t) => h('div', {}, '🕐 ' + t.de + '–' + t.ate + ' · ' + ((ach(t.localRef) || {}).nome || '?'))),
          ent.sono && ent.residenciaRef ? h('div', {}, '🌙 Dorme ' + ent.sono.de + '–' + ent.sono.ate + ' · ' + ((ach(ent.residenciaRef) || {}).nome || '?')) : null,
          (ent.livre || []).length ? h('div', {}, '🎲 Tempo livre: ' + ent.livre.map((x) => (ach(x.localRef) || {}).nome).filter(Boolean).join(', ')) : null);
        else valor = h('span', {}, txt || '—');
      } else valor = h('button', { type: 'button', class: 'btn pequeno', onClick: () => {
        if (n.idx < min) return RPG.toast(`${ent.nome} ainda não confia em você para falar disso (precisa ser ${nomePt(ent, min)}).`);
        r.fatos[k] = 1; hist(r, '💬 Perguntou: ' + rot.replace(/^\S+\s/, ''));
        if (RPG.mudouCampanha) RPG.mudouCampanha();
        desenhaFicha();
      } }, '❔ Perguntar');
      return h('div', { class: 'ag-fato' + (sabe ? '' : ' oculto') }, h('span', { class: 'ag-rot' }, rot), valor);
    }
    function desenhaFicha() {
      const x = conhecidos().find((y) => y.id === sel);
      if (!x) return ficha.replaceChildren(h('p', { class: 'vazio' }, 'Escolha um personagem da lista.'));
      const { ent, r } = x;
      const n = nivel(ent, r.pts);
      const pct = n.prox ? Math.round(((r.pts - n.atual.pts) / Math.max(1, n.prox.pts - n.atual.pts)) * 100) : 100;
      const agora = ach(onde(ent));
      const descobertos = Object.keys(r.itens || {}).map((id) => ({ it: ach(id), k: r.itens[id] })).filter((y) => y.it && !r.fatos['pres:' + y.k]);
      ficha.replaceChildren(...[
        h('div', { class: 'ag-topo' },
          ent.imagem ? h('img', { class: 'ag-retrato', src: ent.imagem, alt: '' }) : null,
          h('div', { class: 'ag-id' },
            h('h3', {}, ent.nome),
            h('div', { class: 'ag-chips' }, h('span', { class: 'rel-chip rel-' + norm(ent.relacao || 'Desconhecido') }, ent.relacao || 'Desconhecido'), tela('💞 ' + n.atual.nome),
              r.fatos.estado && ent.estadoCivil ? tela(ent.estadoCivil + (ach(ent.parceiro) ? ' com ' + ach(ent.parceiro).nome : '')) : null),
            h('div', { class: 'ag-barra', title: r.pts + ' pontos' + (n.prox ? ' · faltam ' + (n.prox.pts - r.pts) + ' para ' + n.prox.nome : '') }, h('span', { style: `width:${pct}%` })),
            h('small', { class: 'dica' }, r.pts + ' pts' + (n.prox ? ` · próximo: ${n.prox.nome} (${n.prox.pts})` : ' · nível máximo')),
            h('small', { class: 'dica' }, `Conhecido no dia ${r.desde.dia}` + (r.desde.onde ? ' · ' + r.desde.onde : '')),
            r.fatos.local || r.fatos.rotina || r.fatos.casa ? h('small', { class: 'dica' }, 'Agora (provável): ' + (agora ? agora.nome : 'não sei') ) : null,
            h('div', { class: 'ag-btns' }, h('button', { type: 'button', class: 'btn pequeno', onClick: () => darPresente(ent, () => (desenhaLista(), desenhaFicha())) }, '🎁 Dar presente')))),
        ent.descricao && r.fatos.personalidade ? h('p', { class: 'we-desc' }, ent.descricao) : null,
        h('div', { class: 'ag-fatos' }, FATOS.map((f) => fato(ent, r, f)).filter(Boolean)),
        descobertos.length ? h('div', { class: 'ag-desc' }, h('strong', {}, 'Reações já vistas'), descobertos.map((y) => h('div', {}, ((RPG.PRESENTES.find(([k]) => k === y.k) || [0, '😐 Neutro'])[1]) + ' — ' + y.it.nome))) : null,
        h('label', { class: 'we-linha esp-campo' }, h('span', { class: 'esp-rot' }, 'Suas notas'), (() => { const t = h('textarea', { class: 'we-desc-in', rows: 3, placeholder: 'O que você quer lembrar sobre ' + ent.nome, onInput: (e) => { r.nota = e.target.value; o.mudou(); } }); t.value = r.nota || ''; return t; })()),
        h('div', { class: 'ag-hist' }, h('strong', {}, 'Histórico'), (r.hist || []).slice(0, 15).map((l) => h('div', { class: 'ag-linha' }, h('small', {}, 'Dia ' + l.dia), ' ' + l.txt)))
      ].filter(Boolean));
    }
    const filtros = [['todos', 'Todos'], ['amigos', 'Amigos'], ['romance', 'Romance'], ['rivais', 'Rivais']];
    const barra = h('div', { class: 'ag-filtros' }, filtros.map(([k, t]) => h('button', { type: 'button', class: 'btn pequeno' + (k === filtro ? ' ativo' : ''), onClick: (e) => { filtro = k; [...barra.children].forEach((b) => b.classList.toggle('ativo', b === e.currentTarget)); desenhaLista(); } }, t)));
    const campoBusca = h('input', { type: 'search', class: 'sel', placeholder: 'Buscar…', 'aria-label': 'Buscar na agenda', onInput: (e) => ((busca = e.target.value), desenhaLista()) });
    RPG.mudouCampanha = () => o.mudou();
    const prim = conhecidos()[0];
    if (prim) sel = prim.id;
    desenhaLista(); desenhaFicha();
    container.replaceChildren(h('section', { class: 'agenda' }, h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, 'Agenda'), h('span', { class: 'dica' }, 'Quem você já conheceu. O que você sabe de cada um cresce com o afeto, os presentes e as conversas.')),
      h('div', { class: 'ag-corpo' }, h('aside', { class: 'ag-esq' }, campoBusca, barra, lista), ficha)));
  }

  RPG.agenda = { render, conhecer, ganhar, onde, estado, bater, nivel, reg, reacao };
})();
