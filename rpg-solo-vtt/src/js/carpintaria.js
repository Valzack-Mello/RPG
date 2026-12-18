// Bancada de Carpintaria (1.140): flechas, ferramentas e armadilhas, em LOTES. Material vem dos Materiais e dos inventários do grupo (por nome).
// Receitas (por lote): Flechas 2 madeira + 2 penas → 10 flechas (Materiais) · Caixa de Ferramentas 2 madeira + 3 metal · Jogo de Panelas 2 madeira + 1 metal (itens da Wiki, 1 por vez)
//   · Armadilha de espinhos 2 madeira + 1 metal → 1 armadilha · Armadilha de rede 2 madeira + 2 corda → 1 armadilha. Armadilhas são itens de uso na Batalha (Dano/Condição), gastos ao usar.
// LOTE: 1 a 3 vezes a receita de uma vez (custo e produção multiplicam). Tamanho máximo = nível da bancada + 1 (até 3). Cada lote leva 30 min.
// Rolagem 2d6 + bônus (nível −1; +1 se a profissão for carpinteiro ou artesão) contra a dificuldade da receita (7, 9 ou 8):
//   dificuldade +4 ou mais = obra-prima: sobra material (volta metade do custo) · atingiu = tudo certo · até 3 abaixo = desperdício (rende metade, arredondado para baixo) · mais baixo, ou 3 ou menos = estragou (nada sai).
// API: RPG.carpintaria.abrir({ ficha, nivel, salvar, local:{nome}, aoFechar }) · RECEITAS · analisar(rec, lote, f, nivel) · trabalhar(rec, lote, f, nivel, salvar)
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const F = () => RPG.forja;
  const RE = { madeira: /\b(madeira|tabua|tronco|graveto|galho|prancha)s?\b/i, pena: /\bpenas?\b/i, metal: /\b(ferro|aco|metal|lingote|bronze|barra|sucata|mithril|prata)s?\b/i, corda: /\b(corda|fibra|cipo|cordao|barbante)s?\b/i };
  const ROT = { madeira: 'madeira', pena: 'penas', metal: 'metal', corda: 'corda' };
  const CANON = { madeira: 'Madeira', pena: 'Pena', metal: 'Barra de ferro', corda: 'Corda' };
  const RECEITAS = [
    { id: 'flechas', ic: '🏹', nome: 'Flechas', grupo: 'Munição', custo: { madeira: 2, pena: 2 }, dc: 7, tipo: 'mat', res: 'Flechas', qtd: 10 },
    { id: 'caixa', ic: '🧰', nome: 'Caixa de Ferramentas', grupo: 'Ferramentas', custo: { madeira: 2, metal: 3 }, dc: 9, tipo: 'item', res: 'Caixa de Ferramentas', qtd: 1, unico: true },
    { id: 'panelas', ic: '🍳', nome: 'Jogo de Panelas', grupo: 'Ferramentas', custo: { madeira: 2, metal: 1 }, dc: 9, tipo: 'item', res: 'Jogo de Panelas', qtd: 1, unico: true },
    { id: 'espinhos', ic: '🪤', nome: 'Armadilha de espinhos', grupo: 'Armadilhas', custo: { madeira: 2, metal: 1 }, dc: 8, tipo: 'armadilha', qtd: 1, efeitos: [{ tipo: 'Dano', valor: '2d6', alvo: 'um' }, { tipo: 'Condição', condicao: 'Sangramento', valor: '2', rodadas: 2, alvo: 'um' }], desc: 'Espinhos escondidos: 2d6 de dano e sangramento.' },
    { id: 'rede', ic: '🕸️', nome: 'Armadilha de rede', grupo: 'Armadilhas', custo: { madeira: 2, corda: 2 }, dc: 8, tipo: 'armadilha', qtd: 1, efeitos: [{ tipo: 'Condição', condicao: 'Lentidão', valor: '2', rodadas: 3, alvo: 'um' }, { tipo: 'Condição', condicao: 'Paralisia', valor: '40', rodadas: 2, alvo: 'um' }], desc: 'Rede e cordas: deixa o inimigo lento e com 40% de perder a vez.' },
  ];
  const maxLote = (nivel) => lim(nivel + 1, 1, 3);
  const bonusDe = (f, nivel) => Math.max(0, nivel - 1) + (/carpint|artes/i.test((f && f.profissao) || '') ? 1 : 0);
  const rolar = () => { const r = RPG.dados.lancar('2d6'); return r ? r.total : 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6); };
  const tem = (k) => F().total(RE[k]);
  const custoDe = (rec, lote) => Object.fromEntries(Object.entries(rec.custo).map(([k, n]) => [k, n * lote]));
  const falta = (rec, lote) => Object.entries(custoDe(rec, lote)).filter(([k, n]) => tem(k) < n).map(([k, n]) => `${ROT[k]} (precisa de ${n}, tem ${tem(k)})`);
  const tipoLote = (rec, lote) => (rec.unico ? 1 : lote);
  const producao = (rec, lote) => rec.qtd * tipoLote(rec, lote);

  function analisar(rec, lote, f, nivel) {
    lote = rec.unico ? 1 : lote;
    return { lote, custo: custoDe(rec, lote), faltam: falta(rec, lote), dc: rec.dc, bonus: bonusDe(f, nivel), rende: producao(rec, lote), min: 30 * lote };
  }
  function entregar(rec, n, f) {
    const O = RPG.oficios.db();
    if (rec.tipo === 'armadilha') {
      const bl = RPG.blocos.blocoItens(f);
      if (!bl) { RPG.oficios.mexerMat(O, rec.nome, n); return `${n}× ${rec.nome} foi aos Materiais`; }
      for (let i = 0; i < n; i++) bl.itens.push({ id: RPG.uid(), nome: rec.nome, tag: 'Bomba', peso: 1, descricao: `${rec.ic} ${rec.desc} Se usa na Batalha.`, campos: [{ id: RPG.uid(), rotulo: 'Feita por', valor: f.nome }], efeitos: rec.efeitos.map((x) => ({ ...x })) });
      return `${n}× ${rec.nome} com ${f.nome}`;
    }
    if (rec.tipo === 'item') {
      const ent = RPG.eventos && RPG.eventos.entradaPorNome(rec.res);
      if (ent) { for (let i = 0; i < n; i++) RPG.eventos.darItem(f, ent); return `${n}× ${rec.res} com ${f.nome}`; }
      RPG.oficios.mexerMat(O, rec.res, n); return `${n}× ${rec.res} foi aos Materiais (sem entrada na Wiki)`;
    }
    RPG.oficios.mexerMat(O, rec.res, n); return `${n}× ${rec.res} aos Materiais`;
  }
  // faz o trabalho: gasta, rola e entrega. { rotulo: 'obra'|'ok'|'desperdicio'|'estragou', roll, bonus, total, dc, rende, devolvido, onde }
  function trabalhar(rec, lote, f, nivel, salvar) {
    lote = rec.unico ? 1 : lote;
    const gasto = {};
    for (const [k, n] of Object.entries(custoDe(rec, lote))) gasto[k] = F().gastar(RE[k], n);
    RPG.relogio.avancar(camp(), 30 * lote);
    const roll = rolar(), bonus = bonusDe(f, nivel), total = roll + bonus, dc = rec.dc;
    const r = { roll, bonus, total, dc, lote };
    const cheio = producao(rec, lote);
    if (roll <= 3 || total < dc - 3) { r.rotulo = 'estragou'; r.rende = 0; }
    else if (total < dc) { r.rotulo = 'desperdicio'; r.rende = Math.floor(cheio / 2); }
    else if (total >= dc + 4) { r.rotulo = 'obra'; r.rende = cheio; }
    else { r.rotulo = 'ok'; r.rende = cheio; }
    if (r.rotulo === 'desperdicio' && r.rende < 1) r.rotulo = 'estragou';
    if (r.rende > 0) r.onde = entregar(rec, r.rende, f);
    if (r.rotulo === 'obra') {
      const O = RPG.oficios.db(); r.devolvido = [];
      for (const [k, n] of Object.entries(custoDe(rec, lote))) { const d = Math.floor(n / 2); if (d > 0) { RPG.oficios.mexerMat(O, CANON[k], d); r.devolvido.push(`${d} ${ROT[k]}`); } }
    }
    RPG.diario.registrar(`🪚 ${f.nome} trabalhou na carpintaria (${rec.nome}${lote > 1 ? ' ×' + lote : ''}): ${r.rotulo === 'estragou' ? 'estragou' : r.rotulo === 'desperdicio' ? 'desperdício, rendeu ' + r.rende : 'rendeu ' + r.rende}. [2d6 ${roll}${bonus ? ' +' + bonus : ''} = ${total} contra ${dc}]`);
    if (salvar) salvar();
    return r;
  }

  function abrir(cfg) {
    cfg = cfg || {};
    const equipe = camp().grupo || [];
    if (!equipe.length) return RPG.toast('Nenhum personagem no grupo.');
    const nivel = lim(parseInt(cfg.nivel, 10) || 1, 1, 3);
    const E = { quem: cfg.ficha && equipe.includes(cfg.ficha) ? cfg.ficha : (RPG.diario.ativa() || equipe[0]), rec: RECEITAS[0].id, lote: 1 };
    const corpo = h('div', { class: 'cz alq' });
    const salvar = () => { if (cfg.salvar) cfg.salvar(); };
    const pinta = (...x) => corpo.replaceChildren(...x.filter(Boolean));

    function tela() {
      const rec = RECEITAS.find((r) => r.id === E.rec), mx = maxLote(nivel);
      E.lote = lim(E.lote, 1, mx);
      const a = analisar(rec, E.lote, E.quem, nivel);
      pinta(
        h('p', { class: 'dica' }, `🪚 ${cfg.local ? cfg.local.nome + ' · ' : ''}Carpintaria nível ${nivel}. Madeira: ${tem('madeira')} · Penas: ${tem('pena')} · Metal: ${tem('metal')} · Corda: ${tem('corda')}.`),
        h('div', { class: 'or-linha' }, h('label', {}, 'Quem trabalha ', h('select', { class: 'sel', onChange: (e) => { E.quem = equipe.find((f) => f.id === e.target.value); tela(); } }, ...equipe.map((f) => h('option', { value: f.id, selected: f === E.quem }, f.nome))))),
        h('div', { class: 'cz-ings' }, ...RECEITAS.map((r) => h('button', { type: 'button', class: 'cz-ing' + (r.id === E.rec ? ' on' : ''), onClick: () => { E.rec = r.id; tela(); } }, h('b', {}, `${r.ic} ${r.nome}`), h('small', {}, r.grupo)))),
        rec.unico ? h('p', { class: 'dica' }, 'Ferramentas saem uma por vez.') : h('div', { class: 'or-linha' }, h('span', {}, 'Lote: '), ...[1, 2, 3].map((n) => h('button', { type: 'button', class: 'btn pequeno' + (E.lote === n ? ' primario' : ''), disabled: n > mx, 'aria-pressed': E.lote === n ? 'true' : 'false', title: n > mx ? 'Precisa de uma bancada de nível maior' : '', onClick: () => { E.lote = n; tela(); } }, '×' + n))),
        h('p', {}, `Custo: ${Object.entries(a.custo).map(([k, n]) => `${n} ${ROT[k]}`).join(' + ')}. Rende: ${a.rende}× ${rec.res || rec.nome}.`),
        rec.desc ? h('p', { class: 'dica' }, rec.desc) : null,
        h('p', { class: 'dica' }, `Rolagem 2d6${a.bonus ? ' +' + a.bonus : ''} contra ${a.dc}: ${a.dc + 4}+ obra-prima (sobra material), ${a.dc}+ certo, até 3 abaixo desperdício (rende metade), pior estraga tudo. Leva ${a.min} min.`),
        a.faltam.length ? h('p', { class: 'dica cz-aviso' }, 'Falta: ' + a.faltam.join(', ') + '.') : null,
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', disabled: !!a.faltam.length, onClick: () => resultado(rec) }, `🪚 Trabalhar (${a.min} min)`)));
    }

    function resultado(rec) {
      const r = trabalhar(rec, E.lote, E.quem, nivel, salvar);
      const ic = { obra: '✨', ok: '🪚', desperdicio: '🪵', estragou: '🫠' }[r.rotulo];
      const txt = { obra: 'Obra-prima! Sobrou material.', ok: 'Saiu tudo certo.', desperdicio: 'Muito desperdício: rendeu só metade.', estragou: 'A madeira rachou e nada se aproveitou.' }[r.rotulo];
      pinta(h('div', { class: 'cz-prato' }, h('div', { class: 'cz-prato-ic' }, ic), h('b', {}, r.rende ? `${r.rende}× ${rec.res || rec.nome}` : 'Nada saiu')),
        h('p', { class: 'alq-dado' }, `🎲 2d6 = ${r.roll}${r.bonus ? ` +${r.bonus} = ${r.total}` : ''} (precisava de ${r.dc})`),
        h('p', {}, txt), r.onde ? h('p', {}, r.onde + '.') : null,
        r.devolvido && r.devolvido.length ? h('p', { class: 'dica' }, 'Voltou aos Materiais: ' + r.devolvido.join(', ') + '.') : null,
        h('p', { class: 'dica' }, `Levou ${30 * r.lote} min.`),
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: tela }, 'Voltar à bancada')));
    }

    RPG.modal({ titulo: '🪚 Carpintaria', corpo, botoes: [{ texto: 'Fechar' }], aoFechar: () => { salvar(); if (cfg.aoFechar) cfg.aoFechar(); }, classe: 'cozinha-modal' });
    tela();
    return { corpo, E };
  }

  RPG.carpintaria = { abrir, RECEITAS, analisar, trabalhar, maxLote, entregar };
})();
