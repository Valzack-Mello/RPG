// Assalto ao banco (1.136): evento raro ao entrar num banco. Só acontece se o banco tiver "Assaltantes" na Wiki.
// Chance por dia, por banco, conforme a segurança da cidade (1..5): 6 / 3 / 1,5 / 0,5 / 0 %.
// Campos do banco na Wiki: assaltantes (id de criatura), assaltantesQtd (1 a 6, padrão 3), assaltoRecompensa (ouro, padrão 200).
// Escolhas: ENFRENTAR (batalha; vencendo e sem ninguém fugir, o banco paga a recompensa e o banqueiro vira amigo: empréstimo +50%),
//   FICAR QUIETO (banco fecha 2 dias), ADERIR (grupo divide 1,5× a recompensa; fica PROCURADO 7 dias: banco bloqueado e guardas da cidade cobram multa).
// O dinheiro dos clientes nunca é levado (o banco tem seguro). Dados em camp.banco: { assalto, procurado, fechado, amigo, chk }.
// API: RPG.assalto.checar(cidade, ponto, ctx, seguir, trilha) · bloqueado(ponto) · aoVencer(bt) · guardas(cidade, seguir) · chance(seg) · normalizar(b)
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const CHANCE = { 1: 6, 2: 3, 3: 1.5, 4: 0.5, 5: 0 };
  const hoje = () => (camp().relogio && camp().relogio.dia) || 1;
  const nl = () => RPG.moeda().nl;
  const inteiro = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const rolar = () => { const r = RPG.dados.lancar('2d6'); return r ? r.total : 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6); };
  const chance = (seg) => (CHANCE[seg] != null ? CHANCE[seg] : CHANCE[3]);
  const B = () => { const b = RPG.banco.db(); b.assalto = b.assalto || null; b.fechado = b.fechado || {}; b.amigo = b.amigo || {}; b.chk = b.chk || {}; return b; };

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    const mapa = (o, f) => Object.fromEntries(Object.entries(o || {}).slice(-50).map(([k, v]) => [String(k).slice(0, 40), f(v)]));
    const a = x.assalto && typeof x.assalto === 'object' && Array.isArray(x.assalto.ids) ? { bancoId: String(x.assalto.bancoId || ''), bancoNome: String(x.assalto.bancoNome || '').slice(0, 60), ids: x.assalto.ids.slice(0, 8).map(String), recompensa: inteiro(x.assalto.recompensa) } : null;
    const p = x.procurado && typeof x.procurado === 'object' && inteiro(x.procurado.ate) > 0 ? { ate: inteiro(x.procurado.ate), cidadeId: String(x.procurado.cidadeId || ''), cidadeNome: String(x.procurado.cidadeNome || '').slice(0, 60) } : null;
    return { assalto: a, procurado: p, fechado: mapa(x.fechado, inteiro), amigo: mapa(x.amigo, (v) => v === true), chk: mapa(x.chk, inteiro) };
  }

  function procurado() { const p = B().procurado; return p && p.ate >= hoje() ? p : null; }
  // banco fechado por assalto ou bloqueado porque o grupo é procurado: devolve o texto do motivo ('' = livre)
  function bloqueado(ponto) {
    const b = B();
    if (procurado()) return `O banco se recusa a atender o grupo: vocês são procurados por ajudar no assalto (até o dia ${b.procurado.ate}).`;
    if (ponto && b.fechado[ponto.id] >= hoje()) return `O banco está fechado por causa do assalto (reabre no dia ${b.fechado[ponto.id] + 1}).`;
    return '';
  }

  function checar(cidade, ponto, ctx, seguir, trilha) {
    const b = B(), dia = hoje();
    if (b.assalto && !(camp().batalha && camp().batalha.inimigos.some((i) => b.assalto.ids.includes(i.id)))) b.assalto = null; // batalha acabou sem vitória
    const motivo = bloqueado(ponto);
    if (motivo || b.chk[ponto.id] === dia) return seguir();
    b.chk[ponto.id] = dia;
    const ent = ponto.assaltantes ? RPG.wiki.achaEntrada(ponto.assaltantes) : null;
    if (!ent || !ent.criatura) return seguir();
    const seg = RPG.batedor ? RPG.batedor.seguranca(cidade, trilha) : 3;
    if (Math.random() * 100 >= chance(seg)) return seguir();
    return evento(cidade, ponto, ent, seg, seguir);
  }

  function evento(cidade, ponto, ent, seg, seguir) {
    const qtd = Math.max(1, Math.min(6, parseInt(ponto.assaltantesQtd, 10) || 3));
    const rec = ponto.assaltoRecompensa != null ? inteiro(ponto.assaltoRecompensa) : 200;
    const dia = hoje();
    RPG.diario.registrar(`🏴‍☠️ Assalto ao ${ponto.nome || 'banco'}: ${qtd}× ${ent.nome} invadiram o banco.`);
    RPG.modal({
      titulo: '🏴‍☠️ Assalto ao banco!',
      corpo: h('div', {}, h('p', {}, `Ao chegar ao ${ponto.nome || 'banco'}, vocês dão de cara com ${qtd}× ${ent.nome} rendendo o banqueiro e esvaziando o cofre!`),
        h('p', { class: 'dica' }, `Segurança da cidade: ${seg} (chance deste evento: ${chance(seg)}% por dia). O dinheiro dos clientes está segurado e não será levado.`),
        h('ul', {}, h('li', {}, `Enfrentar: batalha contra ${qtd}× ${ent.nome}. Vencendo sem deixar ninguém fugir, o banco paga ${rec} ${nl()} e o banqueiro vira seu amigo (empréstimo maior).`),
          h('li', {}, 'Ficar quieto: nada acontece com vocês, mas o banco fica fechado por 2 dias.'),
          h('li', {}, `Aderir: o grupo divide ${Math.floor(rec * 1.5)} ${nl()}, mas fica Procurado por 7 dias (banco bloqueado e guardas cobram multa).`))),
      botoes: [
        { texto: '⚔️ Enfrentar', tipo: 'primario', onClick: () => enfrentar(ponto, ent, qtd, rec) },
        { texto: '🤫 Ficar quieto', onClick: () => { B().fechado[ponto.id] = dia + 2; RPG.diario.registrar(`🤫 O grupo ficou quieto durante o assalto ao ${ponto.nome}. Banco fechado por 2 dias.`); RPG.toast('O banco fica fechado por 2 dias.'); seguir(); } },
        { texto: '💰 Aderir', tipo: 'perigo', onClick: () => aderir(cidade, ponto, rec, seguir) },
      ],
    });
  }

  function enfrentar(ponto, ent, qtd, rec) {
    const c = camp();
    const bt = c.batalha || (c.batalha = { inimigos: [], selJog: '', selIni: '', emCombate: false, rodada: 0, log: [], desempate: {} });
    const ids = [];
    for (let q = 0; q < qtd; q++) {
      const mesmos = bt.inimigos.filter((x) => x.ref === ent.id).length;
      const novo = { id: RPG.uid(), ref: ent.id, nome: ent.nome + (mesmos ? ' ' + (mesmos + 1) : ''), vida: ent.criatura.vida, arm: ent.criatura.armadura || 0 };
      bt.inimigos.push(novo); ids.push(novo.id);
      if (!bt.selIni) bt.selIni = novo.id;
    }
    B().assalto = { bancoId: ponto.id, bancoNome: ponto.nome || 'banco', ids, recompensa: rec };
    if (RPG.aoMudarRelogio) RPG.aoMudarRelogio();
    if (RPG.irPara) RPG.irPara('batalha');
  }

  function aderir(cidade, ponto, rec, seguir) {
    const g = camp().grupo || [], b = B();
    const total = Math.floor(rec * 1.5), parte = g.length ? Math.floor(total / g.length) : 0;
    for (const f of g) if (parte > 0) RPG.diario.darOuro(f, parte, `parte do assalto ao ${ponto.nome}`);
    b.procurado = { ate: hoje() + 7, cidadeId: cidade.id, cidadeNome: cidade.nome || 'cidade' };
    b.fechado[ponto.id] = hoje() + 2;
    RPG.diario.registrar(`💰 O grupo aderiu ao assalto ao ${ponto.nome}: ${parte} ${nl()} cada. Procurado até o dia ${b.procurado.ate}.`);
    RPG.modal({ titulo: '💰 Parte do saque', corpo: h('div', {}, h('p', {}, `Cada um leva ${parte} ${nl()}. Agora vocês são procurados em ${b.procurado.cidadeNome} até o dia ${b.procurado.ate}: o banco não atende e os guardas cobram multa.`)), botoes: [{ texto: 'Continuar', tipo: 'primario', onClick: seguir }] });
  }

  // chamado por batalha.js na vitória; devolve linhas para o log
  function aoVencer(bt) {
    const b = B(), a = b.assalto;
    if (!a) return [];
    const meus = bt.inimigos.filter((i) => a.ids.includes(i.id));
    if (!meus.length) return [];
    b.assalto = null;
    if (meus.some((i) => i.fugiu)) return [`🏦 Algum assaltante fugiu: o ${a.bancoNome} não paga a recompensa.`];
    const quem = RPG.diario.ativa();
    if (quem && a.recompensa > 0) RPG.diario.darOuro(quem, a.recompensa, `recompensa do ${a.bancoNome}`);
    b.amigo[a.bancoId] = true;
    RPG.diario.registrar(`🏦 O grupo salvou o ${a.bancoNome} do assalto. O banqueiro agora é amigo.`);
    return [`🏦 O ${a.bancoNome} está salvo! Recompensa: +${a.recompensa} ${nl()} para ${quem ? quem.nome : 'o grupo'}. O banqueiro agora é seu amigo (empréstimo +50%).`];
  }

  // guardas da cidade onde o grupo é procurado: multa de 20% do bolso (máx. 100), a menos que escape (2d6 ≥ 8). Uma vez por dia.
  function guardas(cidade, seguir) {
    const p = procurado(), b = B();
    if (!p || !cidade || p.cidadeId !== cidade.id || b.chk['guardas|' + cidade.id] === hoje()) return seguir();
    b.chk['guardas|' + cidade.id] = hoje();
    const f = RPG.diario.ativa(), d = rolar();
    const linhas = [`👮 Guardas reconhecem o grupo como procurado! Escapar: 2d6 = ${d} (precisa de 8).`];
    if (d >= 8) linhas.push('Vocês somem na multidão.');
    else if (f) { const n = RPG.banco.perder(f, Math.min(100, Math.floor(inteiro(f.ouro) * 0.2)), 'multa dos guardas'); linhas.push(n > 0 ? `Pegos! ${f.nome} paga ${n} ${nl()} de multa.` : 'Pegos, mas não há nada no bolso para multar.'); }
    RPG.modal({ titulo: '👮 Procurados', corpo: h('div', {}, ...linhas.map((t) => h('p', {}, t))), botoes: [{ texto: 'Continuar', tipo: 'primario', onClick: seguir }] });
  }

  RPG.assalto = { checar, bloqueado, aoVencer, guardas, chance, normalizar, procurado };
})();
