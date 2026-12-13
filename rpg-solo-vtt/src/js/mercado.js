// Tela cheia do Comércio (1.47): mercadorias à esquerda, o dono em PNG grande à direita e as opções no meio.
// "Vender": o dono sai da tela, o menu sobe (fica só "Voltar") e a mochila do personagem entra no lugar.
// Ordenar (nome, preço, peso, raridade, tipo), buscar e filtrar por tipo. A lógica de comprar/vender vem de local.js.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, norm } = RPG;

  const ORDENS = [['nome', 'Nome'], ['preco', 'Valor'], ['peso', 'Peso'], ['raridade', 'Raridade'], ['tag', 'Tipo']];
  const RAR = ['', 'incomum', 'rara', 'epica', 'lendaria'];
  const cmp = (a, b) => (typeof a === 'string' || typeof b === 'string' ? String(a).localeCompare(String(b), 'pt', { sensitivity: 'base' }) : a - b);

  // api: { ponto, ficha, nomeDono, relacao, imagemDono, fala, chips[], opcoes[{txt, fn | fala}], podeComprar, podeVender, venda(), seus(), ouroLoja(), comprar(ent), vender(x), voltar }
  function abrir(api) {
    const B = RPG.blocos;
    const moeda = api.moeda || RPG.moeda();
    const est = {
      A: { busca: '', ordem: 'nome', desc: false, tag: '' },
      V: { busca: '', ordem: 'nome', desc: false, tag: '', soAceita: false },
    };
    document.querySelectorAll('.merc').forEach((x) => x.remove());

    const raiz = h('div', { class: 'merc loja modo-inicio', role: 'dialog', 'aria-modal': 'true', 'aria-label': api.ponto.nome || 'Comércio' });
    let olha = api.olhaPara === 'esquerda' ? 'esquerda' : 'direita'; // para que lado a ARTE do comerciante olha (padrão: direita)
    raiz.dataset.olha = olha;
    if (api.textura) raiz.dataset.tex = api.textura;
    let modo = 'inicio'; // inicio | comprar | vender
    const cesta = new Set(); // ids dos itens separados para vender (só saem da mochila ao confirmar)
    let tCesta = null; // referências preenchidas depois
    let fechado = false;
    // sai da tela; "depois" roda já (as telas seguintes abrem por cima, sem esperar a animação de saída)
    const sair = (depois) => {
      if (fechado) return;
      fechado = true;
      document.removeEventListener('keydown', tecla, true);
      clearTimeout(tFala);
      raiz.classList.remove('on');
      setTimeout(() => raiz.remove(), 200);
      if (depois) depois();
    };
    const fechar = () => sair(api.voltar);
    const tecla = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (modo !== 'inicio') irModo('inicio');
      else fechar();
    };
    document.addEventListener('keydown', tecla, true);

    const somMoeda = () => RPG.som && RPG.som.tocar('moeda');

    // ---------- cabeçalho ----------
    const ouroLoja = h('strong', { class: 'merc-valor' });
    const ouroJog = h('strong', { class: 'merc-valor' });
    const carga = h('span', { class: 'merc-carga' });
    const cabecalho = h(
      'header',
      { class: 'merc-topo loja-topo' },
      h('div', { class: 'merc-titulo' },
        h('h2', {}, api.ponto.nome || 'Comércio'),
        h('div', { class: 'loja-chips' }, ...(api.chips || []).map((c) => h('span', { class: 'bn-chip' }, c)))),
      h('div', { class: 'merc-bolsa' }, h('span', {}, moeda.s + ' ' + moeda.nome + (moeda.campo === 'mg' ? '' : ' do comerciante')), ouroLoja)
    );

    // ---------- o dono (PNG grande), com balão de fala ----------
    let tFala = 0;
    const textoFala = h('span', { class: 'loja-fala-txt' });
    const balao = h('div', { class: 'loja-fala' }, textoFala);
    const fala = (txt, ms) => {
      clearTimeout(tFala);
      textoFala.textContent = txt || '';
      balao.classList.toggle('vazio', !txt);
      balao.classList.remove('pop');
      void balao.offsetWidth;
      balao.classList.add('pop');
      if (ms) tFala = setTimeout(() => fala(api.fala || ''), ms);
    };
    const palco = h(
      'section',
      { class: 'loja-dir', 'aria-label': 'Comerciante' },
      balao,
      h('div', { class: 'loja-dono' }, api.imagemDono ? h('img', { class: 'loja-dono-img', src: api.imagemDono, alt: api.nomeDono || '' }) : h('div', { class: 'loja-dono-img vazio' }, '🧑‍🔧')),
      h('div', { class: 'loja-placa' }, h('strong', {}, api.nomeDono || 'Comerciante'), api.relacao ? h('span', { class: 'rel-chip rel-' + norm(api.relacao) }, api.relacao) : null,
        api.imagemDono ? h('button', { type: 'button', class: 'loja-inverte', title: 'A arte está olhando para o lado errado? Clique para inverter (fica salvo neste personagem).', 'aria-label': 'Inverter o lado da arte do comerciante', onClick: () => { olha = olha === 'direita' ? 'esquerda' : 'direita'; raiz.dataset.olha = olha; if (api.mudarOlhar) api.mudarOlhar(olha); } }, '⇋') : null)
    );

    // ---------- barra de ferramentas de cada painel ----------
    function barra(lado, tagsFn) {
      const e = est[lado];
      const selTag = h('select', { class: 'sel', 'aria-label': 'Filtrar por tipo', onChange: (ev) => ((e.tag = ev.target.value), desenhar()) });
      const refazTags = () => {
        const tags = tagsFn();
        selTag.replaceChildren(h('option', { value: '' }, 'Todos os tipos'), ...tags.map((t) => h('option', { value: norm(t), selected: norm(t) === e.tag }, t)));
        if (e.tag && !tags.some((t) => norm(t) === e.tag)) e.tag = '';
        selTag.value = e.tag;
      };
      const seta = h('button', { type: 'button', class: 'btn pequeno', title: 'Inverter a ordem', 'aria-label': 'Inverter a ordem', onClick: () => ((e.desc = !e.desc), (seta.textContent = e.desc ? '↓' : '↑'), desenhar()) }, '↑');
      const caixaBusca = h('input', { type: 'search', class: 'merc-busca', placeholder: 'Buscar…', 'aria-label': 'Buscar', onInput: (ev) => ((e.busca = norm(ev.target.value)), desenhar()) });
      const ordem = h('select', { class: 'sel', 'aria-label': 'Ordenar por', onChange: (ev) => ((e.ordem = ev.target.value), desenhar()) }, ORDENS.map(([k, n]) => h('option', { value: k }, 'Ordenar: ' + n)));
      const extra = lado === 'V'
        ? h('label', { class: 'merc-so' }, h('input', { type: 'checkbox', onChange: (ev) => ((e.soAceita = ev.target.checked), desenhar()) }), ' Só o que ele compra')
        : null;
      const el = h('div', { class: 'merc-barra' }, caixaBusca, ordem, seta, selTag, extra);
      return { el, refazTags };
    }
    const bA = barra('A', () => tagsDe(api.venda().map((x) => x.tag)));
    const bV = barra('V', () => tagsDe(api.seus().map((x) => x.tag)));
    function tagsDe(lista) {
      const mapa = new Map();
      lista.filter(Boolean).forEach((t) => mapa.set(norm(t), t));
      return [...mapa.values()].sort((a, b) => a.localeCompare(b, 'pt'));
    }

    // ---------- cartas ----------
    function carta(x, lado) {
      const rar = x.raridade && B.RARIDADES[x.raridade];
      const props = B.propsCor(x.tag, x.ent || x.it || null);
      const podeAcao = lado === 'A' ? !x.travado && !x.esgotado && x.preco > 0 && (api.ficha[moeda.campo] || 0) >= x.preco : x.aceita && x.preco > 0 && api.ouroLoja() - totalCesta() >= x.preco;
      let motivo = '';
      if (lado === 'A') motivo = x.esgotado ? 'Esgotado · volta em ' + x.voltaEm + (x.voltaEm === 1 ? ' dia' : ' dias') : x.travado ? '🔒 ' + x.travado : !x.preco ? 'Sem preço' : (api.ficha[moeda.campo] || 0) < x.preco ? 'Falta ' + moeda.nome.toLowerCase() : '';
      else motivo = !x.aceita ? (x.tipo || x.tag ? 'Ele não compra ' + (x.tipo || x.tag) : 'Item sem tipo — defina na Wiki') + ' (compra: ' + (api.compra || []).join(', ') + ')' : !x.preco ? 'Sem preço' : api.ouroLoja() - totalCesta() < x.preco ? 'Ele não tem ' + moeda.nl + ' para tudo isso' : '';
      const agir = () => {
        if (!podeAcao) return;
        if (lado === 'V') { cesta.add(x.it.id); desenhar(); return; }
        const ok = api.comprar(x.ent);
        if (ok !== false) { somMoeda(); fala(api.falaCompra ? api.falaCompra(x.ent) : 'Negócio fechado!', 3200); }
        desenhar();
      };
      return h(
        'div',
        { class: 'merc-carta' + props.class + (lado === 'V' && !x.aceita ? ' recusa' : '') + (x.gasto ? ' gasto' : ''), style: props.style || null },
        h('div', { class: 'merc-arte' }, x.imagem ? h('img', { class: 'merc-img', src: x.imagem, alt: '', loading: 'lazy' }) : h('div', { class: 'merc-img vazio' }, x.ent || x.it ? '📦' : '')),
        h('div', { class: 'merc-info' },
          h('strong', { class: 'merc-nome' }, x.nome || 'Sem nome'),
          h('div', { class: 'merc-chips' },
            x.tipo ? h('span', { class: 'tag-chip' }, x.tipo) : null,
            x.tag && norm(x.tag) !== norm(x.tipo || '') ? h('span', { class: 'tag-chip' }, x.tag) : null,
            rar ? h('span', { class: 'merc-rar' }, rar.nome) : null,
            x.peso > 0 ? h('span', { class: 'peso-chip' }, 'Peso ' + B.fmtPeso(x.peso)) : null,
            x.equipado ? h('span', { class: 'peso-chip' }, 'Equipado') : null,
            x.gasto ? h('span', { class: 'peso-chip' }, 'Gasto') : null,
            x.restam != null ? h('span', { class: 'peso-chip' + (x.restam <= 2 ? ' ult' : '') }, x.esgotado ? 'Esgotado' : x.restam === 1 ? 'Último!' : 'Restam ' + x.restam) : null,
            ...(x.selos || []).map((sl) => h('span', { class: 'merc-selo' }, sl)))),
        h('div', { class: 'merc-base' },
          h('span', { class: 'merc-preco' + (x.preco ? '' : ' sem') }, x.preco ? '🪙 ' + x.preco + (x.tabela && x.tabela !== x.preco && lado === 'A' ? ' (tabela ' + x.tabela + ')' : '') : '—'),
          h('button', { type: 'button', class: 'btn pequeno' + (podeAcao ? ' primario' : ''), disabled: !podeAcao, title: motivo, onClick: agir }, lado === 'A' ? 'Comprar' : 'Vender')),
        motivo ? h('small', { class: 'merc-motivo' }, motivo) : null
      );
    }
    function filtrar(lista, lado) {
      const e = est[lado];
      let l = lista.filter((x) => (!e.busca || norm(x.nome || '').includes(e.busca) || norm(x.tag || '').includes(e.busca)) && (!e.tag || norm(x.tag || '') === e.tag));
      if (lado === 'V' && e.soAceita) l = l.filter((x) => x.aceita);
      const chave = { nome: (x) => x.nome || '', preco: (x) => x.preco || 0, peso: (x) => x.peso || 0, raridade: (x) => RAR.indexOf(x.raridade || ''), tag: (x) => x.tag || '' }[e.ordem];
      l.sort((a, b) => cmp(chave(a), chave(b)) * (e.desc ? -1 : 1) || cmp(a.nome || '', b.nome || ''));
      return l;
    }

    const gradeA = h('div', { class: 'merc-grade' });
    const gradeV = h('div', { class: 'merc-grade' });
    const contaA = h('small', { class: 'merc-conta' });
    const contaV = h('small', { class: 'merc-conta' });

    // ---------- a cesta: o que está separado para vender, com o total ----------
    const totalCesta = () => api.seus().filter((x) => cesta.has(x.it.id)).reduce((t, x) => t + (x.preco || 0), 0);
    const cestaLista = h('div', { class: 'cesta-lista' });
    const cestaTotal = h('strong', { class: 'merc-valor' });
    const cestaAviso = h('small', { class: 'cesta-aviso' });
    const cestaN = h('small', { class: 'merc-conta' });
    const btnConfirmar = h('button', { type: 'button', class: 'btn primario', onClick: () => confirmarVenda() }, '✔ Confirmar venda');
    const btnCancelar = h('button', { type: 'button', class: 'btn', onClick: () => { cesta.clear(); desenhar(); } }, '✖ Cancelar');
    const pCesta = h('section', { class: 'loja-cesta', 'aria-label': 'Itens para vender' },
      h('div', { class: 'merc-painel-topo' }, h('h3', {}, '💰 Para vender', cestaN)),
      cestaLista,
      h('div', { class: 'cesta-rodape' }, h('div', { class: 'cesta-total' }, h('span', {}, 'Você recebe'), h('span', {}, '🪙 ', cestaTotal)), cestaAviso, h('div', { class: 'cesta-botoes' }, btnConfirmar, btnCancelar)));
    function desenharCesta(v) {
      const itens = v.filter((x) => cesta.has(x.it.id));
      const total = itens.reduce((t, x) => t + (x.preco || 0), 0);
      cestaN.textContent = itens.length + (itens.length === 1 ? ' item' : ' itens');
      cestaTotal.textContent = total;
      cestaLista.replaceChildren(...itens.map((x) => h('div', { class: 'cesta-item' },
        x.imagem ? h('img', { src: x.imagem, alt: '' }) : h('span', { class: 'cesta-ini' }, '📦'),
        h('span', { class: 'cesta-nome' }, x.nome || 'Sem nome'),
        h('span', { class: 'cesta-preco' }, '🪙 ' + x.preco),
        h('button', { type: 'button', class: 'cesta-x', title: 'Tirar da venda', 'aria-label': 'Tirar ' + (x.nome || 'item') + ' da venda', onClick: () => { cesta.delete(x.it.id); desenhar(); } }, '✕'))));
      const sobra = api.ouroLoja() - total;
      cestaAviso.textContent = itens.length ? 'O comerciante fica com ' + Math.max(0, sobra) + ' ' + moeda.nl + '.' : '';
      btnConfirmar.disabled = !itens.length;
      btnCancelar.disabled = !itens.length;
      raiz.classList.toggle('tem-cesta', itens.length > 0);
    }
    function confirmarVenda() {
      const itens = api.seus().filter((x) => cesta.has(x.it.id));
      let n = 0, soma = 0;
      for (const x of itens) {
        if (api.vender(x, true) === false) break;
        n++; soma += x.preco || 0;
      }
      cesta.clear();
      if (n) { somMoeda(); RPG.toast(`Vendeu ${n} ${n === 1 ? 'item' : 'itens'} por ${soma} ${moeda.nl}.`); }
      desenhar();
    }

    function desenhar() {
      const f = api.ficha;
      ouroLoja.textContent = moeda.campo === 'mg' ? '∞' : api.ouroLoja();
      ouroJog.textContent = f[moeda.campo] || 0;
      const c = B.cargaDe(f);
      carga.textContent = 'Carga ' + B.fmtPeso(c.total) + (c.max != null ? ' / ' + B.fmtPeso(c.max) : '');
      carga.classList.toggle('cheia', c.max != null && c.total >= c.max);
      const a = api.venda();
      const v = api.seus();
      bA.refazTags();
      bV.refazTags();
      const la = filtrar(a, 'A');
      for (const id of [...cesta]) if (!v.some((x) => x.it.id === id)) cesta.delete(id);
      const lv = filtrar(v.filter((x) => !cesta.has(x.it.id)), 'V');
      gradeA.replaceChildren(...(la.length ? la.map((x) => carta(x, 'A')) : [h('p', { class: 'merc-vazio' }, a.length ? 'Nada encontrado com esse filtro.' : 'Nada à venda.')]));
      gradeV.replaceChildren(...(lv.length ? lv.map((x) => carta(x, 'V')) : [h('p', { class: 'merc-vazio' }, v.length ? 'Nada encontrado com esse filtro.' : 'Sua mochila está vazia.')]));
      contaA.textContent = la.length + ' de ' + a.length;
      contaV.textContent = lv.length + ' de ' + (v.length - cesta.size);
      desenharCesta(v);
    }

    const ouroJogIn = h('label', { class: 'merc-bolsa merc-bolsa-jog' }, h('span', {}, moeda.s + ' ' + moeda.nome + ' de ' + api.ficha.nome), ouroJog, carga);

    const painel = (classe, titulo, conta, barraEl, grade, topoExtra) =>
      h('section', { class: 'merc-painel ' + classe }, h('div', { class: 'merc-painel-topo' }, h('h3', {}, titulo, conta), topoExtra), barraEl, grade);
    const pLoja = painel('loja-esq', '🛒 Mercadorias', contaA, bA.el, gradeA);
    const pMoch = painel('loja-moch', '🎒 Sua mochila', contaV, bV.el, gradeV, ouroJogIn);
    // na vitrine (início) clicar numa carta leva para "Comprar"
    pLoja.addEventListener('click', (e) => { if (modo === 'inicio' && e.target.closest('.merc-carta')) irModo('comprar'); });

    // ---------- o menu do meio ----------
    const ops = h('div', { class: 'loja-ops' });
    const opsIn = h('div', { class: 'loja-ops-in' });
    ops.append(opsIn);
    const fim = h('div', { class: 'loja-fim' });
    const meio = h('nav', { class: 'loja-meio', 'aria-label': 'Opções' }, ops, fim);
    const botao = (txt, fn, classe) => h('button', { type: 'button', class: 'btn loja-op' + (classe ? ' ' + classe : ''), onClick: fn }, txt);
    function desenharMenu() {
      const lista = [];
      if (api.podeComprar) lista.push(botao('🛒 Comprar', () => irModo(modo === 'comprar' ? 'inicio' : 'comprar'), modo === 'comprar' ? 'ativa' : ''));
      if (api.podeVender) lista.push(botao('💰 Vender', () => irModo('vender')));
      for (const o of api.opcoes || []) lista.push(botao(typeof o.txt === 'function' ? o.txt() : o.txt, () => (o.acao ? (fala(o.acao(), 6500), desenharMenu(), desenhar()) : o.fala ? (irModo('inicio'), fala(o.fala)) : sair(o.fn))));
      opsIn.replaceChildren(...lista);
      lista.forEach((b, i) => b.style.setProperty('--i', i));
      if (modo === 'vender') fim.replaceChildren(botao('‹ Voltar', () => irModo('inicio'), 'loja-voltar'));
      else fim.replaceChildren(...[api.voltarLocal ? botao('‹ Voltar', () => sair(api.voltarLocal)) : null, botao('Sair', () => sair())].filter(Boolean));
    }

    function irModo(novo) {
      if (novo === modo) return;
      modo = novo;
      if (novo !== 'vender') cesta.clear();
      raiz.classList.remove('modo-inicio', 'modo-comprar', 'modo-vender');
      raiz.classList.add('modo-' + novo);
      desenharMenu();
      desenhar();
      if (novo === 'inicio') fala(api.fala || '');
    }

    raiz.append(
      h('div', { class: 'loja-fundo' }, api.imagemLocal ? h('img', { src: api.imagemLocal, alt: '' }) : null),
      h('div', { class: 'loja-veu' }),
      cabecalho,
      h('div', { class: 'loja-cena' }, pLoja, meio, palco, pMoch, pCesta),
      h('p', { class: 'merc-rodape' }, `O comerciante paga metade do preço de tabela${moeda.campo === 'mg' ? '.' : ', e só enquanto tiver ' + moeda.nl + '.'} Esc volta/sai.`)
    );
    document.body.append(raiz);
    desenharMenu();
    desenhar();
    fala(api.fala || '');
    requestAnimationFrame(() => raiz.classList.add('on'));
    return fechar;
  }

  const TEXTURAS = [['', 'Nenhuma'], ['tijolos', 'Tijolos'], ['ferro', 'Ferro (placas e rebites)'], ['madeira', 'Madeira (tábuas)'], ['pedra', 'Pedra'], ['couro', 'Couro'], ['pergaminho', 'Pergaminho'], ['ervas', 'Ervas'], ['vidro', 'Vidro (alquimia)']];
  RPG.mercado = { abrir, TEXTURAS };
})();
