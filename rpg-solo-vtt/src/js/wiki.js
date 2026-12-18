// Wiki: seções > categorias > entradas. Também guarda as regras de "quem pode usar o quê"
// e o seletor usado pela ficha para adicionar coisas registradas aqui.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, uid, norm, autosize } = RPG;
  const camp = () => RPG.getCamp();

  const TIPOS = {
    ataques: 'Ataques (entradas têm perícia e campos)',
    racas: 'Raças (entradas definem o que a raça pode usar)',
    profissoes: 'Profissões (cada entrada tem título e descrição)',
    perigos: 'Perigos (entradas são fichas de criaturas, com imagem)',
    mecanicas: 'Mecânicas de raça (cards que as raças escolhem na criação: implantes, traços…)',
    pactos: 'Pactos (cada demônio é um card; dentro dele ficam as magias do pacto)',
    noticias: 'Notícias (avisos do quadro de avisos das cidades)',
    geral: 'Geral',
  };

  // ---------- consultas ----------
  const achaSecao = (id) => camp().wiki.secoes.find((s) => s.id === id) || null;

  // Acha uma entrada da Wiki pelo id (em qualquer seção, categoria ou lista)
  function achaEntrada(id) {
    if (!id) return null;
    for (const s of camp().wiki.secoes)
      for (const c of s.categorias) {
        const e = c.entradas.find((x) => x.id === id);
        if (e) return e;
        for (const g of c.grupos || []) {
          const e2 = g.entradas.find((x) => x.id === id);
          if (e2) return e2;
        }
      }
    return null;
  }

  // Registro de Viagens: cada categoria tem um "tipo de local" que decide o formulário das entradas
  // tipos (valores guardados): lugar = Externo · ponto = Comércio · interno = Interno · bairro = Zona (antigo) · comum
  const TIPOS_LOCAL = [['lugar', 'Externo — área aberta, aparece no Mapa'], ['ponto', 'Local — loja, casa, taverna, galpão…'], ['interno', 'Interno (antigo) — use "Local"'], ['bairro', 'Zona (antigo)'], ['comum', 'Comum']];
  const NOME_TIPO = { lugar: 'Externo', ponto: 'Local', interno: 'Local', bairro: 'Zona', comum: '' };
  const ICONE_TIPO = { lugar: '📍', ponto: '🏪', interno: '🚪', bairro: '🗺️' };
  function tipoLocal(s, c) {
    if (s && s.id === 'guildas') return 'ponto'; // Guilda = comércio com patentes, quadro de missões e M.G.
    if (!s || s.id !== 'viagens') return null;
    if (c.tipoLocal) return c.tipoLocal;
    if (c.id === 'bairros') return 'bairro';
    const n = norm(c.nome);
    if (n === 'pontos de interesse' || n === 'comercio' || n === 'comercios') return 'ponto';
    if (n === 'interno' || n === 'internos') return 'interno';
    return 'lugar';
  }
  const TIPOS_ITEM = ['Arma', 'Armadura', 'Escudo', 'Poção', 'Comida', 'Ferramenta', 'Material', 'Bomba', 'Tesouro', 'Documento', 'Outro'];
  // "Compra" da loja: tipos de item que o comerciante aceita (texto + atalhos para marcar/desmarcar)
  function compraEditor(e, o) {
    const sing = (t) => RPG.norm(t).replace(/s$/, '');
    const tem = (t) => (e.compra || []).some((x) => sing(x) === sing(t));
    const entrada = h('input', { type: 'text', value: (e.compra || []).join(', '), placeholder: 'ex.: Arma, Armadura', onInput: (ev) => { const l = ev.target.value.split(',').map((x) => x.trim()).filter(Boolean); if (l.length) e.compra = l; else delete e.compra; o.mudou(); marcar(); } });
    const chips = h('div', { class: 'we-tags' });
    const marcar = () => [...chips.children].forEach((b) => b.classList.toggle('ativo', tem(b.dataset.t)));
    for (const t of TIPOS_ITEM) chips.append(h('button', { type: 'button', class: 'we-tag-b', 'data-t': t, onClick: () => { const l = (e.compra || []).filter((x) => sing(x) !== sing(t)); if (l.length === (e.compra || []).length) l.push(t); if (l.length) e.compra = l; else delete e.compra; entrada.value = (e.compra || []).join(', '); marcar(); o.mudou(); } }, t));
    marcar();
    return h('div', { class: 'we-linha' }, h('label', {}, 'Compra (tipos de item que ele aceita) ', entrada), chips);
  }
  function tipoLocalDe(ent) {
    for (const sv of [achaSecao('viagens'), achaSecao('guildas')]) {
      const c = sv && ent ? sv.categorias.find((k) => k.entradas.some((x) => x.id === ent.id)) : null;
      if (c) return tipoLocal(sv, c);
    }
    return null;
  }
  // a entrada mora na seção Guildas?
  const ehGuilda = (ent) => { const sg = achaSecao('guildas'); return !!sg && !!ent && sg.categorias.some((k) => k.entradas.some((x) => x.id === ent.id)); };
  // zona / setor: um Externo marcado como zona (ou uma entrada de categoria "Zona" antiga)
  // 1.111 — cidade: não dá para acampar nem criar mapa próprio. Se você não marcou, vale como cidade o Externo que tem Locais (lojas, casas…) dentro
  const ehCidade = (ent) => !!ent && tipoLocalDe(ent) === 'lugar' && (typeof ent.cidade === 'boolean' ? ent.cidade : (ent.pontos || []).some((p) => { const x = p.ref ? achaEntrada(p.ref) : null; return x && ['ponto', 'interno'].includes(tipoLocalDe(x)); }));
  const ehZona = (ent) => !!ent && (tipoLocalDe(ent) === 'bairro' || (tipoLocalDe(ent) === 'lugar' && !!ent.zona));
  const entradasPorTipo = (...tipos) =>
    [achaSecao('viagens'), achaSecao('guildas')].filter(Boolean).flatMap((sv) => sv.categorias.filter((k) => tipos.includes(tipoLocal(sv, k))).flatMap((k) => k.entradas));
  const zonas = () => entradasPorTipo('lugar', 'bairro').filter(ehZona);
  const ehPonto = (s, c) => tipoLocal(s, c) === 'ponto';
  // ponto de interesse de uma vila: vem da Wiki (se ainda existir); senão usa a cópia guardada
  function pontoInfo(p) {
    const e = p && p.ref ? achaEntrada(p.ref) : null;
    return e ? { nome: e.nome, descricao: e.descricao || '' } : { nome: (p && p.nome) || '', descricao: (p && p.descricao) || '' };
  }

  function achaRaca(nome) {
    const n = norm(nome);
    if (!n) return null;
    for (const s of camp().wiki.secoes)
      if (s.tipo === 'racas') for (const c of s.categorias) for (const e of c.entradas) if (norm(e.nome) === n) return e;
    return null;
  }

  // Categoria "restrita": só raças que a listam em "permite" podem usá-la (ex.: Implantes de Ataque)
  function permitido(ficha, secaoId, catId) {
    if (!catId) return { ok: true };
    const s = achaSecao(secaoId);
    const c = s && s.categorias.find((x) => x.id === catId);
    if (!c || !c.restrita) return { ok: true };
    const r = achaRaca(ficha.raca);
    if (r && (r.permite || []).includes(catId)) return { ok: true };
    return {
      ok: false,
      motivo: ficha.raca
        ? `A raça ${ficha.raca} não pode usar ${c.nome}.`
        : `Escolha uma raça que possa usar ${c.nome}.`,
    };
  }

  const resumo = (e) =>
    [e.tag, (e.campos || []).filter((c) => c.rotulo || c.valor).map((c) => `${c.rotulo}: ${c.valor}`).join(' · ') || String(e.descricao || '').slice(0, 100), e.peso > 0 ? 'Peso ' + String(e.peso).replace('.', ',') : '']
      .filter(Boolean)
      .join(' · ');

  // entradas de uma seção/categoria/lista (para saber se há o que escolher)
  // Nas seções de mecânicas (Implantes, Traços, Sangromancia) só valem as entradas liberadas para a raça (vazio = todas)
  const doRaca = (s, lista, raca, c) => {
    if (!s || !(s.tipo === 'mecanicas' || (c && c.mecanica)) || !raca || !raca.id) return lista;
    return lista.filter((e) => !(e.usa || []).length || e.usa.includes(raca.id));
  };
  function listaEntradas({ secao, categoria, grupo, raca }) {
    const s = achaSecao(secao);
    const c = s && s.categorias.find((x) => x.id === categoria);
    if (!c) return [];
    if (grupo) return ((c.grupos || []).find((g) => g.id === grupo) || { entradas: [] }).entradas;
    return doRaca(s, c.entradas, raca, c);
  }

  const temEntradas = (secao) => { const s = achaSecao(secao); return !!s && s.categorias.some((c) => c.entradas.length); };
  const temProfissoes = () => camp().wiki.secoes.some((s) => s.tipo === 'profissoes' && s.categorias.some((c) => c.entradas.length));

  // ---------- seletor (usado pela ficha) ----------
  function escolher({ titulo, secao, tipoSecao, categoria, grupo, ficha, ignorar, tiposLocal }) {
    return new Promise((res) => {
      const grupos = [];
      for (const s of camp().wiki.secoes) {
        if (secao && ![].concat(secao).includes(s.id)) continue;
        if (tipoSecao && s.tipo !== tipoSecao) continue;
        for (const c of s.categorias) {
          if (categoria && c.id !== categoria) continue;
          if (tiposLocal && !tiposLocal.includes(tipoLocal(s, c)) && !(tiposLocal.includes('guilda') && s.id === 'guildas')) continue;
          if (ficha && !permitido(ficha, s.id, c.id).ok) continue;
          if (c.mecanica && !categoria) continue; // categorias de mecânica de raça (ex.: Sangromancia) só aparecem quando pedidas
          let fonte = grupo ? (c.grupos || []).find((g) => g.id === grupo) : c;
          if (fonte && (s.tipo === 'mecanicas' || c.mecanica) && ficha) fonte = { ...fonte, entradas: doRaca(s, fonte.entradas, achaRaca(ficha.raca), c) };
          if (fonte && fonte.entradas.length) grupos.push(fonte);
        }
      }
      let fechar;
      const corpo = grupos.length
        ? h(
            'div',
            { class: 'tipos' },
            grupos.map((c) => [
              c.entradas.length === 1 && norm(c.nome) === norm(c.entradas[0].nome) ? null : h('div', { class: 'picker-cat' }, c.nome),
              c.entradas.map((e) =>
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'tipo' + (e.imagem ? ' com-img' : ''),
                    onClick: () => {
                      fechar();
                      res(e);
                    },
                  },
                  e.imagem ? h('img', { class: 'tipo-img', src: e.imagem, alt: '' }) : null,
                  h('div', { class: 'tipo-txt' }, h('strong', {}, e.nome || 'Sem nome'), h('span', {}, resumo(e)))
                )
              ),
            ])
          )
        : h('p', { class: 'vazio' }, 'Nada registrado na Wiki para isso ainda. Cadastre na tela Wiki.');
      fechar = RPG.modal({ titulo, corpo, botoes: [{ texto: 'Cancelar', onClick: () => res(null) }, ...(ignorar ? [{ texto: ignorar, onClick: () => res(false) }] : [])] });
    });
  }

  // ---------- tela da Wiki ----------
  const ESPECIAIS = ['personagens', 'missoes', 'eventos', 'noticias'];
  const GATILHOS = [['manual', 'Manual (você dispara no Diário)'], ['chegar', 'Ao chegar a um local do Mapa'], ['terreno', 'Ao entrar num terreno'], ['hora', 'Numa hora do dia'], ['missao_aceita', 'Ao aceitar uma missão'], ['missao_concluida', 'Ao concluir uma missão']];
  // ---------- duplicar / usos no Mapa ----------
  function reidentificar(x) {
    if (Array.isArray(x)) return x.forEach(reidentificar);
    if (x && typeof x === 'object') {
      if (typeof x.id === 'string') x.id = uid();
      for (const k of Object.keys(x)) if (k !== 'ref' && typeof x[k] === 'object') reidentificar(x[k]);
    }
  }
  function duplicar(e, lista) {
    const copia = JSON.parse(JSON.stringify(e));
    reidentificar(copia);
    copia.nome = (e.nome || 'Sem nome') + ' (cópia)';
    lista.splice(lista.indexOf(e) + 1, 0, copia);
    return copia;
  }
  function usosDe(e) {
    const c = camp();
    const noMapa = Object.entries((c.mapa && c.mapa.locais) || {}).filter(([, id]) => id === e.id).map(([k]) => k);
    let emVilas = 0;
    for (const s of c.wiki.secoes) for (const k of s.categorias) for (const x of [...k.entradas, ...(k.grupos || []).flatMap((g) => g.entradas)]) if ((x.pontos || []).some((p) => p.ref === e.id)) emVilas++;
    return { noMapa, emVilas };
  }
  function avisoDeUso(e) {
    const u = usosDe(e);
    const partes = [];
    if (u.noMapa.length) partes.push(`Ela está no Mapa (${u.noMapa.length} hexágono${u.noMapa.length > 1 ? 's' : ''}) e será removida de lá.`);
    if (u.emVilas) partes.push(`É um ${RPG.vocab().ponto.s.toLowerCase()} em ${u.emVilas} ${(u.emVilas > 1 ? RPG.vocab().lugar.p : RPG.vocab().lugar.s).toLowerCase()}.`);
    return partes.length ? ' ' + partes.join(' ') : '';
  }
  function limparUsos(e) {
    const m = camp().mapa;
    if (m && m.locais) for (const [k, id] of Object.entries(m.locais)) if (id === e.id) delete m.locais[k];
    if (m && m.grupo === undefined) return;
  }

  // ---------- exportar / importar só a Wiki ----------
  async function exportarWiki() {
    const ok = await RPG.store.exportarFicha({ tipo: 'rpgsolo-wiki', versao: 1, wiki: camp().wiki }, { nome: 'minha-wiki', sufixo: 'wiki', titulo: 'Exportar Wiki' });
    if (ok) RPG.toast('Wiki exportada.');
  }
  // junta o que não existe ainda (por id): seções, categorias, entradas; nada do que você já tem é apagado
  async function importarWiki(depois) {
    const lido = await RPG.store.importarFicha({ titulo: 'Importar Wiki' });
    if (!lido) return;
    if (lido.__erro || lido.tipo !== 'rpgsolo-wiki' || !lido.wiki) return RPG.toast('Esse arquivo não é uma Wiki exportada pelo programa.');
    const nova = RPG.modelo.normalizarCampanha({ versao: 24, nome: 'x', grupo: [], wiki: lido.wiki }).wiki;
    // 1.145.2: normalizar completa a Wiki com o conteúdo padrão (ids novos a cada vez). Isso NÃO pode entrar: só vale
    // o que está de fato no arquivo (por id de seção, categoria e entrada), senão um arquivo parcial duplica Felinus, Sangromante etc.
    const noArq = new Set(), secArq = new Set(), catArq = new Set();
    for (const s of (lido.wiki.secoes || [])) {
      secArq.add(s.id);
      for (const k of (s.categorias || [])) {
        catArq.add(s.id + '/' + k.id);
        for (const e of [...(k.entradas || []), ...(k.grupos || []).flatMap((g) => g.entradas || [])]) noArq.add(e.id);
      }
    }
    const soDoArquivo = (k) => ({ ...k, entradas: k.entradas.filter((e) => noArq.has(e.id)), grupos: (k.grupos || []).map((g) => ({ ...g, entradas: (g.entradas || []).filter((e) => noArq.has(e.id)) })) });
    const w = camp().wiki;
    let novas = 0;
    w.etapas = w.etapas || [];
    for (const et of nova.etapas || []) if (!w.etapas.some((x) => x.id === et.id) && (lido.wiki.etapas || []).some((x) => x.id === et.id)) { w.etapas.push(et); novas++; }
    for (const s of nova.secoes) {
      if (!secArq.has(s.id)) continue;
      const meu = w.secoes.find((x) => x.id === s.id);
      const cats = s.categorias.filter((k) => catArq.has(s.id + '/' + k.id)).map(soDoArquivo);
      if (!meu) { w.secoes.push({ ...s, categorias: cats }); novas += cats.reduce((n, k) => n + k.entradas.length + k.grupos.reduce((m, g) => m + g.entradas.length, 0), 0); continue; }
      for (const k of cats) {
        const mk = meu.categorias.find((x) => x.id === k.id);
        if (!mk) { meu.categorias.push(k); novas += k.entradas.length + k.grupos.reduce((m, g) => m + g.entradas.length, 0); continue; }
        const ids = new Set([...mk.entradas, ...(mk.grupos || []).flatMap((g) => g.entradas)].map((x) => x.id));
        for (const e of k.entradas) if (!ids.has(e.id)) (mk.entradas.push(e), novas++);
      }
    }
    RPG.toast(novas ? `Importado: ${novas} entrada(s) nova(s).` : 'Nada novo para importar (tudo já existe aqui).');
    depois();
  }

  function render(container, o) {
    const est = o.estado; // { sec, cat, edit }
    // ícone da seção na tela inicial da Wiki (só enfeite; escolhido pelo tipo ou pelo nome)
    const iconeSecao = (s) => {
      const n = RPG.norm((s.nome || '') + ' ' + (s.id || ''));
      const mapa = [[/magia/, '✨'], [/raca|racas/, '🧬'], [/equip|arma|ataque|item/, '⚔️'], [/viage|vila|mapa|lugar|local/, '🗺️'], [/personag|npc/, '👤'], [/miss/, '📜'], [/event/, '⚡'], [/profis/, '🛠️'], [/perig|inimig|criatur|monstr/, '☠️']];
      const t = s.tipo === 'magias' ? '✨' : s.tipo === 'pactos' ? '😈' : s.tipo === 'racas' ? '🧬' : s.id === 'implantes' ? '🦾' : s.id === 'tracos' ? '🎭' : s.id === 'sangromancia' ? '🩸' : '';
      const m = mapa.find(([re]) => re.test(n));
      return t || (m ? m[1] : '📖');
    };
    // ----- desfazer: guarda "fotos" da Wiki a cada alteração (aguarda 0,7 s de calma) -----
    const salvarOriginal = o.mudou;
    const foto = () => JSON.stringify(camp().wiki);
    if (!est.hist || !est.hist.length || est.hist[est.hist.length - 1] !== foto()) est.hist = [foto()];
    const fotografar = () => {
      est.tFoto = null;
      const f = foto();
      if (f !== est.hist[est.hist.length - 1]) est.hist.push(f);
      while (est.hist.length > 20 || (est.hist.length > 4 && est.hist.reduce((n, x) => n + x.length, 0) > 40e6)) est.hist.shift();
    };
    o = Object.assign({}, o, {
      mudou: () => {
        clearTimeout(est.tFoto);
        est.tFoto = setTimeout(fotografar, 700);
        salvarOriginal();
      },
    });
    const desfazer = () => {
      clearTimeout(est.tFoto);
      fotografar();
      if (est.hist.length < 2) return RPG.toast('Nada para desfazer.');
      est.hist.pop();
      camp().wiki = JSON.parse(est.hist[est.hist.length - 1]);
      est.edit = null;
      est.snaps = {};
      salvarOriginal();
      RPG.toast('Alteração desfeita.');
      render(container, o);
    };
    RPG.wiki._desfazer = desfazer;
    const wiki = camp().wiki;
    if (!achaSecao(est.sec)) {
      est.sec = null;
      est.cat = null;
      est.edit = null;
      est.snaps = {};
    }
    const nav = h('nav', { class: 'wiki-nav', 'aria-label': 'Seções da Wiki' });
    const main = h('div', { class: 'wiki-main' });
    main.addEventListener('click', (ev) => {
      const d = ev.target.closest && ev.target.closest('.wiki-entradas .we-desc');
      if (d) d.classList.toggle('aberto'); // descrições longas: 3 linhas; clique para ver tudo
    });
    container.replaceChildren(h('div', { class: 'wiki sem-nav' }, main)); // sem árvore lateral: as seções são cards

    const sec = () => achaSecao(est.sec);
    const cat = () => {
      const s = sec();
      return s ? s.categorias.find((c) => c.id === est.cat) || null : null;
    };
    est.abertas = Array.isArray(est.abertas) ? est.abertas : [];
    const aberta = (id) => est.abertas.includes(id) || (est.sec === id && !!est.cat);
    const ir = (s, c) => {
      if (s && !est.abertas.includes(s)) est.abertas.push(s);
      est.sec = s;
      est.cat = c || null;
      est.edit = null;
      est.snaps = {};
      tudo();
    };

    // Registro de Viagens: "+ Nova categoria" pergunta que tipo de local será criado
    function escolherTipoCategoria(s) {
      let fechar = () => {};
      const opcoes = [
        ['lugar', 'Externo', 'Área aberta que aparece no Mapa: praças, shoppings, ruas, avenidas, estádios, cavernas, lagos… (locais grandes). Pode ser marcada como zona.'],
        ['ponto', 'Local', 'Lojas, casas, tavernas, galpões, becos… Ficam dentro de um Externo.'],
      ];
      const criar = (tipo, nome) => {
        fechar();
        const c = { id: uid(), nome, restrita: false, tipoLocal: tipo, entradas: [] };
        s.categorias.push(c);
        o.mudou();
        ir(s.id, c.id);
      };
      const corpo = h(
        'div',
        { class: 'tipos tipos-local' },
        h('p', { class: 'dica' }, 'Que tipo de local você vai criar nesta categoria?'),
        opcoes.map(([tipo, nome, desc]) =>
          h('button', { type: 'button', class: 'tipo', onClick: () => criar(tipo, nome === 'Externo' ? 'Externos' : 'Locais') }, h('div', { class: 'tipo-txt' }, h('strong', {}, ICONE_TIPO[tipo] + ' ' + nome), h('span', {}, desc)))
        )
      );
      fechar = RPG.modal({ titulo: 'Nova categoria', corpo, botoes: [{ texto: 'Cancelar' }] });
    }
    const secoesVisiveis = () => wiki.secoes.filter((s) => s.tipo !== 'eventos' && !(s.tipo === 'racas' && !RPG.origem().ativo));
    // O catálogo da Fauna mora na Wiki: dentro da seção "Fauna", se existir; senão numa entrada própria
    const ehFauna = (s) => RPG.norm(s.nome || '') === 'fauna';
    const temSecaoFauna = () => secoesVisiveis().some(ehFauna);
    const catalogoFauna = () => {
      const caixa = h('div', {});
      main.append(caixa);
      RPG.fauna.render(caixa, camp());
    };
    function desenharNav() {
      nav.replaceChildren(
        ...secoesVisiveis().map((s) => {
          const plana = !!s.plana && s.categorias.length > 0; // seção sem subcategorias (ex.: Armas): abre direto
          const comSub = s.tipo !== 'racas' && !plana; // as raças são vistas na janela central, não na árvore
          const ab = comSub && aberta(s.id);
          return h(
            'div',
            { class: 'wn-secao' + (ab ? ' aberta' : '') },
            h(
              'button',
              {
                type: 'button',
                class: 'wn-sec' + (est.sec === s.id && (!est.cat || !comSub) ? ' ativo' : ''),
                ...(comSub ? { 'aria-expanded': String(ab) } : {}),
                onClick: () => {
                  const ativa = est.sec === s.id && !est.cat;
                  if (comSub && ab && ativa) {
                    est.abertas = est.abertas.filter((x) => x !== s.id);
                    desenharNav();
                  } else if (plana) ir(s.id, s.categorias[0].id);
                  else ir(s.id);
                },
              },
              h('span', { class: 'wn-seta', 'aria-hidden': 'true' }, comSub ? (ab ? '▾' : '▸') : ''),
              s.nome || 'Sem nome'
            ),
            ab
              ? s.categorias.map((c) =>
                  h(
                    'button',
                    { type: 'button', class: 'wn-cat' + (est.sec === s.id && est.cat === c.id ? ' ativo' : ''), onClick: () => ir(s.id, c.id) },
                    c.nome || 'Sem nome'
                  )
                )
              : null
          );
        }),
        ...(temSecaoFauna() ? [] : [h('div', { class: 'wn-secao' }, h('button', { type: 'button', class: 'wn-sec' + (est.sec === '@fauna' ? ' ativo' : ''), onClick: () => ir('@fauna') }, h('span', { class: 'wn-seta', 'aria-hidden': 'true' }), 'Fauna'))]),
        h(
          'button',
          {
            type: 'button',
            class: 'btn pequeno',
            onClick: () => {
              const s = { id: uid(), nome: 'Nova seção', tipo: 'geral', categorias: [] };
              wiki.secoes.push(s);
              o.mudou();
              ir(s.id);
            },
          },
          '+ Nova seção'
        )
      );
    }

    const campoNome = (obj, classe, aoMudar) =>
      h('input', {
        type: 'text',
        class: classe,
        value: obj.nome,
        'aria-label': 'Nome',
        onInput: (e) => {
          obj.nome = e.target.value;
          o.mudou();
          desenharNav();
          if (aoMudar) aoMudar();
        },
      });

    // Tela inicial da Wiki: uma seção = um card
    function visaoHome() {
      const total = (s) => s.categorias.reduce((a, c) => a + c.entradas.length + (c.grupos || []).reduce((b, g) => b + g.entradas.length, 0), 0);
      main.append(
        h('header', { class: 'wiki-cab' }, h('div', { class: 'wiki-cab-t' }, h('span', { class: 'etq' }, 'Wikis'), h('h2', { class: 'wiki-titulo-fixo' }, 'Escolha uma seção'))),
        h(
          'div',
          { class: 'wiki-cats wiki-home' },
          secoesVisiveis().map((s) => {
            const plana = !!s.plana && s.categorias.length > 0;
            const n = total(s);
            const sub = plana ? '' : s.tipo === 'racas' ? (s.categorias.length === 1 ? '1 ' + RPG.origem().nome.toLowerCase() : `${s.categorias.length} ${RPG.origem().plural.toLowerCase()}`) : s.categorias.map((c) => c.nome).filter(Boolean).join(' · ');
            return h(
              'button',
              { type: 'button', class: 'wiki-cat-card wiki-sec-card', onClick: () => (plana ? ir(s.id, s.categorias[0].id) : ir(s.id)) },
              h('i', { class: 'sec-ico', 'aria-hidden': 'true' }, iconeSecao(s)),
              h('strong', {}, s.nome || 'Sem nome'),
              h('span', {}, [sub, n === 1 ? '1 entrada' : `${n} entradas`].filter(Boolean).join(' · ')),
              h('em', { class: 'sec-n', title: n === 1 ? '1 entrada' : `${n} entradas` }, String(n))
            );
          }),
          temSecaoFauna() ? null : h('button', { type: 'button', class: 'wiki-cat-card wiki-sec-card', onClick: () => ir('@fauna') },
            h('i', { class: 'sec-ico', 'aria-hidden': 'true' }, '🐟'), h('strong', {}, 'Fauna'), h('span', {}, 'Aquática')),
          h(
            'button',
            {
              type: 'button',
              class: 'wiki-cat-card wiki-sec-card nova',
              onClick: () => {
                const s = { id: uid(), nome: 'Nova seção', tipo: 'geral', categorias: [] };
                wiki.secoes.push(s);
                o.mudou();
                ir(s.id);
              },
            },
            h('i', { class: 'sec-ico', 'aria-hidden': 'true' }, '＋'),
            h('strong', {}, 'Nova seção')
          )
        )
      );
    }

    function visaoSecao(s) {
      main.append(
        h(
          'header',
          { class: 'wiki-cab' },
          h('div', { class: 'wiki-cab-t' }, campoNome(s, 'wiki-titulo')),
          h(
            'button',
            {
              type: 'button',
              class: 'btn perigo-suave',
              onClick: async () => {
                const n = s.categorias.reduce((a, c) => a + c.entradas.length, 0);
                const msg = n ? `Excluir a seção "${s.nome}" e as ${n} entradas dela? Fichas que já usaram essas entradas não mudam.` : `Excluir a seção "${s.nome}"?`;
                if (!(await RPG.confirmar(msg, 'Excluir'))) return;
                wiki.secoes.splice(wiki.secoes.indexOf(s), 1);
                est.sec = null;
                o.mudou();
                tudo();
              },
            },
            'Excluir seção'
          )
        ),
        h('p', { class: 'dica' }, 'Tipo: ' + (TIPOS[s.tipo] || TIPOS.geral)),
        s.categorias.length
          ? h(
              'div',
              { class: 'wiki-cats' },
              s.categorias.map((c) =>
                h(
                  'button',
                  { type: 'button', class: 'wiki-cat-card' + (s.tipo === 'racas' ? ' raca' : s.tipo === 'pactos' ? ' raca demonio' : '') + (c.mecanica ? ' mecanica' : ''), onClick: () => ir(s.id, c.id) },
                  s.tipo === 'racas' ? (c.entradas[0] && c.entradas[0].imagem ? h('img', { class: 'wcc-img', src: c.entradas[0].imagem, alt: '' }) : h('div', { class: 'wcc-img vazio-img' }, (c.nome || '?').charAt(0).toUpperCase())) : null,
                  s.tipo === 'pactos' ? (c.demonio && c.demonio.imagem ? h('img', { class: 'wcc-img', src: c.demonio.imagem, alt: '' }) : h('div', { class: 'wcc-img vazio-img' }, '😈')) : null,
                  h('strong', {}, c.nome || 'Sem nome'),
                  h(
                    'span',
                    {},
                    s.tipo === 'racas'
                      ? (c.grupos || []).map((g) => `${g.nome} (${g.entradas.length})`).join(' · ') || 'Sem listas'
                      : s.tipo === 'pactos'
                        ? [(c.demonio && c.demonio.pacto) || 'Sem pacto', c.entradas.length === 1 ? '1 magia' : `${c.entradas.length} magias`].join(' · ')
                        : (c.mecanica ? '🧬 Mecânica de raça · ' : '') + (c.entradas.length === 1 ? '1 entrada' : `${c.entradas.length} entradas`)
                  )
                )
              )
            )
          : h('p', { class: 'vazio' }, s.tipo === 'racas' ? 'Ainda não há ' + RPG.origem().plural.toLowerCase() + '. Crie a primeira.' : s.tipo === 'pactos' ? 'Ainda não há demônios. Crie o primeiro.' : 'Esta seção ainda não tem categorias. Crie a primeira.'),
        h(
          'button',
          {
            type: 'button',
            class: 'btn primario',
            onClick: () => {
              if (s.id === 'viagens') return escolherTipoCategoria(s);
              const c = s.tipo === 'racas' ? RPG.modelo.racaNova() : s.tipo === 'pactos' ? { id: uid(), nome: 'Novo demônio', restrita: false, demonio: { imagem: '', pacto: '', descricao: '', cor: '#d9531e', imagemFx: [{ k: 'chamas', f: 2 }] }, entradas: [] } : { id: uid(), nome: 'Nova categoria', restrita: false, entradas: [] };
              s.categorias.push(c);
              o.mudou();
              ir(s.id, c.id);
              if (s.tipo === 'racas') (est.edit = c.entradas[0].id), desenharMain();
            },
          },
          s.tipo === 'racas' ? '+ Nova ' + RPG.origem().nome.toLowerCase() : s.tipo === 'pactos' ? '+ Novo demônio' : '+ Nova categoria'
        )
      );
    }

    // ----- Pactos: demônio (PNG transparente + efeitos) e grimório -----
    function abrirGrimorio(c, e) {
      if (!RPG.grimorio) return RPG.toast('O grimório não carregou.');
      RPG.grimorio.abrir({ nome: c.nome, demonio: c.demonio || {}, magias: c.entradas, inicial: e && e.id });
    }
    // lê a imagem MANTENDO a transparência (WebP/PNG), sem converter em JPEG
    async function lerPngTransparente(file, max = 1100) {
      const url = URL.createObjectURL(file);
      try {
        const im = await RPG.carregarImg(url);
        const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.naturalWidth * k));
        cv.height = Math.max(1, Math.round(im.naturalHeight * k));
        const g = cv.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, 0, 0, cv.width, cv.height);
        const u = cv.toDataURL('image/webp', 0.92);
        return u.startsWith('data:image/webp') ? u : cv.toDataURL('image/png');
      } finally { URL.revokeObjectURL(url); }
    }
    function demonioEditor(c) {
      if (!c.demonio) c.demonio = { imagem: '', pacto: '', descricao: '', cor: '#d9531e', imagemFx: [{ k: 'chamas', f: 2 }] };
      const d = c.demonio;
      const arq = h('input', { type: 'file', accept: 'image/png,image/webp,image/*', class: 'oculto', onChange: async (ev) => {
        const f = ev.target.files[0];
        if (!f) return;
        try { d.imagem = await lerPngTransparente(f); delete d.imagemOrig; o.mudou(); desenhar(); } catch (err) { RPG.toast('Não consegui ler essa imagem.'); }
      } });
      const raiz = h('section', { class: 'demonio-ed' });
      const forca = () => (d.imagemFx && d.imagemFx[0] ? d.imagemFx[0].f : 2);
      const desenhar = () =>
        raiz.replaceChildren(
          h('div', { class: 'demo-prev', style: `--brilho:${d.cor || '#d9531e'}` },
            d.imagem ? [h('img', { src: d.imagem, alt: '' }), ...RPG.fxCamadas(d.imagemFx)] : h('div', { class: 'demo-vazio' }, 'sem PNG')),
          h('div', { class: 'demo-campos' },
            h('label', { class: 'we-linha' }, 'Nome do pacto ', h('input', { type: 'text', value: d.pacto || '', placeholder: 'ex.: Corrente Punitiva', onInput: (ev) => { d.pacto = ev.target.value; o.mudou(); } })),
            h('label', { class: 'we-linha' }, 'Sobre o demônio ', h('textarea', { class: 'we-desc-in', rows: 3, placeholder: 'Quem é, o que oferece, o que cobra…', onInput: (ev) => { d.descricao = ev.target.value; o.mudou(); } }, d.descricao || '')),
            h('label', { class: 'we-linha we-cor' }, 'Cor do brilho ', h('input', { type: 'color', value: d.cor || '#d9531e', onInput: (ev) => { d.cor = ev.target.value; o.mudou(); const p = raiz.querySelector('.demo-prev'); if (p) p.style.setProperty('--brilho', d.cor); } })),
            h('div', { class: 'we-img-btn' },
              h('button', { type: 'button', class: 'btn pequeno', onClick: () => arq.click() }, d.imagem ? 'Trocar PNG' : 'Carregar PNG do demônio'),
              d.imagem ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => { d.imagem = ''; delete d.imagemOrig; o.mudou(); desenhar(); } }, 'Remover') : null,
              h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => abrirGrimorio(c, null) }, '📖 Abrir grimório')),
            h('div', { class: 'demo-fx' },
              h('strong', {}, 'Efeitos do demônio'),
              h('div', { class: 'aj-fx-lista' }, ...RPG.FX.map((x) => { const on = (d.imagemFx || []).find((y) => y.k === x.k); return h('button', { type: 'button', class: 'aj-fx-bt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onClick: () => { const f = forca(); d.imagemFx = on ? d.imagemFx.filter((y) => y.k !== x.k) : [...(d.imagemFx || []), { k: x.k, f }]; if (!d.imagemFx.length) delete d.imagemFx; o.mudou(); desenhar(); } }, x.n); })),
              (d.imagemFx || []).length ? h('label', { class: 'aj-linha' }, h('span', {}, 'Força'), h('input', { type: 'range', min: '1', max: '3', step: '1', value: String(forca()), onInput: (ev) => { const v = parseInt(ev.target.value, 10); d.imagemFx.forEach((y) => (y.f = v)); o.mudou(); raiz.querySelectorAll('.demo-prev .fxi').forEach((el) => el.style.setProperty('--f', v)); } })) : null)),
          arq
        );
      desenhar();
      return raiz;
    }

    function visaoCategoria(s, c) {
      const ehRaca = s.tipo === 'racas';
      if (ehRaca && !c.entradas.length) c.entradas.push({ id: uid(), nome: c.nome, pericia: '', descricao: '', campos: [], permite: [] });
      const raca = ehRaca ? c.entradas[0] : null; // a entrada da própria raça
      const restritasDisponiveis = [];
      for (const x of wiki.secoes) if (x.tipo === 'ataques') for (const k of x.categorias) if (k.restrita) restritasDisponiveis.push(k);

      main.append(
        h(
          'header',
          { class: 'wiki-cab' },
          h(
            'div',
            { class: 'wiki-cab-t' },
            ehRaca ? campoNome(raca, 'wiki-titulo', () => ((c.nome = raca.nome), desenharNav())) : campoNome(c, 'wiki-titulo')
          ),
          s.plana ? null : menuMais([
            {
              txt: ehRaca ? 'Excluir raça' : s.tipo === 'pactos' ? 'Excluir demônio' : 'Excluir categoria',
              perigo: true,
              fn: async () => {
                const msg = ehRaca
                  ? `Excluir a raça "${c.nome}" com todas as listas e entradas dela? Fichas que já usam não mudam.`
                  : c.entradas.length ? `Excluir a categoria "${c.nome}" e as ${c.entradas.length} entradas dela?` : `Excluir a categoria "${c.nome}"?`;
                if (!(await RPG.confirmar(msg, 'Excluir'))) return;
                s.categorias.splice(s.categorias.indexOf(c), 1);
                est.cat = null;
                o.mudou();
                tudo();
              },
            },
          ])
        )
      );
      if (ehRaca && raca && RPG.modelo.especsDaRaca) {
        // 📋 resumo: o que a raça entrega na ficha (e se alguma lista está vazia)
        const ativas = RPG.modelo.especsDaRaca(raca).filter((sp) => (sp.tipo === 'lista' || sp.tipo === 'ataques') && (sp.categoriaWiki || sp.grupoWiki));
        const itensDe = (sp) => {
          const sec = wiki.secoes.find((x) => x.id === sp.secaoWiki);
          const cat = sec && sec.categorias.find((k) => k.id === sp.categoriaWiki);
          if (!cat) return [];
          if (sp.grupoWiki) return ((cat.grupos || []).find((g) => g.id === sp.grupoWiki) || { entradas: [] }).entradas;
          return doRaca(sec, cat.entradas, raca, cat);
        };
        main.append(
          h('section', { class: 'raca-recebe' },
            h('strong', {}, '📋 Mecânicas que esta raça recebe na ficha'),
            ...(ativas.length
              ? ativas.map((sp) => {
                  const it = itensDe(sp);
                  const como = sp.escolherUm ? 'escolhe 1' : sp.opcional ? 'escolhe 1 ou pula' : 'livre';
                  return h('p', { class: 'raca-recebe-l' + (it.length ? '' : ' vazia') }, h('b', {}, sp.titulo || 'Lista'), ` (${como}): `, it.length ? it.map((x) => x.nome).join(', ') : '⚠ vazia, nenhum item disponível para esta raça');
                })
              : [h('p', { class: 'dica' }, 'Nenhuma ainda.')]),
            h('p', { class: 'dica' }, 'Para trocar as listas: Editar a raça › aba Listas. Para criar itens numa lista da raça: use "+ Nova entrada" abaixo.')
          )
        );
      }
      if (s.id === 'viagens')
        main.append(
          h(
            'label',
            { class: 'we-linha wiki-tipo-local' },
            'Tipo das entradas desta categoria ',
            h('select', { class: 'sel', onChange: (ev) => ((c.tipoLocal = ev.target.value), o.mudou(), tudo()) }, TIPOS_LOCAL.filter(([v]) => !['interno', 'bairro'].includes(v) || tipoLocal(s, c) === v).map(([v, n]) => h('option', { value: v, selected: tipoLocal(s, c) === v }, n))),
            h('span', { class: 'dica' }, ' Externo: praça, rua, caverna… (vai no Mapa) · Local: loja, casa, taverna, galpão… (fica dentro de um Externo)')
          )
        );
      if (s.tipo === 'ataques' && !s.plana)
        main.append(
          h(
            'label',
            { class: 'chk wiki-restrita' },
            h('input', { type: 'checkbox', checked: !!c.restrita, onChange: (e) => ((c.restrita = e.target.checked), o.mudou()) }),
            ' Restrita: só raças que permitirem esta categoria podem usá-la (ex.: Implantes de Ataque)'
          )
        );

      if (s.tipo === 'magias')
        main.append(
          h(
            'label',
            { class: 'chk wiki-restrita' },
            h('input', { type: 'checkbox', checked: !!c.mecanica, onChange: (e) => { if (e.target.checked) c.mecanica = true; else delete c.mecanica; o.mudou(); tudo(); } }),
            ' Mecânica de raça: só as raças marcadas em cada magia escolhem estas magias na criação do personagem (ex.: Sangromancia). Elas não aparecem nas listas gerais de Magias.'
          )
        );
      if (s.tipo === 'pactos') main.append(demonioEditor(c));

      const redes = [];
      const todas = () => redes.forEach((f) => f());

      // uma lista de entradas com o botão "+ Nova entrada" (serve para a categoria e para cada grupo)
      function blocoLista(entradas, grupo) {
        const traco = !!(grupo && grupo.janela) || s.tipo === 'profissoes' || s.id === 'tracos'; // itens de uma janela (ex.: Traços): só nome, descrição e bônus
        const lista = h('div', { class: 'wiki-entradas' });
        const desenhar = () => {
          lista.replaceChildren(...entradas.map((e) => cartao(s, c, e, todas, restritasDisponiveis, !!grupo, entradas, traco)));
          const emEdicao = entradas.find((e) => e.criatura && est.edit === e.id);
          if (emEdicao && est.janelaCr !== emEdicao.id) setTimeout(() => janelaCriatura(s, c, emEdicao, todas), 0);
          const emEdicaoG = entradas.find((e) => !e.criatura && est.edit === e.id);
          if (emEdicaoG && !(est.janelaEnt && est.janelaEnt.id === emEdicaoG.id)) setTimeout(() => janelaEntrada(s, c, emEdicaoG, todas, restritasDisponiveis, !!grupo, traco), 0);
          if (!entradas.length) lista.append(h('button', { type: 'button', class: 'vazio-add', onClick: () => novo.click() }, h('span', { class: 'mais' }, '+'), h('span', {}, 'Nenhuma entrada ainda. Clique para criar a primeira.')));
        };
        redes.push(desenhar);
        const novo = h(
          'button',
          {
            type: 'button',
            class: 'btn primario',
            onClick: () => {
              if (ESPECIAIS.includes(s.tipo)) return janelaEspecial(s, { id: uid(), nome: '', pericia: '', descricao: '', campos: [], permite: [] }, true, entradas, todas);
              const e = { id: uid(), nome: 'Nova entrada', pericia: '', descricao: '', campos: [], permite: [] };
              if (c.racaDona && (s.tipo === 'mecanicas' || s.tipo === 'magias')) e.usa = [c.racaDona]; // lista criada no construtor de raças: já nasce liberada para a raça dona
              if (s.tipo === 'perigos') (e.nome = 'Nova criatura'), (e.criatura = RPG.modelo.criaturaVazia());
              if ((s.tipo === 'ataques' && c.id !== 'itens') || s.tipo === 'magias' || s.tipo === 'pactos' || (s.tipo === 'mecanicas' && !traco) || (grupo && !traco)) e.campos = [{ id: uid(), rotulo: 'Dano', valor: '' }, { id: uid(), rotulo: 'Tipo', valor: '' }];
              entradas.push(e);
              est.edit = e.id;
              (est.novos = est.novos || {})[e.id] = true;
              o.mudou();
              todas();
            },
          },
          s.tipo === 'personagens' ? '+ Novo personagem' : s.tipo === 'missoes' ? '+ Nova missão' : s.tipo === 'eventos' ? '+ Novo evento' : s.tipo === 'noticias' ? '+ Novo aviso' : '+ Nova entrada'
        );
        desenhar();
        if (s.tipo === 'perigos') {
          const ORD = {
            nome: ['Nome (A → Z)', (a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt', { sensitivity: 'base' })],
            nomeZ: ['Nome (Z → A)', (a, b) => (b.nome || '').localeCompare(a.nome || '', 'pt', { sensitivity: 'base' })],
            vida: ['Vida (maior primeiro)', (a, b) => (b.criatura.vida || 0) - (a.criatura.vida || 0)],
            vidaM: ['Vida (menor primeiro)', (a, b) => (a.criatura.vida || 0) - (b.criatura.vida || 0)],
            ini: ['Iniciativa (maior primeiro)', (a, b) => (b.criatura.iniciativa || 0) - (a.criatura.iniciativa || 0)],
            arm: ['Armadura (maior primeiro)', (a, b) => (b.criatura.armadura || 0) - (a.criatura.armadura || 0)],
          };
          const seletor = h(
            'select',
            {
              class: 'sel', 'aria-label': 'Ordenar criaturas',
              onChange: (ev) => {
                const f = ORD[ev.target.value];
                if (!f) return;
                const ord = entradas.filter((e) => e.criatura).sort(f[1]);
                let k = 0;
                entradas.forEach((e, ix) => { if (e.criatura) entradas[ix] = ord[k++]; });
                o.mudou();
                todas();
              },
            },
            h('option', { value: '' }, '⇅ Ordenar criaturas por…'),
            ...Object.entries(ORD).map(([v, [t]]) => h('option', { value: v }, t))
          );
          return [h('div', { class: 'wiki-ordem-barra' }, novo, seletor, h('small', { class: 'dica' }, 'Ou use ◀ ▶ no cartão para mover uma criatura.')), lista];
        }
        if (s.tipo === 'ataques' && !grupo) {
          // armas e itens: ordenar por nome, dano ou tipo (a ordem manual é com ◀ ▶ no cartão)
          const txt = (v) => String(v == null ? '' : v);
          const campoDe = (e, re) => ((e.campos || []).find((k) => re.test(txt(k.rotulo).trim().toLowerCase())) || {}).valor;
          const danoMedio = (e) => {
            const v = txt(campoDe(e, /^dano/)).toLowerCase().replace(',', '.');
            const m = v.match(/(\d+)\s*d\s*(\d+)\s*([+-]\s*\d+)?/);
            if (m) return parseInt(m[1], 10) * (parseInt(m[2], 10) + 1) / 2 + (m[3] ? parseInt(m[3].replace(/\s/g, ''), 10) : 0);
            const n = v.match(/\d+(\.\d+)?/);
            return n ? parseFloat(n[0]) : 0;
          };
          const tipoDe = (e) => txt(campoDe(e, /^tipo/) || e.tag).trim();
          const porNome = (a, b) => txt(a.nome).localeCompare(txt(b.nome), 'pt', { sensitivity: 'base' });
          const ORD = {
            nome: ['Alfabética (A → Z)', porNome],
            nomeZ: ['Alfabética (Z → A)', (a, b) => porNome(b, a)],
            tipo: ['Tipo (A → Z)', (a, b) => tipoDe(a).localeCompare(tipoDe(b), 'pt', { sensitivity: 'base' }) || porNome(a, b)],
          };
          if (c.id !== 'itens') {
            ORD.dano = ['Dano (maior primeiro)', (a, b) => danoMedio(b) - danoMedio(a) || porNome(a, b)];
            ORD.danoM = ['Dano (menor primeiro)', (a, b) => danoMedio(a) - danoMedio(b) || porNome(a, b)];
          }
          const rotulo = c.id === 'itens' ? 'itens' : 'armas';
          const seletor = h(
            'select',
            {
              class: 'sel', 'aria-label': 'Ordenar ' + rotulo,
              onChange: (ev) => {
                const v = ev.target.value;
                ev.target.value = '';
                if (v === 'manual') return RPG.toast('Ordem manual: use ◀ ▶ no cartão para mover.');
                const f = ORD[v];
                if (!f) return;
                const ord = entradas.slice().sort(f[1]);
                ord.forEach((e, ix) => (entradas[ix] = e));
                o.mudou();
                todas();
              },
            },
            h('option', { value: '' }, '⇅ Ordenar ' + rotulo + ' por…'),
            ...Object.entries(ORD).map(([v, [t]]) => h('option', { value: v }, t)),
            h('option', { value: 'manual' }, '✋ Manual (◀ ▶ no cartão)')
          );
          return [h('div', { class: 'wiki-ordem-barra' }, novo, seletor, h('small', { class: 'dica' }, 'Ou use ◀ ▶ no cartão para mover um item.')), lista];
        }
        return [novo, lista];
      }

      let livroRaca = null, conteudoRaca = null;
      if (ehRaca) {
        const caixa = h('div', { class: 'raca-caixa' });
        redes.push(() => caixa.replaceChildren(est.edit === raca.id ? formulario(s, c, raca, todas, restritasDisponiveis, false) : cartaoRaca(raca, todas, c)));
        todas();
        if (RPG.racaPagina && RPG.racaPagina.arte) {
          // "livro": ilustração grande à direita (engrenagem ⚙ para opacidade/efeitos) e o conteúdo ao lado
          livroRaca = h('div', { class: 'rc-livro' });
          conteudoRaca = h('div', { class: 'rc-conteudo' }, caixa);
          const arteRaca = RPG.racaPagina.arte(raca, () => o.mudou());
          livroRaca.append(arteRaca, conteudoRaca);
          main.append(livroRaca);
          redes.push(() => arteRaca.atualizar());
          arteRaca.atualizar();
        } else main.append(caixa);
      } else main.append(...blocoLista(c.entradas, null));

      // Página da raça (1.59): abas Visão geral · Mecânicas (cards) · Criação · Estados; as "listas da raça" antigas ficam na aba Mecânicas
      let paginaRaca = null;
      if (ehRaca && c.entradas[0] && RPG.racaPagina) {
        paginaRaca = RPG.racaPagina.criar({ raca: c.entradas[0], cat: c, est, ir });
        (conteudoRaca || main).append(paginaRaca);
        paginaRaca.mostrarInicial();
      }

      // Listas da raça, em janelas recolhíveis. Listas com o mesmo "janela" (ex.: Traços Positivos e Negativos)
      // ficam juntas numa janela só, lado a lado.
      if (ehRaca) {
        const botaoExcluir = (g) =>
          menuMais([
            {
              txt: 'Excluir lista',
              perigo: true,
              fn: async () => {
                const msg = g.entradas.length ? `Excluir a lista "${g.nome}" e as ${g.entradas.length} entradas dela?` : `Excluir a lista "${g.nome}"?`;
                const ehTr = g.id === 'tracos-positivos' || g.id === 'tracos-negativos';
                const aviso = ehTr ? '\n\nAtenção: a ficha usa esta lista no quadro "Traços". Se excluir, crie outra chamada "Traço Positivo"/"Traço Negativo" (ou use a janela original) para os traços continuarem aparecendo.' : '';
                if (!(await RPG.confirmar(msg + aviso, 'Excluir'))) return;
                c.grupos.splice(c.grupos.indexOf(g), 1);
                o.mudou();
                tudo();
              },
            },
          ]);
        const contador = (g) => {
          const el = h('span', { class: 'wiki-cont', title: 'Entradas nesta lista' }, String(g.entradas.length));
          redes.push(() => (el.textContent = String(g.entradas.length)));
          return el;
        };
        const indice = [];
        const nomeIn = (obj, classe) =>
          h('input', {
            type: 'text', class: classe, value: obj.nome, 'aria-label': 'Nome da lista',
            onClick: (ev) => ev.stopPropagation(),
            onKeydown: (ev) => ev.stopPropagation(),
            onInput: (ev) => {
              obj.nome = ev.target.value;
              RPG.modelo.sincronizarTitulos(camp(), c.id, obj);
              o.mudou();
            },
          });
        const feitos = new Set();
        for (const g of c.grupos || []) {
          if (feitos.has(g)) continue;
          if (g.janela) {
            const irmaos = c.grupos.filter((x) => x.janela === g.janela);
            irmaos.forEach((x) => feitos.add(x));
            const titulo = h('input', {
              type: 'text', class: 'wiki-grupo-nome', value: g.janela, 'aria-label': 'Nome da janela',
              onClick: (ev) => ev.stopPropagation(),
              onKeydown: (ev) => ev.stopPropagation(),
              onInput: (ev) => irmaos.forEach((x) => ((x.janela = ev.target.value), o.mudou())),
            });
            const detJ = h(
                'details',
                { class: 'wiki-grupo wiki-janela', open: true },
                h('summary', {}, titulo),
                h(
                  'div',
                  { class: 'wiki-janela-corpo' },
                  irmaos.map((x) =>
                    h('section', { class: 'wiki-coluna' }, h('div', { class: 'wiki-coluna-cab' }, nomeIn(x, 'wiki-coluna-nome'), contador(x), botaoExcluir(x)), ...blocoLista(x.entradas, x))
                  )
                )
              );
            main.append(detJ);
            indice.push({ nome: g.janela, el: detJ });
            continue;
          }
          feitos.add(g);
          const [novoB, listaB] = blocoLista(g.entradas, g);
          novoB.className = 'btn pequeno primario';
          novoB.addEventListener('click', (ev) => ev.preventDefault()); // dentro do título: não recolhe a lista
          const detG = h('details', { class: 'wiki-grupo', open: true }, h('summary', {}, nomeIn(g, 'wiki-grupo-nome'), contador(g), novoB, botaoExcluir(g)), listaB);
          main.append(detG);
          indice.push({ nome: g.nome, el: detG });
        }
        main.append(
          h(
            'button',
            {
              type: 'button',
              class: 'btn pequeno',
              onClick: () => {
                (c.grupos = c.grupos || []).push({ id: uid(), nome: 'Nova lista', entradas: [] });
                o.mudou();
                tudo();
              },
            },
            '+ Nova lista (ex.: Implantes, Mecânicas)'
          )
        );
        if (indice.length > 1) {
          const barra = h(
            'nav',
            { class: 'wiki-indice', 'aria-label': 'Listas desta raça' },
            h('span', { class: 'wi-t' }, 'Ir para'),
            ...indice.map((x) => h('button', { type: 'button', class: 'wi-link', onClick: () => ((x.el.open = true), x.el.scrollIntoView({ behavior: 'smooth', block: 'start' })) }, x.nome || 'Lista')),
            h('span', { class: 'wi-sp' }),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => indice.forEach((x) => (x.el.open = false)) }, 'Recolher tudo'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => indice.forEach((x) => (x.el.open = true)) }, 'Expandir tudo')
          );
          main.insertBefore(barra, indice[0].el);
        }
        // tudo o que foi acrescentado depois da página nova (listas antigas, índice, "+ Nova lista") vai para a aba Mecânicas
        if (paginaRaca) {
          const resto = [];
          for (let n = (livroRaca || paginaRaca).nextSibling; n; n = n.nextSibling) resto.push(n);
          if (resto.length) { paginaRaca.legado.hidden = false; paginaRaca.legado.append(...resto); }
        }
      }
    }

    // menu "⋯": ações raras ou perigosas (excluir…) ficam fora do clique fácil
    function menuMais(itens) {
      const lista = h('div', { class: 'menu-mais-lista', hidden: true });
      const botao = h('button', { type: 'button', class: 'btn pequeno menu-mais-btn', 'aria-haspopup': 'true', 'aria-label': 'Mais ações', title: 'Mais ações' }, '⋯');
      const fora = (ev) => {
        if (!lista.contains(ev.target) && ev.target !== botao) fecha();
      };
      const fecha = () => {
        lista.hidden = true;
        document.removeEventListener('click', fora, true);
      };
      for (const it of itens) lista.append(h('button', { type: 'button', class: 'menu-mais-item' + (it.perigo ? ' perigo' : ''), onClick: (ev) => (ev.preventDefault(), fecha(), it.fn()) }, it.txt));
      botao.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        lista.hidden = !lista.hidden;
        if (!lista.hidden) document.addEventListener('click', fora, true);
        else fecha();
      });
      return h('div', { class: 'menu-mais' }, botao, lista);
    }
    // chips do que a entrada faz: condição ao acertar e efeitos personalizados
    function chipsEfeitos(e) {
      const C = RPG.blocos.CONDICOES;
      const nome = (cd) => {
        if (cd.tipo === 'Ganhar recurso') return `➕ ${cd.valor} ${cd.recurso}`;
        if (String(cd.tipo).startsWith('pacote:')) {
          const p = (camp().condicoes || []).find((x) => 'pacote:' + x.id === cd.tipo);
          return `${p ? p.icone : '✨'} ${p ? p.nome : 'Condição'}`;
        }
        return `${(C[cd.tipo] || { ic: '✨' }).ic} ${cd.tipo}`;
      };
      return [e.condicao, ...(e.efeitosExtra || [])].filter(Boolean).map((cd) =>
        h('span', { class: 'efeito-chip' + (cd.tipo === 'Ganhar recurso' ? ' ganho' : ''), title: cd.quando === 'eliminar' ? 'Acontece ao eliminar um inimigo' : cd.quando === 'inicio' ? 'Acontece no início de cada rodada' : cd.quando === 'fim' ? 'Acontece no fim de cada rodada' : cd.chance < 100 ? cd.chance + '% de chance' : '' }, (cd.quando === 'eliminar' ? '☠️ ' : cd.quando === 'inicio' ? '🌅 ' : cd.quando === 'fim' ? '🌙 ' : '') + nome(cd) + (cd.chance < 100 ? ' ' + cd.chance + '%' : ''))
      );
    }
    const classeTag = (e) => (e.tag ? ' t-' + String(e.tag).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '') : '');

    function cartao(s, c, e, redesenhar, restritas, emGrupo, entradas, traco) {
      if (e.criatura) return cartaoCriatura(e, redesenhar, entradas, c);
      if (ESPECIAIS.includes(s.tipo)) return cartaoEspecial(s, c, e, redesenhar, entradas);
      const permiteNomes = (e.permite || []).map((id) => (restritas.find((k) => k.id === id) || {}).nome).filter(Boolean);
      const comArte = !!e.imagem && !e.criatura; // imagem vertical ao lado, inteira (sem cortar)
      const corpo = [
        h(
          'div',
          { class: 'we-topo' },
          h('h3', {}, e.nome || 'Sem nome'),
          e.tag ? h('span', { class: 'tag-chip' }, e.tag) : null,
          moradoresDe(e.id).length ? h('span', { class: 'tag-chip' }, '🏠 Mora aqui: ' + moradoresDe(e.id).map((p) => p.nome).join(', ')) : null,
          !e.nome || e.nome === 'Nova entrada' ? h('span', { class: 'rascunho-chip', title: 'Entrada ainda sem nome: clique em Editar para completar ou exclua' }, 'rascunho') : null,
          e.peso > 0 ? h('span', { class: 'peso-chip' }, 'Peso ' + String(e.peso).replace('.', ',')) : null,
          e.preco > 0 ? h('span', { class: 'peso-chip' }, e.preco + ' ' + RPG.moeda().nl) : null,
          h(
            'div',
            { class: 'we-ferr' },
                        s.tipo === 'ataques' && !emGrupo && (entradas || c.entradas).length > 1 ? h('button', { type: 'button', class: 'btn-mini seta', title: 'Mover para depois', 'aria-label': 'Mover para depois', onClick: () => moverEntrada(entradas || c.entradas, e, 1, redesenhar) }, '▶\uFE0E') : null,
            s.tipo === 'ataques' && !emGrupo && (entradas || c.entradas).length > 1 ? h('button', { type: 'button', class: 'btn-mini seta', title: 'Mover para antes', 'aria-label': 'Mover para antes', onClick: () => moverEntrada(entradas || c.entradas, e, -1, redesenhar) }, '◀\uFE0E') : null,
            s.tipo === 'pactos' ? h('button', { type: 'button', class: 'btn pequeno primario', title: 'Abrir no grimório do demônio', onClick: () => abrirGrimorio(c, e) }, '📖 Grimório') : null,
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((est.edit = e.id), redesenhar()) }, '✎ Editar'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Criar uma cópia desta entrada', onClick: () => (duplicar(e, entradas || c.entradas), o.mudou(), redesenhar(), RPG.toast('Cópia criada.')) }, '⎘ Duplicar'),
            h(
              'button',
              {
                type: 'button',
                class: 'btn-mini perigo',
                title: 'Excluir entrada',
                'aria-label': 'Excluir entrada',
                onClick: async () => {
                  if (!(await RPG.confirmar(`Excluir "${e.nome}" da Wiki? Fichas que já a usam não mudam.${avisoDeUso(e)}`, 'Excluir'))) return;
                  limparUsos(e);
                  const lista = entradas || c.entradas;
                  const i = lista.indexOf(e);
                  if (i >= 0) lista.splice(i, 1);
                  o.mudou();
                  redesenhar();
                },
              },
              '✕'
            )
          )
        ),
        e.imagem && e.criatura ? h('img', { class: 'we-img', src: e.imagem, alt: '' }) : null,
        e.criatura ? criaturaCartao(e.criatura) : null,
        (e.campos || []).some((k) => String(k.valor == null ? '' : k.valor).trim() !== '')
          ? h('div', { class: 'we-campos' }, e.campos.filter((k) => String(k.valor == null ? '' : k.valor).trim() !== '').map((k) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, k.rotulo), h('span', {}, RPG.comBaloes(k.valor)))))
          : null,
        chipsEfeitos(e).length ? h('div', { class: 'we-chips' }, ...chipsEfeitos(e)) : null,
        e.verso ? h('div', { class: 'we-chips' }, h('span', { class: 'efeito-chip verso-chip', title: 'Este card tem verso: em batalha dá para virá-lo' }, '🔄 Verso: ' + (e.verso.nome || 'sem nome'))) : null,
        RPG.bonusAberto(e.bonus),
        e.descricao ? h('p', { class: 'we-desc' }, e.descricao) : null,
        (e.efeitos || []).length
          ? h('div', { class: 'we-efeitos-lista' }, h('strong', {}, 'Efeitos ao usar'), e.efeitos.map((x) => h('span', { class: 'efeito-chip' }, `${x.tipo === 'Cura' ? 'Cura' : x.tipo} ${x.valor} · ${x.dur === 'rodadas' ? (x.rodadas || 1) + ' rodada(s)' : x.dur === 'combate' ? 'até o fim da batalha' : 'na hora'}`)))
          : null,
        ehPonto(s, c)
          ? h(
              'div',
              { class: 'we-loja' },
              e.horario ? h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, 'Horário'), h('span', {}, e.horario)) : null,
              e.proprietario ? h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, 'Proprietário'), h('span', {}, e.proprietario)) : null,
              e.ouro != null ? h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, RPG.moeda().nome), h('span', {}, String(e.ouro))) : null,
              (e.venda || []).length ? h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, 'Venda'), h('span', {}, e.venda.map((v) => (achaEntrada(v.ref) || {}).nome || '?').join(', '))) : null,
              (e.compra || []).length ? h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, 'Compra'), h('span', {}, e.compra.join(', '))) : null
            )
          : null,
        ehPonto(s, c) && (e.servicos || []).length
          ? h('div', { class: 'we-servicos-ver' }, h('strong', {}, '🛏️ Serviços'),
              h('div', { class: 'serv-grade' }, e.servicos.map((sv) => h('div', { class: 'serv-mini serv-' + sv.tipo },
                h('span', { class: 'serv-ic' }, ICONE_SERV[sv.tipo] || '✨'),
                h('div', { class: 'serv-info' }, h('b', {}, sv.nome), h('small', {}, [sv.horas > 0 ? RPG.relogio.duracao(Math.round(sv.horas * 60)) : '', sv.descanso === 'longo' ? 'descanso longo' : sv.descanso === 'curto' ? 'descanso curto' : '', sv.comida ? 'fome +' + sv.comida : '', sv.agua ? 'sede +' + sv.agua : ''].filter(Boolean).join(' · '))),
                h('span', { class: 'serv-preco-mini' }, sv.preco > 0 ? sv.preco + ' ' + RPG.moeda().nl : 'grátis')))))
          : null,
        tipoLocal(s, c) === 'lugar' && (e.pontos || []).length
          ? h('div', { class: 'we-pontos' }, h('strong', {}, RPG.vocab().ponto.p), e.pontos.map((p) => { const i = pontoInfo(p); return h('div', { class: 'ponto-int' }, h('span', { class: 'ponto-nome' }, i.nome || 'Sem nome'), i.descricao ? h('span', { class: 'ponto-desc' }, i.descricao) : null); }))
          : null,
        s.tipo === 'mecanicas' || c.mecanica ? h('p', { class: 'we-permite' }, (e.usa || []).length ? 'Raças: ' + todasRacas().filter((r) => e.usa.includes(r.id)).map((r) => r.nome).join(', ') : 'Todas as raças') : null,
        s.tipo === 'racas' && !emGrupo && restritas.length ? h('p', { class: 'we-permite' }, permiteNomes.length ? 'Pode usar: ' + permiteNomes.join(', ') : 'Não usa categorias restritas.') : null
      ];
      return comArte
        ? h('article', { class: 'wiki-entrada com-arte' + classeTag(e) + RPG.blocos.propsCor(e.tag, e).class, style: RPG.blocos.propsCor(e.tag, e).style || null, 'data-id': e.id }, h('img', { class: 'we-arte', src: e.imagem, alt: '' }), h('div', { class: 'we-corpo' }, corpo))
        : h('article', { class: 'wiki-entrada' + classeTag(e) + RPG.blocos.propsCor(e.tag, e).class, style: RPG.blocos.propsCor(e.tag, e).style || null, 'data-id': e.id }, corpo);
    }

    // ----- Personagens e Missões: janela de criação/edição -----
    const nomesDe = (tipo) => camp().wiki.secoes.filter((x) => x.tipo === tipo).flatMap((x) => x.categorias.flatMap((k) => k.entradas));
    const entradasDe = (secId, catId) => {
      const sec = achaSecao(secId);
      return sec ? sec.categorias.filter((k) => !catId || k.id === catId).flatMap((k) => k.entradas) : [];
    };
    // escolher uma entrada da Wiki numa lista; vazio = nenhuma
    const seletor = (obj, chave, lista, vazio) =>
      h('select', { class: 'sel', onChange: (ev) => (ev.target.value ? (obj[chave] = ev.target.value) : delete obj[chave]) }, h('option', { value: '' }, vazio), lista.map((x) => h('option', { value: x.id, selected: obj[chave] === x.id }, x.nome || 'Sem nome')));
    const rotulado = (rot, el) => h('label', { class: 'we-linha esp-campo' }, h('span', { class: 'esp-rot' }, rot), el);
    // resultado/prêmio: ouro, item, relação, (criatura e missão nos eventos)
    function resultadoForm(r, completo) {
      const relSel = h('select', { class: 'sel', onChange: (ev) => (ev.target.value ? (r.relNova = ev.target.value) : delete r.relNova) }, h('option', { value: '' }, '— não muda —'), RPG.modelo.RELACOES.map((x) => h('option', { value: x, selected: r.relNova === x }, x)));
      return h(
        'div',
        { class: 'esp-res' },
        rotulado(RPG.moeda().nome + ' (use − para perder)', h('input', { type: 'number', step: 1, class: 'we-peso', value: r.ouro || '', placeholder: '0', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n ? (r.ouro = n) : delete r.ouro; } })),
        rotulado('M.G. (Moedas da Guilda)', h('input', { type: 'number', step: 1, class: 'we-peso', value: r.mg || '', placeholder: '0', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n ? (r.mg = n) : delete r.mg; } })),
        rotulado('Item recebido', seletor(r, 'itemRef', entradasDe('ataques'), '— nenhum —')),
        h('div', { class: 'we-linha-par' }, rotulado('Personagem', seletor(r, 'relPers', entradasDe('personagens'), '— ninguém —')), rotulado('Nova relação', relSel)),
        completo ? rotulado('Criatura entra na Batalha', seletor(r, 'criaturaRef', entradasDe('perigos').filter((x) => x.criatura), '— nenhuma —')) : null,
        completo ? rotulado('Quantas criaturas', h('input', { type: 'number', min: 1, max: 8, class: 'we-peso', value: r.criaturaQtd || '', placeholder: '1', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n > 1 ? (r.criaturaQtd = Math.min(8, n)) : delete r.criaturaQtd; } })) : null,
        completo ? rotulado('Inicia a missão', seletor(r, 'missaoRef', entradasDe('missoes'), '— nenhuma —')) : null
      );
    }
    // gatilho do evento: o campo extra muda conforme o tipo
    function gatilhoForm(d) {
      d.gatilho = d.gatilho || { tipo: 'manual' };
      const g = d.gatilho;
      const extra = h('div', { class: 'esp-extra' });
      const desenhar = () => {
        const t = g.tipo;
        extra.replaceChildren(
          ...[
            t === 'chegar' ? rotulado('Local (' + RPG.vocab().lugar.s.toLowerCase() + ' do Registro de Viagens)', seletor(g, 'ref', entradasPorTipo('lugar', 'bairro'), '— escolha —')) : null,
            t === 'terreno'
              ? rotulado('Terreno', h('select', { class: 'sel', onChange: (ev) => (g.terreno = ev.target.value) }, h('option', { value: 'qualquer', selected: !g.terreno || g.terreno === 'qualquer' }, 'Qualquer terreno'), Object.entries(RPG.terrenos()).map(([id, x]) => h('option', { value: id, selected: g.terreno === id }, x.nome))))
              : null,
            t === 'hora' ? rotulado('Hora (HH:MM)', h('input', { type: 'text', value: g.hora || '', placeholder: 'ex.: 22:00', onInput: (ev) => (g.hora = ev.target.value.trim()) })) : null,
            t === 'missao_aceita' || t === 'missao_concluida' ? rotulado('Missão', seletor(g, 'ref', entradasDe('missoes'), '— escolha —')) : null,
            t !== 'manual' ? rotulado('Chance de acontecer (%)', h('input', { type: 'number', min: 1, max: 100, class: 'we-peso', value: g.chance || 100, onInput: (ev) => (g.chance = Math.max(1, Math.min(100, parseInt(ev.target.value, 10) || 100))) })) : null,
          ].filter(Boolean)
        );
      };
      desenhar();
      return h('div', { class: 'esp-gat' }, rotulado('Quando acontece', h('select', { class: 'sel', onChange: (ev) => ((g.tipo = ev.target.value), desenhar()) }, GATILHOS.map(([v, n]) => h('option', { value: v, selected: g.tipo === v }, n)))), extra);
    }
    // etapas de uma missão (uma por linha, com ↑ ↓ ✕)
    function etapasForm(d) {
      d.etapas = d.etapas || [];
      const raiz = h('div', { class: 'esp-etapas' });
      const desenhar = () =>
        raiz.replaceChildren(
          h('strong', {}, 'Etapas (opcional)'),
          ...d.etapas.map((x, i) =>
            h(
              'div',
              { class: 'at-campo' },
              h('input', { type: 'text', class: 'at-val-in', value: x.texto, placeholder: 'ex.: Falar com a Marta', onInput: (ev) => (x.texto = ev.target.value) }),
              h('button', { type: 'button', class: 'btn-mini', disabled: i === 0, onClick: () => (d.etapas.splice(i - 1, 0, d.etapas.splice(i, 1)[0]), desenhar()) }, '↑'),
              h('button', { type: 'button', class: 'btn-mini', disabled: i === d.etapas.length - 1, onClick: () => (d.etapas.splice(i + 1, 0, d.etapas.splice(i, 1)[0]), desenhar()) }, '↓'),
              h('button', { type: 'button', class: 'btn-mini perigo', onClick: () => (d.etapas.splice(i, 1), desenhar()) }, '✕')
            )
          ),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => (d.etapas.push({ id: uid(), texto: '' }), desenhar()) }, '+ Etapa')
        );
      desenhar();
      return raiz;
    }
    const moradoresDe = (casaId) => { const l = []; for (const sec of camp().wiki.secoes) if (sec.tipo === 'personagens') for (const k of sec.categorias) for (const p of k.entradas) if (p.residenciaRef === casaId) l.push(p); return l; };
    // 1.109.1 — a residência do personagem vira um card dentro da cidade escolhida
    const vilasComCasa = (casaId) => { const l = []; for (const sec of camp().wiki.secoes) for (const k of sec.categorias) for (const x of [...k.entradas, ...(k.grupos || []).flatMap((g) => g.entradas)]) if ((x.pontos || []).some((p) => p.ref === casaId)) l.push(x); return l; };
    function sincronizarCardCasa(antes, d) {
      const casaAntes = antes.residenciaRef, casa = d.residenciaRef;
      const tira = (vilaId, ref) => { const v = vilaId && achaEntrada(vilaId); if (v && v.pontos) v.pontos = v.pontos.filter((p) => p.ref !== ref); };
      if (casaAntes && (casaAntes !== casa || antes.residenciaVila !== d.residenciaVila) && antes.residenciaVila) tira(antes.residenciaVila, casaAntes);
      if (!casa || !d.residenciaVila) { delete d.residenciaVila; return; }
      const v = achaEntrada(d.residenciaVila), ent = achaEntrada(casa);
      if (!v || !ent) return;
      v.pontos = v.pontos || [];
      if (!v.pontos.some((p) => p.ref === casa)) v.pontos.push({ id: uid(), ref: ent.id, nome: ent.nome, descricao: ent.descricao || '' });
    }
    // 1.107 — o vínculo (namorando, noivo, casado) vale nos dois lados
    function sincronizarParceiro(antes, d) {
      const solta = (id, deQuem) => { const p = id && achaEntrada(id); if (p && p.parceiro === deQuem) (delete p.parceiro, delete p.estadoCivil, delete p.desdeDia); };
      if (!RPG.ESTADOS_PAR.includes(d.estadoCivil) || !d.parceiro) {
        if (antes.parceiro) solta(antes.parceiro, d.id);
        delete d.parceiro; delete d.desdeDia;
        if (RPG.ESTADOS_PAR.includes(d.estadoCivil)) delete d.estadoCivil; // sem parceiro escolhido volta a solteiro
        return;
      }
      if (antes.parceiro && antes.parceiro !== d.parceiro) solta(antes.parceiro, d.id);
      const p = achaEntrada(d.parceiro);
      if (!p) return;
      if (p.parceiro && p.parceiro !== d.id) solta(p.parceiro, p.id);
      p.parceiro = d.id; p.estadoCivil = d.estadoCivil;
      d.desdeDia ? (p.desdeDia = d.desdeDia) : delete p.desdeDia;
    }
    function janelaEspecial(s, e, novo, entradas, depois) {
      const d = JSON.parse(JSON.stringify(e));
      const pessoa = s.tipo === 'personagens';
      const evento = s.tipo === 'eventos';
      const noticia = s.tipo === 'noticias';
      const campo = (rot, el) => h('label', { class: 'we-linha esp-campo' }, h('span', { class: 'esp-rot' }, rot), el);
      const txt = (k, ph, extra) => h('input', { type: 'text', value: d[k] || '', placeholder: ph, ...(extra || {}), onInput: (ev) => (ev.target.value.trim() ? (d[k] = ev.target.value) : delete d[k]) });
      const imagem = imagemForm(d);
      const desc = h('textarea', { class: 'we-desc-in', rows: 4, placeholder: pessoa ? 'Aparência, história, personalidade…' : evento ? 'Texto narrado quando o evento acontece…' : 'O que precisa ser feito…', onInput: (ev) => (d.descricao = ev.target.value) });
      desc.value = d.descricao || '';
      const nome = h('input', { type: 'text', class: 'we-nome-in', value: d.nome || '', placeholder: pessoa ? 'Nome do personagem' : evento ? 'Nome do evento' : noticia ? 'Título do aviso' : 'Título da missão', onInput: (ev) => (d.nome = ev.target.value) });
      d.premio = d.premio || {};
      d.resultado = d.resultado || {};
      // 1.107 — editor de personagem em abas: Perfil, Relacionamento, Presentes, Falas
      function pessoaAbas() {
        const ABAS = [['perfil', '🪪 Perfil'], ['rel', '💞 Relacionamento'], ['pres', '🎁 Presentes'], ['rot', '🕐 Rotina'], ['falas', '💬 Falas']];
        let aba = est.abaPessoa && ABAS.some(([k]) => k === est.abaPessoa) ? est.abaPessoa : 'perfil';
        const barra = h('div', { class: 'we-abas', role: 'tablist' });
        const painel = h('section', { class: 'we-aba-painel pe-painel' });
        const num = (k, ph) => h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: d[k] || '', placeholder: ph || '0', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n > 0 ? (d[k] = n) : delete d[k]; } });
        const area = (k, ph, linhas) => { const t = h('textarea', { class: 'we-desc-in', rows: linhas || 3, placeholder: ph, onInput: (ev) => (ev.target.value.trim() ? (d[k] = ev.target.value) : delete d[k]) }); t.value = d[k] || ''; return t; };
        const outros = () => nomesDe('personagens').filter((x) => x.id !== d.id);
        const perfil = () => [
          h('div', { class: 'we-linha-par' }, campo('Idade', txt('idade', 'ex.: 34')), campo('Profissão', txt('profissao', 'ex.: Ferreiro', { list: 'dl-prof' }))),
          h('div', { class: 'we-linha-par' }, campo('Gênero', txt('genero', 'ex.: mulher', { list: 'dl-gen' })), campo('Aniversário', txt('aniversario', 'ex.: 3º dia da primavera'))),
          h('datalist', { id: 'dl-gen' }, ['homem', 'mulher', 'sem gênero definido'].map((x) => h('option', { value: x }))),
          h('datalist', { id: 'dl-prof' }, nomesDe('profissoes').map((x) => h('option', { value: x.nome }))),
          campo('Onde costuma estar', seletor(d, 'localRef', entradasPorTipo('lugar', 'ponto', 'interno', 'bairro'), '— em lugar nenhum específico —')),
          campo('Personalidade (em poucas palavras)', txt('personalidade', 'ex.: orgulhosa, trabalhadora, desconfia de estranhos')),
          desc,
          campo('Anotação secreta (só você vê)', area('segredo', 'Segredos, ganchos de história, o que o personagem esconde…', 3)),
        ];
        const relacao = () => {
          const niv = d.niveisAfeto && d.niveisAfeto.length ? d.niveisAfeto : null;
          const lista = h('div', { class: 'pe-niveis' });
          const desenhaNiv = () => lista.replaceChildren(...(d.niveisAfeto || []).map((n, i) => h('div', { class: 'pe-nivel' },
            h('input', { type: 'text', class: 'pe-nivel-nome', value: n.nome, 'aria-label': 'Nome do nível', onInput: (ev) => (n.nome = ev.target.value) }),
            h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: n.pts, 'aria-label': 'Pontos para chegar', title: 'Pontos de afeto para chegar a este nível', onInput: (ev) => (n.pts = parseInt(ev.target.value, 10) || 0) }),
            h('span', { class: 'dica' }, 'pontos'),
            h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover nível', onClick: () => (d.niveisAfeto.splice(i, 1), desenhaNiv()) }, '✕'))));
          if (!niv) d.niveisAfeto = RPG.afetoNiveis(d).map((n) => ({ ...n }));
          desenhaNiv();
          const par = h('div', { class: 'pe-par' });
          const desenhaPar = () => {
            const ehPar = RPG.ESTADOS_PAR.includes(d.estadoCivil);
            par.replaceChildren(...(ehPar ? [
              campo('Com quem', seletor(d, 'parceiro', outros(), '— escolha o personagem —')),
              campo('Desde o dia do jogo', num('desdeDia', 'ex.: 12')),
              h('p', { class: 'dica' }, 'O outro personagem recebe o mesmo estado e aparece ligado a este quando você salvar.'),
            ] : []));
          };
          desenhaPar();
          return [
            h('strong', {}, 'Relação e afeto'),
            campo('Relação com você', h('select', { class: 'sel', onChange: (ev) => (d.relacao = ev.target.value) }, RPG.modelo.RELACOES.map((r) => h('option', { value: r, selected: (d.relacao || 'Desconhecido') === r }, r)))),
            campo('Pontos de afeto no começo', num('afetoInicial', '0')),
            h('p', { class: 'dica' }, 'Os pontos de afeto são do grupo todo. Sobem com presentes, conversas e missões deste personagem.'),
            h('strong', {}, 'Níveis de afeto'),
            lista,
            h('div', { class: 'pe-btns' },
              h('button', { type: 'button', class: 'btn pequeno', onClick: () => (d.niveisAfeto.push({ id: uid(), nome: 'Novo nível', pts: ((d.niveisAfeto[d.niveisAfeto.length - 1] || {}).pts || 0) + 20 }), desenhaNiv()) }, '+ Nível'),
              h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((d.niveisAfeto = RPG.AFETO_PADRAO.map(([nome, pts]) => ({ id: uid(), nome, pts }))), desenhaNiv()) }, '↺ Padrão')),
            h('strong', {}, 'Estado civil'),
            campo('Estado civil', h('select', { class: 'sel', onChange: (ev) => { ev.target.value === 'Solteiro' ? delete d.estadoCivil : (d.estadoCivil = ev.target.value); if (!RPG.ESTADOS_PAR.includes(d.estadoCivil)) (delete d.parceiro, delete d.desdeDia); desenhaPar(); } }, RPG.ESTADOS_CIVIS.map((r) => h('option', { value: r, selected: (d.estadoCivil || 'Solteiro') === r }, r)))),
            par,
          ];
        };
        const presentes = () => {
          d.presentes = d.presentes || {};
          const raiz = h('div', { class: 'pe-pres' });
          const desenha = () => raiz.replaceChildren(h('p', { class: 'dica' }, 'Quem recebe o presente ganha ou perde pontos de afeto, conforme o gosto. O que não estiver em nenhuma lista é neutro (0).'),
            ...RPG.PRESENTES.map(([k, rot, pts]) => {
              const ids = d.presentes[k] || [];
              return h('div', { class: 'pe-pres-bloco' },
                h('div', { class: 'pe-pres-tit' }, h('strong', {}, rot), h('span', { class: 'peso-chip' }, (pts > 0 ? '+' : '') + pts + ' pts')),
                h('div', { class: 'pe-chips' },
                  ids.map((id) => { const it = achaEntrada(id); return h('span', { class: 'tag-chip pe-chip' }, (it ? it.nome : '(item removido)'), h('button', { type: 'button', class: 'pe-x', 'aria-label': 'Tirar da lista', onClick: () => ((d.presentes[k] = ids.filter((x) => x !== id)), desenha()) }, '✕')); }),
                  h('button', { type: 'button', class: 'btn pequeno', onClick: async () => {
                    const it = await escolher({ titulo: 'Presente: ' + rot.replace(/^\S+\s/, ''), secao: 'ataques' });
                    if (!it) return;
                    RPG.PRESENTES.forEach(([k2]) => d.presentes[k2] && (d.presentes[k2] = d.presentes[k2].filter((x) => x !== it.id))); // um item só fica numa lista
                    (d.presentes[k] = d.presentes[k] || []).push(it.id);
                    desenha();
                  } }, '+ Item')));
            }));
          desenha();
          return [raiz];
        };
        const rotina = () => {
          const raiz = h('div', { class: 'pe-rotina' });
          const lugares = entradasPorTipo('lugar', 'ponto', 'interno', 'bairro');
          if (d.residenciaRef && !d.residenciaVila) { const v = vilasComCasa(d.residenciaRef)[0]; if (v) d.residenciaVila = v.id; } // já está numa cidade: mostra qual
          const selLugar = (obj, k, rot) => h('select', { class: 'sel pe-lugar', 'aria-label': rot, onChange: (ev) => (obj[k] = ev.target.value) }, h('option', { value: '' }, '— lugar —'), lugares.map((x) => h('option', { value: x.id, selected: obj[k] === x.id }, x.nome || 'Sem nome')));
          const desenha = () => raiz.replaceChildren(
            h('strong', {}, '🕐 Horários fixos (trabalho)'),
            h('p', { class: 'dica' }, 'Neste horário ele está sempre neste lugar.'),
            ...(d.rotina || []).map((t, i) => h('div', { class: 'pe-nivel' },
              h('input', { type: 'time', class: 'sel', value: t.de, 'aria-label': 'Das', onInput: (ev) => (t.de = ev.target.value) }),
              h('span', { class: 'dica' }, 'às'),
              h('input', { type: 'time', class: 'sel', value: t.ate, 'aria-label': 'Até', onInput: (ev) => (t.ate = ev.target.value) }),
              selLugar(t, 'localRef', 'Lugar'),
              h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover', onClick: () => (d.rotina.splice(i, 1), desenha()) }, '✕'))),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((d.rotina = d.rotina || []).push({ id: uid(), de: '08:00', ate: '12:00', localRef: '' }), desenha()) }, '+ Horário'),
            h('strong', {}, '🌙 Residência e sono'),
            h('p', { class: 'dica' }, 'Onde ele mora e dorme. Quem visita a casa pode bater na porta; se ele estiver em casa, pode atender.'),
            campo('Residência', seletor(d, 'residenciaRef', lugares, '— sem residência —')),
            campo('Mostrar a casa como card em (cidade ou bairro)', seletor(d, 'residenciaVila', entradasPorTipo('lugar', 'bairro'), '— não colocar em nenhuma cidade —')),
            h('div', { class: 'pe-nivel' },
              h('span', { class: 'dica' }, 'Dorme das'),
              h('input', { type: 'time', class: 'sel', value: (d.sono || {}).de || '22:00', 'aria-label': 'Dorme das', onInput: (ev) => ((d.sono = d.sono || { de: '22:00', ate: '06:00' }).de = ev.target.value) }),
              h('span', { class: 'dica' }, 'às'),
              h('input', { type: 'time', class: 'sel', value: (d.sono || {}).ate || '06:00', 'aria-label': 'Acorda às', onInput: (ev) => ((d.sono = d.sono || { de: '22:00', ate: '06:00' }).ate = ev.target.value) })),
            h('strong', {}, '🎲 Tempo livre'),
            h('p', { class: 'dica' }, 'Quando o lugar de sempre estiver fechado (ou não houver um), ele fica num destes lugares, sorteado a cada 2 horas. Peso maior = aparece mais.'),
            ...(d.livre || []).map((x, i) => h('div', { class: 'pe-nivel' },
              selLugar(x, 'localRef', 'Lugar'),
              h('select', { class: 'sel', 'aria-label': 'Peso', title: 'Peso', onChange: (ev) => (x.peso = parseInt(ev.target.value, 10)) }, [1, 2, 3, 4, 5].map((n) => h('option', { value: n, selected: (x.peso || 1) === n }, 'peso ' + n))),
              h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover', onClick: () => (d.livre.splice(i, 1), desenha()) }, '✕'))),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((d.livre = d.livre || []).push({ id: uid(), localRef: '', peso: 2 }), desenha()) }, '+ Lugar'),
            h('p', { class: 'dica' }, 'Fora de tudo isso ele fica em "Onde costuma estar" (aba Perfil).'));
          desenha();
          return [raiz];
        };
        const falas = () => [
          h('details', { class: 'esp-falas', open: true }, h('summary', {}, 'Falas por relação (aparecem quando você visita o local dele)'),
            RPG.modelo.RELACOES.map((r) => campo(r, h('input', { type: 'text', value: (d.falas || {})[r] || '', placeholder: r === 'Inimigo' ? 'ex.: Saia daqui!' : 'Como ele cumprimenta você…', onInput: (ev) => { d.falas = d.falas || {}; ev.target.value.trim() ? (d.falas[r] = ev.target.value) : delete d.falas[r]; } })))),
          h('details', { class: 'esp-falas', open: !!d.falasEstado }, h('summary', {}, 'Falas por estado civil (valem no lugar da fala por relação)'),
            RPG.ESTADOS_CIVIS.filter((r) => r !== 'Solteiro').map((r) => campo(r, h('input', { type: 'text', value: (d.falasEstado || {})[r] || '', placeholder: r === 'Casado' ? 'ex.: Bem-vindo ao nosso lar!' : 'Como ele cumprimenta você…', onInput: (ev) => { d.falasEstado = d.falasEstado || {}; ev.target.value.trim() ? (d.falasEstado[r] = ev.target.value) : delete d.falasEstado[r]; } })))),
        ];
        const PAINEIS = { perfil, rel: relacao, pres: presentes, rot: rotina, falas };
        const mostrar = (id) => {
          aba = est.abaPessoa = id;
          [...barra.children].forEach((b) => { const on = b.dataset.aba === id; b.classList.toggle('ativo', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
          painel.replaceChildren(...PAINEIS[id]());
        };
        ABAS.forEach(([id, rot]) => barra.append(h('button', { type: 'button', class: 'we-aba', role: 'tab', 'data-aba': id, onClick: () => mostrar(id) }, rot)));
        mostrar(aba);
        return h('div', { class: 'pe-abas' }, barra, painel);
      }
      // 1.112 — aviso do quadro de avisos
      function noticiaForm() {
        const TIPOS = [['promocao', '🏷️ Promoção'], ['festival', '🎉 Festival'], ['local', '📍 Notícia local'], ['mundo', '🌍 Notícia do mundo']];
        const num = (k, ph) => h('input', { type: 'number', min: 1, step: 1, class: 'we-peso', value: d[k] || '', placeholder: ph, onInput: (ev) => { const n = parseInt(ev.target.value, 10); n > 0 ? (d[k] = n) : delete d[k]; } });
        const chips = h('div', { class: 'pe-chips' });
        const desenhaCid = () => chips.replaceChildren(
          ...(d.cidades || []).map((id) => h('span', { class: 'tag-chip pe-chip' }, (achaEntrada(id) || {}).nome || '(removida)', h('button', { type: 'button', class: 'pe-x', 'aria-label': 'Tirar', onClick: () => ((d.cidades = d.cidades.filter((x) => x !== id)), desenhaCid()) }, '✕'))),
          h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { const it = await escolher({ titulo: 'Cidade do aviso', secao: 'viagens', tiposLocal: ['lugar'] }); if (it) { d.cidades = [...new Set([...(d.cidades || []), it.id])]; desenhaCid(); } } }, '+ Cidade'));
        desenhaCid();
        return [
          h('div', { class: 'we-linha-par' }, campo('Tipo do aviso', h('select', { class: 'sel', onChange: (ev) => (d.tipoAviso = ev.target.value) }, TIPOS.map(([v, n]) => h('option', { value: v, selected: (d.tipoAviso || 'local') === v }, n))))),
          h('div', { class: 'we-linha-par' }, campo('Aparece a partir do dia', num('diaDe', 'sempre')), campo('Até o dia', num('diaAte', 'sempre'))),
          campo('Desconto nas lojas (só Promoção)', h('input', { type: 'number', min: 0, max: 90, step: 1, class: 'we-peso', placeholder: '0', value: d.desconto || '', onInput: (ev) => { const n = Math.round(Number(ev.target.value)); n > 0 ? (d.desconto = Math.min(90, n)) : delete d.desconto; } })),
          campo('Só nestas lojas (vazio = todas da cidade)', (() => { const cx = h('div', { class: 'pe-chips' }); const dl = () => cx.replaceChildren(...(d.locais || []).map((id) => h('span', { class: 'tag-chip pe-chip' }, (achaEntrada(id) || {}).nome || '(removido)', h('button', { type: 'button', class: 'pe-x', 'aria-label': 'Tirar', onClick: () => ((d.locais = d.locais.filter((x) => x !== id)), dl()) }, '✕'))), h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { const it = await escolher({ titulo: 'Loja da promoção', secao: 'viagens', tiposLocal: ['ponto'] }); if (it) { d.locais = [...new Set([...(d.locais || []), it.id])]; dl(); } } }, '+ Loja')); dl(); return cx; })()),
          h('p', { class: 'dica' }, 'Festivais e promoções futuros aparecem como "em breve" na semana antes de começar. Depois do último dia, o aviso some.'),
          campo('Onde aparece', h('div', {}, chips, h('p', { class: 'dica' }, 'Sem nenhuma cidade na lista, o aviso aparece em todas as cidades (use para notícias do mundo).'))),
          campo('Missão oferecida (opcional)', seletor(d, 'missaoRef', nomesDe('missoes'), '— nenhuma —')),
        ];
      }
      const corpo = noticia
        ? [nome, imagem, desc, ...noticiaForm()]
        : evento
        ? [nome, desc, gatilhoForm(d), h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: d.repetivel != null ? !!d.repetivel : (d.gatilho || {}).tipo === 'terreno', onChange: (ev) => (d.repetivel = ev.target.checked) }), ' Pode acontecer mais de uma vez'), h('strong', {}, 'O que acontece'), resultadoForm(d.resultado, true)]
        : pessoa
        ? [nome, imagem, pessoaAbas()]
        : [
            nome,
            h(
              'div',
              { class: 'we-linha-par' },
              campo('Recompensa (' + RPG.moeda().nl + ')', h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: d.recompensa || '', placeholder: '0', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n > 0 ? (d.recompensa = n) : delete d.recompensa; } })),
              campo('Recompensa em M.G. (Moedas da Guilda)', h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: d.recompensaMG || '', placeholder: '0', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n > 0 ? (d.recompensaMG = n) : delete d.recompensaMG; } })),
              campo('Local', txt('localTxt', 'ex.: Vila Ribeirão'))
            ),
            etapasForm(d),
            campo(
              'Quem pede',
              h('select', { class: 'sel', onChange: (ev) => (ev.target.value ? (d.doador = ev.target.value) : delete d.doador) }, h('option', { value: '' }, '— ninguém / não definido —'), nomesDe('personagens').map((x) => h('option', { value: x.id, selected: d.doador === x.id }, x.nome)))
            ),
            campo('Afeto de quem pede ao concluir (pontos na Agenda)', h('input', { type: 'number', min: 0, max: 100, step: 1, class: 'we-peso', value: d.afeto || '', placeholder: 'padrão: 10', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n > 0 ? (d.afeto = n) : delete d.afeto; } })),
            desc,
            h('strong', {}, 'Prêmio ao concluir (além de ' + RPG.moeda().nl + ')'),
            resultadoForm(d.premio, false),
          ];
      RPG.modal({
        classe: 'modal-cheia',
        titulo: (novo ? (evento || noticia || pessoa ? 'Novo ' : 'Nova ') : 'Editar ') + (pessoa ? 'personagem' : evento ? 'evento' : noticia ? 'aviso' : 'missão'),
        corpo: h('div', { class: 'esp-form' }, corpo),
        botoes: [
          { texto: 'Cancelar' },
          {
            texto: novo ? 'Criar' : 'Salvar',
            tipo: 'primario',
            onClick: () => {
              d.nome = String(d.nome || '').trim() || (pessoa ? 'Sem nome' : evento ? 'Evento sem nome' : noticia ? 'Aviso sem título' : 'Missão sem título');
              if (pessoa && !d.relacao) d.relacao = 'Desconhecido';
              if (pessoa) sincronizarParceiro(e, d);
              if (pessoa) sincronizarCardCasa(e, d);
              if (pessoa && d.rotina) d.rotina = d.rotina.filter((t) => t.localRef && t.de && t.ate);
              if (pessoa && d.livre) d.livre = d.livre.filter((x) => x.localRef);
              if (pessoa && !d.residenciaRef) delete d.sono;
              else if (pessoa && !d.sono) d.sono = { de: '22:00', ate: '06:00' };
              if (pessoa && d.presentes && !Object.values(d.presentes).some((l) => l && l.length)) delete d.presentes;
              if (pessoa && d.falasEstado && !Object.keys(d.falasEstado).length) delete d.falasEstado;
              if (!evento) delete d.resultado;
              if (evento) delete d.premio;
              ['premio', 'resultado'].forEach((k) => d[k] && !Object.keys(d[k]).length && delete d[k]);
              if (d.etapas) d.etapas = d.etapas.filter((x) => String(x.texto || '').trim());
              if (novo) entradas.push(d);
              else (Object.keys(e).forEach((k) => delete e[k]), Object.assign(e, d));
              o.mudou();
              depois();
            },
          },
        ],
      });
    }
    function gatilhoTexto(g) {
      const nome = (id) => (achaEntrada(id) || {}).nome || '?';
      const ch = g.chance && g.chance < 100 ? ` (${g.chance}%)` : '';
      if (g.tipo === 'chegar') return 'Ao chegar a ' + nome(g.ref) + ch;
      if (g.tipo === 'terreno') return 'Ao entrar em ' + (g.terreno && g.terreno !== 'qualquer' ? (RPG.terrenos()[g.terreno] || {}).nome : 'qualquer terreno') + ch;
      if (g.tipo === 'hora') return 'Às ' + (g.hora || '??:??') + ch;
      if (g.tipo === 'missao_aceita') return 'Ao aceitar ' + nome(g.ref) + ch;
      if (g.tipo === 'missao_concluida') return 'Ao concluir ' + nome(g.ref) + ch;
      return 'Manual';
    }
    function resumoRes(r) {
      const nome = (id) => (achaEntrada(id) || {}).nome || '?';
      const l = [];
      if (r.ouro) l.push((r.ouro > 0 ? RPG.moeda().s + ' +' : RPG.moeda().s + ' −') + Math.abs(r.ouro));
      if (r.mg) l.push((r.mg > 0 ? '🏅 +' : '🏅 −') + Math.abs(r.mg));
      if (r.itemRef) l.push('🎁 ' + nome(r.itemRef));
      if (r.relPers && r.relNova) l.push(`🤝 ${nome(r.relPers)} → ${r.relNova}`);
      if (r.criaturaRef) l.push('⚔ ' + nome(r.criaturaRef));
      if (r.missaoRef) l.push('📜 ' + nome(r.missaoRef));
      return l.length ? l.map((t) => h('span', { class: 'efeito-chip' }, t)) : h('span', { class: 'dica' }, 'nada');
    }
    function cartaoEspecial(s, c, e, redesenhar, entradas) {
      const pessoa = s.tipo === 'personagens';
      const doador = !pessoa && e.doador ? achaEntrada(e.doador) : null;
      const idade = e.idade ? (/^\d+$/.test(String(e.idade).trim()) ? e.idade + ' anos' : e.idade) : '';
      const corpo = [
        h(
          'div',
          { class: 'we-topo' },
          h('h3', {}, e.nome || 'Sem nome'),
          pessoa ? h('span', { class: 'rel-chip rel-' + norm(e.relacao || 'Desconhecido') }, e.relacao || 'Desconhecido') : null,
          !pessoa && moradoresDe(e.id).length ? h('span', { class: 'tag-chip' }, '🏠 Mora aqui: ' + moradoresDe(e.id).map((p) => p.nome).join(', ')) : null,
          pessoa && e.estadoCivil ? h('span', { class: 'tag-chip' }, '💞 ' + e.estadoCivil + (e.parceiro && achaEntrada(e.parceiro) ? ' com ' + achaEntrada(e.parceiro).nome : '')) : null,
          pessoa && idade ? h('span', { class: 'peso-chip' }, idade) : null,
          pessoa && e.profissao ? h('span', { class: 'tag-chip' }, e.profissao) : null,
          !pessoa && e.recompensa ? h('span', { class: 'peso-chip' }, RPG.moeda().s + ' ' + e.recompensa + ' ' + RPG.moeda().nl) : null,
          !pessoa && e.recompensaMG ? h('span', { class: 'peso-chip' }, '🏅 ' + e.recompensaMG + ' M.G.') : null,
          !pessoa && e.localTxt ? h('span', { class: 'tag-chip' }, '📍 ' + e.localTxt) : null,
          doador ? h('span', { class: 'tag-chip' }, 'Pede: ' + doador.nome) : null,
          s.tipo === 'noticias' ? h('span', { class: 'tag-chip' }, ({ promocao: '🏷️ Promoção', festival: '🎉 Festival', local: '📍 Notícia local', mundo: '🌍 Notícia do mundo' })[e.tipoAviso || 'local']) : null,
          s.tipo === 'noticias' && e.desconto ? h('span', { class: 'tag-chip' }, '−' + e.desconto + '% nas lojas') : null,
          s.tipo === 'noticias' && (e.diaDe || e.diaAte) ? h('span', { class: 'peso-chip' }, 'Dias ' + (e.diaDe || '…') + ' a ' + (e.diaAte || '…')) : null,
          s.tipo === 'noticias' ? h('span', { class: 'tag-chip' }, (e.cidades || []).length ? '🏘 ' + e.cidades.map((id) => (achaEntrada(id) || {}).nome || '?').join(', ') : '🏘 Todas as cidades') : null,
          s.tipo === 'eventos' && e.gatilho ? h('span', { class: 'tag-chip' }, '⚡ ' + gatilhoTexto(e.gatilho)) : null,
          h(
            'div',
            { class: 'we-ferr' },
            pessoa ? h('button', { type: 'button', class: 'btn pequeno', title: 'Roda um evento ligado a este personagem (aba Eventos)', onClick: () => RPG.eventos.interagirNpc(e) }, '💬 Interagir') : null,
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => janelaEspecial(s, e, false, entradas, redesenhar) }, '✎ Editar'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (duplicar(e, entradas), o.mudou(), redesenhar(), RPG.toast('Cópia criada.')) }, '⎘ Duplicar'),
            h(
              'button',
              {
                type: 'button', class: 'btn-mini perigo', title: 'Excluir', 'aria-label': 'Excluir',
                onClick: async () => {
                  if (!(await RPG.confirmar(`Excluir "${e.nome}" da Wiki?`, 'Excluir'))) return;
                  entradas.splice(entradas.indexOf(e), 1);
                  o.mudou();
                  redesenhar();
                },
              },
              '✕'
            )
          )
        ),
        e.descricao ? h('p', { class: 'we-desc' }, e.descricao) : null,
        (e.etapas || []).length ? h('ul', { class: 'etapas' }, e.etapas.map((x) => h('li', {}, '▫ ' + x.texto))) : null,
        e.resultado || e.premio ? h('div', { class: 'we-efeitos-lista' }, h('strong', {}, s.tipo === 'eventos' ? 'Resultado' : 'Prêmio'), resumoRes(e.resultado || e.premio)) : null,
      ];
      return e.imagem
        ? h('article', { class: 'wiki-entrada com-arte', 'data-id': e.id }, h('img', { class: 'we-arte', src: e.imagem, alt: '' }), h('div', { class: 'we-corpo' }, corpo))
        : h('article', { class: 'wiki-entrada', 'data-id': e.id }, corpo);
    }

    function formulario(s, c, e, redesenhar, restritas, emGrupo, traco) {
      // foto da entrada ao começar a editar: o botão Cancelar volta para ela
      est.snaps = est.snaps || {};
      if (!est.snaps[e.id]) est.snaps[e.id] = JSON.stringify(e);
      const sair = () => {
        delete est.snaps[e.id];
        if (est.novos) delete est.novos[e.id];
        est.edit = null;
      };
      const cancelar = async () => {
        const snap = est.snaps[e.id];
        const novo = !!(est.novos && est.novos[e.id]);
        const mudou = snap !== JSON.stringify(e);
        if (novo || mudou) if (!(await RPG.confirmar(novo ? 'Descartar esta entrada nova?' : 'Descartar as alterações desta entrada?', 'Descartar'))) return;
        if (novo) {
          for (const lista of [c.entradas, ...(c.grupos || []).map((g) => g.entradas)]) {
            const i = (lista || []).indexOf(e);
            if (i >= 0) lista.splice(i, 1);
          }
        } else {
          const antigo = JSON.parse(snap);
          Object.keys(e).forEach((k) => delete e[k]);
          Object.assign(e, antigo);
        }
        sair();
        o.mudou();
        redesenhar();
      };
      const ponto = ehPonto(s, c);
      const vila = ['lugar', 'ponto', 'interno', 'bairro'].includes(tipoLocal(s, c)); // lugares, bairros e pontos de interesse: sem Peso, Campos e Bônus
      const campos = h('div', { class: 'we-campos' });
      const mover = (i, d) => {
        const j = i + d;
        if (j < 0 || j >= e.campos.length) return;
        e.campos.splice(j, 0, e.campos.splice(i, 1)[0]);
        desenharCampos();
        o.mudou();
      };
      const desenharCampos = () =>
        campos.replaceChildren(
          ...e.campos.map((k, i) =>
            h(
              'div',
              { class: 'at-campo' },
              h('input', { type: 'text', class: 'at-rot-in', value: k.rotulo, placeholder: 'Campo', onInput: (ev) => ((k.rotulo = ev.target.value), o.mudou()) }),
              h('input', { type: 'text', class: 'at-val-in', value: k.valor, placeholder: 'Valor', onInput: (ev) => ((k.valor = ev.target.value), o.mudou()) }),
              h('button', { type: 'button', class: 'btn-mini', title: 'Subir', 'aria-label': 'Subir campo', disabled: i === 0, onClick: () => mover(i, -1) }, '↑'),
              h('button', { type: 'button', class: 'btn-mini', title: 'Descer', 'aria-label': 'Descer campo', disabled: i === e.campos.length - 1, onClick: () => mover(i, 1) }, '↓'),
              h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover campo', 'aria-label': 'Remover campo', onClick: () => (e.campos.splice(e.campos.indexOf(k), 1), desenharCampos(), o.mudou()) }, '✕')
            )
          )
        );
      desenharCampos();
      const desc = h('textarea', { class: 'we-desc-in', rows: 2, placeholder: 'Descrição…', onInput: (ev) => ((e.descricao = ev.target.value), autosize(ev.target), o.mudou()) });
      desc.value = e.descricao || '';
      requestAnimationFrame(() => autosize(desc));
      const simples = (s.id === 'ataques' || s.tipo === 'magias' || s.tipo === 'pactos' || ((s.tipo === 'racas' && emGrupo) || s.tipo === 'mecanicas')) && !traco && !e.criatura && !vila;
      const art = h(
        'article',
        { class: 'wiki-entrada editando' + (simples ? ' we-simples' : '') },
        s.tipo === 'racas' && !emGrupo ? null : h('input', { type: 'text', class: 'we-nome-in', value: e.nome, placeholder: 'Nome', 'aria-label': 'Nome da entrada', onInput: (ev) => ((e.nome = ev.target.value), o.mudou()) }),
        !traco && !e.criatura ? imagemForm(e) : null,
        s.tipo === 'racas' && !emGrupo
          ? h('label', { class: 'chk', title: 'Na criação do personagem, o jogador escolhe um demônio da seção Pactos e depois uma magia do pacto dele.' }, h('input', { type: 'checkbox', checked: !!e.escolhePacto, onChange: (ev) => { if (ev.target.checked) e.escolhePacto = true; else e.escolhePacto = false; o.mudou(); } }), ' Escolhe um Pacto de demônio na criação (seção Pactos)')
          : null,
        s.tipo === 'racas' && !emGrupo
          ? h(
              'label',
              { class: 'we-linha we-cor' },
              'Cor das caixas de Vida ',
              h('input', { type: 'color', value: e.corVida || '#e5484d', onInput: (ev) => ((e.corVida = ev.target.value), o.mudou()) }),
              h('button', { type: 'button', class: 'btn pequeno', onClick: (ev) => (ev.preventDefault(), delete e.corVida, o.mudou(), redesenhar()) }, 'Padrão'),
              h('span', { class: 'dica' }, e.corVida ? '' : ' (sem cor própria: usa a cor da ficha)')
            )
          : null,
        s.tipo === 'racas' && !emGrupo
          ? h(
              'div',
              { class: 'we-base' },
              h('strong', {}, 'Valores base da raça'),
              ...[
                ['vidaBase', 'Vida (caixas)', 3, 30, 'Caixas de Vida do personagem, antes dos bônus'],
                ['capacidadeBase', 'Capacidade de Peso', 0, 999, 'Quanto o personagem aguenta carregar, antes dos bônus'],
                ['armaduraBase', 'Armadura (caixas)', 0, 12, 'Caixas de Armadura que a raça dá ao personagem'],
                ['iniciativaBase', 'Iniciativa', -20, 50, 'Valor fixo de Iniciativa, antes dos bônus de habilidades, traços e armas'],
              ].map(([campo, rot, min, max, dica]) =>
                h(
                  'label',
                  { class: 'we-linha', title: dica },
                  rot + ' ',
                  h('input', {
                    type: 'number', min: campo === 'vidaBase' ? 0 : min, max, step: 1, class: 'we-peso', value: e[campo] == null ? '' : e[campo], placeholder: '0',
                    onInput: (ev) => {
                      const n = parseInt(ev.target.value, 10);
                      if (Number.isNaN(n)) delete e[campo];
                      else e[campo] = Math.max(min, Math.min(max, n));
                      o.mudou();
                    },
                  })
                )
              ),
              recursosForm(e),
              estadosForm(e)
            )
          : null,
        s.tipo === 'racas' && !emGrupo ? RPG.criacao.editor(e, o) : null,
        e.criatura ? criaturaForm(e.criatura) : null,
        e.criatura || (s.tipo === 'racas' && !emGrupo) || s.tipo === 'profissoes'
          ? null
          : vila
          ? h('div', { class: 'we-linha-par' }, h('label', { class: 'we-linha' }, 'Tag ', h('input', { type: 'text', value: e.tag || '', placeholder: ponto ? 'ex.: LojaArmas' : tipoLocal(s, c) === 'interno' ? 'ex.: Residência' : 'ex.: Praça', onInput: (ev) => (ev.target.value.trim() ? (e.tag = ev.target.value.trim()) : delete e.tag, autoBanco(e), o.mudou()) })))
          : h(
              'div',
              { class: 'we-linha-par' },
              h('label', { class: 'we-linha' }, 'Tag ', h('input', { type: 'text', list: 'dl-tags', value: e.tag || '', placeholder: 'ex.: Ataque, Implante…', onInput: (ev) => (ev.target.value.trim() ? (e.tag = ev.target.value.trim()) : delete e.tag, autoBanco(e), o.mudou()) })),
              traco
                ? null
                : h('label', { class: 'we-linha' }, 'Peso ', h('input', { type: 'number', min: 0, step: 0.1, class: 'we-peso', value: e.peso || '', placeholder: 'ex.: 1', onInput: (ev) => { const n = parseFloat(ev.target.value); if (n > 0) e.peso = n; else delete e.peso; o.mudou(); } })),
              s.id === 'ataques' || s.tipo === 'magias' || s.tipo === 'pactos'
                ? h('label', { class: 'we-linha' }, 'Preço (' + RPG.moeda().nl + ') ', h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: e.preco || '', placeholder: 'ex.: 10', onInput: (ev) => { const n = parseInt(ev.target.value, 10); if (n > 0) e.preco = n; else delete e.preco; o.mudou(); } }))
                : null,
              s.id === 'ataques'
                ? h('label', { class: 'we-linha', title: 'Diz o que o item é. As lojas compram por tipo (ex.: uma loja de armas compra "Arma"). Em branco: as armas contam como Arma.' }, 'Tipo do item ', h('input', { type: 'text', list: 'dl-tipos-item', value: e.tipoItem || '', placeholder: c.id === 'armas' ? 'auto: Arma' : 'ex.: Poção', onInput: (ev) => (ev.target.value.trim() ? (e.tipoItem = ev.target.value.trim()) : delete e.tipoItem, o.mudou()) }))
                : null,
              s.id === 'ataques'
                ? h('label', { class: 'we-linha', title: 'Para itens que se desgastam (isqueiro, óleo…). Quando os usos acabam o item fica inútil e só serve para vender.' }, 'Usos ', h('input', { type: 'number', min: 0, max: 999, step: 1, class: 'we-peso', value: e.usosMax || '', placeholder: 'sem limite', onInput: (ev) => { const n = parseInt(ev.target.value, 10); if (n > 0) e.usosMax = n; else (delete e.usosMax, delete e.precoGasto); o.mudou(); } }))
                : null,
              s.id === 'ataques'
                ? h('label', { class: 'we-linha', title: 'Preço de tabela quando os usos acabam. Em branco = ¼ do preço normal.' }, 'Preço se gasto ', h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: e.precoGasto || '', placeholder: 'auto (¼)', onInput: (ev) => { const n = parseInt(ev.target.value, 10); if (n > 0) e.precoGasto = n; else delete e.precoGasto; o.mudou(); } }))
                : null,
              h('datalist', { id: 'dl-tipos-item' }, TIPOS_ITEM.map((t) => h('option', { value: t }))),
              h('datalist', { id: 'dl-tags' }, ['Ataque', 'Arma', 'Implante', 'Habilidade', 'Item', 'Armadura', 'Consumível', 'Traço', 'Magia'].map((t) => h('option', { value: t })))
            ),
        e.criatura || traco || vila || (s.tipo === 'racas' && !emGrupo) ? null : campos,
        e.criatura || traco || vila || (s.tipo === 'racas' && !emGrupo) ? null : h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.campos.push({ id: uid(), rotulo: 'Campo', valor: '' }), desenharCampos(), o.mudou()) }, '+ Campo'),
        desc,
        s.id === 'viagens' || s.id === 'guildas' ? mapaForm(e, c, redesenhar) : null,
        s.id === 'guildas' ? guildaForm(e) : null,
        ponto ? [pontoLojaForm(e), pontosForm(e, 'ponto')] : ['lugar', 'bairro'].includes(tipoLocal(s, c)) ? pontosForm(e, 'lugar') : s.id === 'ataques' && c.id === 'itens' ? [efeitosForm(e), custosForm(e, true)] : (s.id === 'ataques' && c.id === 'armas') || s.tipo === 'magias' || s.tipo === 'pactos' || ((s.tipo === 'racas' && emGrupo) || s.tipo === 'mecanicas') ? [habilidadeForm(e), custosForm(e), efeitosExtraForm(e)] : null,
        !e.criatura && !traco && !vila && ((s.id === 'ataques' && c.id !== 'itens') || s.tipo === 'magias' || s.tipo === 'pactos' || ((s.tipo === 'racas' && emGrupo) || s.tipo === 'mecanicas')) ? versoForm(e) : null,
        !e.criatura && s.tipo !== 'profissoes' && !vila ? bonusForm(e) : null,
        s.tipo === 'mecanicas' || c.mecanica ? usaForm(e) : null,
        s.tipo === 'racas' && !emGrupo && restritas.length
          ? h(
              'div',
              { class: 'we-permite-in' },
              h('strong', {}, 'Categorias restritas que esta raça pode usar'),
              restritas.length
                ? restritas.map((k) =>
                    h(
                      'label',
                      { class: 'chk' },
                      h('input', {
                        type: 'checkbox',
                        checked: (e.permite || []).includes(k.id),
                        onChange: (ev) => {
                          e.permite = (e.permite || []).filter((x) => x !== k.id);
                          if (ev.target.checked) e.permite.push(k.id);
                          o.mudou();
                        },
                      }),
                      ' ' + k.nome
                    )
                  )
                : h('span', { class: 'vazio' }, 'Nenhuma categoria restrita criada ainda.')
            )
          : null,
        h('div', { class: 'we-fim' }, h('button', { type: 'button', class: 'btn', onClick: cancelar }, '✕ Cancelar'), h('button', { type: 'button', class: 'btn ativo', onClick: () => (sair(), redesenhar()) }, '✓ Concluir'))
      );
      // raças: editor em tela cheia, com abas
      if (s.tipo === 'racas' && !emGrupo) {
        return RPG.editorRaca.abrir({
          e, art, cancelar,
          // ao concluir, a página inteira da raça (lista de mecânicas, nome no menu) é desenhada de novo
          concluir: () => { if (e.nome && c.nome !== e.nome) c.nome = e.nome; sair(); o.mudou(); tudo(); },
          estados: art.querySelector('.we-estados'),
          // o nome digitado no editor vale também para o nome da categoria (menu e título)
          aoMudar: () => { if (e.nome && c.nome !== e.nome) c.nome = e.nome; o.mudou(); },
          aindaEditando: () => est.edit === e.id,
          ferramentas: { bonusForm, ir: (sec, cat) => ir(sec, cat) },
        });
      }
      // Formulário organizado: cabeça (imagem · dados · prévia) e painéis (campos, efeito, custo, bônus)
      if (simples) {
        const q = (sel) => art.querySelector(':scope > ' + sel);
        const nome = q('.we-nome-in'), img = q('.we-imagem'), par = q('.we-linha-par'), descEl = q('textarea.we-desc-in'), camposEl = q('.we-campos'), bon = q('.we-bonus');
        const addCampo = [...art.querySelectorAll(':scope > button')].find((b) => b.textContent.trim() === '+ Campo');
        if (addCampo) addCampo.classList.add('we-add');
        const efs = [...art.querySelectorAll(':scope > .we-efeitos')];
        const versoEl = q('.we-verso');
        const fim = art.lastElementChild;
        // tag em botões (Ataque / Defesa / Efeito); o campo continua aceitando outras tags
        const tagIn = par && par.querySelector('input[list="dl-tags"]');
        const chips = h('div', { class: 'we-tags' });
        // cores: de todas as cartas com esta tag, ou só desta carta
        const corRow = h('div', { class: 'we-cor-linha' });
        const BL = RPG.blocos;
        const desenharCor = () => {
          const k = BL.chaveTag(e.tag);
          const cfg = () => (camp().config.coresTags = camp().config.coresTags || {});
          const linha = (rotulo, valor, aoMudar, aoLimpar, tem) =>
            h('label', { class: 'we-linha we-cor' }, rotulo + ' ', h('input', { type: 'color', value: valor || '#888888', 'aria-label': rotulo, onInput: (ev) => { aoMudar(ev.target.value); o.mudou(); } }),
              h('button', { type: 'button', class: 'btn pequeno', onClick: (ev) => { ev.preventDefault(); aoLimpar(); o.mudou(); desenharCor(); atualizarPrevia(); } }, 'Padrão'),
              h('span', { class: 'dica' }, tem ? '' : ' (cor padrão)'));
          corRow.replaceChildren(
            k ? linha(`Cor da tag "${e.tag}" (todas as cartas)`, BL.corTag(e.tag, null), (v) => (cfg()[k] = v), () => delete cfg()[k], !!BL.corTag(e.tag, null)) : h('span', { class: 'dica' }, 'Escolha uma tag para poder dar cor a ela.'),
            linha('Cor só desta carta', e.corCard, (v) => (e.corCard = v), () => delete e.corCard, !!e.corCard)
          );
        };
        // vai para as Habilidades de Combate? (independente da tag)
        const combRow = h('label', { class: 'we-linha we-comb' }, 'Usar em combate ',
          h('select', { class: 'sel', 'aria-label': 'Usar em combate', onChange: (ev) => { const v = ev.target.value; if (v === 'auto') delete e.combate; else e.combate = v === 'sim'; o.mudou(); atualizarPrevia(); } },
            ...[['auto', 'Automático (pela tag: Ataque, Defesa, Efeito, Especial)'], ['sim', 'Sim — aparece nas Habilidades de Combate'], ['nao', 'Não — fica só na ficha']].map(([v, t]) => h('option', { value: v, selected: (e.combate === true ? 'sim' : e.combate === false ? 'nao' : 'auto') === v }, t))),
          ajudaQ('Use "Sim" em um implante com tag Implante que também ataca (ex.: braço) e "Não" em algo que não deve ocupar espaço de combate (ex.: olho mecânico).'));
        const rarRow = h('label', { class: 'we-linha we-comb' }, 'Raridade ',
          h('select', { class: 'sel', 'aria-label': 'Raridade', onChange: (ev) => { if (ev.target.value) e.raridade = ev.target.value; else delete e.raridade; o.mudou(); atualizarPrevia(); } },
            h('option', { value: '' }, 'Comum'), ...Object.entries(RPG.blocos.RARIDADES).map(([k, r]) => h('option', { value: k, selected: e.raridade === k }, r.nome))),
          ajudaQ('Muda a cor da borda, o brilho e o nome da carta, como a raridade dos itens no Baldur\'s Gate 3.'));
        const passRow = h('label', { class: 'chk we-passiva' }, h('input', { type: 'checkbox', checked: !!e.passiva, onChange: (ev) => { if (ev.target.checked) e.passiva = true; else delete e.passiva; o.mudou(); atualizarPrevia(); } }), ' Passiva ', ajudaQ('A habilidade funciona sozinha (ex.: um efeito "ao eliminar um inimigo"). Não dá para clicar nela em batalha, então não gasta a rodada.'));
        const marcarChips = () => { [...chips.children].forEach((b) => b.classList.toggle('ativo', RPG.norm(e.tag) === RPG.norm(b.dataset.t))); desenharCor(); };
        for (const t of ['Ataque', 'Defesa', 'Efeito', 'Especial', 'Cura']) chips.append(h('button', { type: 'button', class: 'we-tag-b', 'data-t': t, onClick: () => { e.tag = t; if (tagIn) tagIn.value = t; marcarChips(); o.mudou(); } }, t));
        marcarChips();
        if (tagIn) tagIn.addEventListener('input', marcarChips);
        // prévia da carta (mesmo desenho da Batalha), atualizada enquanto edita
        const cartao = h('div', { class: 'we-previa-card' });
        const previa = h('div', { class: 'we-previa' }, h('span', { class: 'we-previa-t' }, 'Prévia da carta'), cartao);
        const atualizarPrevia = () => {
          const tg = RPG.norm(e.tag);
          try {
            cartao.replaceChildren(RPG.blocos.gradeAcoes([{ id: 'prev', nome: e.nome, tipo: tg === 'defesa' ? 'defesa' : 'ataque', efeito: RPG.blocos.ehEfeitoTag(e), especial: RPG.blocos.ehEspecial(e), campos: e.campos || [], item: e }], null, { um: true, previa: true }));
          } catch (err) { cartao.replaceChildren(); }
        };
        ['input', 'change', 'click'].forEach((ev) => art.addEventListener(ev, () => setTimeout(atualizarPrevia, 40)));
        atualizarPrevia();
        const painel = (titulo, ...filhos) => h('section', { class: 'we-painel' }, titulo ? h('div', { class: 'we-painel-t' }, titulo) : null, ...filhos);
        // 0.85.0 — duas colunas: à esquerda imagem, nome, tag e prévia; à direita abas (Geral · Campos · Efeitos · Custos · Verso · Bônus)
        const ehC = (el, c) => el && el.classList.contains(c);
        const efHab = efs.filter((el) => !ehC(el, 'we-ef-custo'));
        const efCusto = efs.filter((el) => ehC(el, 'we-ef-custo'));
        const abasDef = [
          ['geral', 'Geral', [combRow, rarRow, passRow, par, corRow, descEl, s.tipo === 'mecanicas' || c.mecanica ? usaForm(e) : null]],
          ['campos', 'Campos', camposEl ? [camposEl, addCampo] : []],
          ['efeitos', 'Efeitos', efHab],
          ['custos', 'Custos', efCusto],
          ['verso', 'Verso', versoEl ? [versoEl] : []],
          ['bonus', 'Bônus', bon ? [bon] : []],
        ].filter(([id, , els]) => id === 'geral' || els.some(Boolean));
        const barra = h('div', { class: 'we-abas', role: 'tablist' });
        const corpo = h('div', { class: 'we-aba-corpo' });
        const mostrar = (id) => {
          est.abaEd = id;
          [...barra.children].forEach((b) => { const on = b.dataset.aba === id; b.classList.toggle('ativo', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
          [...corpo.children].forEach((pn) => { pn.hidden = pn.dataset.aba !== id; });
        };
        for (const [id, rot, els] of abasDef) {
          barra.append(h('button', { type: 'button', class: 'we-aba', role: 'tab', 'data-aba': id, onClick: () => mostrar(id) }, rot));
          corpo.append(h('section', { class: 'we-aba-painel', 'data-aba': id }, ...els.filter(Boolean)));
        }
        art.replaceChildren(
          h('div', { class: 'we-duas' },
            h('aside', { class: 'we-esq' }, img, nome, chips, previa),
            h('div', { class: 'we-dir' }, barra, corpo)),
          fim
        );
        mostrar(abasDef.some(([id]) => id === est.abaEd) ? est.abaEd : 'geral');
      }
      // 1.12 — locais (Externo, Comércio, Interno, Bairro): duas colunas, imagem e nome à esquerda, abas à direita
      if (vila) {
        const q = (sel) => art.querySelector(':scope > ' + sel);
        const nome = q('.we-nome-in'), img = q('.we-imagem'), par = q('.we-linha-par'), descEl = q('textarea.we-desc-in'), mapa = q('.we-mapa-form'), loja = q('.we-loja-form'), pontosEl = q('.we-pontos-form'), guildaEl = q('.we-guilda-form');
        const fim = art.lastElementChild;
        const sec = (id) => (loja ? loja.querySelector(':scope > [data-sec="' + id + '"]') : null);
        const tipoNome = s.id === 'guildas' ? 'Guilda' : tipoLocal(s, c) === 'ponto' || tipoLocal(s, c) === 'interno' ? c.nome || 'Local' : RPG.wiki.NOME_TIPO ? RPG.wiki.NOME_TIPO[tipoLocal(s, c)] : '';
        const abasDef = [
          ['geral', 'Geral', [par, sec('geral'), descEl]],
          ['mapa', 'Mapa', mapa && mapa.children.length ? [mapa] : []],
          ['guilda', '🏅 Patentes e quadro', guildaEl ? [guildaEl] : []],
          ['comercio', '🛒 Comércio', [sec('comercio')]],
          ['servicos', '🛏️ Serviços e cassino', [sec('servicos')]],
          ['dialogos', '💬 Diálogos', [sec('dialogos')]],
          ['locais', 'Locais dentro', pontosEl ? [pontosEl] : []],
        ].filter(([id, , els]) => id === 'geral' || els.some(Boolean));
        const barra = h('div', { class: 'we-abas', role: 'tablist' });
        const corpo = h('div', { class: 'we-aba-corpo' });
        const mostrar = (id) => {
          est.abaLocal = id;
          [...barra.children].forEach((b) => { const on = b.dataset.aba === id; b.classList.toggle('ativo', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
          [...corpo.children].forEach((pn) => { pn.hidden = pn.dataset.aba !== id; });
        };
        for (const [id, rot, els] of abasDef) {
          barra.append(h('button', { type: 'button', class: 'we-aba', role: 'tab', 'data-aba': id, onClick: () => mostrar(id) }, rot));
          corpo.append(h('section', { class: 'we-aba-painel', 'data-aba': id }, ...els.filter(Boolean)));
        }
        art.classList.add('we-local-ed');
        art.replaceChildren(
          h('div', { class: 'we-duas' },
            h('aside', { class: 'we-esq' }, img, nome, tipoNome ? h('span', { class: 'bn-chip' }, (s.id === 'guildas' ? '🏅' : (RPG.wiki.ICONE_TIPO || {})[tipoLocal(s, c)] || '') + ' ' + tipoNome) : null),
            h('div', { class: 'we-dir' }, barra, corpo)),
          fim
        );
        mostrar(abasDef.some(([id]) => id === est.abaLocal) ? est.abaLocal : 'geral');
      }
      return art;
    }

    // Cartão da própria raça: imagem grande + descrição + bônus (a página da raça)
    function cartaoRaca(e, redesenhar, cat) {
      const P = RPG.modelo.BASE_PADRAO;
      const n = (x, p) => (x == null || x === '' || Number.isNaN(Number(x)) ? p : Math.round(Number(x)));
      const stats = [['Vida', n(e.vidaBase, P.vida), e.corVida, '❤️'], ['Armadura', n(e.armaduraBase, 0), null, '🛡️'], ['Iniciativa', n(e.iniciativaBase, P.iniciativa), null, '⚡'], ['Capacidade', n(e.capacidadeBase, P.capacidade), null, '🎒']];
      const painel = h(
        'div',
        { class: 'raca-stats' },
        ...stats.map(([rot, v, cor, ic]) => {
          const el = h('div', { class: 'raca-stat' }, h('i', { class: 'raca-stat-ic' }, ic), h('div', {}, h('strong', {}, String(v)), h('small', {}, rot)));
          if (cor) el.style.setProperty('--cor', cor);
          return el;
        })
      );
      const recursos = (e.recursos || []).map((r) => {
        const el = h('span', { class: 'raca-recurso rc-recurso', title: r.modo === 'enche' ? 'Começa vazio e enche' : 'Começa cheio e gasta' }, h('b', {}, r.nome), h('span', { class: 'rc-cx' }, ...Array.from({ length: Math.min(12, Number(r.total) || 0) }, () => h('u', { class: r.modo === 'enche' ? '' : 'cheia' }))));
        if (r.cor) el.style.setProperty('--cor', r.cor);
        return el;
      });
      const resEst = RPG.medidores.resumoRaca(e);
      return h(
        'article',
        { class: 'wiki-entrada raca-hero rc-novo' },
        h(
          'div',
          { class: 'raca-info' },
          h('div', { class: 'we-topo' }, h('span', { class: 'etq' }, 'Raça'), h('div', { class: 'we-ferr' }, h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((est.edit = e.id), redesenhar()) }, '✎ Editar'))),
          painel,
          e.descricao ? h('p', { class: 'we-desc' }, e.descricao) : h('p', { class: 'vazio' }, 'Sem descrição. Clique em Editar.'),
          recursos.length ? h('div', { class: 'raca-chips' }, h('small', {}, 'Recursos'), ...recursos) : null,
          resEst.nVitais ? h('div', { class: 'raca-chips' }, h('small', {}, 'Essenciais'), ...resEst.vitais) : null,
          RPG.bonusAberto(e.bonus)
        )
      );
    }

    // Imagem da entrada (raças e implantes): aparece na Wiki e na hora de escolher; não vai para a ficha
    function imagemForm(e) {
      const raiz = h('div', { class: 'we-imagem' });
      const arq = h('input', {
        type: 'file', accept: 'image/*', class: 'oculto',
        onChange: async (ev) => {
          const f = ev.target.files[0];
          if (!f) return;
          try {
            RPG.aplicarImagem(e, await RPG.importarImagem(f));
            o.mudou();
            desenhar();
          } catch (err) {
            RPG.toast('Não consegui ler essa imagem.');
          }
        },
      });
      const desenhar = () =>
        raiz.replaceChildren(
          e.imagem ? h('img', { class: 'we-img-prev', src: e.imagem, alt: '', style: e.imagemAltura ? `height:${e.imagemAltura}px !important` : null }) : h('div', { class: 'we-img-prev vazio-img' }, 'sem imagem'),
          h(
            'div',
            { class: 'we-img-btn' },
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => arq.click() }, e.imagem ? 'Trocar imagem' : 'Carregar imagem'),
            e.imagem ? h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { const r = await RPG.ajustarImagem(e.imagemOrig || e.imagem, { objeto: true, fx: e.imagemFx }); if (r) { if (!e.imagemOrig) e.imagemOrig = e.imagem; e.imagem = r.img; if (r.fx.length) e.imagemFx = r.fx; else delete e.imagemFx; o.mudou(); desenhar(); } } }, '🖼️ Editar imagem e efeitos') : null,
            e.imagem ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((e.imagem = ''), delete e.imagemOrig, delete e.imagemFx, delete e.imagemAltura, o.mudou(), desenhar()) }, 'Remover imagem') : null,
            e.imagem
              ? h('label', { class: 'we-altura' }, h('span', {}, 'Altura da imagem: ', h('b', {}, (e.imagemAltura || 200) + ' px')), h('input', { type: 'range', min: '120', max: '700', step: '10', value: String(e.imagemAltura || 200), onInput: (ev) => { const v = parseInt(ev.target.value, 10); e.imagemAltura = v === 200 ? undefined : v; if (v === 200) delete e.imagemAltura; ev.target.previousSibling.lastChild.textContent = v + ' px'; const im = raiz.querySelector('.we-img-prev'); if (im) im.style.setProperty('height', v + 'px', 'important'); }, onChange: () => o.mudou() }))
              : null
          ),
          arq
        );
      desenhar();
      return raiz;
    }

    // Efeitos de um item usável: Cura, Armadura ou Iniciativa, cada um com a sua duração
    // Habilidade com efeito (ataques/defesas): ao usar na Batalha, o efeito dura N rodadas ("contadores")
    const ajudaQ = (t) => h('span', { class: 'we-q', title: t, tabindex: '0' }, '?');
    // Condição ao acertar (Veneno, Sono…): select + chance + duração + intensidade. Serve para habilidades/armas e para ataques de criaturas.
    const PADRAO_COND = { Veneno: '1', Sangramento: '1', Queimadura: '1', Lentidão: '2', Paralisia: 50, Sono: 1, 'Aumento de dano': 2, 'Redução de dano': 1, 'Cura por rodada': '1d4', 'Dano por rodada': '1', 'Armadura temporária': 2, 'Bônus de Iniciativa': 2, 'Reflexo de dano': 50, 'Elo protetor': 50, Barreira: 5, Ressurreição: 3, 'Roubo de Vida': 50 };
    const rotDe = (t) => (RPG.blocos.CONDICOES[t] ? RPG.blocos.CONDICOES[t].rot : '');
    const NOVOS_EFEITOS = ['Aumento de dano', 'Redução de dano', 'Cura por rodada', 'Dano por rodada', 'Armadura temporária', 'Bônus de Iniciativa', 'Reflexo de dano', 'Barreira', 'Ressurreição', 'Roubo de Vida', 'Roubo de Vida', 'Atordoamento', 'Esquiva', 'Sangria vampírica', 'Dano imediato', 'Cura imediata', 'Antídoto', 'Corroer armadura', 'Confusão', 'Armadilha', 'Contra-ataque', 'Escudo regenerante', 'Torre', 'Resistir até o fim', 'Drenar armadura', 'Drenar iniciativa', 'Roubar ouro', 'Roubar item', 'Imunidade', 'Segunda chance'];
    function condLinha(obj, redesenhar) {
      const x = obj.condicao;
      const C = RPG.blocos.CONDICOES;
      const sel = h(
        'select',
        {
          class: 'sel',
          'aria-label': 'Condição ao acertar',
          onChange: (ev) => {
            const t = ev.target.value;
            if (!t) delete obj.condicao;
            else obj.condicao = { tipo: t, chance: x ? x.chance : 30, rodadas: x ? x.rodadas : 3, valor: PADRAO_COND[t] };
            o.mudou();
            redesenhar();
          },
        },
        h('option', { value: '' }, '— nenhuma —'),
        ...Object.keys(C).filter((t) => !NOVOS_EFEITOS.includes(t)).map((t) => h('option', { value: t, selected: !!x && x.tipo === t }, C[t].ic + ' ' + t))
      );
      if (!x) return [sel];
      return [
        sel,
        h('label', { class: 'we-linha' }, 'Chance % ', h('input', { type: 'number', class: 'cr-num', min: 1, max: 100, value: x.chance, 'aria-label': 'Chance em porcentagem', onInput: (ev) => ((x.chance = Math.max(1, Math.min(100, parseInt(ev.target.value, 10) || 100))), o.mudou()) })),
        h('label', { class: 'we-linha' }, 'Duração (rodadas) ', h('input', { type: 'number', class: 'cr-num', min: 1, max: 20, value: x.rodadas, onInput: (ev) => ((x.rodadas = Math.max(1, Math.min(20, parseInt(ev.target.value, 10) || 1))), o.mudou()) })),
        rotDe(x.tipo) ? h('label', { class: 'we-linha' }, rotDe(x.tipo) + ' ', h('input', { type: 'text', class: 'cr-dado', value: String(x.valor), placeholder: '1 ou 1d4', 'aria-label': rotDe(x.tipo), onInput: (ev) => ((x.valor = ev.target.value), o.mudou()) })) : null,
      ];
    }
    // "Minhas condições": pacotes de efeitos com nome e ícone, para usar como um tipo qualquer
    function condicoesProprias(aoFechar) {
      const cmp = camp();
      cmp.condicoes = cmp.condicoes || [];
      const C = RPG.blocos.CONDICOES;
      const corpo = h('div', { class: 'cp-corpo' });
      const desenhar = () =>
        corpo.replaceChildren(
          h('p', { class: 'dica' }, 'Uma condição própria é um pacote de efeitos com nome e ícone (ex.: Maldição = Dano por rodada 1 + Aumento de dano -1). Depois ela aparece na lista de tipos, em "Minhas condições".'),
          ...cmp.condicoes.map((p) =>
            h(
              'div',
              { class: 'cp-card' },
              h(
                'div',
                { class: 'cp-cab' },
                h('input', { type: 'text', class: 'cp-ic', value: p.icone, 'aria-label': 'Ícone (emoji)', onInput: (ev) => ((p.icone = Array.from(ev.target.value).slice(0, 2).join('') || '🧿'), o.mudou()) }),
                h('input', { type: 'text', class: 'cp-nome', value: p.nome, placeholder: 'Nome (ex.: Maldição)', 'aria-label': 'Nome da condição', onInput: (ev) => ((p.nome = ev.target.value.slice(0, 40)), o.mudou()) }),
                h('button', { type: 'button', class: 'btn-mini perigo', title: 'Excluir condição', 'aria-label': 'Excluir condição', onClick: () => (cmp.condicoes.splice(cmp.condicoes.indexOf(p), 1), o.mudou(), desenhar()) }, '✕')
              ),
              ...p.efeitos.map((ef) =>
                h(
                  'div',
                  { class: 'efeito-linha efx-linha' },
                  h('select', { class: 'sel', 'aria-label': 'Tipo', onChange: (ev) => ((ef.tipo = ev.target.value), (ef.valor = PADRAO_COND[ef.tipo] == null ? 1 : PADRAO_COND[ef.tipo]), o.mudou(), desenhar()) }, ...Object.keys(C).map((t) => h('option', { value: t, selected: ef.tipo === t }, C[t].ic + ' ' + t))),
                  rotDe(ef.tipo) ? h('label', { class: 'we-linha' }, rotDe(ef.tipo) + ' ', h('input', { type: 'text', class: 'cr-dado', value: String(ef.valor), placeholder: '2 ou 1d4', onInput: (ev) => ((ef.valor = ev.target.value), o.mudou()) })) : null,
                  h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover', 'aria-label': 'Remover efeito', onClick: () => (p.efeitos.splice(p.efeitos.indexOf(ef), 1), o.mudou(), desenhar()) }, '✕')
                )
              ),
              h('button', { type: 'button', class: 'btn pequeno', disabled: p.efeitos.length >= 6, onClick: () => (p.efeitos.push({ id: uid(), tipo: 'Dano por rodada', valor: '1' }), o.mudou(), desenhar()) }, '+ Efeito')
            )
          ),
          h('button', { type: 'button', class: 'btn', disabled: cmp.condicoes.length >= 30, onClick: () => (cmp.condicoes.push({ id: uid(), nome: 'Nova condição', icone: '🧿', efeitos: [{ id: uid(), tipo: 'Dano por rodada', valor: '1' }] }), o.mudou(), desenhar()) }, '+ Nova condição')
        );
      desenhar();
      RPG.modal({ titulo: '🧿 Minhas condições', corpo, botoes: [{ texto: 'Fechar' }], aoFechar });
    }
    // lista de efeitos personalizados (sandbox): cada linha = tipo + alvo + chance + duração + valor
    function nomesRecursos() {
      const nomes = ['Vida', 'Armadura', 'Iniciativa', 'Fúria', 'Autodestruição'];
      for (const s of camp().wiki.secoes) if (s.tipo === 'racas') for (const c of s.categorias) for (const e of c.entradas) for (const r of e.recursos || []) if (r.nome && !nomes.includes(r.nome)) nomes.push(r.nome);
      return nomes;
    }
    function listaEfeitosExtra(obj, redesenhar) {
      const C = RPG.blocos.CONDICOES;
      obj.efeitosExtra = obj.efeitosExtra || [];
      const abrir = (inicial) => RPG.efeitosJanela.escolher(inicial, { recursos: nomesRecursos() });
      const linhas = obj.efeitosExtra.map((x) =>
        RPG.efeitosJanela.cartao(x, {
          editar: async () => {
            const r = await abrir(x);
            if (!r) return;
            Object.keys(x).forEach((k) => delete x[k]);
            Object.assign(x, r);
            o.mudou();
            redesenhar();
          },
          remover: () => (obj.efeitosExtra.splice(obj.efeitosExtra.indexOf(x), 1), o.mudou(), redesenhar()),
        }));
      const novo = h('button', { type: 'button', class: 'btn pequeno primario', disabled: obj.efeitosExtra.length >= 6, onClick: async () => { const r = await abrir(null); if (!r) return; obj.efeitosExtra.push(r); o.mudou(); redesenhar(); } }, '+ Adicionar efeito');
      const minhas = h('button', { type: 'button', class: 'btn pequeno', onClick: () => condicoesProprias(redesenhar) }, '🧿 Minhas condições…');
      return [...linhas, h('div', { class: 'ef-acoes' }, novo, minhas)];
    }
    function efeitosExtraForm(e) {
      const raiz = h('div', { class: 'we-efeitos we-ef-extra' });
      const desenhar = () =>
        raiz.replaceChildren(
          h('strong', {}, 'Efeitos personalizados ', ajudaQ('Monte efeitos a gosto: aumento ou redução de dano, cura ou dano por rodada, Armadura temporária, Iniciativa e as condições. "No alvo" e "Em todos os inimigos" valem ao acertar; "Em quem usa" e "Em todo o seu lado" valem na hora de usar. Reflexo = % do dano devolvido a quem atacou; Barreira absorve dano; Ressurreição faz voltar uma vez ao cair. Valor negativo reduz. "Ganhar recurso" dá Vida, Armadura, Iniciativa, Fúria, Autodestruição ou um recurso da raça na hora; "Quando" = "Ao eliminar um inimigo" faz o efeito acontecer sempre que o personagem derrubar um inimigo (vale para qualquer carta equipada).')),
          ...listaEfeitosExtra(e, desenhar)
        );
      desenhar();
      return raiz;
    }
    function condicaoForm(e) {
      const raiz = h('div', { class: 'we-efeitos we-ef-cond' });
      const desenhar = () =>
        raiz.replaceChildren(
          h('strong', {}, 'Condição ao acertar ', ajudaQ('Primeiro rola o dano; depois a chance. Se der certo, o alvo fica com a condição pelas rodadas indicadas. Chance 100% = sempre. Pode ser só a condição, sem dano.')),
          h('div', { class: 'efeito-linha' }, ...condLinha(e, desenhar).filter(Boolean)),
          e.condicao && e.condicao.tipo === 'Veneno' ? h('p', { class: 'dica' }, 'Veneno tira Vida a cada rodada e ignora a Armadura.') : ''
        );
      desenhar();
      return raiz;
    }
    // Verso do card (0.80): uma segunda face, com nome, imagem, campos, custos e efeitos próprios
    function versoForm(e) {
      const raiz = h('div', { class: 'we-verso' });
      const desenhar = () => {
        const v = e.verso;
        if (!v) {
          raiz.replaceChildren(h('button', { type: 'button', class: 'btn pequeno', title: 'Cria uma segunda face para este card, que dá para virar na batalha', onClick: () => { e.verso = { id: uid(), nome: '', pericia: '', descricao: '', campos: [{ id: uid(), rotulo: 'Dano', valor: '' }], permite: [] }; o.mudou(); desenhar(); } }, '🔄 Adicionar verso ao card'));
          return;
        }
        v.campos = v.campos || [];
        const campos = h('div', { class: 'we-campos' });
        const desenharCampos = () =>
          campos.replaceChildren(...v.campos.map((k) => h('div', { class: 'at-campo editavel' },
            h('input', { type: 'text', class: 'we-rot-in', value: k.rotulo, placeholder: 'Campo', 'aria-label': 'Nome do campo do verso', onInput: (ev) => ((k.rotulo = ev.target.value), o.mudou()) }),
            h('input', { type: 'text', class: 'we-val-in', value: k.valor, placeholder: 'Valor', 'aria-label': 'Valor do campo do verso', onInput: (ev) => ((k.valor = ev.target.value), o.mudou()) }),
            h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover campo', 'aria-label': 'Remover campo', onClick: () => (v.campos.splice(v.campos.indexOf(k), 1), desenharCampos(), o.mudou()) }, '✕'))));
        desenharCampos();
        const desc = h('textarea', { class: 'we-desc-in', rows: 2, placeholder: 'Descrição do verso…', onInput: (ev) => ((v.descricao = ev.target.value), autosize(ev.target), o.mudou()) });
        desc.value = v.descricao || '';
        requestAnimationFrame(() => autosize(desc));
        raiz.replaceChildren(
          h('div', { class: 'we-verso-topo' }, h('strong', {}, '🔄 Verso do card '), ajudaQ('Em batalha o botão 🔄 vira o card (de graça). Usar o verso gasta a rodada como qualquer ação. O que já estava ativo continua ativo.'),
            h('button', { type: 'button', class: 'btn pequeno perigo', onClick: async () => { if (!(await RPG.confirmar('Remover o verso deste card?', 'Remover'))) return; delete e.verso; o.mudou(); desenhar(); } }, 'Remover verso')),
          h('input', { type: 'text', class: 'we-nome-in', value: v.nome || '', placeholder: 'Nome do verso (ex.: Prender o inimigo)', 'aria-label': 'Nome do verso', onInput: (ev) => ((v.nome = ev.target.value), o.mudou()) }),
          imagemForm(v),
          h('div', { class: 'we-linha-par' }, h('label', { class: 'we-linha' }, 'Tag ', h('input', { type: 'text', list: 'dl-tags', value: v.tag || '', placeholder: 'ex.: Ataque, Defesa, Efeito', onInput: (ev) => (ev.target.value.trim() ? (v.tag = ev.target.value.trim()) : delete v.tag, o.mudou()) }))),
          campos,
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => (v.campos.push({ id: uid(), rotulo: 'Campo', valor: '' }), desenharCampos(), o.mudou()) }, '+ Campo'),
          desc,
          h('label', { class: 'chk we-passiva' }, h('input', { type: 'checkbox', checked: !!v.passiva, onChange: (ev) => (ev.target.checked ? (v.passiva = true) : delete v.passiva, o.mudou()) }), ' Passiva (o verso funciona sozinho, não se usa)'),
          habilidadeForm(v), custosForm(v), efeitosExtraForm(v),
          h('label', { class: 'chk we-volta' }, h('input', { type: 'checkbox', checked: !!v.volta, onChange: (ev) => (ev.target.checked ? (v.volta = true) : delete v.volta, o.mudou()) }), ' Volta sozinho: depois de usar o verso em batalha, o card desvira')
        );
      };
      desenhar();
      return raiz;
    }
    function habilidadeForm(e) {
      const raiz = h('div', { class: 'we-efeitos we-ef-hab' });
      const lerContadores = () => { const m = String(e.descricao || '').match(/\[\s*(\d+)\s*contadores?\s*\]/i); return m ? Math.max(1, Math.min(20, parseInt(m[1], 10))) : null; };
      const desenhar = () => {
        const x = e.efeitoAtivo;
        raiz.replaceChildren(
          h('strong', {}, 'Efeito da habilidade ', ajudaQ('Opcional: usar a habilidade liga o efeito por N rodadas; o quadro brilha e mostra ⏳ com os contadores.')),
          h(
            'div',
            { class: 'efeito-linha' },
            h('select', { class: 'sel', 'aria-label': 'Tipo do efeito', onChange: (ev) => { const t = ev.target.value; if (!t) delete e.efeitoAtivo; else e.efeitoAtivo = { tipo: t, valor: t === 'roubo' ? 50 : 1, rodadas: lerContadores() || (x && x.rodadas) || 1 }; o.mudou(); desenhar(); } }, h('option', { value: '' }, '— nenhum —'), h('option', { value: 'roubo', selected: !!x && x.tipo === 'roubo' }, 'Roubar vida (% do dano em Vida)'), h('option', { value: 'cura', selected: !!x && x.tipo === 'cura' }, 'Curar por rodada')),
            x ? h('label', { class: 'we-linha' }, x.tipo === 'roubo' ? '% ' : 'Vida/rodada ', h('input', { type: 'number', class: 'cr-num', min: 1, max: 1000, value: x.valor, onInput: (ev) => { x.valor = Math.max(1, Math.min(1000, parseInt(ev.target.value, 10) || 1)); o.mudou(); } })) : null,
            x ? h('label', { class: 'we-linha' }, 'Contadores (rodadas) ', h('input', { type: 'number', class: 'cr-num', min: 1, max: 20, value: x.rodadas, onInput: (ev) => { x.rodadas = Math.max(1, Math.min(20, parseInt(ev.target.value, 10) || 1)); o.mudou(); } })) : null
          ),
          !x && lerContadores() ? h('p', { class: 'dica' }, `A descrição diz "[${lerContadores()} contadores]": escolha o tipo do efeito acima e a duração já vem preenchida.`) : ''
        );
      };
      desenhar();
      return raiz;
    }
    // Custos para usar uma habilidade (recurso da raça, estresse, vida, armadura, recarga, usos, item, moeda)
    const NOMES_CUSTO = { requisito: '🔧 Requer item (não gasta)', recurso: '⚡ Recurso da raça', estresse: '🧠 Estresse (enche)', vida: '❤ Vida', armadura: '🛡 Armadura', recarga: '⏳ Recarga (rodadas)', usos: '● Usos por batalha', item: '🎒 Item consumido', moeda: '💰 Moeda', suga: '🩸 Suga sangue (devolve % do dano)' };
    function nomesItensWiki() {
      const nomes = new Set();
      for (const sec of camp().wiki.secoes) if (sec.id === 'ataques') for (const c of sec.categorias) for (const x of [...c.entradas, ...(c.grupos || []).flatMap((g) => g.entradas)]) if (x.nome) nomes.add(x.nome);
      return [...nomes];
    }
    function recursosConhecidos() {
      const nomes = new Set(['Baterias']);
      for (const sec of camp().wiki.secoes) for (const c of sec.categorias) for (const x of [...c.entradas, ...(c.grupos || []).flatMap((g) => g.entradas)]) (x.recursos || []).forEach((r) => nomes.add(r.nome));
      return [...nomes];
    }
    function custosForm(e, soRequisito) {
      const raiz = h('div', { class: 'we-efeitos we-ef-custo' });
      const dl = h('datalist', { id: 'dl-recursos' }, ...recursosConhecidos().map((n) => h('option', { value: n })));
      const desenhar = () => {
        e.custos = e.custos || [];
        raiz.replaceChildren(
          h('strong', {}, soRequisito ? 'Requisito para usar ' : 'Custo e requisitos para usar ', ajudaQ('Opcional. Custo gasta algo ao usar. "Requer item" só exige ter outro item (ex.: um Detonador no acesso rápido) e não gasta nada. Se não puder usar, o quadro fica cinza e diz o motivo.')),
          h('datalist', { id: 'dl-itens-req' }, ...nomesItensWiki().map((n) => h('option', { value: n }))),
          dl,
          ...e.custos.map((c) => {
            const precisaNome = ['recurso', 'item', 'requisito', 'suga'].includes(c.tipo) || c.tipo === 'estresse';
            const req = c.tipo === 'requisito';
            return h(
              'div',
              { class: 'efeito-linha' },
              h('select', { class: 'sel', 'aria-label': 'Tipo do custo', onChange: (ev) => ((c.tipo = ev.target.value), o.mudou(), desenhar()) }, Object.entries(NOMES_CUSTO).filter(([v]) => !soRequisito || v === 'requisito').map(([v, t]) => h('option', { value: v, selected: v === c.tipo }, t))),
              precisaNome ? h('input', { type: 'text', class: 'cr-nome', list: c.tipo === 'item' || req ? 'dl-itens-req' : 'dl-recursos', placeholder: req ? 'Nome do item (ou A|B|C)' : c.tipo === 'item' ? 'Nome do item' : c.tipo === 'estresse' ? 'Estresse' : 'Nome do recurso', value: c.recurso || '', 'aria-label': 'Nome', onInput: (ev) => ((c.recurso = ev.target.value), o.mudou()) }) : null,
              req ? h('select', { class: 'sel', 'aria-label': 'Onde precisa estar', onChange: (ev) => ((c.onde = ev.target.value), o.mudou()) }, ...[['rapido', 'No acesso rápido'], ['equipado', 'Equipado'], ['mochila', 'No inventário']].map(([v, t]) => h('option', { value: v, selected: (c.onde || 'rapido') === v }, t))) : null,
              req ? h('label', { class: 'cr-gasta', title: 'Quantos usos do item este requisito consome a cada uso (0 = não gasta). Só vale se o item tiver "Usos" na Wiki. Dica: para aceitar vários itens, separe os nomes com | (ex.: Isqueiro|Tocha); gasta o primeiro da lista que ainda tiver usos.' }, 'gasta ', h('input', { type: 'number', class: 'cr-num', min: 0, max: 99, value: c.gasta || 0, 'aria-label': 'Usos gastos do item', onInput: (ev) => { const n = Math.max(0, parseInt(ev.target.value, 10) || 0); if (n > 0) c.gasta = n; else delete c.gasta; o.mudou(); } }), ' uso(s)') : null,
              c.tipo === 'recurso' ? h('label', { class: 'cr-gasta', title: 'Gasta todos os pontos que o recurso tiver na hora (precisa de pelo menos 1).' }, h('input', { type: 'checkbox', checked: !!c.tudo, onChange: (ev) => { if (ev.target.checked) (c.tudo = true), (c.dano = c.dano || 1); else (delete c.tudo, delete c.dano); o.mudou(); desenhar(); } }), ' gasta tudo') : null,
              c.tipo === 'recurso' && c.tudo ? h('label', { class: 'cr-gasta', title: 'Dano extra do ataque para cada ponto gasto (ex.: 5 pontos × 2 = +10 de dano).' }, '+', h('input', { type: 'number', class: 'cr-num', min: 0, max: 99, value: c.dano || 0, 'aria-label': 'Dano extra por ponto', onInput: (ev) => ((c.dano = Math.max(0, parseInt(ev.target.value, 10) || 0)), o.mudou()) }), ' dano por ponto') : null,
              c.tipo === 'recurso' && !c.tudo ? h('label', { class: 'cr-gasta', title: 'Encantar: dano extra para cada ponto gasto (0 = nenhum).' }, '+', h('input', { type: 'number', class: 'cr-num', min: 0, max: 99, value: c.dano || 0, 'aria-label': 'Dano extra por ponto', onInput: (ev) => { const v = Math.max(0, parseInt(ev.target.value, 10) || 0); if (v) c.dano = v; else delete c.dano; o.mudou(); } }), ' dano/ponto') : null,
              req || c.tudo ? null : h('input', { type: 'number', class: 'cr-num', min: 1, max: c.tipo === 'suga' ? 200 : 99, value: c.valor || 1, 'aria-label': 'Quanto', onInput: (ev) => ((c.valor = Math.max(1, parseInt(ev.target.value, 10) || 1)), o.mudou()) }),
              h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover custo', onClick: () => (e.custos.splice(e.custos.indexOf(c), 1), o.mudou(), desenhar()) }, '✕')
            );
          }),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.custos.push({ id: uid(), tipo: soRequisito ? 'requisito' : 'recurso', recurso: '', valor: 1 }), o.mudou(), desenhar()) }, '+ Custo')
        );
      };
      desenhar();
      return raiz;
    }
    // Recursos da raça: viram caixinhas na ficha (Energia, Sangue, Sanidade, Estresse…)
    // trocou o nome de uma caixa personalizada: os custos que usavam o nome antigo passam a usar o novo
    function renomearRecursoNosCustos(antes, depois) {
      const n = (x) => String(x || '').trim().toLowerCase();
      let qtd = 0;
      const troca = (lista) => { for (const c of lista || []) if ((c.tipo === 'recurso' || c.tipo === 'estresse') && n(c.recurso) === n(antes)) ((c.recurso = depois), qtd++); };
      for (const sec of camp().wiki.secoes) for (const c of sec.categorias || []) for (const x of [...(c.entradas || []), ...(c.grupos || []).flatMap((g) => g.entradas || [])]) { troca(x.custos); if (x.verso) troca(x.verso.custos); }
      if (qtd) RPG.toast(`${qtd} custo(s) que usavam "${antes}" agora usam "${depois}".`);
    }
    // 🛡️ Fraquezas, resistências e imunidades a um tipo de dano (raça e criatura): obj.fraquezas = [{ tipo, valor, imune? }]
    function defesasForm(obj, titulo) {
      const raiz = h('div', { class: 'we-efeitos' });
      const TIPOS = ['Corte', 'Perfurante', 'Contusão', 'Fogo', 'Gelo', 'Elétrico', 'Água', 'Veneno', 'Ácido', 'Sagrado', 'Sombrio', 'Sangue'];
      const desenhar = () => {
        const lista = (obj.fraquezas = obj.fraquezas || []);
        const modo = (x) => (x.imune ? 'imune' : Number(x.valor) < 0 ? 'resiste' : 'fraco');
        raiz.replaceChildren(
          h('strong', {}, titulo || '🛡️ Fraquezas, resistências e imunidades ', h('small', { class: 'dica' }, '(pelo "Tipo" do golpe: Fogo, Elétrico… — ou condição: Sono, Paralisia, Lentidão)')),
          h('datalist', { id: 'dl-tipos-dano' }, [...TIPOS, 'Sono', 'Paralisia', 'Lentidão'].map((t) => h('option', { value: t }))),
          ...lista.map((x) =>
            h('div', { class: 'cr-linha' },
              h('input', { type: 'text', class: 'we-nome-in', list: 'dl-tipos-dano', maxlength: 30, value: x.tipo || '', placeholder: 'Tipo de dano ou condição (Sono…)', 'aria-label': 'Tipo de dano ou condição', onInput: (ev) => { x.tipo = ev.target.value; o.mudou(); } }),
              h('select', { 'aria-label': 'Efeito', onChange: (ev) => { const m = ev.target.value; if (m === 'imune') { x.imune = true; x.valor = 0; } else { delete x.imune; x.valor = m === 'resiste' ? -Math.abs(Number(x.valor) || 1) || -1 : Math.abs(Number(x.valor) || 1) || 1; } o.mudou(); desenhar(); } },
                h('option', { value: 'fraco', selected: modo(x) === 'fraco' }, 'Fraqueza (+dano)'), h('option', { value: 'resiste', selected: modo(x) === 'resiste' }, 'Resistência (−dano)'), h('option', { value: 'imune', selected: modo(x) === 'imune' }, 'Imune (0 de dano)')),
              x.imune ? null : h('input', { type: 'number', class: 'cr-num', min: 1, max: 9, value: Math.abs(Number(x.valor)) || 1, 'aria-label': 'Quantidade', onInput: (ev) => { const n = Math.max(1, Math.min(9, parseInt(ev.target.value, 10) || 1)); x.valor = modo(x) === 'resiste' ? -n : n; o.mudou(); } }),
              h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover', onClick: () => (lista.splice(lista.indexOf(x), 1), o.mudou(), desenhar()) }, '✕'))),
          lista.length >= 12 ? null : h('button', { type: 'button', class: 'btn pequeno', onClick: () => (lista.push({ tipo: '', valor: 1 }), o.mudou(), desenhar()) }, '+ Tipo de dano')
        );
      };
      desenhar();
      return raiz;
    }
    function recursosForm(e) {
      const raiz = h('div', { class: 'we-efeitos' });
      const desenhar = () => {
        e.recursos = e.recursos || [];
        raiz.replaceChildren(
          h('strong', {}, 'Caixas personalizadas ', h('small', { class: 'dica' }, '(Magia, Fúria, Química…: cada uma vira uma fileira de caixinhas na ficha. Nas habilidades, use em Custos › "⚡ Recurso da raça" com o mesmo nome: só dá para usar se houver caixas suficientes. Vale para fichas que escolherem a raça depois de salvar)')),
          ...e.recursos.map((r) =>
            h(
              'div',
              { class: 'efeito-linha' },
              h('input', { type: 'text', class: 'cr-nome', placeholder: 'Nome (ex.: Energia)', value: r.nome || '', 'aria-label': 'Nome do recurso', onFocus: (ev) => (ev.target.dataset.antes = r.nome || ''), onInput: (ev) => ((r.nome = ev.target.value), o.mudou()), onChange: (ev) => { const antes = ev.target.dataset.antes || ''; const novo = (ev.target.value || '').trim(); if (antes && novo && antes !== novo) renomearRecursoNosCustos(antes, novo); ev.target.dataset.antes = novo; } }),
              h('input', { type: 'number', class: 'cr-num', min: 1, max: 20, value: r.total, title: 'Caixas', 'aria-label': 'Caixas', onInput: (ev) => ((r.total = Math.max(1, Math.min(20, parseInt(ev.target.value, 10) || 1))), o.mudou()) }),
              h('input', { type: 'color', value: r.cor || '#7a5cff', 'aria-label': 'Cor', onInput: (ev) => ((r.cor = ev.target.value), o.mudou()) }),
              h('select', { class: 'sel', 'aria-label': 'Modo', onChange: (ev) => ((r.modo = ev.target.value), o.mudou()) }, [['gasta', 'Gasta (começa cheio)'], ['enche', 'Enche (começa vazio, limite = caixas)']].map(([v, t]) => h('option', { value: v, selected: v === r.modo }, t))),
              h('select', { class: 'sel', 'aria-label': 'Recupera', onChange: (ev) => ((r.recupera = ev.target.value), o.mudou()) }, [['descanso', 'Recupera ao descansar (+8h)'], ['batalha', 'Recupera no fim da batalha'], ['rodada', 'Recupera 1 por rodada'], ['nunca', 'Não recupera sozinho']].map(([v, t]) => h('option', { value: v, selected: v === r.recupera }, t))),
              h('div', { class: 'rec-regras', style: 'display:flex;flex-wrap:wrap;gap:4px 14px;flex-basis:100%;font-size:12px;opacity:.9' },
                ...[['espera', '⏳ Ganha 1 ao esperar (usar uma defesa)'], ['esquiva', '💨 Ganha 1 ao esquivar de um golpe']].map(([g, t]) => h('label', { class: 'we-linha', title: 'O recurso ganha 1 ponto sozinho, na Batalha, quando isso acontece.' }, h('input', { type: 'checkbox', checked: (r.ganha || []).includes(g), onChange: (ev) => { const l = new Set(r.ganha || []); if (ev.target.checked) l.add(g); else l.delete(g); if (l.size) r.ganha = ['espera', 'esquiva'].filter((k) => l.has(k)); else delete r.ganha; o.mudou(); } }), ' ' + t)),
                h('label', { class: 'we-linha', title: 'Quando o recurso não tem pontos para pagar uma habilidade, o que falta sai da Vida (nunca abaixo de 1).' }, h('input', { type: 'checkbox', checked: !!r.vidaSeVazio, onChange: (ev) => { if (ev.target.checked) r.vidaSeVazio = true; else delete r.vidaSeVazio; o.mudou(); } }), ' 🩸 Sem pontos? Paga com Vida'),
                h('label', { class: 'we-linha', title: 'Quando a Vida chegaria a 0, gasta 1 ponto deste recurso e o personagem fica de pé com 1 de Vida. Use no modo "Gasta".' }, h('input', { type: 'checkbox', checked: !!r.salva, onChange: (ev) => { if (ev.target.checked) r.salva = true; else delete r.salva; o.mudou(); } }), ' 🐾 Salva da morte (gasta 1 ponto e fica com 1 de Vida)')),
              h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover recurso', onClick: () => (e.recursos.splice(e.recursos.indexOf(r), 1), o.mudou(), desenhar()) }, '✕')
            )
          ),
          h(
            'div',
            { class: 'efeito-linha' },
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.recursos.push({ id: uid(), nome: '', total: 3, cor: '#7a5cff', modo: 'gasta', recupera: 'descanso' }), o.mudou(), desenhar()) }, '+ Caixa'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.recursos.push({ id: uid(), nome: 'Magia', total: 5, cor: '#7a5cff', modo: 'gasta', recupera: 'descanso' }), o.mudou(), desenhar()) }, '+ Magia'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.recursos.push({ id: uid(), nome: 'Fúria', total: 5, cor: '#e5484d', modo: 'enche', recupera: 'batalha' }), o.mudou(), desenhar()) }, '+ Fúria'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.recursos.push({ id: uid(), nome: 'Química', total: 5, cor: '#39d353', modo: 'gasta', recupera: 'descanso' }), o.mudou(), desenhar()) }, '+ Química'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.recursos.push({ id: uid(), nome: 'Sanidade', total: 5, cor: '#4aa3ff', modo: 'gasta', recupera: 'descanso' }), o.mudou(), desenhar()) }, '+ Sanidade'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.recursos.push({ id: uid(), nome: 'Estresse', total: 5, cor: '#d9534f', modo: 'enche', recupera: 'descanso' }), o.mudou(), desenhar()) }, '+ Estresse'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Enche quando espera ou esquiva; gaste tudo num ataque (Custo "Gasta tudo") para um golpe mais forte', onClick: () => (e.recursos.push({ id: uid(), nome: 'Instinto Predador', total: 5, cor: '#e0a43a', modo: 'enche', recupera: 'batalha', ganha: ['espera', 'esquiva'] }), o.mudou(), desenhar()) }, '+ Instinto Predador'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Barra de sangue: gasta nas habilidades, volta com Suga sangue; sem pontos, paga com Vida', onClick: () => (e.recursos.push({ id: uid(), nome: 'Sangue', total: 10, cor: '#b3122a', modo: 'gasta', recupera: 'descanso', vidaSeVazio: true }), o.mudou(), desenhar()) }, '+ Sangue'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Cargas que salvam da morte; só voltam com um item (efeito "Recuperar recurso")', onClick: () => (e.recursos.push({ id: uid(), nome: 'Sete Vidas', total: 7, cor: '#d9534f', modo: 'gasta', recupera: 'nunca', salva: true }), o.mudou(), desenhar()) }, '+ Sete Vidas')
          )
        );
      };
      desenhar();
      return raiz;
    }
    // Quais raças podem usar esta entrada (Implantes, Traços, Sangromancia). Nenhuma marcada = todas.
    function todasRacas() {
      return camp().wiki.secoes.filter((x) => x.tipo === 'racas').flatMap((x) => x.categorias.flatMap((k) => k.entradas));
    }
    function usaForm(e) {
      const racas = todasRacas();
      return h('div', { class: 'we-permite-in' },
        h('strong', {}, 'Raças que podem usar ', ajudaQ('Marque as raças que podem escolher este card na criação do personagem. Nenhuma marcada = todas as raças.')),
        racas.length
          ? h('div', { class: 'we-permite-lista' }, ...racas.map((r) => h('label', { class: 'we-chk' }, h('input', { type: 'checkbox', checked: (e.usa || []).includes(r.id), onChange: (ev) => {
              const l = new Set(e.usa || []);
              if (ev.target.checked) l.add(r.id); else l.delete(r.id);
              if (l.size) e.usa = [...l]; else delete e.usa;
              o.mudou();
            } }), ' ' + (r.nome || 'Raça'))))
          : h('small', { class: 'dica' }, 'Ainda não há raças.'),
        h('small', { class: 'dica' }, 'Nenhuma marcada = todas as raças podem usar.'));
    }
    // Estados da raça (Estresse┃Calmo, Fome┃Saciado…): lista à esquerda (Essenciais e Bem-estar) e, à direita, os detalhes do Estado escolhido
    function estadosForm(e) {
      const M = RPG.medidores;
      const raiz = h('div', { class: 'we-efeitos we-estados' });
      let selId = null;
      const ajuda = 'Cada Estado é uma fileira de 10 caixas entre uma ponta ruim e uma ponta boa (ex.: Estresse ┃ Calmo). ⭐ Essencial destaca o Estado na ficha (fome, sede, sono ou a necessidade própria da raça). Para a raça NÃO precisar de algo, remova o Estado.';
      const campoNum = (m, k, max, passo, rot, dica) =>
        h('label', { class: 'est-num' }, h('span', {}, rot), h('input', { type: 'number', class: 'we-peso', min: 0, max, step: passo, value: m[k] || 0, onInput: (ev) => ((m[k] = Math.max(0, Math.min(max, Number(ev.target.value) || 0))), o.mudou()) }), h('small', { class: 'dica' }, dica));
      const meta = (m) => [m.porDia ? `cai ${m.porDia}/dia` : '', m.desc ? `sobe ${m.desc}/h ao descansar` : '', m.andar ? `cansa ${m.andar}/h andando` : '', m.tipo === 'comida' ? 'come' : m.tipo === 'agua' ? 'bebe' : '', m.fonte ? 'fonte: ' + m.fonte : ''].filter(Boolean).join(' · ') || 'sem variação automática';
      const desenhar = () => {
        const personalizado = Array.isArray(e.estados);
        const cab = h('strong', {}, '🌡️ Estados da raça ', ajudaQ(ajuda));
        if (!personalizado) {
          raiz.replaceChildren(cab, h('p', { class: 'dica' }, 'Esta raça usa o conjunto padrão (Estresse, Medo, Solidão, Sede, Fome, Cansaço). Personalize para escolher os Estados só desta raça.'),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((e.estados = M.padrao().map((m) => ({ ...m, gatilhos: [] }))), o.mudou(), desenhar()) }, '✎ Personalizar os Estados desta raça'));
          return;
        }
        if (!e.estados.some((m) => m.id === selId)) selId = e.estados[0] ? e.estados[0].id : null;
        const sel = e.estados.find((m) => m.id === selId);
        const item = (m) => h('button', { type: 'button', class: 'est-item' + (m.id === selId ? ' ativo' : '') + (m.vital ? ' vital' : ''), onClick: () => ((selId = m.id), desenhar()) },
          h('span', { class: 'est-item-ic' }, m.ic || (m.vital ? '⭐' : '•')),
          h('span', { class: 'est-item-txt' }, h('strong', {}, `${m.mau || '?'} ┃ ${m.bom || '?'}`), h('small', {}, meta(m))));
        const grupo = (tit, lista) => (lista.length ? [h('div', { class: 'est-grupo' }, tit), ...lista.map(item)] : []);
        const esq = h('div', { class: 'est-lista' },
          ...grupo('⭐ Essenciais', e.estados.filter((m) => m.vital)),
          ...grupo('🙂 Bem-estar', e.estados.filter((m) => !m.vital)),
          !e.estados.length ? h('p', { class: 'dica' }, 'Esta raça não tem Estados.') : null,
          h('div', { class: 'est-add' },
            h('select', { class: 'sel', id: 'est-novo-' + e.id }, h('option', { value: '' }, '➕ Adicionar Estado…'), ...[...M.PADRAO, ...M.MODELOS].map((m, i) => h('option', { value: String(i) }, `${m.ic ? m.ic + ' ' : ''}${m.mau} ┃ ${m.bom}`)), h('option', { value: 'x' }, '✏️ Em branco (personalizado)')),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => {
              const v = raiz.querySelector('#est-novo-' + e.id).value;
              if (!v || e.estados.length >= 14) return;
              const tudo = [...M.PADRAO, ...M.MODELOS];
              const md = M.novoModelo(v === 'x' ? { mau: 'Mau', bom: 'Bom' } : tudo[+v]);
              const novo = { ...md, id: uid(), gatilhos: [] };
              e.estados.push(novo);
              selId = novo.id;
              o.mudou(); desenhar();
            } }, 'Adicionar')),
          h('button', { type: 'button', class: 'btn pequeno', title: 'Esta raça volta a usar o conjunto padrão', onClick: () => (delete e.estados, o.mudou(), desenhar()) }, '↺ Voltar ao padrão'));
        let dir;
        if (!sel) dir = h('div', { class: 'est-det vazio' }, h('p', { class: 'dica' }, 'Adicione um Estado para configurar.'));
        else {
          sel.gatilhos = sel.gatilhos || [];
          const i = e.estados.indexOf(sel);
          const painel = (tit, ...f) => h('section', { class: 'est-painel' }, h('div', { class: 'est-painel-t' }, tit), ...f);
          dir = h('div', { class: 'est-det' },
            painel('Identidade',
              h('div', { class: 'est-linha' },
                h('label', { class: 'est-num' }, h('span', {}, 'Ponta ruim'), h('input', { type: 'text', value: sel.mau, maxlength: 24, placeholder: 'ex.: Sede de Sangue', onInput: (ev) => ((sel.mau = ev.target.value), o.mudou()) }), h('small', { class: 'dica' }, 'Caixas vazias')),
                h('label', { class: 'est-num' }, h('span', {}, 'Ponta boa'), h('input', { type: 'text', value: sel.bom, maxlength: 24, placeholder: 'ex.: Saciado', onInput: (ev) => ((sel.bom = ev.target.value), o.mudou()) }), h('small', { class: 'dica' }, 'Caixas cheias')),
                h('label', { class: 'est-num est-ic' }, h('span', {}, 'Ícone'), (() => {
                  const inp = h('input', { type: 'text', value: sel.ic || '', maxlength: 4, placeholder: '🩸', onInput: (ev) => ((sel.ic = ev.target.value), o.mudou()) });
                  const btn = h('button', { type: 'button', class: 'btn pequeno', title: 'Abrir a tabela com todos os ícones', onClick: async () => { const r = await RPG.escolherIcone(); if (r === null) return; sel.ic = r; o.mudou(); desenhar(); } }, '🎨 Escolher');
                  return h('span', { class: 'est-ic-linha' }, inp, btn);
                })(), h('small', { class: 'dica' }, 'Escolha na tabela ou digite um emoji'))),
              h('label', { class: 'est-chk' }, h('input', { type: 'checkbox', checked: !!sel.vital, onChange: (ev) => ((sel.vital = ev.target.checked), o.mudou(), desenhar()) }), ' ⭐ Essencial ', h('small', { class: 'dica' }, 'aparece em destaque na ficha, acima dos de bem-estar'))),
            painel('Ritmo',
              h('div', { class: 'est-linha' },
                campoNum(sel, 'porDia', 10, 0.5, 'Cai por dia', 'Só em viagem (tempo passando)'),
                campoNum(sel, 'desc', 10, 0.25, 'Sobe por hora', 'Ao descansar'),
                campoNum(sel, 'andar', 10, 0.1, 'Cai por hora andando', 'Cansaço da viagem'))),
            painel('De onde vem a satisfação',
              h('div', { class: 'est-linha' },
                h('label', { class: 'est-num' }, h('span', {}, 'Mantimento do grupo'), h('select', { class: 'sel', onChange: (ev) => ((sel.tipo = ev.target.value), o.mudou(), desenhar()) }, [['', 'Nenhum'], ['comida', 'Come: comida'], ['agua', 'Bebe: água']].map(([v, t]) => h('option', { value: v, selected: sel.tipo === v }, t))), h('small', { class: 'dica' }, 'Usa a comida/água do estoque do grupo')),
                h('label', { class: 'est-num' }, h('span', {}, 'Fonte própria (item)'), h('input', { type: 'text', value: sel.fonte || '', maxlength: 24, placeholder: 'ex.: Sangue', onInput: (ev) => ((sel.fonte = ev.target.value), o.mudou()) }), h('small', { class: 'dica' }, 'Nome ou tag do item que sacia')),
                sel.fonte ? campoNum(sel, 'ganho', 10, 1, 'Sobe por uso', 'Caixas por item usado') : null)),
            painel('Nos extremos',
              h('small', { class: 'dica' }, 'O que acontece quando o Estado chega na ponta ruim (todas as caixas vazias) ou na ponta boa (todas cheias).'),
              h('div', { class: 'est-linha' },
                campoNum(sel, 'mauDano', 5, 1, 'Ponta ruim: Vida por dia', 'Perde isto de Vida a cada dia que passar nela (nunca mata sozinho)'),
                h('label', { class: 'est-num' }, h('span', {}, 'Ponta ruim: adoece com'), h('select', { class: 'sel', onChange: (ev) => ((sel.mauMal = ev.target.value), o.mudou()) }, h('option', { value: '' }, 'Nada'), ...(RPG.males ? RPG.males.PRESETS : []).map((p) => h('option', { value: p.nome, selected: sel.mauMal === p.nome }, p.ic + ' ' + p.nome))), h('small', { class: 'dica' }, 'Ao chegar lá, ganha essa doença ou maldição')),
                campoNum(sel, 'bomCura', 5, 1, 'Ponta boa: cura por dia', 'Recupera isto de Vida a cada dia que passar nela')),
              h('div', { class: 'est-linha' },
                h('label', { class: 'est-num' }, h('span', {}, 'Aviso na ponta ruim'), h('input', { type: 'text', value: sel.mauTexto || '', maxlength: 160, placeholder: 'ex.: Você mal se aguenta de sede…', onInput: (ev) => ((sel.mauTexto = ev.target.value), o.mudou()) })),
                h('label', { class: 'est-num' }, h('span', {}, 'Aviso na ponta boa'), h('input', { type: 'text', value: sel.bomTexto || '', maxlength: 160, placeholder: 'ex.: Você se sente em plena forma.', onInput: (ev) => ((sel.bomTexto = ev.target.value), o.mudou()) })))),
            painel('Regras',
              h('small', { class: 'dica' }, 'Quando isto acontecer, o Estado muda (+ vai para a ponta boa, − para a ruim)'),
              ...sel.gatilhos.map((g) =>
                h('div', { class: 'efeito-linha' },
                  h('select', { class: 'sel', onChange: (ev) => ((g.quando = ev.target.value), o.mudou(), desenhar()) }, Object.entries(M.QUANDO).map(([v, t]) => h('option', { value: v, selected: g.quando === v }, t))),
                  g.quando === 'usar' || g.quando === 'atividade' ? h('input', { type: 'text', class: 'cr-nome', placeholder: g.quando === 'usar' ? 'Nome (ex.: Alaúde)' : 'Atividade (ex.: Cozinhar)', value: g.nome || '', onInput: (ev) => ((g.nome = ev.target.value), o.mudou()) }) : null,
                  h('input', { type: 'number', class: 'cr-num', min: -10, max: 10, value: g.v, title: 'Quanto muda (−10 a +10)', onInput: (ev) => ((g.v = Math.max(-10, Math.min(10, parseInt(ev.target.value, 10) || 0))), o.mudou()) }),
                  h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover regra', onClick: () => (sel.gatilhos.splice(sel.gatilhos.indexOf(g), 1), o.mudou(), desenhar()) }, '✕'))),
              h('button', { type: 'button', class: 'btn-mini', onClick: () => (sel.gatilhos.push({ id: uid(), quando: 'usar', nome: '', v: 1 }), o.mudou(), desenhar()) }, '+ Regra')),
            h('div', { class: 'est-rodape' },
              h('button', { type: 'button', class: 'btn pequeno', disabled: i === 0, onClick: () => (e.estados.splice(i - 1, 0, e.estados.splice(i, 1)[0]), o.mudou(), desenhar()) }, '↑ Subir'),
              h('button', { type: 'button', class: 'btn pequeno', disabled: i === e.estados.length - 1, onClick: () => (e.estados.splice(i + 1, 0, e.estados.splice(i, 1)[0]), o.mudou(), desenhar()) }, '↓ Descer'),
              h('button', { type: 'button', class: 'btn pequeno perigo', onClick: () => (e.estados.splice(i, 1), o.mudou(), desenhar()) }, '✕ Remover este Estado')));
        }
        raiz.replaceChildren(cab, h('div', { class: 'est-ed' }, esq, dir));
      };
      desenhar();
      return raiz;
    }
    // condições que um item pode remover: todas as negativas, cada condição de fábrica e as "Minhas condições"
    function opcoesRemocao() {
      const C = RPG.blocos.CONDICOES;
      return [['todas', '🧼 Todas as condições negativas'], ...RPG.blocos.NEGATIVAS().map((t) => [t, C[t].ic + ' ' + t]), ...(camp().condicoes || []).map((p) => ['pacote:' + p.id, (p.icone || '🧿') + ' ' + p.nome])];
    }
    function efeitosForm(e) {
      const raiz = h('div', { class: 'we-efeitos we-ef-item' });
      const desenhar = () => {
        e.efeitos = e.efeitos || [];
        raiz.replaceChildren(
          h('datalist', { id: 'dl-recursos-ef' }, ...recursosConhecidos().map((n) => h('option', { value: n }))),
          h('strong', {}, 'Efeitos ao usar ', ajudaQ('O item é consumido; usar gasta a vez na Batalha. Cura por rodadas = N de Vida a cada rodada. Dano em inimigos (bombas): só funciona na Batalha; a Armadura do inimigo absorve primeiro.')),
          ...e.efeitos.map((x) => {
            const durs = x.tipo === 'Condição' ? [['rodadas', 'Por rodadas']] : x.tipo === 'Dano' || x.tipo === 'Remover condição' || x.tipo === 'Recurso' ? [['instantaneo', 'Na hora']] : x.tipo === 'Cura' ? [['instantaneo', 'Na hora'], ['rodadas', 'Regenera por rodadas'], ['combate', 'Regenera até o fim da batalha']] : x.tipo === 'Iniciativa' ? [['rodadas', 'Por rodadas'], ['combate', 'Até o fim da batalha']] : [['instantaneo', 'Na hora (recupera)'], ['rodadas', 'Por rodadas'], ['combate', 'Até o fim da batalha']];
            if (!durs.some(([v]) => v === x.dur)) x.dur = durs[0][0];
            return h(
              'div',
              { class: 'efeito-linha' },
              h('select', { class: 'sel', 'aria-label': 'Tipo do efeito', onChange: (ev) => ((x.tipo = ev.target.value), o.mudou(), desenhar()) }, ['Cura', 'Armadura', 'Iniciativa', 'Dano', 'Condição', 'Remover condição', 'Recurso'].map((t) => h('option', { value: t, selected: t === x.tipo }, t === 'Recurso' ? '🔋 Recuperar recurso da raça' : t === 'Condição' ? '🔥 Aplicar condição nos inimigos' : t === 'Cura' ? 'Cura (Vida)' : t === 'Dano' ? '💣 Dano em inimigos' : t === 'Remover condição' ? '🧼 Remover condição' : t))),
              x.tipo === 'Remover condição' ? h('select', { class: 'sel', 'aria-label': 'Condição removida', onChange: (ev) => ((x.condicao = ev.target.value), o.mudou()) }, ...opcoesRemocao().map(([v, t]) => h('option', { value: v, selected: (x.condicao || 'todas') === v }, t))) : null,
              x.tipo === 'Condição' ? h('select', { class: 'sel', 'aria-label': 'Condição aplicada', onChange: (ev) => ((x.condicao = ev.target.value), o.mudou()) }, ...[['Queimadura', '🔥 Queimadura'], ['Veneno', '🧪 Veneno'], ['Sangramento', '🩸 Sangramento']].map(([v, t]) => h('option', { value: v, selected: (x.condicao || 'Queimadura') === v }, t))) : null,
              x.tipo === 'Dano' || x.tipo === 'Condição' ? h('select', { class: 'sel', 'aria-label': 'Quem leva o efeito', onChange: (ev) => ((x.alvo = ev.target.value), o.mudou()) }, ...[['um', 'No inimigo em campo'], ['todos', 'Em todos os inimigos']].map(([v, t]) => h('option', { value: v, selected: (x.alvo || 'um') === v }, t))) : null,
              x.tipo === 'Recurso' ? h('input', { type: 'text', class: 'cr-nome', list: 'dl-recursos-ef', placeholder: 'Nome do recurso (ex.: Sete Vidas)', value: x.recurso || '', 'aria-label': 'Recurso recuperado', onInput: (ev) => ((x.recurso = ev.target.value), o.mudou()) }) : null,
              x.tipo === 'Remover condição' ? null : h('input', { type: 'text', class: 'cr-num cr-dado', value: x.valor, placeholder: '3 ou 1d4', title: 'Quanto: um número (3) ou um dado (1d4, 2d6+1)', 'aria-label': 'Valor do efeito', onInput: (ev) => { const t = ev.target.value.replace(/\s+/g, '').toLowerCase(); x.valor = /^\d*d\d+(?:[+-]\d+)*$/.test(t) ? t : Math.max(0, parseInt(t, 10) || 0); o.mudou(); } }),
              h('select', { class: 'sel', 'aria-label': 'Duração', onChange: (ev) => ((x.dur = ev.target.value), o.mudou(), desenhar()) }, durs.map(([v, t]) => h('option', { value: v, selected: v === x.dur }, t))),
              x.dur === 'rodadas' ? h('label', { class: 'we-linha' }, h('input', { type: 'number', class: 'cr-num', min: 1, value: x.rodadas || 1, 'aria-label': 'Rodadas', onInput: (ev) => ((x.rodadas = Math.max(1, parseInt(ev.target.value, 10) || 1)), o.mudou()) }), ' rodadas') : null,
              h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover efeito', onClick: () => (e.efeitos.splice(e.efeitos.indexOf(x), 1), o.mudou(), desenhar()) }, '✕')
            );
          }),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.efeitos.push({ id: uid(), tipo: 'Cura', valor: 1, dur: 'instantaneo', rodadas: 1 }), o.mudou(), desenhar()) }, '+ Efeito')
        );
      };
      desenhar();
      return raiz;
    }

    // Ponto de interesse: dono, horário, ouro, o que vende/compra e os diálogos
    // como o local aparece no Mapa: bairro, cor da borda e efeito do hexágono
    const NOMES_EFEITO = { estatica: 'Estática cyberpunk', neon: 'Neon piscando', brilho: 'Brilho', pulso: 'Pulso', tremor: 'Tremor', ondas: 'Ondas', chuva: 'Chuva ácida', geiger: 'Contador Geiger (radiação)', neblina: 'Neblina', cinzas: 'Cinzas (vulcão)', esporos: 'Esporos (pântano)', neve: 'Neve', brasas: 'Brasas' };
    function mapaForm(e, c, redesenhar) {
      const tipoC = ehGuilda(e) ? 'ponto' : tipoLocal(achaSecao('viagens'), c);
      const ehBairro = ehZona(e) || tipoC === 'bairro';
      const bairros = zonas().filter((x) => x.id !== e.id);
      if (tipoC === 'interno' || tipoC === 'comum') return h('div', { class: 'we-mapa-form' });
      return h(
        'div',
        { class: 'we-mapa-form' },
        h('strong', {}, 'No Mapa'),
        tipoC === 'lugar' ? h('label', { class: 'chk', title: 'Numa cidade o grupo não acampa (aluga quarto na pousada) e não cria mapa próprio.' }, h('input', { type: 'checkbox', checked: ehCidade(e), onChange: (ev) => ((e.cidade = ev.target.checked), o.mudou(), redesenhar()) }), ' Este local é uma cidade (sem acampar e sem mapa próprio)') : null,
        tipoC === 'lugar' ? h('label', { class: 'chk', title: 'Quanto maior, menos batedores de carteira (e assaltos ao banco). Vazio = 3. Um bairro herda o da cidade se ficar vazio.' }, ' 🛡️ Segurança (1 a 5): ', h('select', { class: 'sel', 'aria-label': 'Segurança', onChange: (ev) => { ev.target.value ? (e.seguranca = parseInt(ev.target.value, 10)) : delete e.seguranca; o.mudou(); } }, h('option', { value: '' }, 'padrão (3)'), ...[1, 2, 3, 4, 5].map((n) => h('option', { value: n, selected: e.seguranca === n }, n + (n === 1 ? ' (perigosa)' : n === 5 ? ' (muito segura)' : '')))) ) : null,
        tipoC === 'lugar' ? h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.zona, onChange: (ev) => (ev.target.checked ? (e.zona = true) : delete e.zona, o.mudou(), redesenhar()) }), ' Este local é uma ' + RPG.vocab().bairro.s.toLowerCase() + ' / zona (agrupa outros locais; a cor e o efeito valem para eles)') : null,
        h('label', { class: 'we-linha' }, 'Ilustração no mapa ', h('select', { class: 'sel', 'aria-label': 'Ilustração do local no mapa', onChange: (ev) => (ev.target.value ? (e.arte = ev.target.value) : delete e.arte, o.mudou(), redesenhar()) }, h('option', { value: '', selected: !e.arte }, '— automática (pelo nome) —'), h('option', { value: 'nenhuma', selected: e.arte === 'nenhuma' }, 'Nenhuma'), ...RPG.mapaArte.LOCAIS.map(([id, nome]) => h('option', { value: id, selected: e.arte === id }, nome))), h('span', { class: 'dica' }, ' (ignorada se o local tiver imagem própria)')),
        ehBairro ? null : rotulado(RPG.vocab().bairro.s + ' / zona', seletor(e, 'bairroRef', bairros, bairros.length ? '— nenhum —' : '— marque um Externo como zona —')),
        h(
          'div',
          { class: 'we-linha-par' },
          h(
            'label',
            { class: 'we-linha we-cor' },
            'Cor da borda ',
            h('input', { type: 'color', value: e.corBorda || '#8a93a6', onInput: (ev) => ((e.corBorda = ev.target.value), o.mudou()) }),
            h('button', { type: 'button', class: 'btn pequeno', onClick: (ev) => (ev.preventDefault(), delete e.corBorda, o.mudou(), redesenhar()) }, 'Sem cor'),
            h('span', { class: 'dica' }, e.corBorda ? '' : ehBairro ? ' (sem cor)' : ' (usa a cor do bairro, se houver)')
          ),
          rotulado('Efeito do hexágono', h('select', { class: 'sel', onChange: (ev) => (ev.target.value ? (e.efeito = ev.target.value) : delete e.efeito, o.mudou()) }, h('option', { value: '' }, ehBairro ? '— nenhum —' : '— nenhum (ou o do bairro) —'), RPG.modelo.EFEITOS_HEX.map((x) => h('option', { value: x, selected: e.efeito === x }, NOMES_EFEITO[x]))))
        ),
        h('label', { class: 'we-linha', title: 'Estações fixas deste local (não dá para carregar). Algumas atividades de Ofícios e a troca de Implantes só funcionam onde existe a estação certa.' }, 'Estações ', h('input', { type: 'text', value: (e.estacoes || []).join(', '), placeholder: 'ex.: Mesa de Reparos, Bigorna, Fogão', onInput: (ev) => { const l = ev.target.value.split(',').map((x) => x.trim()).filter(Boolean); l.length ? (e.estacoes = l) : delete e.estacoes; o.mudou(); } })),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.efeitoSempre, onChange: (ev) => (ev.target.checked ? (e.efeitoSempre = true) : delete e.efeitoSempre, o.mudou()) }), ' Efeito sempre ativo (não só ao passar o mouse)')
      );
    }
    // horário de funcionamento por menus (sem digitar): sem horário / 24 horas / abre e fecha
    const HORAS = Array.from({ length: 48 }, (_, i) => String(Math.floor(i / 2)).padStart(2, '0') + ':' + (i % 2 ? '30' : '00'));
    function horarioForm(e) {
      const j = RPG.relogio.lerHorario(e.horario);
      const modo0 = !e.horario ? 'sem' : /24/.test(e.horario) && !j ? '24h' : j ? 'def' : 'sem';
      const hh = (min) => String(Math.floor(min / 60) % 24).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
      let abre = j ? hh(j.de) : '08:00';
      let fecha = j ? hh(j.ate) : '18:00';
      const raiz = h('div', { class: 'we-horario' });
      let modo = modo0;
      const aplicar = () => {
        if (modo === 'sem') delete e.horario;
        else if (modo === '24h') e.horario = '24h';
        else e.horario = `${abre} – ${fecha}`;
        o.mudou();
      };
      const sel = (valor, aoMudar) => h('select', { class: 'sel', onChange: (ev) => aoMudar(ev.target.value) }, HORAS.map((x) => h('option', { value: x, selected: x === valor }, x)));
      const desenhar = () =>
        raiz.replaceChildren(
          h('span', { class: 'esp-rot' }, 'Horário de funcionamento'),
          h(
            'div',
            { class: 'we-horario-linha' },
            h('select', { class: 'sel', onChange: (ev) => ((modo = ev.target.value), aplicar(), desenhar()) }, [['sem', 'Sem horário (sempre aberto)'], ['24h', 'Aberto 24 horas'], ['def', 'Abre e fecha em…']].map(([v, n]) => h('option', { value: v, selected: modo === v }, n))),
            modo === 'def' ? h('span', {}, 'das') : null,
            modo === 'def' ? sel(abre, (v) => ((abre = v), aplicar())) : null,
            modo === 'def' ? h('span', {}, 'às') : null,
            modo === 'def' ? sel(fecha, (v) => ((fecha = v), aplicar())) : null
          )
        );
      desenhar();
      return raiz;
    }

    // "a partir de qual patente" (Guildas)
    function patenteSel(e, obj) {
      return h('select', { class: 'sel', 'aria-label': 'Patente mínima', onChange: (ev) => { ev.target.value ? (obj.patente = ev.target.value) : delete obj.patente; o.mudou(); } },
        h('option', { value: '' }, 'Sem exigência'), ...RPG.guildaPatentes(e).map((p) => h('option', { value: p.id, selected: obj.patente === p.id }, 'A partir de ' + p.nome)));
    }
    // aba da Guilda: patentes e quadro de missões
    function guildaForm(e) {
      const raiz = h('div', { class: 'we-guilda-form' });
      const desenhar = () => {
        if (!Array.isArray(e.patentes) || !e.patentes.length) e.patentes = RPG.PATENTES_PADRAO.map(([nome, mg], i) => ({ id: 'p' + i, nome, mg }));
        e.quadro = e.quadro || [];
        raiz.replaceChildren(
          h('strong', {}, '🏅 Patentes ', h('small', { class: 'dica' }, '(sobem sozinhas com as M.G. ganhas em missões desta guilda; gastar M.G. não faz descer)')),
          ...e.patentes.map((p, i) => h('div', { class: 'ponto-form-topo' },
            h('input', { type: 'text', class: 'at-rot-in', value: p.nome, 'aria-label': 'Nome da patente', onInput: (ev) => ((p.nome = ev.target.value), o.mudou()) }),
            h('label', { class: 'we-linha' }, 'a partir de ', h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: p.mg, 'aria-label': 'M.G. ganhas para chegar nessa patente', onInput: (ev) => ((p.mg = Math.max(0, parseInt(ev.target.value, 10) || 0)), o.mudou()) }), ' M.G. ganhas'),
            h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover patente', disabled: e.patentes.length <= 1, onClick: () => { const id = p.id; e.patentes.splice(i, 1); const tira = (x) => { if (x && x.patente === id) delete x.patente; }; (e.venda || []).forEach(tira); (e.servicos || []).forEach(tira); e.quadro.forEach(tira); o.mudou(); desenhar(); } }, '✕'))),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const ult = e.patentes.reduce((m, p) => Math.max(m, p.mg), 0); e.patentes.push({ id: uid(), nome: 'Nova patente', mg: ult + 50 }); o.mudou(); desenhar(); } }, '+ Patente'),
          h('strong', {}, '📜 Quadro de missões ', h('small', { class: 'dica' }, '(missões da Wiki que a guilda oferece; a recompensa em M.G. vem da própria missão)')),
          ...e.quadro.map((q, i) => { const w = achaEntrada(q.ref); return h('div', { class: 'ponto-form-topo' }, h('span', { class: 'ponto-nome' }, w ? w.nome : 'missão removida da Wiki'), patenteSel(e, q), h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Tirar do quadro', onClick: () => (e.quadro.splice(i, 1), o.mudou(), desenhar()) }, '✕')); }),
          h('button', { type: 'button', class: 'btn pequeno', onClick: async () => {
            const w = await escolher({ titulo: 'Missão do quadro', tipoSecao: 'missoes' });
            if (!w) return;
            if (e.quadro.some((q) => q.ref === w.id)) return RPG.toast('Essa missão já está no quadro.');
            e.quadro.push({ id: uid(), ref: w.id });
            o.mudou();
            desenhar();
          } }, '+ Missão no quadro'),
          h('p', { class: 'dica' }, 'Loja, pousada, pessoas e estações (Mesa de Reparos, bigorna…) ficam nas outras abas. Para a guilda ter várias sedes, coloque esta mesma Guilda em vários hexágonos do Mapa.')
        );
      };
      desenhar();
      return raiz;
    }
    function pontoLojaForm(e) {
      const txt = (rot, campo, ph) =>
        h('label', { class: 'we-linha' }, rot + ' ', h('input', { type: 'text', value: e[campo] || '', placeholder: ph, onInput: (ev) => (ev.target.value.trim() ? (e[campo] = ev.target.value) : delete e[campo], o.mudou()) }));
      const area = (rot, campo, ph) => {
        const t = h('textarea', { class: 'we-desc-in', rows: 2, placeholder: ph, 'aria-label': rot, onInput: (ev) => (ev.target.value.trim() ? (e[campo] = ev.target.value) : delete e[campo], autosize(ev.target), o.mudou()) });
        t.value = e[campo] || '';
        requestAnimationFrame(() => autosize(t));
        return h('div', { class: 'we-dialogo' }, h('strong', {}, rot), t);
      };
      const venda = h('div', { class: 'we-venda' });
      const desenharVenda = () => {
        e.venda = e.venda || [];
        venda.replaceChildren(
          h('strong', {}, 'Venda ', h('small', { class: 'dica' }, '(itens do Registro de Equipamentos; o preço vem de cada item; o número é o estoque, vazio = sem limite)')),
          h('label', { class: 'we-linha', title: 'De quantos em quantos dias o estoque volta ao máximo' }, 'Reposição do estoque a cada ', h('input', { type: 'number', class: 'cr-num', min: 1, max: 60, step: 1, placeholder: '3', value: e.reposicaoDias || '', onInput: (ev) => { const n = Math.round(Number(ev.target.value)); n >= 1 ? (e.reposicaoDias = n) : delete e.reposicaoDias; o.mudou(); } }), ' dias'),
          ...e.venda.map((v, i) => {
            const it = achaEntrada(v.ref);
            return h('div', { class: 'ponto-form-topo venda-linha' }, h('span', { class: 'ponto-nome' }, it ? it.nome : 'item removido da Wiki'), h('span', { class: 'ponto-desc' }, it && it.preco ? it.preco + ' ' + (ehGuilda(e) ? 'M.G.' : RPG.moeda().nl) : 'sem preço'), ehGuilda(e) ? patenteSel(e, v) : null, h('input', { type: 'number', class: 'cr-num', min: 1, step: 1, placeholder: '∞', title: 'Estoque (vazio = sem limite)', 'aria-label': 'Estoque', value: v.estoque || '', onInput: (ev) => { const n = Math.round(Number(ev.target.value)); n >= 1 ? (v.estoque = n) : delete v.estoque; o.mudou(); } }), h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover item à venda', onClick: () => (e.venda.splice(i, 1), o.mudou(), desenharVenda()) }, '✕'));
          }),
          h(
            'button',
            {
              type: 'button',
              class: 'btn pequeno',
              onClick: async () => {
                const it = await escolher({ titulo: 'Item à venda', secao: 'ataques' });
                if (!it) return;
                if (e.venda.some((v) => v.ref === it.id)) return RPG.toast('Esse item já está à venda aqui.');
                e.venda.push({ id: uid(), ref: it.id });
                o.mudou();
                desenharVenda();
              },
            },
            '+ Item à venda'
          )
        );
      };
      desenharVenda();
      return h(
        'div',
        { class: 'we-loja-form' },
        h('div', { class: 'we-sec', 'data-sec': 'geral' },
        h('label', { class: 'we-linha' }, 'Personagem dono (da Wiki) ', h('select', { class: 'sel', onChange: (ev) => (ev.target.value ? (e.proprietarioRef = ev.target.value) : delete e.proprietarioRef, o.mudou()) }, h('option', { value: '' }, '— nenhum (usar só o nome abaixo) —'), entradasDe('personagens').map((x) => h('option', { value: x.id, selected: e.proprietarioRef === x.id }, x.nome)))),
        h('div', { class: 'we-linha-par' }, txt('Proprietário', 'proprietario', 'nome do dono'), horarioForm(e)),
        bancoForm(e),
        coliseuForm(e),
        masmorraForm(e)
        ),
        h('div', { class: 'we-sec', 'data-sec': 'comercio' },
        ehGuilda(e) ? null : h('label', { class: 'we-linha' }, 'Paga em ', h('select', { class: 'sel', onChange: (ev) => { ev.target.value === 'mg' ? (e.moeda = 'mg') : delete e.moeda; o.mudou(); } }, h('option', { value: '', selected: e.moeda !== 'mg' }, RPG.moeda().nome), h('option', { value: 'mg', selected: e.moeda === 'mg' }, 'Moedas da Guilda (M.G.)'))),
        h(
          'div',
          { class: 'we-linha-par' },
          ehGuilda(e) ? null : h('label', { class: 'we-linha' }, RPG.moeda().nome + ' do comerciante ', h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: e.ouro == null ? '' : e.ouro, placeholder: '0', onInput: (ev) => { const n = parseInt(ev.target.value, 10); if (Number.isNaN(n)) delete e.ouro; else e.ouro = Math.max(0, n); o.mudou(); } })),
          compraEditor(e, o)
        ),
        (() => {
          const am = h('span', { class: 'tex-amostra' });
          const mostra = () => (e.textura ? am.setAttribute('data-tex', e.textura) : am.removeAttribute('data-tex'));
          mostra();
          return h('label', { class: 'we-linha', title: 'Textura de fundo da janela de mercadorias deste comércio (bem suave, só enfeite).' }, 'Textura da vitrine ',
            h('select', { class: 'sel', onChange: (ev) => (ev.target.value ? (e.textura = ev.target.value) : delete e.textura, mostra(), o.mudou()) },
              (RPG.mercado ? RPG.mercado.TEXTURAS : [['', 'Nenhuma']]).map(([v, n]) => h('option', { value: v, selected: (e.textura || '') === v }, n))), am);
        })(),
        venda
        ),
        h('div', { class: 'we-sec', 'data-sec': 'servicos' }, servicosForm(e), casaForm(e), cassinoForm(e), (() => {
          const t = h('textarea', { class: 'we-desc-in', rows: 4, placeholder: 'Um rumor por linha. Ex.:\nDizem que há luzes estranhas na mina abandonada.\nO ferreiro anda devendo dinheiro a gente perigosa.', 'aria-label': 'Rumores da pousada', onInput: (ev) => { const l = ev.target.value.split('\n').map((x) => x.trim()).filter(Boolean); l.length ? (e.rumores = l) : delete e.rumores; autosize(ev.target); o.mudou(); } });
          t.value = (e.rumores || []).join('\n');
          requestAnimationFrame(() => autosize(t));
          return h('div', { class: 'we-dialogo' }, h('strong', {}, '🗣️ Rumores ', h('small', { class: 'dica' }, '(na tela da pousada, "Ouvir rumores" sorteia um destes; um por linha)')), t);
        })()),
        h('div', { class: 'we-sec', 'data-sec': 'dialogos' },
        h('strong', {}, 'Opções do jogador no local'),
        area('Tem alguma missão para mim?', 'dialogoMissao', 'O que o vendedor responde…'),
        h(
          'label',
          { class: 'we-linha' },
          'Missão da Wiki (opcional) ',
          h('select', { class: 'sel', onChange: (ev) => (ev.target.value ? (e.missaoRef = ev.target.value) : delete e.missaoRef, o.mudou()) }, h('option', { value: '' }, '— nenhuma (usar os campos abaixo) —'), nomesDe('missoes').map((x) => h('option', { value: x.id, selected: e.missaoRef === x.id }, x.nome)))
        ),
        h(
          'div',
          { class: 'we-linha-par' },
          txt('Título da missão (opcional)', 'missaoTitulo', 'ex.: Ratos no porão'),
          h('label', { class: 'we-linha' }, 'Recompensa em ' + RPG.moeda().nl + ' ', h('input', { type: 'number', min: 0, step: 1, class: 'we-peso', value: e.missaoRecompensa || '', placeholder: '0', onInput: (ev) => { const n = parseInt(ev.target.value, 10); n > 0 ? (e.missaoRecompensa = n) : delete e.missaoRecompensa; o.mudou(); } }))
        ),
        area('Me fale mais sobre esse lugar', 'dialogoSobre', 'O que o vendedor responde…')
        )
      );
    }

    // Serviços do local (pousada, taverna…): cada um com preço por personagem, tempo e o que recupera
    const ICONE_SERV = { quarto: '🛏️', refeicao: '🍲', bebida: '🍺', pacote: '🏨', outro: '✨' };
    const MODELOS_SERV = [
      ['🛏️ Quarto individual', { nome: 'Quarto individual', tipo: 'quarto', preco: 8, horas: 8, descanso: 'longo', descricao: 'Cama própria e porta com tranca.' }],
      ['🛏️ Quarto coletivo', { nome: 'Quarto coletivo', tipo: 'quarto', preco: 3, horas: 8, descanso: 'longo', descricao: 'Camas lado a lado, um preço mais em conta.' }],
      ['💤 Dormir no salão', { nome: 'Dormir no salão', tipo: 'quarto', preco: 1, horas: 6, descanso: 'curto', descricao: 'Um canto perto da lareira.' }],
      ['🍲 Refeição', { nome: 'Refeição quente', tipo: 'refeicao', preco: 2, horas: 0.5, comida: 4 }],
      ['🍺 Bebida', { nome: 'Bebida da casa', tipo: 'bebida', preco: 1, horas: 0.25, agua: 3 }],
      ['🏨 Serviço completo', { nome: 'Serviço completo', tipo: 'pacote', preco: 15, horas: 8, descanso: 'longo', comida: 5, agua: 4, descricao: 'Quarto individual, jantar e café da manhã.' }],
    ];
    // 1.116 — cassino: fichas, preços e prêmios exclusivos
    function casaForm(e) {
      const num = (k, rot, ph) => h('label', { class: 'we-linha' }, rot + ' ', h('input', { type: 'number', class: 'cr-num', min: 0, step: 1, value: e[k] != null ? e[k] : '', placeholder: ph, onInput: (ev) => { const n = parseFloat(ev.target.value); (Number.isNaN(n) || n <= 0) ? delete e[k] : (e[k] = Math.round(n)); o.mudou(); } }));
      return h('div', { class: 'we-cassino' },
        h('strong', {}, '🏠 Residência'),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.casaGrupo, onChange: (ev) => { ev.target.checked ? (e.casaGrupo = true) : delete e.casaGrupo; o.mudou(); } }), ' Já é a casa do grupo (cama, baú e visitas)'),
        num('casaPreco', 'À venda por (ouro, vazio = não vende):', '0'),
        num('casaAluguel', 'Aluguel por semana (ouro, vazio = não aluga):', '0'),
        h('div', { class: 'we-estacoes' }, h('small', { class: 'dica' }, 'Estações da casa (vazio = padrão: cama, baú, fogão e visitas). A imagem do local vira o fundo da tela da casa.'),
          ...RPG.casa.ESTACOES.map((s) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: (e.casaEstacoes || RPG.casa.PADRAO).includes(s.k), onChange: (ev) => { const l = new Set(e.casaEstacoes || RPG.casa.PADRAO); ev.target.checked ? l.add(s.k) : l.delete(s.k); e.casaEstacoes = RPG.casa.ESTACOES.map((x) => x.k).filter((k) => l.has(k)); o.mudou(); } }), ` ${s.ic} ${s.nome}${s.breve ? ' (ainda sem função)' : ''} `, s.nivel ? h('select', { class: 'sel', 'aria-label': 'Nível de ' + s.nome, onChange: (ev) => { const n = parseInt(ev.target.value, 10); e.casaNiveis = e.casaNiveis || {}; n > 1 ? (e.casaNiveis[s.k] = n) : delete e.casaNiveis[s.k]; if (!Object.keys(e.casaNiveis).length) delete e.casaNiveis; o.mudou(); } }, [1, 2, 3].map((n) => h('option', { value: n, selected: ((e.casaNiveis || {})[s.k] || 1) === n }, 'nível ' + n))) : null))),
        num('fechadura', 'Dificuldade da fechadura (4 a 16, vazio = 9):', '9'),
        num('tesouro', 'Ouro escondido para quem arrombar:', '0'));
    }
    // tag "Banco" liga o banco sozinha (só ao digitar a tag; dá para desmarcar depois)
    let bancoRedesenhar = null;
    function autoBanco(e) { if (RPG.norm(e.tag) === 'banco' && !e.banco) { e.banco = true; if (bancoRedesenhar) bancoRedesenhar(); } }
    function bancoForm(e) {
      const num = (k, rot, ph, max) => h('label', { class: 'we-linha' }, rot + ' ', h('input', { type: 'number', class: 'cr-num', min: 0, max, step: 1, value: e[k] != null ? e[k] : '', placeholder: ph, onInput: (ev) => { const n = parseFloat(ev.target.value); (Number.isFinite(n) && n >= 0 ? (e[k] = n) : delete e[k]); o.mudou(); } }));
      const raiz = h('div', { class: 'we-cassino' });
      const desenhar = () => raiz.replaceChildren(h('strong', {}, '🏦 Banco'),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.naoAceitaCheque, onChange: (ev) => { ev.target.checked ? (e.naoAceitaCheque = true) : delete e.naoAceitaCheque; o.mudou(); } }), ' 📜 Esta loja não aceita trocar cheque por ouro'),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.banco, onChange: (ev) => { ev.target.checked ? (e.banco = true) : (delete e.banco, delete e.bancoJuros, delete e.bancoEmprestimo, delete e.assaltantes, delete e.assaltantesQtd, delete e.assaltoRecompensa); o.mudou(); desenhar(); } }), ' Este local é um banco (guarda ouro, juros, empréstimo, cofre de itens)'),
        ...(e.banco ? [num('bancoJuros', 'Juros do saldo (% por semana, vazio = 2):', '2', 50), num('bancoEmprestimo', 'Limite do empréstimo (ouro, vazio = 300, 0 = sem empréstimo):', '300', 99999), h('label', { class: 'we-linha' }, '🏴‍☠️ Assaltantes (criatura da Wiki; sem ela nunca há assalto) ', h('select', { class: 'sel', 'aria-label': 'Assaltantes', onChange: (ev) => { ev.target.value ? (e.assaltantes = ev.target.value) : (delete e.assaltantes, delete e.assaltantesQtd, delete e.assaltoRecompensa); o.mudou(); desenhar(); } }, h('option', { value: '' }, '— ninguém —'), entradasDe('perigos').filter((x) => x.criatura).map((x) => h('option', { value: x.id, selected: e.assaltantes === x.id }, x.nome)))), ...(e.assaltantes ? [num('assaltantesQtd', 'Quantos assaltantes (1 a 6, vazio = 3):', '3', 6), num('assaltoRecompensa', 'Recompensa por salvar o banco (ouro, vazio = 200):', '200', 99999)] : []), h('p', { class: 'dica' }, 'Há um banco só: o saldo vale em todas as agências. Ponha a agência dentro de uma cidade grande, como Local de Comércio.')] : []));
      bancoRedesenhar = desenhar;
      desenhar();
      return raiz;
    }
    function masmorraForm(e) {
      const raiz = h('div', { class: 'we-cassino' });
      const desenhar = () => {
        const lutadores = entradasDe('perigos').filter((x) => x.criatura);
        const lista = e.masmorra ? (e.masmorraCriaturas = e.masmorraCriaturas || []) : [];
        raiz.replaceChildren(h('strong', {}, '🗝️ Masmorra'),
          h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.masmorra, onChange: (ev) => { ev.target.checked ? (e.masmorra = true, e.masmorraDif = e.masmorraDif || 2, e.masmorraTema = e.masmorraTema || 'cripta') : (delete e.masmorra, delete e.masmorraTema, delete e.masmorraDif, delete e.masmorraCriaturas, delete e.masmorraChefe); o.mudou(); desenhar(); } }), ' Este local é uma masmorra (Luz, Ameaça, salas sorteadas a cada descida; a imagem do local vira a entrada)'),
          ...(e.masmorra ? [
            h('label', { class: 'we-linha' }, 'Tema ', h('select', { class: 'sel', onChange: (ev) => { e.masmorraTema = ev.target.value; o.mudou(); } }, ...[['cripta', 'Cripta'], ['caverna', 'Caverna'], ['ruina', 'Ruína'], ['esgoto', 'Esgoto'], ['laboratorio', 'Laboratório']].map(([k, n]) => h('option', { value: k, selected: (e.masmorraTema || 'cripta') === k }, n)))),
            h('label', { class: 'we-linha' }, 'Dificuldade ', h('select', { class: 'sel', onChange: (ev) => { e.masmorraDif = parseInt(ev.target.value, 10); o.mudou(); } }, ...[[1, '★ Fácil'], [2, '★★ Moderada'], [3, '★★★ Difícil'], [4, '★★★★ Mortal'], [5, '★★★★★ Lendária']].map(([k, n]) => h('option', { value: k, selected: (e.masmorraDif || 2) === k }, n)))),
            h('p', { class: 'dica' }, 'Criaturas que habitam a masmorra (vazio = qualquer criatura da Wiki):'),
            h('div', { class: 'we-chips' }, ...lista.map((id) => { const x = lutadores.find((y) => y.id === id); return h('span', { class: 'tag-chip' }, x ? x.nome : '(removida)', h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Tirar ' + (x ? x.nome : 'criatura'), onClick: () => { e.masmorraCriaturas = lista.filter((z) => z !== id); o.mudou(); desenhar(); } }, '✕')); })),
            h('select', { class: 'sel', 'aria-label': 'Adicionar criatura da masmorra', onChange: (ev) => { if (ev.target.value) { e.masmorraCriaturas = [...lista, ev.target.value]; o.mudou(); desenhar(); } } }, h('option', { value: '' }, '+ adicionar criatura…'), ...lutadores.map((x) => h('option', { value: x.id }, x.nome))),
            h('label', { class: 'we-linha' }, 'Chefe ', h('select', { class: 'sel', 'aria-label': 'Chefe da masmorra', onChange: (ev) => { ev.target.value ? (e.masmorraChefe = ev.target.value) : delete e.masmorraChefe; o.mudou(); } }, h('option', { value: '' }, 'o mais forte da lista'), ...lutadores.map((x) => h('option', { value: x.id, selected: e.masmorraChefe === x.id }, x.nome))))] : []));
      };
      desenhar();
      return raiz;
    }
    function coliseuForm(e) {
      const raiz = h('div', { class: 'we-cassino' });
      const num2 = (rot, obj, k, pad) => h('label', { class: 'we-linha' }, rot + ' ', h('input', { type: 'number', class: 'cr-num', min: 0, value: obj[k] || '', placeholder: String(pad), onInput: (ev) => { const n = Math.max(0, parseInt(ev.target.value, 10) || 0); n ? (obj[k] = n) : (k === 'coliseuTreino' || k === 'coliseuPatrocinio' ? delete obj[k] : (obj[k] = 0)); o.mudou(); } }));
      const desenhar = () => {
        const R = () => (e.coliseuRanks = e.coliseuRanks || {});
        const rk = (k) => (R()[k] = R()[k] || { taxa: 0, premio: 0, criaturas: [] });
        const lutadores = entradasDe('perigos').filter((x) => x.criatura);
        raiz.replaceChildren(h('strong', {}, '🏟️ Coliseu'),
          h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.coliseu, onChange: (ev) => { ev.target.checked ? (e.coliseu = true) : (delete e.coliseu, delete e.coliseuRanks, delete e.coliseuHonra, delete e.coliseuCampeao, delete e.coliseuTreino, delete e.coliseuPatrocinio, delete e.coliseuSemApostas, delete e.coliseuMargem); o.mudou(); desenhar(); } }), ' Este local é um coliseu (torneios de 3 lutas, com fama e prêmios)'),
          ...(e.coliseu ? [h('p', { class: 'dica' }, 'Fama para entrar: Bronze 0 · Prata 10 · Ouro 30 · Campeão 70. Escolha os lutadores de cada rank (as lutas 1 e 2 sorteiam 1; a final sorteia 2).'),
            ...RPG.coliseu.RANKS.map((r) => { const c = rk(r.k); return h('div', { class: 'we-sec-ranks' }, h('strong', {}, `${r.ic} ${r.nome}`),
              h('label', { class: 'we-linha' }, 'Taxa de entrada ', h('input', { type: 'number', class: 'cr-num', min: 0, value: c.taxa || '', placeholder: '0', onInput: (ev) => { c.taxa = Math.max(0, parseInt(ev.target.value, 10) || 0); o.mudou(); } })),
              h('label', { class: 'we-linha' }, 'Prêmio ', h('input', { type: 'number', class: 'cr-num', min: 0, value: c.premio || '', placeholder: '0', onInput: (ev) => { c.premio = Math.max(0, parseInt(ev.target.value, 10) || 0); o.mudou(); } })),
              r.k !== 'bronze' ? h('label', { class: 'we-linha' }, 'Rival (precisa vencer para entrar neste rank) ', h('select', { class: 'sel', 'aria-label': 'Rival do rank ' + r.nome, onChange: (ev) => { ev.target.value ? (c.rival = ev.target.value) : delete c.rival; o.mudou(); } }, h('option', { value: '' }, 'sem rival'), ...lutadores.map((x) => h('option', { value: x.id, selected: c.rival === x.id }, x.nome)))) : null,
              h('div', { class: 'we-chips' }, ...c.criaturas.map((id) => { const x = lutadores.find((y) => y.id === id); return h('span', { class: 'tag-chip' }, x ? x.nome : '(removida)', h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Tirar ' + (x ? x.nome : 'lutador'), onClick: () => { c.criaturas = c.criaturas.filter((z) => z !== id); o.mudou(); desenhar(); } }, '✕')); })),
              h('select', { class: 'sel', 'aria-label': 'Adicionar lutador em ' + r.nome, onChange: (ev) => { if (ev.target.value) { c.criaturas = [...c.criaturas, ev.target.value]; o.mudou(); desenhar(); } } }, h('option', { value: '' }, '+ adicionar lutador…'), ...lutadores.map((x) => h('option', { value: x.id }, x.nome)))); }),
            h('div', { class: 'we-sec-ranks' }, h('strong', {}, '⚔️ Luta de honra (rara, 1 duelo a cada 7 dias)'),
              h('select', { class: 'sel', 'aria-label': 'Lutador da luta de honra', onChange: (ev) => { if (ev.target.value) { e.coliseuHonra = { ...(e.coliseuHonra || { fama: 5, premio: 0 }), criatura: ev.target.value }; } else delete e.coliseuHonra; o.mudou(); desenhar(); } }, h('option', { value: '' }, 'sem luta de honra'), ...lutadores.map((x) => h('option', { value: x.id, selected: !!e.coliseuHonra && e.coliseuHonra.criatura === x.id }, x.nome))),
              ...(e.coliseuHonra ? [num2('Fama ganha', e.coliseuHonra, 'fama', 5), num2('Prêmio', e.coliseuHonra, 'premio', 0)] : [])),
            h('div', { class: 'we-sec-ranks' }, h('strong', {}, '🏆 Campeão do mês (evento raro, a partir de 30 de fama)'),
              h('select', { class: 'sel', 'aria-label': 'Campeão do mês', onChange: (ev) => { if (ev.target.value) { e.coliseuCampeao = { ...(e.coliseuCampeao || { premio: 0, taxa: 0 }), criatura: ev.target.value }; } else delete e.coliseuCampeao; o.mudou(); desenhar(); } }, h('option', { value: '' }, 'sem campeão do mês'), ...lutadores.map((x) => h('option', { value: x.id, selected: !!e.coliseuCampeao && e.coliseuCampeao.criatura === x.id }, x.nome))),
              ...(e.coliseuCampeao ? [num2('Taxa', e.coliseuCampeao, 'taxa', 0), num2('Prêmio', e.coliseuCampeao, 'premio', 0)] : [])),
            h('div', { class: 'we-sec-ranks' }, h('strong', {}, '🎲 Apostas'),
              h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !e.coliseuSemApostas, onChange: (ev) => { ev.target.checked ? delete e.coliseuSemApostas : (e.coliseuSemApostas = true); o.mudou(); desenhar(); } }), ' Aceita apostas em duelos entre os lutadores acima'),
              ...(!e.coliseuSemApostas ? [h('label', { class: 'we-linha' }, 'Margem da casa, % (vazio = 8; de 1 a 30) ', h('input', { type: 'number', class: 'cr-num', min: 1, max: 30, value: e.coliseuMargem || '', placeholder: '8', onInput: (ev) => { const n = Math.max(0, Math.min(30, parseInt(ev.target.value, 10) || 0)); n ? (e.coliseuMargem = n) : delete e.coliseuMargem; o.mudou(); } }))] : [])),
            h('div', { class: 'we-sec-ranks' }, h('strong', {}, 'Treino e patrocínio'),
              num2('Custo do treino (vazio = 20)', e, 'coliseuTreino', ''), num2('Patrocínio por semana (vazio = 20; dobra com 70 de fama)', e, 'coliseuPatrocinio', ''))] : []));
      };
      desenhar();
      return raiz;
    }
    function cassinoForm(e) {
      const raiz = h('div', { class: 'we-cassino' });
      const desenhar = () => {
        const num = (k, rot) => h('label', { class: 'we-linha' }, rot + ' ', h('input', { type: 'number', class: 'cr-num', min: 0.1, step: 0.1, value: e[k] != null ? e[k] : 1, onInput: (ev) => { const n = Number(ev.target.value); n > 0 ? (e[k] = n) : delete e[k]; o.mudou(); } }));
        e.premios = e.premios || [];
        raiz.replaceChildren(
          h('strong', {}, '🎰 Cassino'),
          h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!e.cassino, onChange: (ev) => { ev.target.checked ? (e.cassino = true) : delete e.cassino; o.mudou(); desenhar(); } }), ' Este local é um cassino (caça-níqueis, compra e troca de fichas)'),
          ...(e.cassino ? [
            num('fichaCompra', 'Ouro cobrado por ficha ao comprar:'), num('fichaResgate', 'Ouro pago por ficha ao trocar de volta:'),
            ...[['fiadoMax', 'Limite do fiado em fichas (0 desliga; vazio = 100):', 0, 100], ['vipApostado', 'Sala VIP: fichas já apostadas para entrar (0 = livre):', 0, 0], ['torneioEntrada', 'Torneio de Dados: inscrição em fichas (0 = sem torneio):', 0, 0], ['pokerBlind', 'Poker: big blind em fichas (vazio = 5):', 0, 5]].map(([k, rot, min, pad]) => h('label', { class: 'we-linha' }, rot + ' ', h('input', { type: 'number', class: 'cr-num', min, step: 1, value: e[k] != null ? e[k] : (k === 'fiadoMax' ? '' : 0), placeholder: String(pad), onInput: (ev) => { const n = parseFloat(ev.target.value); (ev.target.value === '' || Number.isNaN(n) || (n <= 0 && k !== 'fiadoMax')) ? delete e[k] : (e[k] = Math.max(0, Math.round(n))); o.mudou(); } }))),
            h('p', { class: 'dica' }, 'Sala VIP (figuras importantes da cidade, com diálogos e missões):'),
            ...(e.vip || []).map((id, i) => { const it = achaEntrada(id); return h('div', { class: 'ponto-form-topo venda-linha' }, h('span', { class: 'ponto-nome' }, it ? it.nome : 'personagem removido da Wiki'), h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Tirar da Sala VIP', onClick: () => { e.vip.splice(i, 1); if (!e.vip.length) delete e.vip; o.mudou(); desenhar(); } }, '✕')); }),
            h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { const it = await escolher({ titulo: 'Figura da Sala VIP', tipoSecao: 'personagens' }); if (!it) return; e.vip = e.vip || []; if (e.vip.includes(it.id)) return RPG.toast('Já está na Sala VIP.'); e.vip.push(it.id); o.mudou(); desenhar(); } }, '+ Figura VIP'),
            h('p', { class: 'dica' }, 'Prêmios exclusivos (itens da Wiki que só se compram com fichas):'),
            ...e.premios.map((p, i) => { const it = achaEntrada(p.ref); return h('div', { class: 'ponto-form-topo venda-linha' }, h('span', { class: 'ponto-nome' }, it ? it.nome : 'item removido da Wiki'), h('input', { type: 'number', class: 'cr-num', min: 1, step: 1, value: p.fichas || 1, 'aria-label': 'Preço em fichas', onInput: (ev) => { p.fichas = Math.max(1, Math.round(Number(ev.target.value) || 1)); o.mudou(); } }), h('small', {}, 'fichas'), h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover prêmio', onClick: () => { e.premios.splice(i, 1); o.mudou(); desenhar(); } }, '✕')); }),
            h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { const it = await escolher({ titulo: 'Prêmio do cassino', secao: 'ataques' }); if (!it) return; if (e.premios.some((x) => x.ref === it.id)) return RPG.toast('Esse prêmio já está na lista.'); e.premios.push({ id: uid(), ref: it.id, fichas: 10 }); o.mudou(); desenhar(); } }, '+ Prêmio')] : []));
      };
      desenhar();
      return raiz;
    }
    function servicosForm(e) {
      const raiz = h('div', { class: 'we-servicos' });
      const desenhar = () => {
        e.servicos = e.servicos || [];
        const num = (sv, campo, min, max, passo, tit) => h('input', { type: 'number', class: 'cr-num', min, max, step: passo, value: sv[campo] || 0, title: tit, 'aria-label': tit, onInput: (ev) => { const n = parseFloat(ev.target.value); sv[campo] = Number.isNaN(n) ? 0 : Math.max(min, Math.min(max, n)); o.mudou(); } });
        raiz.replaceChildren(
          h('strong', {}, '🛏️ Serviços ', h('small', { class: 'dica' }, '(pousada, taverna, casa de banho… o preço vale por personagem)')),
          ...(e.servicos.length ? [] : [h('p', { class: 'vazio' }, 'Nenhum serviço. Adicione um modelo abaixo e ajuste os preços.')]),
          ...e.servicos.map((sv, i) =>
            h('div', { class: 'serv-ed' },
              h('div', { class: 'serv-ed-topo' },
                h('span', { class: 'serv-ed-ic' }, ICONE_SERV[sv.tipo] || '✨'),
                h('input', { type: 'text', class: 'at-rot-in serv-ed-nome', value: sv.nome || '', placeholder: 'Nome do serviço', 'aria-label': 'Nome do serviço', onInput: (ev) => ((sv.nome = ev.target.value), o.mudou()) }),
                h('select', { class: 'sel', 'aria-label': 'Tipo de serviço', onChange: (ev) => ((sv.tipo = ev.target.value), o.mudou(), desenhar()) }, [['quarto', 'Quarto'], ['refeicao', 'Refeição'], ['bebida', 'Bebida'], ['pacote', 'Pacote completo'], ['outro', 'Outro']].map(([v, t]) => h('option', { value: v, selected: sv.tipo === v }, t))),
                h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Subir', disabled: i === 0, onClick: () => (e.servicos.splice(i - 1, 0, e.servicos.splice(i, 1)[0]), o.mudou(), desenhar()) }, '↑'),
                h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Descer', disabled: i === e.servicos.length - 1, onClick: () => (e.servicos.splice(i + 1, 0, e.servicos.splice(i, 1)[0]), o.mudou(), desenhar()) }, '↓'),
                h('button', { type: 'button', class: 'btn-mini perigo', 'aria-label': 'Remover serviço', onClick: () => (e.servicos.splice(i, 1), o.mudou(), desenhar()) }, '✕')),
              h('div', { class: 'serv-ed-campos' },
                h('label', { class: 'we-linha' }, 'Preço ', num(sv, 'preco', 0, 99999, 1, 'Preço por personagem'), ' ' + (ehGuilda(e) ? 'M.G.' : RPG.moeda().nl)),
                ehGuilda(e) ? h('label', { class: 'we-linha' }, 'Patente ', patenteSel(e, sv)) : null,
                h('label', { class: 'we-linha' }, 'Dura ', num(sv, 'horas', 0, 48, 0.25, 'Horas que passam no relógio'), ' h'),
                h('label', { class: 'we-linha' }, 'Descanso ', h('select', { class: 'sel', 'aria-label': 'Descanso', onChange: (ev) => ((sv.descanso = ev.target.value), o.mudou()) }, [['nenhum', 'Nenhum'], ['curto', 'Curto (alivia fadiga)'], ['longo', 'Longo (recursos e fadiga)']].map(([v, t]) => h('option', { value: v, selected: (sv.descanso || 'nenhum') === v }, t)))),
                h('label', { class: 'we-linha' }, '🍖 Fome + ', num(sv, 'comida', 0, 10, 1, 'Pontos de fome recuperados (0 a 10)')),
                h('label', { class: 'we-linha' }, '💧 Sede + ', num(sv, 'agua', 0, 10, 1, 'Pontos de sede recuperados (0 a 10)'))),
              h('input', { type: 'text', class: 'serv-ed-desc', value: sv.descricao || '', placeholder: 'Descrição curta (opcional)', 'aria-label': 'Descrição do serviço', onInput: (ev) => (ev.target.value.trim() ? (sv.descricao = ev.target.value) : delete sv.descricao, o.mudou()) }))
          ),
          h('div', { class: 'serv-modelos' }, h('span', { class: 'esp-rot' }, 'Adicionar modelo'),
            ...MODELOS_SERV.map(([rot, m]) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.servicos.push({ id: uid(), comida: 0, agua: 0, descanso: 'nenhum', ...m }), o.mudou(), desenhar()) }, rot)),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.servicos.push({ id: uid(), nome: 'Novo serviço', tipo: 'outro', preco: 1, horas: 0, descanso: 'nenhum', comida: 0, agua: 0 }), o.mudou(), desenhar()) }, '+ Em branco'))
        );
      };
      desenhar();
      return raiz;
    }

    // Pontos de interesse de uma vila: escolhidos da categoria "Pontos de Interesse" do Registro de Viagens
    function pontosForm(e, dono) {
      const raiz = h('div', { class: 'we-pontos-form' });
      const biblioteca = () => {
        return (dono === 'ponto' ? entradasPorTipo('interno') : entradasPorTipo('ponto', 'interno', 'lugar', 'bairro')).filter((x) => x.id !== e.id); // Externo: comércios, internos e outros externos · Comércio: só internos
      };
      const mover = (i, d) => {
        const j = i + d;
        if (j < 0 || j >= e.pontos.length) return;
        e.pontos.splice(j, 0, e.pontos.splice(i, 1)[0]);
        o.mudou();
        desenhar();
      };
      const adicionar = (ent) => {
        e.pontos.push({ id: uid(), ref: ent.id, nome: ent.nome, descricao: ent.descricao || '' });
        o.mudou();
        desenhar();
      };
      function escolherPonto() {
        const lib = biblioteca();
        const usados = new Set(e.pontos.map((p) => p.ref));
        const livres = lib.filter((x) => !usados.has(x.id));
        if (!lib.length) return RPG.toast('Crie locais primeiro: em Registro de Viagens, categoria do tipo Local ou Externo.');
        let fechar = () => {};
        const corpo = h(
          'div',
          { class: 'tipos' },
          h(
            'button',
            { type: 'button', class: 'btn primario', disabled: !livres.length, onClick: () => (fechar(), adicionar(livres[Math.floor(Math.random() * livres.length)])) },
            livres.length ? '🎲 Escolher aleatório' : 'Tudo já está neste local'
          ),
          lib.map((x) =>
            h(
              'button',
              { type: 'button', class: 'tipo', disabled: usados.has(x.id), onClick: () => (fechar(), adicionar(x)) },
              h('div', { class: 'tipo-txt' }, h('strong', {}, x.nome || 'Sem nome'), h('span', {}, (NOME_TIPO[tipoLocalDe(x)] ? NOME_TIPO[tipoLocalDe(x)] + ' · ' : '') + (usados.has(x.id) ? 'já está aqui' : String(x.descricao || '').slice(0, 90))))
            )
          )
        );
        corpo.append(h('p', { class: 'dica' }, 'Não achou o que procura? O local precisa estar numa categoria do tipo Local ou Externo (Registro de Viagens). Categorias do tipo Comum não aparecem aqui.'));
        fechar = RPG.modal({ titulo: 'Adicionar a este local', corpo, botoes: [{ texto: 'Cancelar' }] });
      }
      let arrastando = -1;
      const desenhar = () => {
        e.pontos = e.pontos || [];
        raiz.replaceChildren(
          h('strong', {}, (dono === 'ponto' ? 'Locais internos' : 'Neste local') + ' ', h('small', { class: 'dica' }, '(arraste ou use ↑ ↓ para reorganizar)')),
          ...e.pontos.map((p, i) => {
            const info = pontoInfo(p);
            return h(
              'div',
              {
                class: 'ponto-form',
                draggable: 'true',
                onDragstart: () => (arrastando = i),
                onDragover: (ev) => ev.preventDefault(),
                onDrop: (ev) => {
                  ev.preventDefault();
                  if (arrastando < 0 || arrastando === i) return;
                  e.pontos.splice(i, 0, e.pontos.splice(arrastando, 1)[0]);
                  arrastando = -1;
                  o.mudou();
                  desenhar();
                },
              },
              h(
                'div',
                { class: 'ponto-form-topo' },
                h('span', { class: 'ponto-alca', 'aria-hidden': 'true' }, '⠿'),
                h('div', { class: 'ponto-int' }, h('span', { class: 'ponto-nome' }, (ICONE_TIPO[tipoLocalDe(achaEntrada(p.ref))] || '') + ' ' + (info.nome || 'Sem nome')), info.descricao ? h('span', { class: 'ponto-desc' }, info.descricao) : null),
                h('button', { type: 'button', class: 'btn-mini', title: 'Subir', 'aria-label': 'Subir ponto', disabled: i === 0, onClick: () => mover(i, -1) }, '↑'),
                h('button', { type: 'button', class: 'btn-mini', title: 'Descer', 'aria-label': 'Descer ponto', disabled: i === e.pontos.length - 1, onClick: () => mover(i, 1) }, '↓'),
                h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover ponto', 'aria-label': 'Remover ponto de interesse', onClick: () => (e.pontos.splice(i, 1), o.mudou(), desenhar()) }, '✕')
              )
            );
          }),
          h('button', { type: 'button', class: 'btn pequeno', onClick: escolherPonto }, dono === 'ponto' ? '+ Interno' : '+ Adicionar local')
        );
      };
      desenhar();
      return raiz;
    }

    // alvos que um bônus pode ter: os fixos + as caixas/contadores que as raças criam (nada fixo no código)
    function alvosBonus() {
      const lista = ['Vida', 'Armadura', 'Iniciativa', 'Capacidade de Peso'];
      const ja = new Set(lista.map((x) => norm(x)));
      const add = (n) => { n = String(n || '').trim(); if (n && !ja.has(norm(n))) (ja.add(norm(n)), lista.push(n)); };
      for (const sc of camp().wiki.secoes) if (sc.tipo === 'racas') for (const c of sc.categorias) for (const r of c.entradas) {
        for (const x of r.recursos || []) add(x.nome);
        for (const b of r.blocos || []) if (['trilha', 'numero', 'peso'].includes(b.tipo)) add(b.titulo);
      }
      return lista;
    }

    // Editor de "Bônus": pontos que o item soma (ou tira) de Vida, Iniciativa, Capacidade de Peso ou de uma trilha
    function bonusForm(e) {
      const raiz = h('div', { class: 'we-bonus' });
      const moverBonus = (i, d) => {
        const j = i + d;
        if (j < 0 || j >= e.bonus.length) return;
        e.bonus.splice(j, 0, e.bonus.splice(i, 1)[0]);
        o.mudou();
        desenhar();
      };
      const desenhar = () => {
        e.bonus = e.bonus || [];
        raiz.replaceChildren(
          h('strong', {}, 'Bônus'), h('datalist', { id: 'dl-alvos' }, alvosBonus().map((t) => h('option', { value: t }))),
          ...e.bonus.map((x, i) =>
            h(
              'div',
              { class: 'cr-pericia-in' },
              h('input', { type: 'text', list: 'dl-alvos', value: x.pericia, placeholder: 'O que recebe o bônus (ex.: Vida, Iniciativa)', 'aria-label': 'Alvo do bônus', onInput: (ev) => ((x.pericia = ev.target.value), o.mudou()) }),
              h('input', { type: 'number', class: 'cr-num', value: x.valor, title: 'Pontos (use negativo para tirar)', 'aria-label': 'Pontos', onInput: (ev) => ((x.valor = parseInt(ev.target.value, 10) || 0), o.mudou()) }),
              h('button', { type: 'button', class: 'btn-mini', title: 'Subir', 'aria-label': 'Subir bônus', disabled: i === 0, onClick: () => moverBonus(i, -1) }, '↑'),
              h('button', { type: 'button', class: 'btn-mini', title: 'Descer', 'aria-label': 'Descer bônus', disabled: i === e.bonus.length - 1, onClick: () => moverBonus(i, 1) }, '↓'),
              h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover', 'aria-label': 'Remover bônus', onClick: () => (e.bonus.splice(e.bonus.indexOf(x), 1), o.mudou(), desenhar()) }, '✕')
            )
          ),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => (e.bonus.push({ id: uid(), pericia: '', valor: 1 }), o.mudou(), desenhar()) }, '+ Bônus'),
          ...(e.bonus.length
            ? [h('label', { class: 'we-linha' }, 'Nome da origem no botão Bônus ', h('input', { type: 'text', value: e.bonusOrigem || '', placeholder: e.nome || 'nome do item', onInput: (ev) => ((e.bonusOrigem = ev.target.value), o.mudou()) }))]
            : [])
        );
      };
      desenhar();
      return raiz;
    }

    // ---------- criaturas ----------
    const pipsVida = (n) => h('div', { class: 'pips cr-vida', style: '--cor:#e5484d' }, Array.from({ length: n }, () => h('span', { class: 'pip on' })));
    const pipsArmadura = (n) => h('div', { class: 'pips cr-vida', style: '--cor:#ffffff' }, Array.from({ length: n }, () => h('span', { class: 'pip' })));

    // Cartão do inimigo: imagem preenchendo o topo (com nome por cima), depois status, recompensas e ações
    function moverEntrada(lista, e, d, redesenhar) {
      const i = lista.indexOf(e);
      const j = i + d;
      if (i < 0 || j < 0 || j >= lista.length) return;
      [lista[i], lista[j]] = [lista[j], lista[i]];
      o.mudou();
      redesenhar();
    }
    function cartaoCriatura(e, redesenhar, entradas, c) {
      const cr = e.criatura;
      const img = cr.imagem || e.imagem;
      const fx = cr.imagem ? cr.imagemFx : e.imagemFx;
      const tipoAt = (a) => (a.tipo === 'defesa' ? 'Defesa' : a.tipo === 'efeito' ? 'Efeito' : a.tipo === 'invocar' ? 'Invocar' : a.tipo === 'especial' ? 'Especial' : 'Ataque');
      const botoes = h(
        'div',
        { class: 'ini-ferr' },
        ...((entradas || c.entradas).length > 1
          ? [
              h('button', { type: 'button', class: 'ini-bt', title: 'Mover para antes', 'aria-label': 'Mover para antes', onClick: () => moverEntrada(entradas || c.entradas, e, -1, redesenhar) }, '◀'),
              h('button', { type: 'button', class: 'ini-bt', title: 'Mover para depois', 'aria-label': 'Mover para depois', onClick: () => moverEntrada(entradas || c.entradas, e, 1, redesenhar) }, '▶'),
            ]
          : []),
        h('button', { type: 'button', class: 'ini-bt', title: 'Editar', 'aria-label': 'Editar', onClick: () => ((est.edit = e.id), redesenhar()) }, '✎'),
        h('button', { type: 'button', class: 'ini-bt', title: 'Criar uma cópia desta entrada', 'aria-label': 'Duplicar', onClick: () => (duplicar(e, entradas || c.entradas), o.mudou(), redesenhar(), RPG.toast('Cópia criada.')) }, '⎘'),
        h(
          'button',
          {
            type: 'button', class: 'ini-bt perigo', title: 'Excluir entrada', 'aria-label': 'Excluir entrada',
            onClick: async () => {
              if (!(await RPG.confirmar(`Excluir "${e.nome}" da Wiki?${avisoDeUso(e)}`, 'Excluir'))) return;
              limparUsos(e);
              const lista = entradas || c.entradas;
              const i = lista.indexOf(e);
              if (i >= 0) lista.splice(i, 1);
              o.mudou();
              redesenhar();
            },
          },
          '✕'
        )
      );
      const recompensas =
        cr.ouro || (cr.loot || []).length
          ? h('div', { class: 'ini-recomp' }, h('span', { class: 'ini-rot' }, '🎁 Recompensas'), h('div', { class: 'ini-chips' }, cr.ouro ? h('span', { class: 'tag-chip' }, `${cr.ouro} ${RPG.moeda().nl}`) : null, ...(cr.loot || []).map((l) => { const it = RPG.wiki.achaEntrada(l.ref); return h('span', { class: 'tag-chip', title: 'Chance de cair' }, `${it ? it.nome : '(item removido)'} ${l.chance}%`); }), cr.lootModo === 'um' && (cr.loot || []).length > 1 ? h('small', {}, '(no máximo 1 item)') : null))
          : null;
      return h(
        'article',
        { class: 'wiki-entrada ini-card', 'data-id': e.id },
        h(
          'div',
          { class: 'ini-arte' + (img ? '' : ' sem') },
          img ? h('img', { class: 'ini-img', src: img, alt: '' }) : h('span', { class: 'ini-vazio' }, 'sem imagem'),
          ...(img ? RPG.fxCamadas(fx) : []),
          h('div', { class: 'ini-veu' }),
          botoes,
          h('div', { class: 'ini-titulo' }, e.tag ? h('span', { class: 'tag-chip' }, e.tag) : null, h('h3', {}, e.nome || 'Sem nome'))
        ),
        h(
          'div',
          { class: 'ini-corpo' },
          h(
            'div',
            { class: 'ini-status' },
            h('div', { class: 'ini-stat' }, h('span', { class: 'ini-rot' }, 'Vida'), pipsVida(cr.vida)),
            cr.armadura > 0 ? h('div', { class: 'ini-stat' }, h('span', { class: 'ini-rot' }, 'Armadura'), pipsArmadura(cr.armadura)) : null,
            h('div', { class: 'ini-stat', title: 'Iniciativa fixa da criatura' }, h('span', { class: 'ini-rot' }, 'Iniciativa'), h('span', { class: 'cr-ini' }, String(cr.iniciativa || 0)))
          ),
          recompensas,
          cr.ataques.length
            ? h(
                'div',
                { class: 'ini-ataques' },
                h('div', { class: 'ini-rot' }, 'Ações ', h('small', {}, '(sorteadas pela chance %)')),
                cr.ataques.map((a) =>
                  h(
                    'div',
                    { class: 'ini-ataque t-' + (a.tipo || 'ataque') },
                    h('div', { class: 'ini-at-cab' }, h('span', { class: 'cr-dado' }, a.chance + '%'), h('strong', {}, a.nome || 'Sem nome'), h('span', { class: 'tag-chip' }, tipoAt(a))),
                    a.campos.length ? h('div', { class: 'ini-at-campos' }, a.campos.map((k) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, k.rotulo), h('span', {}, RPG.comBaloes(k.valor))))) : null,
                    a.descricao ? h('p', { class: 'we-desc' }, a.descricao) : null
                  )
                )
              )
            : null,
          (e.campos || []).length ? h('div', { class: 'we-campos' }, e.campos.map((k) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, k.rotulo), h('span', {}, RPG.comBaloes(k.valor))))) : null,
          e.descricao ? h('p', { class: 'we-desc ini-desc' }, e.descricao) : null
        )
      );
    }

    function criaturaCartao(cr) {
      return h(
        'div',
        { class: 'cr' },
        h(
          'div',
          { class: 'cr-topo' },
          cr.imagem ? h('img', { class: 'cr-img', src: cr.imagem, alt: '' }) : h('div', { class: 'cr-img vazio-img' }, 'sem imagem'),
          h(
            'div',
            { class: 'cr-dados' },
            h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Vida'), pipsVida(cr.vida)),
            cr.iniciativa ? h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Iniciativa'), h('span', { class: 'cr-ini' }, String(cr.iniciativa))) : null
          )
        ),
        cr.ataques.length
          ? h(
              'div',
              { class: 'cr-ataques' },
              h('div', { class: 'cr-ataques-t' }, 'Ataques ', h('small', {}, `(até 4 ações; a criatura escolhe uma ao acaso, pela chance %)`)),
              cr.ataques.map((a) =>
                h(
                  'div',
                  { class: 'cr-ataque' },
                  h('div', { class: 'cr-at-cab' }, h('span', { class: 'cr-dado' }, a.chance + '%'), h('span', { class: 'tag-chip' }, a.tipo === 'defesa' ? 'Defesa' : a.tipo === 'efeito' ? 'Efeito' : 'Ataque'), h('strong', {}, a.nome || 'Sem nome')),
                  a.campos.map((k) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, k.rotulo), h('span', {}, RPG.comBaloes(k.valor)))),
                  a.descricao ? h('p', { class: 'we-desc' }, a.descricao) : null
                )
              )
            )
          : null
      );
    }

    function criaturaForm(cr, opts) {
      const B = RPG.blocos;
      const arquivo = h('input', {
        type: 'file', accept: 'image/*', class: 'oculto',
        onChange: async (ev) => {
          const f = ev.target.files[0];
          if (!f) return;
          try {
            RPG.aplicarImagem(cr, await RPG.importarImagem(f));
            o.mudou();
            desenhar();
          } catch (err) {
            RPG.toast('Não consegui ler essa imagem.');
          }
        },
      });
      const raiz = h('div', { class: 'cr cr-form' });
      const abasAt = new WeakMap();
      let selAt = 0; // ação selecionada (janela da criatura)
      let nAnt = cr.ataques.length;

      // redesenhar sem a página pular para o topo: guarda a rolagem do contêiner e do foco
      function desenhar() {
        const rolagens = [];
        for (let p = raiz.parentElement; p; p = p.parentElement) if (p.scrollTop > 0) rolagens.push([p, p.scrollTop]);
        const foco = document.activeElement && raiz.contains(document.activeElement) ? document.activeElement : null;
        const ponto = foco ? foco.getBoundingClientRect().top : 0;
        desenharCorpo();
        const volta = () => rolagens.forEach(([p, t]) => (p.scrollTop = t));
        volta();
        requestAnimationFrame(volta);
      }
      function desenharCorpo() {
        const inputVida = h('input', {
          type: 'number', min: 0, max: 30, class: 'cr-num', value: cr.vida, 'aria-label': 'Caixas de vida',
          onInput: (ev) => {
            cr.vida = Math.max(0, Math.min(30, parseInt(ev.target.value, 10) || 0));
            o.mudou();
            pv.replaceChildren(pipsVida(cr.vida));
          },
        });
        const pv = h('div', {}, pipsVida(cr.vida));
        const pa = h('div', {}, pipsArmadura(cr.armadura || 0));
        const inputArm = h('input', {
          type: 'number', min: 0, max: 12, class: 'cr-num', value: cr.armadura || 0, 'aria-label': 'Caixas de armadura',
          onInput: (ev) => {
            cr.armadura = Math.max(0, Math.min(12, parseInt(ev.target.value, 10) || 0));
            o.mudou();
            pa.replaceChildren(pipsArmadura(cr.armadura));
          },
        });

        const inputIni = h('input', {
          type: 'number', min: -20, max: 50, class: 'cr-num', value: cr.iniciativa || 0, 'aria-label': 'Iniciativa da criatura',
          onInput: (ev) => ((cr.iniciativa = Math.max(-20, Math.min(50, parseInt(ev.target.value, 10) || 0))), o.mudou()),
        });
        const somaEl = h('p', { class: 'dica cr-soma' });
        const soma = () => {
          const t = cr.ataques.reduce((x, a) => x + a.chance, 0);
          somaEl.textContent = cr.ataques.length ? `Soma das chances: ${t}%` + (t === 100 ? ' ✓' : ' — o ideal é 100% (a criatura sorteia proporcionalmente)') : '';
          somaEl.classList.toggle('aviso', cr.ataques.length > 0 && t !== 100);
        };
        soma();
        const ataques = cr.ataques.map((a) => {
          const aba = abasAt.get(a) || 'basico';
          const nEf = (a.condicao ? 1 : 0) + (a.efeitosExtra || []).length;
          const barra = h('span', { class: 'cr-barra', title: 'Chance de a criatura usar esta ação' }, h('i', { style: `width:${a.chance}%` }));
          const cls = a.tipo === 'defesa' ? 'defesa' : a.tipo === 'efeito' || a.tipo === 'invocar' ? 'efeito' : 'ataque';
          const arqAt = h('input', { type: 'file', accept: 'image/*', class: 'oculto', onChange: async (ev) => {
            const f = ev.target.files[0];
            if (!f) return;
            try { RPG.aplicarImagem(a, await RPG.importarImagem(f)); o.mudou(); desenhar(); } catch (err) { RPG.toast('Não consegui ler essa imagem.'); }
          } });
          const basico = [
            h('div', { class: 'cr-at-img' },
              a.imagem ? h('img', { class: 'cr-at-img-prev', src: a.imagem, alt: '' }) : h('div', { class: 'cr-at-img-prev vazio-img' }, 'sem imagem'),
              h('div', { class: 'we-img-btn' },
                h('button', { type: 'button', class: 'btn pequeno', onClick: () => arqAt.click() }, a.imagem ? 'Trocar imagem' : 'Imagem do ataque'),
                a.imagem ? h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { const r = await RPG.ajustarImagem(a.imagemOrig || a.imagem, { titulo: 'Editar imagem do ataque', objeto: true, fx: a.imagemFx }); if (r) { if (!a.imagemOrig) a.imagemOrig = a.imagem; a.imagem = r.img; if (r.fx.length) a.imagemFx = r.fx; else delete a.imagemFx; o.mudou(); desenhar(); } } }, '🖼️ Editar imagem e efeitos') : null,
                a.imagem ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((delete a.imagem), delete a.imagemOrig, delete a.imagemFx, o.mudou(), desenhar()) }, 'Remover') : null),
              arqAt),
            h('textarea', { class: 'cr-at-desc', rows: 2, placeholder: 'Descrição (aparece no "?" da carta na Batalha)', 'aria-label': 'Descrição do ataque', onInput: (ev) => ((a.descricao = ev.target.value), o.mudou()) }, a.descricao || ''),
            a.tipo === 'invocar'
              ? h('label', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, '📣 Criatura chamada'),
                  h('select', { class: 'sel', 'aria-label': 'Criatura invocada', onChange: (ev) => ((a.invoca = ev.target.value), o.mudou()) }, h('option', { value: '' }, '— escolha —'), ...wiki.secoes.filter((x) => x.tipo === 'perigos').flatMap((x) => x.categorias.flatMap((c2) => c2.entradas.filter((e2) => e2.criatura).map((e2) => h('option', { value: e2.id, selected: a.invoca === e2.id }, e2.nome))))))
              : null,
            cls === 'ataque'
              ? h('div', { class: 'cr-linha' },
                  h('label', { class: 'chk', title: 'Na 1ª vez só se prepara (avisa no histórico); na seguinte solta o golpe com dano extra' }, h('input', { type: 'checkbox', checked: !!a.prep, onChange: (ev) => (ev.target.checked ? (a.prep = { dano: '1d6' }) : delete a.prep, o.mudou(), desenhar()) }), ' ⏳ Precisa de uma rodada de preparo'),
                  a.prep ? h('input', { type: 'text', class: 'cr-dado', maxlength: 20, placeholder: '1d6', value: a.prep.dano, 'aria-label': 'Dano extra ao soltar o golpe preparado', title: 'Dano extra ao soltar', onInput: (ev) => ((a.prep.dano = ev.target.value || '1d6'), o.mudou()) }) : null)
              : null,
            ...a.campos.map((k, ik) =>
              h(
                'div',
                { class: 'at-campo' },
                h('span', { class: 'at-ordem' }, h('button', { type: 'button', class: 'btn-mini', title: 'Subir campo', 'aria-label': 'Subir campo', disabled: ik === 0, onClick: () => ((a.campos[ik] = a.campos[ik - 1]), (a.campos[ik - 1] = k), o.mudou(), desenhar()) }, '▲'), h('button', { type: 'button', class: 'btn-mini', title: 'Descer campo', 'aria-label': 'Descer campo', disabled: ik === a.campos.length - 1, onClick: () => ((a.campos[ik] = a.campos[ik + 1]), (a.campos[ik + 1] = k), o.mudou(), desenhar()) }, '▼')),
                h('input', { type: 'text', class: 'at-rot-in', value: k.rotulo, placeholder: 'Campo', onInput: (ev) => ((k.rotulo = ev.target.value), o.mudou()) }),
                h('input', { type: 'text', class: 'at-val-in', value: k.valor, placeholder: 'Valor', onInput: (ev) => ((k.valor = ev.target.value), o.mudou()) }),
                h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover campo', 'aria-label': 'Remover campo', onClick: () => (a.campos.splice(a.campos.indexOf(k), 1), o.mudou(), desenhar()) }, '✕')
              )
            ),
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => (a.campos.push({ id: uid(), rotulo: 'Campo', valor: '' }), o.mudou(), desenhar()) }, '+ Campo'),
          ];
          const efeitos = [
            h('div', { class: 'cr-efx' }, h('span', { class: 'at-rot' }, '✨ Efeitos personalizados'), ...listaEfeitosExtra(a, desenhar)),
          ];
          const aba1 = (id, txt) => h('button', { type: 'button', class: 'cr-aba' + (aba === id ? ' ativa' : ''), onClick: () => (abasAt.set(a, id), desenhar()) }, txt);
          return h(
            'div',
            { class: 'cr-ataque editando t-' + cls },
            h(
              'div',
              { class: 'cr-at-cab' },
              h('select', { class: 'cr-chave', 'aria-label': 'Tipo da ação', onChange: (ev) => ((a.tipo = ev.target.value), o.mudou(), desenhar()) }, h('option', { value: 'ataque', selected: cls === 'ataque' }, 'Ataque'), h('option', { value: 'defesa', selected: cls === 'defesa' }, 'Defesa'), h('option', { value: 'efeito', selected: a.tipo === 'efeito' }, 'Efeito'), h('option', { value: 'invocar', selected: a.tipo === 'invocar' }, 'Invocar aliado')),
              h('input', { type: 'text', class: 'cr-at-nome', value: a.nome, placeholder: 'Nome do ataque', 'aria-label': 'Nome do ataque', onInput: (ev) => ((a.nome = ev.target.value), o.mudou()) }),
              h('label', { class: 'cr-chance' }, h('input', { type: 'number', min: 0, max: 100, class: 'num', value: a.chance, 'aria-label': 'Chance em porcentagem', onInput: (ev) => ((a.chance = Math.max(0, Math.min(100, parseInt(ev.target.value, 10) || 0))), (barra.firstChild.style.width = a.chance + '%'), o.mudou(), soma()) }), '%'),
              h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover ataque', 'aria-label': 'Remover ataque', onClick: () => (cr.ataques.splice(cr.ataques.indexOf(a), 1), o.mudou(), desenhar()) }, '✕')
            ),
            barra,
            h('p', { class: 'dica cr-tipo-dica' }, cls === 'defesa' ? 'Defesa: reduz ou evita o dano recebido (use a aba Efeitos para Esquiva, Barreira etc.).' : a.tipo === 'invocar' ? 'Invocar: chama uma criatura da Wiki para ajudar (máx. 6 inimigos; reforços não dão butim).' : cls === 'efeito' ? 'Efeito: só aplica efeitos, sem causar dano.' : 'Ataque: causa dano. Se também deve ter efeito (sangramento, veneno…), deixe como Ataque e adicione o efeito na aba Efeitos.'),
            h('div', { class: 'cr-abas' }, aba1('basico', 'Básico'), aba1('efeitos', 'Efeitos' + (nEf ? ` (${nEf})` : ''))),
            ...(aba === 'basico' ? basico : efeitos)
          );
        });

        // ---------- recompensas: butim (ouro) + loot ----------
        cr.loot = cr.loot || [];
        let fecharLoot = null;
        const escolherLoot = () => {
          const sec = wiki.secoes.find((x) => x.id === 'ataques');
          const grupos = sec ? sec.categorias.filter((c2) => c2.entradas.length) : [];
          const corpo = h(
            'div',
            { class: 'loot-pick' },
            grupos.length ? null : h('p', { class: 'dica' }, 'Crie armas e itens em Wikis › Registro de Equipamentos primeiro.'),
            ...grupos.map((c2) => h('div', {}, h('strong', {}, c2.nome), h('div', { class: 'loot-opcoes' }, ...c2.entradas.map((it) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => (cr.loot.push({ id: uid(), ref: it.id, chance: 25 }), o.mudou(), fecharLoot(), desenhar()) }, it.nome || 'Sem nome')))))
          );
          fecharLoot = RPG.modal({ titulo: 'Escolher item para derrubar', corpo, botoes: [{ texto: 'Cancelar' }] });
        };
        const recompensas = h(
          'div',
          { class: 'cr-secao' },
          h('div', { class: 'cr-ataques-t' }, '🎁 Recompensas ', h('small', {}, '(o que a criatura derruba ao cair)')),
          h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Butim (' + RPG.moeda().nl + ')'), h('input', { type: 'number', min: 0, class: 'cr-num', value: cr.ouro || 0, 'aria-label': 'Butim em ' + RPG.moeda().nl, onInput: (ev) => ((cr.ouro = Math.max(0, parseInt(ev.target.value, 10) || 0)), o.mudou()) })),
          ...cr.loot.map((l) => {
            const it = RPG.wiki.achaEntrada(l.ref);
            return h(
              'div',
              { class: 'cr-loot-linha' },
              h('span', { class: 'cr-loot-nome' }, '🎁 ' + (it ? it.nome : '(item removido da Wiki)')),
              h('label', { class: 'cr-chance' }, h('input', { type: 'number', min: 1, max: 100, class: 'num', value: l.chance, 'aria-label': 'Chance de cair', onInput: (ev) => ((l.chance = Math.max(1, Math.min(100, parseInt(ev.target.value, 10) || 100))), o.mudou()) }), '%'),
              h('button', { type: 'button', class: 'btn-mini perigo', title: 'Remover do loot', 'aria-label': 'Remover do loot', onClick: () => (cr.loot.splice(cr.loot.indexOf(l), 1), o.mudou(), desenhar()) }, '✕')
            );
          }),
          cr.loot.length > 1
            ? h('select', { class: 'sel', 'aria-label': 'Como o loot cai', onChange: (ev) => ((cr.lootModo = ev.target.value), o.mudou()) }, h('option', { value: 'cada', selected: cr.lootModo !== 'um' }, 'Cada item rola a própria chance'), h('option', { value: 'um', selected: cr.lootModo === 'um' }, 'No máximo 1 item (sorteado pelas chances)'))
            : null,
          cr.loot.length >= 12 ? null : h('button', { type: 'button', class: 'btn pequeno', onClick: escolherLoot }, '+ Item do loot')
        );
        const stat = (rot, ...filhos) => h('div', { class: 'cr-stat' }, h('span', { class: 'at-rot' }, rot), ...filhos);
        // ---------- habilidades passivas ----------
        const nIn = (val, min, max, fn, rot) => h('input', { type: 'number', min, max, class: 'cr-num', value: val, 'aria-label': rot, onInput: (ev) => (fn(Math.max(min, Math.min(max, parseInt(ev.target.value, 10) || 0))), o.mudou()) });
        const lin = (rot, el) => h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, rot), el);
        const COND_UL = ['Veneno', 'Veneno cumulativo', 'Sangramento', 'Queimadura', 'Paralisia', 'Atordoamento', 'Agarrado', 'Marcado', 'Lentidão'];
        const todasCr = wiki.secoes.filter((x) => x.tipo === 'perigos').flatMap((x) => x.categorias.flatMap((c2) => c2.entradas.filter((e2) => e2.criatura)));
        const habForm = () => {
          const u = cr.ultima;
          const ucorpo = !u ? [] : [
            lin('O que acontece', h('select', { class: 'sel', 'aria-label': 'Tipo da última cartada', onChange: (ev) => ((u.tipo = ev.target.value), o.mudou(), desenhar()) }, h('option', { value: 'dano', selected: u.tipo === 'dano' }, 'Causa dano no personagem em campo'), h('option', { value: 'condicao', selected: u.tipo === 'condicao' }, 'Aplica uma condição'), h('option', { value: 'invocar', selected: u.tipo === 'invocar' }, 'Chama reforços'))),
            u.tipo === 'dano' ? lin('Dano', h('input', { type: 'text', class: 'cr-dado', maxlength: 20, placeholder: '2d4', value: u.dano || '2d4', 'aria-label': 'Dano da última cartada', onInput: (ev) => ((u.dano = ev.target.value || '2d4'), o.mudou()) })) : null,
            u.tipo === 'condicao' ? lin('Condição', h('select', { class: 'sel', 'aria-label': 'Condição', onChange: (ev) => ((u.cond = ev.target.value), o.mudou()) }, ...COND_UL.map((t) => h('option', { value: t, selected: u.cond === t }, t)))) : null,
            u.tipo === 'condicao' ? lin('Valor (dano ou % conforme a condição)', nIn(u.valor || 1, 1, 99, (v) => (u.valor = v), 'Valor')) : null,
            u.tipo === 'condicao' ? lin('Rodadas (0 = até o fim)', nIn(u.rodadas == null ? 3 : u.rodadas, 0, 20, (v) => (u.rodadas = v), 'Rodadas')) : null,
            u.tipo === 'invocar' ? lin('Criatura chamada', h('select', { class: 'sel', 'aria-label': 'Reforço', onChange: (ev) => ((u.ref = ev.target.value), o.mudou()) }, h('option', { value: '' }, '— escolha —'), ...todasCr.map((e2) => h('option', { value: e2.id, selected: u.ref === e2.id }, e2.nome)))) : null,
          ].filter(Boolean);
          return h('div', { class: 'cr-secao' },
            h('div', { class: 'cr-ataques-t' }, '✨ Habilidades ', h('small', {}, '(opcional: passivas da criatura — veja o "Guia: Habilidades de Criaturas" nas Anotações)')),
            defesasForm(cr, '🛡️ Imunidades, fraquezas e resistências '),
            lin('🧪 Sem sangue vermelho (insetos, mortos-vivos…): a Sucção não recupera nada', h('input', { type: 'checkbox', checked: !!cr.semSangue, 'aria-label': 'Sem sangue vermelho', onChange: (ev) => { if (ev.target.checked) cr.semSangue = true; else delete cr.semSangue; o.mudou(); } })),
            lin('🗡️ Saqueia quem cai (bandido, soldado, ladrão, criatura obcecada por ouro): leva parte do ouro do bolso', h('input', { type: 'checkbox', checked: !!cr.saqueia, 'aria-label': 'Saqueia quem cai', onChange: (ev) => { if (ev.target.checked) { cr.saqueia = true; cr.saqueiaPct = cr.saqueiaPct || 30; } else { delete cr.saqueia; delete cr.saqueiaPct; } o.mudou(); desenhar(); } })),
            ...(cr.saqueia ? [lin('% do ouro do bolso que leva (o ouro do banco nunca é tocado)', nIn(cr.saqueiaPct || 30, 1, 100, (v) => (cr.saqueiaPct = v || 30), 'Percentual do bolso'))] : []),
            lin('💚 Regeneração: Vida por rodada (0 = nenhuma)', nIn(cr.regen || 0, 0, 10, (v) => (v ? (cr.regen = v) : delete cr.regen), 'Regeneração')),
            lin('😡 Enfurecer: com a Vida em até % (0 = nunca)', (() => { const el = nIn(cr.furia ? cr.furia.abaixo : 0, 0, 99, (v) => { if (!v) return delete cr.furia; cr.furia = cr.furia || { abaixo: 50, dano: 2, ini: 0 }; cr.furia.abaixo = v; }, 'Enfurecer abaixo de'); el.addEventListener('change', () => desenhar()); return el; })()),
            cr.furia ? lin('   … ganha +dano nos golpes', nIn(cr.furia.dano, 0, 10, (v) => (cr.furia.dano = v), 'Dano da fúria')) : null,
            cr.furia ? lin('   … ganha +Iniciativa', nIn(cr.furia.ini, 0, 10, (v) => (cr.furia.ini = v), 'Iniciativa da fúria')) : null,
            h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!u, onChange: (ev) => (ev.target.checked ? (cr.ultima = { tipo: 'dano', dano: '2d4', cond: 'Veneno', valor: 1, rodadas: 3, ref: '' }) : delete cr.ultima, o.mudou(), desenhar()) }), ' ☠️ Última cartada (ao cair)'),
            ...ucorpo);
        };

        const todos = [
          h(
            'div',
            { class: 'cr-cabeca' },
            h(
              'div',
              { class: 'cr-cab-img' },
              cr.imagem ? h('img', { class: 'cr-img', src: cr.imagem, alt: '' }) : h('div', { class: 'cr-img vazio-img' }, 'sem imagem'),
              h('button', { type: 'button', class: 'btn pequeno', onClick: () => arquivo.click() }, cr.imagem ? 'Trocar imagem' : 'Carregar imagem'),
              cr.imagem ? h('button', { type: 'button', class: 'btn pequeno', onClick: async () => { const r = await RPG.ajustarImagem(cr.imagemOrig || cr.imagem, { titulo: 'Editar imagem da criatura', objeto: true, fx: cr.imagemFx }); if (r) { if (!cr.imagemOrig) cr.imagemOrig = cr.imagem; cr.imagem = r.img; if (r.fx.length) cr.imagemFx = r.fx; else delete cr.imagemFx; o.mudou(); desenhar(); } } }, '🖼️ Editar imagem e efeitos') : null,
              cr.imagem ? h('button', { type: 'button', class: 'btn pequeno', onClick: () => ((cr.imagem = ''), delete cr.imagemOrig, delete cr.imagemFx, o.mudou(), desenhar()) }, 'Remover imagem') : null,
              arquivo
            ),
            h('div', { class: 'cr-stats' }, stat('Vida (caixas)', inputVida, pv), stat('Armadura (caixas)', inputArm, pa), stat('Iniciativa', inputIni))
          ),
          h(
            'div',
            { class: 'cr-secao' },
            h('div', { class: 'cr-ataques-t' }, '💥 Autodestruição ', h('small', {}, '(opcional: ao encher as caixas, a criatura se sacrifica e causa dano)')),
            h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Caixas (0 = nenhuma)'), h('input', { type: 'number', min: 0, max: 10, class: 'cr-num', value: cr.autodest ? cr.autodest.caixas : 0, 'aria-label': 'Caixas de autodestruição', onInput: (ev) => { const n = Math.max(0, Math.min(10, parseInt(ev.target.value, 10) || 0)); if (n) cr.autodest = { caixas: n, dano: (cr.autodest && cr.autodest.dano) || '2d6' }; else delete cr.autodest; o.mudou(); } })),
            h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Dano ao explodir'), h('input', { type: 'text', class: 'cr-dado', maxlength: 20, placeholder: '3d6', value: (cr.autodest && cr.autodest.dano) || '2d6', 'aria-label': 'Dano da autodestruição', onInput: (ev) => { if (cr.autodest) cr.autodest.dano = ev.target.value.slice(0, 20); o.mudou(); } }))
          ),
          h(
            'div',
            { class: 'cr-secao' },
            h('div', { class: 'cr-ataques-t' }, '🏃 Fuga ', h('small', {}, '(opcional: com a Vida baixa, a criatura pode fugir da batalha; não deixa loot nem ouro)')),
            h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Chance de fugir por rodada % (0 = nunca)'), h('input', { type: 'number', min: 0, max: 100, class: 'cr-num', value: cr.fuga ? cr.fuga.chance : 0, 'aria-label': 'Chance de fuga', onInput: (ev) => { const n = Math.max(0, Math.min(100, parseInt(ev.target.value, 10) || 0)); if (n) cr.fuga = { chance: n, caixas: cr.fuga && cr.fuga.caixas ? cr.fuga.caixas : 2 }; else delete cr.fuga; o.mudou(); } })),
            h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Só foge quando restarem até esta quantidade de caixas de Vida'), h('input', { type: 'number', min: 1, max: 99, class: 'cr-num', value: cr.fuga && cr.fuga.caixas ? cr.fuga.caixas : 2, 'aria-label': 'Caixas de Vida restantes para fugir', onInput: (ev) => { if (cr.fuga) cr.fuga.caixas = Math.max(1, Math.min(99, parseInt(ev.target.value, 10) || 2)); o.mudou(); } }), h('small', { class: 'dica' }, ' (ex.: 2 = foge quando restarem 2 caixas ou menos)'))
          ),
          h(
            'div',
            { class: 'cr-secao' },
            h('div', { class: 'cr-ataques-t' }, '🧭 Encontros no Mapa ', h('small', {}, '(opcional: em quais terrenos esta criatura pode aparecer sozinha durante a viagem)')),
            h('div', { class: 'cr-habitat' }, Object.entries(RPG.terrenos()).map(([id, t]) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: (cr.habitat || []).includes(id), onChange: (ev) => { const l = new Set(cr.habitat || []); ev.target.checked ? l.add(id) : l.delete(id); l.size ? (cr.habitat = [...l]) : delete cr.habitat; o.mudou(); } }), ' ' + t.nome))),
            h('div', { class: 'cr-linha' }, h('span', { class: 'at-rot' }, 'Quantos aparecem (ex.: 1, 2 ou 1d3)'), h('input', { type: 'text', class: 'cr-num', value: cr.encQtd || '', placeholder: '1', onInput: (ev) => { const v = ev.target.value.trim(); v ? (cr.encQtd = v) : delete cr.encQtd; } }))
          ),
          recompensas,
          h('div', { class: 'cr-ataques-t' }, 'Ataques e ações ', h('small', {}, '(até 4; a criatura escolhe uma ao acaso, pela chance %)')),
          ...ataques,
          somaEl,
          cr.ataques.length >= 4 ? h('p', { class: 'dica' }, 'Máximo de 4 ações (ataques, defesas e efeitos).') : h('button', { type: 'button', class: 'btn pequeno', onClick: () => (cr.ataques.push({ id: uid(), tipo: 'ataque', chance: Math.max(0, 100 - cr.ataques.reduce((t, x) => t + x.chance, 0)), dado: '', nome: '', pericia: '', campos: [{ id: uid(), rotulo: 'Dano', valor: '' }, { id: uid(), rotulo: 'Tipo', valor: '' }] }), o.mudou(), desenhar()) }, '+ Ataque')
        ];
        if (!opts) { const t2 = [...todos]; t2.splice(5, 0, habForm()); return raiz.replaceChildren(...t2); }
        // janela da criatura: cada assunto numa aba (índices fixos: 0 cabeça, 1 autodestruição, 2 fuga, 3 encontros, 4 recompensas, 5 título das ações, depois as ações, a soma e o botão)
        const n = cr.ataques.length;
        if (n > nAnt) selAt = n - 1;
        nAnt = n;
        selAt = Math.max(0, Math.min(selAt, n - 1));
        const aba = opts.aba();
        if (aba === 'geral') return raiz.replaceChildren(todos[0]);
        if (aba === 'recomp') return raiz.replaceChildren(todos[4]);
        if (aba === 'comport') return raiz.replaceChildren(todos[1], todos[2], habForm());
        if (aba === 'mapa') return raiz.replaceChildren(todos[3]);
        const chip = (a) => (a.tipo === 'defesa' ? 'Defesa' : a.tipo === 'efeito' ? 'Efeito' : a.tipo === 'invocar' ? 'Invocar' : 'Ataque');
        raiz.replaceChildren(
          h(
            'div',
            { class: 'cj-acoes' },
            h(
              'div',
              { class: 'cj-lista' },
              h('div', { class: 'cr-ataques-t' }, 'Ações ', h('small', {}, '(até 4)')),
              ...cr.ataques.map((a, i) =>
                h(
                  'div',
                  { class: 'cj-at-linha' },
                  h('button', { type: 'button', class: 'cj-at ' + (a.tipo === 'defesa' ? 'defesa' : a.tipo === 'efeito' || a.tipo === 'invocar' ? 'efeito' : 'ataque') + (i === selAt ? ' ativa' : ''), onClick: () => ((selAt = i), desenhar()) }, h('span', { class: 'cj-at-nome' }, a.nome || '(sem nome)'), h('span', { class: 'cj-at-info' }, chip(a) + ' · ' + a.chance + '%')),
                  n > 1
                    ? h(
                        'span',
                        { class: 'at-ordem' },
                        h('button', { type: 'button', class: 'btn-mini', title: 'Subir ação', 'aria-label': 'Subir ação', disabled: i === 0, onClick: () => (([cr.ataques[i - 1], cr.ataques[i]] = [cr.ataques[i], cr.ataques[i - 1]]), (selAt = i - 1), o.mudou(), desenhar()) }, '▲'),
                        h('button', { type: 'button', class: 'btn-mini', title: 'Descer ação', 'aria-label': 'Descer ação', disabled: i === n - 1, onClick: () => (([cr.ataques[i + 1], cr.ataques[i]] = [cr.ataques[i], cr.ataques[i + 1]]), (selAt = i + 1), o.mudou(), desenhar()) }, '▼')
                      )
                    : null
                )
              ),
              todos[todos.length - 2],
              todos[todos.length - 1]
            ),
            h('div', { class: 'cj-detalhe' }, n ? todos[6 + selAt] : h('p', { class: 'dica' }, 'Esta criatura ainda não tem ações. Use "+ Ataque".'))
          )
        );
      }
      desenhar();
      raiz.redesenhar = desenhar;
      return raiz;
    }


    // ---------- janela de edição da criatura ----------
    function janelaCriatura(s, c, e, redesenhar) {
      if (est.janelaCr === e.id) return;
      est.janelaCr = e.id;
      const cr = e.criatura;
      est.snaps = est.snaps || {};
      if (!est.snaps[e.id]) est.snaps[e.id] = JSON.stringify(e);
      let aba = 'geral';
      let timer = null;
      const sair = () => {
        delete est.snaps[e.id];
        if (est.novos) delete est.novos[e.id];
        est.edit = null;
        est.janelaCr = null;
        document.removeEventListener('keydown', tecla, true);
        clearTimeout(timer);
        fundo.remove();
      };
      const concluir = () => {
        sair();
        o.mudou();
        redesenhar();
      };
      const cancelar = async () => {
        const snap = est.snaps[e.id];
        const novo = !!(est.novos && est.novos[e.id]);
        const mudou = snap !== JSON.stringify(e);
        if (novo || mudou) if (!(await RPG.confirmar(novo ? 'Descartar esta criatura nova?' : 'Descartar as alterações desta criatura?', 'Descartar'))) return;
        if (novo) {
          for (const lista of [c.entradas, ...(c.grupos || []).map((g) => g.entradas)]) {
            const i = (lista || []).indexOf(e);
            if (i >= 0) lista.splice(i, 1);
          }
        } else {
          const antigo = JSON.parse(snap);
          Object.keys(e).forEach((k) => delete e[k]);
          Object.assign(e, antigo);
        }
        sair();
        o.mudou();
        redesenhar();
      };
      const tecla = (ev) => {
        if (ev.key !== 'Escape') return;
        if (document.querySelector('.ej-fundo, .modal-fundo, .menu-ctx')) return; // uma janela por cima cuida do Esc
        ev.stopPropagation();
        ev.preventDefault();
        cancelar();
      };
      const form = criaturaForm(cr, { aba: () => aba });
      const nomeIn = h('input', { type: 'text', class: 'we-nome-in cj-nome', value: e.nome, placeholder: 'Nome da criatura', 'aria-label': 'Nome da criatura', onInput: (ev) => ((e.nome = ev.target.value), o.mudou()) });
      const desc = h('textarea', { class: 'we-desc-in', rows: 3, placeholder: 'Descrição da criatura…', 'aria-label': 'Descrição', onInput: (ev) => ((e.descricao = ev.target.value), o.mudou()) });
      desc.value = e.descricao || '';
      const extra = h('div', { class: 'cj-extra' }, h('label', { class: 'cj-rot' }, 'Descrição'), desc);
      const previa = h('aside', { class: 'cj-previa' });
      const pintarPrevia = () => {
        const cartaoPrev = cartaoCriatura(e, () => {}, null, c);
        previa.replaceChildren(h('div', { class: 'cj-previa-t' }, 'Prévia da carta'), cartaoPrev);
      };
      const abas = h('nav', { class: 'cj-abas', role: 'tablist' });
      const TABS = [['geral', '🧬 Geral'], ['acoes', '⚔️ Ações'], ['recomp', '🎁 Recompensas'], ['comport', '🧠 Comportamento'], ['mapa', '🧭 Mapa']];
      const pintarAbas = () =>
        abas.replaceChildren(...TABS.map(([id, t]) => h('button', { type: 'button', role: 'tab', class: 'cj-aba' + (aba === id ? ' ativa' : ''), 'aria-selected': String(aba === id), onClick: () => ((aba = id), pintarAbas(), mostrar()) }, t + (id === 'acoes' ? ` (${cr.ataques.length})` : id === 'recomp' && (cr.loot || []).length ? ` (${cr.loot.length})` : ''))));
      const corpoMain = h('div', { class: 'cj-main' });
      const mostrar = () => {
        extra.hidden = aba !== 'geral';
        form.redesenhar();
        corpoMain.scrollTop = 0;
      };
      corpoMain.append(extra, form);
      const miniatura = h('span', { class: 'cj-mini' });
      const pintarTopo = () => {
        const img = cr.imagem || e.imagem;
        miniatura.replaceChildren(img ? h('img', { src: img, alt: '' }) : h('span', {}, '👾'));
      };
      const atualizar = () => {
        pintarTopo();
        pintarPrevia();
        pintarAbas();
      };
      const fundo = h(
        'div',
        { class: 'cj-fundo' },
        h(
          'div',
          { class: 'cj-janela', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Editar criatura' },
          h('div', { class: 'cj-topo' }, miniatura, nomeIn, h('button', { type: 'button', class: 'btn-mini', title: 'Cancelar (Esc)', 'aria-label': 'Cancelar', onClick: cancelar }, '✕')),
          abas,
          h('div', { class: 'cj-corpo' }, corpoMain, previa),
          h('div', { class: 'cj-pe' }, h('span', { class: 'dica' }, 'Concluir salva as alterações. Cancelar volta ao que estava antes.'), h('button', { type: 'button', class: 'btn', onClick: cancelar }, '✕ Cancelar'), h('button', { type: 'button', class: 'btn ativo', onClick: concluir }, '✓ Concluir'))
        )
      );
      // a prévia e as abas acompanham o que você digita ou clica (com um pequeno atraso)
      const agendar = () => {
        clearTimeout(timer);
        timer = setTimeout(atualizar, 150);
      };
      for (const ev of ['input', 'change', 'click']) corpoMain.addEventListener(ev, agendar);
      nomeIn.addEventListener('input', agendar);
      document.addEventListener('keydown', tecla, true);
      document.body.append(fundo);
      atualizar();
      mostrar();
      nomeIn.focus();
      nomeIn.select();
    }


    // ---------- janela de edição das demais entradas (armas, itens, implantes, traços…) ----------
    function janelaEntrada(s, c, e, todas, restritas, emGrupo, traco) {
      if (est.janelaEnt && est.janelaEnt.id === e.id) return;
      if (est.edit !== e.id) return;
      const corpo = h('div', { class: 'cj-main je-corpo' });
      let fundo = null;
      const fechar = () => {
        document.removeEventListener('keydown', tecla, true);
        if (fundo) fundo.remove();
        if (est.janelaEnt && est.janelaEnt.id === e.id) est.janelaEnt = null;
      };
      // o formulário chama isto ao mudar de aspecto (ex.: trocar o tipo) e ao concluir/cancelar
      const redes = () => {
        if (est.edit === e.id) pintar();
        else {
          fechar();
          todas();
        }
      };
      const pintar = () => {
        const y = corpo.scrollTop;
        corpo.replaceChildren(formulario(s, c, e, redes, restritas, emGrupo, traco));
        corpo.scrollTop = y;
        const nome = corpo.querySelector('.we-nome-in');
        if (nome && nomeTopo) nomeTopo.textContent = nome.value || 'Entrada';
      };
      const botoes = () => [...corpo.querySelectorAll('.we-fim button')];
      const tecla = (ev) => {
        if (ev.key !== 'Escape') return;
        if (document.querySelector('.ej-fundo, .modal-fundo, .menu-ctx')) return;
        ev.stopPropagation();
        ev.preventDefault();
        (botoes()[0] || { click() {} }).click();
      };
      const nomeTopo = h('strong', { class: 'je-titulo' }, e.nome || 'Entrada');
      fundo = h(
        'div',
        { class: 'cj-fundo' },
        h(
          'div',
          { class: 'cj-janela je-janela', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Editar entrada' },
          h('div', { class: 'cj-topo' }, h('span', { class: 'je-ic' }, '✎'), nomeTopo, h('span', { class: 'dica' }, s.nome || '')),
          corpo,
          h(
            'div',
            { class: 'cj-pe' },
            h('span', { class: 'dica' }, 'Concluir salva as alterações. Cancelar volta ao que estava antes.'),
            h('button', { type: 'button', class: 'btn', onClick: () => (botoes()[0] || { click() {} }).click() }, '✕ Cancelar'),
            h('button', { type: 'button', class: 'btn ativo', onClick: () => (botoes()[1] || { click() {} }).click() }, '✓ Concluir')
          )
        )
      );
      corpo.addEventListener('input', (ev) => {
        if (ev.target && ev.target.classList && ev.target.classList.contains('we-nome-in')) nomeTopo.textContent = ev.target.value || 'Entrada';
      });
      est.janelaEnt = { id: e.id, fechar };
      document.addEventListener('keydown', tecla, true);
      document.body.append(fundo);
      pintar();
    }

    // ---------- busca ----------
    function buscar(q) {
      const termos = norm(q).split(/\s+/).filter(Boolean);
      if (!termos.length) return [];
      const res = [];
      const casa = (txt) => termos.every((t) => norm(txt).includes(t));
      for (const s of wiki.secoes) {
        if (casa(s.nome)) res.push({ nome: s.nome, tipo: 'Seção', caminho: 'Wikis', s });
        for (const c of s.categorias) {
          if (!s.plana && casa(c.nome)) res.push({ nome: c.nome, tipo: 'Categoria', caminho: s.nome, s, c });
          const entradas = [...c.entradas.map((e) => ({ e, lista: '' })), ...(c.grupos || []).flatMap((g) => g.entradas.map((e) => ({ e, lista: g.nome })))];
          for (const { e, lista } of entradas) {
            const texto = [e.nome, e.tag, e.descricao, e.proprietario, e.horario, ...(e.compra || []), ...(e.campos || []).map((k) => `${k.rotulo} ${k.valor}`), ...(e.pontos || []).map((p) => pontoInfo(p).nome)].join(' ');
            if (casa(texto)) res.push({ nome: e.nome || 'Sem nome', tipo: e.tag || 'Entrada', caminho: [s.nome, s.plana ? '' : c.nome, lista].filter(Boolean).join(' › '), s, c, e });
          }
        }
      }
      return res.slice(0, 40);
    }
    function irParaResultado(r) {
      est.busca = '';
      if (r.c) ir(r.s.id, r.c.id);
      else ir(r.s.id);
      if (r.e) {
        const alvo = main.querySelector(`[data-id="${r.e.id}"]`);
        if (alvo) {
          alvo.scrollIntoView({ block: 'center' });
          alvo.classList.add('destaque');
        }
      }
    }
    function barraBusca() {
      const lista = h('div', { class: 'busca-res', hidden: true });
      const mostrar = () => {
        const q = entrada.value;
        est.busca = q;
        const rs = buscar(q);
        lista.hidden = !q.trim();
        lista.replaceChildren(
          ...(rs.length
            ? rs.map((r) =>
                h('button', { type: 'button', class: 'busca-item', onClick: () => irParaResultado(r) }, h('strong', {}, r.nome), h('span', { class: 'tag-chip' }, r.tipo), h('span', { class: 'busca-caminho' }, r.caminho))
              )
            : [h('p', { class: 'vazio' }, 'Nada encontrado.')])
        );
      };
      const entrada = h('input', { type: 'search', class: 'busca-in', placeholder: 'Buscar na Wiki… (Ctrl+K)', 'aria-label': 'Buscar na Wiki', value: est.busca || '', onInput: mostrar, onKeydown: (ev) => { if (ev.key === 'Escape') { entrada.value = ''; mostrar(); } else if (ev.key === 'Enter') { const r = buscar(entrada.value)[0]; if (r) irParaResultado(r); } } });
      if (est.busca) requestAnimationFrame(mostrar);
      const ferr = h(
        'div',
        { class: 'wiki-ferr-topo' },
        h('button', { type: 'button', class: 'btn pequeno', title: 'Desfazer a última alteração na Wiki (Ctrl+Z)', onClick: () => RPG.wiki._desfazer() }, '↶ Desfazer'),
        menuMais([
          { txt: 'Exportar Wiki (salvar em arquivo)', fn: exportarWiki },
          { txt: 'Importar Wiki (juntar de um arquivo)', fn: () => importarWiki(() => render(container, o)) },
        ])
      );
      return h('div', { class: 'wiki-topo' }, h('div', { class: 'wiki-busca' }, entrada, lista), ferr);
    }
    if (!window.__wikiUndoLigado) {
      window.__wikiUndoLigado = true;
      document.addEventListener('keydown', (ev) => {
        if (!((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z')) return;
        const t = ev.target;
        if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'search') return; // nos campos, vale o desfazer normal do texto
        if (!document.querySelector('.wiki') || !RPG.wiki._desfazer) return;
        ev.preventDefault();
        RPG.wiki._desfazer();
      });
    }
    if (!window.__wikiBuscaLigado) {
      window.__wikiBuscaLigado = true; // 1.11: ligado uma vez só (antes empilhava um ouvinte novo a cada visita à Wiki)
      document.addEventListener('keydown', (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
          const i = document.querySelector('.busca-in');
          if (i) (ev.preventDefault(), i.focus(), i.select());
        }
      });
    }

    function desenharMain() {
      main.replaceChildren();
      main.scrollTop = 0;
      main.append(barraBusca());
      if (est.sec === '@fauna') {
        main.append(h('nav', { class: 'wiki-trilha', 'aria-label': 'Onde você está' }, h('button', { type: 'button', class: 'trilha-item', onClick: () => ir(null) }, '⌂ Wikis'), h('span', { class: 'trilha-sep', 'aria-hidden': 'true' }, '›'), h('span', { class: 'trilha-atual' }, 'Fauna')));
        return catalogoFauna();
      }
      const s = sec();
      if (!s) return visaoHome();
      const c = cat();
      // barra de endereço: Wikis › Seção › Categoria (cada parte é clicável)
      const partes = [h('button', { type: 'button', class: 'trilha-item', onClick: () => ir(null) }, '⌂ Wikis')];
      if (s.plana && c) partes.push(h('span', { class: 'trilha-atual' }, s.nome || 'Seção'));
      else {
        partes.push(c ? h('button', { type: 'button', class: 'trilha-item', onClick: () => ir(s.id) }, s.nome || 'Seção') : h('span', { class: 'trilha-atual' }, s.nome || 'Seção'));
        if (c) partes.push(h('span', { class: 'trilha-atual' }, c.nome || 'Categoria'));
      }
      main.append(h('nav', { class: 'wiki-trilha', 'aria-label': 'Onde você está' }, partes.flatMap((p, i) => (i ? [h('span', { class: 'trilha-sep', 'aria-hidden': 'true' }, '›'), p] : [p]))));
      if (c) visaoCategoria(s, c);
      else {
        est.cat = null;
        visaoSecao(s);
        if (ehFauna(s)) catalogoFauna();
      }
    }
    function tudo() {
      desenharNav();
      desenharMain();
    }
    tudo();
  }

  // Pactos: cada demônio é uma categoria da seção tipo "pactos"
  function demonios() {
    const out = [];
    for (const s of camp().wiki.secoes) if (s.tipo === 'pactos') for (const c of s.categorias) out.push({ secao: s, cat: c, nome: c.nome || 'Demônio', pacto: (c.demonio && c.demonio.pacto) || '', imagem: (c.demonio && c.demonio.imagem) || '', descricao: (c.demonio && c.demonio.descricao) || '', magias: c.entradas });
    return out;
  }
  RPG.wiki = { demonios, ehGuilda, ehCidade, tipoLocalDe, ehZona, NOME_TIPO, ICONE_TIPO, render, escolher, permitido, achaEntrada, achaRaca, achaSecao, listaEntradas, temProfissoes, temEntradas, pontoInfo };
})();
