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
    const cheques = (Array.isArray(x.cheques) ? x.cheques : []).slice(-100).filter((c) => c && c.id && inteiro(c.valor) > 0).map((c) => ({ id: String(c.id).slice(0, 12), valor: inteiro(c.valor), emissor: String(c.emissor || ''), emissorNome: String(c.emissorNome || '').slice(0, 40), tipo: c.tipo === 'carta' ? 'carta' : 'portador', destino: String(c.destino || ''), destinoNome: String(c.destinoNome || '').slice(0, 40), dia: Math.max(1, inteiro(c.dia) || 1), validade: Math.max(1, inteiro(c.validade) || 1), via: inteiro(c.via) }));
    const as = RPG.assalto ? RPG.assalto.normalizar(x) : {};
    return { contas, cheques, ...as, extrato: (Array.isArray(x.extrato) ? x.extrato : []).slice(-40).filter((e) => e && e.txt).map((e) => ({ dia: Math.max(1, inteiro(e.dia) || 1), txt: String(e.txt).slice(0, 140) })) };
  }
  function db() {
    const c = camp();
    if (!c.banco || typeof c.banco.contas !== 'object') c.banco = normalizar(c.banco);
    if (!Array.isArray(c.banco.cheques)) c.banco.cheques = [];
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
  const limite0 = (p) => (p && p.bancoEmprestimo != null && p.bancoEmprestimo !== '' ? inteiro(p.bancoEmprestimo) : EMPRESTIMO_PADRAO);
  const limite = (p) => Math.floor(limite0(p) * (p && db().amigo && db().amigo[p.id] ? 1.5 : 1));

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
    const bloq = RPG.assalto && RPG.assalto.bloqueado(ponto);
    if (bloq) { RPG.toast(bloq); return volta && volta(); }
    const D = RPG.diario;
    const salvar = () => { if (RPG.aoMudarRelogio) RPG.aoMudarRelogio(); };
    const aviso = [];
    let f = D.ativa();
    for (const g of RPG.getCamp().grupo || []) for (const l of acertar(g, ponto)) if (g === f) aviso.push(l);
    aviso.push(...processarSegundaVias());
    let aba = 'conta';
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

    function painelCheques() {
      const c = conta(f);
      const grupo = RPG.getCamp().grupo || [];
      const inp = h('input', { type: 'number', min: 1, step: 1, value: valor || '', placeholder: 'Valor', class: 'bk-valor', 'aria-label': 'Valor do papel', onInput: (e) => (valor = inteiro(e.target.value)) });
      const outras = bancos().filter((b) => b.id !== ponto.id);
      const dest = h('select', { class: 'sel', 'aria-label': 'Agência de destino' }, ...(outras.length ? outras : [{ id: '', nome: '(só existe este banco)' }]).map((b) => h('option', { value: b.id }, b.nome)));
      const emitirAcao = (tipo) => () => { const d = outras.find((b) => b.id === dest.value); const erro = emitir(f, tipo, valor, tipo === 'carta' ? d : null); if (erro) return RPG.toast(erro); aviso.length = 0; salvar(); desenhar(); };
      const papeisAgora = papeis();
      const minhas = cx().filter((ch) => ch.tipo === 'carta' && ch.emissor === f.id);
      const pinta = (...x) => x.filter(Boolean);
      return pinta(
        h('p', { class: 'dica' }, 'O valor sai da sua conta na hora (não existe cheque sem fundos). Vale 30 dias; vencido, o banco desconta 10%.'),
        h('h4', { class: 'sub-titulo' }, 'Emitir'),
        h('div', { class: 'or-linha' }, inp, h('button', { type: 'button', class: 'btn pequeno', onClick: emitirAcao('portador'), title: 'Qualquer um com o papel desconta; pode ser roubado' }, '📜 Cheque ao portador (taxa 2%)')),
        h('div', { class: 'or-linha' }, h('span', {}, 'Carta para'), dest, h('button', { type: 'button', class: 'btn pequeno', disabled: !outras.length, onClick: emitirAcao('carta'), title: 'Só você desconta, só na agência escolhida' }, '✉️ Carta de crédito (taxa 1%)')),
        h('h4', { class: 'sub-titulo' }, 'Papéis no grupo'),
        ...(papeisAgora.length ? papeisAgora.map((p) => {
          if (!p.ch) return h('div', { class: 'of-mat' }, h('span', { class: 'of-mat-n' }, `📜 ${p.it.nome} (anulado ou já descontado)`), h('button', { type: 'button', class: 'btn-mini', onClick: () => { tirarPapel(codigoDe(p.it)); desenhar(); } }, 'Jogar fora'));
          const venc = hoje() > p.ch.validade, resta = p.ch.validade - hoje();
          const acao = (modoD, rot) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const e = descontar(f, p.ch, modoD, ponto); if (e) return RPG.toast(e); aviso.length = 0; salvar(); desenhar(); } }, rot);
          return h('div', { class: 'of-mat' }, h('span', { class: 'of-mat-n' }, `${p.ch.tipo === 'carta' ? '✉️' : '📜'} ${p.ch.valor} · ${p.ch.tipo === 'carta' ? 'carta para ' + p.ch.destinoNome : 'ao portador'} · de ${p.ch.emissorNome} · ${venc ? 'VENCIDO' : resta + ' dia' + (resta === 1 ? '' : 's')} · com ${p.f.nome}`), acao('depositar', `Depositar (${f.nome})`), acao('sacar', 'Receber em dinheiro'));
        }) : [h('p', { class: 'vazio' }, 'Nenhum cheque ou carta no inventário do grupo.')]),
        minhas.length ? h('h4', { class: 'sub-titulo' }, 'Perdeu uma carta?') : null,
        ...minhas.map((ch) => h('div', { class: 'of-mat' }, h('span', { class: 'of-mat-n' }, `✉️ ${ch.valor} para ${ch.destinoNome}${ch.via ? ' · 2ª via em ' + Math.max(0, ch.via - hoje()) + ' dia(s)' : ''}`), ch.via ? null : h('button', { type: 'button', class: 'btn pequeno', title: 'Em 7 dias o banco anula a carta e devolve o valor menos 5%', onClick: () => { pedirSegundaVia(ch); salvar(); desenhar(); } }, 'Pedir 2ª via (5%, 7 dias)'))));
    }
    // ---------- tela nova (1.157): cabeçalho, saldos, abas ----------
    const svg = (x) => { const e = h('span', { class: 'bk-ic', 'aria-hidden': 'true' }); e.innerHTML = x; return e; };
    const IC = {
      bolso: '<svg viewBox="0 0 48 48"><path d="M16 12c2-5 14-5 16 0l-3 6H19z" fill="#8a5a2b"/><path d="M14 20c-5 6-8 12-5 18 2 4 8 6 15 6s13-2 15-6c3-6 0-12-5-18z" fill="#b87b3a"/><circle cx="24" cy="32" r="7" fill="#f3c64a" stroke="#8a6a1f" stroke-width="2"/><path d="M24 28v8M21 30h5a2 2 0 010 4h-5" stroke="#8a6a1f" stroke-width="1.6" fill="none"/></svg>',
      cofre: '<svg viewBox="0 0 48 48"><rect x="6" y="8" width="36" height="32" rx="4" fill="#4a4f5c" stroke="#9aa3b5" stroke-width="2"/><rect x="11" y="13" width="26" height="22" rx="2" fill="#363a46" stroke="#6b7388"/><circle cx="24" cy="24" r="7" fill="#c9a43a" stroke="#f3dc8a" stroke-width="2"/><path d="M24 18v12M18 24h12M20 20l8 8M28 20l-8 8" stroke="#6b5416" stroke-width="1.5"/><rect x="10" y="40" width="5" height="4" fill="#6b7388"/><rect x="33" y="40" width="5" height="4" fill="#6b7388"/></svg>',
      divida: '<svg viewBox="0 0 48 48"><path d="M12 6h18l8 8v28H12z" fill="#d9c9a0" stroke="#8a7648" stroke-width="2"/><path d="M30 6v8h8" fill="#bba878" stroke="#8a7648" stroke-width="2"/><path d="M17 22h14M17 28h14M17 34h9" stroke="#8a2a1a" stroke-width="2.2"/></svg>',
      moedas: '<svg viewBox="0 0 48 48"><ellipse cx="24" cy="36" rx="14" ry="5" fill="#b8892a"/><path d="M10 30v6c0 3 6 5 14 5s14-2 14-5v-6" fill="#d9a441"/><ellipse cx="24" cy="30" rx="14" ry="5" fill="#f3c64a" stroke="#8a6a1f"/><ellipse cx="24" cy="22" rx="14" ry="5" fill="#f3c64a" stroke="#8a6a1f"/><path d="M10 22v8" stroke="#8a6a1f"/><path d="M38 22v8" stroke="#8a6a1f"/></svg>',
    };
    const abas = [['conta', '💰 Conta'], ['emprestimo', '📄 Empréstimo'], ['cheques', '📜 Cheques'], ['cofre', '📦 Cofre'], ['extrato', '🧾 Extrato']];
    let extFiltro = 'todos';
    const cartao = (cls, ic, rot, val, sub) => h('div', { class: 'bk-cartao ' + cls }, svg(IC[ic]), h('div', { class: 'bk-cartao-txt' }, h('small', {}, rot), h('b', {}, val), sub ? h('em', {}, sub) : null));
    function painelConta(c, outros) {
      const inp = h('input', { type: 'number', min: 1, step: 1, value: valor || '', placeholder: 'Quantia', class: 'bk-valor', 'aria-label': 'Quantia', onInput: (e) => (valor = inteiro(e.target.value)) });
      const dest = h('select', { class: 'sel', 'aria-label': 'Transferir para' }, ...outros.map((g) => h('option', { value: g.id }, g.nome)));
      const q = (rot, fn, cls) => h('button', { type: 'button', class: 'btn pequeno ' + (cls || ''), onClick: fn }, rot);
      return [
        h('div', { class: 'bk-bloco' }, h('h4', { class: 'bk-t' }, 'Depositar e sacar'),
          h('div', { class: 'bk-linha' }, inp, q('⬇ Depositar', () => mover('dep', valor), 'bk-dep'), q('⬆ Sacar', () => mover('saq', valor), 'bk-saq')),
          h('div', { class: 'bk-linha bk-rapido' }, q('Depositar tudo (' + ouroDoBolso() + ')', () => mover('dep', ouroDoBolso())), q('Sacar tudo (' + c.saldo + ')', () => mover('saq', c.saldo))),
          h('p', { class: 'dica' }, `Rende ${juros(ponto)}% por semana. O que está no banco não se perde em batalha e ninguém rouba.`)),
        outros.length ? h('div', { class: 'bk-bloco' }, h('h4', { class: 'bk-t' }, 'Transferir para o grupo'), h('div', { class: 'bk-linha' }, dest, q('➜ Transferir', () => transferir(grupo().find((g) => g.id === dest.value), valor))), h('p', { class: 'dica' }, 'Usa a quantia digitada acima. Sai do saldo e entra no saldo do outro.')) : null];
    }
    function painelEmprestimo(c) {
      const inp = h('input', { type: 'number', min: 1, step: 1, value: valor || '', placeholder: 'Quantia', class: 'bk-valor', 'aria-label': 'Quantia do empréstimo', onInput: (e) => (valor = inteiro(e.target.value)) });
      const q = (rot, fn) => h('button', { type: 'button', class: 'btn pequeno', onClick: fn }, rot);
      const max = limite(ponto), prazo = c.divida > 0 ? Math.max(0, PRAZO_DIVIDA - (hoje() - c.diaDivida)) : 0;
      if (c.divida > 0) {
        const pct = lim(((PRAZO_DIVIDA - prazo) / PRAZO_DIVIDA) * 100, 0, 100);
        return [h('div', { class: 'bk-bloco bk-div' }, h('h4', { class: 'bk-t' }, 'Dívida em aberto'),
          h('p', { class: 'bk-grande' }, `${c.divida} ${nl()}`),
          h('div', { class: 'bk-prazo', role: 'img', 'aria-label': prazo ? `Vence em ${prazo} dias` : 'Vencida' }, h('i', { style: `width:${pct}%` })),
          h('small', { class: 'dica' }, prazo ? `Vence em ${prazo} dia${prazo > 1 ? 's' : ''}. Cresce ${Math.round(DIVIDA_SEMANAL * 100)}% por semana. Se passar do prazo, o banco se paga com o seu saldo.` : 'Vencida: o banco cobra do seu saldo.'),
          h('div', { class: 'bk-linha' }, inp, q('Pagar a quantia', () => mover('pag', valor)), q('Quitar tudo', () => mover('pag', c.divida))))];
      }
      return [h('div', { class: 'bk-bloco' }, h('h4', { class: 'bk-t' }, 'Pedir empréstimo'),
        max > 0 ? h('p', { class: 'dica' }, `Até ${max} ${nl()}, prazo de ${PRAZO_DIVIDA} dias, a dívida cresce ${Math.round(DIVIDA_SEMANAL * 100)}% por semana.`) : h('p', { class: 'dica' }, 'Este banco não faz empréstimos.'),
        max > 0 ? h('div', { class: 'bk-linha' }, inp, q('Pedir a quantia', () => mover('emp', valor)), q(`Pedir ${max}`, () => mover('emp', max))) : null)];
    }
    function painelCofre() {
      return [h('div', { class: 'bk-bloco' }, h('h4', { class: 'bk-t' }, 'Cofre de itens'), h('p', { class: 'dica' }, 'Guarde itens e armas em segurança. Vale em todas as agências.'),
        h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const fundo = corpo.closest('.modal-fundo'); if (fundo) fundo.remove(); salvar(); RPG.casa.bau({ id: '__banco', nome: 'Cofre do Banco', semOuro: true }, { mudou: salvar }, () => abrir(ponto, volta)); } }, '📦 Abrir o cofre'))];
    }
    function painelExtrato() {
      const todos = db().extrato.slice().reverse().filter((e) => extFiltro === 'todos' || e.txt.startsWith(f.nome + ':'));
      const tipo = (t) => (/[−-]\d/.test(t) && !/\+\d/.test(t) ? 'saida' : /\+\d/.test(t) ? 'entrada' : 'neutro');
      const chip = (k, rot) => h('button', { type: 'button', class: 'bk-chip' + (extFiltro === k ? ' on' : ''), onClick: () => { extFiltro = k; desenhar(); } }, rot);
      return [h('div', { class: 'bk-bloco' }, h('div', { class: 'bk-linha' }, h('h4', { class: 'bk-t' }, 'Extrato'), chip('todos', 'Todo o grupo'), chip('meu', 'Só ' + f.nome)),
        ...(todos.length ? todos.map((e) => { const t = tipo(e.txt); return h('div', { class: 'bk-ext ' + t }, h('span', { class: 'bk-seta' }, t === 'entrada' ? '↗' : t === 'saida' ? '↘' : '•'), h('span', { class: 'bk-ext-txt' }, e.txt), h('small', { class: 'dica' }, `dia ${e.dia}`)); }) : [h('p', { class: 'vazio' }, 'Sem movimentos ainda.')]))];
    }
    const grupo = () => RPG.getCamp().grupo || [];
    function desenhar() {
      const c = conta(f);
      const outros = grupo().filter((g) => g !== f);
      const previsto = Math.floor(c.saldo * juros(ponto) / 100);
      const prazo = c.divida > 0 ? Math.max(0, PRAZO_DIVIDA - (hoje() - c.diaDivida)) : 0;
      let painel;
      if (aba === 'cheques') painel = painelCheques();
      else if (aba === 'emprestimo') painel = painelEmprestimo(c);
      else if (aba === 'cofre') painel = painelCofre();
      else if (aba === 'extrato') painel = painelExtrato();
      else painel = painelConta(c, outros);
      corpo.replaceChildren(...[
        ...aviso.map((t) => h('p', { class: 'banco-aviso' }, t)),
        h('div', { class: 'bk-cab' }, svg(IC.moedas), h('div', {}, h('strong', {}, ponto.nome || 'Banco'), h('small', {}, `Juros de ${juros(ponto)}% por semana · um banco só, vale em todas as agências`)),
          grupo().length > 1 ? h('label', { class: 'banco-quem' }, 'Conta de ', h('select', { class: 'sel', onChange: (e) => { f = grupo().find((g) => g.id === e.target.value) || f; desenhar(); } }, ...grupo().map((g) => h('option', { value: g.id, selected: g === f }, g.nome)))) : h('span', { class: 'banco-quem' }, f.nome)),
        h('div', { class: 'bk-saldos' },
          cartao('bolso', 'bolso', 'No bolso (pode ser perdido ou roubado)', `${ouroDoBolso()} ${nl()}`),
          cartao('seguro', 'cofre', 'No banco (seguro)', `${c.saldo} ${nl()}`, c.saldo > 0 ? `+${previsto} previstos por semana` : ''),
          c.divida > 0 ? cartao('devendo', 'divida', `Dívida · ${prazo ? 'vence em ' + prazo + ' dia' + (prazo > 1 ? 's' : '') : 'vencida'}`, `${c.divida} ${nl()}`) : null),
        h('div', { class: 'bk-abas', role: 'tablist' }, ...abas.map(([k, rot]) => h('button', { type: 'button', role: 'tab', class: 'bk-aba' + (aba === k ? ' on' : ''), 'aria-selected': aba === k ? 'true' : 'false', onClick: () => { aba = k; aviso.length = 0; desenhar(); } }, rot))),
        h('div', { class: 'bk-painel' }, ...painel)].filter(Boolean));
    }
    desenhar();
    RPG.modal({ titulo: '🏦 ' + (ponto.nome || 'Banco'), corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: () => volta() }], classe: 'banco-modal', aoFechar: salvar });
  }

  // ---------- Cheques e cartas de crédito (1.135) ----------
  // O papel é um item do inventário com o campo "Código"; só vale se o registro existir em camp.banco.cheques.
  const TAXA = { portador: 0.02, carta: 0.01 }, TAXA_VENCIDO = 0.10, TAXA_2VIA = 0.05, VALIDADE = 30, DIAS_2VIA = 7;
  const cx = () => db().cheques;
  const codigoDe = (it) => { const c = (it.campos || []).find((k) => k.rotulo === 'Código'); return c ? c.valor : ''; };
  const itensDe = (f) => { const b = RPG.blocos.blocoItens(f); return b ? b.itens : []; };
  function bancos() {
    const out = [];
    for (const sec of (RPG.getCamp().wiki && RPG.getCamp().wiki.secoes) || []) for (const k of sec.categorias || []) for (const e of k.entradas || []) if (e.banco) out.push({ id: e.id, nome: e.nome });
    return out;
  }
  function papeis() {
    const out = [];
    for (const f of RPG.getCamp().grupo || []) for (const it of itensDe(f)) if (it.tag === 'Cheque' && codigoDe(it)) out.push({ f, it, ch: cx().find((c) => c.id === codigoDe(it)) || null });
    return out;
  }
  const tirarPapel = (cod) => { for (const f of RPG.getCamp().grupo || []) { const l = itensDe(f); const i = l.findIndex((it) => it.tag === 'Cheque' && codigoDe(it) === cod); if (i >= 0) { l.splice(i, 1); return true; } } return false; };
  function criarPapel(f, ch) {
    const nomeBanco = ch.tipo === 'carta' ? `Carta de crédito de ${ch.valor} (para ${ch.destinoNome})` : `Cheque ao portador de ${ch.valor}`;
    const it = RPG.blocos.copiarDaWiki('lista', { id: 'cheque', nome: nomeBanco, tag: 'Cheque', campos: [{ rotulo: 'Código', valor: ch.id }, { rotulo: 'Valor', valor: String(ch.valor) }, { rotulo: 'Emitido por', valor: ch.emissorNome }, { rotulo: 'Vale até o dia', valor: String(ch.validade) }], descricao: ch.tipo === 'carta' ? `Só ${ch.emissorNome} desconta, só em ${ch.destinoNome}.` : 'Quem tiver o papel desconta em qualquer agência. Pode ser roubado.' });
    const b = RPG.blocos.blocoItens(f);
    if (!b) return false;
    b.itens.push(it);
    return true;
  }
  const novoId = () => Math.random().toString(36).slice(2, 8);
  function emitir(f, tipo, valor, destino) {
    const c = conta(f), v = inteiro(valor);
    if (v <= 0) return 'Digite uma quantia.';
    const taxa = Math.max(1, Math.ceil(v * TAXA[tipo]));
    if (c.saldo < v + taxa) return `Saldo insuficiente: o papel custa ${v} + taxa de ${taxa}.`;
    if (tipo === 'carta' && !destino) return 'Escolha a agência de destino.';
    const ch = { id: novoId(), valor: v, emissor: f.id, emissorNome: f.nome, tipo, destino: destino ? destino.id : '', destinoNome: destino ? destino.nome : '', dia: hoje(), validade: hoje() + VALIDADE, via: 0 };
    if (!criarPapel(f, ch)) return 'Sem espaço no inventário para o papel.';
    c.saldo -= v + taxa; cx().push(ch);
    extrato(f, `emitiu ${tipo === 'carta' ? 'carta' : 'cheque'} de ${v} (taxa ${taxa})`);
    RPG.diario.registrar(`🏦 ${f.nome} emitiu ${tipo === 'carta' ? 'uma carta de crédito' : 'um cheque ao portador'} de ${v} ${nl()}.`);
    return '';
  }
  // NPCs e missões podem pagar em cheque ao portador (sem sair da conta de ninguém)
  function darCheque(f, valor, emissorNome) {
    const ch = { id: novoId(), valor: inteiro(valor), emissor: '', emissorNome: emissorNome || 'Banco', tipo: 'portador', destino: '', destinoNome: '', dia: hoje(), validade: hoje() + VALIDADE, via: 0 };
    if (ch.valor <= 0 || !criarPapel(f, ch)) return false;
    cx().push(ch); return true;
  }
  // desconta um papel; devolve a mensagem de erro ou ''. modo: 'depositar' (na conta de quem desconta) ou 'sacar' (dinheiro no bolso)
  function descontar(quem, ch, modo, ponto) {
    if (!cx().includes(ch)) return 'Este papel não vale mais.';
    if (ch.tipo === 'carta') {
      if (ch.emissor !== quem.id) return 'Carta de crédito: só quem a emitiu pode descontar.';
      if (ch.destino && ponto && ponto.id !== ch.destino) return `Esta carta só vale em ${ch.destinoNome}.`;
    }
    const vencido = hoje() > ch.validade;
    const liquido = ch.valor - (vencido ? Math.ceil(ch.valor * TAXA_VENCIDO) : 0);
    tirarPapel(ch.id); cx().splice(cx().indexOf(ch), 1);
    if (modo === 'sacar') RPG.diario.darOuro(quem, liquido, 'cheque descontado no banco'); else conta(quem).saldo += liquido;
    extrato(quem, `descontou ${ch.tipo === 'carta' ? 'carta' : 'cheque'} de ${ch.valor}${vencido ? ' (vencido, −10%)' : ''}: +${liquido}`);
    return '';
  }
  // pedido de segunda via de uma carta: 7 dias depois, o banco anula o papel e devolve o valor menos 5%
  function pedirSegundaVia(ch) { ch.via = hoje() + DIAS_2VIA; }
  function processarSegundaVias() {
    const linhas = [];
    for (const ch of cx().slice()) {
      if (!ch.via || hoje() < ch.via) continue;
      const dono = (RPG.getCamp().grupo || []).find((g) => g.id === ch.emissor);
      const liq = ch.valor - Math.ceil(ch.valor * TAXA_2VIA);
      cx().splice(cx().indexOf(ch), 1);
      if (dono) { conta(dono).saldo += liq; extrato(dono, `2ª via da carta de ${ch.valor}: +${liq} (papel antigo anulado)`); linhas.push(`📜 Segunda via pronta: ${liq} ${nl()} voltaram para ${dono.nome}. A carta antiga não vale mais.`); }
    }
    return linhas;
  }
  // batedor de carteira: 50% de levar também o maior cheque ao portador do personagem
  function roubarCheque(f) {
    const meus = papeis().filter((p) => p.f === f && p.ch && p.ch.tipo === 'portador').sort((a, b) => b.ch.valor - a.ch.valor);
    if (!meus.length || Math.random() >= 0.5) return '';
    tirarPapel(meus[0].ch.id);
    return `o ${meus[0].it.nome}`;
  }
  const chequesPortador = () => papeis().filter((p) => p.ch && p.ch.tipo === 'portador');
  // a loja troca o cheque por ouro, ficando com 5%
  function trocarNaLoja(ponto, volta) {
    const corpo = h('div', {});
    const desenhar = () => {
      const l = chequesPortador();
      corpo.replaceChildren(...[h('p', { class: 'dica' }, 'A loja troca o cheque ao portador por ouro e fica com 5%. Cheque vencido não é aceito aqui; leve ao banco.'), ...(l.length ? l.map((p) => { const ok = hoje() <= p.ch.validade; const net = p.ch.valor - Math.ceil(p.ch.valor * 0.05); return h('div', { class: 'of-mat' }, h('span', { class: 'of-mat-n' }, `📜 ${p.ch.valor} (de ${p.ch.emissorNome}) · ${ok ? 'vale até o dia ' + p.ch.validade : 'vencido'}`), h('button', { type: 'button', class: 'btn pequeno', disabled: !ok, onClick: () => { tirarPapel(p.ch.id); cx().splice(cx().indexOf(p.ch), 1); RPG.diario.darOuro(p.f, net, `cheque trocado em ${ponto.nome || 'loja'}`); RPG.toast(`+${net} ${nl()}`); desenhar(); } }, `Trocar por ${net}`)); }) : [h('p', { class: 'vazio' }, 'Nenhum cheque ao portador no grupo.')])].filter(Boolean));
    };
    desenhar();
    RPG.modal({ titulo: '📜 Trocar cheque', corpo, botoes: [{ texto: '‹ Voltar', tipo: 'primario', onClick: volta }] });
  }

  // ÚNICO jeito de tirar ouro do jogador por evento (batalha, ladrão…): tira só do bolso e devolve quanto saiu
  function perder(f, n, motivo) {
    n = Math.min(inteiro(n), inteiro(f.ouro));
    if (n <= 0) return 0;
    RPG.diario.darOuro(f, -n, motivo);
    return n;
  }
  RPG.banco = { perder, emitir, descontar, darCheque, roubarCheque, trocarNaLoja, chequesPortador, papeis, bancos, pedirSegundaVia, abrir, normalizar, acertar, conta, saldo, emRisco, db };
})();
