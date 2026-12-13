// Cassino: fichas (compra e troca por ouro, prêmios) e caça-níqueis com chances honestas (o retorno é calculado e mostrado).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const norm = (x) => RPG.norm ? RPG.norm(x) : String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const h = (t, p, ...k) => RPG.h(t, p, ...k.filter((x) => x != null && x !== false));
  const camp = () => RPG.getCamp();
  const hoje = () => (camp().relogio && camp().relogio.dia) || 1;
  // dados do cassino na campanha. Dívida: juros de 10% ao dia. Vício: sobe a cada jogada e cai 8 por dia.
  const db = () => {
    const c = camp(); const d = (c.cassino = c.cassino || {});
    d.fichas = Math.max(0, Math.floor(Number(d.fichas) || 0)); d.ganho = d.ganho || 0; d.perdido = d.perdido || 0;
    const dv = (d.divida = d.divida || { n: 0, dia: hoje() }), vc = (d.vicio = d.vicio || { n: 0, dia: hoje() });
    const dias = hoje() - dv.dia;
    if (dias > 0) { if (dv.n > 0) dv.n = Math.min(99999, Math.ceil(dv.n * Math.pow(1.1, dias))); dv.dia = hoje(); }
    const dv2 = hoje() - vc.dia;
    if (dv2 > 0) { vc.n = Math.max(0, vc.n - 8 * dv2); vc.dia = hoje(); }
    return d;
  };
  const NIVEIS_VICIO = [[20, 'Tranquilo'], [50, 'Animado'], [80, 'Empolgado demais'], [101, 'Viciado']];
  const nivelVicio = (n) => NIVEIS_VICIO.find((x) => n < x[0])[1];
  // chamada a cada rodada de qualquer jogo
  const esquenta = (nome) => {
    const v = db().vicio; const antes = v.n;
    v.n = Math.min(100, v.n + 2);
    if (antes < 80 && v.n >= 80 && RPG.diario) RPG.diario.registrar(`🎲 O grupo não consegue parar de jogar em ${nome || 'cassino'} (vício alto).`);
  };
  const faceDado = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  const salva = () => RPG.aoMudarRelogio && RPG.aoMudarRelogio();

  // símbolos: [figura, peso, pagamento de 3 iguais (x aposta)]; duas cerejas devolvem a aposta
  const SIMB = [['🍒', 8, 5], ['🍋', 7, 11], ['🔔', 5, 22], ['⭐', 3, 65], ['7', 2, 200], ['💎', 1, 600]];
  const TOTAL = SIMB.reduce((a, s) => a + s[1], 0);
  const sorteia = () => { let r = Math.random() * TOTAL; for (let i = 0; i < SIMB.length; i++) { if ((r -= SIMB[i][1]) < 0) return i; } return 0; };
  const pagamento = (r) => (r[0] === r[1] && r[1] === r[2] ? SIMB[r[0]][2] : r.filter((x) => x === 0).length === 2 ? 1 : 0);
  // retorno teórico exato: soma de (probabilidade × pagamento) em todas as 216 combinações
  const RTP = (() => { let t = 0; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) t += ((SIMB[a][1] * SIMB[b][1] * SIMB[c][1]) / TOTAL ** 3) * pagamento([a, b, c]); return t; })();
  const pct = (x) => (x * 100).toFixed(x < 0.01 ? 3 : 1).replace('.', ',') + '%';
  const chance3 = (i) => (SIMB[i][1] / TOTAL) ** 3;
  const chance2c = 3 * (SIMB[0][1] / TOTAL) ** 2 * (1 - SIMB[0][1] / TOTAL);

  // roleta europeia (0 a 36): retorno honesto de 36/37 = 97,3%
  const VERM = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const corNum = (n) => (n === 0 ? 'zero' : VERM.has(n) ? 'verm' : 'preto');
  const EXT = [
    ['verm', 'Vermelho', 2, (n) => VERM.has(n)], ['preto', 'Preto', 2, (n) => n > 0 && !VERM.has(n)],
    ['par', 'Par', 2, (n) => n > 0 && n % 2 === 0], ['impar', 'Ímpar', 2, (n) => n % 2 === 1],
    ['baixo', '1–18', 2, (n) => n >= 1 && n <= 18], ['alto', '19–36', 2, (n) => n >= 19],
    ['d1', '1ª dúzia (1–12)', 3, (n) => n >= 1 && n <= 12], ['d2', '2ª dúzia (13–24)', 3, (n) => n >= 13 && n <= 24], ['d3', '3ª dúzia (25–36)', 3, (n) => n >= 25]];
  // dados: 2d6. Chance exata de cada aposta × pagamento = retorno
  const DADOS = [
    ['baixo', 'Baixo (2 a 6)', 15 / 36, 2.3, ([a, b]) => a + b <= 6], ['sete', 'Sete', 6 / 36, 5.7, ([a, b]) => a + b === 7],
    ['alto', 'Alto (8 a 12)', 15 / 36, 2.3, ([a, b]) => a + b >= 8], ['dobra', 'Dobrada (dois iguais)', 6 / 36, 5.7, ([a, b]) => a === b]];
  const NOMES_EXTRA = ['Marujo Zé', 'Velha Mirta', 'Capitão Dorn', 'Kessa, a anã', 'Mercador Bruno', 'O jovem Lio', 'Madame Vee', 'Sombra'];

  function abrir(ponto, voltar) {
    document.querySelectorAll('.cas').forEach((x) => x.remove());
    const D = RPG.diario, L = RPG.local;
    let tela = 'menu', fechado = false;
    const ficha = () => D.ativa();
    const compra = Number(ponto.fichaCompra) > 0 ? Number(ponto.fichaCompra) : 1;
    const resgate = Number(ponto.fichaResgate) > 0 ? Number(ponto.fichaResgate) : 1;
    const moeda = () => RPG.moeda().s;
    const limite = () => (ponto.fiadoMax != null ? Number(ponto.fiadoMax) : 100);
    const bloqueado = () => limite() > 0 && db().divida.n > limite();
    const vipFalta = () => Math.max(0, (Number(ponto.vipApostado) || 0) - db().perdido);
    const vipIds = () => (ponto.vip || []).filter((id) => RPG.wiki.achaEntrada(id));
    const vips = () => vipIds().map((id) => RPG.wiki.achaEntrada(id));
    const salao = () => {
      const vi = new Set(vipIds());
      const lista = L.pessoasAqui({ id: ponto.id, pontos: [] }).filter((x) => !vi.has(x.p.id));
      const dono = ponto.proprietarioRef ? RPG.wiki.achaEntrada(ponto.proprietarioRef) : null;
      if (dono && !vi.has(dono.id) && !lista.some((x) => x.p.id === dono.id)) lista.unshift({ p: dono, motivo: 'Dono' });
      return lista;
    };

    const raiz = h('div', { class: 'cas', role: 'dialog', 'aria-modal': 'true', 'aria-label': ponto.nome || 'Cassino' });
    const sair = (depois) => {
      if (fechado) return;
      fechado = true;
      document.removeEventListener('keydown', tecla, true);
      raiz.classList.remove('on');
      setTimeout(() => raiz.remove(), 220);
      if (depois) depois();
    };
    // Esc: se estiver numa sala, volta ao menu; senão sai do cassino. Com uma janela (jogo, conversa) aberta, o Esc é dela.
    const tecla = (e) => {
      if (e.key !== 'Escape' || document.querySelector('.modal-fundo')) return;
      e.stopPropagation();
      if (tela !== 'menu') { tela = 'menu'; desenhar(); } else sair(voltar);
    };
    document.addEventListener('keydown', tecla, true);

    const saldoEl = h('div', { class: 'cas-saldo' });
    const atualizaSaldo = () => {
      const f = ficha();
      const dd = db();
      saldoEl.replaceChildren(...[h('span', { class: 'bn-chip' }, '🎟 Fichas: ', h('b', {}, String(dd.fichas))), h('span', { class: 'bn-chip' }, moeda() + ' ' + (f ? f.nome : '') + ': ', h('b', {}, String(f ? f.ouro || 0 : 0))),
        dd.divida.n > 0 ? h('span', { class: 'bn-chip cas-divida', title: 'Juros de 10% ao dia' }, '💳 Dívida: ', h('b', {}, dd.divida.n + ' fichas')) : null,
        dd.vicio.n >= 20 ? h('span', { class: 'bn-chip cas-vicio', title: 'Sobe a cada jogada e cai 8 por dia' }, '🎲 ' + nivelVicio(dd.vicio.n) + ' (' + dd.vicio.n + ')') : null].filter(Boolean));
    };
    const topo = h('header', { class: 'cas-topo' },
      h('div', {}, h('h1', { class: 'cas-titulo' }, ponto.nome || 'Cassino'), saldoEl),
      h('button', { type: 'button', class: 'btn cid-fechar', onClick: () => (tela !== 'menu' ? ((tela = 'menu'), desenhar()) : sair(voltar)) }, '‹ Voltar (Esc)'));
    const palco = h('main', { class: 'cas-palco' });
    raiz.append(h('div', { class: 'cas-fundo' }, ponto.imagem ? h('img', { src: ponto.imagem, alt: '' }) : null), topo, palco);

    const cartaoPessoa = (p, motivo) => h('button', { type: 'button', class: 'cas-pessoa', onClick: () => L.conversa(p, () => {}) },
      p.imagem ? h('img', { src: p.imagem, alt: '' }) : h('span', { class: 'cas-pessoa-v' }, '👤'),
      h('span', { class: 'cas-pessoa-n' }, h('strong', {}, p.nome || 'Sem nome'), h('small', {}, [motivo, p.profissao].filter(Boolean).join(' · ')), h('span', { class: 'rel-chip rel-' + norm(p.relacao || 'Desconhecido') }, p.relacao || 'Desconhecido'),
        L.missoesDoNpc(p).length ? h('span', { class: 'cas-badge' }, '📜 ' + L.missoesDoNpc(p).length + (L.missoesDoNpc(p).length === 1 ? ' missão' : ' missões')) : null));

    function menu() {
      const nv = vips().length, ns = salao().length;
      const op = (k, ic, nome, sub) => h('button', { type: 'button', class: 'cas-op', onClick: () => { tela = k; desenhar(); } }, h('span', { class: 'cas-op-ic' }, ic), h('strong', {}, nome), h('small', {}, sub));
      return h('div', { class: 'cas-menu' },
        op('jogar', '🎰', 'Jogar', bloqueado() ? 'Crédito cortado: quite a dívida' : 'Caça-níqueis, roleta, dados, poker, blackjack, sinuca' + (Number(ponto.torneioEntrada) > 0 ? ' e torneio' : '')),
        op('caixa', '🎟', 'Caixa', 'Comprar e trocar fichas, resgatar prêmios'),
        op('vip', vipFalta() ? '🔒' : '🥂', 'Sala VIP', vipFalta() ? `Aposte mais ${vipFalta()} fichas para entrar` : nv ? `${nv} figura${nv > 1 ? 's' : ''} importante${nv > 1 ? 's' : ''}` : 'Reservada'),
        op('salao', '🍸', 'Salão', ns ? `${ns} frequentador${ns > 1 ? 'es' : ''} agora` : 'Ninguém por aqui agora'));
    }

    function jogar() {
      if (bloqueado()) return h('div', { class: 'cas-jogos' }, h('p', { class: 'dica cas-nota cas-aviso' }, `O cassino cortou seu crédito: sua dívida (${db().divida.n} fichas) passou do limite de ${limite()}. Pague no Caixa para voltar a jogar.`));
      const jg = (ic, nome, sub, fn) => h('button', { type: 'button', class: 'cas-jogo', onClick: fn }, h('span', { class: 'cas-jogo-ic' }, ic), h('strong', {}, nome), h('small', {}, sub));
      const rtpDado = Math.min(...DADOS.map((x) => x[2] * x[3]));
      const ent = Number(ponto.torneioEntrada) || 0;
      return h('div', { class: 'cas-jogos' },
        jg('🎰', 'Caça-níqueis', `3 rolos · apostas de 1 a 50 fichas · retorno ${pct(RTP)}`, janelaSlot),
        jg('🎡', 'Roleta', `0 a 36 · cor, par/ímpar, dúzias ou número · retorno ${pct(36 / 37)}`, janelaRoleta),
        jg('🎲', 'Dados', `2 dados · baixo, sete, alto ou dobrada · retorno de ${pct(rtpDado)} a ${pct(Math.max(...DADOS.map((x) => x[2] * x[3])))}`, janelaDados),
        jg('🎱', 'Sinuca', 'Bola 8 contra um NPC · habilidade pura · o vencedor leva o dobro da aposta', mesaSinuca),
        jg('🃏', 'Blackjack', 'Contra a banca · 6 baralhos · blackjack paga 3 para 2 · a banca para no 17', janelaBlackjack),
        jg('♠', 'Poker', `Texas Hold'em contra 3 NPCs · blinds ${Math.max(1, Math.floor(pokerBlind() / 2))}/${pokerBlind()} · sem comissão da casa`, mesaPoker),
        ent ? jg('🏆', 'Torneio de Dados', `8 jogadores, 3 rodadas · inscrição ${ent} fichas · 1 por dia · ${db().torneioDia === hoje() ? 'já aconteceu hoje' : 'aberto'}`, torneio) : null);
    }

    function mesaSinuca() {
      const d = db();
      const nomes = salao().map((x) => x.p.nome).filter(Boolean);
      RPG.sinuca.abrir({
        titulo: '🎱 Sinuca — ' + (ponto.nome || 'Cassino'), nomeNpc: nomes[0] || NOMES_EXTRA[Math.floor(Math.random() * NOMES_EXTRA.length)], apostas: [0, 10, 25, 50, 100],
        saldo: () => d.fichas, tirar: (n) => { d.fichas -= n; salva(); atualizaSaldo(); }, premiar: (n) => { d.fichas += n; salva(); atualizaSaldo(); },
        aoJogo: ({ apostado, ganho }) => { d.perdido += apostado; d.ganho += ganho; esquenta(ponto.nome); salva(); atualizaSaldo(); },
        aoFechar: () => { atualizaSaldo(); if (!fechado) desenhar(); },
      });
    }
    // ---------- blackjack: 6 baralhos, a banca para em qualquer 17, blackjack paga 3:2, dobrar vale em qualquer mão de 2 cartas, sem dividir pares ----------
    function janelaBlackjack() {
      const d = db();
      const NAI = ['♠', '♥', '♦', '♣'], ROT = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
      let sapato = [], aposta = 5, mao = null, msg = '', sessao = 0;
      const embaralha = () => { sapato = []; for (let k = 0; k < 6; k++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) sapato.push({ r, s }); for (let i = sapato.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sapato[i], sapato[j]] = [sapato[j], sapato[i]]; } };
      const tira = () => { if (sapato.length < 78) embaralha(); return sapato.pop(); };
      const val = (c) => Math.min(10, c.r);
      const soma = (cs) => { let t = cs.reduce((a, c) => a + val(c), 0); const as = cs.some((c) => c.r === 1); return as && t + 10 <= 21 ? [t + 10, true] : [t, false]; };
      const corpo = h('div', { class: 'cs bj' });
      const carta = (c, oculta) => oculta ? h('span', { class: 'pk-carta verso' }, '?') : h('span', { class: 'pk-carta' + (c.s === 1 || c.s === 2 ? ' verm' : '') }, (ROT[c.r] || c.r) + NAI[c.s]);
      const fimMao = (resultado, stake) => {
        // resultado: 'bj' | 'ganha' | 'empata' | 'perde'
        const pg = { bj: Math.floor(stake * 2.5), ganha: stake * 2, empata: stake, perde: 0 }[resultado];
        if (pg) { d.fichas += pg; d.ganho += pg; }
        sessao += pg - stake;
        msg = { bj: `🎉 Blackjack! Você ganhou ${pg - stake} fichas.`, ganha: `🎉 Você ganhou ${pg - stake} fichas.`, empata: 'Empate: sua aposta volta.', perde: 'A banca venceu.' }[resultado];
        mao.fim = true; salva(); atualizaSaldo(); desenharBj();
      };
      const banca = () => { mao.revela = true; while (soma(mao.d)[0] < 17) mao.d.push(tira()); const [p] = soma(mao.j), [b] = soma(mao.d); fimMao(b > 21 || p > b ? 'ganha' : p === b ? 'empata' : 'perde', mao.stake); };
      const dar = () => {
        if (d.fichas < aposta) return;
        d.fichas -= aposta; d.perdido += aposta; esquenta(ponto.nome); msg = '';
        mao = { j: [tira(), tira()], d: [tira(), tira()], stake: aposta, revela: false, fim: false, dobrou: false };
        const pj = soma(mao.j)[0], pb = soma(mao.d)[0];
        if (pj === 21 || pb === 21) { mao.revela = true; return fimMao(pj === 21 && pb === 21 ? 'empata' : pj === 21 ? 'bj' : 'perde', mao.stake); }
        salva(); atualizaSaldo(); desenharBj();
      };
      const pedir = () => { mao.j.push(tira()); const [p] = soma(mao.j); if (p > 21) { mao.revela = true; return fimMao('perde', mao.stake); } if (p === 21) return banca(); desenharBj(); };
      const dobrar = () => { if (d.fichas < mao.stake) return; d.fichas -= mao.stake; d.perdido += mao.stake; mao.stake *= 2; mao.dobrou = true; mao.j.push(tira()); const [p] = soma(mao.j); if (p > 21) { mao.revela = true; return fimMao('perde', mao.stake); } banca(); };
      function desenharBj() {
        const emJogo = mao && !mao.fim;
        const [pj] = mao ? soma(mao.j) : [0], [pb] = mao && mao.revela ? soma(mao.d) : [0];
        corpo.replaceChildren(
          h('div', { class: 'cs-topo' }, h('span', { class: 'cs-saldo' }, '🎟 Fichas: ', h('b', {}, String(d.fichas)))),
          mao ? h('div', { class: 'pk-mesa' },
            h('small', {}, 'Banca' + (mao.revela ? ` (${pb})` : '')), h('div', { class: 'pk-cartas' }, mao.d.map((c, i) => carta(c, !mao.revela && i === 1))),
            h('small', {}, `Você (${pj})` + (soma(mao.j)[1] ? ' — com Ás valendo 11' : '')), h('div', { class: 'pk-cartas' }, mao.j.map((c) => carta(c)))) : h('div', { class: 'pk-mesa' }, h('p', {}, 'Faça sua aposta e dê as cartas.')),
          h('div', { class: 'cs-msg' + (msg.startsWith('🎉') ? ' ganhou' : '') }, msg || (emJogo ? 'Pedir carta, parar ou dobrar?' : '')),
          emJogo ? h('div', { class: 'pk-acoes' }, h('button', { type: 'button', class: 'btn primario', onClick: pedir }, 'Pedir carta'), h('button', { type: 'button', class: 'btn', onClick: banca }, 'Parar'), h('button', { type: 'button', class: 'btn', disabled: mao.j.length !== 2 || d.fichas < mao.stake, onClick: dobrar }, `Dobrar (+${mao.stake})`))
            : h('div', {}, h('div', { class: 'cs-apostas' }, h('span', {}, 'Aposta:'), [1, 5, 10, 25, 50].map((n) => h('button', { type: 'button', class: 'btn pequeno cs-ap' + (aposta === n ? ' primario' : ''), onClick: () => { aposta = n; desenharBj(); } }, String(n)))),
              h('button', { type: 'button', class: 'btn primario cs-girar', disabled: d.fichas < aposta, onClick: dar }, d.fichas < aposta ? 'Fichas insuficientes (vá ao Caixa)' : `Dar cartas (${aposta} fichas)`)),
          sessao ? h('p', { class: 'dica' }, `Nesta visita: ${sessao > 0 ? '+' : ''}${sessao} fichas.`) : null,
          h('details', { class: 'cs-regras' }, h('summary', {}, '📋 Regras e pagamentos'),
            h('p', { class: 'dica' }, 'Seis baralhos de verdade, embaralhados quando restam menos de 78 cartas. Sem truque: a banca segue uma regra fixa (pede até 17 e para em qualquer 17) e não vê suas cartas além do que está na mesa.'),
            h('table', { class: 'cs-tab' }, h('tbody', {}, ...[['Vitória', '×2 (aposta + lucro igual)'], ['Blackjack (21 com 2 cartas)', '×2,5 (paga 3 para 2)'], ['Empate', 'aposta devolvida'], ['Dobrar', 'só com 2 cartas: dobra a aposta, 1 carta e para'], ['Não há', 'dividir pares, seguro ou desistência']].map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b))))),
            h('p', { class: 'dica' }, 'Quem joga com a estratégia certa perde pouco a longo prazo; quem joga no palpite perde mais. Sem dividir pares, a margem da casa é um pouco maior que no blackjack de cassino real.')));
      }
      embaralha(); desenharBj();
      abreJogo('🃏 Blackjack', corpo);
    }
    const pokerBlind = () => (Number(ponto.pokerBlind) >= 2 ? Math.round(Number(ponto.pokerBlind)) : 5);
    function mesaPoker() {
      const d = db(), bbv = pokerBlind();
      const nomes = [...new Set([...salao().map((x) => x.p.nome).filter(Boolean), ...NOMES_EXTRA])].slice(0, 3);
      RPG.poker.abrir({
        titulo: '♠ Poker — ' + (ponto.nome || 'Cassino'), nomes, bb: bbv, buyIns: [bbv * 20, bbv * 50],
        saldo: () => d.fichas, tirar: (n) => { d.fichas -= n; salva(); atualizaSaldo(); }, devolver: (n) => { d.fichas += n; salva(); atualizaSaldo(); },
        aoMao: ({ apostado, ganho }) => { d.perdido += apostado; d.ganho += ganho; esquenta(ponto.nome); salva(); atualizaSaldo(); },
        aoFechar: () => { atualizaSaldo(); if (!fechado) desenhar(); },
      });
    }
    const abreJogo = (titulo, corpo) => RPG.modal({ titulo, corpo, classe: 'cassino-modal', botoes: [{ texto: 'Sair do jogo', tipo: 'primario' }], aoFechar: () => { atualizaSaldo(); if (!fechado) desenhar(); } });

    // ---------- roleta ----------
    function janelaRoleta() {
      const d = db();
      let fichaSel = 5, apostas = {}, girando = false, msg = '', hist = [], numero = null;
      const corpo = h('div', { class: 'cs rl' });
      const total = () => Object.values(apostas).reduce((a, b) => a + b, 0);
      const poe = (k) => { if (girando) return; if (d.fichas - total() < fichaSel) return RPG.toast('Fichas insuficientes.'); apostas[k] = (apostas[k] || 0) + fichaSel; desenharRl(); };
      const chip = (k) => (apostas[k] ? h('i', { class: 'rl-chip' }, String(apostas[k])) : null);
      function desenharRl() {
        const colunas = [];
        for (const linha of [[3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36], [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35], [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34]])
          colunas.push(h('div', { class: 'rl-linha' }, linha.map((n) => h('button', { type: 'button', class: 'rl-n rl-' + corNum(n), disabled: girando, 'aria-label': 'Número ' + n, onClick: () => poe('n' + n) }, String(n), chip('n' + n)))));
        corpo.replaceChildren(
          h('div', { class: 'cs-topo' }, h('span', { class: 'cs-saldo' }, '🎟 Fichas: ', h('b', {}, String(d.fichas - total()))), h('span', { class: 'dica' }, `apostado: ${total()}`)),
          h('div', { class: 'rl-roda rl-' + (numero == null ? 'zero' : corNum(numero)) }, numero == null ? '—' : String(numero)),
          h('div', { class: 'cs-msg' + (msg.startsWith('🎉') ? ' ganhou' : '') }, msg || 'Escolha a ficha, clique nas casas e gire.'),
          h('div', { class: 'rl-hist' }, hist.map((n) => h('span', { class: 'rl-h rl-' + corNum(n) }, String(n)))),
          h('div', { class: 'cs-apostas' }, h('span', {}, 'Ficha:'), [1, 5, 10, 25, 50].map((n) => h('button', { type: 'button', class: 'btn pequeno cs-ap' + (fichaSel === n ? ' primario' : ''), onClick: () => { fichaSel = n; desenharRl(); } }, String(n)))),
          h('button', { type: 'button', class: 'rl-n rl-zero rl-zeroB', disabled: girando, onClick: () => poe('n0') }, '0', chip('n0')),
          h('div', { class: 'rl-mesa' }, colunas),
          h('div', { class: 'rl-ext' }, EXT.map((x) => h('button', { type: 'button', class: 'btn pequeno rl-e', disabled: girando, onClick: () => poe(x[0]) }, x[1] + ' ×' + x[2], chip(x[0])))),
          h('div', { class: 'cs-lote' },
            h('button', { type: 'button', class: 'btn pequeno', disabled: girando || !total(), onClick: () => { apostas = {}; desenharRl(); } }, 'Limpar apostas'),
            h('button', { type: 'button', class: 'btn primario cs-girar', disabled: girando || !total(), onClick: girar }, total() ? `Girar (${total()} fichas)` : 'Faça uma aposta')),
          h('details', { class: 'cs-regras' }, h('summary', {}, `📋 Pagamentos e chances (retorno ${pct(36 / 37)})`),
            h('p', { class: 'dica' }, 'Roleta europeia, 37 casas (0 a 36), todas com a mesma chance. A única vantagem da casa é o zero: ele perde todas as apostas de cor, par/ímpar, metade e dúzia.'),
            h('table', { class: 'cs-tab' }, h('tbody', {}, h('tr', {}, h('td', {}, 'Um número'), h('td', {}, '×36'), h('td', {}, 'chance ' + pct(1 / 37))),
              ...EXT.map((x) => h('tr', {}, h('td', {}, x[1]), h('td', {}, '×' + x[2]), h('td', {}, 'chance ' + pct(Array.from({ length: 37 }, (_, n) => n).filter(x[3]).length / 37))))))));
      }
      function girar() {
        const t = total(); if (girando || !t || d.fichas < t) return;
        d.fichas -= t; d.perdido += t; esquenta(ponto.nome);
        const r = Math.floor(Math.random() * 37);
        let ganho = 0;
        for (const [k, v] of Object.entries(apostas)) ganho += k[0] === 'n' && /^n\d+$/.test(k) ? (Number(k.slice(1)) === r ? v * 36 : 0) : (EXT.find((x) => x[0] === k)[3](r) ? v * EXT.find((x) => x[0] === k)[2] : 0);
        girando = true; msg = '';
        const fim = () => {
          numero = r; hist = [r, ...hist].slice(0, 12); girando = false;
          if (ganho) { d.fichas += ganho; d.ganho += ganho; }
          msg = ganho ? (ganho > t ? `🎉 Saiu ${r}! Você ganhou ${ganho} fichas (lucro de ${ganho - t}).` : `Saiu ${r}. Você recebeu ${ganho} fichas de volta.`) : `Saiu ${r}. Nada desta vez.`;
          if (d.fichas < total()) apostas = {};
          salva(); atualizaSaldo(); desenharRl();
        };
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return fim();
        desenharRl();
        const roda = corpo.querySelector('.rl-roda');
        const iv = setInterval(() => { const x = Math.floor(Math.random() * 37); roda.textContent = String(x); roda.className = 'rl-roda rl-' + corNum(x); }, 70);
        setTimeout(() => { clearInterval(iv); fim(); }, 1400);
      }
      desenharRl();
      abreJogo('🎡 Roleta', corpo);
    }

    // ---------- dados (2d6) ----------
    function janelaDados() {
      const d = db();
      let aposta = 5, opc = 'baixo', rolando = false, msg = '', faces = [1, 1];
      const corpo = h('div', { class: 'cs dd' });
      function desenharDd() {
        corpo.replaceChildren(
          h('div', { class: 'cs-topo' }, h('span', { class: 'cs-saldo' }, '🎟 Fichas: ', h('b', {}, String(d.fichas)))),
          h('div', { class: 'cs-rolos dd-dados' }, faces.map((f) => h('div', { class: 'cs-rolo dd-face' }, faceDado[f - 1]))),
          h('div', { class: 'cs-msg' + (msg.startsWith('🎉') ? ' ganhou' : '') }, msg || 'Escolha uma aposta e role os dados.'),
          h('div', { class: 'dd-opcoes' }, DADOS.map((x) => h('button', { type: 'button', class: 'btn cs-ap' + (opc === x[0] ? ' primario' : ''), disabled: rolando, onClick: () => { opc = x[0]; desenharDd(); } }, h('strong', {}, x[1]), h('small', {}, `×${String(x[3]).replace('.', ',')} · chance ${pct(x[2])}`)))),
          h('div', { class: 'cs-apostas' }, h('span', {}, 'Aposta:'), [1, 5, 10, 25, 50].map((n) => h('button', { type: 'button', class: 'btn pequeno cs-ap' + (aposta === n ? ' primario' : ''), disabled: rolando, onClick: () => { aposta = n; desenharDd(); } }, String(n)))),
          h('button', { type: 'button', class: 'btn primario cs-girar', disabled: rolando || d.fichas < aposta, onClick: rolar }, d.fichas < aposta ? 'Fichas insuficientes (vá ao Caixa)' : `Rolar (${aposta} fichas)`),
          h('details', { class: 'cs-regras' }, h('summary', {}, '📋 Chances e retorno de cada aposta'),
            h('p', { class: 'dica' }, 'Dois dados comuns, sem truque. O retorno é a chance multiplicada pelo pagamento: o que sobra é a margem da casa.'),
            h('table', { class: 'cs-tab' }, h('tbody', {}, ...DADOS.map((x) => h('tr', {}, h('td', {}, x[1]), h('td', {}, '×' + String(x[3]).replace('.', ',')), h('td', {}, 'chance ' + pct(x[2])), h('td', {}, 'retorno ' + pct(x[2] * x[3]))))))));
      }
      function rolar() {
        if (rolando || d.fichas < aposta) return;
        d.fichas -= aposta; d.perdido += aposta; esquenta(ponto.nome);
        const res = [d6(), d6()], x = DADOS.find((o) => o[0] === opc);
        const venceu = x[4](res), ganho = venceu ? Math.floor(aposta * x[3]) : 0;
        rolando = true; msg = '';
        const fim = () => {
          faces = res; rolando = false;
          if (ganho) { d.fichas += ganho; d.ganho += ganho; }
          msg = venceu ? `🎉 ${res[0]} + ${res[1]} = ${res[0] + res[1]}. Você ganhou ${ganho} fichas!` : `${res[0]} + ${res[1]} = ${res[0] + res[1]}. Perdeu.`;
          salva(); atualizaSaldo(); desenharDd();
        };
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return fim();
        desenharDd();
        const els = [...corpo.querySelectorAll('.dd-face')];
        const iv = setInterval(() => els.forEach((e) => { e.textContent = faceDado[d6() - 1]; e.classList.add('gira'); }), 80);
        setTimeout(() => { clearInterval(iv); fim(); }, 900);
      }
      desenharDd();
      abreJogo('🎲 Dados', corpo);
    }

    // ---------- torneio (8 jogadores, 3 rodadas, 1 por dia) ----------
    function torneio() {
      const d = db(), ent = Number(ponto.torneioEntrada) || 0, premio = Math.floor(ent * 8 * 0.9);
      if (d.torneioDia === hoje()) return RPG.toast('O torneio de hoje já aconteceu. Volte amanhã.');
      RPG.modal({
        titulo: '🏆 Torneio de Dados', classe: 'cassino-modal',
        corpo: h('div', { class: 'cs' }, h('p', {}, `Oito jogadores, três rodadas. Em cada duelo, os dois rolam 2d6 e o maior total vence (empate: rola de novo). Quem vencer as três rodadas leva o prêmio de ${premio} fichas.`),
          h('p', { class: 'dica' }, `Chance de ganhar: 1 em 8 (12,5%). Inscrição ${ent} fichas; prêmio ${premio}; retorno de 90%. Você tem ${d.fichas} fichas.`)),
        botoes: [{ texto: 'Cancelar' }, { texto: `Inscrever-se (${ent} fichas)`, tipo: 'primario', onClick: () => { if (d.fichas < ent) return RPG.toast('Fichas insuficientes.'); roda(); } }],
      });
      function roda() {
        d.fichas -= ent; d.perdido += ent; d.torneioDia = hoje(); esquenta(ponto.nome);
        const nomes = salao().map((x) => x.p.nome).filter(Boolean);
        const todos = [...new Set([...nomes, ...NOMES_EXTRA])].slice(0, 7).sort(() => Math.random() - 0.5);
        const linhas = []; let vivo = true;
        for (let r = 1; r <= 3 && vivo; r++) {
          const rival = todos[r - 1]; let a, b;
          do { a = d6() + d6(); b = d6() + d6(); } while (a === b);
          vivo = a > b;
          linhas.push(`Rodada ${r}: você (${a}) × ${rival} (${b}) — ${vivo ? 'venceu' : 'perdeu'}.`);
        }
        const ganho = vivo ? premio : 0;
        if (ganho) { d.fichas += ganho; d.ganho += ganho; }
        if (RPG.diario) RPG.diario.registrar(`🏆 Torneio de Dados em ${ponto.nome || 'cassino'}: ${vivo ? `campeão (+${ganho} fichas)` : 'eliminado'}.`);
        salva(); atualizaSaldo();
        RPG.modal({ titulo: vivo ? '🏆 Campeão!' : 'Eliminado', classe: 'cassino-modal', corpo: h('div', { class: 'cs' }, ...linhas.map((t) => h('p', {}, t)), h('p', { class: vivo ? 'cs-msg ganhou' : 'dica' }, vivo ? `🎉 Você levou ${ganho} fichas!` : 'Não foi desta vez. O torneio volta amanhã.')), botoes: [{ texto: 'Fechar', tipo: 'primario' }], aoFechar: () => { atualizaSaldo(); if (!fechado) desenhar(); } });
      }
    }

    // ---------- janela do jogo: caça-níqueis ----------
    function janelaSlot() {
      let aposta = 5, girando = false, msg = '', roda = [0, 1, 2], sessao = 0;
      const d = db();
      const corpo = h('div', { class: 'cs' });
      const salvaTudo = () => { salva(); atualizaSaldo(); };
      function desenharSlot() {
        const rolos = h('div', { class: 'cs-rolos' }, roda.map((i) => h('div', { class: 'cs-rolo' }, SIMB[i][0])));
        const apostas = [1, 5, 10, 25, 50];
        const btnGirar = h('button', { type: 'button', class: 'btn primario cs-girar', disabled: girando || d.fichas < aposta, onClick: girar }, d.fichas < aposta ? 'Fichas insuficientes (vá ao Caixa)' : `Girar (${aposta} ficha${aposta > 1 ? 's' : ''})`);
        corpo.replaceChildren(
          h('div', { class: 'cs-topo' }, h('span', { class: 'cs-saldo' }, '🎟 Fichas: ', h('b', {}, String(d.fichas)))),
          rolos,
          h('div', { class: 'cs-msg' + (msg.startsWith('🎉') ? ' ganhou' : '') }, msg || 'Escolha a aposta e gire.'),
          h('div', { class: 'cs-apostas' }, h('span', {}, 'Aposta:'), apostas.map((n) => h('button', { type: 'button', class: 'btn pequeno cs-ap' + (aposta === n ? ' primario' : ''), disabled: girando, onClick: () => { aposta = n; desenharSlot(); } }, String(n)))),
          btnGirar,
          sessao ? h('p', { class: 'dica' }, `Nesta visita: ${sessao > 0 ? '+' : ''}${sessao} fichas.`) : null,
          h('details', { class: 'cs-regras' }, h('summary', {}, `📋 Tabela de prêmios e chances (retorno teórico ${pct(RTP)})`),
            h('p', { class: 'dica' }, 'Sem truques: cada rolo sorteia sozinho, nas chances abaixo. Em média, a cada 100 fichas apostadas voltam ' + (RTP * 100).toFixed(1).replace('.', ',') + '; a casa fica com a diferença.'),
            h('table', { class: 'cs-tab' }, h('tbody', {},
              ...SIMB.map((s, i) => h('tr', {}, h('td', {}, s[0] + ' ' + s[0] + ' ' + s[0]), h('td', {}, '×' + s[2]), h('td', {}, 'chance ' + pct(chance3(i))))),
              h('tr', {}, h('td', {}, '🍒 🍒 (e outro)'), h('td', {}, '×1'), h('td', {}, 'chance ' + pct(chance2c)))))));
      }
      function girar() {
        if (girando || d.fichas < aposta) return;
        d.fichas -= aposta; d.perdido += aposta; sessao -= aposta; esquenta(ponto.nome);
        const res = [sorteia(), sorteia(), sorteia()];
        const mult = pagamento(res);
        girando = true; msg = '';
        const fim = () => {
          roda = res; girando = false;
          const ganho = mult * aposta;
          if (ganho) { d.fichas += ganho; d.ganho += ganho; sessao += ganho; }
          msg = ganho ? (mult > 1 ? `🎉 ${SIMB[res[0]][0]} ${SIMB[res[1]][0]} ${SIMB[res[2]][0]} — você ganhou ${ganho} fichas (×${mult})!` : `Duas cerejas: sua aposta volta (${ganho} fichas).`) : 'Nada desta vez.';
          salvaTudo(); desenharSlot();
        };
        const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduz) return fim();
        const els = [...corpo.querySelectorAll('.cs-rolo')];
        corpo.querySelectorAll('.cs-girar, .cs-ap').forEach((b) => (b.disabled = true));
        let parados = 0;
        const t = setInterval(() => { els.forEach((e, i) => { if (i >= parados) { e.textContent = SIMB[sorteia()][0]; e.classList.add('gira'); } }); }, 70);
        [600, 1000, 1400].forEach((ms, i) => setTimeout(() => { els[i].classList.remove('gira'); els[i].textContent = SIMB[res[i]][0]; parados = i + 1; if (i === 2) { clearInterval(t); setTimeout(fim, 250); } }, ms));
      }
      desenharSlot();
      abreJogo('🎰 Caça-níqueis', corpo);
    }

    function caixa() {
      const d = db(), f = ficha();
      const comprar = (n) => {
        const custo = Math.ceil(n * compra);
        if (!f || (f.ouro || 0) < custo) return RPG.toast('Ouro insuficiente.');
        D.darOuro(f, -custo, `${n} fichas no cassino ${ponto.nome || ''}`);
        d.fichas += n; salva(); desenhar();
      };
      const trocar = (n) => {
        n = Math.min(n, d.fichas); if (n <= 0) return;
        const ouro = Math.floor(n * resgate);
        d.fichas -= n; D.darOuro(f, ouro, `trocou ${n} fichas no cassino ${ponto.nome || ''}`); salva(); desenhar();
      };
      const lote = [10, 50, 100];
      const lim = limite();
      const fiado = (n) => { if (d.divida.n + n > lim) return RPG.toast('Acima do limite de crédito.'); d.divida.n += n; d.divida.dia = hoje(); d.fichas += n; salva(); desenhar(); };
      const pagarFichas = () => { const n = Math.min(d.fichas, d.divida.n); if (n <= 0) return; d.fichas -= n; d.divida.n -= n; salva(); desenhar(); };
      const pagarOuro = () => { const n = d.divida.n, custo = Math.ceil(n * compra); if (!f || (f.ouro || 0) < custo) return RPG.toast('Ouro insuficiente.'); D.darOuro(f, -custo, `quitou dívida de ${n} fichas no cassino ${ponto.nome || ''}`); d.divida.n = 0; salva(); desenhar(); };
      const premios = (ponto.premios || []).map((p) => ({ p, it: RPG.wiki.achaEntrada(p.ref) })).filter((x) => x.it);
      const bloco = (tit, ...k) => h('section', { class: 'cas-bloco' }, h('h3', {}, tit), ...k);
      return h('div', { class: 'cas-caixa' },
        bloco('🎟 Comprar fichas', h('p', { class: 'dica' }, `1 ficha = ${compra} ${RPG.moeda().nl}.`), h('div', { class: 'cs-lote' }, lote.map((n) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => comprar(n) }, `${n} fichas (${Math.ceil(n * compra)} ${RPG.moeda().s})`)))),
        bloco(`${moeda()} Trocar fichas`, h('p', { class: 'dica' }, `1 ficha = ${resgate} ${RPG.moeda().nl}.`), h('div', { class: 'cs-lote' }, [...lote, 0].map((n) => h('button', { type: 'button', class: 'btn pequeno', disabled: !d.fichas, onClick: () => trocar(n || d.fichas) }, n ? `${n} fichas` : 'Todas')))),
        bloco('🎁 Prêmios exclusivos', ...(premios.length ? premios.map(({ p, it }) => h('div', { class: 'cs-premio' }, h('span', {}, h('b', {}, it.nome), it.descricao ? h('small', { class: 'dica' }, ' — ' + it.descricao) : null),
          h('button', { type: 'button', class: 'btn pequeno primario', disabled: d.fichas < p.fichas, onClick: () => { if (d.fichas < p.fichas || !f) return; if (RPG.eventos.darItem(f, it)) { d.fichas -= p.fichas; D.registrar(`Prêmio do cassino: ${it.nome} (${p.fichas} fichas)`); RPG.toast('Prêmio: ' + it.nome); salva(); desenhar(); } else RPG.toast('Sem espaço no inventário.'); } }, `${p.fichas} fichas`)))
          : [h('p', { class: 'dica' }, 'Nenhum prêmio por enquanto.')])),
        lim > 0 ? bloco('💳 Fiado', h('p', { class: 'dica' }, `Crédito até ${lim} fichas, com juros de 10% ao dia. Se a dívida passar do limite, o cassino corta seu acesso aos jogos.`),
          h('p', {}, 'Sua dívida: ', h('b', {}, d.divida.n + ' fichas'), d.divida.n > lim ? h('span', { class: 'cas-aviso' }, ' — acima do limite!') : null),
          h('div', { class: 'cs-lote' }, [25, 50, 100].map((n) => h('button', { type: 'button', class: 'btn pequeno', disabled: d.divida.n + n > lim, onClick: () => fiado(n) }, `Pegar ${n} fichas`)),
            h('button', { type: 'button', class: 'btn pequeno primario', disabled: !d.divida.n || !d.fichas, onClick: pagarFichas }, 'Pagar com fichas'),
            h('button', { type: 'button', class: 'btn pequeno primario', disabled: !d.divida.n, onClick: pagarOuro }, `Pagar com ${moeda()} (${Math.ceil(d.divida.n * compra)})`))) : null,
        h('p', { class: 'dica' }, `Total já apostado: ${d.perdido} · já pago em prêmios: ${d.ganho} (em fichas).`));
    }

    function sala(lista, vazio, intro) {
      return h('div', {}, intro ? h('p', { class: 'dica cas-nota' }, intro) : null,
        lista.length ? h('div', { class: 'cas-pessoas' }, lista.map(({ p, motivo }) => cartaoPessoa(p, motivo))) : h('p', { class: 'dica cas-nota' }, vazio));
    }

    const TELAS = {
      jogar: ['🎰 Jogar', jogar],
      caixa: ['🎟 Caixa', caixa],
      vip: ['🥂 Sala VIP', () => vipFalta() ? h('div', { class: 'cas-trancada' }, h('p', { class: 'cas-nota' }, '🔒 A porta da Sala VIP só abre para apostadores de verdade.'), h('p', {}, `Você já apostou ${db().perdido} de ${ponto.vipApostado} fichas.`), h('div', { class: 'cas-prog' }, h('i', { style: { width: Math.min(100, Math.round(db().perdido / ponto.vipApostado * 100)) + '%' } }))) : sala(vips().map((p) => ({ p, motivo: '' })), 'Ninguém na Sala VIP ainda. Escolha as figuras importantes no editor do local, na aba Serviços e cassino.', 'Figuras importantes da cidade. Converse com elas e veja se têm algo para você.')],
      salao: ['🍸 Salão', () => sala(salao(), 'Ninguém está frequentando o cassino agora. Os frequentadores vêm da Agenda dos personagens (rotina e tempo livre).', 'Quem está por aqui agora.')],
    };
    function desenhar() {
      atualizaSaldo();
      if (tela === 'menu') { palco.replaceChildren(menu()); palco.classList.remove('sub'); return; }
      palco.classList.add('sub');
      palco.replaceChildren(h('section', { class: 'cas-painel' }, h('div', { class: 'cas-painel-topo' }, h('button', { type: 'button', class: 'btn pequeno', onClick: () => { tela = 'menu'; desenhar(); } }, '‹ Menu'), h('h2', {}, TELAS[tela][0])), TELAS[tela][1]()));
    }
    desenhar();
    document.body.append(raiz);
    requestAnimationFrame(() => raiz.classList.add('on'));
  }
  RPG.cassino = { abrir, RTP: () => RTP };
})();
