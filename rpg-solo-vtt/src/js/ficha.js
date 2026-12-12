// Desenha a ficha de um personagem a partir da lista de blocos.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, autosize, norm } = RPG;

  let telaFicha = 'ficha'; // 1.78: 'ficha' | 'inventario' | 'origem' (telas próprias, abertas pela barra de runas)
  function render(container, ficha, o) {
    container.replaceChildren();
    const derivados = [];
    const atualizarResumo = () => vivos.forEach((f) => f());
    const vivos = []; // pequenos atualizadores (ex.: termômetro do Inventário)

    const ctx = {
      ficha,
      edit: !!o.edit,
      mudou: () => (o.mudou(), atualizarResumo()),
      registrar: (fn) => {
        fn();
        derivados.push(fn);
      },
      atualizar: () => derivados.forEach((fn) => fn()),
      refazer: () => {
        const y = container.scrollTop;
        render(container, ficha, o);
        container.scrollTop = y;
      },
      mover: (b, d) => {
        const i = ficha.blocos.indexOf(b);
        const j = i + d;
        if (j < 0 || j >= ficha.blocos.length) return;
        ficha.blocos.splice(i, 1);
        ficha.blocos.splice(j, 0, b);
        o.mudou();
        ctx.refazer();
      },
      remover: async (b) => {
        if (await RPG.confirmar(`Remover o bloco "${b.titulo}" desta ficha?`, 'Remover')) {
          ficha.blocos.splice(ficha.blocos.indexOf(b), 1);
          o.mudou();
          ctx.refazer();
        }
      },
    };

    // ----- raça: escolher / trocar / tirar -----
    const sinal = (n) => (n > 0 ? '+' : '−') + Math.abs(n);

    async function tirarRaca() {
      const titulos = ficha.blocos.filter((b) => b.deRaca).map((b) => b.titulo);
      const temPontos = (ficha.bonus || []).some((x) => x.ref === 'raca');
      const lista = [...titulos, temPontos ? 'os bônus da raça' : null].filter(Boolean);
      const msg = lista.length
        ? `Tirar a raça ${ficha.raca}? Tudo que ela trouxe sai da ficha: ${lista.join(', ')}.`
        : `Tirar a raça ${ficha.raca}?`;
      if (!(await RPG.confirmar(msg, 'Tirar raça'))) return;
      RPG.modelo.removerRaca(ficha);
      o.mudou();
      ctx.refazer();
    }

    async function escolherRaca() {
      const e = await RPG.criacao.escolherRaca(ficha.raca);
      if (!e || (ficha.raca && ficha.raca === e.nome)) return;
      // etapas da criação: montadas por você na página da raça (Wikis > Raças); sem personalização vale a ordem padrão
      const especs = RPG.modelo.especsDaRaca(e);
      const ps = RPG.criacao.passos(e, especs);
      const r0 = await RPG.criacao.assistente(e, ps, { nome: /^nome do personagem/i.test(ficha.nome || '') ? '' : ficha.nome });
      if (!r0) return RPG.toast('Raça não escolhida.');
      const escolhas = r0.escolhas;
      const prof = r0.prof;
      if (!RPG.wiki.temProfissoes() && RPG.criacao.efetivas(e, especs).some((x) => (x.fonte || {}).tipo === 'profissao')) RPG.toast('Ainda não há Profissões na Wiki: cadastre algumas em Wikis > Profissões.');
      if (ficha.raca) {
        const antes = ficha.raca;
        if (!(await RPG.confirmar(`Trocar a raça ${antes} por ${e.nome}? Tudo que a raça ${antes} trouxe sai da ficha.`, 'Trocar'))) return;
        RPG.modelo.removerRaca(ficha);
      }
      const r = RPG.modelo.aplicarRaca(ficha, { ...e, blocos: especs }, escolhas);
      ficha.raca = e.nome;
      if (r0.nome) ficha.nome = r0.nome;
      if (r0.imagem) RPG.aplicarImagem(ficha, r0.imagem);
      else if (e.imagem && !ficha.imagem) RPG.aplicarImagem(ficha, { imagem: e.imagem, orig: e.imagemOrig }); // sem imagem própria: usa a da raça (dá para trocar depois)
      const semLugar = RPG.criacao.aplicarExtras(ficha, r0.extras);
      if (semLugar.length) RPG.toast(`Sem lugar na ficha para: ${semLugar.join(', ')}.`);
      if (prof) (ficha.profissao = prof.nome), (ficha.profissaoId = prof.id);
      o.mudou();
      ctx.refazer();
      if (r.faltam.length) RPG.toast(`Bônus sem destino na ficha: ${r.faltam.join(', ')}.`);
    }

    async function trocarProfissao() {
      if (!RPG.wiki.temProfissoes()) return RPG.toast('Ainda não há Profissões na Wiki: cadastre algumas em Wikis > Profissões.');
      const prof = await RPG.wiki.escolher({ titulo: 'Escolher Profissão', tipoSecao: 'profissoes' });
      if (!prof) return;
      ficha.profissao = prof.nome;
      ficha.profissaoId = prof.id;
      o.mudou();
      ctx.refazer();
    }

    const partes = RPG.blocos.renderizarGradeAbas(ficha, ctx);
    // ----- cabeçalho -----
    const arquivo = h('input', {
      type: 'file',
      accept: 'image/*',
      class: 'oculto',
      onChange: async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          RPG.aplicarImagem(ficha, await RPG.importarImagem(f));
          o.mudou();
          ctx.refazer();
        } catch (err) {
          RPG.toast('Não consegui ler essa imagem.');
        }
      },
    });
    const fazRetrato = (grande) => h(
      'button',
      { type: 'button', class: 'retrato' + (grande ? ' retrato-grande' : ''), title: 'Trocar imagem do personagem', onClick: () => arquivo.click() },
      ficha.imagem
        ? h('img', { src: ficha.imagem, alt: '' })
        : h('span', {}, (ficha.nome || '?').trim().charAt(0).toUpperCase() || '?'),
      ...(ficha.imagem ? RPG.fxCamadas(ficha.imagemFx) : [])
    );

    async function ajustarImagemFicha() {
      const r = await RPG.ajustarImagem(ficha.imagemOrig || ficha.imagem, { aspecto: '1:1', titulo: 'Editar imagem do personagem', objeto: true, fx: ficha.imagemFx });
      if (!r) return;
      if (!ficha.imagemOrig) ficha.imagemOrig = ficha.imagem;
      ficha.imagem = r.img;
      if (r.fx.length) ficha.imagemFx = r.fx; else delete ficha.imagemFx;
      o.mudou();
      ctx.refazer();
    }

    // 1.87 — imagem sem fundo para o holograma do mapa
    function editarHolograma() {
      const arq = h('input', { type: 'file', accept: 'image/png,image/webp', class: 'oculto', onChange: async (e) => {
        const a = e.target.files[0];
        if (!a) return;
        try { ficha.imagemHolo = await RPG.importarHolograma(a); ficha.holo = ficha.holo || { e: 1, y: 0 }; o.mudou(); atualizar(); } catch (err) { RPG.toast('Não consegui ler essa imagem.'); }
      } });
      const prev = h('div', { class: 'holo-prev' });
      const sl = (rot, min, max, step, get, set, fmt) => {
        const v = h('output', {}, fmt(get()));
        const inp = h('input', { type: 'range', min, max, step, value: get(), onInput: (e) => { set(Number(e.target.value)); v.textContent = fmt(get()); o.mudou(); } });
        return h('label', { class: 'holo-sl' }, h('span', {}, rot), inp, v);
      };
      const ctl = h('div', { class: 'holo-ctl' });
      function atualizar() {
        prev.replaceChildren(ficha.imagemHolo ? h('img', { src: ficha.imagemHolo, alt: '' }) : h('p', { class: 'dica' }, 'Nenhuma imagem de holograma. Sem ela, o mapa usa a imagem normal do personagem.'));
        ctl.replaceChildren(
          h('button', { type: 'button', class: 'btn', onClick: () => arq.click() }, ficha.imagemHolo ? 'Trocar imagem' : 'Escolher imagem (PNG/WebP sem fundo)'),
          ficha.imagemHolo ? h('button', { type: 'button', class: 'btn perigo', onClick: () => { delete ficha.imagemHolo; delete ficha.holo; o.mudou(); atualizar(); } }, 'Remover') : null,
          ficha.imagemHolo ? sl('Tamanho', 50, 200, 5, () => Math.round(ficha.holo.e * 100), (v) => (ficha.holo.e = v / 100), (v) => v + '%') : null,
          ficha.imagemHolo ? sl('Altura', -40, 40, 1, () => ficha.holo.y, (v) => (ficha.holo.y = v), (v) => (v > 0 ? '+' : '') + v) : null);
      }
      atualizar();
      RPG.modal({ titulo: 'Holograma no mapa', corpo: h('div', { class: 'holo-edit' }, h('p', { class: 'dica' }, 'Use uma imagem do personagem de corpo inteiro, com o fundo transparente. Ela aparece no mapa saindo da base do hexágono, com brilho na cor da ficha.'), prev, ctl, arq), botoes: [{ texto: 'Fechar', tipo: 'primario' }], aoFechar: () => ctx.refazer() });
    }

    // ----- Configurações da ficha (nome, descrição, atualizar, cor, exportar…) -----
    function abrirConfig() {
      const nome = h('input', { type: 'text', class: 'ficha-nome', value: ficha.nome, 'aria-label': 'Nome do personagem', onInput: (e) => ((ficha.nome = e.target.value), o.mudou()) });
      const desc = h('textarea', { class: 'ficha-desc', rows: 4, placeholder: 'Descrição / história curta do personagem…', onInput: (e) => ((ficha.descricao = e.target.value), o.mudou()) });
      desc.value = /^Coloque aqui uma breve hist/.test(ficha.descricao || '') ? '' : ficha.descricao || '';
      let fecha = null;
      const item = (txt, tip, fn, cls) => h('button', { type: 'button', class: 'btn cfg-item' + (cls ? ' ' + cls : ''), title: tip, onClick: () => { fecha(); fn(); } }, txt);
      const corpo = h('div', { class: 'cfg-ficha' },
        h('label', { class: 'cfg-campo' }, h('span', { class: 'rotulo' }, 'Nome'), nome),
        h('label', { class: 'cfg-campo' }, h('span', { class: 'rotulo' }, 'Descrição'), desc),
        h('div', { class: 'cfg-lista' },
          item('⟳ Atualizar ficha', 'Puxa da Wiki as mudanças (valores, bônus, imagens, nomes) para esta ficha', () => {
            const msgs = RPG.modelo.atualizarFicha(ficha);
            if (!msgs.length) return RPG.toast('A ficha já está igual à Wiki.');
            o.mudou();
            ctx.refazer();
            RPG.notificar(`Ficha atualizada (${msgs.length})`, msgs);
          }),
          item('🎨 Cor da ficha', 'Escolher a cor de destaque e o tom dos quadros só deste personagem', async () => {
            const raiz = document.querySelector('.ficha');
            const antes = raiz ? raiz.style.cssText : '';
            const r = await RPG.editarCorFicha(ficha, (c) => { if (raiz) raiz.style.cssText = RPG.corFichaVars({ cor: c }); });
            if (!r) { if (raiz) raiz.style.cssText = antes; return; }
            if (r.a || r.t) ficha.cor = r; else delete ficha.cor;
            o.mudou();
            ctx.refazer();
          }),
          item('Exportar ficha', 'Salvar esta ficha num arquivo', () => o.onExportar()),
          item('Importar ficha', 'Substituir esta ficha por uma de arquivo', () => o.onImportar()),
          item('Remover do grupo', 'Tira este personagem do grupo', () => o.onRemover(), 'perigo')));
      fecha = RPG.modal({ titulo: 'Configurações da ficha', corpo, botoes: [{ texto: 'Fechar', tipo: 'primario' }], aoFechar: () => ctx.refazer() });
    }

    // ----- barra horizontal (runas gravadas): Inventário, Origem, Profissão, Configurações -----
    const termoEnche = h('span', { class: 'termo-enche' });
    const termoTxt = h('small', { class: 'termo-txt' });
    const botaoInv = h('button', { type: 'button', class: 'br-botao br-termo' + (telaFicha === 'inventario' ? ' ativa' : ''), 'aria-pressed': String(telaFicha === 'inventario'), onClick: () => ir(telaFicha === 'inventario' ? 'ficha' : 'inventario') }, termoEnche, '🎒 Inventário', termoTxt);
    vivos.push(() => {
      const c = RPG.blocos.infoCarga(ficha);
      termoEnche.style.width = c.pct + '%';
      botaoInv.classList.toggle('quase', c.quase);
      botaoInv.classList.toggle('cheio', c.cheio);
      termoTxt.textContent = c.max == null ? RPG.blocos.fmtPeso(c.total) : RPG.blocos.fmtPeso(c.total) + '/' + RPG.blocos.fmtPeso(c.max);
      botaoInv.title = c.dica;
    });
    vivos.forEach((f) => f());
    function ir(tela) { telaFicha = tela; ctx.refazer(); }
    const temOrigem = !!(RPG.origem && RPG.origem().ativo);
    const botaoOrigem = temOrigem ? h('button', { type: 'button', class: 'br-botao' + (telaFicha === 'origem' ? ' ativa' : ''), 'aria-pressed': String(telaFicha === 'origem'), title: ficha.raca ? 'Origem: ' + ficha.raca : 'Escolher a origem', onClick: () => ir(telaFicha === 'origem' ? 'ficha' : 'origem') }, '🧬 Origem', ficha.raca ? h('small', {}, ficha.raca) : null) : null;
    const botaoProf = h('button', { type: 'button', class: 'br-botao', title: ficha.profissao ? 'Trocar a profissão' : 'Escolher a profissão', onClick: () => trocarProfissao() }, '💼 Profissão', ficha.profissao ? h('small', {}, ficha.profissao) : null);
    const botaoCfg = h('button', { type: 'button', class: 'br-botao', title: 'Nome, descrição, atualizar ficha, cor, exportar…', onClick: () => abrirConfig() }, '⚙️ Configurações da ficha');
    const barraRunas = h('nav', { class: 'barra-runas', 'aria-label': 'Atalhos da ficha' },
      h('div', { class: 'br-botoes' }, botaoInv, botaoOrigem, botaoProf, botaoCfg),
      h('div', { class: 'br-dados' },
        h('div', { class: 'id-placa id-ouro' }, h('div', { class: 'id-txt' }, h('span', { class: 'rotulo' }, RPG.moeda().nome), RPG.diario.ouroChip(ficha, () => ctx.mudou()))),
        (ficha.mg || Object.keys(ficha.guildas || {}).length) ? h('div', { class: 'id-placa id-ouro', title: Object.keys(ficha.guildas || {}).map((id) => { const g = RPG.wiki.achaEntrada(id); if (!g) return ''; const p = RPG.guildaPatente(g, ficha); return g.nome + ': ' + p.atual.nome + (p.prox ? ' (faltam ' + p.falta + ' M.G. ganhas para ' + p.prox.nome + ')' : ' (patente máxima)'); }).filter(Boolean).join('\n') || 'Moedas da Guilda' }, h('div', { class: 'id-txt' }, h('span', { class: 'rotulo' }, 'M.G.'), RPG.diario.ouroChip(ficha, () => ctx.mudou(), 'mg'))) : null,
        RPG.blocos.chipIniciativa(ctx)));

    // ----- pilha de personagens (coluna da imagem) -----
    const camp = RPG.getCamp ? RPG.getCamp() : null;
    const grupo = (camp && camp.grupo) || [];
    // 1.88 — a pilha vira um monte de cartas: as de trás mostram uma faixa da arte; a da frente é a carta inteira, com nome na placa
    // ícones das condições/efeitos do personagem (envenenado, queimando…), cada um com a dica do que faz
    const CONDS_UI = (RPG.blocos && RPG.blocos.CONDICOES) || {};
    const chipsCond = (f, max) => {
      const lista = (f.efeitos || []).filter((ef) => ef && ef.tipo);
      const c = h('span', { class: 'carta-conds' });
      lista.slice(0, max).forEach((ef) => {
        const ic = ef.visual && ef.visual.img ? h('img', { src: ef.visual.img, alt: '' }) : (CONDS_UI[ef.tipo] && CONDS_UI[ef.tipo].ic) || '✦';
        const r = ef.dur === 'rodadas' && ef.restam > 0 && ef.restam < 900 ? h('sup', {}, String(ef.restam)) : null;
        c.append(h('span', { class: 'carta-cond' + (ef.cond && CONDS_UI[ef.tipo] && CONDS_UI[ef.tipo].dot ? ' ruim' : ''), title: RPG.blocos.textoEfeito ? RPG.blocos.textoEfeito(ef) : ef.tipo }, ic, r));
      });
      if (lista.length > max) c.append(h('span', { class: 'carta-cond mais-c', title: lista.slice(max).map((ef) => ef.nome || ef.tipo).join(', ') }, '+' + (lista.length - max)));
      return c;
    };
    // efeito no card conforme a condição (brilho, bolhas, gotas, chamas…)
    const FX_DE = { Veneno: 'veneno', 'Veneno cumulativo': 'veneno', Sangramento: 'sangue', Queimadura: 'fogo', Paralisia: 'choque', Atordoamento: 'choque', Sono: 'sono', Lentidão: 'gelo', Confusão: 'confuso', Barreira: 'escudo', 'Armadura temporária': 'escudo', 'Escudo regenerante': 'escudo', 'Cura por rodada': 'cura', 'Aumento de dano': 'forca' };
    const camadaFx = (f) => {
      const set = [...new Set((f.efeitos || []).map((ef) => FX_DE[ef.tipo]).filter(Boolean))].slice(0, 3);
      return set.length ? h('span', { class: 'carta-fx' }, ...set.map((k) => h('span', { class: 'fx fx-' + k }))) : null;
    };
    const outros = grupo.filter((f) => f.id !== ficha.id);
    const vagas = (RPG.modelo && RPG.modelo.MAX_GRUPO) || 4;
    const cartasTras = outros.map((f) => h('button', {
      type: 'button', class: 'carta-tras', style: RPG.corFichaVars(f) || null,
      title: 'Trazer ' + (f.nome || 'este personagem') + ' para a frente', onClick: () => RPG.ativarMembro && RPG.ativarMembro(f.id),
    }, f.imagem ? h('img', { class: 'carta-arte', src: f.imagem, alt: '' }) : h('span', { class: 'carta-arte vazia' }, (f.nome || '?').trim().charAt(0).toUpperCase() || '?'),
    camadaFx(f),
    h('span', { class: 'carta-nome' }, h('strong', {}, f.nome || 'Sem nome'), h('small', {}, f.raca || '')), chipsCond(f, 4)));
    const cartaMais = grupo.length < vagas ? h('button', { type: 'button', class: 'carta-mais', title: 'Criar um novo personagem', onClick: () => RPG.adicionarMembro && RPG.adicionarMembro() }, '＋ Adicionar membro') : null;
    const sub = [ficha.raca, ficha.profissao].filter(Boolean).join(' · ');
    const retratoCarta = fazRetrato(true);
    const fxAtivo = camadaFx(ficha);
    if (fxAtivo) retratoCarta.append(fxAtivo);
    retratoCarta.append(h('span', { class: 'carta-placa' }, h('span', { class: 'carta-placa-nome' }, ficha.nome || 'Sem nome'), h('span', { class: 'carta-placa-raca' }, sub), chipsCond(ficha, 7)));
    const pilha = h('div', { class: 'pilha-membros' }, ...cartasTras,
      h('div', { class: 'bloco mesa pilha-quadro carta-ativa' },
        h('div', { class: 'retrato-caixa' }, retratoCarta,
          ficha.imagem ? h('button', { type: 'button', class: 'btn pequeno retrato-ajustar', title: 'Mover, dar zoom, girar, espelhar e pôr efeitos na imagem', onClick: () => ajustarImagemFicha() }, '🖼️ Ajustar imagem') : null,
          h('button', { type: 'button', class: 'btn pequeno retrato-ajustar retrato-holo', title: 'Imagem sem fundo para o holograma no mapa', onClick: () => editarHolograma() }, '✨ Holograma'))),
      cartaMais);
    // a imagem inteira cabe na tela: a caixa segue a proporção real da arte
    const imgEl = pilha.querySelector('.retrato-grande img');
    if (imgEl) {
      const ajusta = () => { if (imgEl.naturalWidth && imgEl.naturalHeight) pilha.querySelector('.retrato-grande').style.setProperty('--ar', imgEl.naturalWidth + ' / ' + imgEl.naturalHeight); };
      if (imgEl.complete) ajusta(); else imgEl.addEventListener('load', ajusta);
    }

    // ----- telas -----
    const coluna = (cls, ...els) => h('div', { class: 'ficha-grade pal-col ' + cls }, ...els.filter(Boolean));
    let miolo;
    if (telaFicha === 'inventario') {
      miolo = h('div', { class: 'ficha-tela tela-inv' }, h('div', { class: 'tela-topo' }, h('h2', {}, 'Inventário'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => ir('ficha') }, '← Voltar à ficha')), RPG.blocos.painelInventario(ficha, ctx));
    } else if (telaFicha === 'origem') {
      const r = ficha.raca && RPG.wiki.achaRaca ? RPG.wiki.achaRaca(ficha.raca) : null;
      miolo = h('div', { class: 'ficha-tela tela-origem' },
        h('div', { class: 'tela-topo' }, h('h2', {}, 'Origem'), h('button', { type: 'button', class: 'btn pequeno', onClick: () => ir('ficha') }, '← Voltar à ficha')),
        h('div', { class: 'origem-cab' },
          r && r.imagem ? h('img', { class: 'origem-img', src: r.imagem, alt: '' }) : null,
          h('div', { class: 'origem-txt' }, h('span', { class: 'rotulo' }, RPG.origem().nome), h('strong', { class: 'raca-valor' }, ficha.raca || 'Nenhuma')),
          h('div', { class: 'origem-acoes' },
            h('button', { type: 'button', class: 'btn', onClick: () => escolherRaca() }, ficha.raca ? '⇄ Trocar' : 'Escolher'),
            ficha.raca ? h('button', { type: 'button', class: 'btn perigo', onClick: () => tirarRaca() }, '✕ Tirar') : null)),
        ficha.marcasMorte > 0 ? h('p', { class: 'dica' }, 'Marca da Morte: ' + ficha.marcasMorte + '/3 (ao acumular 3, o personagem morre definitivamente).') : null,
        partes.origemEl || h('p', { class: 'dica' }, 'Esta origem não trouxe escolhas ou habilidades.'));
    } else {
      // três colunas: Estado · Combate + mesa de habilidades · pilha de personagens com a imagem
      miolo = h('div', { class: 'ficha-palco' },
        coluna('pal-esq', ...partes.esq, RPG.medidores ? RPG.medidores.bloco(ficha, ctx) : null, ...partes.personagem.filter((e) => e !== partes.origemEl)),
        coluna('pal-centro', partes.quadro, partes.rapidos),
        coluna('pal-dir', pilha));
    }
    const raiz = h('div', { class: 'ficha', style: RPG.corFichaVars(ficha) || null }, barraRunas, miolo);
    container.append(raiz);
    if (telaFicha !== 'ficha' && telaFicha !== 'inventario' && telaFicha !== 'origem') telaFicha = 'ficha';
    // personagem recém-criado em branco: já abre a escolha da raça
    if (RPG.pendenteRaca === ficha.id) { RPG.pendenteRaca = null; setTimeout(() => escolherRaca(), 60); }
  }

  RPG.ficha = { render };
})();
