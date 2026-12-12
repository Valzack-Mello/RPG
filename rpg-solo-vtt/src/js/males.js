// Doenças, venenos e maldições que duram DIAS (fora da batalha). Dados: ficha.males = [{id,nome,tipo,ic,dias,rest,dano,medidor,fogo,custo,nota}]
// dias = 0 → sem cura natural (maldição): só some quando tratada. Cada dia que passa: dano de vida e queda dos medidores.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const camp = () => RPG.getCamp();

  const PRESETS = [
    { nome: 'Febre do pântano', tipo: 'doença', ic: '🤒', dias: 5, dano: 0, medidor: 1, fogo: 0, custo: 15, nota: 'Calafrios e suor: os medidores caem 1 por dia.' },
    { nome: 'Veneno de aranha', tipo: 'veneno', ic: '🕷️', dias: 3, dano: 1, medidor: 0, fogo: 0, custo: 10, nota: 'O veneno queima por dentro: −1 de vida por dia (nunca mata sozinho).' },
    { nome: 'Peste cinzenta', tipo: 'doença', ic: '☠️', dias: 8, dano: 1, medidor: 1, fogo: -1, custo: 40, nota: 'Doença grave: −1 de vida e medidores caem 1 por dia.' },
    { nome: 'Frio profundo', tipo: 'doença', ic: '🥶', dias: 3, dano: 0, medidor: 1, fogo: 0, custo: 5, nota: 'O frio entrou nos ossos. Um bom fogo e descanso ajudam.' },
    { nome: 'Fraqueza', tipo: 'doença', ic: '😮‍💨', dias: 4, dano: 0, medidor: 0, fogo: -1, custo: 10, nota: '−1 nas atividades do fogo de acampamento.' },
    { nome: 'Maldição do azar', tipo: 'maldição', ic: '🌑', dias: 0, dano: 0, medidor: 0, fogo: -1, custo: 60, nota: 'Sem cura natural: precisa de um sacerdote. −1 nas atividades do fogo.' },
    { nome: 'Maldição do lobisomem', tipo: 'maldição', ic: '🐺', dias: 0, dano: 0, medidor: 0, fogo: 0, custo: 100, nota: 'Só um sacerdote poderoso remove. Na lua cheia, algo muda…' },
  ];
  const TIPOS = ['doença', 'veneno', 'maldição'];

  function normalizar(l) {
    return (Array.isArray(l) ? l : []).filter((m) => m && typeof m === 'object').slice(0, 12).map((m) => ({
      id: String(m.id || RPG.uid()), nome: String(m.nome || 'Mal').slice(0, 50), tipo: TIPOS.includes(m.tipo) ? m.tipo : 'doença', ic: String(m.ic || '🤒').slice(0, 4),
      dias: lim(parseInt(m.dias, 10) || 0, 0, 365), rest: lim(parseInt(m.rest, 10) || 0, 0, 365), dano: lim(parseInt(m.dano, 10) || 0, 0, 5), medidor: lim(parseInt(m.medidor, 10) || 0, 0, 5), fogo: lim(parseInt(m.fogo, 10) || 0, -2, 0), custo: lim(parseInt(m.custo, 10) || 0, 0, 99999), nota: String(m.nota || '').slice(0, 200),
    }));
  }
  const lista = (f) => (f.males = Array.isArray(f.males) ? f.males : (f.males = []));
  const preset = (nome) => PRESETS.find((p) => p.nome.toLowerCase() === String(nome || '').trim().toLowerCase());

  // dá o mal a uma ficha; se já tem o mesmo, só renova a duração
  function dar(f, base, dias) {
    const l = lista(f);
    const d = dias != null && dias !== '' ? Math.max(0, parseInt(dias, 10) || 0) : base.dias;
    const ja = l.find((m) => m.nome === base.nome);
    if (ja) { ja.rest = d; ja.dias = d; return ja; }
    if (l.length >= 12) return null;
    const m = normalizar([{ ...base, id: RPG.uid(), dias: d, rest: d }])[0];
    l.push(m);
    RPG.diario.registrar(`${m.ic} ${f.nome} ficou com ${m.nome}${m.dias ? ` (${m.dias} dia${m.dias > 1 ? 's' : ''})` : ' (sem cura natural)'}.`);
    return m;
  }
  function curar(f, m, motivo) {
    const l = lista(f);
    const i = l.indexOf(m);
    if (i >= 0) l.splice(i, 1);
    RPG.diario.registrar(`✨ ${f.nome} ${motivo || 'se livrou de'} ${m.nome}.`);
  }
  function tratar(f, m) {
    if (m.custo > (f.ouro || 0)) return RPG.toast(`${f.nome} não tem ouro suficiente (${m.custo}).`), false;
    if (m.custo) RPG.diario.darOuro(f, -m.custo, `tratamento de ${m.nome}`);
    curar(f, m, 'foi tratado e se livrou de');
    return true;
  }
  function aoPassarDias(c, n) {
    n = Math.min(30, Math.max(0, n | 0));
    for (const f of c.grupo || []) {
      for (const m of [...lista(f)]) {
        for (let k = 0; k < n; k++) {
          if (m.dano) { const b = (f.blocos || []).find((x) => x.auto === 'vida'); if (b) b.marcados = Math.max(1, (b.marcados || 0) - m.dano); }
          if (m.medidor && RPG.medidores) for (const md of RPG.medidores.lista(f)) RPG.medidores.mexer(f, md, -m.medidor);
          if (m.dias > 0 && --m.rest <= 0) { curar(f, m, 'se recuperou de'); break; }
        }
      }
    }
  }
  const modFogo = (f) => Math.max(-2, (f.males || []).reduce((s, m) => s + (m.fogo || 0), 0));

  // ---------- cartão da aba Grupo ----------
  function card(salvar, redesenhar) {
    const g = () => camp().grupo || [];
    const corpo = h('div', { class: 'ml-lista' });
    function abrirNovo(f) {
      const sel = h('select', { class: 'sel' }, ...PRESETS.map((p, i) => h('option', { value: i }, `${p.ic} ${p.nome} (${p.tipo})`)), h('option', { value: 'x' }, '✏️ Personalizado…'));
      const nome = h('input', { type: 'text', placeholder: 'Nome (personalizado)' });
      const dias = h('input', { type: 'number', min: 0, max: 365, value: 3, class: 'we-peso' });
      const dano = h('input', { type: 'number', min: 0, max: 5, value: 1, class: 'we-peso' });
      const med = h('input', { type: 'number', min: 0, max: 5, value: 0, class: 'we-peso' });
      const custo = h('input', { type: 'number', min: 0, value: 10, class: 'we-peso' });
      const cx = h('div', { class: 'ml-custom', hidden: true }, h('label', {}, 'Nome ', nome), h('label', {}, 'Dias (0 = só tratando) ', dias), h('label', {}, 'Dano de vida/dia ', dano), h('label', {}, 'Medidores −/dia ', med), h('label', {}, 'Custo do tratamento ', custo));
      sel.addEventListener('change', () => (cx.hidden = sel.value !== 'x'));
      RPG.modal({ titulo: `Adoecer ${f.nome}`, corpo: h('div', { class: 'ml-form' }, sel, cx), botoes: [{ texto: 'Cancelar' }, { texto: 'Aplicar', tipo: 'primario', onClick: () => {
        const base = sel.value === 'x' ? { nome: nome.value.trim() || 'Mal estranho', tipo: 'doença', ic: '🤒', dias: +dias.value, dano: +dano.value, medidor: +med.value, fogo: 0, custo: +custo.value, nota: '' } : PRESETS[+sel.value];
        dar(f, base); salvar(); redesenhar();
      } }] });
    }
    function desenhar() {
      corpo.replaceChildren(...(g().length ? g().map((f) => h('div', { class: 'ml-ficha' },
        h('div', { class: 'ml-cab' }, h('b', {}, f.nome), h('button', { type: 'button', class: 'btn-mini', onClick: () => abrirNovo(f) }, '+ Adoecer')),
        ...((f.males || []).length ? f.males.map((m) => h('div', { class: 'ml-mal ml-' + m.tipo },
          h('span', { class: 'ml-ic' }, m.ic),
          h('div', { class: 'ml-txt' }, h('b', {}, m.nome), h('small', { class: 'dica' }, `${m.tipo} · ${m.dias ? `faltam ${m.rest} dia${m.rest > 1 ? 's' : ''}` : 'sem cura natural'}${m.dano ? ` · −${m.dano} vida/dia` : ''}${m.medidor ? ` · medidores −${m.medidor}/dia` : ''}${m.fogo ? ` · fogo ${m.fogo}` : ''}`), m.nota ? h('small', { class: 'dica' }, m.nota) : null),
          h('button', { type: 'button', class: 'btn pequeno', title: 'Pagar um curandeiro ou sacerdote', onClick: () => { if (tratar(f, m)) { salvar(); desenhar(); } } }, `💊 Tratar (${m.custo})`),
          h('button', { type: 'button', class: 'btn-mini', title: 'Remover sem pagar', 'aria-label': 'Remover', onClick: () => { curar(f, m, 'se livrou de'); salvar(); desenhar(); } }, '✕'))) : [h('small', { class: 'dica' }, 'Saudável.')]))) : [h('p', { class: 'vazio' }, 'Nenhum personagem no grupo.')]));
    }
    desenhar();
    return h('section', { class: 'or-card' }, h('h3', {}, '🤒 Doenças e maldições'), h('p', { class: 'dica' }, 'Duram dias: a cada dia que passa causam o efeito. Cure esperando, ou pague um curandeiro/sacerdote.'), corpo);
  }

  RPG.males = { PRESETS, normalizar, dar, curar, tratar, aoPassarDias, modFogo, preset, card };
})();
