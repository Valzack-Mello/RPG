// Registro do Diário com busca, filtros, notas minhas, favoritos, capítulos e exportação da crônica (Markdown).
// As entradas do diário (camp.diario) ganham campos opcionais: fav (favorita), nota (escrita por você), cap (título de capítulo).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const sem = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const FILTROS = [
    { id: 'todos', rot: 'Todos', teste: () => true },
    { id: 'fav', rot: '⭐ Favoritos', teste: (e) => !!e.fav },
    { id: 'nota', rot: '✍️ Minhas notas', teste: (e) => !!e.nota || !!e.cap },
    { id: 'oraculo', rot: '🔮 Oráculo', teste: (e) => e.texto.startsWith('🔮') },
    { id: 'grupo', rot: '🔥 Grupo', teste: (e) => /^(🔥|💪|🤒|🐎|🏃|🛏️|✨|⚠️)/u.test(e.texto) },
    { id: 'explor', rot: '🗝️ Exploração', teste: (e) => /^(🗝️|🔨|🌿|🌦️)/u.test(e.texto) },
    { id: 'mundo', rot: '🌍 Mundo', teste: (e) => /^(🌍|🏴)/u.test(e.texto) },
    { id: 'ouro', rot: '💰 Ouro', teste: (e) => /^[+−-]\d/.test(e.texto) },
    { id: 'missao', rot: '📜 Missões', teste: (e) => /miss[ãa]o|etapa|prazo/i.test(e.texto) },
  ];
  const hora = (m) => (RPG.relogio && RPG.relogio.hora ? RPG.relogio.hora(m) : '');
  const MAX = 1000;

  function nova(tipo, texto) {
    const c = camp();
    c.diario = c.diario || [];
    const e = { id: RPG.uid(), dia: c.relogio.dia, min: c.relogio.min, texto: String(texto).slice(0, 2000) };
    if (tipo === 'nota') e.nota = true;
    if (tipo === 'cap') { e.cap = true; e.fav = true; }
    c.diario.unshift(e);
    c.diario = c.diario.slice(0, MAX);
    return e;
  }

  function exportar(somenteDestaques) {
    const c = camp();
    const lista = [...(c.diario || [])].reverse().filter((e) => !somenteDestaques || e.fav || e.nota || e.cap);
    const linhas = [`# Crônica — ${c.nome || 'Campanha'}`, ''];
    let diaAtual = -1;
    for (const e of lista) {
      if (e.cap) { linhas.push('', `## 🎬 ${e.texto}`, ''); diaAtual = -1; continue; }
      if (e.dia !== diaAtual) { diaAtual = e.dia; linhas.push('', `### Dia ${e.dia}`, ''); }
      linhas.push(`- ${hora(e.min)} ${e.fav ? '⭐ ' : ''}${e.nota ? '✍️ ' : ''}${e.texto.replace(/\n+/g, ' ')}`);
    }
    const blob = new Blob([linhas.join('\n') + '\n'], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cronica-' + String(c.nome || 'campanha').replace(/[^\w\-]+/g, '_').slice(0, 30) + '.md';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return lista.length;
  }

  function secao(c, ctx) {
    const raiz = h('section', { class: 'cn-secao' });
    const est = { busca: '', filtro: 'todos', n: 60 };
    const salvar = () => ctx.mudou();

    function editor(tipo, e) {
      const area = h('textarea', { rows: tipo === 'cap' ? 2 : 5, class: 'cn-area', placeholder: tipo === 'cap' ? 'Título do capítulo (ex.: Capítulo 2 — A estrada do norte)' : 'O que aconteceu? O que o personagem pensa ou sente?' }, e ? e.texto : '');
      RPG.modal({ titulo: tipo === 'cap' ? '🎬 Novo capítulo' : e ? '✎ Editar nota' : '✍️ Nova nota', corpo: h('div', { class: 'ml-form' }, area),
        botoes: [{ texto: 'Cancelar' }, { texto: 'Salvar', tipo: 'primario', onClick: () => {
          const t = area.value.trim(); if (!t) return;
          if (e) e.texto = t.slice(0, 2000); else nova(tipo, t);
          salvar(); desenhar();
        } }] });
      setTimeout(() => area.focus(), 50);
    }
    function desenhar() {
      const f = FILTROS.find((x) => x.id === est.filtro) || FILTROS[0];
      const q = sem(est.busca);
      const todas = (c.diario || []).filter((e) => f.teste(e) && (!q || sem(e.texto).includes(q)));
      const vistas = todas.slice(0, est.n);
      raiz.replaceChildren(
        h('h3', {}, 'Registro'),
        h('div', { class: 'cn-barra' },
          h('input', { type: 'search', class: 'cn-busca', placeholder: '🔎 Buscar no registro…', value: est.busca, 'aria-label': 'Buscar no registro', onInput: (e) => { est.busca = e.target.value; est.n = 60; desenharLista(); } }),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => editor('nota') }, '✍️ Nova nota'),
          h('button', { type: 'button', class: 'btn pequeno', title: 'Marca o começo de um capítulo ou sessão', onClick: () => editor('cap') }, '🎬 Novo capítulo'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => {
            RPG.modal({ titulo: '📄 Exportar crônica', corpo: h('p', {}, 'Gera um arquivo de texto (.md) com a história da campanha, organizada por capítulo e por dia.'),
              botoes: [{ texto: 'Cancelar' }, { texto: 'Só favoritos, notas e capítulos', onClick: () => RPG.toast(`Crônica exportada (${exportar(true)} linhas).`) }, { texto: 'Tudo', tipo: 'primario', onClick: () => RPG.toast(`Crônica exportada (${exportar(false)} linhas).`) }] });
          } }, '📄 Exportar crônica')),
        h('div', { class: 'cn-chips' }, ...FILTROS.map((x) => h('button', { type: 'button', class: 'cn-chip' + (x.id === est.filtro ? ' ativo' : ''), onClick: () => { est.filtro = x.id; est.n = 60; desenhar(); } }, x.rot))),
        h('div', { class: 'cn-lista' }));
      desenharLista();
    }
    function desenharLista() {
      const alvo = raiz.querySelector('.cn-lista');
      if (!alvo) return;
      const f = FILTROS.find((x) => x.id === est.filtro) || FILTROS[0];
      const q = sem(est.busca);
      const todas = (c.diario || []).filter((e) => f.teste(e) && (!q || sem(e.texto).includes(q)));
      const vistas = todas.slice(0, est.n);
      alvo.replaceChildren(...(vistas.length ? vistas.map((e) => e.cap
        ? h('div', { class: 'cn-cap' }, h('span', {}, '🎬 ' + e.texto), h('small', {}, `Dia ${e.dia} · ${hora(e.min)}`), h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Editar capítulo', onClick: () => editor('cap', e) }, '✎'), h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover capítulo', onClick: () => { c.diario.splice(c.diario.indexOf(e), 1); salvar(); desenhar(); } }, '✕'))
        : h('div', { class: 'cn-item' + (e.nota ? ' nota' : '') + (e.fav ? ' fav' : '') },
          h('small', { class: 'cn-quando' }, `Dia ${e.dia} · ${hora(e.min)}`),
          h('span', { class: 'cn-txt' }, e.nota ? '✍️ ' + e.texto : e.texto),
          h('button', { type: 'button', class: 'btn-mini', title: e.fav ? 'Tirar dos favoritos' : 'Favoritar', 'aria-label': 'Favoritar', onClick: () => { e.fav = !e.fav; salvar(); desenhar(); } }, e.fav ? '⭐' : '☆'),
          e.nota ? h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Editar nota', onClick: () => editor('nota', e) }, '✎') : null,
          e.nota ? h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Apagar nota', onClick: () => { c.diario.splice(c.diario.indexOf(e), 1); salvar(); desenhar(); } }, '✕') : null)
      ) : [h('p', { class: 'vazio' }, (c.diario || []).length ? 'Nada encontrado com esse filtro.' : 'Os eventos importantes (missões, butim, recompensas) aparecem aqui. Você também pode escrever suas próprias notas.')]),
        ...(todas.length > est.n ? [h('button', { type: 'button', class: 'btn pequeno', onClick: () => { est.n += 100; desenharLista(); } }, `Mostrar mais (${todas.length - est.n} restantes)`)] : []));
    }
    desenhar();
    return raiz;
  }
  RPG.cronica = { secao, nova, exportar, FILTROS, MAX };
})();
