// Mesa de estudo (1.141): estudar uma criatura da Wiki rende PONTOS; com pontos suficientes o grupo ganha bônus de dano contra ela na Batalha.
// Pontos: 3 = Observada (+1 de dano) · 7 = Compreendida (+2 de dano). Máximo 12. O bônus vale para os golpes dos personagens contra essa criatura.
// Sessão (2 h): precisa de LUZ no grupo (vela e tocha gastam 1; lampião, lamparina e lanterna não gastam). Rolagem 2d6 + bônus (nível −1; +1 se a profissão for estudiosa)
//   contra 7: 11+ = 3 pontos · 7+ = 2 · abaixo = 1 · 3 ou menos = 0 e a dor de cabeça pesa. Criatura já DERROTADA pelo grupo rende +1 ponto por sessão.
//   Cada sessão tira 1 do medidor Cansado de quem estuda (2 se o dado foi 3 ou menos).
// Dados: camp.estudo = { pontos: { [criaturaId]: n }, derrotadas: { [criaturaId]: n } }. batalha.js chama RPG.estudo.bonusContra(ref) em cada golpe do jogador e RPG.estudo.aoVencer(bt) na vitória.
// API: RPG.estudo.abrir({ ficha, nivel, salvar, local:{nome}, aoFechar }) · bonusContra(ref) · nivelDe(ref) · estudar(ref, f, nivel, salvar) · criaturas() · aoVencer(bt) · normalizar()
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const MAXP = 12, LIM = [3, 7], BONUS = [0, 1, 2], NOMES = ['Desconhecida', 'Observada', 'Compreendida'];
  const RE_REUSA = /\b(lampiao|lamparina|lanterna)s?\b/i, RE_GASTA = /\b(vela|tocha)s?\b/i;
  const rolar = () => { const r = RPG.dados.lancar('2d6'); return r ? r.total : 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6); };

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    const mapa = (o, mx) => Object.fromEntries(Object.entries(o || {}).slice(0, 300).filter(([k, v]) => k && Number(v) > 0).map(([k, v]) => [String(k).slice(0, 40), lim(Math.round(Number(v)), 0, mx)]));
    return { pontos: mapa(x.pontos, MAXP), derrotadas: mapa(x.derrotadas, 999) };
  }
  function db() {
    const c = camp();
    if (!c.estudo || typeof c.estudo.pontos !== 'object') c.estudo = normalizar(c.estudo);
    return c.estudo;
  }
  const pontosDe = (ref) => (ref && db().pontos[ref]) || 0;
  const nivelDe = (ref) => { const p = pontosDe(ref); return p >= LIM[1] ? 2 : p >= LIM[0] ? 1 : 0; };
  const bonusContra = (ref) => BONUS[nivelDe(ref)];
  function criaturas() {
    const l = [];
    for (const s of camp().wiki.secoes) for (const k of s.categorias || []) for (const e of k.entradas || []) if (e.criatura) l.push(e);
    return l.sort((a, b) => a.nome.localeCompare(b.nome));
  }
  function aoVencer(bt) {
    const D = db();
    for (const i of bt.inimigos || []) if (i.ref && !i.fugiu && !i.estudoContado) { i.estudoContado = true; D.derrotadas[i.ref] = Math.min(999, (D.derrotadas[i.ref] || 0) + 1); }
  }
  const F = () => RPG.forja;
  const luz = () => (F().total(RE_REUSA) > 0 ? { nome: 'lampião', gasta: false } : F().total(RE_GASTA) > 0 ? { nome: 'vela ou tocha', gasta: true } : null);
  function cansar(f, n) {
    const m = (RPG.medidores.lista(f) || []).find((x) => x.mau === 'Cansado');
    if (m) RPG.medidores.mexer(f, m, -n);
    return !!m;
  }
  // uma sessão de estudo de 2 h
  function estudar(ref, f, nivel, salvar) {
    const ent = RPG.wiki.achaEntrada(ref), D = db(), l = luz();
    if (l && l.gasta) F().gastar(RE_GASTA, 1);
    RPG.relogio.avancar(camp(), 120);
    const roll = rolar(), bonus = Math.max(0, nivel - 1) + (/estud|erudit|escriba|sabi|bibliotec|alquim|mago|cientist|pesquis/i.test((f && f.profissao) || '') ? 1 : 0), total = roll + bonus;
    const base = roll <= 3 ? 0 : total >= 11 ? 3 : total >= 7 ? 2 : 1;
    const extra = base > 0 && (D.derrotadas[ref] || 0) > 0 ? 1 : 0;
    const antes = nivelDe(ref);
    D.pontos[ref] = lim(pontosDe(ref) + base + extra, 0, MAXP);
    const cansou = cansar(f, roll <= 3 ? 2 : 1);
    const r = { roll, bonus, total, pontos: base + extra, base, extra, sube: nivelDe(ref) > antes, nivel: nivelDe(ref), tot: pontosDe(ref), cansou, luz: l };
    RPG.diario.registrar(`📚 ${f.nome} estudou ${ent ? ent.nome : 'uma criatura'}: +${r.pontos} ponto${r.pontos === 1 ? '' : 's'} (${r.tot}/${MAXP}, ${NOMES[r.nivel]}). [2d6 ${roll}${bonus ? ' +' + bonus : ''} = ${total}]`);
    if (salvar) salvar();
    return r;
  }

  function abrir(cfg) {
    cfg = cfg || {};
    const equipe = camp().grupo || [];
    if (!equipe.length) return RPG.toast('Nenhum personagem no grupo.');
    const nivel = lim(parseInt(cfg.nivel, 10) || 1, 1, 3);
    const E = { quem: cfg.ficha && equipe.includes(cfg.ficha) ? cfg.ficha : (RPG.diario.ativa() || equipe[0]), ref: '', busca: '' };
    const corpo = h('div', { class: 'cz alq' });
    const salvar = () => { if (cfg.salvar) cfg.salvar(); };
    const pinta = (...x) => corpo.replaceChildren(...x.filter(Boolean));

    function tela() {
      const todas = criaturas(), q = E.busca.trim().toLowerCase();
      const lista = todas.filter((e) => !q || e.nome.toLowerCase().includes(q)).slice(0, 60);
      const sel = todas.find((e) => e.id === E.ref) || null;
      const l = luz();
      const bonus = Math.max(0, nivel - 1) + (/estud|erudit|escriba|sabi|bibliotec|alquim|mago|cientist|pesquis/i.test(E.quem.profissao || '') ? 1 : 0);
      const cheio = sel && pontosDe(sel.id) >= MAXP;
      pinta(
        h('p', { class: 'dica' }, `📚 ${cfg.local ? cfg.local.nome + ' · ' : ''}Mesa de estudo nível ${nivel}. ${l ? 'Luz: ' + l.nome + '.' : 'Sem luz: leve uma vela, tocha ou lampião.'}`),
        h('div', { class: 'or-linha' }, h('label', {}, 'Quem estuda ', h('select', { class: 'sel', onChange: (e) => { E.quem = equipe.find((f) => f.id === e.target.value); tela(); } }, ...equipe.map((f) => h('option', { value: f.id, selected: f === E.quem }, f.nome)))),
          h('label', {}, 'Buscar ', h('input', { type: 'text', value: E.busca, placeholder: 'nome da criatura', onChange: (e) => { E.busca = e.target.value; tela(); } }))),
        h('div', { class: 'cz-ings' }, ...(lista.length ? lista.map((e) => {
          const p = pontosDe(e.id), nv = nivelDe(e.id), d = db().derrotadas[e.id] || 0;
          return h('button', { type: 'button', class: 'cz-ing' + (e.id === E.ref ? ' on' : ''), onClick: () => { E.ref = e.id; tela(); } }, h('b', {}, e.nome), h('small', {}, `${NOMES[nv]} · ${p}/${MAXP} pts${nv ? ' · +' + BONUS[nv] + ' de dano' : ''}`), d ? h('small', {}, `derrotada ${d}×`) : null);
        }) : [h('p', { class: 'vazio' }, todas.length ? 'Nenhuma criatura com esse nome.' : 'A Wiki ainda não tem criaturas (Perigos).')])),
        sel ? h('div', {}, h('p', {}, h('b', {}, sel.nome), ` — ${NOMES[nivelDe(sel.id)]}, ${pontosDe(sel.id)}/${MAXP} pontos. 3 pontos: +1 de dano; 7 pontos: +2 de dano (só nos golpes dos personagens contra ela).`),
          h('p', { class: 'dica' }, `Sessão de 2 h: 2d6${bonus ? ' +' + bonus : ''}. 11+ = 3 pontos, 7+ = 2, abaixo = 1, 3 ou menos no dado = 0. ${(db().derrotadas[sel.id] || 0) > 0 ? 'Já derrotada pelo grupo: +1 ponto por sessão. ' : ''}Tira 1 de Cansado (2 se o dado for 3 ou menos).${l && l.gasta ? ' Gasta 1 vela ou tocha.' : ''}`),
          !l ? h('p', { class: 'dica cz-aviso' }, 'Sem luz não dá para ler.') : null, cheio ? h('p', { class: 'dica' }, 'Já sabe tudo o que dá sobre ela.') : null,
          h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', disabled: !l || cheio, onClick: () => resultado(sel) }, '📚 Estudar (2 h)'))) : h('p', { class: 'dica' }, 'Escolha uma criatura.'));
    }

    function resultado(ent) {
      const r = estudar(ent.id, E.quem, nivel, salvar);
      pinta(h('div', { class: 'cz-prato' }, h('div', { class: 'cz-prato-ic' }, r.pontos >= 3 ? '✨' : r.pontos === 0 ? '🥴' : '📖'), h('b', {}, `${ent.nome}: +${r.pontos} ponto${r.pontos === 1 ? '' : 's'}`)),
        h('p', { class: 'alq-dado' }, `🎲 2d6 = ${r.roll}${r.bonus ? ` +${r.bonus} = ${r.total}` : ''}`),
        h('p', {}, `Sessão: ${r.base} ponto${r.base === 1 ? '' : 's'}${r.extra ? ' + 1 por já ter derrotado essa criatura' : ''}. Agora: ${r.tot}/${MAXP} (${NOMES[r.nivel]}).`),
        r.sube ? h('p', { class: 'cz-bonus' }, `✨ Novo nível! Contra ${ent.nome} o grupo ganha +${BONUS[r.nivel]} de dano.`) : null,
        h('p', { class: 'dica' }, `Levou 2 h.${r.cansou ? ' ' + E.quem.nome + ' ficou mais cansado.' : ''}`),
        h('div', { class: 'or-linha' }, h('button', { type: 'button', class: 'btn', onClick: tela }, 'Voltar à mesa')));
    }

    RPG.modal({ titulo: '📚 Mesa de estudo', corpo, botoes: [{ texto: 'Fechar' }], aoFechar: () => { salvar(); if (cfg.aoFechar) cfg.aoFechar(); }, classe: 'cozinha-modal' });
    tela();
    return { corpo, E };
  }

  RPG.estudo = { abrir, bonusContra, nivelDe, pontosDe, estudar, criaturas, aoVencer, normalizar, db, NOMES };
})();
