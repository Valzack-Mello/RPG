// Editor de Raças em tela cheia: abas (Identidade · Atributos · Recursos · Estados · Criação · Bônus), prévia no topo.
// As seções são os mesmos formulários da Wiki (wiki.js), só reorganizados aqui.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const lembrado = {}; // aba e rolagem por raça (sobrevivem a um redesenho)

  function abrir({ e, art, cancelar, concluir, estados, aoMudar, aindaEditando, ferramentas }) {
    const q = (sel) => art.querySelector(':scope > ' + sel);
    const imagem = q('.we-imagem');
    const cor = q('.we-cor');
    const base = q('.we-base');
    const recursos = base ? base.querySelector(':scope > .we-efeitos:not(.we-estados)') : null;
    const etapas = q('.we-etapas');
    const desc = q('textarea.we-desc-in');
    const bonus = q('.we-bonus');
    const permite = q('.we-permite-in');
    if (estados && estados.parentNode) estados.remove();
    if (recursos) recursos.remove();

    // sai de qualquer editor que ficou aberto (a Wiki redesenha a página e este código roda de novo)
    const antigo = document.querySelector('.raca-ed');
    if (antigo) {
      const m = lembrado[e.id] || (lembrado[e.id] = {});
      const c = antigo.querySelector('.raca-ed-corpo');
      if (c) m.rolagem = c.scrollTop;
      antigo.remove();
    }
    const mem = lembrado[e.id] || (lembrado[e.id] = { aba: 'id' });

    const painel = (tit, dica, ...f) => h('section', { class: 'raca-painel' }, tit ? h('div', { class: 'raca-painel-t' }, tit) : null, dica ? h('p', { class: 'dica' }, dica) : null, ...f.filter(Boolean));


    // ---------- construtor de mecânicas da raça (1.98): traços, implantes, magias e habilidades num lugar só ----------
    const camp = RPG.getCamp();
    const nm = (s) => String(s || '');
    const chave = (sp) => `${sp.secaoWiki || ''}|${sp.categoriaWiki || ''}|${sp.grupoWiki || ''}`;
    const ir = (ferramentas && ferramentas.ir) || (() => {});
    const bonusForm = ferramentas && ferramentas.bonusForm;

    // Traços: ficam na seção Traços (Positivos / Negativos), liberados só para esta raça
    const tracos = (() => {
      const raiz = h('div', { class: 'raca-tracos' });
      const salvar = () => { if (aoMudar) aoMudar(); };
      const secT = () => {
        let s = camp.wiki.secoes.find((x) => x.id === 'tracos') || camp.wiki.secoes.find((x) => x.tipo === 'mecanicas' && x.categorias.some((c) => /^tracos-/.test(c.id)));
        if (!s) { s = { id: 'tracos', nome: 'Traços', tipo: 'mecanicas', categorias: [] }; camp.wiki.secoes.push(s); }
        for (const [id, nome] of [['tracos-positivos', 'Traços positivos'], ['tracos-negativos', 'Traços negativos']]) if (!s.categorias.some((c) => c.id === id)) s.categorias.push({ id, nome, restrita: false, entradas: [] });
        return s;
      };
      const catDe = (id) => { const s = secT(); return s && s.categorias.find((c) => c.id === id); };
      const desenhar = () => {
        const s = secT();
        if (!s) return raiz.replaceChildren(h('p', { class: 'dica' }, 'Não encontrei a seção Traços na Wiki.'));
        const bloco = (id, titulo) => {
          const cat = catDe(id);
          if (!cat) return null;
          const meus = cat.entradas.filter((x) => (x.usa || []).includes(e.id));
          const outros = cat.entradas.filter((x) => !(x.usa || []).includes(e.id));
          return h('div', { class: 'raca-traco-grupo' },
            h('strong', {}, titulo),
            ...(meus.length ? [] : [h('p', { class: 'dica' }, 'Nenhum ainda.')]),
            ...meus.map((x) =>
              h('div', { class: 'raca-traco' },
                h('div', { class: 'raca-traco-cab' },
                  h('input', { type: 'text', class: 'we-nome-in', value: x.nome || '', placeholder: 'Nome do traço', 'aria-label': 'Nome do traço', onInput: (ev) => { x.nome = ev.target.value; salvar(); } }),
                  h('button', { type: 'button', class: 'btn-mini perigo', title: 'Tirar este traço da raça', 'aria-label': 'Tirar traço', onClick: () => {
                    if ((x.usa || []).length > 1) x.usa = x.usa.filter((k) => k !== e.id); else cat.entradas.splice(cat.entradas.indexOf(x), 1);
                    salvar(); desenhar();
                  } }, '✕')),
                h('input', { type: 'text', class: 'we-nome-in', value: x.descricao || '', placeholder: 'O que o traço faz (texto)', 'aria-label': 'Descrição do traço', onInput: (ev) => { x.descricao = ev.target.value; salvar(); } }),
                bonusForm ? bonusForm(x) : null)),
            h('div', { class: 'raca-lista-add' },
              h('button', { type: 'button', class: 'btn pequeno', onClick: () => { cat.entradas.push({ id: RPG.uid(), nome: 'Novo traço', pericia: '', descricao: '', campos: [], permite: [], usa: [e.id] }); salvar(); desenhar(); } }, '+ Novo traço'),
              outros.length
                ? h('select', { 'aria-label': 'Usar traço que já existe', class: 'raca-traco-sel', onChange: (ev) => { const k = outros[Number(ev.target.value)]; if (k) { k.usa = [...new Set([...(k.usa || []), e.id])]; salvar(); desenhar(); } } },
                    h('option', { value: '' }, 'Usar um traço que já existe…'), ...outros.map((k, i) => h('option', { value: String(i) }, k.nome)))
                : null));
        };
        raiz.replaceChildren(bloco('tracos-positivos', '👍 Traços positivos'), bloco('tracos-negativos', '👎 Traços negativos'));
      };
      desenhar();
      return raiz;
    })();

    // Listas: implantes, magias e habilidades da raça (criar, trocar, tirar, editar os itens)
    const listas = (() => {
      const raiz = h('div', { class: 'raca-listas' });
      const salvar = () => { if (aoMudar) aoMudar(); };
      const racasSec = () => camp.wiki.secoes.find((s) => s.tipo === 'racas');
      const catDaRaca = () => { const s = racasSec(); return s && s.categorias.find((c) => c.entradas.some((x) => x.id === e.id)); };
      // tudo que existe na Wiki e pode virar lista: grupos das raças e categorias das seções Implantes/Magias de mecânica (Traços têm painel próprio)
      const disponiveis = () => {
        const out = [];
        for (const s of camp.wiki.secoes) {
          if (s.tipo === 'racas') for (const c of s.categorias) for (const g of c.grupos || []) out.push({ secaoWiki: s.id, categoriaWiki: c.id, grupoWiki: g.id, nome: `${c.entradas.some((x) => x.id === e.id) ? (e.nome || c.nome) : ((c.entradas[0] && c.entradas[0].nome) || c.nome)} › ${g.nome}`, entradas: g.entradas });
          else if ((s.tipo === 'mecanicas' && s.id !== 'tracos') || s.tipo === 'magias') for (const c of s.categorias) { if (s.tipo === 'magias' && !c.mecanica) continue; out.push({ secaoWiki: s.id, categoriaWiki: c.id, grupoWiki: '', nome: `${s.nome} › ${c.nome}`, entradas: c.entradas }); }
        }
        return out;
      };
      const modo = (sp) => (sp.escolherUm ? 'um' : sp.opcional ? 'opc' : 'livre');
      const aplicarModo = (sp, m) => {
        delete sp.escolherUm; delete sp.opcional; delete sp.limite; delete sp.etiqueta;
        if (m === 'um') Object.assign(sp, { escolherUm: true, limite: 1, etiqueta: '' });
        else if (m === 'opc') Object.assign(sp, { opcional: true, limite: 1, etiqueta: 'Escolha 1' });
      };
      const acrescentar = (d) => {
        e.listasFora = (e.listasFora || []).filter((k) => k !== chave(d));
        const arma = d.entradas.length && d.entradas.every((x) => x.pericia);
        const sp = { chave: 'lista-ed-' + RPG.uid(), tipo: arma ? 'ataques' : 'lista', titulo: d.nome.split(' › ').pop(), etiqueta: '', largura: 3, secaoWiki: d.secaoWiki, categoriaWiki: d.categoriaWiki, grupoWiki: d.grupoWiki };
        aplicarModo(sp, 'opc');
        // nas categorias de Implantes/Magias só entram os itens liberados para a raça: libera os que estavam restritos a outras raças
        let liberados = 0;
        if (!d.grupoWiki) for (const x of d.entradas) if ((x.usa || []).length && !x.usa.includes(e.id)) (x.usa.push(e.id), liberados++);
        if (liberados && RPG.toast) RPG.toast(`${liberados} item(ns) de "${sp.titulo}" liberado(s) para ${e.nome || 'esta raça'}.`);
        (e.blocos = e.blocos || []).push(sp);
      };
      const criar = (tipo, nome) => {
        nome = nome.trim();
        if (!nome) return RPG.toast && RPG.toast('Dê um nome para a lista.');
        let d;
        if (tipo === 'hab') {
          const cat = catDaRaca(); if (!cat) return RPG.toast && RPG.toast('Salve a raça antes de criar habilidades dela.');
          const g = { id: RPG.uid(), nome, entradas: [] }; (cat.grupos = cat.grupos || []).push(g);
          d = { secaoWiki: racasSec().id, categoriaWiki: cat.id, grupoWiki: g.id, nome: `${cat.nome} › ${nome}`, entradas: g.entradas };
        } else {
          let s = tipo === 'mag' ? camp.wiki.secoes.find((x) => x.tipo === 'magias') : camp.wiki.secoes.find((x) => x.id === 'implantes') || camp.wiki.secoes.find((x) => x.tipo === 'mecanicas' && x.id !== 'tracos');
          if (!s) { s = tipo === 'mag' ? { id: 'magias', nome: 'Magias', tipo: 'magias', categorias: [] } : { id: 'implantes', nome: 'Implantes', tipo: 'mecanicas', categorias: [] }; camp.wiki.secoes.push(s); }
          const c = { id: RPG.uid(), nome, restrita: false, racaDona: e.id, ...(tipo === 'mag' ? { mecanica: true } : {}), entradas: [] };
          s.categorias.push(c);
          d = { secaoWiki: s.id, categoriaWiki: c.id, grupoWiki: '', nome: `${s.nome} › ${nome}`, entradas: c.entradas };
        }
        acrescentar(d); salvar(); desenhar();
        if (RPG.toast) RPG.toast(`Lista "${nome}" criada. Clique em "Editar itens" para criar os itens dela.`);
      };
      const desenhar = () => {
        e.blocos = e.blocos || [];
        e.listasFora = e.listasFora || [];
        const ativas = RPG.modelo.especsDaRaca(e).filter((sp) => (sp.tipo === 'lista' || sp.tipo === 'ataques') && (sp.categoriaWiki || sp.grupoWiki) && sp.secaoWiki !== 'tracos');
        const todas = disponiveis();
        const nomeDe = (sp) => (todas.find((d) => chave(d) === chave(sp)) || {}).nome || sp.titulo || 'Lista';
        const livres = todas.filter((d) => !ativas.some((sp) => chave(sp) === chave(d)));
        const nomeNovo = h('input', { type: 'text', class: 'we-nome-in', placeholder: 'Nome da lista (ex.: Implantes de Forja)', 'aria-label': 'Nome da lista nova' });
        const tipoNovo = h('select', { 'aria-label': 'Tipo da lista nova' },
          h('option', { value: 'imp' }, 'Implantes'), h('option', { value: 'mag' }, 'Magias da raça'), h('option', { value: 'hab' }, 'Habilidades (só desta raça)'));
        raiz.replaceChildren(
          ...(ativas.length ? [] : [h('p', { class: 'dica' }, 'Esta raça ainda não tem nenhuma lista.')]),
          ...ativas.map((sp) => {
            const mexer = (fn) => {
              let real = e.blocos.find((b) => b.chave === sp.chave);
              if (!real) { real = JSON.parse(JSON.stringify(sp)); e.blocos.push(real); } // lista automática: passa a ficar guardada na raça
              fn(real); salvar(); desenhar();
            };
            const d = todas.find((x) => chave(x) === chave(sp));
            const its = d ? (d.grupoWiki ? d.entradas : d.entradas.filter((x) => !(x.usa || []).length || x.usa.includes(e.id))) : [];
            return h('div', { class: 'raca-lista-linha' },
              h('strong', { class: 'raca-lista-nome' }, nomeDe(sp)),
              h('select', { 'aria-label': 'Como escolher', onChange: (ev) => mexer((r) => aplicarModo(r, ev.target.value)) },
                h('option', { value: 'um', selected: modo(sp) === 'um' }, 'Escolhe 1 (obrigatório)'),
                h('option', { value: 'opc', selected: modo(sp) === 'opc' }, 'Escolhe 1 (pode pular)'),
                h('option', { value: 'livre', selected: modo(sp) === 'livre' }, 'Livre (quantos quiser)')),
              h('button', { type: 'button', class: 'btn pequeno', title: 'Abre a lista na Wiki para criar e editar os itens', onClick: () => { fechar(); concluir(); ir(sp.secaoWiki, sp.categoriaWiki); } }, '✎ Editar itens'),
              h('button', { type: 'button', class: 'btn-mini perigo', title: 'Tirar esta lista da raça (lista só desta raça é apagada; o que já foi escolhido nas fichas fica)', 'aria-label': 'Tirar lista', onClick: async () => {
                // lista que é da própria raça (habilidades dela): apagar de verdade, para não sobrar na Wiki
                const rs = racasSec();
                const cat = rs && catDaRaca();
                const propria = !!sp.grupoWiki && !!cat && cat.id === sp.categoriaWiki && rs.id === sp.secaoWiki;
                if (propria) {
                  const g = (cat.grupos || []).find((x) => x.id === sp.grupoWiki);
                  const n = g ? g.entradas.length : 0;
                  if (n && !(await RPG.confirmar(`Apagar a lista "${sp.titulo}" e os ${n} item(ns) dela? Eles somem da Wiki.`, 'Apagar'))) return;
                  cat.grupos = (cat.grupos || []).filter((x) => x.id !== sp.grupoWiki);
                }
                e.blocos = e.blocos.filter((b) => b.chave !== sp.chave && chave(b) !== chave(sp));
                if (!e.listasFora.includes(chave(sp))) e.listasFora.push(chave(sp));
                salvar(); desenhar();
              } }, '✕'),
              h('span', { class: 'raca-lista-itens' + (its.length ? '' : ' vazia') }, its.length ? its.map((x) => x.nome).join(', ') : '⚠ vazia: nenhum item ainda. Clique em "Editar itens" para criar.'));
          }),
          h('div', { class: 'raca-lista-novo' },
            h('strong', {}, '➕ Criar lista nova'), nomeNovo, tipoNovo,
            h('button', { type: 'button', class: 'btn pequeno', onClick: () => criar(tipoNovo.value, nomeNovo.value) }, 'Criar lista')),
          livres.length
            ? h('div', { class: 'raca-lista-add' },
                h('select', { 'aria-label': 'Lista para acrescentar', class: 'raca-lista-sel' }, h('option', { value: '' }, '+ Usar uma lista que já existe…'), ...livres.map((d, i) => h('option', { value: String(i) }, d.nome))),
                h('button', { type: 'button', class: 'btn pequeno', onClick: () => {
                  const v = raiz.querySelector('.raca-lista-sel').value;
                  if (v === '') return;
                  acrescentar(livres[Number(v)]); salvar(); desenhar();
                } }, 'Usar'))
            : null
        );
      };
      desenhar();
      return raiz;
    })();

    // ---------- fraquezas e resistências (1.63) ----------
    const fraquezas = (() => {
      const lista = h('div', { class: 'raca-fraq' });
      const salvar = () => { if (aoMudar) aoMudar(); };
      const desenhar = () => {
        lista.replaceChildren(
          ...(e.fraquezas || []).map((f, i) => h('div', { class: 'raca-fraq-lin' },
            h('input', { type: 'text', list: 'raca-fraq-tipos', value: f.tipo || '', placeholder: 'Tipo de dano (ex.: Fogo)', 'aria-label': 'Tipo de dano', onInput: (ev) => { f.tipo = ev.target.value; salvar(); } }),
            f.imune ? h('span', { class: 'raca-fraq-v' }, '🧿 não sofre dano desse tipo') : h('label', { class: 'raca-fraq-v' }, 'dano', h('input', { type: 'number', min: '-9', max: '9', value: String(f.valor ?? 1), 'aria-label': 'Dano a mais por golpe', onInput: (ev) => { f.valor = Number(ev.target.value) || 0; salvar(); } }), 'por golpe'),
            h('label', { class: 'raca-fraq-v', title: 'Imune: golpes desse tipo não causam dano nenhum' }, h('input', { type: 'checkbox', checked: !!f.imune, 'aria-label': 'Imune', onChange: (ev) => { if (ev.target.checked) { f.imune = true; f.valor = 0; } else { delete f.imune; f.valor = 1; } salvar(); desenhar(); } }), 'imune'),
            h('button', { type: 'button', class: 'btn pequeno', title: 'Remover', onClick: () => { e.fraquezas.splice(i, 1); salvar(); desenhar(); } }, '✕'))),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { (e.fraquezas = e.fraquezas || []).push({ tipo: '', valor: 1 }); salvar(); desenhar(); } }, '+ Fraqueza ou resistência'));
      };
      desenhar();
      return h('div', {}, h('datalist', { id: 'raca-fraq-tipos' }, ...['Fogo', 'Gelo', 'Veneno', 'Corte', 'Perfurante', 'Contusão', 'Elétrico', 'Ácido', 'Sombra', 'Sagrado'].map((t) => h('option', { value: t }))), lista);
    })();

    // ---------- conteúdo das abas ----------
    const nomeIn = h('input', { type: 'text', class: 'raca-nome-in', value: e.nome || '', placeholder: 'Nome da raça', 'aria-label': 'Nome da raça', onInput: (ev) => { e.nome = ev.target.value; titulo.textContent = e.nome || 'Nova raça'; aoMudar(); } });
    const historia = h('textarea', { class: 'we-desc-in', rows: 5, placeholder: 'Origem, costumes, como a raça vê o mundo… (aparece na aba Visão geral da página da raça)', 'aria-label': 'História da raça', onInput: (ev) => { e.historia = ev.target.value; if (!e.historia) delete e.historia; ev.target.style.height = 'auto'; ev.target.style.height = ev.target.scrollHeight + 'px'; aoMudar && aoMudar(); } });
    historia.value = e.historia || '';
    const ABAS = [
      ['id', '🧬', 'Identidade', 'Nome, imagem, descrição e cor', () => [
        painel('Nome', null, nomeIn),
        painel('Imagem', 'Aparece na Wiki e na escolha de raça da criação do personagem.', imagem),
        painel('Descrição', null, desc),
        painel('História', 'Texto longo, mostrado na aba Visão geral. Opcional.', historia),
        painel('Cor da Vida', 'A cor das caixas de Vida dos personagens desta raça.', cor),
      ]],
      ['base', '📊', 'Atributos base', 'Vida, capacidade, armadura e iniciativa', () => [
        painel('Valores base da raça', 'Os números com que o personagem começa, antes dos bônus de traços, implantes e equipamentos.', base),
        painel('Fraquezas e resistências', 'Golpes desse tipo de dano (campo "Tipo" da arma ou magia) causam este dano a mais no personagem. Número negativo vira resistência (−1 = recebe 1 a menos). Marque "imune" para o golpe não causar dano nenhum. Vale para golpes que causam dano; efeitos por rodada, como Queimadura, ainda não.', fraquezas),
      ]],
      ['rec', '💥', 'Recursos', 'Caixas próprias da raça', () => [
        painel('Caixas personalizadas', null, recursos),
      ]],
      ['est', '🌡️', 'Estados', 'O que a raça precisa para se sentir bem', () => [painel(null, null, estados)]],
      ['lis', '🧩', 'Mecânicas', 'Traços, implantes, magias e habilidades', () => [
        painel('Traços da raça', 'Vantagens e desvantagens que a raça tem. Cada traço pode dar bônus de perícia. Na criação o jogador escolhe entre os traços positivos e negativos.', tracos),
        painel('Listas da raça', 'Implantes, magias e habilidades que o personagem desta raça recebe na ficha. Crie uma lista nova, use uma que já existe ou troque. O que já foi escolhido nas fichas nunca é apagado.', listas),
      ]],
      ['cri', '🧩', 'Criação', 'Etapas de escolha ao criar o personagem', () => [painel(null, null, etapas)]],
      ['bon', '➕', 'Bônus e acesso', 'Bônus da raça e categorias liberadas', () => [
        painel('Bônus da raça', 'Somados na ficha de quem escolher esta raça.', bonus),
        permite ? painel('Acesso', null, permite) : null,
      ]],
    ];

    // ---------- esqueleto ----------
    const titulo = h('h2', {}, e.nome || 'Nova raça');
    const chips = h('div', { class: 'raca-ed-chips' });
    const miniatura = h('div', { class: 'raca-ed-mini' });
    const corpo = h('div', { class: 'raca-ed-corpo' });
    const menu = h('nav', { class: 'raca-ed-menu', role: 'tablist' });
    let aba = ABAS.some((a) => a[0] === mem.aba) ? mem.aba : 'id';
    const cache = {};

    function atualizarResumo() {
      const n = (v) => (v == null || v === '' ? '0' : String(v));
      const est = Array.isArray(e.estados) ? e.estados : null;
      const vit = est ? est.filter((m) => m.vital).length : 3;
      const tot = est ? est.length : 6;
      chips.replaceChildren(
        ...[['Vida', n(e.vidaBase)], ['Capacidade', n(e.capacidadeBase)], ['Armadura', n(e.armaduraBase)], ['Iniciativa', n(e.iniciativaBase)], ['Estados', `${tot} (${vit} essenciais)`], ['Recursos', String((e.recursos || []).length)], ['Bônus', String((e.bonus || []).length)]]
          .map(([r, v]) => h('span', { class: 'cr-chip' }, h('small', {}, r + ' '), v)));
      miniatura.replaceChildren(e.imagem ? h('img', { src: e.imagem, alt: '' }) : h('span', {}, (e.nome || '?').charAt(0).toUpperCase()));
      menu.querySelectorAll('.raca-ed-aba').forEach((b) => {
        const k = b.dataset.aba;
        const sub = b.querySelector('.raca-ed-cont');
        if (!sub) return;
        sub.textContent = k === 'est' ? String(tot) : k === 'rec' ? String((e.recursos || []).length) : k === 'bon' ? String((e.bonus || []).length) : k === 'cri' ? String((e.etapas || []).length || '') : '';
      });
    }
    function mostrar(id) {
      aba = id;
      mem.aba = id;
      menu.querySelectorAll('.raca-ed-aba').forEach((b) => { b.classList.toggle('ativo', b.dataset.aba === id); b.setAttribute('aria-selected', b.dataset.aba === id ? 'true' : 'false'); });
      const def = ABAS.find((a) => a[0] === id);
      corpo.replaceChildren(h('div', { class: 'raca-ed-aba-t' }, h('span', {}, def[1] + ' ' + def[2]), h('small', {}, def[3])), ...(cache[id] || (cache[id] = def[4]())));
      corpo.scrollTop = 0;
    }
    for (const [id, ic, rot, sub] of ABAS) {
      menu.append(h('button', { type: 'button', class: 'raca-ed-aba', 'data-aba': id, role: 'tab', onClick: () => mostrar(id) },
        h('span', { class: 'raca-ed-ic' }, ic), h('span', { class: 'raca-ed-rot' }, h('strong', {}, rot), h('small', {}, sub)), h('span', { class: 'raca-ed-cont' })));
    }

    const raiz = h('div', { class: 'raca-ed', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Editor de raça' },
      h('header', { class: 'raca-ed-topo' }, miniatura, h('div', { class: 'raca-ed-tit' }, h('small', {}, 'EDITANDO RAÇA'), titulo, chips)),
      h('div', { class: 'raca-ed-meio' }, menu, corpo),
      h('footer', { class: 'raca-ed-pe' },
        h('span', { class: 'dica' }, 'As mudanças são salvas sozinhas; Cancelar volta ao que estava antes de abrir este editor.'),
        h('button', { type: 'button', class: 'btn', onClick: sairCancelando }, '✕ Cancelar'),
        h('button', { type: 'button', class: 'btn ativo', onClick: () => (fechar(), concluir()) }, '✓ Concluir')));

    function tecla(ev) {
      if (ev.key === 'Escape' && !document.querySelector('.modal-fundo')) { ev.stopPropagation(); sairCancelando(); }
    }
    function fechar() {
      document.removeEventListener('keydown', tecla, true);
      raiz.remove();
    }
    async function sairCancelando() {
      await cancelar();
      if (!aindaEditando()) fechar();
    }
    document.addEventListener('keydown', tecla, true);
    ['input', 'change', 'click'].forEach((ev) => raiz.addEventListener(ev, () => setTimeout(atualizarResumo, 60)));
    document.body.append(raiz);
    mostrar(aba);
    atualizarResumo();
    if (mem.rolagem) { corpo.scrollTop = mem.rolagem; mem.rolagem = 0; }

    // no lugar do formulário, a Wiki mostra um aviso com o botão para reabrir (se o editor for fechado por engano)
    return h('article', { class: 'wiki-entrada raca-editando' },
      h('p', {}, '✎ Editando ', h('strong', {}, e.nome || 'Nova raça'), ' em tela cheia.')
    );
  }

  RPG.editorRaca = { abrir };
})();
