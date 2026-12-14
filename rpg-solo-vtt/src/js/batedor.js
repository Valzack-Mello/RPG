// Batedor de carteira (1.134): ao entrar num local movimentado de uma cidade, quem leva muito ouro no BOLSO pode ser alvo.
// Só o bolso (ficha.ouro) corre risco; o saldo do banco nunca. Tudo passa por RPG.banco.perder.
// Campo na Wiki: local Externo (cidade ou bairro) › "Segurança" 1 a 5 (vazio = 3). Vale também para o assalto ao banco (futuro).
// Regras: uma checagem por personagem, por dia e por cidade; só com 30 ou mais no bolso. Chance por visita:
//   segurança 1/2/3/4/5 = 15/10/6/3/1 %, dobra se o bolso passar de 500. Com mais de 100 no bolso aparece o aviso "Alguém te observa".
// Também pode levar um cheque ao portador (50%). Notar: 2d6 contra 8. Não notou: perde 10% do bolso (mín. 5, máx. 150). Notou: gritar por guardas (2d6 + segurança ≥ 10 pega o ladrão;
//   falha = perde metade), perseguir (2d6 ≥ 8 pega e nada se perde; falha = perde tudo), deixar pra lá (perde metade).
// Dados: camp.batedor = { chk: { 'cidadeId|fichaId': dia }, aviso: { fichaId: dia } }
// API: RPG.batedor.checar(cidade, ponto, ctx, seguir, trilha) · chance(seg, ouro) · seguranca(cidade, trilha) · normalizar(x)
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const CHANCE = { 1: 15, 2: 10, 3: 6, 4: 3, 5: 1 };
  const MIN_OURO = 30, AVISO_OURO = 100, DOBRO_OURO = 500;
  const hoje = () => (camp().relogio && camp().relogio.dia) || 1;
  const nl = () => RPG.moeda().nl;
  const inteiro = (v) => Math.max(0, Math.floor(Number(v) || 0));

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    const lim = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => Number.isFinite(+v)).slice(-200).map(([k, v]) => [k, inteiro(v)]));
    return { chk: lim(x.chk), aviso: lim(x.aviso) };
  }
  function db() {
    const c = camp();
    if (!c.batedor || typeof c.batedor.chk !== 'object') c.batedor = normalizar(c.batedor);
    return c.batedor;
  }
  const segDe = (e) => { const n = parseInt(e && e.seguranca, 10); return n >= 1 && n <= 5 ? n : 0; };
  // segurança vale a do local mais perto (bairro) ou, subindo, a da cidade; padrão 3
  function seguranca(cidade, trilha) {
    const fila = [cidade, ...[...(trilha || [])].reverse().map((t) => t.ent)];
    for (const e of fila) if (segDe(e)) return segDe(e);
    return 3;
  }
  const chance = (seg, ouro) => (CHANCE[seg] || CHANCE[3]) * (ouro > DOBRO_OURO ? 2 : 1);
  const perda = (ouro) => Math.min(150, Math.max(5, Math.floor(ouro * 0.1)));
  const rolar = () => { const r = RPG.dados.lancar('2d6'); return r ? r.total : 2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6); };

  function checar(cidade, ponto, ctx, seguir, trilha) {
    if (ponto && ponto.banco && RPG.assalto) return RPG.assalto.checar(cidade, ponto, ctx, () => RPG.assalto.guardas(cidade, seguir), trilha);
    if (RPG.assalto && ponto && !ponto.banco) { const s0 = seguir; seguir = () => RPG.assalto.guardas(cidade, s0); }
    // casas e banco não são lugares de multidão
    if (!ponto || ponto.banco || ponto.casaGrupo || ponto.casaPreco != null || !camp().grupo || !camp().grupo.length) return seguir();
    const B = db(), dia = hoje(), seg = seguranca(cidade, trilha);
    for (const f of camp().grupo) {
      const ouro = inteiro(f.ouro);
      const chave = `${cidade.id}|${f.id}`;
      if (ouro < MIN_OURO || B.chk[chave] === dia) continue;
      B.chk[chave] = dia;
      if (Math.random() * 100 < chance(seg, ouro)) return evento(f, cidade, ponto, seg, seguir);
    }
    const rico = (camp().grupo || []).find((f) => inteiro(f.ouro) > AVISO_OURO && B.aviso[f.id] !== dia);
    if (rico) { B.aviso[rico.id] = dia; RPG.toast(`👀 Alguém te observa na multidão. ${rico.nome} leva ${inteiro(rico.ouro)} ${nl()} no bolso; o banco guarda sem risco.`); }
    return seguir();
  }

  function resultado(f, cidade, titulo, linhas, seguir) {
    RPG.modal({ titulo, corpo: h('div', {}, ...linhas.map((t) => h('p', {}, t))), botoes: [{ texto: 'Continuar', tipo: 'primario', onClick: seguir }] });
  }
  function levar(f, cidade, fracao, motivo) {
    const n = RPG.banco.perder(f, Math.floor(perda(inteiro(f.ouro)) * fracao), `batedor de carteira em ${cidade.nome || 'cidade'}${motivo ? ' (' + motivo + ')' : ''}`);
    return n;
  }
  // 50% de chance de o ladrão levar também o maior cheque ao portador de quem foi roubado
  const extra = (f, n) => { if (n <= 0 || !RPG.banco.roubarCheque) return []; const t = RPG.banco.roubarCheque(f); return t ? [`💸 Ele também levou ${t}!`] : []; };
  function evento(f, cidade, ponto, seg, seguir) {
    const r = rolar();
    const notou = r >= 8;
    const cab = `🕵️ Um batedor de carteira esbarra em ${f.nome}! Percepção: 2d6 = ${r} (precisa de 8).`;
    if (!notou) {
      const n = levar(f, cidade, 1, 'sem perceber');
      RPG.diario.registrar(`🕵️ ${f.nome} foi roubado por um batedor de carteira em ${cidade.nome || 'cidade'}: −${n} ${nl()}.`);
      return resultado(f, cidade, '🕵️ Roubado!', [cab, `${f.nome} não percebeu. Só deu falta da bolsa mais leve depois: −${n} ${nl()}.`, ...extra(f, n), 'O ouro no banco não foi tocado.'], seguir);
    }
    const fim = (linhas) => resultado(f, cidade, '🕵️ Batedor de carteira', [cab, ...linhas], seguir);
    RPG.modal({
      titulo: '🕵️ Batedor de carteira',
      corpo: h('div', {}, h('p', {}, cab), h('p', {}, `${f.nome} percebeu a mão no bolso! O que fazer?`), h('p', { class: 'dica' }, `Gritar por guardas: 2d6 + segurança (${seg}) ≥ 10 pega o ladrão; falhando, perde metade. Perseguir: 2d6 ≥ 8 pega o ladrão; falhando, perde tudo o que ele levaria. Deixar pra lá: perde metade.`)),
      botoes: [
        { texto: '📣 Gritar por guardas', onClick: () => { const d = rolar(); if (d + seg >= 10) { RPG.diario.registrar(`🕵️ ${f.nome} pegou um batedor de carteira com ajuda dos guardas.`); return fim([`Gritar: 2d6 = ${d} + segurança ${seg} = ${d + seg} (precisa de 10). Os guardas agarram o ladrão! Nada foi levado.`]); } const n = levar(f, cidade, 0.5, 'escapou dos guardas'); fim([`Gritar: 2d6 = ${d} + segurança ${seg} = ${d + seg} (precisa de 10). O ladrão some na multidão levando ${n} ${nl()}.`, ...extra(f, n)]); } },
        { texto: '🏃 Perseguir', onClick: () => { const d = rolar(); if (d >= 8) { RPG.diario.registrar(`🕵️ ${f.nome} perseguiu e pegou um batedor de carteira.`); return fim([`Perseguir: 2d6 = ${d} (precisa de 8). Você o alcança e toma a bolsa de volta. Nada foi levado.`]); } const n = levar(f, cidade, 1, 'fugiu na perseguição'); fim([`Perseguir: 2d6 = ${d} (precisa de 8). Ele some em um beco, levando ${n} ${nl()}.`, ...extra(f, n)]); } },
        { texto: '🤷 Deixar pra lá', onClick: () => { const n = levar(f, cidade, 0.5, 'deixou fugir'); fim([`Você agarra parte da bolsa a tempo. O ladrão leva ${n} ${nl()}.`, ...extra(f, n)]); } },
      ],
    });
  }

  RPG.batedor = { checar, chance, seguranca, normalizar, perda };
})();
