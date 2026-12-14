// Banco (1.130): guarda ouro em segurança, rende juros, empresta, transfere entre o grupo e tem um cofre de itens.
// Dados: camp.banco = { contas: { [fichaId]: { saldo, dia, divida, diaDivida } }, extrato: [{ dia, txt }] }  (um banco só, vale em todas as agências)
// Campos do LOCAL na Wiki (Locais › Comércio › aba Serviços): banco:true, bancoJuros (% por semana, vazio = 2), bancoEmprestimo (ouro, vazio = 300, 0 desliga)
// Regras: o saldo NUNCA é tocado por batalha ou roubo (só o ouro no bolso, ficha.ouro, pode ser perdido). Juros e dívida são calculados
// na hora de abrir o banco, por semana inteira passada (7 dias). Dívida cresce 5% por semana; passados 21 dias o banco se paga sozinho com o saldo.
// API: RPG.banco.abrir(ponto, volta) · saldo(f) · emRisco(f) · normalizar(x) · acertar(conta, ponto) · conta(f)
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, a, ...c) => RPG.h(t, a, ...c.filter((x) => x !== null && x !== undefined && x !== false));
  const camp = () => RPG.getCamp();
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const inteiro = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const hoje = () => (camp().relogio && camp().relogio.dia) || 1;
  const nl = () => RPG.moeda().nl;
  const DIVIDA_SEMANAL = 0.05;
  const PRAZO_DIVIDA = 21;
  const JUROS_PADRAO = 2;
  const EMPRESTIMO_PADRAO = 300;

  function normalizar(x) {
    x = x && typeof x === 'object' ? x : {};
    const contas = {};
    for (const [id, c] of Object.entries(x.contas || {}).slice(0, 20)) {
      if (!c || typeof c !== 'object') continue;
      contas[id] = { saldo: inteiro(c.saldo), dia: Math.max(1, inteiro(c.dia) || 1), divida: inteiro(c.divida), diaDivida: Math.max(0, inteiro(c.diaDivida)) };
    }
    return { contas, extrato: (Array.isArray(x.extrato) ? x.extrato : []).slice(-40).filter((e) => e && e.txt).map((e) => ({ dia: Math.max(1, inteiro(e.dia) || 1), txt: String(e.txt).slice(0, 140) })) };
  }
  function db() {
    const c = camp();
    if (!c.banco || typeof c.banco.contas !== 'object') c.banco = normalizar(c.banco);
    return c.banco;
  }
  function conta(f) {
    const B = db();
    return (B.contas[f.id] = B.contas[f.id] || { saldo: 0, dia: hoje(), divida: 0, diaDivida: 0 });
  }
  const saldo = (f) => (db().contas[f.id] ? db().contas[f.id].saldo : 0);
  // ouro que pode ser perdido ou roubado = o do bolso (ficha.ouro). Use isto em qualquer evento que tire ouro do jogador.
  const emRisco = (f) => inteiro(f.ouro);
  const extrato = (f, txt) => { const B = db(); B.extrato.push({ dia: hoje(), txt: `${f.nome}: ${txt}` }); if (B.extrato.length > 40) B.extrato.splice(0, B.extrato.length - 40); };
  const juros = (p) => lim(p && p.bancoJuros != null && p.bancoJuros !== '' ? Number(p.bancoJuros) : JUROS_PADRAO, 0, 50);
  const limite = (p) => (p && p.bancoEmprestimo != null && p.bancoEmprestimo !== '' ? inteiro(p.bancoEmprestimo) : EMPRESTIMO_PADRAO);

  // paga os juros do saldo, soma os da dívida e cobra a dívida vencida; devolve as linhas do que aconteceu
  function acertar(f, ponto) {
    const c = conta(f);
    const linhas = [];
    const sem = Math.floor((hoje() - c.dia) / 7);
    if (sem > 0) {
      const antes = c.saldo;
      c.saldo = Math.floor(c.saldo * Math.pow(1 + juros(ponto) / 100, sem));
      if (c.saldo > antes) { linhas.push(`💰 Rendeu ${c.saldo - antes} ${nl()} em ${sem} semana${sem > 1 ? 's' : ''}.`); extrato(f, `rendimento +${c.saldo - antes}`); }
      if (c.divida > 0) { const d0 = c.divida; for (let i = 0; i < sem; i++) c.divida = Math.ceil(c.divida * (1 + DIVIDA_SEMANAL)); linhas.push(`📈 A dívida cresceu ${c.divida - d0} ${nl()} de juros.`); }
      c.dia += sem * 7;
    }
    if (c.divida > 0 && c.diaDivida && hoje() - c.diaDivida >= PRAZO_DIVIDA && c.saldo > 0) {
      const t = Math.min(c.saldo, c.divida);
      c.saldo -= t; c.divida -= t;
      linhas.push(`🏦 O prazo da dívida venceu: o banco tirou ${t} ${nl()} do saldo.`);
      extrato(f, `cobrança da dívida −${t}`);
      RPG.diario.registrar(`🏦 O banco cobrou ${t} ${nl()} de ${f.nome} (dívida vencida).`);
    }
    if (!c.divida) c.diaDivida = 0;
    return linhas;
  }

  function abrir(ponto, volta) {
    const D = RPG.diario;
    const salvar = () => { if (RPG.aoMudarRelogio) RPG.aoMudarRelogio(); };
    const aviso = [];
    let f = D.ativa();
    for (const g of RPG.getCamp().grupo || []) for (const l of acertar(g, ponto)) if (g === f) aviso.push(l);
    const corpo = h('div', { class: 'banco' });
    let valor = 0;
    const ouroDoBolso = () => inteiro(f.ouro);

    function mover(tipo, n) {
      const c = conta(f);
      n = inteiro(n);
      if (n <= 0) return RPG.toast('Digite uma quantia.');
      if (tipo === 'dep') {
        if (ouroDoBolso() < n) return RPG.toast('Você não tem tanto no bolso.');
        D.darOuro(f, -n, 'depósito no banco'); c.saldo += n; extrato(f, `depósito +${n}`);
      } else if (tipo === 'saq') {
        if (c.saldo < n) return RPG.toast('Saldo insuficiente.');
        c.saldo -= n; D.darOuro(f, n, 'saque no banco'); extrato(f, `saque −${n}`);
      } else if (tipo === 'emp') {
        if (c.divida > 0) return RPG.toast('Quite a dívida antes de pedir outra.');
        const max = limite(ponto);
        if (n > max) return RPG.toast(`O limite do empréstimo é ${max}.`);
        c.divida = n; c.diaDivida = hoje(); D.darOuro(f, n, 'empréstimo do banco'); extrato(f, `empréstimo +${n}`);
        RPG.diario.registrar(`🏦 ${f.nome} pegou ${n} ${nl()} emprestados no banco (prazo de ${PRAZO_DIVIDA} dias).`);
      } else if (tipo === 'pag') {
        const t = Math.min(n, c.divida);
        if (ouroDoBolso() < t) return RPG.toast('Você não tem tanto no bolso.');
        D.darOuro(f, -t, 'pagamento de dívida no banco'); c.divida -= t; extrato(f, `pagou dívida −${t}`);
        if (!c.divida) { c.diaDivida = 0; RPG.toast('Dívida quitada!'); }
      }
      aviso.length = 0;
      salvar(); desenhar();
    }
    function transferir(para, n) {
      const c = conta(f), r = conta(para);
      n = inteiro(n);
      if (n <= 0) return RPG.toast('Digite uma quantia.');
      if (c.saldo < n) return RPG.toast('Saldo insuficiente.');
      c.saldo -= n; r.saldo += n; extrato(f, `transferiu ${n} para ${para.nome}`);
      RPG.diario.registrar(`🏦 ${f.nome} transferiu ${n} ${nl()} para ${para.nome} (banco).`);
      aviso.length = 0; salvar(); desenhar();
    }

    function desenhar() {
      const c = conta(f);
      const grupo = RPG.getCamp().grupo || [];
      const outros = grupo.filter((g) => g !== f);
      const inp = h('input', { type: 'number', min: 1, step: 1, value: valor || '', placeholder: 'Quantia', class: 'bk-valor', 'aria-label': 'Quantia', onInput: (e) => (valor = inteiro(e.target.value)) });
      const dest = h('select', { class: 'sel', 'aria-label': 'Transferir para' }, ...outros.map((g) => h('option', { value: g.id }, g.nome)));
      const prazo = c.divida > 0 ? Math.max(0, PRAZO_DIVIDA - (hoje() - c.diaDivida)) : 0;
      const max = limite(ponto);
      const quick = (rot, fn) => h('button', { type: 'button', class: 'btn pequeno', onClick: fn }, rot);
      const extratoDoGrupo = db().extrato.slice(-6).reverse();
      const pinta = (...x) => corpo.replaceChildren(...x.filter(Boolean));
      pinta(
        ...aviso.map((t) => h('p', { class: 'banco-aviso' }, t)),
        grupo.length > 1 ? h('label', { class: 'banco-quem' }, 'Conta de ', h('select', { class: 'sel', onChange: (e) => { f = grupo.find((g) => g.id === e.target.value) || f; desenhar(); } }, ...grupo.map((g) => h('option', { value: g.id, selected: g === f }, g.nome)))) : h('p', { class: 'dica' }, `Conta de ${f.nome}`),
        h('div', { class: 'banco-saldos' },
          h('div', {}, h('small', {}, '👛 No bolso (pode ser perdido ou roubado)'), h('b', {}, `${ouroDoBolso()} ${nl()}`)),
          h('div', { class: 'seguro' }, h('small', {}, '🏦 No banco (seguro)'), h('b', {}, `${c.saldo} ${nl()}`)),
          c.divida > 0 ? h('div', { class: 'devendo' }, h('small', {}, `Dívida · ${prazo ? 'vence em ' + prazo + ' dia' + (prazo > 1 ? 's' : '') : 'vencida'}`), h('b', {}, `${c.divida} ${nl()}`)) : null),
        h('p', { class: 'dica' }, `Rende ${juros(ponto)}% por semana. O que está no banco não se perde em batalha e ninguém rouba.`),
        h('div', { class: 'or-linha' }, inp,
          quick('Depositar', () => mover('dep', valor)), quick('Sacar', () => mover('saq', valor)),
          quick('Depositar tudo', () => mover('dep', ouroDoBolso())), quick('Sacar tudo', () => mover('saq', c.saldo))),
        outros.length ? h('div', { class: 'or-linha' }, h('span', {}, 'Transferir para'), dest, quick('Transferir', () => transferir(grupo.find((g) => g.id === dest.value), valor))) : null,
        h('h4', { class: 'sub-titulo' }, '📄 Empréstimo'),
        c.divida > 0
          ? h('div', { class: 'or-linha' }, h('span', { class: 'dica' }, `Cresce ${Math.round(DIVIDA_SEMANAL * 100)}% por semana. Se passar do prazo, o banco se paga com o seu saldo.`), quick('Pagar a quantia', () => mover('pag', valor)), quick('Quitar tudo', () => mover('pag', c.divida)))
          : max > 0 ? h('div', { class: 'or-linha' }, h('span', { class: 'dica' }, `Até ${max} ${nl()}, prazo de ${PRAZO_DIVIDA} dias.`), quick('Pedir a quantia', () => mover('emp', valor)), quick(`Pedir ${max}`, () => mover('emp', max))) : h('p', { class: 'dica' }, 'Este banco não faz empréstimos.'),
        h('h4', { class: 'sub-titulo' }, '📦 Cofre de itens'),
        h('div', { class: 'or-linha' }, h('span', { class: 'dica' }, 'Guarde itens e armas em segurança. Vale em todas as agências.'), quick('Abrir o cofre', () => { const fundo = corpo.closest('.modal-fundo'); if (fundo) fundo.remove(); salvar(); RPG.casa.bau({ id: '__banco', nome: 'Cofre do Banco', semOuro: true }, { mudou: salvar }, () => abrir(ponto, volta)); })),
        h('h4', { class: 'sub-titulo' }, '📄 Extrato'),
        ...(extratoDoGrupo.length ? extratoDoGrupo.map((e) => h('div', { class: 'banco-ext' }, h('small', { class: 'dica' }, `dia ${e.dia}`), ' ' + e.txt)) : [h('p', { class: 'vazio' }, 'Sem movimentos ainda.')]));
    }
    desenhar();
    RPG.modal({ titulo: '🏦 ' + (ponto.nome || 'Banco'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }], classe: 'banco-modal', aoFechar: salvar });
  }

  // ÚNICO jeito de tirar ouro do jogador por evento (batalha, ladrão…): tira só do bolso e devolve quanto saiu
  function perder(f, n, motivo) {
    n = Math.min(inteiro(n), inteiro(f.ouro));
    if (n <= 0) return 0;
    RPG.diario.darOuro(f, -n, motivo);
    return n;
  }
  RPG.banco = { perder, abrir, normalizar, acertar, conta, saldo, emRisco, db };
})();
