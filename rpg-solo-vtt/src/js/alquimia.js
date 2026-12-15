// Bancada de Alquimia (1.138): poções e bombas. Até 3 ingredientes; cada um tem propriedades (cura, veneno, fogo, gelo) de 1 a 3.
// Regras: cura e veneno se ANULAM (líquido = cura − veneno); fogo e gelo se ANULAM (líquido = fogo − gelo). O eixo de maior valor manda no resultado:
//   cura → Poção de cura · veneno → Frasco de veneno · fogo → Bomba de fogo · gelo → Bomba de gelo. Potência = ⌈|líquido|/2⌉ (1 a 3), limitada pelo nível da bancada (nível 1: máx. 2).
//   Os dois eixos ao mesmo tempo = MISTURA INSTÁVEL: 2d6 + bônus precisa bater a dificuldade (8, 7 ou 6 pelo nível), senão EXPLODE (perde os ingredientes e 1d6 de dano em quem mexe, sempre deixando 1 de Vida).
//   Toda mistura rola 2d6 + bônus (nível −1, +1 se a profissão for Alquimista): 10 ou mais = obra-prima (+1 potência); 3 ou menos = falha (−1 potência; zerou = estragou).
// O resultado é um item do inventário de quem mexeu, com efeitos próprios (cura, dano, condição). Bombas só se usam na Batalha. Tudo gasta 60 min.
// Dados: camp.alquimia = { ingr: [{ nome, props: { cura, veneno, fogo, gelo } }] } (só as definições do jogador; a tabela PADRAO fica no código).
// API: RPG.alquimia.abrir({ ficha, nivel, salvar, local:{nome}, aoFechar }) · definicao(nome) · pool() · analisar(ings, nivel) · misturar(...) · normalizar()
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const sem = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const PROPS = { cura: ['💚', 'Cura'], veneno: ['☠️', 'Veneno'], fogo: ['🔥', 'Fogo'], gelo: ['❄️', 'Gelo'] };
  const POT = ['fraca', 'média', 'forte'];
  // [expressão sem acento, { propriedade: força }] — a primeira que casar vale
  const PADRAO = [
    ['sangue de troll|essencia vital|raiz da vida|flor da vida', { cura: 3 }],
    ['erva curativa|erva medicinal|camomila|aloe|ginseng|raiz curativa', { cura: 2 }],
    ['mel|hortela|calendula|alfazema', { cura: 1 }],
    ['veneno|beladona|cicuta|glandula venenosa|presa de cobra|ferrao', { veneno: 3 }],
    ['aranha|escorpiao|cobra|serpente|sapo venenoso|cogumelo roxo|acônito|aconito', { veneno: 2 }],
    ['cogumelo|fungo|bolor', { veneno: 1 }],
    ['enxofre|salitre|polvora|pedra de fogo|brasa viva|cinza ignea|fogo', { fogo: 3 }],
    ['carvao|salamandra|pimenta|malagueta', { fogo: 2 }],
    ['resina|gengibre|brasa', { fogo: 1 }],
    ['cristal de gelo|gelo eterno|essencia gelida|coracao de gelo', { gelo: 3 }],
    ['gelo|neve|geada|musgo gelado|flor de gelo', { gelo: 2 }],
    ['menta|orvalho', { gelo: 1 }],
  ].map((x) => [new RegExp('^(?:.*\\b)?(?:' + x[0] + ')s?\\b', 'i'), x[1]]);

  const fixa = (p) => Object.fromEntries(Object.keys(PROPS).map((k) => [k, lim(parseInt(p && p[k], 10) || 0, 0, 3)]));
  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    return { ingr: (Array.isArray(x.ingr) ? x.ingr : []).filter((i) => i && i.nome).slice(0, 80).map((i) => ({ nome: String(i.nome).slice(0, 40), props: fixa(i.props) })) };
  }
  function db() {
    const c = camp();
    if (!c.alquimia || !Array.isArray(c.alquimia.ingr)) c.alquimia = normalizar(c.alquimia);
    return c.alquimia;
  }
  // propriedades de um ingrediente: a definição do jogador vale primeiro; null = a Alquimia não conhece
  function definicao(nome) {
    const n = sem(nome);
    const meu = db().ingr.find((i) => sem(i.nome) === n);
    if (meu) return { nome: meu.nome, props: fixa(meu.props), meu: true };
    for (const [re, p] of PADRAO) if (re.test(n)) return { nome, props: fixa(p) };
    return null;
  }
  const grupo = () => camp().grupo || [];
  const itensDe = (f) => (RPG.blocos.blocoItens(f).itens || []);
  const ehFrasco = (it) => ['poção', 'pocao', 'bomba'].includes(sem(it && it.tag));
  function pool() {
    const O = RPG.oficios.db();
    const mapa = new Map();
    const soma = (nome, q) => { const k = sem(nome); const x = mapa.get(k) || { nome, qtd: 0 }; x.qtd += q; mapa.set(k, x); };
    for (const m of O.mat) if (m.qtd > 0) soma(m.nome, m.qtd);
    for (const f of grupo()) for (const it of itensDe(f)) if (!ehFrasco(it)) soma(it.nome, 1);
    return [...mapa.values()].map((x) => ({ ...x, def: definicao(x.nome) })).filter((x) => x.def && Object.values(x.def.props).some((v) => v > 0)).sort((a, b) => a.nome.localeCompare(b.nome));
  }
  const textoProps = (p) => Object.entries(PROPS).filter(([k]) => p[k] > 0).map(([k, v]) => `${v[0]} ${v[1]} ${p[k]}`).join(' · ') || 'sem propriedades';

  // soma as propriedades e diz o que sai (sem rolar nada). Potência máxima pelo nível da bancada: 1→2, 2 ou 3→3
  function analisar(ings, nivel) {
    const t = { cura: 0, veneno: 0, fogo: 0, gelo: 0 };
    for (const i of ings) for (const k of Object.keys(t)) t[k] += i.def.props[k] || 0;
    const c = t.cura - t.veneno, f = t.fogo - t.gelo;
    const max = nivel >= 2 ? 3 : 2;
    if (!ings.length) return { vazio: true, c, f, t, max };
    if (!c && !f) return { inerte: true, c, f, t, max };
    const instavel = !!c && !!f;
    const eixo = Math.abs(c) >= Math.abs(f) ? 'c' : 'f';
    const liq = Math.abs(eixo === 'c' ? c : f);
    const tipo = eixo === 'c' ? (c > 0 ? 'cura' : 'veneno') : f > 0 ? 'fogo' : 'gelo';
    const pot = lim(Math.ceil(liq / 2) - (instavel ? 1 : 0), 1, max);
    return { c, f, t, eixo, tipo, liq, instavel, pot, max };
  }
  const BASE = { cura: ['Poção de cura', '🧪', 'Poção'], veneno: ['Frasco de veneno', '☠️', 'Bomba'], fogo: ['Bomba de fogo', '💥', 'Bomba'], gelo: ['Bomba de gelo', '🧊', 'Bomba'] };
  function efeitosDe(tipo, pot) {
    const i = pot - 1, todos = pot >= 3 ? 'todos' : 'um';
    if (tipo === 'cura') return [{ tipo: 'Cura', valor: ['1d6', '2d6', '3d6'][i], dur: 'instantaneo' }];
    if (tipo === 'veneno') return [{ tipo: 'Condição', condicao: 'Veneno', valor: String(pot), rodadas: 2 + pot, alvo: todos }];
    if (tipo === 'fogo') return [{ tipo: 'Dano', valor: ['1d6', '2d6', '3d6'][i], alvo: todos }, { tipo: 'Condição', condicao: 'Queimadura', valor: String(pot), rodadas: 2, alvo: todos }];
    return [{ tipo: 'Dano', valor: ['1d4', '1d6', '2d6'][i], alvo: todos }, { tipo: 'Condição', condicao: 'Lentidão', valor: String(pot), rodadas: 2 + pot, alvo: todos }];
  }
  const dificuldade = (nivel) => (nivel >= 3 ? 6 : nivel === 2 ? 7 : 8);
  const bonusDe = (f, nivel) => Math.max(0, nivel - 1) + (/alquim/i.test((f && f.profissao) || '') ? 1 : 0);
  const rolar = () => { const r = RPG.dados.lancar('2d6'); return r ? r.total : 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6); };

  // faz a mistura: gasta tudo, rola, cria o item. Devolve { ok, estourou, estragou, roll, bonus, dc, pot, item, dano, linhas }
  function misturar(ings, a, f, nivel, salvar) {
    const c = camp(), O = RPG.oficios.db();
    for (const i of ings) RPG.oficios.gastar(O, i.nome, 1);
    RPG.relogio.avancar(c, 60);
    const roll = rolar(), bonus = bonusDe(f, nivel), total = roll + bonus, dc = dificuldade(nivel);
    const r = { roll, bonus, total, dc, instavel: a.instavel };
    if (a.inerte) { r.estragou = true; r.linhas = ['As propriedades se anularam por completo: sobrou só uma lama inútil.']; }
    else if (a.instavel && total < dc) {
      r.estourou = true;
      const v = f.blocos.find((x) => x.auto === 'vida');
      const d = RPG.dados.lancar('1d6'); const dano = d ? d.total : 1 + Math.floor(Math.random() * 6);
      r.dano = v ? Math.min(dano, Math.max(0, v.marcados - 1)) : 0;
      if (v) v.marcados -= r.dano;
      r.linhas = [`A mistura instável explode! ${f.nome} leva ${r.dano} de dano (sempre sobra 1 de Vida).`];
    } else {
      r.pot = lim(a.pot + (total >= 10 ? 1 : 0) - (total <= 3 ? 1 : 0), 0, a.max);
      r.obra = total >= 10 && a.pot < a.max;
      if (r.pot < 1) { r.estragou = true; r.linhas = ['A mistura desandou e estragou os ingredientes.']; }
      else {
        const [nm, ic, tag] = BASE[a.tipo];
        const nome = `${nm} ${POT[r.pot - 1]}`;
        const it = { id: RPG.uid(), nome, tag, peso: 0, descricao: `${ic} Feita por ${f.nome} na bancada de alquimia.`, campos: [{ id: RPG.uid(), rotulo: 'Potência', valor: `${POT[r.pot - 1]} (${r.pot})` }, { id: RPG.uid(), rotulo: 'Feita por', valor: f.nome }], efeitos: efeitosDe(a.tipo, r.pot) };
        const bl = RPG.blocos.blocoItens(f);
        if (bl) bl.itens.push(it); else RPG.oficios.mexerMat(O, nome, 1);
        r.item = it;
        r.linhas = [`${ic} ${nome}${r.obra ? ' (obra-prima!)' : ''}${bl ? ` guardada(o) com ${f.nome}` : ' foi aos Materiais'}.`];
      }
    }
    RPG.diario.registrar(`⚗️ ${f.nome} mexeu na alquimia: ${r.estourou ? 'explodiu' : r.estragou ? 'estragou' : r.item.nome}. [2d6 ${roll}${bonus ? ' +' + bonus : ''} = ${total}]`);
    if (salvar) salvar();
    return r;
  }

  function editorIngredientes(refazer) {
    const D = db();
    const nome = h('input', { type: 'text', placeholder: 'Nome exato (ex.: Pó de salamandra)' });
    const campos = Object.entries(PROPS).map(([k, v]) => ({ k, v, el: h('input', { type: 'number', min: 0, max: 3, value: 0, class: 'we-peso', 'aria-label': v[1] }) }));
    const lista = h('div', { class: 'cz-defs' });
    const desenhar = () => lista.replaceChildren(...(D.ingr.length ? D.ingr.map((i) => h('div', { class: 'of-mat' }, h('span', { class: 'of-mat-n' }, `${i.nome} · ${textoProps(i.props)}`), h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Apagar', onClick: () => { D.ingr.splice(D.ingr.indexOf(i), 1); desenhar(); } }, '✕'))) : [h('p', { class: 'dica' }, 'Nenhuma definição sua ainda.')]));
    desenhar();
    RPG.modal({ titulo: '⚙ Ingredientes da alquimia', corpo: h('div', { class: 'ml-form' },
      h('p', { class: 'dica' }, 'O jogo já conhece ervas, cogumelos, enxofre, gelo, venenos etc. Aqui você ensina o que ele não conhece, ou muda um que já conhece. Cada propriedade vai de 0 a 3. Cura e Veneno se anulam; Fogo e Gelo se anulam.'),
      h('label', {}, 'Nome ', nome), ...campos.map((c) => h('label', {}, `${c.v[0]} ${c.v[1]} `, c.el)),
      h('button', { type: 'button', class: 'btn pequeno', onClick: () => {
        const n = nome.value.trim();
        if (!n) return RPG.toast('Dê um nome ao ingrediente.');
        const novo = { nome: n, props: fixa(Object.fromEntries(campos.map((c) => [c.k, c.el.value]))) };
        const ant = D.ingr.findIndex((i) => sem(i.nome) === sem(n));
        if (ant >= 0) D.ingr[ant] = novo; else D.ingr.push(novo);
        nome.value = ''; desenhar();
      } }, 'Salvar ingrediente'), lista),
    botoes: [{ texto: 'Pronto', tipo: 'primario' }], aoFechar: refazer });
  }

  function abrir(cfg) {
    cfg = cfg || {};
    const equipe = grupo();
    if (!equipe.length) return RPG.toast('Nenhum personagem no grupo.');
    const nivel = lim(parseInt(cfg.nivel, 10) || 1, 1, 3);
    const E = { quem: cfg.ficha && equipe.includes(cfg.ficha) ? cfg.ficha : (RPG.diario.ativa() || equipe[0]), sel: [] };
    const corpo = h('div', { class: 'cz alq' });
    const salvar = () => { if (cfg.salvar) cfg.salvar(); };
    const pinta = (...x) => corpo.replaceChildren(...x.filter(Boolean));
    const escolhidos = () => E.sel.map((n) => { const x = pool().find((y) => sem(y.nome) === sem(n)); return x ? { nome: x.nome, def: x.def } : null; }).filter(Boolean);

    function previa(a) {
      if (a.vazio) return h('p', { class: 'dica' }, 'Escolha de 1 a 3 ingredientes para o caldeirão.');
      const eixos = h('p', { class: 'alq-eixos' }, `💚/☠️ líquido ${a.c > 0 ? '+' : ''}${a.c} (cura − veneno) · 🔥/❄️ líquido ${a.f > 0 ? '+' : ''}${a.f} (fogo − gelo)`);
      if (a.inerte) return h('div', {}, eixos, h('p', { class: 'dica cz-aviso' }, 'As propriedades se anulam: não sai nada, e os ingredientes se perdem.'));
      const [nm, ic] = BASE[a.tipo];
      return h('div', {}, eixos,
        h('p', {}, h('b', {}, `${ic} ${nm} ${POT[a.pot - 1]}`), ` (potência ${a.pot} de no máximo ${a.max} nesta bancada)`),
        a.instavel ? h('p', { class: 'dica cz-aviso' }, `Mistura instável: 2d6${bonusDe(E.quem, nivel) ? ' +' + bonusDe(E.quem, nivel) : ''} precisa de ${dificuldade(nivel)} ou mais, senão explode.`) : h('p', { class: 'dica' }, `Rolagem 2d6${bonusDe(E.quem, nivel) ? ' +' + bonusDe(E.quem, nivel) : ''}: 10 ou mais = obra-prima (+1 potência); 3 ou menos = falha (−1 potência).`));
    }

    function telaEscolha() {
      const P = pool(), ings = escolhidos(), a = analisar(ings, nivel);
      const usados = (nome) => E.sel.filter((n) => sem(n) === sem(nome)).length;
      pinta(
        h('p', { class: 'dica' }, `⚗️ ${cfg.local ? cfg.local.nome + ' · ' : ''}Bancada de alquimia nível ${nivel}.`),
        h('div', { class: 'or-linha' }, h('label', {}, 'Quem mexe ', h('select', { class: 'sel', onChange: (e) => { E.quem = equipe.find((f) => f.id === e.target.value); telaEscolha(); } }, ...equipe.map((f) => h('option', { value: f.id, selected: f === E.quem }, f.nome))))),
        h('h4', { class: 'sub-titulo' }, `Ingredientes (${E.sel.length}/3)`),
        h('div', { class: 'cz-ings' }, ...(P.length ? P.map((x) => {
          const u = usados(x.nome);
          return h('button', { type: 'button', class: 'cz-ing' + (u ? ' on' : ''), disabled: !u && (E.sel.length >= 3 || x.qtd - u < 1), title: textoProps(x.def.props), onClick: () => { if (u && (E.sel.length >= 3 || x.qtd - u < 1)) { E.sel.splice(E.sel.findIndex((n) => sem(n) === sem(x.nome)), 1); } else if (!u || (E.sel.length < 3 && x.qtd - u >= 1)) { E.sel.push(x.nome); } telaEscolha(); } },
            h('b', {}, x.nome), h('small', {}, `${u ? u + ' no caldeirão · ' : ''}tem ${x.qtd}`), h('small', {}, textoProps(x.def.props)));
        }) : [h('p', { class: 'vazio' }, 'Nenhum ingrediente alquímico por aqui. Colete ervas, cogumelos, enxofre, gelo…, ou ensine ao jogo o que um material seu é, em ⚙ Ingredientes.')])),
        E.sel.length ? h('button', { type: 'button', class: 'btn-mini', onClick: () => { E.sel = []; telaEscolha(); } }, 'Esvaziar caldeirão') : null,
        previa(a),
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', disabled: a.vazio, onClick: () => resultado(ings, a) }, '⚗️ Misturar (60 min)'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => editorIngredientes(telaEscolha) }, '⚙ Ingredientes')));
    }

    function resultado(ings, a) {
      const r = misturar(ings, a, E.quem, nivel, salvar);
      const ic = r.estourou ? '💥' : r.estragou ? '🫠' : '✨';
      pinta(
        h('div', { class: 'cz-prato' }, h('div', { class: 'cz-prato-ic' }, ic), h('b', {}, r.item ? r.item.nome : r.estourou ? 'Explosão!' : 'Mistura estragada')),
        h('p', { class: 'alq-dado' }, `🎲 2d6 = ${r.roll}${r.bonus ? ` +${r.bonus} = ${r.total}` : ''}${r.instavel ? ` (precisava de ${r.dc})` : ''}`),
        ...r.linhas.map((t) => h('p', {}, t)),
        r.item ? h('p', { class: 'dica' }, 'Poções se usam na ficha (item) e bombas na Batalha. Cada uma se gasta ao usar.') : null,
        h('p', { class: 'dica' }, 'Levou 60 min.'),
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: () => { E.sel = []; telaEscolha(); } }, 'Misturar outra')));
    }

    RPG.modal({ titulo: '⚗️ Alquimia', corpo, botoes: [{ texto: 'Fechar' }], aoFechar: () => { salvar(); if (cfg.aoFechar) cfg.aoFechar(); }, classe: 'cozinha-modal' });
    telaEscolha();
    return { corpo, E };
  }

  RPG.alquimia = { abrir, definicao, pool, analisar, misturar, normalizar, db, PROPS, BASE };
})();
