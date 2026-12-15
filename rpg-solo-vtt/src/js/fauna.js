// Catálogo da Fauna Aquática. É CONTEÚDO do jogo (vale para todas as campanhas), não faz parte do save.
// Padrão: os 8 peixes abaixo. Ao editar, grava src/conteudo/fauna.json e as artes em src/img/fauna/.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (...a) => RPG.h(...a);
  const RARIDADES = { comum: ['Comum', 10, 6], incomum: ['Incomum', 5, 10], raro: ['Raro', 2, 13], lendario: ['Lendário', 0.5, 17] }; // nome, peso no sorteio, dificuldade no d20
  const AGUAS = { rio: 'Rio', lago: 'Lago', praia: 'Praia', pantano: 'Pântano' };
  const ESTACOES = { primavera: 'Primavera', verao: 'Verão', outono: 'Outono', inverno: 'Inverno' };
  const ISCAS = { minhoca: 'Minhoca', inseto: 'Inseto', carne: 'Carne' };
  const FAIXAS = ['Raso', 'Meio', 'Fundo'];
  const HORAS = { '': 'Dia e noite', dia: 'Só de dia', noite: 'Só à noite' };
  const EFEITOS = { '': 'Nenhum', brilho: 'Brilho', bolhas: 'Bolhas' };

  const p = (id, nome, aguas, hora, isca, forca, pesoMin, pesoMax, cor, raridade, faixa, mais) =>
    ({ id, nome, descricao: '', aguas, hora, estacoes: [], iscas: [isca], forca, pesoMin, pesoMax, tamMin: 0, tamMax: 0, cor, raridade, faixa, efeito: '', arte: '', nutri: 2, props: [], rend: 1, partes: [], ...mais });
  const PADRAO = () => [
    p('lambari', 'Lambari', ['rio', 'lago', 'pantano'], '', 'minhoca', 0.6, 0.1, 0.3, '#c9d6c4', 'comum', 0),
    p('traira', 'Traíra', ['lago', 'rio', 'pantano'], '', 'carne', 1.2, 0.8, 3, '#8a7a45', 'incomum', 0),
    p('dourado', 'Dourado', ['rio'], 'dia', 'carne', 1.7, 3, 9, '#e8b33c', 'raro', 2, { nutri: 3, rend: 0.6, partes: [{ nome: 'Escama dourada', chance: 40 }] }),
    p('carpa', 'Carpa', ['lago'], 'dia', 'minhoca', 1, 1, 6, '#d9823f', 'incomum', 2, { partes: [{ nome: 'Escama de carpa', chance: 30 }] }),
    p('bagre', 'Bagre', ['rio', 'lago', 'pantano'], 'noite', 'minhoca', 1.1, 1, 5, '#6f7f8a', 'incomum', 1),
    p('robalo', 'Robalo', ['praia'], '', 'inseto', 1.4, 1, 7, '#a9b8bd', 'raro', 2),
    p('sardinha', 'Sardinha', ['praia'], 'dia', 'inseto', 0.6, 0.1, 0.4, '#b6cfe0', 'comum', 0),
    p('enguia-lume', 'Enguia-lume', ['lago', 'praia'], 'noite', 'inseto', 1.9, 1, 4, '#7ff0c4', 'lendario', 2, { efeito: 'brilho', nutri: 3, props: ['igneo'], partes: [{ nome: 'Glândula luminosa', chance: 60 }] }),
  ];
  let lista = PADRAO();
  let bloqueado = false; // arquivo ilegível: não sobrescrever

  async function carregar() {
    if (!(window.api && window.api.faunaLer)) return;
    const r = await window.api.faunaLer();
    if (r && r.__erro) { bloqueado = true; RPG.toast('fauna.json está com erro; usando o catálogo padrão sem salvar por cima.'); }
    else if (Array.isArray(r)) lista = r.map((x) => ({ nutri: 2, props: [], rend: 1, partes: [], ...x }));
  }
  async function gravar() {
    if (bloqueado) return RPG.toast('Não salvei: corrija ou apague src/conteudo/fauna.json.');
    if (window.api && window.api.faunaSalvar) {
      const ok = await window.api.faunaSalvar(JSON.stringify(lista, null, 2));
      RPG.toast(ok ? 'Fauna salva.' : 'Não consegui salvar a fauna.');
    } else RPG.toast('No navegador a fauna não é gravada.');
  }

  // converte a imagem escolhida para WebP (máx. 512 px) e grava como arquivo
  async function enviarArte(c, arquivo, aoFim) {
    try {
      const img = await createImageBitmap(arquivo);
      const k = Math.min(1, 512 / Math.max(img.width, img.height));
      const cv = h('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      const url = cv.toDataURL('image/webp', 0.9);
      if (window.api && window.api.faunaArte) {
        if (!(await window.api.faunaArte(c.id, url))) throw new Error('não gravou');
        c.arte = `img/fauna/${c.id}.webp?v=${Date.now().toString(36)}`;
      } else c.arte = url;
      aoFim();
    } catch (e) {
      RPG.toast('Não consegui usar essa imagem.');
    }
  }

  // Entrega de uma captura guardada: carne de peixe (ingrediente da Cozinha) + partes (Materiais).
  // captura = { nome, peso }. Devolve { carne: { nome, qtd }, partes: [nomes] } para o texto do diário.
  function entregar(captura) {
    const c = lista.find((x) => x.nome === captura.nome) || {};
    const qtd = Math.max(1, Math.min(5, Math.round((Number(captura.peso) || 0) * (c.rend > 0 ? c.rend : 1))));
    const nome = 'Carne de ' + captura.nome;
    if (RPG.cozinha) RPG.cozinha.peixeNovo(nome, { nome, nutri: c.nutri ?? 2, props: c.props || [], qtd });
    const partes = [];
    for (const p of c.partes || []) if (p && p.nome && Math.random() * 100 < (Number(p.chance) || 0)) { RPG.oficios.mexerMat(RPG.oficios.db(), p.nome, 1); partes.push(p.nome); }
    return { carne: { nome, qtd }, partes };
  }
  // pesca "nos dados": carne genérica
  function entregarGenerico(qtd) {
    if (RPG.cozinha) RPG.cozinha.peixeNovo('Carne de peixe', { nome: 'Carne de peixe', nutri: 2, props: [], qtd });
  }

  function render(el, camp) {
    let atual = null;
    const desenhar = () => {
      el.replaceChildren(
        h('h2', {}, 'Fauna Aquática'),
        h('p', { class: 'dica' }, 'Vale para todas as campanhas. A pesca usa este catálogo.'),
        h('div', { class: 'fauna' },
          h('div', { class: 'fauna-lista' },
            ...lista.map((c) => h('button', { type: 'button', class: 'btn' + (c === atual ? ' primario' : ''), onClick: () => ((atual = c), desenhar()) }, `${c.nome} · ${(RARIDADES[c.raridade] || RARIDADES.comum)[0]}`)),
            h('button', { type: 'button', class: 'btn', onClick: () => {
              atual = p('f' + Date.now().toString(36), 'Nova criatura', ['lago'], '', 'minhoca', 1, 0.5, 2, '#9fc4b0', 'comum', 1);
              lista.push(atual);
              desenhar();
            } }, '+ Nova criatura')),
          atual ? ficha(atual) : h('p', { class: 'dica' }, 'Escolha uma criatura para editar.'))
      );
    };
    function ficha(c) {
      const campo = (rot, ctl) => h('label', { class: 'fauna-campo' }, h('span', {}, rot), ctl);
      const texto = (rot, k) => campo(rot, h('input', { type: 'text', value: c[k], maxlength: k === 'nome' ? 40 : 300, onInput: (e) => (c[k] = e.target.value) }));
      const num = (rot, k) => campo(rot, h('input', { type: 'number', value: c[k], min: 0, step: 0.1, onInput: (e) => (c[k] = Math.max(0, Number(e.target.value) || 0)) }));
      const escolha = (rot, k, opcoes, numero) => {
        const s = h('select', { class: 'sel', onChange: (e) => (c[k] = numero ? Number(e.target.value) : e.target.value) }, ...Object.entries(opcoes).map(([v, t]) => h('option', { value: v }, Array.isArray(t) ? t[0] : t)));
        s.value = String(c[k]);
        return campo(rot, s);
      };
      const marcas = (rot, k, opcoes) => h('fieldset', { class: 'fauna-marcas' }, h('legend', {}, rot),
        ...Object.entries(opcoes).map(([v, t]) => h('label', {}, h('input', { type: 'checkbox', checked: c[k].includes(v), onChange: (e) => (c[k] = e.target.checked ? [...c[k], v] : c[k].filter((x) => x !== v)) }), ' ' + t)));
      return h('div', { class: 'fauna-ficha' },
        texto('Nome', 'nome'), texto('Descrição', 'descricao'),
        campo('Imagem (peixe de lado, olhando para a direita)', h('input', { type: 'file', accept: 'image/*', onChange: (e) => e.target.files[0] && enviarArte(c, e.target.files[0], desenhar) })),
        c.arte ? h('img', { class: 'fauna-arte', src: c.arte, alt: c.nome }) : null,
        escolha('Raridade', 'raridade', RARIDADES), escolha('Profundidade', 'faixa', FAIXAS, true), escolha('Horário', 'hora', HORAS),
        num('Peso mínimo (kg)', 'pesoMin'), num('Peso máximo (kg)', 'pesoMax'), num('Tamanho mínimo (cm)', 'tamMin'), num('Tamanho máximo (cm)', 'tamMax'),
        num('Força na briga (0,5 a 2)', 'forca'),
        num('Carne: porções por kg', 'rend'), escolha('Nutrição da carne', 'nutri', { 0: '0', 1: '1', 2: '2', 3: '3' }, true),
        campo('Partes (nome:chance%, separadas por vírgula)', h('input', { type: 'text', value: (c.partes || []).map((p) => `${p.nome}:${p.chance}`).join(', '), maxLength: 200,
          onInput: (e) => (c.partes = e.target.value.split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [n, ch] = s.split(':'); return { nome: n.trim().slice(0, 40), chance: Math.max(0, Math.min(100, Number(ch) || 100)) }; }).filter((p) => p.nome).slice(0, 6)) })),
        escolha('Efeito visual', 'efeito', EFEITOS), campo('Cor', h('input', { type: 'color', value: c.cor, onInput: (e) => (c.cor = e.target.value) })),
        marcas('Águas', 'aguas', AGUAS), marcas('Estações (nenhuma = o ano todo)', 'estacoes', ESTACOES), marcas('Iscas preferidas', 'iscas', ISCAS), marcas('Propriedades da carne', 'props', { vital: 'Vital', toxico: 'Tóxico', igneo: 'Ígneo' }),
        h('div', { class: 'fauna-acoes' },
          h('button', { type: 'button', class: 'btn primario', onClick: async () => { await gravar(); desenhar(); } }, 'Salvar fauna'),
          h('button', { type: 'button', class: 'btn', onClick: () => RPG.pesca.abrir({ ficha: camp.grupo[0] || { nome: 'Teste', blocos: [] }, terreno: AGUAS[c.aguas[0]] || 'Lago', diversao: true, somente: c.id, aoFim: () => {} }) }, 'Testar pesca'),
          h('button', { type: 'button', class: 'btn', onClick: () => {
            if (lista.length < 2) return RPG.toast('O catálogo precisa de ao menos uma criatura.');
            const b = h('button', { type: 'button', class: 'btn', onClick: async () => { lista.splice(lista.indexOf(c), 1); atual = null; await gravar(); desenhar(); } }, 'Confirmar exclusão');
            el.querySelector('.fauna-acoes').append(b);
          } }, 'Excluir')));
    }
    desenhar();
  }
  RPG.fauna = { carregar, render, entregar, entregarGenerico, lista: () => lista, RARIDADES };
})();
