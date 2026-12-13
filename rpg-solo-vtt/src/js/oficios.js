// Ofícios: materiais do grupo + receitas. Fabricar consome materiais, rola d20 e entrega o resultado (item da Wiki, comida, água ou material).
// Dados: camp.oficios = { mat:[{id,nome,qtd}], receitas:[{id,nome,ic,ing:[{nome,qtd}],res:{nome,qtd},dest,dc,min,nota,prof,ferr,est,tipo}], iniciou, v30, precoTroca }
// 1.99: receitas podem exigir Profissão, Ferramenta (item com usos, no inventário de quem faz) e Estação (Mesa de Reparos etc., num local do Mapa). Ingredientes valem dos Materiais E dos inventários do grupo.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const d = (n) => 1 + Math.floor(Math.random() * n);
  const camp = () => RPG.getCamp();
  const norm = (s) => String(s || '').trim().toLowerCase();
  const DESTS = { item: '🎒 Item da Wiki (vai pro inventário)', comida: '🍖 Comida dos mantimentos', agua: '💧 Água dos mantimentos', mat: '📦 Material' };
  const INICIAIS = [
    { nome: 'Poção de cura', ic: '🧪', ing: [{ nome: 'Erva curativa', qtd: 2 }, { nome: 'Água limpa', qtd: 1 }], res: { nome: 'Poção de cura', qtd: 1 }, dest: 'item', dc: 10, min: 60, nota: 'Crie uma entrada "Poção de cura" na Wiki para ela ir ao inventário.' },
    { nome: 'Ração de viagem', ic: '🍖', ing: [{ nome: 'Carne', qtd: 1 }, { nome: 'Sal', qtd: 1 }], res: { nome: 'Ração', qtd: 3 }, dest: 'comida', dc: 6, min: 30, nota: 'Rende 3 de comida nos mantimentos.' },
    { nome: 'Flechas', ic: '🏹', ing: [{ nome: 'Madeira', qtd: 2 }, { nome: 'Pena', qtd: 2 }], res: { nome: 'Flechas', qtd: 10 }, dest: 'mat', dc: 8, min: 45, nota: '' },
    { nome: 'Antídoto', ic: '💚', ing: [{ nome: 'Erva curativa', qtd: 1 }, { nome: 'Cogumelo', qtd: 1 }], res: { nome: 'Antídoto', qtd: 1 }, dest: 'mat', dc: 12, min: 60, nota: 'Fica nos Materiais; use como achar melhor na história.' },
    { nome: 'Tocha', ic: '🔥', ing: [{ nome: 'Madeira', qtd: 1 }, { nome: 'Resina', qtd: 1 }], res: { nome: 'Tocha', qtd: 2 }, dest: 'mat', dc: 4, min: 15, nota: '' },
  ];
  const CAIXA = 'Caixa de Ferramentas';
  const PROFISSOES_INICIAIS = [
    { nome: 'Bolo de Vó', ic: '🎂', ing: [{ nome: 'Leite', qtd: 1 }, { nome: 'Farinha', qtd: 1 }, { nome: 'Ovos', qtd: 1 }, { nome: 'Milho', qtd: 1 }], res: { nome: 'Porção de Bolo de Vó', qtd: 7 }, dest: 'item', dc: 6, min: 45, nota: 'Rende 7 porções. Os ingredientes crus também podem ser comidos, mas curam bem menos.', prof: 'Cozinheiro', ferr: 'Jogo de Panelas', est: '', tipo: '' },
    { nome: 'Reparar equipamento', ic: '🔧', ing: [], res: { nome: 'Equipamento reparado', qtd: 1 }, dest: 'mat', dc: 2, min: 30, nota: 'Devolve todos os usos de um item do grupo que se desgasta (ferramentas, máquinas…). Gasta 1 uso da Caixa de Ferramentas.', prof: 'Mecânico', ferr: CAIXA, est: '', tipo: 'reparo' },
  ];
  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    return {
      iniciou: !!x.iniciou, v30: !!x.v30, precoTroca: lim(parseInt(x.precoTroca, 10) || 50, 0, 99999),
      mat: (Array.isArray(x.mat) ? x.mat : []).filter((m) => m && m.nome).slice(0, 100).map((m) => ({ id: String(m.id || RPG.uid()), nome: String(m.nome).slice(0, 40), qtd: lim(parseInt(m.qtd, 10) || 0, 0, 9999) })),
      receitas: (Array.isArray(x.receitas) ? x.receitas : []).filter((r) => r && r.nome).slice(0, 60).map((r) => ({
        id: String(r.id || RPG.uid()), nome: String(r.nome).slice(0, 50), ic: String(r.ic || '🔨').slice(0, 4),
        ing: (Array.isArray(r.ing) ? r.ing : []).filter((i) => i && i.nome).slice(0, 10).map((i) => ({ nome: String(i.nome).slice(0, 40), qtd: lim(parseInt(i.qtd, 10) || 1, 1, 99) })),
        res: { nome: String((r.res && r.res.nome) || r.nome).slice(0, 50), qtd: lim(parseInt(r.res && r.res.qtd, 10) || 1, 1, 99) },
        dest: DESTS[r.dest] ? r.dest : 'mat', dc: lim(parseInt(r.dc, 10) || 10, 2, 25), min: lim(parseInt(r.min, 10) || 30, 0, 2880), nota: String(r.nota || '').slice(0, 200),
        prof: String(r.prof || '').slice(0, 40), ferr: String(r.ferr || '').slice(0, 40), est: String(r.est || '').slice(0, 40), tipo: r.tipo === 'reparo' ? 'reparo' : '',
      })),
    };
  }
  function db() {
    const c = camp();
    if (!c.oficios || typeof c.oficios !== 'object' || !Array.isArray(c.oficios.mat) || !Array.isArray(c.oficios.receitas)) c.oficios = normalizar(c.oficios);
    if (!c.oficios.iniciou) { c.oficios.iniciou = true; c.oficios.receitas = INICIAIS.map((r) => ({ ...r, id: RPG.uid() })); }
    if (!c.oficios.v30) {
      c.oficios.v30 = true;
      for (const r of PROFISSOES_INICIAIS) if (!c.oficios.receitas.some((x) => norm(x.nome) === norm(r.nome))) c.oficios.receitas.push({ ...r, id: RPG.uid() });
    }
    return c.oficios;
  }
  const grupoFichas = () => camp().grupo || [];
  const itensDe = (f) => (RPG.blocos.blocoItens(f).itens || []);
  const noInventario = (nome) => grupoFichas().reduce((n, f) => n + itensDe(f).filter((it) => norm(it.nome) === norm(nome)).length, 0);
  const temMat = (O, nome) => { const m = O.mat.find((x) => norm(x.nome) === norm(nome)); return m ? m.qtd : 0; };
  // ingrediente = Materiais do grupo + itens com esse nome nos inventários
  const tem = (O, nome) => temMat(O, nome) + noInventario(nome);
  function gastar(O, nome, n) {
    const dosMat = Math.min(n, temMat(O, nome));
    if (dosMat) mexerMat(O, nome, -dosMat);
    let resto = n - dosMat;
    for (const f of grupoFichas()) {
      const lista = itensDe(f);
      for (let i = lista.length - 1; i >= 0 && resto > 0; i--) if (norm(lista[i].nome) === norm(nome)) (lista.splice(i, 1), resto--);
    }
  }
  const ferramentaUsavel = (f, nome) => itensDe(f).find((it) => norm(it.nome) === norm(nome) && !RPG.blocos.itemGasto(it)) || null;
  function gastarUso(it) { const u = RPG.blocos.usosInfo(it); if (u) (it.real || it).usosGastos = u.gastos + 1; }
  // estação fixa (Mesa de Reparos, Bigorna…): o local do hexágono onde o grupo está precisa tê-la (Wiki › local › Estações)
  function estacaoAqui(nome) {
    const mp = camp().mapa;
    const id = mp && mp.grupo && mp.locais ? mp.locais[mp.grupo] : null;
    const ent = id ? RPG.wiki.achaEntrada(id) : null;
    return ent && (ent.estacoes || []).some((x) => norm(x) === norm(nome)) ? ent : null;
  }
  const tipoProf = (f, prof) => !prof || norm(f.profissao) === norm(prof);
  // motivo de NÃO poder fazer (vazio = pode)
  function faltaPara(r, f) {
    if (!tipoProf(f, r.prof)) return `${f.nome} não é ${r.prof}.`;
    if (r.ferr && !ferramentaUsavel(f, r.ferr)) return `${f.nome} precisa de "${r.ferr}" no inventário (e ela não pode estar gasta).`;
    if (r.est && !estacaoAqui(r.est)) return `Precisa de "${r.est}": leve o grupo a um local que tenha essa estação.`;
    return '';
  }
  function mexerMat(O, nome, n) {
    let m = O.mat.find((x) => norm(x.nome) === norm(nome));
    if (!m) { if (n <= 0 || O.mat.length >= 100) return; m = { id: RPG.uid(), nome: String(nome).slice(0, 40), qtd: 0 }; O.mat.push(m); }
    m.qtd = lim(m.qtd + n, 0, 9999);
    if (!m.qtd) O.mat.splice(O.mat.indexOf(m), 1);
  }
  const podeFazer = (O, r) => r.tipo === 'reparo' || r.ing.every((i) => tem(O, i.nome) >= i.qtd);
  function parseIng(txt) {
    return String(txt || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = l.match(/^(\d+)\s*x?\s+(.+)$/i); return m ? { qtd: +m[1], nome: m[2].trim() } : { qtd: 1, nome: l }; });
  }

  // fabrica: devolve o texto do resultado
  function fabricar(r, f, salvar) {
    const O = db();
    const c = camp();
    if (!podeFazer(O, r)) return RPG.toast('Faltam materiais.');
    const falta = faltaPara(r, f);
    if (falta) return RPG.toast(falta);
    if (r.ferr) gastarUso(ferramentaUsavel(f, r.ferr));
    const mod = (RPG.acampamento ? RPG.acampamento.modMoral(RPG.acampamento.db()) : 0) + (RPG.males ? RPG.males.modFogo(f) : 0);
    const dado = d(20);
    const t = dado + mod;
    let txt;
    if (dado === 1 || t < r.dc) {
      const perde = dado === 1 ? 1 : 0.5; // falha: perde metade; 1 natural: perde tudo
      for (const i of r.ing) gastar(O, i.nome, Math.ceil(i.qtd * perde));
      txt = `${f.nome} falhou ao fabricar ${r.nome} [d20 ${dado}${mod ? (mod > 0 ? ' +' + mod : ' −' + Math.abs(mod)) : ''} contra ${r.dc}]. ${dado === 1 ? 'Perdeu todos os materiais!' : 'Perdeu parte dos materiais.'}`;
    } else {
      for (const i of r.ing) gastar(O, i.nome, i.qtd);
      let qtd = r.res.qtd;
      const mestre = t >= r.dc + 10;
      if (mestre) qtd += Math.max(1, Math.round(qtd * 0.5));
      let onde = '';
      if (r.dest === 'comida' && c.mapa) { RPG.viagem.cfg(c.mapa).comida += qtd; onde = 'aos mantimentos'; }
      else if (r.dest === 'agua' && c.mapa) { RPG.viagem.cfg(c.mapa).agua += qtd; onde = 'aos mantimentos'; }
      else if (r.dest === 'item') {
        const ent = RPG.eventos.entradaPorNome(r.res.nome);
        if (ent) { for (let k = 0; k < qtd; k++) RPG.eventos.darItem(f, ent); onde = `ao inventário de ${f.nome}`; }
        else { mexerMat(O, r.res.nome, qtd); onde = 'aos Materiais (crie uma entrada na Wiki com esse nome para ir ao inventário)'; }
      } else { mexerMat(O, r.res.nome, qtd); onde = 'aos Materiais'; }
      txt = `${f.nome} fabricou ${qtd}× ${r.res.nome}${mestre ? ' (obra-prima: rendeu a mais!)' : ''} [d20 ${dado}${mod ? (mod > 0 ? ' +' + mod : ' −' + Math.abs(mod)) : ''} contra ${r.dc}]. Foi ${onde}.`;
    }
    RPG.diario.registrar('🔨 ' + txt);
    if (r.min) RPG.relogio.avancar(c, r.min);
    salvar();
    return txt;
  }

  // Mecânico: devolve os usos de um item do grupo (gasta 1 uso da ferramenta)
  function reparar(r, f, salvar, pronto) {
    const falta = faltaPara(r, f);
    if (falta) return RPG.toast(falta);
    const B = RPG.blocos;
    const lista = [];
    for (const g of grupoFichas()) for (const it of itensDe(g)) { const u = B.usosInfo(it); if (u && u.gastos > 0) lista.push({ it, g, u }); }
    if (!lista.length) return RPG.toast('Nada do grupo está desgastado.');
    const sel = h('select', { class: 'sel' }, ...lista.map((x, i) => h('option', { value: i }, `${x.it.nome} (${x.g.nome}) — ${x.u.restam}/${x.u.max} usos`)));
    RPG.modal({ titulo: `${f.nome} vai reparar…`, corpo: sel, botoes: [{ texto: 'Cancelar' }, { texto: 'Reparar', tipo: 'primario', onClick: () => {
      const x = lista[+sel.value];
      gastarUso(ferramentaUsavel(f, r.ferr));
      (x.it.real || x.it).usosGastos = 0;
      const txt = `${f.nome} reparou ${x.it.nome} (${x.g.nome}): usos renovados.`;
      RPG.diario.registrar('🔧 ' + txt);
      if (r.min) RPG.relogio.avancar(camp(), r.min);
      salvar(); pronto(txt);
    } }] });
  }

  // Mesa de Reparos: trocar (equipar/guardar) um Implante exige a mesa no local E um mecânico (do grupo ou pago).
  function autorizarTroca(ficha, acao) {
    return new Promise((resolve) => {
      if (!estacaoAqui('Mesa de Reparos')) { RPG.toast('Trocar Implante precisa de uma Mesa de Reparos neste local. Em Wikis, edite o local e acrescente "Mesa de Reparos" em Estações.'); return resolve(false); }
      const O = db();
      const mecs = grupoFichas().filter((f) => norm(f.profissao) === 'mecanico' && ferramentaUsavel(f, CAIXA));
      const sel = h('select', { class: 'sel' }, ...mecs.map((f) => h('option', { value: f.id }, `${f.nome} — Mecânico do grupo (gasta 1 uso da ${CAIXA})`)), h('option', { value: 'npc' }, `Mecânico contratado — ${O.precoTroca} de ouro`));
      let feito = false;
      RPG.modal({ titulo: `Mesa de Reparos — ${acao}`,
        corpo: h('div', { class: 'ml-form' }, mecs.length ? null : h('p', { class: 'dica' }, `Ninguém do grupo é Mecânico com ${CAIXA} em condições. Dá para contratar um mecânico.`), h('label', {}, 'Quem faz ', sel)),
        aoFechar: () => setTimeout(() => resolve(feito), 0),
        botoes: [{ texto: 'Cancelar' }, { texto: 'Trocar', tipo: 'primario', onClick: () => {
          if (sel.value === 'npc') {
            if ((ficha.ouro || 0) < O.precoTroca) return RPG.toast(`Falta ouro: o mecânico cobra ${O.precoTroca}.`);
            ficha.ouro -= O.precoTroca;
          } else gastarUso(ferramentaUsavel(grupoFichas().find((x) => x.id === sel.value), CAIXA));
          RPG.relogio.avancar(camp(), 30);
          RPG.diario.registrar(`🔧 ${acao} na Mesa de Reparos (${ficha.nome}).`);
          feito = true;
        } }] });
    });
  }

  function render(container, c0, o) {
    const salvar = () => o.mudou();
    const redesenhar = () => render(container, c0, o);
    const O = db();
    const c = camp();
    const resultado = h('div', { class: 'of-res' });
    const nomeMat = h('input', { type: 'text', placeholder: 'Novo material (ex.: Erva curativa)', 'aria-label': 'Nome do material' });
    const qtdMat = h('input', { type: 'number', min: 1, value: 1, class: 'we-peso', 'aria-label': 'Quantidade' });
    const mp = c.mapa;
    const aqui = (mp && mp.grupo && mp.descobertas && mp.descobertas[mp.grupo]) || [];
    const colhiveis = aqui.filter((x) => (x.tipo === 'flora' || x.tipo === 'recurso' || x.tipo === 'fauna') && x.col !== c.relogio.dia);

    function coletar() {
      if (!colhiveis.length) return RPG.toast('Nada para coletar aqui hoje.');
      const nomes = [];
      for (const x of colhiveis) { const q = d(3); mexerMat(O, x.nome, q); x.col = c.relogio.dia; nomes.push(`${q}× ${x.nome}`); }
      RPG.diario.registrar('🌿 Coletou: ' + nomes.join(', ') + '.');
      RPG.relogio.avancar(c, 30);
      salvar(); redesenhar();
    }
    function editar(r) {
      const novo = !r;
      const x = r || { id: RPG.uid(), nome: '', ic: '🔨', ing: [], res: { nome: '', qtd: 1 }, dest: 'mat', dc: 10, min: 30, nota: '' };
      const nome = h('input', { type: 'text', value: x.nome, placeholder: 'Nome da receita' });
      const ic = h('input', { type: 'text', value: x.ic, class: 'we-peso', maxlength: 2 });
      const ing = h('textarea', { rows: 4, placeholder: '2 Erva curativa\n1 Água limpa' }, x.ing.map((i) => `${i.qtd} ${i.nome}`).join('\n'));
      const rn = h('input', { type: 'text', value: x.res.nome, placeholder: 'O que é produzido' });
      const rq = h('input', { type: 'number', min: 1, max: 99, value: x.res.qtd, class: 'we-peso' });
      const dest = h('select', { class: 'sel' }, ...Object.entries(DESTS).map(([k, v]) => h('option', { value: k, selected: x.dest === k }, v)));
      const dc = h('input', { type: 'number', min: 2, max: 25, value: x.dc, class: 'we-peso' });
      const min = h('input', { type: 'number', min: 0, max: 2880, value: x.min, class: 'we-peso' });
      const nota = h('input', { type: 'text', value: x.nota, placeholder: 'Observação (opcional)' });
      const prof = h('input', { type: 'text', value: x.prof || '', placeholder: 'ex.: Cozinheiro (vazio = qualquer um)', list: 'dl-prof' });
      const ferr = h('input', { type: 'text', value: x.ferr || '', placeholder: 'ex.: Jogo de Panelas (item no inventário, com usos)' });
      const est = h('input', { type: 'text', value: x.est || '', placeholder: 'ex.: Bigorna (precisa estar num local com ela)' });
      const reparo = h('input', { type: 'checkbox', checked: x.tipo === 'reparo' });
      RPG.modal({ titulo: novo ? 'Nova receita' : 'Editar receita', corpo: h('div', { class: 'ml-form' },
        h('label', {}, 'Nome ', nome), h('label', {}, 'Ícone ', ic), h('label', {}, 'Ingredientes (um por linha, “2 Erva”)', ing), h('label', {}, 'Produz ', rn, ' × ', rq), h('label', {}, 'Vai para ', dest),
        h('label', {}, 'Dificuldade (d20 ≥) ', dc), h('label', {}, 'Tempo (minutos) ', min), h('label', {}, 'Profissão exigida ', prof), h('label', {}, 'Ferramenta exigida ', ferr), h('label', {}, 'Estação exigida ', est), h('label', {}, reparo, ' É um reparo (devolve os usos de um item do grupo)'), h('label', {}, 'Nota ', nota)),
      botoes: [{ texto: 'Cancelar' }, ...(novo ? [] : [{ texto: 'Apagar', tipo: 'perigo', onClick: () => { O.receitas.splice(O.receitas.indexOf(r), 1); salvar(); redesenhar(); } }]), { texto: 'Salvar', tipo: 'primario', onClick: () => {
        if (!nome.value.trim()) return RPG.toast('Dê um nome à receita.');
        Object.assign(x, { nome: nome.value.trim(), ic: ic.value || '🔨', ing: parseIng(ing.value), res: { nome: rn.value.trim() || nome.value.trim(), qtd: +rq.value || 1 }, dest: dest.value, dc: +dc.value || 10, min: +min.value || 0, prof: prof.value.trim(), ferr: ferr.value.trim(), est: est.value.trim(), tipo: reparo.checked ? 'reparo' : '', nota: nota.value.trim() });
        if (novo) O.receitas.push(x);
        O.receitas.splice(0, O.receitas.length, ...normalizar({ receitas: O.receitas }).receitas);
        salvar(); redesenhar();
      } }] });
    }
    function escolher(r) {
      const todos = c.grupo || [];
      if (!todos.length) return RPG.toast('Nenhum personagem no grupo.');
      const g = todos.filter((f) => tipoProf(f, r.prof));
      if (!g.length) return RPG.toast(`Ninguém do grupo é ${r.prof}. A profissão é escolhida na Ficha (💼 Profissão).`);
      const faz = (f) => (r.tipo === 'reparo' ? reparar(r, f, salvar, mostrar) : mostrar(fabricar(r, f, salvar)));
      if (g.length === 1) return faz(g[0]);
      const sel = h('select', { class: 'sel' }, ...g.map((f) => h('option', { value: f.id }, f.nome)));
      RPG.modal({ titulo: `Quem ${r.tipo === 'reparo' ? 'repara' : 'fabrica'} ${r.nome}?`, corpo: sel, botoes: [{ texto: 'Cancelar' }, { texto: r.tipo === 'reparo' ? 'Continuar' : 'Fabricar', tipo: 'primario', onClick: () => faz(g.find((f) => f.id === sel.value)) }] });
    }
    function mostrar(txt) { if (!txt) return; salvar(); redesenhar(); const e = container.querySelector('.of-res'); if (e) e.textContent = txt; }

    container.replaceChildren(h('div', { class: 'or-pagina' },
      h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, '🔨 Ofícios'), h('span', { class: 'dica' }, 'Colete materiais, siga receitas e fabrique. O resultado depende de um d20.'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => RPG.cozinha.abrir({ salvar }) }, '🍲 Cozinha')),
      h('div', { class: 'or-grade' },
        h('div', { class: 'or-col' },
          h('section', { class: 'or-card' }, h('h3', {}, '📦 Materiais do grupo'),
            h('div', { class: 'or-linha' }, nomeMat, qtdMat, h('button', { type: 'button', class: 'btn pequeno', onClick: () => { if (!nomeMat.value.trim()) return; mexerMat(O, nomeMat.value.trim(), Math.max(1, +qtdMat.value || 1)); salvar(); redesenhar(); } }, '+ Adicionar')),
            h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn pequeno', disabled: !colhiveis.length, title: 'Colhe o que foi descoberto neste hexágono (flora, recursos, fauna)', onClick: coletar }, `🌿 Coletar aqui${colhiveis.length ? ` (${colhiveis.length})` : ''}`), h('small', { class: 'dica' }, mp && mp.grupo ? (colhiveis.length ? 'Gasta 30 min.' : 'Nada novo para coletar neste hexágono hoje. Registre descobertas no mapa.') : 'O grupo ainda não está no mapa.')),
            ...(O.mat.length ? O.mat.map((m) => h('div', { class: 'of-mat' }, h('span', { class: 'of-mat-n' }, m.nome), h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Menos', onClick: () => { mexerMat(O, m.nome, -1); salvar(); redesenhar(); } }, '−'), h('b', { class: 'ac-laco-v' }, String(m.qtd)), h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Mais', onClick: () => { mexerMat(O, m.nome, 1); salvar(); redesenhar(); } }, '+'))) : [h('p', { class: 'vazio' }, 'Sem materiais. Adicione ou colete.')])),
          h('section', { class: 'or-card' }, h('h3', {}, '📜 Último resultado'), resultado)),
        h('div', { class: 'or-col' },
          h('section', { class: 'or-card' }, h('div', { class: 'or-hist-topo' }, h('h3', {}, '📖 Receitas'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => editar(null) }, '+ Nova receita')),
            ...(O.receitas.length ? O.receitas.map((r) => {
              const ok = podeFazer(O, r);
              return h('div', { class: 'of-rec' + (ok ? ' pronta' : '') },
                h('div', { class: 'of-rec-cab' }, h('span', { class: 'ml-ic' }, r.ic), h('div', { class: 'ml-txt' }, h('b', {}, r.nome), h('small', { class: 'dica' }, `→ ${r.res.qtd}× ${r.res.nome} · dificuldade ${r.dc} · ${r.min} min`)),
                  h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Editar receita', onClick: () => editar(r) }, '✎')),
                (r.prof || r.ferr || r.est) ? h('div', { class: 'of-ing' },
                  r.prof ? h('span', { class: 'of-ing-i ' + ((c.grupo || []).some((f) => tipoProf(f, r.prof)) ? 'ok' : 'falta'), title: 'Profissão exigida' }, '💼 ' + r.prof) : null,
                  r.ferr ? h('span', { class: 'of-ing-i ' + ((c.grupo || []).some((f) => tipoProf(f, r.prof) && ferramentaUsavel(f, r.ferr)) ? 'ok' : 'falta'), title: 'Ferramenta no inventário de quem faz (gasta 1 uso)' }, '🧰 ' + r.ferr) : null,
                  r.est ? h('span', { class: 'of-ing-i ' + (estacaoAqui(r.est) ? 'ok' : 'falta'), title: 'O local do hexágono do grupo precisa ter esta estação' }, '🪑 ' + r.est) : null) : null,
                h('div', { class: 'of-ing' }, ...r.ing.map((i) => { const t = tem(O, i.nome); return h('span', { class: 'of-ing-i ' + (t >= i.qtd ? 'ok' : 'falta') }, `${i.nome} ${t}/${i.qtd}`); })),
                r.nota ? h('small', { class: 'dica' }, r.nota) : null,
                h('button', { type: 'button', class: 'btn pequeno', disabled: !ok, title: ok ? '' : 'Faltam materiais', onClick: () => escolher(r) }, r.tipo === 'reparo' ? '🔧 Reparar' : '🔨 Fabricar'));
            }) : [h('p', { class: 'vazio' }, 'Nenhuma receita.')]))))));
  }

  RPG.oficios = { gastar, render, db, normalizar, fabricar, mexerMat, tem, parseIng, autorizarTroca, estacaoAqui };
})();
