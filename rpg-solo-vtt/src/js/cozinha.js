// Cozinha (1.129): até 3 ingredientes + método (assar, ensopar, defumar) + ponto do fogo (cru, perfeito, queimado).
// Dados: camp.cozinha = { ingr: [{ nome, cat, nutri (0–3), props: ['vital'|'toxico'|'igneo'] }] }  (só as definições do jogador;
// a tabela padrão PADRAO fica no código). Ingredientes vêm dos Materiais + inventários do grupo (mesma fonte do Ofícios).
// O prato é determinístico: mesma combinação = mesmo resultado; só o ponto do fogo depende do jogador.
// Bônus do prato = ficha.bonus com ref 'prato' (Vida/Armadura +1), desfeito em blocos.descansar (próximo descanso).
// 1.145 (IA2): janela refeita sobre a cena do acampamento (css/cozinha.css). Regras iguais; novo: camp.cozinha.livro = [{k,nome,metodo,ings,vezes,melhor}].
// API: RPG.cozinha.abrir({ ficha, salvar, local:{nome, bonus}, aoFim }) · definicao(nome) · pool() · preparar() · servir() · normalizar() · peixeNovo(nome)
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const sem = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const CATS = { carne: ['🥩', 'Carne'], peixe: ['🐟', 'Peixe'], vegetal: ['🥕', 'Vegetal'], fruta: ['🍎', 'Fruta'], erva: ['🌿', 'Erva'], grao: ['🌾', 'Grão'], laticinio: ['🧀', 'Laticínio ou ovo'], tempero: ['🧂', 'Tempero'] };
  const PROPS = { vital: '💚 Vital', toxico: '☠️ Tóxico', igneo: '🔥 Ígneo' };
  const METODOS = { assar: { rot: 'Assar', ic: '🔥', min: 45, art: 'Assado' }, ensopar: { rot: 'Ensopar', ic: '🍲', min: 60, art: 'Ensopado' }, defumar: { rot: 'Defumar', ic: '💨', min: 90, art: 'Defumado' } };
  // [expressão sem acento, categoria, nutrição, propriedades] — a primeira que casar vale
  const PADRAO = [
    ['erva curativa|erva medicinal|camomila|hortela', 'erva', 1, ['vital']],
    ['cogumelo|fungo', 'vegetal', 1, ['toxico']],
    ['pimenta|malagueta|gengibre', 'tempero', 0, ['igneo']],
    ['sal|alho|cominho|oregano|salsa|mel|tempero|especiaria|resina comestivel', 'tempero', 0, []],
    ['erva|folha|louro|alecrim|manjericao', 'erva', 1, []],
    ['peixe|truta|salmao|carpa|bagre|atum|sardinha|enguia|lucio|tilapia|piranha|tainha', 'peixe', 2, []],
    ['carne|coelho|javali|frango|cervo|bacon|linguica|presunto|costela|pernil|galinha|pato|porco|boi', 'carne', 3, []],
    ['maca|fruta|baga|laranja|uva|figo|pera|pessego|amora|morango|banana|limao', 'fruta', 1, []],
    ['farinha|milho|arroz|trigo|pao|aveia|cevada|feijao|grao|massa', 'grao', 2, []],
    ['leite|queijo|ovo|manteiga|creme|iogurte', 'laticinio', 2, []],
    ['cenoura|batata|cebola|repolho|tomate|abobora|nabo|beterraba|vegetal|raiz|tuberculo|couve|alface|pimentao|ervilha', 'vegetal', 1, []],
  ].map((x) => [new RegExp('^(?:.*\\b)?(?:' + x[0] + ')s?\\b', 'i'), x[1], x[2], x[3]]);

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    return { ingr: (Array.isArray(x.ingr) ? x.ingr : []).filter((i) => i && i.nome && CATS[i.cat]).slice(0, 80).map((i) => ({ nome: String(i.nome).slice(0, 40), cat: i.cat, nutri: lim(parseInt(i.nutri, 10) || 0, 0, 3), props: (Array.isArray(i.props) ? i.props : []).filter((p) => PROPS[p]).filter((p, k, a) => a.indexOf(p) === k) })),
      // livro de receitas descobertas (IA2 1.145)
      livro: (Array.isArray(x.livro) ? x.livro : []).filter((r) => r && r.k && METODOS[r.metodo]).slice(0, 60).map((r) => ({ k: String(r.k).slice(0, 160), nome: String(r.nome || '').slice(0, 80), metodo: r.metodo, ings: (Array.isArray(r.ings) ? r.ings : []).map((n) => String(n).slice(0, 40)).slice(0, 3), vezes: lim(parseInt(r.vezes, 10) || 1, 1, 9999), melhor: ['cru', 'queimado', 'perfeito'].includes(r.melhor) ? r.melhor : 'cru' })) };
  }
  function db() {
    const c = camp();
    if (!c.cozinha || !Array.isArray(c.cozinha.ingr)) c.cozinha = normalizar(c.cozinha);
    return c.cozinha;
  }
  // definição de um ingrediente: a do jogador vale primeiro, depois a tabela padrão; null = não é ingrediente conhecido
  function definicao(nome) {
    const n = sem(nome);
    const meu = db().ingr.find((i) => sem(i.nome) === n);
    if (meu) return { nome: meu.nome, cat: meu.cat, nutri: meu.nutri, props: meu.props, meu: true };
    for (const [re, cat, nutri, props] of PADRAO) if (re.test(n)) return { nome, cat, nutri, props: props.slice() };
    return null;
  }
  const grupo = () => camp().grupo || [];
  const itensDe = (f) => (RPG.blocos.blocoItens(f).itens || []);
  // tudo que o grupo tem e que a Cozinha reconhece: [{ nome, qtd, def }]
  function pool() {
    const O = RPG.oficios.db();
    const mapa = new Map();
    const soma = (nome, q) => { const k = sem(nome); const x = mapa.get(k) || { nome, qtd: 0 }; x.qtd += q; mapa.set(k, x); };
    for (const m of O.mat) if (m.qtd > 0) soma(m.nome, m.qtd);
    for (const f of grupo()) for (const it of itensDe(f)) soma(it.nome, 1);
    return [...mapa.values()].map((x) => ({ ...x, def: definicao(x.nome) })).filter((x) => x.def).sort((a, b) => a.nome.localeCompare(b.nome));
  }
  // peixe pescado vira ingrediente (Materiais) e já nasce classificado
  // op (opcional, IA2 1.144): { nome, nutri, props, qtd } — carne de peixe com nutrição, propriedades e quantidade
  function peixeNovo(texto, op) {
    op = op || {};
    const nome = String(op.nome || texto || '').replace(/\s*\(.*$/, '').trim().slice(0, 40);
    if (!nome) return;
    const D = db();
    if (!D.ingr.some((i) => sem(i.nome) === sem(nome))) D.ingr.push({ nome, cat: 'peixe', nutri: lim(parseInt(op.nutri, 10), 0, 3) || (op.nutri === 0 ? 0 : 2), props: (op.props || []).filter((p) => PROPS[p]) });
    RPG.oficios.mexerMat(RPG.oficios.db(), nome, lim(parseInt(op.qtd, 10) || 1, 1, 20));
  }

  // por que a combinação não serve para o método (vazio = serve)
  function motivo(ings, metodo) {
    const base = ings.filter((i) => i.def.cat !== 'tempero');
    if (!ings.length) return 'Escolha de 1 a 3 ingredientes.';
    if (!base.length) return 'Só tempero não é um prato.';
    if (metodo === 'ensopar') {
      if (base.length < 2) return 'Ensopado pede pelo menos 2 ingredientes (fora o tempero).';
      const c = camp();
      const v = c.mapa && RPG.viagem ? RPG.viagem.cfg(c.mapa) : null;
      if (v && v.agua < 1) return 'Ensopado gasta 1 de água dos mantimentos, e não há.';
    }
    if (metodo === 'defumar' && base.some((i) => i.def.cat !== 'carne' && i.def.cat !== 'peixe')) return 'Só carne e peixe vão ao defumador.';
    return '';
  }
  // faixa do ponto perfeito (0 a 1). Cozinheiro, tempero e um bom fogão alargam a faixa.
  function faixa(ings, ficha, local) {
    let m = 0.12;
    if (ficha && /cozinh/i.test(ficha.profissao || '')) m += 0.05;
    if (ings.some((i) => i.def.cat === 'tempero')) m += 0.03;
    if (local && local.bonus) m += local.bonus;
    return [0.5 - m, 0.5 + m];
  }
  const qualidadeDe = (t, f) => (t < f[0] ? 'cru' : t > f[1] ? 'queimado' : 'perfeito');
  // calcula o prato sem mexer em nada
  function preparar(ings, metodo, t, ficha, local) {
    const base = ings.filter((i) => i.def.cat !== 'tempero');
    const q = qualidadeDe(t, faixa(ings, ficha, local));
    const tox = ings.some((i) => i.def.props.includes('toxico'));
    const antidoto = ings.some((i) => i.def.props.includes('vital') || i.def.cat === 'erva');
    const indigesto = tox && !antidoto;
    const nutriTotal = base.reduce((a, i) => a + i.def.nutri, 0) + (metodo === 'defumar' ? 1 : 0);
    const fome = indigesto || q === 'queimado' ? 1 : q === 'cru' ? Math.max(1, Math.ceil(nutriTotal / 2)) : Math.min(5, nutriTotal + 1);
    const cats = new Set(base.map((i) => i.def.cat));
    const v = ['peixe', 'vegetal', 'fruta', 'erva', 'grao'].some((c) => cats.has(c));
    const a = ['carne', 'laticinio'].some((c) => cats.has(c));
    const bonus = [];
    if (q === 'perfeito' && !indigesto) { if (v) bonus.push({ pericia: 'Vida', valor: 1 }); if (a) bonus.push({ pericia: 'Armadura', valor: 1 }); }
    const nomes = base.map((i) => i.nome).join(' e ');
    const nome = `${METODOS[metodo].art} de ${nomes}${ings.some((i) => i.def.cat === 'tempero') ? ' temperado' : ''}`;
    const sufixo = q === 'perfeito' ? '' : q === 'cru' ? ' (mal passado)' : ' (queimado)';
    return { nome: nome + (indigesto ? ' (indigesto)' : sufixo), q, indigesto, fome, bonus, min: METODOS[metodo].min, neutralizou: tox && antidoto };
  }
  const bonusAtivo = (f) => (f.bonus || []).filter((b) => b.ref === 'prato');
  // aplica: gasta ingredientes, sacia, dá o bônus, passa o tempo
  function servir(ings, metodo, p, cozinheiro, comem, salvar) {
    const c = camp();
    const O = RPG.oficios.db();
    for (const i of ings) RPG.oficios.gastar(O, i.nome, 1);
    const v = c.mapa && RPG.viagem ? RPG.viagem.cfg(c.mapa) : null;
    if (metodo === 'ensopar' && v) v.agua = Math.max(0, v.agua - 1);
    if (metodo === 'defumar') { if (v) v.comida += 1; else RPG.oficios.mexerMat(O, 'Ração', 1); }
    const msgs = [];
    for (const f of comem) {
      for (const m of RPG.medidores.lista(f)) if (m.tipo === 'comida') RPG.medidores.mexer(f, m, p.fome);
      RPG.blocos.desfazerBonus(f, 'prato');
      if (p.bonus.length) {
        let r = RPG.blocos.registrarBonus(f, { tipo: 'prato', origem: p.nome }, 'prato', p.bonus);
        if (r.faltam.includes('Armadura')) r = RPG.blocos.registrarBonus(f, { tipo: 'prato', origem: p.nome }, 'prato', [{ pericia: 'Vida', valor: 1 }]);
        msgs.push(`${f.nome}: ${bonusAtivo(f).map((b) => `+${b.valor} ${b.pericia}`).join(', ') || 'sem bônus (a ficha não tem onde aplicar)'}`);
      }
    }
    const quem = comem.map((f) => f.nome).join(', ');
    RPG.diario.registrar(`🍲 ${cozinheiro.nome} preparou ${p.nome}. Comeram: ${quem}.`);
    RPG.relogio.avancar(c, p.min);
    if (salvar) salvar();
    return msgs;
  }

  function editorIngredientes(refazer) {
    const D = db();
    const nome = h('input', { type: 'text', placeholder: 'Nome exato (ex.: Cogumelo roxo)' });
    const cat = h('select', { class: 'sel' }, ...Object.entries(CATS).map(([k, v]) => h('option', { value: k }, `${v[0]} ${v[1]}`)));
    const nutri = h('input', { type: 'number', min: 0, max: 3, value: 1, class: 'we-peso', 'aria-label': 'Nutrição' });
    const props = Object.entries(PROPS).map(([k, v]) => ({ k, el: h('input', { type: 'checkbox' }), v }));
    const lista = h('div', { class: 'cz-defs' });
    const desenhar = () => lista.replaceChildren(...(D.ingr.length ? D.ingr.map((i) => h('div', { class: 'of-mat' }, h('span', { class: 'of-mat-n' }, `${CATS[i.cat][0]} ${i.nome} · nutri ${i.nutri}${i.props.length ? ' · ' + i.props.map((p) => PROPS[p]).join(' ') : ''}`), h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Apagar', onClick: () => { D.ingr.splice(D.ingr.indexOf(i), 1); desenhar(); } }, '✕'))) : [h('p', { class: 'vazio' }, 'Nenhum ingrediente seu ainda.')]));
    desenhar();
    RPG.modal({ titulo: '⚙ Ingredientes', corpo: h('div', { class: 'ml-form' },
      h('p', { class: 'dica' }, 'O jogo já conhece comidas comuns (carne, peixe, cenoura, sal…). Aqui você ensina o que ele não conhece, ou muda um que já conhece. Nutrição vai de 0 a 3. Tóxico estraga o prato, a não ser que ele leve uma erva ou algo Vital.'),
      h('label', {}, 'Nome ', nome), h('label', {}, 'Tipo ', cat), h('label', {}, 'Nutrição ', nutri), h('div', { class: 'cz-props' }, ...props.map((p) => h('label', {}, p.el, ' ' + p.v))),
      h('button', { type: 'button', class: 'btn pequeno', onClick: () => {
        const n = nome.value.trim();
        if (!n) return RPG.toast('Dê um nome ao ingrediente.');
        const novo = { nome: n, cat: cat.value, nutri: lim(+nutri.value || 0, 0, 3), props: props.filter((p) => p.el.checked).map((p) => p.k) };
        const ant = D.ingr.findIndex((i) => sem(i.nome) === sem(n));
        if (ant >= 0) D.ingr[ant] = novo; else D.ingr.push(novo);
        nome.value = ''; desenhar();
      } }, 'Salvar ingrediente'), lista),
    botoes: [{ texto: 'Pronto', tipo: 'primario' }], aoFechar: refazer });
  }

  const semMov = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function abrir(cfg) {
    cfg = cfg || {};
    const c = camp();
    const equipe = grupo();
    if (!equipe.length) return RPG.toast('Nenhum personagem no grupo.');
    const E = { cozinheiro: cfg.ficha && equipe.includes(cfg.ficha) ? cfg.ficha : equipe[0], sel: [], metodo: 'assar', comem: new Set(equipe.map((f) => f.id)), filtro: '', busca: '' };
    const corpo = h('div', { class: 'cz' });
    const salvar = () => { if (cfg.salvar) cfg.salvar(); };
    const pinta = (...x) => corpo.replaceChildren(...x.filter(Boolean));
    const escolhidos = () => E.sel.map((n) => { const x = pool().find((y) => sem(y.nome) === sem(n)); return x ? { nome: x.nome, def: x.def } : null; }).filter(Boolean);
    const PROP_COR = { vital: ['💚', 'vital'], igneo: ['🔥', 'igneo'], toxico: ['☠️', 'toxico'] };
    const chips = (def) => h('span', { class: 'cz-props-c' }, ...def.props.map((p) => h('i', { class: 'cz-chip ' + PROP_COR[p][1], title: PROPS[p] }, PROP_COR[p][0])));
    const arte = (n, classe) => h('img', { class: classe, src: `img/acampamento/${n}.webp`, alt: '', draggable: 'false' });
    const caldeirao = (slots, extra) => h('div', { class: 'cz-cald' },
      slots, h('div', { class: 'cz-cena-c' }, h('i', { class: 'cz-vapor' }), h('i', { class: 'cz-vapor v2' }), h('i', { class: 'cz-vapor v3' }), arte('fogueira', 'cz-pote')), extra);

    // livro de receitas: cada combinação (ingredientes + método) descoberta fica guardada
    const chaveReceita = (ings, metodo) => metodo + ':' + ings.map((i) => sem(i.nome)).sort().join('+');
    function registrarReceita(ings, metodo, p) {
      const D = db();
      D.livro = Array.isArray(D.livro) ? D.livro : [];
      const k = chaveReceita(ings, metodo);
      let r = D.livro.find((x) => x.k === k);
      const nova = !r;
      if (!r) { r = { k, nome: p.nome.replace(/ \(.*$/, ''), metodo, ings: ings.map((i) => i.nome), vezes: 0, melhor: 'cru' }; D.livro.unshift(r); D.livro.length = Math.min(D.livro.length, 60); }
      r.vezes++;
      const ordem = ['cru', 'queimado', 'perfeito'];
      if (!p.indigesto && ordem.indexOf(p.q) > ordem.indexOf(r.melhor)) r.melhor = p.q;
      return nova;
    }
    function livro() {
      const D = db(); const lista = Array.isArray(D.livro) ? D.livro : [];
      RPG.modal({ titulo: '📖 Livro de receitas', corpo: h('div', { class: 'cz-livro' },
        ...(lista.length ? lista.map((r) => h('div', { class: 'cz-rec' }, h('b', {}, `${METODOS[r.metodo] ? METODOS[r.metodo].ic : '🍲'} ${r.nome}`), h('small', {}, `${r.ings.join(' + ')} · feito ${r.vezes}× · melhor: ${r.melhor}`),
          h('button', { type: 'button', class: 'btn-mini', onClick: () => { E.sel = r.ings.slice(); E.metodo = r.metodo; const m = document.querySelector('.modal-fundo'); if (m) m.remove(); telaEscolha(); RPG.toast('Receita separada: confira os ingredientes.'); } }, 'Usar'))) : [h('p', { class: 'dica' }, 'Nenhuma receita ainda. Cada prato novo que você cozinhar fica aqui.')])), botoes: [{ texto: 'Fechar' }] });
    }

    function telaEscolha() {
      const P = pool();
      const ings = escolhidos();
      const mot = motivo(ings, E.metodo);
      const usados = (nome) => E.sel.filter((n) => sem(n) === sem(nome)).length;
      const cats = [...new Set(P.map((x) => x.def.cat))];
      const visiveis = P.filter((x) => (!E.filtro || x.def.cat === E.filtro) && (!E.busca || sem(x.nome).includes(sem(E.busca))));
      const prev = ings.length && !mot ? preparar(ings, E.metodo, 0.5, E.cozinheiro, cfg.local) : null;
      const base = ings.filter((i) => i.def.cat !== 'tempero');
      const slots = h('div', { class: 'cz-slots' }, ...[0, 1, 2].map((k) => {
        const x = ings[k];
        return h('button', { type: 'button', class: 'cz-slot' + (x ? ' cheio' : ''), disabled: !x, 'aria-label': x ? `Tirar ${x.nome}` : 'Encaixe vazio', title: x ? 'Tirar do prato' : '', onClick: () => { E.sel.splice(k, 1); telaEscolha(); } }, x ? h('span', {}, CATS[x.def.cat][0], h('small', {}, x.nome)) : h('span', { class: 'cz-mais' }, '+'));
      }));
      const carta = (x) => {
        const u = usados(x.nome);
        const cheio = E.sel.length >= 3 || x.qtd - u < 1;
        return h('button', { type: 'button', class: 'cz-carta' + (u ? ' on' : ''), disabled: !u && cheio, title: CATS[x.def.cat][1], onClick: () => { if (!cheio) E.sel.push(x.nome); else if (u) E.sel.splice(E.sel.length - 1 - [...E.sel].reverse().findIndex((n) => sem(n) === sem(x.nome)), 1); telaEscolha(); } },
          h('span', { class: 'cz-carta-ic' }, CATS[x.def.cat][0]), h('b', {}, x.nome), h('small', {}, `×${x.qtd - u}${u ? ` (+${u} no prato)` : ''} · nutri ${x.def.nutri}`), chips(x.def));
      };
      pinta(
        h('div', { class: 'cz-topo' },
          h('span', { class: 'dica' }, cfg.local ? `📍 ${cfg.local.nome}${cfg.local.bonus ? ' · fogão bom' : ''}` : '🔥 Fogueira simples'),
          h('label', {}, 'Quem cozinha ', h('select', { class: 'sel', onChange: (e) => { E.cozinheiro = equipe.find((f) => f.id === e.target.value); telaEscolha(); } }, ...equipe.map((f) => h('option', { value: f.id, selected: f === E.cozinheiro }, f.nome + (/cozinh/i.test(f.profissao || '') ? ' 👨‍🍳' : '')))))),
        h('div', { class: 'cz-grade' },
          caldeirao(slots, h('div', { class: 'cz-previa' + (mot ? ' aviso' : '') },
            mot ? h('span', {}, mot) : prev ? [h('b', {}, prev.nome.replace(/ \(.*$/, '')), h('span', {}, `Fome até +${prev.fome}${prev.bonus.length ? ' · bônus: ' + prev.bonus.map((b) => '+' + b.valor + ' ' + b.pericia).join(', ') : ''}`), prev.indigesto ? h('span', { class: 'risco' }, '⚠ Indigesto: algo tóxico sem antídoto') : base.length ? h('span', { class: 'dica' }, 'No ponto perfeito.') : null] : h('span', {}, 'Escolha até 3 ingredientes.'))),
          h('div', { class: 'cz-lado' },
            h('div', { class: 'cz-filtros' }, h('button', { type: 'button', class: 'cz-fil' + (E.filtro ? '' : ' on'), onClick: () => { E.filtro = ''; telaEscolha(); } }, 'Todos'),
              ...cats.map((k) => h('button', { type: 'button', class: 'cz-fil' + (E.filtro === k ? ' on' : ''), onClick: () => { E.filtro = k; telaEscolha(); } }, CATS[k][0] + ' ' + CATS[k][1])),
              h('input', { type: 'search', class: 'cz-busca', placeholder: 'Buscar…', 'aria-label': 'Buscar ingrediente', value: E.busca, onInput: (e) => { E.busca = e.target.value; const pos = e.target.selectionStart; telaEscolha(); const n = corpo.querySelector('.cz-busca'); n.focus(); n.setSelectionRange(pos, pos); } })),
            h('div', { class: 'cz-cartas' }, ...(visiveis.length ? visiveis.map(carta) : [h('p', { class: 'vazio' }, P.length ? 'Nada com esse filtro.' : 'Despensa vazia. Pesque, cace ou colete.')])),
            h('div', { class: 'cz-metodos' }, ...Object.entries(METODOS).map(([k, m]) => h('button', { type: 'button', class: 'cz-metodo' + (E.metodo === k ? ' on' : ''), 'aria-pressed': E.metodo === k ? 'true' : 'false', title: k === 'ensopar' ? 'Pede 2 ingredientes e 1 de água' : k === 'defumar' ? 'Só carne e peixe; rende 1 ração extra' : 'Simples e rápido', onClick: () => { E.metodo = k; telaEscolha(); } }, h('span', {}, m.ic), h('b', {}, m.rot), h('small', {}, m.min + ' min')))),
            h('div', { class: 'cz-comem' }, h('small', {}, 'Quem come:'), ...equipe.map((f) => h('label', { class: 'cz-comer' }, h('input', { type: 'checkbox', checked: E.comem.has(f.id), onChange: (e) => { if (e.target.checked) E.comem.add(f.id); else E.comem.delete(f.id); telaEscolha(); } }), ' ' + f.nome))))),
        h('div', { class: 'cz-acoes' },
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => editorIngredientes(telaEscolha) }, '⚙ Ingredientes'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: livro }, '📖 Receitas'),
          E.sel.length ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { E.sel = []; telaEscolha(); } }, 'Limpar prato') : null,
          h('button', { type: 'button', class: 'btn cz-ir', disabled: !!mot || !E.comem.size, onClick: () => telaFogo(ings) }, '🔥 Ir para o fogo')));
    }

    function telaFogo(ings) {
      const fx = faixa(ings, E.cozinheiro, cfg.local);
      const marc = h('div', { class: 'cz-marc' });
      const barra = h('div', { class: 'cz-barra', role: 'img', 'aria-label': 'Ponto da comida: cru, perfeito, queimado' },
        h('i', { class: 'cz-z cru', style: `width:${fx[0] * 100}%` }), h('i', { class: 'cz-z ok', style: `width:${(fx[1] - fx[0]) * 100}%` }), h('i', { class: 'cz-z qm', style: `width:${(1 - fx[1]) * 100}%` }), marc);
      const nomePrato = preparar(ings, E.metodo, 0.5, E.cozinheiro, cfg.local).nome.replace(/ \(.*\)$/, '');
      let t = 0.05, parou = false;
      const cabe = (v) => { t = v; marc.style.left = v * 100 + '%'; };
      cabe(t);
      const tirar = () => { if (parou) return; parou = true; resultado(ings, t); };
      const ctrl = [];
      if (semMov()) {
        const r = h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Tempo no fogo', onInput: (e) => cabe(+e.target.value / 100) });
        cabe(0.5);
        ctrl.push(h('label', {}, 'Tempo no fogo ', r));
      } else {
        const ini = performance.now();
        const passo = (agora) => { if (parou || !marc.isConnected) return; const x = ((agora - ini) / 2600) % 2; cabe(x < 1 ? x : 2 - x); requestAnimationFrame(passo); };
        requestAnimationFrame(passo);
      }
      pinta(
        h('div', { class: 'cz-fogo-tela' },
          caldeirao(null, null),
          h('div', { class: 'cz-fogo-ctl' },
            h('h3', {}, `${METODOS[E.metodo].ic} ${nomePrato}`),
            h('p', { class: 'dica' }, 'Tire do fogo quando a brasa estiver na faixa dourada.'),
            barra, h('div', { class: 'cz-leg' }, h('span', {}, 'cru'), h('span', {}, 'perfeito'), h('span', {}, 'queimado')), ...ctrl,
            h('div', { class: 'cz-acoes' }, h('button', { type: 'button', class: 'btn pequeno', onClick: () => { parou = true; telaEscolha(); } }, '‹ Voltar'), h('button', { type: 'button', class: 'btn cz-ir', onClick: tirar }, '🥘 Tirar do fogo')))));
      corpo._tirar = tirar; corpo._t = () => t; corpo._cabe = cabe;
    }

    function resultado(ings, t) {
      const p = preparar(ings, E.metodo, t, E.cozinheiro, cfg.local);
      const comem = equipe.filter((f) => E.comem.has(f.id));
      const msgs = servir(ings, E.metodo, p, E.cozinheiro, comem, salvar);
      const nova = registrarReceita(ings, E.metodo, p);
      salvar();
      const ic = p.q === 'perfeito' && !p.indigesto ? '😋' : p.indigesto ? '🤢' : p.q === 'cru' ? '🥶' : '🔥';
      const base = ings.filter((i) => i.def.cat !== 'tempero').map((i) => i.nome.toLowerCase()).join(' e ');
      const frase = p.indigesto ? 'Algo no prato não caiu bem… quem comeu só enganou a fome.' : p.q === 'perfeito' ? `O cheiro de ${base} ${METODOS[E.metodo].art.toLowerCase()} se espalha pelo acampamento.` : p.q === 'cru' ? 'Saiu do fogo cedo demais: ainda cru por dentro.' : 'O fogo foi mais rápido que você: cheiro de queimado no ar.';
      pinta(
        h('div', { class: 'cz-resultado' },
          h('div', { class: 'cz-prato-card' }, h('div', { class: 'cz-prato-ic' }, ic), h('b', {}, p.nome), h('small', {}, p.indigesto ? 'indigesto' : p.q), nova ? h('span', { class: 'cz-nova' }, '📖 Receita descoberta!') : null),
          h('div', { class: 'cz-res-txt' },
            h('p', { class: 'cz-frase' }, frase),
            p.neutralizou ? h('p', { class: 'dica' }, 'A erva neutralizou o que era tóxico.') : null,
            h('p', {}, `Fome: +${p.fome} para ${comem.map((f) => f.nome).join(', ')}.`),
            ...(msgs.length ? msgs.map((m) => h('p', { class: 'cz-bonus' }, '✨ ' + m + ' até o próximo descanso.')) : [h('p', { class: 'dica' }, p.bonus.length ? '' : 'Sem bônus desta vez. Só o ponto perfeito, sem nada tóxico, dá bônus.')]),
            h('p', { class: 'dica' }, `Levou ${p.min} min. Comer um novo prato troca o bônus anterior.`),
            h('div', { class: 'cz-acoes' }, h('button', { type: 'button', class: 'btn cz-ir', onClick: () => { E.sel = []; telaEscolha(); } }, 'Cozinhar outro')))));
      if (cfg.aoFim) cfg.aoFim(p);
    }

    // janela própria sobre a cena do acampamento
    const min = c.relogio ? c.relogio.min : 720;
    const noite = min < 300 || min >= 1140;
    const cantos = ['c1', 'c2', 'c3', 'c4'].map((k) => h('i', { class: 'cz-canto ' + k, 'aria-hidden': 'true' }));
    const fundo = h('div', { class: 'cz-fundo ' + (cfg.local ? 'casa' : noite ? 'noite' : 'dia'), role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Cozinha' },
      h('div', { class: 'cz-painel' }, ...cantos,
        h('h2', { class: 'cz-titulo' }, '🍲 Cozinha'), corpo,
        h('button', { type: 'button', class: 'btn pequeno cz-fechar', onClick: () => fechar() }, 'Fechar')));
    const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); } };
    function fechar() {
      removeEventListener('keydown', tecla, true);
      fundo.remove();
      salvar();
      if (cfg.aoFechar) cfg.aoFechar();
    }
    addEventListener('keydown', tecla, true);
    document.body.append(fundo);
    telaEscolha();
    return { corpo, E };
  }

  RPG.cozinha = { abrir, definicao, pool, preparar, servir, normalizar, peixeNovo, motivo, faixa, bonusAtivo, CATS, METODOS };
})();
