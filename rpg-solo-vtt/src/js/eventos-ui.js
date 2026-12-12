// Aba "Eventos": lista de eventos + editor estilo RPG Maker (gatilho, condições, recarga e comandos em ordem).
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const GAT = [['manual', '🖐 Manual (você dispara no Diário)'], ['viagem', '🚶 A cada passo da viagem'], ['terreno', '🌲 Ao entrar num terreno'], ['chegar', '📍 Ao chegar a um local do Mapa'], ['explorar', '🔍 Ao explorar'], ['acampar', '⛺ Ao acampar'], ['interagir', '🤝 Ao interagir (marcador do mapa)'], ['hora', '🕒 Numa hora do dia'], ['missao_aceita', '📜 Ao aceitar uma missão'], ['missao_concluida', '✅ Ao concluir uma missão'], ['npc', '💬 Ao interagir com um personagem (NPC)'], ['medidor', '🌡️ Quando um medidor chega a 0 (ou 10)'], ['sem_mantimento', '🍖 Quando faltar comida ou água'], ['batalha_fim', '⚔ Ao terminar uma batalha']];
  const gatNome = (t) => (GAT.find((x) => x[0] === t) || [0, t])[1];
  const CMD = {
    se: { ic: '❓', n: 'Se… então… senão', esp: 'se' },
    texto: { ic: '💬', n: 'Mostrar texto ({npc} = NPC, {personagem} = quem teve o medidor)', f: [['v', 'area', 'Texto']] },
    descoberta: { ic: '🔎', n: 'Registrar descoberta no hexágono (flora/fauna…)', f: [['tipo', 'sel:flora=🌿 Flora,fauna=🐾 Fauna,recurso=⛏ Recurso,outro=✦ Outro', 'Tipo'], ['k', 'text', 'Nome (ex.: Macieira de Mel)'], ['v', 'text', 'Nota (opcional)']] },
    escolha: { ic: '🔀', n: 'Escolha do jogador', esp: 'escolha' },
    tabela: { ic: '🎲', n: 'Rolar tabela de dados', esp: 'tabela' },
    ouro: { ic: '💰', n: 'Ouro (− para perder)', f: [['v', 'num', 'Quantia']] },
    item: { ic: '🎁', n: 'Dar item', f: [['ref', 'item', 'Item'], ['qtd', 'num', 'Quantidade']] },
    saciar: { ic: '💧', n: 'Saciar sede / fome', f: [['tipo', 'sel:agua=Sede,comida=Fome,todos=Todos os medidores', 'O quê'], ['v', 'num', 'Pontos (0–10)']] },
    material: { ic: '📦', n: 'Materiais de ofício (dar ou tirar)', f: [['k', 'text', 'Nome do material (ex.: Erva curativa)'], ['v', 'num', 'Quantidade (negativa tira)']] },
    perseguicao: { ic: '🏃', n: 'Iniciar uma perseguição (aba Grupo)', f: [['k', 'text', 'Quem persegue (ex.: Lobos famintos)'], ['v', 'num', 'Distância inicial (1–9)'], ['tipo', 'sel:igual=Igual ao grupo,lento=Mais lento,rapido=Mais rápido', 'Velocidade do perseguidor']] },
    transporte: { ic: '🐎', n: 'Transporte: dar ou ferir (cuidado)', f: [['acao', 'sel:dar=Dar um transporte,ferir=Tirar cuidado do que está em uso', 'Ação'], ['k', 'text', 'Dar: Cavalo, Mula, Camelo, Carroça, Barco ou Moto'], ['v', 'num', 'Ferir: quantos pontos']] },
    mal: { ic: '🤒', n: 'Doença / veneno / maldição (dar ou curar)', f: [['acao', 'sel:dar=Dar,curar=Curar (vazio = todos)', 'Ação'], ['k', 'text', 'Nome (ex.: Febre do pântano, Veneno de aranha, Peste cinzenta…)'], ['v', 'num', 'Dias (vazio = padrão; 0 = só com tratamento)'], ['alvo', 'sel:grupo=Todos os personagens,ativo=Personagem ativo,sorteado=Um personagem sorteado', 'Quem']] },
    reputacao: { ic: '🏴', n: 'Reputação com uma facção', f: [['k', 'text', 'Nome da facção'], ['v', 'num', 'Mudança (±, de −10 a +10)']] },
    moral: { ic: '💪', n: 'Moral do grupo (± geral, ou laço entre dois)', f: [['v', 'num', 'Mudança (±) na moral geral'], ['k', 'text', 'Laço: nomes “Ana, Bruno” (vazio = só moral geral)'], ['qtd', 'num', 'Mudança (±) no laço']] },
    medidor: { ic: '🌡️', n: 'Mudar um medidor', f: [['k', 'text', 'Nome (ex.: Estresse ou Calmo)'], ['v', 'num', 'Mudança (±)']] },
    mantimento: { ic: '🎒', n: 'Mantimentos do grupo', f: [['comida', 'num', 'Comida (±)'], ['agua', 'num', 'Água (±)']] },
    dano: { ic: '💔', n: 'Dano a cada personagem', f: [['v', 'num', 'Dano']] },
    criatura: { ic: '👹', n: 'Criatura entra na Batalha', f: [['ref', 'criatura', 'Criatura'], ['qtd', 'num', 'Quantas']] },
    missao: { ic: '📜', n: 'Iniciar missão', f: [['ref', 'missao', 'Missão']] },
    relacao: { ic: '🤝', n: 'Mudar relação com personagem', f: [['ref', 'pessoa', 'Personagem (vazio = o NPC do evento)'], ['v', 'rel', 'Nova relação']] },
    tempo: { ic: '⏱', n: 'Passar tempo', f: [['v', 'num', 'Horas']] },
    flag: { ic: '🚩', n: 'Variável (flag)', f: [['k', 'text', 'Nome'], ['op', 'sel:=Definir,+=Somar', 'Ação'], ['v', 'text', 'Valor']] },
    marcarHex: { ic: '📍', n: 'Marcar este hexágono (cria algo para interagir)', f: [['icone', 'text', 'Ícone (ex.: 🍎)'], ['texto', 'text', 'Nome no mapa'], ['ref', 'evento', 'Evento ao interagir']] },
    tirarMarca: { ic: '🧹', n: 'Remover o marcador usado' },
    marcar: { ic: '⏳', n: 'Iniciar a recarga agora (senão é no início)' },
    diario: { ic: '📖', n: 'Anotar no Diário', f: [['v', 'text', 'Texto']] },
    chamar: { ic: '↪', n: 'Executar outro evento', f: [['ref', 'evento', 'Evento']] },
    tabelaRef: { ic: '🎲', n: 'Rolar tabela nomeada (da lista de Tabelas)', f: [['ref', 'tabela', 'Tabela']] },
    curar: { ic: '💚', n: 'Curar Vida', f: [['v', 'num', 'Pontos de Vida'], ['alvo', 'sel:grupo=Todos os personagens,ativo=Personagem ativo,sorteado=Um personagem sorteado', 'Quem']] },
    condicao: { ic: '🧪', n: 'Dar ou tirar condição (veneno, sono…)', f: [['acao', 'sel:dar=Dar,tirar=Tirar (vazio = todas)', 'Ação'], ['k', 'condicaoT', 'Condição'], ['v', 'num', 'Intensidade (dano por rodada, %…)'], ['qtd', 'num', 'Rodadas de batalha (0 = até tirar)'], ['alvo', 'sel:grupo=Todos os personagens,ativo=Personagem ativo,sorteado=Um personagem sorteado', 'Quem']] },
    tirarItem: { ic: '🗑️', n: 'Tirar item do grupo', f: [['ref', 'item', 'Item'], ['qtd', 'num', 'Quantidade']] },
    revelar: { ic: '🗺️', n: 'Revelar hexágonos ao redor do grupo', f: [['v', 'num', 'Raio (1–6 hexágonos)']] },
    terreno: { ic: '🌍', n: 'Mudar o terreno deste hexágono', f: [['v', 'terreno', 'Novo terreno']] },
    clima: { ic: '🌦️', n: 'Clima / evento de mundo', f: [['v', 'sel:limpo=☀ Limpar o tempo,tempestade=⛈ Tempestade,neblina=🌫 Neblina,festival=🎉 Festival,feira=🛒 Feira,escassez=🥖 Escassez,praga=☣ Praga,caravana=🐪 Caravana,guerra=⚔ Guerra,tregua=🕊 Trégua,apagao=🌑 Apagão', 'O quê']] },
  };
  const COND = {
    terreno: 'Terreno é…', periodo: 'Período do dia é…', estacao: 'Estação é…', dia: 'Dia da campanha…', hex: 'Hexágono é (x,y)…', item: 'Grupo tem o item…', flag: 'Variável…', feito: 'Evento já aconteceu…', relacao: 'Relação do NPC é…', medidor: 'Medidor do personagem…', moral: 'Moral geral do grupo…',
  };
  const DADOS = ['1d6', '1d10', '1d20', '2d6', '2d10', '2d20', '1d100'];
  const secEntradas = (id, filtro) => { const s = RPG.wiki.achaSecao(id); return s ? s.categorias.flatMap((k) => k.entradas).filter(filtro || (() => true)) : []; };
  const listas = {
    item: () => secEntradas('ataques'),
    criatura: () => secEntradas('perigos', (x) => x.criatura),
    missao: () => secEntradas('missoes'),
    pessoa: () => secEntradas('personagens'),
    evento: () => RPG.eventos.lista().map((e) => ({ id: e.id, nome: e.nome })),
    tabela: () => RPG.eventos.db().tabelas.map((t) => ({ id: t.id, nome: t.nome })),
    terreno: () => Object.entries(RPG.terrenos()).map(([id, t]) => ({ id, nome: t.nome })),
    condicaoT: () => Object.entries(RPG.blocos.CONDICOES).map(([k, d]) => ({ id: k, nome: (d.ic || '') + ' ' + k })),
  };
  let selId = null;
  let selTab = null;
  const fechadas = new Set();
  let busca = '';

  function render(container, camp, o) {
    const E = RPG.eventos;
    const db = E.db();
    const salvar = () => o.mudou();
    const raiz = h('div', { class: 'ev-tela' });
    const listaEl = h('aside', { class: 'ev-lista' });
    const edEl = h('section', { class: 'ev-editor' });
    container.replaceChildren(h('div', { class: 'ev-pagina' }, h('header', { class: 'mapa-cab' }, h('h2', { class: 'wiki-titulo-fixo' }, 'Eventos'), h('span', { class: 'dica' }, 'Acontecimentos da viagem: gatilhos, condições, tabelas de dados e recarga')), raiz));
    raiz.append(listaEl, edEl);

    const novoEvento = (extra) => ({ id: RPG.uid(), nome: 'Novo evento', nota: '', pasta: '', ativo: true, gatilho: { tipo: 'viagem', terreno: '', ref: '', hora: '', modo: '' }, chance: 10, condicoes: [], recarga: { tipo: 'nunca', dias: 30, escopo: 'global' }, semEfeito: '', comandos: [{ t: 'texto', v: '' }], ...(extra || {}) });

    // ---------- campos ----------
    const rot = (t, el, cl) => h('label', { class: 'ev-campo ' + (cl || '') }, h('span', {}, t), el);
    const sel = (opts, val, fn) => h('select', { class: 'sel', onChange: (e) => fn(e.target.value) }, ...opts.map(([v, t]) => h('option', { value: v, selected: String(val == null ? '' : val) === String(v) }, t)));
    const campoCmd = (c, [k, tipo, r]) => {
      let el;
      if (tipo === 'area') el = h('textarea', { rows: 3, value: c[k] || '', onInput: (e) => ((c[k] = e.target.value), salvar()) });
      else if (tipo === 'num') el = h('input', { type: 'number', class: 'we-peso', value: c[k] == null ? '' : c[k], onInput: (e) => ((c[k] = e.target.value === '' ? '' : Number(e.target.value)), salvar()) });
      else if (tipo === 'text') el = h('input', { type: 'text', value: c[k] || '', onInput: (e) => ((c[k] = e.target.value), salvar()) });
      else if (tipo === 'rel') el = sel([['', '— escolha —'], ...RPG.modelo.RELACOES.map((x) => [x, x])], c[k], (v) => ((c[k] = v), salvar()));
      else if (tipo.startsWith('sel:')) el = sel(tipo.slice(4).split(',').map((p) => p.split('=')), c[k] || tipo.slice(4).split(',')[0].split('=')[0], (v) => ((c[k] = v), salvar()));
      else el = sel([['', '— escolha —'], ...listas[tipo]().map((x) => [x.id, x.nome])], c[k], (v) => ((c[k] = v), salvar()));
      if (tipo.startsWith('sel:') && !c[k]) c[k] = tipo.slice(4).split(',')[0].split('=')[0];
      return rot(r, el);
    };
    const mover = (arr, i, d, red) => { const j = i + d; if (j < 0 || j >= arr.length) return; arr.splice(j, 0, arr.splice(i, 1)[0]); salvar(); red(); };

    // editor de uma tabela de dados (serve para o comando "Rolar tabela" e para as tabelas nomeadas)
    function tabelaForm(c, corpo, red) {
          c.linhas = c.linhas || [];
          c.dado = c.dado || '1d20';
          const dica = h('small', { class: 'dica ev-cobre' });
          const cobre = () => {
            const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(String(c.dado).replace(/\s/g, ''));
            if (!m) return (dica.textContent = '');
            const n = +(m[1] || 1), mod = +(m[3] || 0), min = n + mod, max = n * +m[2] + mod;
            const falta = [];
            for (let v = min; v <= max; v++) if (!c.linhas.some((l) => v >= l.de && v <= l.ate)) falta.push(v);
            dica.textContent = falta.length ? `⚠ Resultados sem faixa (${min}–${max}): ${falta.length > 12 ? falta.slice(0, 12).join(', ') + '…' : falta.join(', ')}` : `✔ Todas as faixas cobertas (${min}–${max})`;
          };
          corpo.append(h('div', { class: 'ev-dado' }, rot('Dado', h('input', { type: 'text', class: 'we-peso', value: c.dado, onInput: (e) => ((c.dado = e.target.value), salvar(), cobre()) })), h('div', { class: 'ev-dados-rap' }, ...DADOS.map((x) => h('button', { type: 'button', class: 'btn-mini', onClick: () => ((c.dado = x), salvar(), red()) }, x)))));
          c.linhas.forEach((l, li) => {
            l.cmds = l.cmds || [];
            corpo.append(h('div', { class: 'ev-ramo' }, h('div', { class: 'ev-ramo-cab' }, h('span', {}, 'De'), h('input', { type: 'number', class: 'we-peso', value: l.de, onInput: (e) => ((l.de = Number(e.target.value)), salvar(), cobre()) }), h('span', {}, 'até'), h('input', { type: 'number', class: 'we-peso', value: l.ate, onInput: (e) => ((l.ate = Number(e.target.value)), salvar(), cobre()) }), h('input', { type: 'text', value: l.rot || '', placeholder: 'rótulo (ex.: Criatura!)', onInput: (e) => ((l.rot = e.target.value), salvar()) }), h('button', { type: 'button', class: 'btn-mini perigo', onClick: () => (c.linhas.splice(li, 1), salvar(), red()) }, '✕')), listaCmds(l.cmds, red)));
          });
          corpo.append(h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const u = c.linhas.length ? c.linhas[c.linhas.length - 1].ate + 1 : 1; c.linhas.push({ de: u, ate: u, rot: '', cmds: [] }); salvar(); red(); } }, '+ Faixa'), dica);
          cobre();
    }

    // lista de comandos (recursiva)
    function listaCmds(arr, red) {
      const caixa = h('div', { class: 'ev-cmds' });
      arr.forEach((c, i) => {
        const d = CMD[c.t] || { ic: '?', n: c.t, f: [] };
        const corpo = h('div', { class: 'ev-cmd-corpo' }, ...(d.f || []).map((f) => campoCmd(c, f)));
        if (c.t === 'se') {
          c.cond = c.cond || { t: 'periodo', v: 'Noite', k: '', op: '', nao: false };
          c.entao = c.entao || [];
          c.senao = c.senao || [];
          corpo.append(
            h('div', { class: 'ev-ramo-cab' }, h('span', {}, 'Se'), sel(Object.entries(COND).map(([k, n]) => [k, n]), c.cond.t, (v) => ((c.cond = { t: v, v: '', k: '', op: '', nao: false }), salvar(), red()))),
            condForm(c.cond, null),
            h('div', { class: 'ev-ramo' }, h('b', {}, '✔ Então'), listaCmds(c.entao, red)),
            h('div', { class: 'ev-ramo' }, h('b', {}, '✖ Senão'), listaCmds(c.senao, red)));
        }
        if (c.t === 'escolha') {
          c.opcoes = c.opcoes || [];
          corpo.append(rot('Pergunta', h('input', { type: 'text', value: c.pergunta || '', onInput: (e) => ((c.pergunta = e.target.value), salvar()) })));
          c.opcoes.forEach((op, oi) => {
            op.cmds = op.cmds || [];
            corpo.append(h('div', { class: 'ev-ramo' }, h('div', { class: 'ev-ramo-cab' }, h('span', {}, '➤ Opção'), h('input', { type: 'text', value: op.t || '', placeholder: 'ex.: Beber a água', onInput: (e) => ((op.t = e.target.value), salvar()) }), h('button', { type: 'button', class: 'btn-mini perigo', onClick: () => (c.opcoes.splice(oi, 1), salvar(), red()) }, '✕')), listaCmds(op.cmds, red)));
          });
          corpo.append(h('button', { type: 'button', class: 'btn pequeno', onClick: () => (c.opcoes.push({ t: '', cmds: [] }), salvar(), red()) }, '+ Opção'));
        }
        if (c.t === 'tabela') tabelaForm(c, corpo, red);
        caixa.append(h('div', { class: 'ev-cmd' }, h('div', { class: 'ev-cmd-cab' }, h('b', {}, `${d.ic} ${d.n}`), h('span', { class: 'ev-cmd-bt' }, h('button', { type: 'button', class: 'btn-mini', disabled: i === 0, onClick: () => mover(arr, i, -1, red) }, '↑'), h('button', { type: 'button', class: 'btn-mini', disabled: i === arr.length - 1, onClick: () => mover(arr, i, 1, red) }, '↓'), h('button', { type: 'button', class: 'btn-mini perigo', onClick: () => (arr.splice(i, 1), salvar(), red()) }, '✕'))), corpo));
      });
      const tipoSel = h('select', { class: 'sel' }, ...Object.entries(CMD).map(([k, d]) => h('option', { value: k }, `${d.ic} ${d.n}`)));
      caixa.append(h('div', { class: 'ev-add' }, tipoSel, h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const t = tipoSel.value; arr.push(t === 'se' ? { t, cond: { t: 'periodo', v: 'Noite', k: '', op: '', nao: false }, entao: [], senao: [] } : t === 'escolha' ? { t, pergunta: '', opcoes: [{ t: 'Sim', cmds: [] }, { t: 'Não', cmds: [] }] } : t === 'tabela' ? { t, dado: '1d20', linhas: [{ de: 1, ate: 10, rot: '', cmds: [] }, { de: 11, ate: 20, rot: '', cmds: [] }] } : { t }); salvar(); red(); } }, '+ Comando')));
      return caixa;
    }

    // ---------- editor de um evento ----------
    function condForm(c, red) {
      const T = RPG.terrenos();
      let valor;
      if (c.t === 'terreno') valor = sel(Object.entries(T).map(([id, t]) => [id, t.nome]), c.v, (v) => ((c.v = v), salvar()));
      else if (c.t === 'periodo') valor = sel(['Amanhecer', 'Manhã', 'Tarde', 'Entardecer', 'Noite'].map((x) => [x, x]), c.v, (v) => ((c.v = v), salvar()));
      else if (c.t === 'estacao') valor = sel([['primavera', 'Primavera'], ['verao', 'Verão'], ['outono', 'Outono'], ['inverno', 'Inverno']], c.v, (v) => ((c.v = v), salvar()));
      else if (c.t === 'item') valor = sel([['', '— item —'], ...listas.item().map((x) => [x.id, x.nome])], c.v, (v) => ((c.v = v), salvar()));
      else if (c.t === 'feito') valor = sel([['', '— evento —'], ...listas.evento().map((x) => [x.id, x.nome])], c.v, (v) => ((c.v = v), salvar()));
      else if (c.t === 'relacao') valor = sel(RPG.modelo.RELACOES.map((x) => [x, x]), c.v || 'Desconhecido', (v) => ((c.v = v), salvar()));
      else if (c.t === 'hex') valor = h('input', { type: 'text', class: 'we-peso', value: c.v || '', placeholder: '5,10', onInput: (e) => ((c.v = e.target.value.trim()), salvar()) });
      else valor = h('input', { type: 'text', class: 'we-peso', value: c.v == null ? '' : c.v, onInput: (e) => ((c.v = e.target.value), salvar()) });
      const extra = [];
      if (c.t === 'flag' || c.t === 'medidor') extra.push(h('input', { type: 'text', value: c.k || '', placeholder: c.t === 'flag' ? 'nome da variável' : 'medidor (ex.: Cansado)', onInput: (e) => ((c.k = e.target.value), salvar()) }));
      if (c.t === 'flag' || c.t === 'medidor' || c.t === 'dia' || c.t === 'moral') extra.push(sel(c.t === 'flag' ? [['=', '='], ['!=', '≠'], ['>=', '≥'], ['<=', '≤']] : [['>=', '≥'], ['<=', '≤'], ['=', '=']], c.op || (c.t === 'medidor' || c.t === 'moral' ? '<=' : c.t === 'dia' ? '>=' : '='), (v) => ((c.op = v), salvar())));
      const naoBox = ['terreno', 'periodo', 'estacao', 'hex', 'item', 'feito'].includes(c.t) ? h('label', { class: 'ev-nao' }, h('input', { type: 'checkbox', checked: !!c.nao, onChange: (e) => ((c.nao = e.target.checked), salvar()) }), ' NÃO') : null;
      return h('div', { class: 'ev-cond' }, h('b', {}, COND[c.t] || c.t), ...extra, valor, naoBox, red ? h('button', { type: 'button', class: 'btn-mini perigo', onClick: () => red() }, '✕') : null);
    }
    function editor(e) {
      const red = () => editor(e);
      const g = e.gatilho;
      const T = RPG.terrenos();
      const terrOpts = [['', 'Qualquer terreno'], ...Object.entries(T).map(([id, t]) => [id, t.nome])];
      const locais = RPG.wiki.achaSecao('viagens') ? RPG.wiki.achaSecao('viagens').categorias.flatMap((k) => k.entradas) : [];
      const gatExtra = () => {
        const x = [];
        if (['viagem', 'terreno', 'explorar', 'acampar'].includes(g.tipo)) x.push(rot('Terreno', sel(terrOpts, g.terreno, (v) => ((g.terreno = v), salvar()))));
        if (g.tipo === 'explorar') x.push(rot('Tipo de exploração', sel([['', 'Qualquer'], ['aqui', 'Explorar aqui'], ['regiao', 'Explorar região']], g.modo, (v) => ((g.modo = v), salvar()))));
        if (g.tipo === 'chegar') x.push(rot('Local', sel([['', '— escolha —'], ...locais.map((l) => [l.id, l.nome])], g.ref, (v) => ((g.ref = v), salvar()))));
        if (g.tipo === 'hora') x.push(rot('Hora (HH:MM)', h('input', { type: 'text', class: 'we-peso', value: g.hora || '', placeholder: '22:00', onInput: (ev) => ((g.hora = ev.target.value.trim()), salvar()) })));
        if (g.tipo === 'missao_aceita' || g.tipo === 'missao_concluida') x.push(rot('Missão', sel([['', '— escolha —'], ...listas.missao().map((m) => [m.id, m.nome])], g.ref, (v) => ((g.ref = v), salvar()))));
        if (g.tipo === 'medidor') x.push(rot('Quando', sel([['zero', 'Chega a 0 (lado ruim)'], ['cheio', 'Chega a 10 (lado bom)']], g.modo || 'zero', (v) => ((g.modo = v), salvar()))), rot('Medidor (vazio = qualquer)', h('input', { type: 'text', value: g.k || '', placeholder: 'ex.: Fome', onInput: (ev) => ((g.k = ev.target.value.trim()), salvar()) })), h('p', { class: 'dica ev-larg' }, 'Dispara quando o tempo, o cansaço da viagem ou o descanso levam o medidor ao extremo. Use {personagem} no texto. Dica: ponha recarga (ex.: 1 dia) para não repetir.'));
        if (g.tipo === 'sem_mantimento') x.push(rot('Faltou', sel([['', 'Comida ou água'], ['comida', 'Comida'], ['agua', 'Água']], g.k, (v) => ((g.k = v), salvar()))));
        if (g.tipo === 'batalha_fim') x.push(rot('Resultado', sel([['', 'Qualquer'], ['vitoria', 'Vitória'], ['derrota', 'Derrota']], g.k, (v) => ((g.k = v), salvar()))));
        if (g.tipo === 'npc') x.push(rot('Personagem (Wiki)', sel([['', '— escolha —'], ...listas.pessoa().map((m) => [m.id, m.nome])], g.ref, (v) => ((g.ref = v), salvar()))), h('p', { class: 'dica ev-larg' }, 'Roda quando você clica em "💬 Interagir" no cartão do personagem, na Wiki. Se houver vários eventos para o mesmo personagem, o jogo pergunta qual.'));
        if (g.tipo === 'interagir') x.push(h('p', { class: 'dica' }, 'Este evento roda quando o grupo interage com um marcador ligado a ele (use "Marcar este hexágono" em outro evento, ou crie o marcador no mapa: botão direito › Marcador › Evento).'));
        return x;
      };
      const st = E.estado(e);
      edEl.replaceChildren(
        h('div', { class: 'ev-cab' },
          h('input', { type: 'text', class: 'ev-nome', value: e.nome, onInput: (ev) => ((e.nome = ev.target.value), salvar(), listar()) }),
          h('label', { class: 'ev-nao' }, h('input', { type: 'checkbox', checked: e.ativo !== false, onChange: (ev) => ((e.ativo = ev.target.checked), salvar(), listar()) }), ' Ativo'),
          h('button', { type: 'button', class: 'btn pequeno', title: 'Roda o evento agora, sem gastar a recarga (os efeitos como ouro e itens são reais)', onClick: async () => { if (await RPG.confirmar('O teste aplica os efeitos de verdade (ouro, itens, mantimentos…). Rodar agora?', 'Testar')) E.disparar1(e, { teste: true, terreno: g.terreno || '' }); } }, '▶ Testar'),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const c = JSON.parse(JSON.stringify(e)); c.id = RPG.uid(); c.nome += ' (cópia)'; db.lista.push(c); selId = c.id; salvar(); listar(); editor(c); } }, 'Duplicar'),
          h('button', { type: 'button', class: 'btn pequeno perigo', onClick: async () => { if (!(await RPG.confirmar('Excluir o evento "' + e.nome + '"?', 'Excluir'))) return; db.lista.splice(db.lista.indexOf(e), 1); delete db.estado[e.id]; selId = null; salvar(); listar(); edEl.replaceChildren(vazio()); } }, 'Excluir')),
        h('div', { class: 'ev-meta' },
          h('label', { class: 'ev-campo' }, h('span', {}, '📁 Pasta'), h('input', { type: 'text', list: 'ev-pastas', value: e.pasta || '', placeholder: 'ex.: Floresta, Cidade…', onInput: (ev) => ((e.pasta = ev.target.value.trim()), salvar()), onChange: () => listar() }), h('datalist', { id: 'ev-pastas' }, ...[...new Set(db.lista.map((x) => x.pasta).filter(Boolean))].map((p) => h('option', { value: p })))),
          h('label', { class: 'ev-campo' }, h('span', {}, '🏷 Etiquetas (separe por vírgula)'), h('input', { type: 'text', value: (e.etiquetas || []).join(', '), placeholder: 'ex.: comida, perigo', onInput: (ev) => ((e.etiquetas = ev.target.value.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean).slice(0, 8)), salvar()), onChange: () => listar() }))),
        ...(listaEl._porEv && listaEl._porEv[e.id] ? [h('div', { class: 'ev-avisos-ev' }, ...E.diagnostico().filter((x) => x.id === e.id && x.nivel !== 'info').map((x) => h('div', { class: 'ev-aviso ev-aviso-' + x.nivel }, h('span', {}, x.nivel === 'erro' ? '⛔' : '⚠️'), h('span', {}, x.texto))))] : []),
        h('details', { class: 'ev-sec', open: true }, h('summary', {}, '⚡ Gatilho — quando acontece'),
          h('div', { class: 'ev-grade' }, rot('Quando', sel(GAT, g.tipo, (v) => ((g.tipo = v), salvar(), red()))), ...gatExtra(), !['manual', 'interagir', 'npc'].includes(g.tipo) ? rot('Chance (%)', h('input', { type: 'number', min: 1, max: 100, class: 'we-peso', value: e.chance, onInput: (ev) => ((e.chance = Math.max(1, Math.min(100, Number(ev.target.value) || 100))), salvar()) })) : null,
            !['manual', 'interagir', 'npc'].includes(g.tipo) ? rot('Prioridade (0–9)', h('input', { type: 'number', min: 0, max: 9, class: 'we-peso', title: 'Se vários eventos casarem, só os de maior prioridade são sorteados', value: e.prioridade || 0, onInput: (ev) => ((e.prioridade = Math.max(0, Math.min(9, Number(ev.target.value) || 0))), salvar()) })) : null,
            !['manual', 'interagir', 'npc'].includes(g.tipo) ? rot('Peso', h('input', { type: 'number', min: 1, max: 100, class: 'we-peso', title: 'Entre eventos de mesma prioridade, quanto maior o peso, mais chance de ser o sorteado', value: e.peso || 1, onInput: (ev) => ((e.peso = Math.max(1, Math.min(100, Number(ev.target.value) || 1))), salvar()) })) : null)),
        h('details', { class: 'ev-sec', open: e.condicoes.length > 0 }, h('summary', {}, `🔎 Condições (${e.condicoes.length})`),
          e.condicoes.length > 1 ? h('div', { class: 'ev-cond' }, h('span', {}, 'O evento acontece se'), sel([['todas', 'TODAS forem verdadeiras (E)'], ['qualquer', 'PELO MENOS UMA for verdadeira (OU)']], e.condModo || 'todas', (v) => ((e.condModo = v), salvar()))) : null,
          ...e.condicoes.map((c, i) => condForm(c, () => (e.condicoes.splice(i, 1), salvar(), red()))),
          h('div', { class: 'ev-add' }, (() => { const s2 = h('select', { class: 'sel' }, ...Object.entries(COND).map(([k, n]) => h('option', { value: k }, n))); return [s2, h('button', { type: 'button', class: 'btn pequeno', onClick: () => { e.condicoes.push({ t: s2.value, v: '', k: '', op: '', nao: false }); salvar(); red(); } }, '+ Condição')]; })())),
        h('details', { class: 'ev-sec', open: true }, h('summary', {}, '⏳ Recarga — quando pode acontecer de novo'),
          h('div', { class: 'ev-grade' },
            rot('Frequência', sel([['nunca', 'Só uma vez'], ['sempre', 'Sempre que o gatilho ocorrer'], ['dias', 'A cada N dias']], e.recarga.tipo, (v) => ((e.recarga.tipo = v), salvar(), red()))),
            e.recarga.tipo === 'dias' ? rot('Dias', h('input', { type: 'number', min: 1, class: 'we-peso', value: e.recarga.dias, onInput: (ev) => ((e.recarga.dias = Math.max(1, Number(ev.target.value) || 1)), salvar()) })) : null,
            e.recarga.tipo !== 'sempre' ? rot('Vale para', sel([['global', 'A campanha toda'], ['hex', 'Cada hexágono separado']], e.recarga.escopo, (v) => ((e.recarga.escopo = v), salvar()))) : null,
            rot('Mensagem quando ainda não pode (opcional)', h('input', { type: 'text', value: e.semEfeito || '', placeholder: 'ex.: A macieira ainda não deu frutos.', onInput: (ev) => ((e.semEfeito = ev.target.value), salvar()) }), 'ev-larg')),
          h('p', { class: 'dica' }, `Já executado ${st.n} vez(es)` + (Object.keys(st.hex).length ? ` · ${Object.keys(st.hex).length} hexágono(s) com recarga` : '') + '. ', h('button', { type: 'button', class: 'btn-mini', onClick: () => { delete db.estado[e.id]; salvar(); red(); } }, 'Zerar recarga'))),
        h('details', { class: 'ev-sec', open: true }, h('summary', {}, '🎬 Comandos — executados em ordem'), listaCmds(e.comandos, red)),
        h('details', { class: 'ev-sec' }, h('summary', {}, '📝 Notas (só para você)'), h('textarea', { rows: 3, value: e.nota || '', onInput: (ev) => ((e.nota = ev.target.value), salvar()) }))
      );
    }
    const vazio = () => h('div', { class: 'ev-vazio' }, h('p', {}, 'Escolha um evento na lista ou crie um novo.'), h('p', { class: 'dica' }, 'Exemplo: uma macieira que dá uma maçã de mel por mês, um poço com água (ou criatura), uma emboscada…'));

    // ---------- modelos prontos ----------
    function modelos() {
      const mk = (nome, fn) => ({ nome, fn });
      const M = [
        mk('🍎 Macieira de Mel (1 fruto por mês, por hexágono)', () => {
          const colher = novoEvento({ nome: 'Colher maçã de mel', gatilho: { tipo: 'interagir', terreno: '', ref: '', hora: '', modo: '' }, recarga: { tipo: 'dias', dias: 30, escopo: 'hex' }, semEfeito: 'A macieira ainda não deu novos frutos.', comandos: [{ t: 'texto', v: 'Você colhe uma maçã de mel, doce e dourada.' }, { t: 'saciar', tipo: 'comida', v: 3 }, { t: 'mantimento', comida: 1, agua: 0 }], nota: 'Troque "Mantimentos" por "Dar item" se tiver um item Maçã de Mel na Wiki.' });
          const achar = novoEvento({ nome: 'Macieira de Mel (descoberta)', gatilho: { tipo: 'viagem', terreno: 'floresta', ref: '', hora: '', modo: '' }, chance: 6, recarga: { tipo: 'nunca', dias: 30, escopo: 'hex' }, comandos: [{ t: 'texto', v: 'Entre as árvores, uma macieira de folhas douradas exala um cheiro de mel.' }, { t: 'marcarHex', icone: '🍎', texto: 'Macieira de Mel', ref: colher.id }, { t: 'descoberta', tipo: 'flora', k: 'Macieira de Mel', v: 'Dá uma maçã de mel por mês.' }, { t: 'diario', v: 'Descobrimos uma Macieira de Mel.' }] });
          return [colher, achar];
        }),
        mk('⛲ Poço de água (pode ter criatura)', () => {
          const beber = novoEvento({ nome: 'Beber do poço', gatilho: { tipo: 'interagir', terreno: '', ref: '', hora: '', modo: '' }, recarga: { tipo: 'sempre', dias: 30, escopo: 'hex' }, nota: 'Na faixa 1–3, escolha a criatura que sai do poço.', comandos: [{ t: 'tabela', dado: '1d20', linhas: [{ de: 1, ate: 3, rot: 'Algo sai do poço!', cmds: [{ t: 'texto', v: 'A água se agita… uma criatura emerge do poço!' }, { t: 'criatura', ref: '', qtd: 1 }] }, { de: 4, ate: 20, rot: 'Água limpa', cmds: [{ t: 'texto', v: 'A água é fresca e limpa.' }, { t: 'saciar', tipo: 'agua', v: 10 }, { t: 'mantimento', comida: 0, agua: 5 }] }] }] });
          const achar = novoEvento({ nome: 'Poço antigo (descoberta)', gatilho: { tipo: 'viagem', terreno: '', ref: '', hora: '', modo: '' }, chance: 5, recarga: { tipo: 'nunca', dias: 30, escopo: 'hex' }, comandos: [{ t: 'texto', v: 'Entre ervas altas, você encontra um poço antigo de pedra.' }, { t: 'marcarHex', icone: '⛲', texto: 'Poço', ref: beber.id }, { t: 'descoberta', tipo: 'recurso', k: 'Poço de água', v: 'Água potável.' }] });
          return [beber, achar];
        }),
        mk('🧙 Viajante misterioso (escolha + tabela)', () => [novoEvento({ nome: 'Viajante misterioso', chance: 5, recarga: { tipo: 'dias', dias: 7, escopo: 'global' }, comandos: [{ t: 'texto', v: 'Um viajante encapuzado pede ajuda à beira da estrada.' }, { t: 'escolha', pergunta: 'O que o grupo faz?', opcoes: [{ t: 'Ajudar', cmds: [{ t: 'tabela', dado: '1d20', linhas: [{ de: 1, ate: 5, rot: 'Era uma armadilha', cmds: [{ t: 'dano', v: 1 }] }, { de: 6, ate: 20, rot: 'Recompensa', cmds: [{ t: 'ouro', v: 5 }, { t: 'flag', k: 'ajudou_viajante', op: '=', v: '1' }] }] }] }, { t: 'Ignorar', cmds: [{ t: 'texto', v: 'O grupo segue caminho.' }] }] }] })]),
        mk('🛒 Carroça quebrada (3 escolhas + reação do NPC)', () => {
          const F = (k, v) => ({ t: 'flag', k, op: '=', v });
          const carroca = novoEvento({ nome: 'Missão 0001 — Carroça quebrada', chance: 15, recarga: { tipo: 'nunca', dias: 30, escopo: 'global' }, condicoes: [{ t: 'periodo', v: 'Noite', k: '', op: '', nao: false }], nota: 'Interruptores: m0001_A = olhou de perto · m0001_B = ignorou · m0001_C = se escondeu e observou. Escolha a criatura e o NPC nos comandos, se quiser.', comandos: [
            { t: 'texto', v: 'Na escuridão da estrada, o grupo vê uma carroça quebrada, de lado, sem ninguém por perto.' },
            { t: 'escolha', pergunta: 'O que o grupo faz?', opcoes: [
              { t: 'Observar de perto', cmds: [F('m0001_A', '1'), { t: 'tabela', dado: '1d6', linhas: [{ de: 1, ate: 2, rot: 'Era uma emboscada', cmds: [{ t: 'texto', v: 'Bandidos saem de trás da carroça!' }, { t: 'dano', v: 1 }] }, { de: 3, ate: 4, rot: 'Nada de útil', cmds: [{ t: 'texto', v: 'Só tralha quebrada e rastros de roda.' }] }, { de: 5, ate: 6, rot: 'Carga esquecida', cmds: [{ t: 'ouro', v: 10 }, { t: 'texto', v: 'Entre as tábuas há uma bolsa esquecida.' }] }] }] },
              { t: 'Ignorar e se afastar', cmds: [F('m0001_B', '1'), { t: 'texto', v: 'O grupo segue caminho sem olhar para trás.' }, { t: 'tabela', dado: '1d6', linhas: [{ de: 1, ate: 3, rot: 'Silêncio', cmds: [] }, { de: 4, ate: 6, rot: 'Grito ao longe', cmds: [{ t: 'texto', v: 'Muito depois, lhes parece ouvir um grito na estrada atrás deles.' }] }] }] },
              { t: 'Esconder e observar por um tempo', cmds: [F('m0001_C', '1'), { t: 'tempo', v: 1 }, { t: 'tabela', dado: '1d6', linhas: [{ de: 1, ate: 2, rot: 'Ninguém vem', cmds: [{ t: 'texto', v: 'Passa uma hora e ninguém aparece.' }] }, { de: 3, ate: 4, rot: 'Saqueadores', cmds: [{ t: 'texto', v: 'Dois vultos saqueiam a carroça e vão embora.' }] }, { de: 5, ate: 6, rot: 'Dono volta', cmds: [{ t: 'texto', v: 'Um homem volta, aflito, e tenta consertar a roda sozinho.' }] }] }] },
            ] },
          ] });
          const reacao = novoEvento({ nome: 'NPC reage à carroça (Missão 0001, interruptor B)', gatilho: { tipo: 'npc', terreno: '', ref: '', hora: '', modo: '' }, chance: 100, recarga: { tipo: 'nunca', dias: 30, escopo: 'global' }, condicoes: [{ t: 'flag', k: 'm0001_B', v: '1', op: '=', nao: false }], nota: 'Escolha o personagem no gatilho. Só acontece se o grupo ignorou a carroça.', comandos: [
            { t: 'texto', v: '{npc} abaixa a voz: "Minha filha sofreu um acidente na estrada, semanas atrás. Ninguém parou para ajudar."' },
          ] });
          return [carroca, reacao];
        }),
        mk('💬 Conversa com NPC (escolha + relação)', () => [novoEvento({ nome: 'Conversar com o NPC', gatilho: { tipo: 'npc', terreno: '', ref: '', hora: '', modo: '' }, recarga: { tipo: 'sempre', dias: 1, escopo: 'global' }, nota: 'Escolha o personagem no gatilho.', comandos: [{ t: 'texto', v: '{npc} para e olha para o grupo, desconfiado.' }, { t: 'escolha', pergunta: 'O que dizer?', opcoes: [{ t: 'Ser gentil', cmds: [{ t: 'relacao', ref: '', v: 'Amigo' }, { t: 'texto', v: '{npc} sorri e relaxa.' }] }, { t: 'Ameaçar', cmds: [{ t: 'relacao', ref: '', v: 'Inimigo' }] }] }] })]),
        mk('😵 Desmaio por fome (gatilho de medidor)', () => [novoEvento({ nome: 'Desmaio por fome', gatilho: { tipo: 'medidor', terreno: '', ref: '', k: 'Fome', hora: '', modo: 'zero' }, chance: 100, recarga: { tipo: 'dias', dias: 1, escopo: 'global' }, comandos: [{ t: 'texto', v: '{personagem} está faminto demais e tem uma tontura forte…' }, { t: 'se', cond: { t: 'periodo', v: 'Noite', k: '', op: '', nao: false }, entao: [{ t: 'texto', v: 'Na escuridão, o grupo mal consegue se firmar.' }], senao: [] }, { t: 'dano', v: 1 }] })]),
        mk('⚔ Emboscada (criatura na viagem)', () => [novoEvento({ nome: 'Emboscada', chance: 8, recarga: { tipo: 'sempre', dias: 30, escopo: 'global' }, nota: 'Escolha a criatura no comando.', comandos: [{ t: 'texto', v: 'Vultos saem do mato!' }, { t: 'criatura', ref: '', qtd: 2 }] })]),
      ];
      RPG.modal({ titulo: '📚 Modelos de evento', corpo: h('div', { class: 'ev-modelos' }, h('p', { class: 'dica' }, 'Cria eventos prontos que você pode editar à vontade.'), ...M.map((m) => h('button', { type: 'button', class: 'btn', onClick: () => { const novos = m.fn(); db.lista.push(...novos); selId = novos[novos.length - 1].id; salvar(); document.querySelector('.modal-fundo') && document.querySelector('.modal-fundo').remove(); listar(); editor(novos[novos.length - 1]); RPG.toast('Evento(s) criado(s).'); } }, m.nome))), botoes: [{ texto: 'Fechar' }] });
    }

    // ---------- janelas: avisos, histórico, bestiário, exportar e importar ----------
    function janela(titulo, corpo, botoes) {
      RPG.modal({ titulo, corpo, botoes: botoes || [{ texto: 'Fechar' }] });
      const cx = document.querySelectorAll('.modal-fundo .modal');
      if (cx.length) cx[cx.length - 1].classList.add('largo');
    }
    const fecharJanela = () => { const f = document.querySelectorAll('.modal-fundo'); if (f.length) f[f.length - 1].remove(); };
    const abrirEv = (id) => { const e = db.lista.find((x) => x.id === id); if (!e) return; selId = e.id; selTab = null; fecharJanela(); listar(); editor(e); };
    const hora2 = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

    function janelaAvisos() {
      const dg = E.diagnostico();
      const ic = { erro: '⛔', aviso: '⚠️', info: 'ℹ️' };
      janela('⚠ Avisos dos eventos', h('div', { class: 'ev-avisos' },
        dg.length ? h('p', { class: 'dica' }, `${dg.filter((x) => x.nivel === 'erro').length} erro(s) · ${dg.filter((x) => x.nivel === 'aviso').length} aviso(s) · ${dg.filter((x) => x.nivel === 'info').length} informação(ões). Clique no nome do evento para abri-lo.`) : null,
        ...(dg.length ? dg.map((x) => h('div', { class: 'ev-aviso ev-aviso-' + x.nivel }, h('span', { class: 'ev-aviso-ic' }, ic[x.nivel]), x.id ? h('button', { type: 'button', class: 'btn-mini', onClick: () => abrirEv(x.id) }, x.nome) : h('b', {}, x.nome), h('span', {}, x.texto))) : [h('p', { class: 'vazio' }, '✔ Nenhum problema encontrado nos eventos.')])));
    }

    function janelaHistorico() {
      const corpo = h('div', { class: 'ev-hist' });
      const desenhar = () => corpo.replaceChildren(
        db.hist.length ? h('div', { class: 'ev-hist-topo' }, h('span', { class: 'dica' }, `Os últimos ${db.hist.length} eventos que aconteceram (guarda até 100).`), h('button', { type: 'button', class: 'btn pequeno perigo', onClick: async () => { if (await RPG.confirmar('Apagar todo o histórico de eventos?', 'Apagar')) { db.hist.length = 0; salvar(); desenhar(); } } }, 'Limpar')) : null,
        ...(db.hist.length ? db.hist.map((q) => {
          const e = db.lista.find((x) => x.id === q.ev);
          return h('div', { class: 'ev-hist-item' },
            h('div', { class: 'ev-hist-cab' }, h('b', {}, q.nome), h('small', {}, `Dia ${q.dia} · ${hora2(q.min)}` + (q.chave ? ` · hexágono ${q.chave}` : ''))),
            q.esc.length ? h('div', { class: 'ev-hist-esc' }, '➤ Escolheu: ' + q.esc.join(' › ')) : null,
            q.linhas.length ? h('ul', {}, ...q.linhas.map((t) => h('li', {}, t))) : null,
            h('div', { class: 'ev-hist-bt' },
              e ? h('button', { type: 'button', class: 'btn-mini', onClick: () => abrirEv(e.id) }, 'Abrir evento') : h('small', { class: 'dica' }, '(evento excluído)'),
              e ? h('button', { type: 'button', class: 'btn-mini', title: 'Roda de novo, aplicando os efeitos de verdade', onClick: async () => { if (await RPG.confirmar('Repetir "' + e.nome + '" agora? Os efeitos (ouro, itens, medidores…) são aplicados de verdade.', 'Repetir')) { fecharJanela(); E.disparar1(e, E.ctxBase()); } } }, '↻ Repetir') : null));
        }) : [h('p', { class: 'vazio' }, 'Nada aconteceu ainda. Conforme os eventos rodarem, eles aparecem aqui.')]));
      desenhar();
      janela('📜 Histórico de eventos', corpo);
    }

    // 1.114 — lista de Variáveis (interruptores): ver, mudar, criar, apagar e saber quem usa
    function janelaVariaveis() {
      const corpo = h('div', { class: 'ev-vars' });
      const usos = () => {
        const u = {};
        const nota = (k, e, como) => { if (!k) return; ((u[k] = u[k] || {})[e.id] = u[k][e.id] || { e, liga: false, confere: false })[como] = true; };
        const anda = (cmds, e) => (cmds || []).forEach((c) => {
          if (c.t === 'flag') nota(c.k, e, 'liga');
          if (c.t === 'se') { if (c.cond && c.cond.t === 'flag') nota(c.cond.k, e, 'confere'); anda(c.entao, e); anda(c.senao, e); }
          if (c.t === 'escolha') (c.opcoes || []).forEach((o) => anda(o.cmds, e));
          (c.linhas || []).forEach((l) => anda(l.cmds, e));
        });
        db.lista.forEach((e) => { (e.condicoes || []).forEach((c) => c.t === 'flag' && nota(c.k, e, 'confere')); anda(e.comandos, e); });
        (db.tabelas || []).forEach((t) => anda([t], { id: t.id, nome: 'Tabela ' + (t.nome || ''), tabela: true }));
        return u;
      };
      const desenhar = () => {
        const F = db.flags || (db.flags = {});
        const u = usos();
        const nomes = [...new Set([...Object.keys(F), ...Object.keys(u)])].sort();
        const nome = h('input', { type: 'text', placeholder: 'nova variável (ex.: m0002_A)' });
        const val = h('input', { type: 'text', placeholder: 'valor', value: '1', style: 'width:70px' });
        const criar = () => { const k = nome.value.trim().replace(/\s+/g, '_'); if (!k) return; F[k] = val.value; salvar(); desenhar(); };
        corpo.replaceChildren(
          h('p', { class: 'dica' }, 'Variáveis são os interruptores da campanha. Um evento liga uma variável; outros eventos conferem o valor dela. Aqui você vê todas e pode mudar o valor à mão.'),
          h('div', { class: 'ev-vars-novo', style: 'display:flex;gap:6px;margin:6px 0' }, nome, val, h('button', { type: 'button', class: 'btn pequeno primario', onClick: criar }, '+ Criar')),
          ...(nomes.length ? nomes.map((k) => {
            const lista = Object.values(u[k] || {});
            const ligada = k in F;
            return h('div', { class: 'ev-var', style: 'padding:6px 0;border-bottom:1px solid var(--borda,#3a3f55)' },
              h('div', { style: 'display:flex;gap:8px;align-items:center' },
                h('b', { style: 'flex:1;word-break:break-all' }, k),
                ligada ? h('input', { type: 'text', value: F[k], style: 'width:70px', onChange: (ev) => { F[k] = ev.target.value; salvar(); } }) : h('small', { class: 'dica' }, 'ainda não definida'),
                ligada ? h('button', { type: 'button', class: 'btn-mini perigo', title: 'Apaga a variável (volta a "não definida")', onClick: () => { delete F[k]; salvar(); desenhar(); } }, 'Apagar') : null),
              lista.length ? h('div', { class: 'dica' }, lista.map((x) => h('span', { style: 'margin-right:10px' }, (x.liga ? '🔛 ' : '') + (x.confere ? '❓ ' : ''), x.tabela ? h('span', {}, x.e.nome) : h('button', { type: 'button', class: 'btn-mini', onClick: () => abrirEv(x.e.id) }, x.e.nome)))) : h('small', { class: 'dica' }, 'Nenhum evento usa esta variável.'));
          }) : [h('p', { class: 'vazio' }, 'Nenhuma variável ainda. Crie uma acima ou use o comando "Variável" num evento.')]),
          nomes.length ? h('p', { class: 'dica' }, '🔛 o evento liga/muda a variável · ❓ o evento confere o valor') : null);
      };
      desenhar();
      janela('🚩 Variáveis', corpo);
    }

    function janelaBestiario() {
      let filtro = 'todos';
      const corpo = h('div', { class: 'ev-best' });
      const TIPOS = [['todos', 'Todos'], ['flora', '🌿 Flora'], ['fauna', '🐾 Fauna'], ['recurso', '⛏ Recursos'], ['outro', '✦ Outros']];
      const IC = { flora: '🌿', fauna: '🐾', recurso: '⛏', outro: '✦' };
      const desenhar = () => {
        const todos = E.bestiario();
        const lista = todos.filter((b) => filtro === 'todos' || b.tipo === filtro);
        corpo.replaceChildren(
          h('div', { class: 'ev-best-filtro' }, ...TIPOS.map(([id, t]) => h('button', { type: 'button', class: 'serv-chip' + (filtro === id ? ' on' : ''), onClick: () => ((filtro = id), desenhar()) }, t + (id === 'todos' ? ` (${todos.length})` : ` (${todos.filter((b) => b.tipo === id).length})`)))),
          h('div', { class: 'ev-best-grade' }, ...(lista.length ? lista.map((b) => {
            const w = E.entradaPorNome(b.nome);
            return h('div', { class: 'ev-best-card' },
              h('div', { class: 'ev-best-ic' }, IC[b.tipo] || '✦'),
              h('div', { class: 'ev-best-info' },
                h('strong', {}, b.nome),
                h('small', {}, `Em ${b.hexes.length} hexágono(s) · ${b.terrenos.map((t) => (RPG.terrenos()[t] || {}).nome || t).join(', ')}` + (b.dia ? ` · visto no dia ${b.dia}` : '')),
                ...b.notas.slice(0, 3).map((n) => h('small', { class: 'ev-best-nota' }, '“' + n + '”')),
                w
                  ? h('div', { class: 'ev-best-wiki' }, h('span', { class: 'efeito-chip' }, '📘 Na Wiki'), w.criatura ? h('span', { class: 'efeito-chip' }, `❤ ${w.criatura.vida} · 🛡 ${w.criatura.armadura || 0}`) : null, w.descricao ? h('small', {}, String(w.descricao).slice(0, 140) + (String(w.descricao).length > 140 ? '…' : '')) : null)
                  : h('button', { type: 'button', class: 'btn-mini', onClick: () => { E.criarEntradaBestiario(b); salvar(); RPG.toast('Criada em Wikis › Flora e Fauna.'); desenhar(); } }, '＋ Criar entrada na Wiki')));
          }) : [h('p', { class: 'vazio' }, todos.length ? 'Nada neste tipo.' : 'Nada descoberto ainda. Use o comando "Registrar descoberta" nos eventos ou anote descobertas no hexágono.')])));
      };
      desenhar();
      janela('📖 Bestiário — flora, fauna e recursos descobertos', corpo);
    }

    function janelaExportar() {
      const sel = new Set(db.lista.map((e) => e.id));
      const corpo = h('div', { class: 'ev-exp' });
      const desenhar = () => {
        const grupos = {};
        db.lista.forEach((e) => (grupos[e.pasta || ''] = grupos[e.pasta || ''] || []).push(e));
        corpo.replaceChildren(
          h('p', { class: 'dica' }, 'Gera um arquivo .json com os eventos marcados, as tabelas e os eventos que eles chamam. Itens, criaturas e missões da Wiki são religados por nome ao importar.'),
          h('div', { class: 'ev-hist-topo' }, h('button', { type: 'button', class: 'btn-mini', onClick: () => (db.lista.forEach((e) => sel.add(e.id)), desenhar()) }, 'Marcar todos'), h('button', { type: 'button', class: 'btn-mini', onClick: () => (sel.clear(), desenhar()) }, 'Desmarcar todos')),
          ...Object.keys(grupos).sort((a, b) => (a || '￿').localeCompare(b || '￿')).map((pasta) => h('div', { class: 'ev-exp-grupo' },
            h('label', { class: 'ev-exp-pasta' }, h('input', { type: 'checkbox', checked: grupos[pasta].every((e) => sel.has(e.id)), onChange: (ev) => (grupos[pasta].forEach((e) => (ev.target.checked ? sel.add(e.id) : sel.delete(e.id))), desenhar()) }), ' 📁 ' + (pasta || 'Sem pasta')),
            ...grupos[pasta].map((e) => h('label', { class: 'ev-exp-ev' }, h('input', { type: 'checkbox', checked: sel.has(e.id), onChange: (ev) => (ev.target.checked ? sel.add(e.id) : sel.delete(e.id), desenhar()) }), ' ' + e.nome)))),
          db.lista.length ? null : h('p', { class: 'vazio' }, 'Não há eventos para exportar.'));
      };
      desenhar();
      janela('⬇ Exportar eventos', corpo, [{ texto: 'Cancelar' }, {
        texto: 'Baixar arquivo', tipo: 'primario',
        onClick: () => {
          if (!sel.size) return RPG.toast('Marque pelo menos um evento.');
          const dados = E.exportar([...sel]);
          const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'eventos-' + String(camp.nome || 'campanha').replace(/[^\w\-]+/g, '_').slice(0, 30) + '.json';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 500);
          RPG.toast(`${dados.eventos.length} evento(s) e ${dados.tabelas.length} tabela(s) exportados.`);
        },
      }]);
    }
    function importar() {
      const arq = h('input', { type: 'file', accept: '.json,application/json', class: 'oculto' });
      arq.addEventListener('change', async () => {
        const f = arq.files[0];
        if (!f) return;
        try {
          const r = E.importar(JSON.parse(await f.text()));
          salvar();
          listar();
          RPG.toast(`Importado: ${r.eventos} evento(s), ${r.tabelas} tabela(s).`);
          if (r.faltando.length || r.religados) janela('⬆ Importação concluída', h('div', {}, h('p', {}, `${r.eventos} evento(s) e ${r.tabelas} tabela(s) entraram na lista.`), r.religados ? h('p', { class: 'dica' }, `🔗 ${r.religados} ligação(ões) com a Wiki foram refeitas pelo nome.`) : null, r.faltando.length ? h('div', {}, h('p', {}, '⚠ Estas entradas da Wiki não existem nesta campanha (crie-as com o mesmo nome e escolha de novo nos comandos):'), h('ul', {}, ...r.faltando.map((n) => h('li', {}, n)))) : null));
        } catch (err) {
          RPG.toast(err && err.message ? err.message : 'Não consegui ler esse arquivo.');
        }
      });
      arq.click();
    }

    // ---------- tabelas nomeadas ----------
    function editarTabela(t) {
      selId = null;
      selTab = t.id;
      listar();
      const red = () => editarTabela(t);
      const corpo = h('div', { class: 'ev-cmd-corpo' });
      tabelaForm(t, corpo, red);
      const usos = db.lista.filter((e) => { let u = false; const ach = (cs) => (cs || []).forEach((c) => { if (c.t === 'tabelaRef' && c.ref === t.id) u = true; ach(c.entao); ach(c.senao); (c.opcoes || []).forEach((o) => ach(o.cmds)); (c.linhas || []).forEach((l) => ach(l.cmds)); }); ach(e.comandos); return u; });
      edEl.replaceChildren(
        h('div', { class: 'ev-cab' },
          h('input', { type: 'text', class: 'ev-nome', value: t.nome, placeholder: 'Nome da tabela (ex.: Encontros de floresta)', onInput: (ev) => ((t.nome = ev.target.value), salvar(), listar()) }),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const c = JSON.parse(JSON.stringify(t)); c.id = RPG.uid(); c.nome += ' (cópia)'; db.tabelas.push(c); salvar(); editarTabela(c); } }, 'Duplicar'),
          h('button', { type: 'button', class: 'btn pequeno perigo', onClick: async () => { if (!(await RPG.confirmar('Excluir a tabela "' + t.nome + '"?' + (usos.length ? ` Ela é usada por ${usos.length} evento(s), que vão ficar sem efeito nessa parte.` : ''), 'Excluir'))) return; db.tabelas.splice(db.tabelas.indexOf(t), 1); selTab = null; salvar(); listar(); edEl.replaceChildren(vazio()); } }, 'Excluir')),
        h('p', { class: 'dica' }, '🎲 Tabela nomeada: monte uma vez e use em vários eventos com o comando "Rolar tabela nomeada". ' + (usos.length ? 'Usada em: ' + usos.map((e) => e.nome).join(', ') + '.' : 'Ainda não é usada por nenhum evento.')),
        h('div', { class: 'ev-sec ev-sec-fixa' }, corpo));
    }

    // ---------- lista ----------
    function listar() {
      const dg = E.diagnostico();
      const porEv = {};
      dg.forEach((x) => { if (x.id && x.nivel !== 'info') porEv[x.id] = x.nivel === 'erro' || porEv[x.id] === 'erro' ? 'erro' : 'aviso'; });
      listaEl._porEv = porEv;
      const nAv = dg.filter((x) => x.nivel !== 'info').length;
      const ferr = (rot, tit, fn, extra) => h('button', { type: 'button', class: 'btn pequeno' + (extra || ''), title: tit, onClick: fn }, rot);
      listaEl.replaceChildren(
        h('div', { class: 'ev-lista-topo' },
          h('button', { type: 'button', class: 'btn primario', onClick: () => { const e = novoEvento(); db.lista.push(e); selId = e.id; selTab = null; salvar(); listar(); editor(e); } }, '+ Novo evento'),
          h('button', { type: 'button', class: 'btn', onClick: modelos }, '📚 Modelos')),
        h('div', { class: 'ev-ferr' },
          ferr('⚠ Avisos' + (nAv ? ` (${nAv})` : ''), 'Procura problemas nos eventos', janelaAvisos, nAv ? ' perigo' : ''),
          ferr('📜 Histórico', 'Eventos que já aconteceram', janelaHistorico),
          ferr('🚩 Variáveis', 'Interruptores da campanha: ver e mudar', janelaVariaveis),
          ferr('📖 Bestiário', 'Flora, fauna e recursos descobertos no mapa', janelaBestiario),
          ferr('⬇ Exportar', 'Salva eventos num arquivo', janelaExportar),
          ferr('⬆ Importar', 'Carrega eventos de um arquivo', importar)),
        h('input', { type: 'search', class: 'sel', placeholder: 'Buscar por nome, pasta ou etiqueta…', value: busca, onInput: (ev) => ((busca = ev.target.value), listar2()) }),
        h('div', { class: 'ev-itens', id: 'ev-itens' }),
        h('details', { class: 'ev-pasta ev-tabs', open: true },
          h('summary', {}, `🎲 Tabelas nomeadas (${db.tabelas.length})`),
          ...db.tabelas.map((t) => h('button', { type: 'button', class: 'ev-item' + (t.id === selTab ? ' sel' : ''), onClick: () => editarTabela(t) }, h('b', {}, t.nome), h('small', {}, `${t.dado} · ${t.linhas.length} faixa(s)`))),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => { const t = { id: RPG.uid(), nome: 'Nova tabela', dado: '1d20', linhas: [] }; db.tabelas.push(t); salvar(); editarTabela(t); } }, '+ Nova tabela')),
        h('button', { type: 'button', class: 'btn pequeno', title: 'Esquece que os eventos já aconteceram', onClick: async () => { if (await RPG.confirmar('Zerar a recarga de TODOS os eventos?', 'Zerar')) { E.reiniciar(); salvar(); RPG.toast('Recargas zeradas.'); selId && db.lista.find((x) => x.id === selId) && editor(db.lista.find((x) => x.id === selId)); } } }, '↺ Zerar todas as recargas')
      );
      listar2();
    }
    function listar2() {
      const q = busca.trim().toLowerCase();
      const cx = listaEl.querySelector('#ev-itens');
      if (!cx) return;
      const porEv = listaEl._porEv || {};
      const itens = db.lista.filter((e) => !q || [e.nome, e.pasta || '', ...(e.etiquetas || [])].join(' ').toLowerCase().includes(q)).sort((a, b) => a.nome.localeCompare(b.nome));
      const cartao = (e) => h('button', { type: 'button', class: 'ev-item' + (e.id === selId ? ' sel' : '') + (e.ativo === false ? ' off' : ''), onClick: () => { selId = e.id; selTab = null; listar(); editor(e); } },
        h('b', {}, (porEv[e.id] === 'erro' ? '⛔ ' : porEv[e.id] ? '⚠️ ' : '') + e.nome),
        h('small', {}, gatNome(e.gatilho.tipo)),
        (e.etiquetas || []).length ? h('span', { class: 'ev-tags' }, ...e.etiquetas.map((t) => h('span', { class: 'ev-tag' }, '#' + t))) : null);
      if (!itens.length) return cx.replaceChildren(h('p', { class: 'dica' }, db.lista.length ? 'Nada encontrado.' : 'Nenhum evento ainda. Crie um ou use um modelo.'));
      const grupos = {};
      itens.forEach((e) => (grupos[e.pasta || ''] = grupos[e.pasta || ''] || []).push(e));
      const nomes = Object.keys(grupos).sort((a, b) => (a || '￿').localeCompare(b || '￿'));
      if (nomes.length === 1 && nomes[0] === '') return cx.replaceChildren(...grupos[''].map(cartao));
      cx.replaceChildren(...nomes.map((pasta) => pasta === '' ? h('div', { class: 'ev-sempasta' }, h('small', { class: 'dica' }, 'Sem pasta'), ...grupos[''].map(cartao)) : h('details', { class: 'ev-pasta', open: q ? true : !fechadas.has(pasta), onToggle: (ev) => (ev.target.open ? fechadas.delete(pasta) : fechadas.add(pasta)) }, h('summary', {}, `📁 ${pasta} (${grupos[pasta].length})`), ...grupos[pasta].map(cartao))));
    }
    listar();
    const atual = db.lista.find((x) => x.id === selId);
    const atualT = db.tabelas.find((x) => x.id === selTab);
    atual ? editor(atual) : atualT ? editarTabela(atualT) : edEl.replaceChildren(vazio());
  }
  RPG.eventosUI = { render };
})();
