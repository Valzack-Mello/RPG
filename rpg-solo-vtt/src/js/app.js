// Janela principal: topo, menu lateral, cartões do grupo e as telas.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const M = RPG.modelo;

  let camp;
  const ui = { view: 'ficha', edit: false, wiki: { sec: null, cat: null, edit: null } };
  RPG.getCamp = () => camp;
  const els = {};
  let timer = null;
  let pendente = false;
  let versaoDados = 0; // sobe a cada mudança

  // ---------- salvar ----------
  function mudou() {
    pendente = true;
    versaoDados++;
    els.status.textContent = 'Salvando…';
    els.status.dataset.s = 'salvando';
    clearTimeout(timer);
    timer = setTimeout(salvar, 400);
  }
  let bloqueado = false; // true quando o arquivo da campanha nao abriu: nao sobrescreve nada
  async function salvar() {
    if (bloqueado) return;
    try {
      const gravando = versaoDados;
      await RPG.store.salvar(camp);
      if (gravando !== versaoDados) return; // mudou durante a gravação: continua pendente
      pendente = false;
      els.status.textContent = 'Salvo';
      els.status.dataset.s = 'ok';
    } catch (e) {
      console.error(e);
      els.status.textContent = 'Erro ao salvar!';
      els.status.dataset.s = 'erro';
    }
  }
  window.addEventListener('beforeunload', () => {
    if (pendente) RPG.store.salvarSync(camp);
  });

  const ativa = () => camp.grupo.find((f) => f.id === camp.ativo) || null;

  // ---------- ícones (SVG simples) ----------
  const ICONES = {
    ficha: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8c0-3.5 3.1-6 7-6s7 2.5 7 6',
    inventario: 'M6 8h12l1 12H5L6 8zm3 0V6a3 3 0 0 1 6 0v2',
    wikis: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zm3 13h10M8 8h6',
    mapa: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14',
    diario: 'M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2V3zm0 0v16m4-11h6m-6 4h6',
    agenda: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4zm0 4h14M9 12h6m-6 4h4',
    anotacoes: 'M6 3h9l3 3v15H6V3zm9 0v3h3M9 11h6M9 15h6',
    oraculo: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 3v2',
    oficios: 'M14 4l6 6-3 3-6-6zM11 7 4 14l-1 6 6-1 7-7M3 21l4-4',
    masmorra: 'M4 21V9a8 8 0 0 1 16 0v12zM9 21v-7a3 3 0 0 1 6 0v7',
    acampamento: 'M12 3c1 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4-1 3 1 3 1 1 0-2 0-3 1-5zM5 21h14M8 21l4-3 4 3',
    eventos: 'M13 2 4 14h7l-1 8 9-12h-7l1-8z',
    batalha: 'M4 4l9 9m-3 1-3 3 2 2 3-3M20 4l-9 9m3 1 3 3-2 2-3-3M4 4h4M20 4h-4',
  };
  // h() cria elementos HTML; para SVG precisamos do namespace certo:
  function svg(id) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 24, height: 24, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }))
      s.setAttribute(k, v);
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', ICONES[id]);
    s.append(p);
    return s;
  }

  // a ordem aqui é a ordem do menu e dos atalhos Alt+1…9; "grupo" só agrupa visualmente
  const MENU = [
    { id: 'ficha', rot: 'Ficha', grupo: 'Jogar' },
    { id: 'batalha', rot: 'Batalha', grupo: 'Jogar' },
    { id: 'eventos', rot: 'Eventos', grupo: 'Jogar' },
    { id: 'mapa', rot: 'Mapa', grupo: 'Mundo' },
    { id: 'masmorra', rot: 'Masmorra', grupo: 'Mundo' },
    { id: 'wikis', rot: 'Wikis', grupo: 'Mundo' },
    { id: 'oficios', rot: 'Ofícios', grupo: 'Mundo' },
    { id: 'diario', rot: 'Diário', grupo: 'Registro' },
    { id: 'agenda', rot: 'Agenda', grupo: 'Registro' },
    { id: 'oraculo', rot: 'Oráculo', grupo: 'Registro' },
    { id: 'anotacoes', rot: 'Anotações', grupo: 'Registro' },
  ];

  // ---------- montagem da janela ----------
  function montar() {
    els.status = h('span', { class: 'status' }, 'Salvo');
    els.relogio = h('div', { class: 'relogio', title: 'Relógio da campanha' });
    els.rail = h('nav', { class: 'rail', 'aria-label': 'Menu principal' });
    els.main = h('main', { class: 'conteudo' });

    const jogando = RPG.jogo.ativo();
    const nomeCamp = h('input', {
      type: 'text',
      class: 'camp-nome',
      value: camp.nome,
      'aria-label': 'Nome da campanha',
      readOnly: jogando,
      onInput: (e) => ((camp.nome = e.target.value), mudou()),
    });

    const topo = h(
      'header',
      { class: 'topo' },
      h('div', { class: 'marca' }, 'Nivillan ', h('small', {}, jogando ? 'CAMPANHA' : 'VTT'), h('span', { class: 'marca-versao', title: 'Versão do programa' }, RPG.versao ? 'v' + RPG.versao : '')),
      nomeCamp,
      h(
        'div',
        { class: 'topo-dir' },
        els.relogio,
        h('button', { type: 'button', class: 'btn pequeno', title: 'Rolar dados', onClick: () => RPG.dados.janela() }, '🎲 Dados'),
        els.status,
        h('button', { type: 'button', class: 'btn pequeno primario', title: 'Escolher entre Modo VTT e Modo Campanha', onClick: () => RPG.jogo.janelaModo() }, '🎮 Modo'),
        jogando ? null : h('button', { type: 'button', class: 'btn pequeno', title: 'Trocar de campanha, criar outra ou configurar a moeda', onClick: () => janelaCampanhas() }, 'Campanhas'),
        h('button', { type: 'button', class: 'btn pequeno', title: 'Nota rápida no Diário (Ctrl+D)', onClick: () => RPG.ajustes.notaRapida() }, '✍️ Nota'),
        h('button', { type: 'button', class: 'btn pequeno', title: 'Tema, backups, pasta de dados, abas, tamanho da interface e atalhos', onClick: () => RPG.ajustes.janela(MENU, renderRail, { tema: () => RPG.editarTemaGlobal(), backups: jogando ? null : () => janelaBackups(false), pasta: jogando ? null : () => RPG.store.abrirPasta() }) }, '⚙️ Ajustes')
      )
    );

    document.getElementById('app').replaceChildren(
      topo,
      h('div', { class: 'corpo' }, els.rail, h('div', { class: 'coluna' }, els.main))
    );
    renderRail();
    renderMain();
    renderRelogio();
    RPG.aoMudarRelogio = () => (renderRelogio(), mudou(), RPG.mapaTrilha && RPG.mapaTrilha());
    RPG.jogo.aplicar();
  }

  function renderRelogio() {
    const r = camp.relogio;
    const per = RPG.relogio.periodo(r.min);
    const mais = (min, rot, dica) => h('button', { type: 'button', class: 'btn pequeno', title: dica, onClick: () => RPG.relogio.avancar(camp, min) }, rot);
    els.relogio.dataset.noite = per.nome === 'Noite' ? '1' : '';
    if (RPG.mapaHora) RPG.mapaHora();
    els.relogio.replaceChildren(
      h('span', { class: 'rel-hora' }, per.icone + ' ' + RPG.relogio.texto(r)),
      h('small', { class: 'rel-per' }, per.nome),
      mais(15, '+15min', 'Avançar 15 minutos'),
      mais(60, '+1h', 'Avançar 1 hora'),
      mais(480, '+8h', 'Descanso longo: avançar 8 horas')
    );
  }

  function renderRail() {
    const mini = !!RPG.ajustes.prefs().mini;
    const botao = (m) =>
      h(
        'button',
        {
          type: 'button',
          class: 'rail-item' + (ui.view === m.id ? ' ativo' : ''),
          'data-area': m.id,
          title: mini ? m.rot : null,
          'aria-current': ui.view === m.id ? 'page' : null,
          onClick: () => irPara(m.id),
        },
        h('span', { class: 'rail-ic' }, svg(m.id)),
        h('span', { class: 'rail-rot' }, m.rot)
      );
    const itens = [];
    let ultimo = '';
    for (const m of MENU.filter((x) => !RPG.ajustes.oculta(x.id))) {
      if (m.grupo !== ultimo) {
        ultimo = m.grupo;
        itens.push(h('div', { class: 'rail-grupo', role: 'presentation' }, h('span', {}, m.grupo)));
      }
      itens.push(botao(m));
    }
    itens.push(
      h('button', { type: 'button', class: 'rail-recolher', title: mini ? 'Mostrar os nomes' : 'Recolher o menu', 'aria-label': mini ? 'Expandir o menu lateral' : 'Recolher o menu lateral', onClick: () => (RPG.ajustes.alternarMini(), renderRail()) }, mini ? '»' : '«')
    );
    const raiz = document.getElementById('app');
    if (raiz) raiz.dataset.area = ui.view;
    els.rail.classList.toggle('mini', mini);
    els.rail.replaceChildren(...itens);
  }

  RPG.app = { salvar: () => salvar(), mudou: () => mudou(), trocarCampanha: (id) => trocarCampanha(id), janelaCampanhas: () => janelaCampanhas(), abrirAcampamento: () => abrirAcampamento() };
  // O acampamento não está no menu: só se chega nele por "Montar acampamento" (não é lembrado ao reabrir o jogo)
  let acampado = false;
  function abrirAcampamento() {
    acampado = true;
    ui.view = 'acampamento';
    ui.edit = false;
    renderRail();
    renderMain();
  }
  RPG.irPara = (v) => irPara(v);
  RPG.viewAtual = () => ui.view;
  function irPara(view) {
    acampado = false;
    ui.view = view;
    RPG.ajustes.lembrar(view);
    ui.edit = false;
    renderRail();
    renderMain();
    // o som toca só depois que a tela nova foi desenhada, para som e imagem chegarem juntos
    if (RPG.som) requestAnimationFrame(() => requestAnimationFrame(() => RPG.som.tocar('pagina')));
    if (RPG.transicao) RPG.transicao();
  }

  RPG.ativarMembro = (id) => {
    if (camp.ativo === id) return;
    camp.ativo = id;
    ui.edit = false;
    if (ui.view !== 'ficha') ui.view = 'ficha';
    renderMain();
  };
  RPG.adicionarMembro = () => adicionarMembro();
  function adicionarMembro() {
    if (camp.grupo.length >= M.MAX_GRUPO) return RPG.toast('O grupo já tem 4 membros.');
    const novo = (f) => {
      camp.grupo.push(f);
      camp.ativo = f.id;
      ui.view = 'ficha';
      ui.edit = false;
      mudou();
      renderRail();
      renderMain();
    };
    const opcao = (t, d, fn) =>
      h(
        'button',
        {
          type: 'button',
          class: 'tipo',
          onClick: () => {
            document.querySelector('.modal-fundo')?.remove();
            fn();
          },
        },
        h('strong', {}, t),
        h('span', {}, d)
      );
    RPG.modal({
      titulo: 'Novo personagem',
      corpo: h(
        'div',
        { class: 'tipos' },
        opcao('Ficha em branco', 'Cria a ficha e já abre a janela "Escolha sua raça". Quando você terminar de escolher, a ficha está pronta.', () => {
          const f = M.fichaEmBranco();
          RPG.pendenteRaca = f.id;
          novo(f);
        }),
        opcao('Importar de arquivo…', 'Abre um arquivo .json exportado deste programa.', async () => {
          const f = await RPG.store.importarFicha();
          if (!f) return;
          if (f.__erro) return RPG.toast('Não consegui ler esse arquivo.');
          novo(M.normalizarFicha(f));
        })
      ),
      botoes: [{ texto: 'Cancelar' }],
    });
  }

  // ---------- telas ----------
  // as fichas do grupo acompanham a Wiki sozinhas (valores de armas, habilidades, itens…) ao abrir cada tela
  function sincronizarGrupo() {
    if (!['ficha', 'batalha'].includes(ui.view)) return;
    let mexeu = false;
    for (const f of camp.grupo || []) {
      try { if (M.atualizarFicha(f).length) mexeu = true; } catch (e) { /* segue sem atualizar */ }
    }
    if (mexeu) mudou();
  }
  function renderMain() {
    document.body.dataset.view = ui.view;
    sincronizarGrupo();
    els.main.scrollTop = 0;
    els.main.replaceChildren();
    if (ui.view === 'ficha') return renderFicha();
    if (ui.view === 'wikis') return RPG.wiki.render(els.main, { estado: ui.wiki, mudou });
    if (ui.view === 'oraculo') return RPG.oraculo.render(els.main, camp, { mudou });
    if (ui.view === 'oficios') return RPG.oficios.render(els.main, camp, { mudou });
    if (ui.view === 'masmorra') return RPG.masmorra.render(els.main, camp, { mudou });
    if (ui.view === 'acampamento') {
      if (acampado) return RPG.acampamento.render(els.main, camp, { mudou });
      ui.view = 'ficha';
      return renderFicha();
    }
    if (ui.view === 'anotacoes') return RPG.anotacoes.render(els.main, camp, { mudou });
    if (ui.view === 'batalha') return RPG.batalha.render(els.main, camp, { mudou });
    if (ui.view === 'eventos') return RPG.eventosUI.render(els.main, camp, { mudou });
    if (ui.view === 'agenda') return RPG.agenda.render(els.main, camp, { mudou });
    if (ui.view === 'diario') return RPG.diario.render(els.main, camp, { mudou });
    if (ui.view === 'mapa') return RPG.mapa.render(els.main, camp, { mudou });
  }

  function renderFicha() {
    const f = ativa();
    if (!f) {
      els.main.append(
        h(
          'div',
          { class: 'vazio-grande' },
          h('h2', {}, 'Nenhum personagem no grupo'),
          h('p', {}, 'Adicione o primeiro membro para começar.'),
          h('button', { type: 'button', class: 'btn primario', onClick: adicionarMembro }, '+ Adicionar membro')
        )
      );
      return;
    }
    RPG.ficha.render(els.main, f, {
      edit: ui.edit,
      mudou,
      onEditar: () => {
        ui.edit = !ui.edit;
        const y = els.main.scrollTop;
        renderFicha();
        els.main.scrollTop = y;
      },
      onExportar: async () => {
        if (await RPG.store.exportarFicha(f)) RPG.toast('Ficha exportada.');
      },
      onImportar: async () => {
        const novo = await RPG.store.importarFicha();
        if (!novo) return;
        if (novo.__erro) return RPG.toast('Não consegui ler esse arquivo.');
        if (!(await RPG.confirmar(`Substituir a ficha de "${f.nome}" pela ficha importada?`, 'Substituir'))) return;
        const n = M.normalizarFicha(novo);
        n.id = f.id;
        camp.grupo[camp.grupo.indexOf(f)] = n;
        ui.edit = false;
        mudou();
        renderMain();
      },
      onRemover: async () => {
        if (!(await RPG.confirmar(`Remover "${f.nome}" do grupo? Exporte a ficha antes se quiser guardá-la.`, 'Remover'))) return;
        const i = camp.grupo.indexOf(f);
        camp.grupo.splice(i, 1);
        camp.ativo = camp.grupo[Math.min(i, camp.grupo.length - 1)]?.id || null;
        ui.edit = false;
        mudou();
        renderMain();
      },
    });
  }

  function renderPlaceholder(titulo, sub, planejado, porMembro) {
    els.main.append(
      h(
        'div',
        { class: 'placeholder' },
        h('h2', {}, titulo),
        h('p', { class: 'sub' }, sub),
        h('span', { class: 'selo' }, 'Em construção'),
        h('ul', {}, planejado.map((p) => h('li', {}, p))),
        porMembro
          ? h(
              'div',
              { class: 'inv-previa' },
              Array.from({ length: M.MAX_GRUPO }, (_, i) => {
                const f = camp.grupo[i];
                return h(
                  'div',
                  { class: 'inv-col' + (f ? '' : ' vaga') },
                  h('strong', {}, f ? f.nome : 'Vaga livre'),
                  h('div', { class: 'inv-slots' }, Array.from({ length: 12 }, () => h('i', {})))
                );
              })
            )
          : null
      )
    );
  }

  // ---------- backups ----------
  function dataBonita(ms) {
    return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  }
  async function janelaBackups(aviso) {
    const lista = await RPG.store.listarBackups();
    const corpo = h('div', { class: 'bkp' });
    if (aviso)
      corpo.append(
        h('p', { class: 'bkp-aviso' }, '⚠ Não consegui abrir o arquivo da campanha (' + aviso + '). Nada foi apagado. Escolha um backup para restaurar ou comece uma campanha nova.')
      );
    else corpo.append(h('p', { class: 'dica' }, 'O programa guarda sozinho cópias datadas (as 10 mais recentes e a última de cada um dos 14 dias mais recentes). Restaurar substitui a campanha atual.'));
    if (!lista.length) corpo.append(h('p', { class: 'dica' }, 'Ainda não há backups.'));
    let fechar;
    for (const b of lista) {
      corpo.append(
        h(
          'div',
          { class: 'bkp-linha' },
          h('span', {}, dataBonita(b.data)),
          h('small', {}, Math.max(1, Math.round(b.tamanho / 1024)) + ' KB'),
          h(
            'button',
            {
              type: 'button',
              class: 'btn pequeno',
              onClick: async () => {
                const dados = await RPG.store.lerBackup(b.nome);
                if (!dados) return RPG.toast('Esse backup não pôde ser lido.');
                if (!aviso && !(await RPG.confirmar('Restaurar o backup de ' + dataBonita(b.data) + '? A campanha atual será substituída.'))) return;
                bloqueado = false;
                camp = M.normalizarCampanha(dados);
                camp.grupo.forEach((f) => RPG.blocos.recalcularVida(f));
                ui.view = 'ficha';
                montar();
                mudou();
                if (fechar) fechar();
                RPG.toast('Backup restaurado.');
              },
            },
            'Restaurar'
          )
        )
      );
    }
    fechar = RPG.modal({
      titulo: 'Backups da campanha',
      corpo,
      botoes: aviso
        ? [
            {
              texto: 'Começar campanha nova',
              tipo: 'perigo',
              onClick: () => {
                bloqueado = false;
                mudou();
              },
            },
          ]
        : [{ texto: 'Fechar' }],
    });
  }

  // ---------- campanhas ----------
  async function trocarCampanha(id) {
    clearTimeout(timer);
    if (pendente && !bloqueado) await salvar();
    await RPG.store.definirAtual(id);
    RPG.store.id = id;
    ui.view = 'ficha';
    ui.edit = false;
    ui.wiki = { sec: null, cat: null, edit: null };
    const erro = await carregarCamp();
    montar();
    if (erro) janelaBackups(erro);
    // imagens antigas grandes demais: separa original em alta + versão de exibição (uma vez só; depois não faz nada)
    else RPG.migrarImagens(camp).then((n) => { if (n) mudou(); }).catch(() => {});
  }
  async function janelaCampanhas() {
    if (!bloqueado) await RPG.store.salvar(camp); // garante que a atual apareça na lista
    const lista = (await RPG.store.listarCampanhas()).filter((c) => !RPG.jogo.ehPartida(c.id));
    let fechar = () => {};
    const campo = (rot, el) => h('label', { class: 'we-linha esp-campo' }, h('span', { class: 'esp-rot' }, rot), el);
    const m = camp.config.moeda;
    const moeda = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Esta campanha: moeda'),
      h(
        'div',
        { class: 'we-linha-par' },
        campo('Nome da moeda', h('input', { type: 'text', value: m.nome, maxlength: 20, onInput: (e) => ((m.nome = e.target.value.trim() || 'Ouro'), mudou()) })),
        campo('Símbolo', h('input', { type: 'text', value: m.simbolo, maxlength: 4, onInput: (e) => ((m.simbolo = e.target.value.trim() || '🪙'), mudou()) }))
      ),
      h('p', { class: 'dica' }, 'Aparece na Ficha, na negociação, nas missões, no butim e no Diário.')
    );
    // ----- raças/origem, vocabulário e terrenos desta campanha -----
    const cf = camp.config;
    const ent = (obj, chave, pad, n) => h('input', { type: 'text', value: obj[chave], maxlength: n || 24, onInput: (e) => ((obj[chave] = e.target.value.trim() || pad), M.sincronizarConfig(camp), mudou()) });
    const origemSec = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Esta campanha: raças / origem'),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: cf.origem.ativo, onChange: (e) => ((cf.origem.ativo = e.target.checked), mudou()) }), ' Usar raças (ou origens) nesta campanha'),
      h('div', { class: 'we-linha-par' }, campo('Nome (singular)', ent(cf.origem, 'nome', 'Raça')), campo('Nome (plural)', ent(cf.origem, 'plural', 'Raças'))),
      h('p', { class: 'dica' }, 'Desligado: some da Ficha e da Wiki. Ex.: no cyberpunk pode virar "Origem" (corporativo, nômade…).')
    );
    const vocabSec = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Esta campanha: vocabulário'),
      [['lugar', 'Lugar'], ['bairro', 'Zona'], ['ponto', 'Ponto']].map(([k, rot]) =>
        h('div', { class: 'we-linha-par' }, campo(rot + ' (singular)', ent(cf.vocab[k], 's', cf.vocab[k].s)), campo(rot + ' (plural)', ent(cf.vocab[k], 'p', cf.vocab[k].p)))
      ),
      h('p', { class: 'dica' }, 'Troca as palavras que o programa mostra (ex.: Vila → Distrito, Bairro → Setor). Os nomes das suas categorias na Wiki você renomeia lá.')
    );
    const terrSec = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Esta campanha: terrenos do Mapa'),
      Object.entries(cf.terrenos).map(([id, t]) =>
        h(
          'div',
          { class: 'we-linha-par' },
          campo('Nome', h('input', { type: 'text', value: t.nome, maxlength: 24, onInput: (e) => ((t.nome = e.target.value.trim() || id), mudou()) })),
          campo('Horas para entrar', h('input', { type: 'number', min: 0, max: 24, step: 0.5, value: t.horas, onInput: (e) => ((t.horas = Math.max(0, Math.min(24, Number(e.target.value) || 0))), mudou()) }))
        )
      ),
      h('p', { class: 'dica' }, 'O tempo que o grupo gasta ao entrar em cada tipo de hexágono.')
    );
    // ----- salvar / carregar a campanha inteira num arquivo -----
    const arquivoSec = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Salvar e carregar a campanha inteira'),
      h(
        'div',
        { class: 'we-linha-par' },
        h(
          'button',
          {
            type: 'button', class: 'btn',
            onClick: async () => {
              if (bloqueado) return RPG.toast('Resolva o aviso de backup antes de exportar.');
              const d = new Date();
              const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
              const ok = await RPG.store.exportarFicha({ tipo: 'rpgsolo-campanha', exportadoEm: d.toISOString(), campanha: camp }, { nome: (camp.nome || 'campanha') + ' ' + dia, sufixo: 'campanha', titulo: 'Exportar campanha' });
              if (ok) RPG.toast('Campanha exportada.');
            },
          },
          '⬇ Exportar esta campanha'
        ),
        h(
          'button',
          {
            type: 'button', class: 'btn',
            onClick: async () => {
              const lido = await RPG.store.importarFicha({ titulo: 'Importar campanha', sufixo: 'campanha' });
              if (!lido) return;
              if (lido.__erro || lido.tipo !== 'rpgsolo-campanha' || !lido.campanha || !Array.isArray(lido.campanha.grupo)) return RPG.toast('Esse arquivo não é uma campanha exportada pelo programa.');
              const n = M.normalizarCampanha(lido.campanha); // atualiza campanhas de versões antigas
              const nomes = new Set(lista.map((c) => c.nome));
              let nome = String(n.nome || 'Campanha importada');
              if (nomes.has(nome)) nome += ' (importada)';
              n.nome = nome;
              const id = 'c' + Date.now().toString(36);
              await RPG.store.salvarEm(id, n); // sempre como campanha nova: nada do que você já tem é sobrescrito
              fechar();
              await trocarCampanha(id);
              RPG.toast(`Campanha "${nome}" importada.`);
            },
          },
          '⬆ Importar campanha'
        )
      ),
      h('p', { class: 'dica' }, 'O arquivo leva tudo: fichas, Wiki, Mapa, Diário, Missões e configurações. Importar cria uma campanha nova ao lado das suas, sem sobrescrever nenhuma. Serve para guardar versões ("antes do capítulo 2"), levar para outro computador ou compartilhar.')
    );
    const nomeSec = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Nome desta campanha'),
      h('input', {
        type: 'text', maxlength: 60, value: camp.nome,
        onInput: (e) => {
          camp.nome = e.target.value.trim() || 'Minha campanha';
          const topo = document.querySelector('.camp-nome');
          if (topo) topo.value = camp.nome;
          mudou();
        },
      }),
      h('p', { class: 'dica' }, 'Também dá para renomear direto no nome que aparece no topo da janela.')
    );
    const linhas = lista.map((c) => {
      const atual = c.id === RPG.store.id;
      return h(
        'div',
        { class: 'bkp-linha' + (atual ? ' camp-atual' : '') },
        h('span', {}, h('strong', {}, atual ? camp.nome : c.nome), c.tema && M.TEMAS[c.tema] ? h('small', {}, ' · ' + M.TEMAS[c.tema].nome) : null, atual ? h('small', {}, ' · aberta') : null),
        atual
          ? null
          : h('button', { type: 'button', class: 'btn pequeno primario', onClick: () => (fechar(), trocarCampanha(c.id)) }, 'Abrir'),
        atual
          ? null
          : h(
              'button',
              {
                type: 'button', class: 'btn pequeno',
                onClick: async () => {
                  if (!(await RPG.confirmar(`Excluir a campanha "${c.nome}"? No programa, o arquivo vai para a pasta "lixeira" dentro de Documentos/RPG Solo.`, 'Excluir'))) return;
                  await RPG.store.excluirCampanha(c.id);
                  fechar();
                  janelaCampanhas();
                },
              },
              'Excluir'
            )
      );
    });
    const nome = h('input', { type: 'text', placeholder: 'ex.: Neon Cinzas', maxlength: 60 });
    const tema = h('select', { class: 'sel' }, Object.entries(M.TEMAS).map(([id, t]) => h('option', { value: id }, t.nome)));
    const nova = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Nova campanha'),
      h('div', { class: 'we-linha-par' }, campo('Nome', nome), campo('Tema', tema)),
      h(
        'button',
        {
          type: 'button', class: 'btn primario',
          onClick: async () => {
            const id = 'c' + Date.now().toString(36);
            const n = M.novaCampanhaTema(tema.value);
            n.nome = nome.value.trim() || M.TEMAS[tema.value].nome;
            await RPG.store.salvarEm(id, n);
            fechar();
            await trocarCampanha(id);
            RPG.toast('Campanha criada.');
          },
        },
        'Criar e abrir'
      )
    );
    const relogioSec = h(
      'div',
      { class: 'camp-sec' },
      h('h4', { class: 'sub-titulo' }, 'Esta campanha: relógio na batalha'),
      campo('Minutos por rodada (0 a 10)', h('input', { type: 'number', min: 0, max: 10, value: cf.minRodada == null ? 1 : cf.minRodada, onInput: (e) => ((cf.minRodada = Math.max(0, Math.min(10, Math.round(Number(e.target.value) || 0)))), mudou()) })),
      h('p', { class: 'dica' }, 'Cada rodada concluída avança o relógio da campanha nesse tanto. 0 = a batalha não mexe no relógio.')
    );
    fechar = RPG.modal({
      titulo: 'Campanhas',
      corpo: h('div', { class: 'campanhas' }, nomeSec, arquivoSec, moeda, relogioSec, origemSec, vocabSec, terrSec, h('h4', { class: 'sub-titulo' }, 'Suas campanhas'), h('div', { class: 'bkp' }, linhas), nova),
      botoes: [{ texto: 'Fechar' }],
      aoFechar: () => renderMain(),
    });
  }

  // ---------- início ----------
  async function carregarCamp() {
    const lido = await RPG.store.carregar();
    const erro = lido && lido.__erro;
    camp = M.normalizarCampanha(erro ? null : lido);
    camp.grupo.forEach((f) => RPG.blocos.recalcularVida(f));
    bloqueado = !!erro;
    { const u = RPG.ajustes.prefs().ultima; if (u && MENU.some((m) => m.id === u) && !RPG.ajustes.oculta(u)) ui.view = u; }
    return erro;
  }
  async function iniciar() {
    try { if (window.api && window.api.versao) RPG.versao = await window.api.versao(); } catch (e) { /* sem versão no topo */ }
    RPG.aplicarTemaGlobal();
    RPG.ajustes.aplicar();
    RPG.ajustes.iniciarAtalhos(() => MENU.filter((m) => !RPG.ajustes.oculta(m.id)), irPara);
    RPG.iniciarAfinador();
    await RPG.fauna.carregar();
    RPG.store.id = await RPG.store.obterAtual();
    const erro = await carregarCamp();
    montar();
    if (erro) janelaBackups(erro);
    // imagens antigas grandes demais: separa original em alta + versão de exibição (uma vez só; depois não faz nada)
    else {
      RPG.menu.abrir();
      RPG.migrarImagens(camp).then((n) => { if (n) mudou(); }).catch(() => {});
    }
  }
  iniciar();
})();
