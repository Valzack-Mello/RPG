// Cozinha (1.129): até 3 ingredientes + método (assar, ensopar, defumar) + ponto do fogo (cru, perfeito, queimado).
// Dados: camp.cozinha = { ingr: [{ nome, cat, nutri (0–3), props: ['vital'|'toxico'|'igneo'] }] }  (só as definições do jogador;
// a tabela padrão PADRAO fica no código). Ingredientes vêm dos Materiais + inventários do grupo (mesma fonte do Ofícios).
// O prato é determinístico: mesma combinação = mesmo resultado; só o ponto do fogo depende do jogador.
// Bônus do prato = ficha.bonus com ref 'prato' (Vida/Armadura +1), desfeito em blocos.descansar (próximo descanso).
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
    return { ingr: (Array.isArray(x.ingr) ? x.ingr : []).filter((i) => i && i.nome && CATS[i.cat]).slice(0, 80).map((i) => ({ nome: String(i.nome).slice(0, 40), cat: i.cat, nutri: lim(parseInt(i.nutri, 10) || 0, 0, 3), props: (Array.isArray(i.props) ? i.props : []).filter((p) => PROPS[p]).filter((p, k, a) => a.indexOf(p) === k) })) };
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
    const E = { cozinheiro: cfg.ficha && equipe.includes(cfg.ficha) ? cfg.ficha : equipe[0], sel: [], metodo: 'assar', comem: new Set(equipe.map((f) => f.id)) };
    const corpo = h('div', { class: 'cz' });
    let modal = null;
    const salvar = () => { if (cfg.salvar) cfg.salvar(); };
    const pinta = (...x) => corpo.replaceChildren(...x.filter(Boolean));
    const sobra = (nome) => (pool().find((x) => sem(x.nome) === sem(nome)) || { qtd: 0 }).qtd;
    const escolhidos = () => E.sel.map((n) => { const x = pool().find((y) => sem(y.nome) === sem(n)); return x ? { nome: x.nome, def: x.def } : null; }).filter(Boolean);

    function telaEscolha() {
      const P = pool();
      const ings = escolhidos();
      const mot = motivo(ings, E.metodo);
      const usados = (nome) => E.sel.filter((n) => sem(n) === sem(nome)).length;
      pinta(
        cfg.local ? h('p', { class: 'dica' }, `📍 ${cfg.local.nome}${cfg.local.bonus ? ' · fogão bom: o ponto perfeito fica mais largo' : ''}`) : h('p', { class: 'dica' }, '🔥 Fogueira simples. Em casa ou numa cozinha o ponto perfeito é mais largo.'),
        h('div', { class: 'or-linha' }, h('label', {}, 'Quem cozinha ', h('select', { class: 'sel', onChange: (e) => { E.cozinheiro = equipe.find((f) => f.id === e.target.value); telaEscolha(); } }, ...equipe.map((f) => h('option', { value: f.id, selected: f === E.cozinheiro }, f.nome + (/cozinh/i.test(f.profissao || '') ? ' 👨‍🍳' : '')))))),
        h('h4', { class: 'sub-titulo' }, `Ingredientes (${E.sel.length}/3)`),
        h('div', { class: 'cz-ings' }, ...(P.length ? P.map((x) => {
          const u = usados(x.nome);
          return h('button', { type: 'button', class: 'cz-ing' + (u ? ' on' : ''), disabled: !u && (E.sel.length >= 3 || x.qtd - u < 1), title: x.def.props.map((p) => PROPS[p]).join(' ') || CATS[x.def.cat][1], onClick: () => { if (u && (E.sel.length >= 3 || x.qtd - u < 1)) E.sel.splice(E.sel.findIndex((n) => sem(n) === sem(x.nome)), 1); else if (!u || x.qtd - u >= 1) E.sel.push(x.nome); telaEscolha(); } },
            h('span', {}, CATS[x.def.cat][0]), h('b', {}, x.nome), h('small', {}, `${u ? u + ' no prato · ' : ''}tem ${x.qtd}`));
        }) : [h('p', { class: 'vazio' }, 'Nenhum ingrediente por aqui. Colete, cace, pesque ou compre; ou ensine ao jogo o que um material seu é, em ⚙ Ingredientes.')])),
        E.sel.length ? h('button', { type: 'button', class: 'btn-mini', onClick: () => { E.sel = []; telaEscolha(); } }, 'Limpar prato') : null,
        h('h4', { class: 'sub-titulo' }, 'Método'),
        h('div', { class: 'or-linha' }, ...Object.entries(METODOS).map(([k, m]) => h('button', { type: 'button', class: 'btn pequeno' + (E.metodo === k ? ' primario' : ''), 'aria-pressed': E.metodo === k ? 'true' : 'false', title: k === 'ensopar' ? 'Pede 2 ingredientes e 1 de água' : k === 'defumar' ? 'Só carne e peixe; rende 1 ração extra' : 'Qualquer ingrediente', onClick: () => { E.metodo = k; telaEscolha(); } }, `${m.ic} ${m.rot} · ${m.min} min`))),
        h('h4', { class: 'sub-titulo' }, 'Quem come'),
        h('div', { class: 'or-linha' }, ...equipe.map((f) => h('label', {}, h('input', { type: 'checkbox', checked: E.comem.has(f.id), onChange: (e) => (e.target.checked ? E.comem.add(f.id) : E.comem.delete(f.id)) }), ' ' + f.nome))),
        mot ? h('p', { class: 'dica cz-aviso' }, mot) : h('p', { class: 'dica' }, 'Pronto para o fogo.'),
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', disabled: !!mot || !E.comem.size, onClick: () => telaFogo(ings) }, '🔥 Ir para o fogo'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => editorIngredientes(telaEscolha) }, '⚙ Ingredientes')));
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
        h('p', {}, h('b', {}, `${METODOS[E.metodo].ic} ${nomePrato}`)),
        h('p', { class: 'dica' }, 'Tire do fogo quando o marcador estiver na faixa verde.'),
        barra, h('div', { class: 'cz-leg' }, h('span', {}, 'cru'), h('span', {}, 'perfeito'), h('span', {}, 'queimado')), ...ctrl,
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: tirar }, '🥘 Tirar do fogo'), h('button', { type: 'button', class: 'btn pequeno', onClick: telaEscolha }, '‹ Voltar')));
      corpo._tirar = tirar; corpo._t = () => t; corpo._cabe = cabe;
    }

    function resultado(ings, t) {
      const p = preparar(ings, E.metodo, t, E.cozinheiro, cfg.local);
      const comem = equipe.filter((f) => E.comem.has(f.id));
      const msgs = servir(ings, E.metodo, p, E.cozinheiro, comem, salvar);
      const ic = p.q === 'perfeito' && !p.indigesto ? '😋' : p.indigesto ? '🤢' : p.q === 'cru' ? '🥶' : '🔥';
      pinta(
        h('div', { class: 'cz-prato' }, h('div', { class: 'cz-prato-ic' }, ic), h('b', {}, p.nome)),
        h('p', {}, p.indigesto ? 'Havia algo tóxico e nada para neutralizar: o prato ficou indigesto. Quem comeu só enganou a fome.' : p.q === 'perfeito' ? 'No ponto certo!' : p.q === 'cru' ? 'Saiu do fogo cedo demais.' : 'Passou do ponto.'),
        p.neutralizou ? h('p', { class: 'dica' }, 'A erva neutralizou o que era tóxico.') : null,
        h('p', {}, `Fome: +${p.fome} para ${comem.map((f) => f.nome).join(', ')}.`),
        ...(msgs.length ? msgs.map((m) => h('p', { class: 'cz-bonus' }, '✨ ' + m + ' até o próximo descanso.')) : [h('p', { class: 'dica' }, p.bonus.length ? '' : 'Sem bônus desta vez. Só o ponto perfeito, sem nada tóxico, dá bônus.')]),
        h('p', { class: 'dica' }, `Levou ${p.min} min. Comer um novo prato troca o bônus anterior.`),
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: () => { E.sel = []; telaEscolha(); } }, 'Cozinhar outro')));
      if (cfg.aoFim) cfg.aoFim(p);
    }

    modal = RPG.modal({ titulo: '🍲 Cozinha', corpo, botoes: [{ texto: 'Fechar' }], aoFechar: () => { salvar(); if (cfg.aoFechar) cfg.aoFechar(); }, classe: 'cozinha-modal' });
    telaEscolha();
    return { corpo, E };
  }

  RPG.cozinha = { abrir, definicao, pool, preparar, servir, normalizar, peixeNovo, motivo, faixa, bonusAtivo, CATS, METODOS };
})();
