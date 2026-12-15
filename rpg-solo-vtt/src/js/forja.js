// Bancada da Forja (1.139): reparar e melhorar equipamento. Metal e carvão vêm dos Materiais e dos inventários do grupo.
// REPARAR (1 carvão): o item desgastado (com usos) vai ao fogo; o marcador de calor vai e volta: tire na faixa verde. Perfeito = todos os usos; frio = metade (mín. 1); queimado = nada (e o carvão se perde).
// MELHORAR (n metal + 1 carvão, n = o nível novo): +1, +2 ou +3 no Dano (ou na Defesa/Redução) do item. 2d6 + bônus precisa de 7, 9 ou 11. Falhou: só perde o material; no +3, falhar QUEBRA o item.
//   Bônus = nível da bancada −1, +1 se a profissão for ferreiro, mecânico ou artesão. Nível 1 melhora até +2; nível 2 ou 3 até +3. Tudo gasta 60 min (reparar 30).
// O item guarda it.forja (0 a 3) e it.forjaBase (valor original do campo). O nome ganha o sufixo " +n".
// API: RPG.forja.abrir({ ficha, nivel, salvar, local:{nome}, aoFechar }) · reparaveis() · melhoraveis() · consertar(...) · melhorar(...) · estoque()
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const sem = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const RE_METAL = /\b(ferro|aco|metal|lingote|bronze|barra|sucata|mithril|prata)s?\b/i;
  const RE_CARVAO = /\b(carvao|combustivel|coque)s?\b/i;
  const DC = [0, 7, 9, 11];
  const grupo = () => camp().grupo || [];
  const rolar = () => { const r = RPG.dados.lancar('2d6'); return r ? r.total : 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6); };
  const semMov = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const donos = () => grupo().flatMap((f) => [[RPG.blocos.blocoArmas(f), f], [RPG.blocos.blocoItens(f), f]].filter(([b]) => b).flatMap(([b, g]) => (b.itens || []).map((it) => ({ it, bl: b, f: g }))));

  // quanto há de metal e carvão (Materiais + itens do grupo) e como gastar
  function estoque(re) {
    const O = RPG.oficios.db();
    const mapa = new Map();
    for (const m of O.mat) if (m.qtd > 0 && re.test(sem(m.nome))) mapa.set(sem(m.nome), { nome: m.nome, qtd: m.qtd });
    for (const x of donos()) if (re.test(sem(x.it.nome))) { const k = sem(x.it.nome); const e = mapa.get(k) || { nome: x.it.nome, qtd: 0 }; e.qtd++; mapa.set(k, e); }
    return [...mapa.values()];
  }
  const total = (re) => estoque(re).reduce((a, x) => a + x.qtd, 0);
  // gasta n do que casar com re e devolve o que foi gasto: { nome: quantidade }
  function gastar(re, n) {
    const O = RPG.oficios.db(), gasto = {};
    for (const x of estoque(re)) { while (n > 0 && x.qtd > 0) { RPG.oficios.gastar(O, x.nome, 1); x.qtd--; n--; gasto[x.nome] = (gasto[x.nome] || 0) + 1; } if (n <= 0) break; }
    return gasto;
  }

  const camposDe = (it) => it.campos || [];
  const campoAlvo = (it) => camposDe(it).find((k) => sem(k.rotulo) === 'dano') || camposDe(it).find((k) => ['defesa', 'reducao', 'protecao'].includes(sem(k.rotulo))) || null;
  const temNumero = (v) => /\d/.test(String(v == null ? '' : v));
  const reparaveis = () => donos().filter(({ it }) => { const u = RPG.blocos.usosInfo(it); return u && u.gastos > 0; });
  const melhoraveis = () => donos().filter(({ it }) => { const c = campoAlvo(it); return c && temNumero(c.valor) && (it.forja || 0) < 3; });
  // soma n ao primeiro dado ("1d6" → "1d6+1", "1d6+2" → "1d6+3") ou ao primeiro número ("3" → "4")
  function somar(valor, n) {
    const t = String(valor);
    const d = /(\d*d\d+)((?:\s*[+-]\s*\d+)*)/i.exec(t);
    if (d) { const mods = (d[2].match(/[+-]\s*\d+/g) || []).reduce((a, x) => a + parseInt(x.replace(/\s+/g, ''), 10), 0) + n; return t.replace(d[0], d[1] + (mods ? (mods > 0 ? '+' : '') + mods : '')); }
    return t.replace(/\d+/, (m) => String(parseInt(m, 10) + n));
  }
  const baseNome = (nome) => String(nome).replace(/\s*\+\d$/, '');
  const maxForja = (nivel) => (nivel >= 2 ? 3 : 2);
  const bonusDe = (f, nivel) => Math.max(0, nivel - 1) + (/ferr|mecan|forj|artes/i.test((f && f.profissao) || '') ? 1 : 0);
  const faixa = (f, nivel) => { const m = 0.12 + (/ferr|mecan|forj|artes/i.test((f && f.profissao) || '') ? 0.05 : 0) + 0.03 * (nivel - 1); return [0.5 - m, 0.5 + m]; };

  // reparo: t = ponto do calor (0 a 1)
  function consertar(x, t, f, nivel, salvar) {
    const u = RPG.blocos.usosInfo(x.it), fx = faixa(f, nivel);
    gastar(RE_CARVAO, 1);
    const q = t < fx[0] ? 'frio' : t > fx[1] ? 'queimado' : 'perfeito';
    const devolve = q === 'perfeito' ? u.gastos : q === 'frio' ? Math.min(u.gastos, Math.max(1, Math.floor(u.gastos / 2))) : 0;
    (x.it.real || x.it).usosGastos = u.gastos - devolve;
    RPG.relogio.avancar(camp(), 30);
    RPG.diario.registrar(`🔨 ${f.nome} ${q === 'queimado' ? 'queimou o reparo de' : 'reparou'} ${x.it.nome}${devolve ? ` (+${devolve} usos)` : ''}.`);
    if (salvar) salvar();
    return { q, devolve, u: RPG.blocos.usosInfo(x.it) };
  }
  // melhoria: devolve { ok, quebrou, roll, bonus, total, dc, alvo }
  function melhorar(x, f, nivel, salvar) {
    const it = x.it, atual = it.forja || 0, alvo = atual + 1;
    gastar(RE_METAL, alvo); gastar(RE_CARVAO, 1);
    RPG.relogio.avancar(camp(), 60);
    const roll = rolar(), bonus = bonusDe(f, nivel), tot = roll + bonus, dc = DC[alvo];
    const r = { roll, bonus, total: tot, dc, alvo, ok: tot >= dc, quebrou: false };
    if (r.ok) {
      const c = campoAlvo(it);
      if (it.forjaBase == null) it.forjaBase = c.valor;
      c.valor = somar(it.forjaBase, alvo);
      it.forja = alvo;
      it.nome = `${baseNome(it.nome)} +${alvo}`;
    } else if (alvo === 3) {
      r.quebrou = true;
      RPG.blocos.desfazerBonus(x.f, it.id);
      const i = x.bl.itens.indexOf(it); if (i >= 0) x.bl.itens.splice(i, 1);
      RPG.blocos.recalcularVida(x.f);
    }
    RPG.diario.registrar(`🔨 ${f.nome} ${r.ok ? 'melhorou' : r.quebrou ? 'QUEBROU' : 'falhou ao melhorar'} ${it.nome} para +${alvo}. [2d6 ${roll}${bonus ? ' +' + bonus : ''} = ${tot} contra ${dc}]`);
    if (salvar) salvar();
    return r;
  }

  function abrir(cfg) {
    cfg = cfg || {};
    const equipe = grupo();
    if (!equipe.length) return RPG.toast('Nenhum personagem no grupo.');
    const nivel = lim(parseInt(cfg.nivel, 10) || 1, 1, 3);
    const E = { quem: cfg.ficha && equipe.includes(cfg.ficha) ? cfg.ficha : (RPG.diario.ativa() || equipe[0]), aba: 'reparar', sel: '' };
    const corpo = h('div', { class: 'cz alq' });
    const salvar = () => { if (cfg.salvar) cfg.salvar(); };
    const pinta = (...x) => corpo.replaceChildren(...x.filter(Boolean));
    const nomeDe = (x) => `${x.it.nome} (${x.f.nome})`;

    const cabeca = () => h('div', {},
      h('p', { class: 'dica' }, `🔨 ${cfg.local ? cfg.local.nome + ' · ' : ''}Forja nível ${nivel}. Metal: ${total(RE_METAL)} · Carvão: ${total(RE_CARVAO)}.`),
      h('div', { class: 'or-linha' }, h('label', {}, 'Quem forja ', h('select', { class: 'sel', onChange: (e) => { E.quem = equipe.find((f) => f.id === e.target.value); tela(); } }, ...equipe.map((f) => h('option', { value: f.id, selected: f === E.quem }, f.nome)))),
        ...[['reparar', '🔧 Reparar'], ['melhorar', '⬆️ Melhorar']].map(([k, t]) => h('button', { type: 'button', class: 'btn pequeno' + (E.aba === k ? ' primario' : ''), 'aria-pressed': E.aba === k ? 'true' : 'false', onClick: () => { E.aba = k; E.sel = ''; tela(); } }, t))));

    function tela() { return E.aba === 'reparar' ? telaReparar() : telaMelhorar(); }

    function telaReparar() {
      const L = reparaveis(), x = L.find((y) => y.it.id === E.sel) || L[0];
      if (x) E.sel = x.it.id;
      const carvao = total(RE_CARVAO);
      pinta(cabeca(),
        L.length ? h('label', {}, 'Item ', h('select', { class: 'sel', onChange: (e) => { E.sel = e.target.value; telaReparar(); } }, ...L.map((y) => { const u = RPG.blocos.usosInfo(y.it); return h('option', { value: y.it.id, selected: y === x }, `${nomeDe(y)} — ${u.restam}/${u.max} usos`); }))) : h('p', { class: 'vazio' }, 'Nada do grupo está desgastado.'),
        x ? h('p', { class: 'dica' }, 'Custa 1 carvão. Na faixa verde do calor devolve todos os usos; frio, metade; queimado, nada (e perde o carvão).') : null,
        carvao < 1 && x ? h('p', { class: 'dica cz-aviso' }, 'Falta carvão.') : null,
        x ? h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', disabled: carvao < 1, onClick: () => telaFogo(x) }, '🔥 Ir à forja')) : null);
    }

    function telaFogo(x) {
      const fx = faixa(E.quem, nivel);
      const marc = h('div', { class: 'cz-marc' });
      const barra = h('div', { class: 'cz-barra', role: 'img', 'aria-label': 'Calor do metal: frio, ponto, queimado' }, h('i', { class: 'cz-z cru', style: `width:${fx[0] * 100}%` }), h('i', { class: 'cz-z ok', style: `width:${(fx[1] - fx[0]) * 100}%` }), h('i', { class: 'cz-z qm', style: `width:${(1 - fx[1]) * 100}%` }), marc);
      let t = 0.05, parou = false;
      const cabe = (v) => { t = v; marc.style.left = v * 100 + '%'; };
      cabe(t);
      const bater = () => { if (parou) return; parou = true; resultadoReparo(x, t); };
      const ctrl = [];
      if (semMov()) { cabe(0.5); ctrl.push(h('label', {}, 'Calor ', h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': 'Calor do metal', onInput: (e) => cabe(+e.target.value / 100) }))); }
      else { const ini = performance.now(); const passo = (agora) => { if (parou || !marc.isConnected) return; const v = ((agora - ini) / 2200) % 2; cabe(v < 1 ? v : 2 - v); requestAnimationFrame(passo); }; requestAnimationFrame(passo); }
      pinta(h('p', {}, h('b', {}, `🔨 ${nomeDe(x)}`)), h('p', { class: 'dica' }, 'Bata no metal quando o marcador estiver na faixa verde.'), barra, h('div', { class: 'cz-leg' }, h('span', {}, 'frio'), h('span', {}, 'no ponto'), h('span', {}, 'queimado')), ...ctrl,
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: bater }, '🔨 Bater'), h('button', { type: 'button', class: 'btn pequeno', onClick: telaReparar }, '‹ Voltar')));
      corpo._bater = bater; corpo._cabe = cabe;
    }

    function resultadoReparo(x, t) {
      const r = consertar(x, t, E.quem, nivel, salvar);
      pinta(h('div', { class: 'cz-prato' }, h('div', { class: 'cz-prato-ic' }, r.q === 'perfeito' ? '✨' : r.q === 'frio' ? '🥶' : '🔥'), h('b', {}, nomeDe(x))),
        h('p', {}, r.q === 'perfeito' ? 'No ponto certo! Todos os usos voltaram.' : r.q === 'frio' ? `O metal ainda estava frio: voltaram só ${r.devolve} uso${r.devolve === 1 ? '' : 's'}.` : 'O metal queimou: nada foi consertado e o carvão se perdeu.'),
        r.u ? h('p', { class: 'dica' }, `Agora: ${r.u.restam}/${r.u.max} usos. Levou 30 min.`) : null,
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: telaReparar }, 'Voltar à forja')));
    }

    function telaMelhorar() {
      const L = melhoraveis(), x = L.find((y) => y.it.id === E.sel) || L[0];
      if (x) E.sel = x.it.id;
      let corpoX = null;
      if (x) {
        const atual = x.it.forja || 0, alvo = atual + 1, c = campoAlvo(x.it), base = x.it.forjaBase != null ? x.it.forjaBase : c.valor;
        const metal = total(RE_METAL), carvao = total(RE_CARVAO), bonus = bonusDe(E.quem, nivel);
        const bloqueio = alvo > maxForja(nivel) ? `Esta forja só melhora até +${maxForja(nivel)} (nível ${nivel}).` : metal < alvo ? `Faltam metal (precisa de ${alvo}).` : carvao < 1 ? 'Falta carvão.' : '';
        corpoX = h('div', {},
          h('p', {}, `${c.rotulo}: ${c.valor} → ${somar(base, alvo)} (+${alvo})`),
          h('p', {}, `Custo: ${alvo} metal + 1 carvão. Rolagem: 2d6${bonus ? ' +' + bonus : ''} precisa de ${DC[alvo]} ou mais.`),
          alvo === 3 ? h('p', { class: 'dica cz-aviso' }, '⚠️ No +3, falhar QUEBRA o item de vez.') : h('p', { class: 'dica' }, 'Falhando, só se perde o material.'),
          bloqueio ? h('p', { class: 'dica cz-aviso' }, bloqueio) : null,
          h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', disabled: !!bloqueio, onClick: () => resultadoMelhora(x) }, `🔨 Forjar +${alvo} (60 min)`)));
      }
      pinta(cabeca(),
        L.length ? h('label', {}, 'Item ', h('select', { class: 'sel', onChange: (e) => { E.sel = e.target.value; telaMelhorar(); } }, ...L.map((y) => h('option', { value: y.it.id, selected: y === x }, `${nomeDe(y)} — ${campoAlvo(y.it).rotulo} ${campoAlvo(y.it).valor}`)))) : h('p', { class: 'vazio' }, 'Nenhum item do grupo tem Dano ou Defesa para melhorar (ou todos já estão em +3).'),
        corpoX);
    }

    function resultadoMelhora(x) {
      const r = melhorar(x, E.quem, nivel, salvar);
      pinta(h('div', { class: 'cz-prato' }, h('div', { class: 'cz-prato-ic' }, r.ok ? '✨' : r.quebrou ? '💥' : '🫤'), h('b', {}, r.ok ? x.it.nome : r.quebrou ? 'O item quebrou!' : 'A melhoria falhou')),
        h('p', { class: 'alq-dado' }, `🎲 2d6 = ${r.roll}${r.bonus ? ` +${r.bonus} = ${r.total}` : ''} (precisava de ${r.dc})`),
        h('p', {}, r.ok ? `${x.it.nome} ficou melhor: ${campoAlvo(x.it).rotulo} ${campoAlvo(x.it).valor}.` : r.quebrou ? 'O metal rachou no último golpe e o item se partiu.' : 'O metal não pegou. Só o material se perdeu.'),
        h('p', { class: 'dica' }, 'Levou 60 min.'),
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: () => { E.sel = ''; telaMelhorar(); } }, 'Voltar à forja')));
    }

    RPG.modal({ titulo: '🔨 Forja', corpo, botoes: [{ texto: 'Fechar' }], aoFechar: () => { salvar(); if (cfg.aoFechar) cfg.aoFechar(); }, classe: 'cozinha-modal' });
    tela();
    return { corpo, E };
  }

  RPG.forja = { abrir, reparaveis, melhoraveis, consertar, melhorar, estoque, gastar, somar, total, RE_METAL, RE_CARVAO };
})();
