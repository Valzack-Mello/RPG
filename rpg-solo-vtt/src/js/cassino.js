// Cassino: fichas (compra e troca por ouro, prêmios) e caça-níqueis com chances honestas (o retorno é calculado e mostrado).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const norm = (x) => RPG.norm ? RPG.norm(x) : String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const h = (t, p, ...k) => RPG.h(t, p, ...k.filter((x) => x != null && x !== false));
  const camp = () => RPG.getCamp();
  const db = () => { const c = camp(); const d = (c.cassino = c.cassino || {}); d.fichas = Math.max(0, Math.floor(Number(d.fichas) || 0)); d.ganho = d.ganho || 0; d.perdido = d.perdido || 0; return d; };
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

  function abrir(ponto, voltar) {
    document.querySelectorAll('.cas').forEach((x) => x.remove());
    const D = RPG.diario, L = RPG.local;
    let tela = 'menu', fechado = false;
    const ficha = () => D.ativa();
    const compra = Number(ponto.fichaCompra) > 0 ? Number(ponto.fichaCompra) : 1;
    const resgate = Number(ponto.fichaResgate) > 0 ? Number(ponto.fichaResgate) : 1;
    const moeda = () => RPG.moeda().s;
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
      saldoEl.replaceChildren(h('span', { class: 'bn-chip' }, '🎟 Fichas: ', h('b', {}, String(db().fichas))), h('span', { class: 'bn-chip' }, moeda() + ' ' + (f ? f.nome : '') + ': ', h('b', {}, String(f ? f.ouro || 0 : 0))));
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
        op('jogar', '🎰', 'Jogar', 'Caça-níqueis e outros jogos'),
        op('caixa', '🎟', 'Caixa', 'Comprar e trocar fichas, resgatar prêmios'),
        op('vip', '🥂', 'Sala VIP', nv ? `${nv} figura${nv > 1 ? 's' : ''} importante${nv > 1 ? 's' : ''}` : 'Reservada'),
        op('salao', '🍸', 'Salão', ns ? `${ns} frequentador${ns > 1 ? 'es' : ''} agora` : 'Ninguém por aqui agora'));
    }

    function jogar() {
      return h('div', { class: 'cas-jogos' },
        h('button', { type: 'button', class: 'cas-jogo', onClick: janelaSlot },
          h('span', { class: 'cas-jogo-ic' }, '🎰'), h('strong', {}, 'Caça-níqueis'), h('small', {}, `3 rolos · apostas de 1 a 50 fichas · retorno ${pct(RTP)}`)),
        h('p', { class: 'dica cas-nota' }, 'Mais jogos em breve.'));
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
        d.fichas -= aposta; d.perdido += aposta; sessao -= aposta;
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
      RPG.modal({ titulo: '🎰 Caça-níqueis', corpo, classe: 'cassino-modal', botoes: [{ texto: 'Sair do jogo', tipo: 'primario' }], aoFechar: () => { atualizaSaldo(); if (!fechado) desenhar(); } });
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
      const premios = (ponto.premios || []).map((p) => ({ p, it: RPG.wiki.achaEntrada(p.ref) })).filter((x) => x.it);
      const bloco = (tit, ...k) => h('section', { class: 'cas-bloco' }, h('h3', {}, tit), ...k);
      return h('div', { class: 'cas-caixa' },
        bloco('🎟 Comprar fichas', h('p', { class: 'dica' }, `1 ficha = ${compra} ${RPG.moeda().nl}.`), h('div', { class: 'cs-lote' }, lote.map((n) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => comprar(n) }, `${n} fichas (${Math.ceil(n * compra)} ${RPG.moeda().s})`)))),
        bloco(`${moeda()} Trocar fichas`, h('p', { class: 'dica' }, `1 ficha = ${resgate} ${RPG.moeda().nl}.`), h('div', { class: 'cs-lote' }, [...lote, 0].map((n) => h('button', { type: 'button', class: 'btn pequeno', disabled: !d.fichas, onClick: () => trocar(n || d.fichas) }, n ? `${n} fichas` : 'Todas')))),
        bloco('🎁 Prêmios exclusivos', ...(premios.length ? premios.map(({ p, it }) => h('div', { class: 'cs-premio' }, h('span', {}, h('b', {}, it.nome), it.descricao ? h('small', { class: 'dica' }, ' — ' + it.descricao) : null),
          h('button', { type: 'button', class: 'btn pequeno primario', disabled: d.fichas < p.fichas, onClick: () => { if (d.fichas < p.fichas || !f) return; if (RPG.eventos.darItem(f, it)) { d.fichas -= p.fichas; D.registrar(`Prêmio do cassino: ${it.nome} (${p.fichas} fichas)`); RPG.toast('Prêmio: ' + it.nome); salva(); desenhar(); } else RPG.toast('Sem espaço no inventário.'); } }, `${p.fichas} fichas`)))
          : [h('p', { class: 'dica' }, 'Nenhum prêmio por enquanto.')])),
        h('p', { class: 'dica' }, `Total já apostado: ${d.perdido} · já pago em prêmios: ${d.ganho} (em fichas).`));
    }

    function sala(lista, vazio, intro) {
      return h('div', {}, intro ? h('p', { class: 'dica cas-nota' }, intro) : null,
        lista.length ? h('div', { class: 'cas-pessoas' }, lista.map(({ p, motivo }) => cartaoPessoa(p, motivo))) : h('p', { class: 'dica cas-nota' }, vazio));
    }

    const TELAS = {
      jogar: ['🎰 Jogar', jogar],
      caixa: ['🎟 Caixa', caixa],
      vip: ['🥂 Sala VIP', () => sala(vips().map((p) => ({ p, motivo: '' })), 'Ninguém na Sala VIP ainda. Escolha as figuras importantes no editor do local, na aba Serviços e cassino.', 'Figuras importantes da cidade. Converse com elas e veja se têm algo para você.')],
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
