// Poker Texas Hold'em contra NPCs. Baralho embaralhado de verdade (Fisher–Yates); os NPCs só enxergam as próprias cartas e as da mesa.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, p, ...k) => RPG.h(t, p, ...k.filter((x) => x != null && x !== false));
  const NAIPES = ['♠', '♥', '♦', '♣'];
  const ROT = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const rot = (r) => ROT[r] || String(r);
  const NOMES_CAT = ['Carta alta', 'Par', 'Dois pares', 'Trinca', 'Sequência', 'Flush', 'Full house', 'Quadra', 'Straight flush'];

  // ---------- avaliação de mãos ----------
  function eval5(c) {
    const rs = c.map((x) => x.r).sort((a, b) => b - a);
    const flush = c.every((x) => x.s === c[0].s);
    const cont = {};
    rs.forEach((r) => (cont[r] = (cont[r] || 0) + 1));
    const grupos = Object.entries(cont).map(([r, n]) => [Number(r), n]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    let alto = 0;
    const uniq = [...new Set(rs)];
    if (uniq.length === 5) { if (rs[0] - rs[4] === 4) alto = rs[0]; else if (rs[0] === 14 && rs[1] === 5 && rs[4] === 2) alto = 5; }
    let cat, ks;
    if (alto && flush) (cat = 8), (ks = [alto]);
    else if (grupos[0][1] === 4) (cat = 7), (ks = [grupos[0][0], grupos[1][0]]);
    else if (grupos[0][1] === 3 && grupos[1][1] === 2) (cat = 6), (ks = [grupos[0][0], grupos[1][0]]);
    else if (flush) (cat = 5), (ks = rs);
    else if (alto) (cat = 4), (ks = [alto]);
    else if (grupos[0][1] === 3) (cat = 3), (ks = grupos.map((g) => g[0]));
    else if (grupos[0][1] === 2 && grupos[1][1] === 2) (cat = 2), (ks = grupos.map((g) => g[0]));
    else if (grupos[0][1] === 2) (cat = 1), (ks = grupos.map((g) => g[0]));
    else (cat = 0), (ks = rs);
    let v = cat;
    for (let i = 0; i < 5; i++) v = v * 15 + (ks[i] || 0);
    return v;
  }
  function melhor(cartas) {
    let b = -1;
    const n = cartas.length;
    for (let a = 0; a < n - 4; a++) for (let c = a + 1; c < n - 3; c++) for (let d = c + 1; d < n - 2; d++) for (let e = d + 1; e < n - 1; e++) for (let f = e + 1; f < n; f++) { const v = eval5([cartas[a], cartas[c], cartas[d], cartas[e], cartas[f]]); if (v > b) b = v; }
    return b;
  }
  const catDe = (v) => Math.floor(v / Math.pow(15, 5));

  function baralho() {
    const b = [];
    for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) b.push({ r, s });
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }

  // força de 0 a 1 do que o NPC enxerga
  function forca(j, mesa) {
    const [a, b] = j.cartas;
    if (mesa.length < 3) {
      const alto = Math.max(a.r, b.r), baixo = Math.min(a.r, b.r);
      if (a.r === b.r) return Math.min(1, 0.5 + a.r / 28);
      return Math.min(0.62, (alto + baixo) / 34 + (a.s === b.s ? 0.05 : 0) + (alto - baixo <= 2 ? 0.03 : 0));
    }
    const v = melhor([...j.cartas, ...mesa]);
    const cat = catDe(v);
    let f = [0.12, 0.42, 0.66, 0.76, 0.85, 0.88, 0.95, 1, 1][cat];
    if (cat === 0) f += Math.max(a.r, b.r) / 120;
    if (cat === 1) { const par = Math.floor(v / Math.pow(15, 4)) % 15; if (par >= Math.max(...mesa.map((x) => x.r))) f += 0.1; }
    if (mesa.length < 5 && cat < 5) { const cont = [0, 0, 0, 0]; [...j.cartas, ...mesa].forEach((x) => cont[x.s]++); if (Math.max(...cont) === 4) f += 0.15; }
    return Math.min(1, f);
  }

  const ESTILOS = {
    cauteloso: { folga: 0.08, agr: 0.7, blefe: 0.03 },
    equilibrado: { folga: 0, agr: 1, blefe: 0.07 },
    agressivo: { folga: -0.06, agr: 1.5, blefe: 0.12 },
    blefador: { folga: -0.03, agr: 1.2, blefe: 0.22 },
  };

  // cfg: { titulo, nomes[], bb, buyIns[], saldo(), tirar(n), devolver(n), aoMao({apostado, ganho}), aoFechar() }
  function abrir(cfg) {
    const bb = cfg.bb, sb = Math.max(1, Math.floor(bb / 2));
    const corpo = h('div', { class: 'cs pk' });
    const escolha = () => {
      let buy = cfg.buyIns[0];
      const desenhar = () => corpo.replaceChildren(
        h('p', {}, 'Texas Hold\'em com 3 NPCs. Blinds ' + sb + '/' + bb + ' fichas. Cada um recebe duas cartas, há cinco na mesa, e vence a melhor mão de cinco cartas.'),
        h('p', { class: 'dica' }, 'Sem trapaça: o baralho é embaralhado de verdade a cada mão, os NPCs só veem as cartas deles e a casa não cobra comissão. Seu resultado depende da sorte e da sua leitura da mesa.'),
        h('div', { class: 'cs-apostas' }, h('span', {}, 'Entrada na mesa:'), cfg.buyIns.map((n) => h('button', { type: 'button', class: 'btn pequeno cs-ap' + (buy === n ? ' primario' : ''), onClick: () => { buy = n; desenhar(); } }, n + ' fichas'))),
        h('button', { type: 'button', class: 'btn primario cs-girar', disabled: cfg.saldo() < buy, onClick: () => sentar(buy) }, cfg.saldo() < buy ? 'Fichas insuficientes (vá ao Caixa)' : `Sentar à mesa (${buy} fichas)`));
      desenhar();
    };

    let ativo = true, sentado = false, me = null, J = [], mesa = [], deck = [], dealer = 0, log = [], msgFim = '', mostrar = false, acaoHumana = null, potMostrado = 0, fase = '';
    const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const espera = (ms) => new Promise((r) => setTimeout(r, reduz ? 0 : ms));
    const say = (t) => { log = [t, ...log].slice(0, 6); };
    const pot = () => J.reduce((a, j) => a + j.totalMao, 0);

    function sentar(buy) {
      if (cfg.saldo() < buy) return;
      cfg.tirar(buy); sentado = true;
      me = { nome: 'Você', humano: true, stack: buy };
      J = [me, ...cfg.nomes.slice(0, 3).map((n, i) => ({ nome: n, stack: buy, estilo: Object.keys(ESTILOS)[(n.length + i) % 4] }))];
      dealer = Math.floor(Math.random() * J.length);
      novaMao();
    }

    function desenhar() {
      const carta = (c, oculta) => oculta ? h('span', { class: 'pk-carta verso' }, '?') : h('span', { class: 'pk-carta' + (c.s === 1 || c.s === 2 ? ' verm' : '') }, rot(c.r) + NAIPES[c.s]);
      const assento = (j) => h('div', { class: 'pk-assento' + (j.fold ? ' fold' : '') + (j.agindo ? ' agindo' : '') },
        h('strong', {}, j.nome + (J[dealer] === j ? ' (D)' : '')), h('small', {}, `${j.stack} fichas` + (j.allin ? ' · all-in' : '')),
        h('div', { class: 'pk-cartas' }, (j.cartas || []).map((c) => carta(c, !(mostrar && !j.fold)))),
        h('small', { class: 'pk-ultima' }, j.fold ? 'desistiu' : j.ultima || ''));
      const bots = [];
      if (acaoHumana && me.agindo) {
        const toCall = Math.max(0, aposta - me.apostaRonda);
        const maxRaise = me.stack + me.apostaRonda;
        const opts = [];
        const minTo = aposta + minRaise;
        if (maxRaise > aposta) {
          const add = (t, para) => { para = Math.min(maxRaise, Math.max(para, minTo)); if (para > aposta && !opts.some((o) => o.para === para)) opts.push({ t, para }); };
          add('Aumentar mínimo', minTo); add('½ pote', aposta + Math.round((pot() + toCall) / 2)); add('Pote', aposta + pot() + toCall);
          add('All-in', maxRaise);
        }
        bots.push(h('button', { type: 'button', class: 'btn', onClick: () => agir({ t: 'fold' }) }, 'Desistir'),
          h('button', { type: 'button', class: 'btn primario', onClick: () => agir({ t: 'call' }) }, toCall ? (toCall >= me.stack ? `Pagar all-in (${me.stack})` : `Pagar ${toCall}`) : 'Passar'),
          ...opts.map((o) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => agir({ t: 'raise', para: o.para }) }, `${o.t} (${o.para === maxRaise ? 'all-in ' : 'para '}${o.para})`)));
      } else if (fase === 'fim') {
        bots.push(h('button', { type: 'button', class: 'btn primario', onClick: () => { if (me.stack <= 0) return levantar(); novaMao(); } }, me.stack <= 0 ? 'Você ficou sem fichas' : 'Próxima mão'));
      }
      corpo.replaceChildren(
        h('div', { class: 'pk-npcs' }, J.filter((j) => !j.humano).map(assento)),
        h('div', { class: 'pk-mesa' }, h('div', { class: 'pk-pote' }, 'Pote: ', h('b', {}, String(pot()))), h('div', { class: 'pk-cartas' }, [0, 1, 2, 3, 4].map((i) => mesa[i] ? carta(mesa[i]) : h('span', { class: 'pk-carta vazia' }, ''))), h('div', { class: 'cs-msg' + (/venceu|ganhou/.test(msgFim) && /Você/.test(msgFim) ? ' ganhou' : '') }, msgFim || (fase ? fase : ''))),
        assento(me),
        h('div', { class: 'pk-acoes' }, ...bots),
        h('div', { class: 'pk-log' }, log.map((t) => h('div', {}, t))),
        h('details', { class: 'cs-regras' }, h('summary', {}, '📋 Ordem das mãos'), h('p', { class: 'dica' }, [...NOMES_CAT].reverse().join(' › '))));
    }

    let aposta = 0, minRaise = bb;
    const vivos = () => J.filter((j) => !j.fold);
    const aptos = () => J.filter((j) => !j.fold && !j.allin);
    function paga(j, n) { n = Math.min(n, j.stack); j.stack -= n; j.apostaRonda += n; j.totalMao += n; if (j.stack === 0) j.allin = true; return n; }

    async function novaMao() {
      if (!ativo) return;
      // quem ficou sem fichas é substituído por um novo jogador na mesa
      J.forEach((j) => { if (!j.humano && j.stack <= 0) j.stack = Math.max(...J.map((x) => x.stack), bb * 20) > 0 ? cfg.buyIns[0] : 0; });
      deck = baralho(); mesa = []; msgFim = ''; mostrar = false; fase = 'Pré-flop';
      J.forEach((j) => { j.cartas = [deck.pop(), deck.pop()]; j.fold = false; j.allin = false; j.totalMao = 0; j.apostaRonda = 0; j.ultima = ''; j.agindo = false; });
      dealer = (dealer + 1) % J.length;
      const n = J.length, iSb = (dealer + 1) % n, iBb = (dealer + 2) % n;
      paga(J[iSb], sb); paga(J[iBb], bb);
      say(`${J[iSb].nome} paga o small blind (${sb}), ${J[iBb].nome} o big blind (${bb}).`);
      desenhar();
      await rodada(true, iBb);
      for (const [nome, qtd] of [['Flop', 3], ['Turn', 1], ['River', 1]]) {
        if (!ativo || vivos().length < 2) break;
        for (let i = 0; i < qtd; i++) mesa.push(deck.pop());
        fase = nome; J.forEach((j) => { j.apostaRonda = 0; if (!j.fold && !j.allin) j.ultima = ''; });
        desenhar(); await espera(500);
        await rodada(false, dealer);
      }
      if (ativo) await fim();
    }

    async function rodada(pre, ultimoIdx) {
      const n = J.length;
      aposta = pre ? bb : 0; minRaise = bb;
      let pend = new Set(aptos());
      let i = ultimoIdx + 1;
      while (pend.size && ativo) {
        if (vivos().length < 2) break;
        const j = J[i % n]; i++;
        if (!pend.has(j)) continue;
        const toCall = Math.max(0, aposta - j.apostaRonda);
        if (aptos().length <= 1 && toCall <= 0) break;
        j.agindo = true; desenhar();
        const a = j.humano ? await new Promise((res) => { acaoHumana = res; desenhar(); }) : await decidir(j, toCall);
        acaoHumana = null; j.agindo = false;
        if (!ativo) return;
        pend.delete(j);
        if (a.t === 'fold') { j.fold = true; j.ultima = 'desiste'; say(`${j.nome} desiste.`); }
        else if (a.t === 'call' || a.para <= aposta) { const pg = paga(j, toCall); j.ultima = toCall ? (j.allin ? 'all-in ' + pg : 'paga ' + pg) : 'passa'; say(`${j.nome} ${toCall ? (j.allin ? 'vai all-in com ' + pg : 'paga ' + pg) : 'passa'}.`); }
        else {
          const antes = aposta; paga(j, a.para - j.apostaRonda);
          if (j.apostaRonda > aposta) { minRaise = Math.max(minRaise, j.apostaRonda - antes); aposta = j.apostaRonda; pend = new Set(aptos().filter((x) => x !== j)); }
          j.ultima = (j.allin ? 'all-in ' : 'aumenta para ') + j.apostaRonda; say(`${j.nome} ${j.allin ? 'vai all-in com' : 'aumenta para'} ${j.apostaRonda}.`);
        }
        desenhar(); await espera(a.t === 'fold' && j.humano ? 100 : 350);
      }
    }

    function agir(a) { if (acaoHumana) acaoHumana(a); }

    async function decidir(j, toCall) {
      await espera(650 + Math.random() * 500);
      const est = ESTILOS[j.estilo];
      const f = forca(j, mesa) + (Math.random() - 0.5) * 0.18;
      const odds = toCall / (pot() + toCall || 1);
      const blefa = Math.random() < est.blefe;
      const alvoRaise = () => {
        const base = pot() * (0.4 + Math.random() * 0.6);
        return Math.min(j.stack + j.apostaRonda, Math.max(aposta + minRaise, Math.round(aposta + base)));
      };
      if (toCall <= 0) {
        if ((f > 0.62 + est.folga && Math.random() < 0.65 * est.agr) || blefa) return { t: 'raise', para: alvoRaise() };
        return { t: 'call' };
      }
      if (f > 0.8 + est.folga && Math.random() < 0.6 * est.agr && j.stack > toCall) return { t: 'raise', para: alvoRaise() };
      if (blefa && toCall < pot() * 0.7 && j.stack > toCall) return { t: 'raise', para: alvoRaise() };
      if (f + est.folga * -1 > odds + 0.12 || (toCall <= bb && f > 0.3 + est.folga)) return { t: 'call' };
      return { t: 'fold' };
    }

    async function fim() {
      fase = 'fim'; J.forEach((j) => (j.agindo = false));
      const vv = vivos();
      const ganhos = new Map(J.map((j) => [j, 0]));
      let txt;
      if (vv.length === 1) {
        ganhos.set(vv[0], pot()); txt = `${vv[0].nome} ganhou ${pot()} fichas (todos desistiram).`;
      } else {
        mostrar = true;
        const placar = new Map(vv.map((j) => [j, melhor([...j.cartas, ...mesa])]));
        const niveis = [...new Set(J.filter((j) => j.totalMao > 0).map((j) => j.totalMao))].sort((a, b) => a - b);
        let ant = 0; const vencedores = new Set();
        for (const nv of niveis) {
          const parte = J.reduce((s, j) => s + Math.max(0, Math.min(j.totalMao, nv) - ant), 0);
          const elegiveis = vv.filter((j) => j.totalMao >= nv);
          ant = nv;
          if (!elegiveis.length || !parte) continue;
          const top = Math.max(...elegiveis.map((j) => placar.get(j)));
          const ws = elegiveis.filter((j) => placar.get(j) === top);
          const cada = Math.floor(parte / ws.length);
          ws.forEach((w, k) => { ganhos.set(w, ganhos.get(w) + cada + (k === 0 ? parte - cada * ws.length : 0)); vencedores.add(w); });
        }
        txt = [...vencedores].map((w) => `${w.nome} venceu com ${NOMES_CAT[catDe(placar.get(w))]} (+${ganhos.get(w)})`).join(' · ');
        vv.forEach((j) => say(`${j.nome} mostra ${NOMES_CAT[catDe(placar.get(j))]}.`));
      }
      J.forEach((j) => (j.stack += ganhos.get(j)));
      msgFim = txt;
      cfg.aoMao({ apostado: me.totalMao, ganho: ganhos.get(me) });
      desenhar();
    }

    function levantar() { ativo = false; if (sentado && me.stack > 0) { cfg.devolver(me.stack); me.stack = 0; } sentado = false; }

    RPG.poker._dbg = () => ({ J: J.map((j) => ({ nome: j.nome, stack: j.stack, tot: j.totalMao, fold: !!j.fold })), pot: pot(), fase, msgFim });
    escolha();
    return RPG.modal({ titulo: cfg.titulo || '♠ Poker', corpo, classe: 'cassino-modal poker-modal', botoes: [{ texto: 'Levantar da mesa', tipo: 'primario' }], aoFechar: () => { const eraAtivo = ativo; levantar(); if (eraAtivo) cfg.aoFechar && cfg.aoFechar(); else cfg.aoFechar && cfg.aoFechar(); } });
  }
  RPG.poker = { abrir, _teste: { eval5, melhor, catDe, baralho } };
})();
