// Os "blocos" são as peças com que a ficha é montada.
// Cada ficha é só uma lista de blocos: dá para adicionar, remover, reordenar e redimensionar.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, uid, norm, autosize } = RPG;

  const CORES = ['#e5484d', '#e0a43a', '#46a758', '#3e8ef7', '#29b6c9', '#8e6ce6', '#e5649a', '#8d93a1'];
  // largura = quantas das 6 colunas do grid o bloco ocupa
  const LARGURAS = [
    { v: 2, t: '⅓' },
    { v: 3, t: '½' },
    { v: 4, t: '⅔' },
    { v: 6, t: 'Total' },
  ];

  const TIPOS = {
    trilha: {
      nome: 'Trilha de caixas',
      desc: 'Vida, Fome, Baterias… caixinhas que você marca e desmarca.',
      largura: 3,
    },
    pericias: {
      nome: 'Perícias',
      desc: 'Lista de perícias com valor (d2, d-1, d1…). Alimenta Defesa e Ataques.',
      largura: 6,
    },
    defesa: {
      nome: 'Defesa',
      desc: 'Cartões calculados: valor de uma perícia + bônus = total.',
      largura: 3,
    },
    ataques: {
      nome: 'Ataques',
      desc: 'Cartões de ataque com campos livres (dano, alcance…).',
      largura: 3,
    },
    lista: {
      nome: 'Lista',
      desc: 'Habilidades, equipamento, anotações em itens com descrição.',
      largura: 3,
    },
    texto: {
      nome: 'Texto livre',
      desc: 'Uma caixa de texto (resistências, história, notas…).',
      largura: 3,
    },
    peso: {
      nome: 'Capacidade de Peso',
      desc: 'Soma o peso dos itens da ficha e compara com o que o personagem aguenta carregar.',
      largura: 3,
    },
    numero: {
      nome: 'Contador',
      desc: 'Um número com − e + (moedas, XP, munição…).',
      largura: 2,
    },
  };

  function novo(tipo) {
    const base = { id: uid(), tipo, titulo: TIPOS[tipo].nome, etiqueta: '', largura: TIPOS[tipo].largura };
    switch (tipo) {
      case 'trilha':
        return { ...base, titulo: 'Nova trilha', total: 5, marcados: 5, padrao: '', cor: CORES[3], resumo: false, auto: '', extra: null };
      case 'peso':
        return { ...base, capacidade: 0 };
      case 'pericias':
        return { ...base, itens: [{ id: uid(), nome: 'Nova perícia', valor: 'd1' }] };
      case 'defesa':
        return { ...base, itens: [{ id: uid(), nome: 'Nova defesa', base: '', bonus: 0 }] };
      case 'ataques':
        return {
          ...base,
          secaoWiki: 'ataques',
          categoriaWiki: '',
          itens: [
            {
              id: uid(),
              nome: 'Novo ataque',
              pericia: '',
              campos: [
                { id: uid(), rotulo: 'Dano', valor: '' },
                { id: uid(), rotulo: 'Alcance', valor: '' },
              ],
            },
          ],
        };
      case 'lista':
        return { ...base, itens: [], secaoWiki: '', categoriaWiki: '' };
      case 'texto':
        return { ...base, valor: '' };
      case 'numero':
        return { ...base, valor: 0 };
    }
  }

  // ---------- automação: valor de uma perícia pelo nome ----------
  function valorPericia(ficha, nome) {
    const n = norm(nome);
    if (!n) return null;
    for (const b of ficha.blocos)
      if (b.tipo === 'pericias')
        for (const it of b.itens) if (norm(it.nome) === n) return String(it.valor || '').trim() || null;
    return null;
  }

  function textoTotal(valor, bonus) {
    const n = Number(bonus) || 0;
    if (n === 0) return valor;
    return n > 0 ? `${valor} + ${n}` : `${valor} − ${Math.abs(n)}`;
  }

  // ---------- escala de dados: d-15 … d0 … d15 ----------
  const DADO_MIN = -15;
  const DADO_MAX = 15;
  // "d8", "D -2", "d-1" -> número; qualquer outra coisa -> null
  function lerDado(txt) {
    const m = /^d\s*(-?\d+)$/i.exec(String(txt == null ? '' : txt).trim());
    return m ? parseInt(m[1], 10) : null;
  }
  const formatarDado = (n) => 'd' + Math.max(DADO_MIN, Math.min(DADO_MAX, n));

  // Ao renomear uma perícia, Defesas e Ataques que apontavam para ela acompanham o novo nome
  function propagarRenome(ficha, velho, novoNome) {
    const v = norm(velho);
    if (!v) return;
    for (const x of ficha.bonus || []) if (norm(x.pericia) === v) x.pericia = novoNome;
    for (const b of ficha.blocos) {
      if (b.tipo === 'defesa') for (const d of b.itens) if (norm(d.base) === v) d.base = novoNome;
      if (b.tipo === 'ataques') for (const a of b.itens) if (norm(a.pericia) === v) a.pericia = novoNome;
    }
  }

  // ---------- Vida calculada ----------
  // Total de caixas = Resistência + Imunidade + tudo que se chama "Bônus de Vida".
  // "+1", "1", "d1" e "d-1" são lidos como número; qualquer outra coisa é ignorada.
  function numeroDe(txt) {
    const m = /^([+-]?)\s*d?\s*(-?\d+)$/i.exec(String(txt == null ? '' : txt).trim());
    if (!m) return null;
    const n = parseInt(m[2], 10);
    return m[1] === '-' ? -n : n;
  }

  // Procura "Bônus de Vida" em: contadores com esse título, perícias com esse nome
  // e campos com esse rótulo dentro de qualquer item (equipamento, ataques…).
  function bonusVida(ficha) {
    const alvo = 'bonus de vida';
    const fontes = [];
    const add = (nome, valor) => {
      const n = numeroDe(valor);
      if (n) fontes.push({ nome, valor: n });
    };
    for (const b of ficha.blocos) {
      if (b.tipo === 'numero' && norm(b.titulo) === alvo) add(b.titulo, b.valor);
      if (b.tipo === 'pericias') for (const it of b.itens) if (norm(it.nome) === alvo) add('Perícia ' + it.nome, it.valor);
      if (b.tipo !== 'pericias' && b.tipo !== 'defesa' && Array.isArray(b.itens))
        for (const it of b.itens) for (const c of it.campos || []) if (norm(c.rotulo) === alvo) add(it.nome || b.titulo, c.valor);
    }
    return { total: fontes.reduce((a, f) => a + f.valor, 0), fontes };
  }

  // texto cru do valor de uma perícia ('' se vazio, undefined se a perícia não existe)
  function valorCru(ficha, nome) {
    const n = norm(nome);
    for (const b of ficha.blocos)
      if (b.tipo === 'pericias') for (const it of b.itens) if (norm(it.nome) === n) return String(it.valor == null ? '' : it.valor).trim();
    return undefined;
  }

  function vidaCalculada(ficha) {
    const bv = bonusVida(ficha);
    const vb = ficha.blocos.find((b) => b.auto === 'vida');
    const base = ficha.base ? Number(ficha.base.vida) || 0 : 3;
    const extra = vb ? Number(vb.bonusExtra) || 0 : 0;
    return { base, extra, bv, pendente: false, total: Math.max(0, Math.min(30, base + extra + bv.total)) };
  }

  // Simétrico: ganhar +1 marca uma caixa nova; perder +1 desmarca/remove uma. Equipar e tirar a armadura volta ao mesmo ponto.
  function ajustarTrilha(ficha, b) {
    if (b.tipo !== 'trilha' || b.auto !== 'vida') return false;
    const calc = vidaCalculada(ficha);
    if (calc.pendente) return false;
    const novo = calc.total;
    const delta = novo - b.total;
    if (delta === 0) return false;
    b.marcados = Math.max(0, Math.min(novo, b.marcados + delta));
    b.total = novo;
    return true;
  }
  const recalcularVida = (ficha) => ficha.blocos.reduce((m, b) => ajustarTrilha(ficha, b) || m, false);

  function textoBalaoVida(ficha) {
    const v = vidaCalculada(ficha);
    const f = (n) => (n >= 0 ? '+' : '−') + Math.abs(n);
    const linhas = [`Vida base da raça${ficha.raca ? ' ' + ficha.raca : ''}: ${v.base}`];
    const regs = (ficha.bonus || []).filter((x) => mesmoNome(x.pericia, 'Vida'));
    for (const x of regs) linhas.push(`    · ${x.valor > 0 ? '+' : '−'}${Math.abs(x.valor)} ${x.tipo === 'raca' ? 'Raça' : ''} ${x.origem}`.replace('  ', ' '));
    for (const x of v.bv.fontes) linhas.push(`    · ${x.nome} ${f(x.valor)}`);
    linhas.push(`= ${v.total} ${v.total === 1 ? 'caixa' : 'caixas'} de Vida`);
    return linhas.join('\n');
  }

  // ---------- pecinhas reutilizáveis ----------
  const entrada = (valor, props) => h('input', { type: 'text', value: valor == null ? '' : valor, ...props });
  const botaoMini = (txt, titulo, onClick, classe = '') =>
    h('button', { type: 'button', class: 'btn-mini ' + classe, title: titulo, 'aria-label': titulo, onClick }, txt);

  // moldura comum a todos os blocos (título, ferramentas de edição)
  function moldura(b, ctx, corpo) {
    let bbTopo = null; // 1.82: o Bônus fica na frente do nome da janela
    if (!corpo.dataset.semBonus && (b.tipo === 'numero' || b.tipo === 'peso' || (b.tipo === 'trilha' && !b.auto))) {
      bbTopo = botaoBonus({ nome: b.titulo }, ctx, false); // só aparece se algo está somando/tirando
      if (bbTopo && ctx.edit) corpo.append(bbTopo);
    }
    const sec = h('section', { class: `bloco bloco-${b.tipo}` });
    sec.style.gridColumn = `span ${b.largura || 3}`;

    const titulos = ctx.edit
      ? h(
          'div',
          { class: 'bloco-titulos' },
          entrada(b.etiqueta, {
            class: 'etq-in',
            placeholder: 'etiqueta (opcional)',
            onInput: (e) => ((b.etiqueta = e.target.value), ctx.mudou()),
          }),
          entrada(b.titulo, {
            class: 'tit-in',
            placeholder: 'Título',
            onInput: (e) => ((b.titulo = e.target.value), ctx.mudou()),
          })
        )
      : h(
          'div',
          { class: 'bloco-titulos' },
          b.etiqueta ? h('span', { class: 'etq' }, b.etiqueta) : null,
          h('h3', {}, b.deRaca === 'baterias' ? 'Cibernética' : b.auto === 'vida' ? 'Combate' : b.titulo || ''), // o quadro da Vida agora se chama Combate; "Vida" fica só como rótulo das caixas // janela própria do Mecanoide (o bloco continua se chamando Baterias por dentro)
        );

    if (bbTopo && !ctx.edit) titulos.append(bbTopo);
    const larg = LARGURAS.find((l) => l.v === b.largura) || LARGURAS[1];
    const ferr = ctx.edit
      ? h(
          'div',
          { class: 'bloco-ferr' },
          botaoMini('‹', 'Mover para trás', () => ctx.mover(b, -1)),
          botaoMini('›', 'Mover para frente', () => ctx.mover(b, 1)),
          botaoMini(larg.t, 'Mudar largura', () => {
            const i = LARGURAS.findIndex((l) => l.v === b.largura);
            b.largura = LARGURAS[(i + 1) % LARGURAS.length].v;
            ctx.mudou();
            ctx.refazer();
          }),
          botaoMini('✕', 'Remover bloco', () => ctx.remover(b), 'perigo')
        )
      : null;

    sec.append(h('div', { class: 'bloco-topo' }, titulos, ferr), corpo);
    return sec;
  }

  const R = {};

  // Trilha pequena ao lado da principal (ex.: Armadura). Clicar numa caixa marca/desmarca;
  // − e + mudam QUANTAS caixas existem.
  function trilhaExtra(x, ctx, fixo) {
    const rot = x.rotulo || x.titulo || 'Armadura';
    const pips = h('div', { class: 'pips' });
    const limitar = (n, a, z) => Math.max(a, Math.min(z, n));
    function desenhar() {
      const t = parseInt(x.total);
      x.total = limitar(Number.isFinite(t) ? t : 3, 0, 12);
      x.marcados = limitar(parseInt(x.marcados) || 0, 0, x.total);
      pips.replaceChildren(
        ...Array.from({ length: x.total }, (_, i) =>
          h('button', {
            type: 'button',
            class: 'pip' + (i < x.marcados ? ' on' : ''),
            'aria-label': `${rot}, caixa ${i + 1}`,
            'aria-pressed': String(i < x.marcados),
            onClick: () => {
              x.marcados = i + 1 === x.marcados ? i : i + 1;
              desenhar();
              ctx.mudou();
            },
          })
        )
      );
      if (!x.total) pips.append(h('span', { class: 'vazio' }, 'Sem ' + rot.toLowerCase()));
    }
    const mexer = (d) => () => {
      if (fixo) x.marcados = limitar((x.marcados || 0) + d, 0, x.total);
      else x.total += d;
      desenhar();
      ctx.mudou();
    };
    const raiz = h(
      'div',
      { class: 'tr-extra' + (fixo ? ' tr-fixo' : '') },
      h('span', { class: 'tr-extra-rot' }, rot),
      h(
        'div',
        { class: 'tr-linha' },
        botaoMini('−', fixo ? `Esvaziar uma caixa de ${rot}` : `Tirar uma caixa de ${rot}`, mexer(-1)),
        pips,
        botaoMini('+', fixo ? `Encher uma caixa de ${rot}` : `Adicionar uma caixa de ${rot}`, mexer(1))
      )
    );
    raiz.style.setProperty('--cor', x.cor || '#ffffff');
    desenhar();
    return raiz;
  }

  // ---------- TRILHA ----------
  R.trilha = (b, ctx) => {
    const raiz = h('div', { class: 'trilha' });
    raiz.style.setProperty('--cor', b.cor || CORES[3]);
    const pips = h('div', { class: 'pips' });
    const cont = h('span', { class: 'tr-cont' });
    const padraoEl = h('span', { class: 'tr-padrao' }, b.padrao || '');

    function desenhar() {
      const t = parseInt(b.total);
      b.total = Math.max(b.auto ? 0 : 1, Math.min(30, Number.isFinite(t) ? t : 1));
      b.marcados = Math.max(0, Math.min(b.total, parseInt(b.marcados) || 0));
      pips.replaceChildren(
        ...(b.auto === 'vida' && !b.total ? [h('span', { class: 'vazio' }, 'Sem vida')] : []),
        ...Array.from({ length: b.total }, (_, i) =>
          h('button', {
            type: 'button',
            class: 'pip' + (i < b.marcados ? ' on' : ''),
            'aria-label': `Caixa ${i + 1}`,
            'aria-pressed': String(i < b.marcados),
            onClick: () => {
              b.marcados = i + 1 === b.marcados ? i : i + 1;
              desenhar();
              ctx.mudou();
            },
          })
        )
      );
      cont.textContent = b.auto === 'vida' && !b.total ? '' : `${b.marcados}/${b.total}`;
    }

    const passo = (d) => () => {
      b.marcados += d;
      desenhar();
      ctx.mudou();
    };

    raiz.append(
      ...(b.auto === 'vida' ? [h('span', { class: 'tr-extra-rot tr-vida-rot' }, 'Vida')] : b.deRaca === 'baterias' ? [h('span', { class: 'tr-extra-rot' }, 'Bateria')] : []),
      h(
        'div',
        { class: 'tr-linha' },
        botaoMini('−', 'Tirar uma caixa marcada', passo(-1)),
        pips,
        botaoMini('+', 'Marcar mais uma caixa', passo(1)),
        cont
      ),
      ...(b.extra ? [trilhaExtra(b.extra, ctx)] : []), // Armadura sempre embaixo da Vida, no mesmo quadro
      ...(b.auto === 'vida' && ctx.embutidos && ctx.embutidos.bat ? [baterias(ctx.embutidos.bat, ctx)] : []), // e Baterias embaixo da Armadura
      padraoEl
    );

    if (ctx.edit) {
      const sws = CORES.map((c) =>
        h('button', {
          type: 'button',
          class: 'sw' + (c === b.cor ? ' sel' : ''),
          style: { background: c },
          'aria-label': 'Cor ' + c,
          onClick: () => {
            b.cor = c;
            raiz.style.setProperty('--cor', c);
            sws.forEach((s, i) => s.classList.toggle('sel', CORES[i] === c));
            ctx.mudou();
          },
        })
      );
      raiz.append(
        h(
          'div',
          { class: 'cfg' },
          b.auto === 'vida'
            ? h('span', {}, 'Caixas: calculadas (Resistência + Imunidade + Bônus de Vida)')
            : h(
            'label',
            {},
            'Caixas ',
            h('input', {
              type: 'number',
              min: 1,
              max: 30,
              class: 'num',
              value: b.total,
              onInput: (e) => {
                const n = parseInt(e.target.value);
                if (!n) return;
                const cheio = b.marcados >= b.total;
                b.total = Math.min(30, Math.max(1, n));
                if (cheio) b.marcados = b.total;
                desenhar();
                ctx.mudou();
              },
            })
          ),
          h(
            'label',
            { class: 'chk' },
            h('input', {
              type: 'checkbox',
              checked: !!b.extra,
              onChange: (e) => {
                b.extra = e.target.checked ? { rotulo: 'Armadura', total: 3, marcados: 0, cor: '#ffffff' } : null;
                ctx.mudou();
                ctx.refazer();
              },
            }),
            ' Mostrar Armadura ao lado'
          ),
          h(
            'label',
            { class: 'chk' },
            h('input', {
              type: 'checkbox',
              checked: b.auto === 'vida',
              onChange: (e) => {
                b.auto = e.target.checked ? 'vida' : '';
                if (b.auto) recalcularVida(ctx.ficha);
                ctx.mudou();
                ctx.refazer();
              },
            }),
            ' Total calculado pela Vida'
          ),
          h(
            'label',
            {},
            'Nota ',
            entrada(b.padrao, {
              placeholder: 'ex.: Padrão 5',
              onInput: (e) => {
                b.padrao = e.target.value;
                padraoEl.textContent = b.padrao;
                ctx.mudou();
              },
            })
          ),
          h('div', { class: 'sws' }, sws),
          h(
            'label',
            { class: 'chk' },
            h('input', {
              type: 'checkbox',
              checked: !!b.resumo,
              onChange: (e) => ((b.resumo = e.target.checked), ctx.mudou()),
            }),
            ' Mostrar no cartão do grupo'
          )
        )
      );
    }
    desenhar();
    const sec = moldura(b, ctx, raiz);
    if (b.auto === 'vida') {
      // balão "Bônus na Vida" no título e no contador; o total se ajusta sozinho
      const alvos = [sec.querySelector('.tr-vida-rot')].filter(Boolean); // só na palavra "Vida" (rótulo das caixas)
      alvos.forEach((a) => {
        a.classList.add('termo', 'discreto');
        a.setAttribute('tabindex', '0');
      });
      ctx.registrar(() => {
        if (ajustarTrilha(ctx.ficha, b)) {
          desenhar();
          ctx.mudou();
        }
        const t = textoBalaoVida(ctx.ficha);
        alvos.forEach((a) => a.setAttribute('data-balao', t));
      });
    }
    return sec;
  };

  // ---------- PERÍCIAS ----------
  // Botão "Bônus" sob cada perícia: mostra os bônus daquela perícia e de onde vêm
  const fechadores = [];
  document.addEventListener('click', (e) => fechadores.forEach((f) => f(e.target)));
  function botaoBonus(it, ctx, sempre = true) {
    if (!sempre && !(ctx.ficha.bonus || []).some((x) => mesmoNome(x.pericia, it.nome))) return null;
    const raiz = h('div', { class: 'p-bonus' });
    const pop = h('div', { class: 'p-bonus-pop' });
    pop.hidden = true;
    const tem = () => (ctx.ficha.bonus || []).some((x) => mesmoNome(x.pericia, it.nome));
    const btn = h('button', { type: 'button', class: 'p-bonus-btn' + (tem() ? ' tem' : ''), 'aria-expanded': 'false' }, 'Bônus');
    function conteudo() {
      const lista = (ctx.ficha.bonus || []).filter((x) => mesmoNome(x.pericia, it.nome));
      const total = lista.reduce((a, x) => a + x.valor, 0);
      const sinal = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
      const cls = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'zero');
      pop.replaceChildren(
        ...(lista.length
          ? [
              ...lista.map((x) => h('div', { class: 'pb-linha' }, h('span', { class: 'pb-val ' + cls(x.valor) }, sinal(x.valor)), h('span', { class: 'pb-orig' }, `${x.tipo === 'raca' ? 'Bônus da Raça' : 'Bônus de'} ${x.origem}`))),
              ...(lista.length > 1 ? [h('div', { class: 'pb-linha pb-total' }, h('span', { class: 'pb-val ' + cls(total) }, sinal(total)), h('span', { class: 'pb-orig' }, 'Total'))] : []),
            ]
          : [h('div', { class: 'p-bonus-linha vazio' }, 'Nenhum bônus.')])
      );
    }
    btn.addEventListener('click', () => {
      const abrir = pop.hidden;
      fechadores.forEach((f) => f(null));
      if (abrir) {
        conteudo();
        pop.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
      }
    });
    const fechar = (alvo) => {
      if (alvo && raiz.contains(alvo)) return;
      if (!raiz.isConnected && raiz.dataset.visto) return fechadores.splice(fechadores.indexOf(fechar), 1);
      if (raiz.isConnected) raiz.dataset.visto = '1';
      pop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    };
    fechadores.push(fechar);
    raiz.append(btn, pop);
    return raiz;
  }

  // Baterias dentro do quadro da Vida: mesma aparência da Armadura, com o botão Bônus
  function baterias(bat, ctx) {
    const el = trilhaExtra(bat, ctx);
    const bb = botaoBonus({ nome: bat.titulo }, ctx, false);
    if (bb) el.append(bb);
    return el;
  }

  R.pericias = (b, ctx) => {
    const grade = h('div', { class: 'pericias' });
    const raiz = h('div', {}, grade);

    if (ctx.edit) grade.classList.add('editando');

    function desenhar() {
      grade.replaceChildren(
        ...b.itens.map((it) => {
          let ultimo = it.nome; // último nome não vazio, para as referências acompanharem
          return h(
            'div',
            { class: 'pericia' },
            ctx.edit
              ? h(
                  'div',
                  { class: 'p-edit' },
                  entrada(it.nome, {
                    class: 'p-nome-in',
                    placeholder: 'Nome',
                    onInput: (e) => {
                      it.nome = e.target.value;
                      if (norm(it.nome)) {
                        propagarRenome(ctx.ficha, ultimo, it.nome);
                        ultimo = it.nome;
                      }
                      ctx.mudou();
                      ctx.atualizar();
                    },
                  }),
                  botaoMini(
                    '✕',
                    'Remover perícia',
                    () => {
                      b.itens.splice(b.itens.indexOf(it), 1);
                      desenhar();
                      ctx.mudou();
                      ctx.atualizar();
                    },
                    'perigo'
                  )
                )
              : h('div', { class: 'p-cab' }, h('span', { class: 'p-nome' }, it.nome), botaoBonus(it, ctx)),
            (() => {
              const campoValor = entrada(it.valor, {
                class: 'p-valor',
                'aria-label': 'Valor de ' + it.nome,
                onInput: (e) => ((it.valor = e.target.value), ctx.mudou(), ctx.atualizar()),
                onChange: (e) => {
                  // ao terminar de digitar, arruma para o formato "dN" dentro dos limites
                  const n = lerDado(e.target.value);
                  if (n != null) {
                    it.valor = formatarDado(n);
                    e.target.value = it.valor;
                    ctx.mudou();
                    ctx.atualizar();
                  }
                },
              });
              const mexer = (d) => () => {
                const n = lerDado(it.valor);
                if (n == null) return RPG.toast('Use o formato d1, d-2, d8… para usar os botões.');
                it.valor = formatarDado(n + d);
                campoValor.value = it.valor;
                ctx.mudou();
                ctx.atualizar();
              };
              return h(
                'div',
                { class: 'p-controle' },
                botaoMini('−', 'Diminuir o dado (d8 → d7)', mexer(-1)),
                campoValor,
                botaoMini('+', 'Aumentar o dado (d2 → d3)', mexer(1))
              );
            })(),
            ctx.edit ? botaoBonus(it, ctx) : null
          );
        })
      );
    }
    if (ctx.edit)
      raiz.append(
        h(
          'button',
          {
            type: 'button',
            class: 'btn pequeno',
            onClick: () => {
              b.itens.push({ id: uid(), nome: 'Nova perícia', valor: 'd1' });
              desenhar();
              ctx.mudou();
              ctx.atualizar();
            },
          },
          '+ Perícia'
        )
      );
    desenhar();
    return moldura(b, ctx, raiz);
  };

  // ---------- DEFESA (calculada) ----------
  function corpoDefesa(b, ctx) {
    const grade = h('div', { class: 'defesas' });
    const raiz = h('div', {}, grade);

    function desenhar() {
      grade.replaceChildren(
        ...b.itens.map((it) => {
          const baseEl = h('span', { class: 'df-base' });
          const totalEl = h('span', { class: 'df-total' });
          const refEl = h('span', { class: 'df-ref' });
          const baseIn = ctx.edit
            ? entrada(it.base, {
                class: 'df-base-in',
                list: 'dl-pericias',
                placeholder: 'perícia base',
                onInput: (e) => ((it.base = e.target.value), ctx.mudou(), ctx.atualizar()),
              })
            : null;
          ctx.registrar(() => {
            if (baseIn && document.activeElement !== baseIn) baseIn.value = it.base || '';
            const v = valorPericia(ctx.ficha, it.base);
            refEl.textContent = it.base ? `(${it.base})` : '(sem perícia)';
            baseEl.textContent = v == null ? '—' : v;
            totalEl.textContent = v == null ? '—' : textoTotal(v, it.bonus);
          });
          return h(
            'div',
            { class: 'defesa' },
            ctx.edit
              ? h(
                  'div',
                  { class: 'p-edit' },
                  entrada(it.nome, {
                    class: 'p-nome-in',
                    onInput: (e) => ((it.nome = e.target.value), ctx.mudou()),
                  }),
                  botaoMini(
                    '✕',
                    'Remover defesa',
                    () => {
                      b.itens.splice(b.itens.indexOf(it), 1);
                      desenhar();
                      ctx.mudou();
                    },
                    'perigo'
                  )
                )
              : h('div', { class: 'df-nome' }, it.nome),
            baseIn || refEl,
            h(
              'div',
              { class: 'df-conta' },
              baseEl,
              h('span', { class: 'df-mais' }, '+'),
              h('input', {
                type: 'number',
                class: 'df-bonus',
                'aria-label': 'Bônus de ' + it.nome,
                value: Number(it.bonus) || 0,
                onInput: (e) => ((it.bonus = Number(e.target.value) || 0), ctx.mudou(), ctx.atualizar()),
              })
            ),
            h('div', { class: 'df-linha-total' }, h('span', {}, 'Total'), totalEl)
          );
        })
      );
    }
    if (ctx.edit)
      raiz.append(
        h(
          'button',
          {
            type: 'button',
            class: 'btn pequeno',
            onClick: () => {
              b.itens.push({ id: uid(), nome: 'Nova defesa', base: '', bonus: 0 });
              desenhar();
              ctx.mudou();
              ctx.atualizar();
            },
          },
          '+ Defesa'
        )
      );
    desenhar();
    return raiz;
  }
  R.defesa = (b, ctx) => moldura(b, ctx, corpoDefesa(b, ctx));

  // ---------- ligação com a Wiki ----------
  // Copia a entrada da Wiki para dentro da ficha (a ficha fica com a sua própria cópia).
  function copiarDaWiki(tipo, e) {
    const comum = {
      id: uid(), wikiId: e.id, nome: e.nome,
      campos: (e.campos || []).map((c) => ({ id: uid(), rotulo: c.rotulo, valor: c.valor })),
      ...(e.bonus && e.bonus.length ? { bonus: e.bonus.map((x) => ({ pericia: x.pericia, valor: x.valor })) } : {}),
      ...(e.bonusOrigem ? { bonusOrigem: e.bonusOrigem } : {}),
      ...(e.tag ? { tag: e.tag } : {}),
      ...(e.peso ? { peso: e.peso } : {}),
      ...(e.efeitos && e.efeitos.length ? { efeitos: e.efeitos.map((x) => ({ ...x })) } : {}),
    };
    return tipo === 'ataques' ? { ...comum, pericia: e.pericia || '' } : { ...comum, descricao: e.descricao || '' };
  }

  // ---------- Bônus de Perícia ----------
  // Tudo que soma/tira pontos das Perícias (a raça, itens da Wiki…) fica registrado em ficha.bonus
  // com a ORIGEM de cada ponto. "ref" liga o registro a quem o criou ('raca' ou o id do item),
  // assim dá para desfazer exatamente o que foi aplicado e mostrar de onde vem cada bônus.
  const singular = (n) => n.replace(/s$/, '');
  // "Bateria" = "Baterias"; "Sorte" = "Pontos de Sorte"
  function mesmoNome(a, b) {
    const x = norm(a), y = norm(b);
    if (!x || !y) return false;
    return x === y || singular(x) === singular(y) || x === 'pontos de ' + y || y === 'pontos de ' + x || x === 'capacidade de ' + y || y === 'capacidade de ' + x || (x === 'capacidade de peso' && y === 'capacidade') || (y === 'capacidade de peso' && x === 'capacidade');
  }
  // Um bônus pode mexer em: uma Perícia (dado), uma Trilha (ex.: Baterias: +1 caixa) ou um Contador (ex.: Pontos de Sorte).
  // Devolve o nome do alvo encontrado (ou null).
  function somarPericia(ficha, nome, delta) {
    if (mesmoNome(nome, 'Vida') || norm(nome) === 'bonus de vida') {
      const vb = ficha.blocos.find((b) => b.auto === 'vida');
      if (!vb) return null;
      vb.bonusExtra = (Number(vb.bonusExtra) || 0) + delta;
      recalcularVida(ficha);
      return 'Vida';
    }
    // Armadura: soma (ou tira) caixas na trilha de Armadura que fica embaixo da Vida
    if (norm(nome) === 'armadura' || norm(nome) === 'bonus de armadura') {
      const vb = ficha.blocos.find((b) => b.auto === 'vida');
      if (!vb || !vb.extra) return null;
      const t = vb.extra.total;
      vb.extra.total = Math.max(0, Math.min(12, t + delta));
      vb.extra.marcados = Math.max(0, Math.min(vb.extra.total, vb.extra.marcados + (vb.extra.total - t)));
      return 'Armadura';
    }
    for (const b of ficha.blocos)
      if (b.tipo === 'pericias')
        for (const it of b.itens)
          if (mesmoNome(it.nome, nome)) {
            const atual = lerDado(it.valor);
            it.valor = formatarDado((atual == null ? 0 : atual) + delta);
            return it.nome;
          }
    for (const b of ficha.blocos) {
      if (b.tipo === 'trilha' && !b.auto && mesmoNome(b.titulo, nome)) {
        const t = parseInt(b.total) || 0;
        const novo = Math.max(1, Math.min(30, t + delta));
        // caixas que ENCHEM (ex.: Brasa): ganhar uma caixa a mais não a marca; só as que se GASTAM ganham a caixa já cheia
        const enche = !!(b.recurso && b.recurso.modo === 'enche');
        b.marcados = Math.max(0, Math.min(novo, (parseInt(b.marcados) || 0) + (enche ? 0 : novo - t)));
        b.total = novo;
        return b.titulo;
      }
      if (b.tipo === 'peso' && mesmoNome(b.titulo, nome)) {
        b.capacidade = (Number(b.capacidade) || 0) + delta;
        return b.titulo;
      }
      if (b.tipo === 'numero' && mesmoNome(b.titulo, nome)) {
        b.valor = (Number(b.valor) || 0) + delta;
        return b.titulo;
      }
    }
    return null;
  }
  function registrarBonus(ficha, origem, ref, lista) {
    ficha.bonus = Array.isArray(ficha.bonus) ? ficha.bonus : [];
    const res = { aplicados: [], faltam: [] };
    for (const x of lista || []) {
      if (!x.valor) continue;
      const nome = somarPericia(ficha, x.pericia, x.valor);
      if (!nome) {
        res.faltam.push(x.pericia);
        continue;
      }
      const reg = { id: uid(), ref, tipo: origem.tipo, origem: origem.origem, pericia: nome, valor: x.valor };
      ficha.bonus.push(reg);
      res.aplicados.push(reg);
    }
    return res;
  }
  function desfazerBonus(ficha, ref) {
    let mexeu = false;
    const resto = [];
    for (const x of ficha.bonus || []) {
      if (x.ref !== ref) resto.push(x);
      else mexeu = !!somarPericia(ficha, x.pericia, -x.valor) || mexeu;
    }
    ficha.bonus = resto;
    return mexeu;
  }
  const textoBonusOrigem = (x) => `${x.valor > 0 ? '+' : '−'}${Math.abs(x.valor)} Bônus ${x.tipo === 'raca' ? 'da Raça' : 'de'} ${x.origem}`;

  function aplicarBonus(ficha, item) {
    const r = registrarBonus(ficha, { tipo: 'item', origem: item.bonusOrigem || item.nome }, item.id, item.bonus);
    if (r.faltam.length) RPG.toast(`Perícia não encontrada na ficha: ${r.faltam.join(', ')}.`);
    return r.aplicados.length > 0;
  }
  const reverterBonus = (ficha, item) => desfazerBonus(ficha, item.id);

  // Implantes (1.99): só se trocam numa Mesa de Reparos, com um mecânico. Quem sai volta para o inventário.
  const ehImplante = (b) => !!b && b.tipo === 'lista' && norm(b.secaoWiki) === 'implantes';
  function guardarImplante(ficha, b, it) {
    const g = { ...it, id: uid(), implanteDe: { secao: b.secaoWiki, categoria: b.categoriaWiki || '', grupo: b.grupoWiki || '' } };
    if (it.bonus) { g.bonusGuardado = it.bonus; delete g.bonus; }
    blocoItens(ficha).itens.push(g);
  }
  async function instalarImplante(ctx, it, desenhar) {
    const f = ctx.ficha, d = it.implanteDe;
    const dest = f.blocos.find((x) => x.tipo === 'lista' && x.secaoWiki === d.secao && (x.categoriaWiki || '') === d.categoria && (x.grupoWiki || '') === d.grupo);
    if (!dest) return RPG.toast('A ficha não tem mais a lista deste implante (a raça mudou?).');
    const sai = dest.limite && dest.itens.length >= dest.limite && dest.limite === 1 ? dest.itens[0] : null;
    if (dest.limite && dest.itens.length >= dest.limite && !sai) return RPG.toast(`Só cabe ${dest.limite} aqui. Retire o atual primeiro (✕ na lista, na Mesa de Reparos).`);
    if (!(await RPG.oficios.autorizarTroca(f, sai ? `Trocar ${sai.nome} por ${it.nome}` : `Instalar ${it.nome}`))) return;
    const inv = blocoItens(f).itens;
    inv.splice(inv.indexOf(it), 1);
    let saiuBonus = false;
    if (sai) { guardarImplante(f, dest, sai); dest.itens.splice(dest.itens.indexOf(sai), 1); saiuBonus = reverterBonus(f, sai); }
    const novo = { ...it, id: uid() };
    delete novo.implanteDe;
    if (novo.bonusGuardado) { novo.bonus = novo.bonusGuardado; delete novo.bonusGuardado; }
    dest.itens.push(novo);
    const mexeu = (novo.bonus ? aplicarBonus(f, novo) : false) || saiuBonus;
    ctx.mudou();
    if (mexeu) return ctx.refazer();
    desenhar();
    if (ctx.atualizar) ctx.atualizar();
  }

  async function adicionarDaWiki(b, ctx, desenhar, extras, repetir) {
    const perm = RPG.wiki.permitido(ctx.ficha, b.secaoWiki, b.categoriaWiki);
    if (!perm.ok) return RPG.toast(perm.motivo);
    const e = await RPG.wiki.escolher({ titulo: 'Adicionar da Wiki', secao: b.secaoWiki, categoria: b.categoriaWiki, grupo: b.grupoWiki, ficha: ctx.ficha });
    if (!e) return;
    if (!repetir && b.itens.some((i) => i.wikiId === e.id)) return RPG.toast(`${e.nome} já está nesta ficha.`);
    // implante com 1 vaga ocupada: troca num atendimento só (o de antes vai para o inventário)
    const sai = b.limite && b.itens.length >= b.limite && ehImplante(b) && b.limite === 1 && RPG.oficios ? b.itens[0] : null;
    if (b.limite && b.itens.length >= b.limite && !sai) return RPG.toast(`Só pode ter ${b.limite} aqui. Remova o atual para escolher outro.`);
    if (ehImplante(b) && RPG.oficios && !(await RPG.oficios.autorizarTroca(ctx.ficha, sai ? `Trocar ${sai.nome} por ${e.nome}` : `Instalar ${e.nome}`))) return;
    let saiuBonus = false;
    if (sai) { guardarImplante(ctx.ficha, b, sai); b.itens.splice(b.itens.indexOf(sai), 1); saiuBonus = reverterBonus(ctx.ficha, sai); }
    const novo = { ...copiarDaWiki(b.tipo, e), ...(extras || {}) };
    b.itens.push(novo);
    const mudouPericias = (novo.bonus ? aplicarBonus(ctx.ficha, novo) : false) || saiuBonus;
    ctx.mudou();
    if (mudouPericias) return ctx.refazer(); // as Perícias (e a Vida) mudaram: redesenha a ficha
    desenhar();
    ctx.atualizar();
  }

  // botão "+ Adicionar da Wiki" (fica cinza se a raça não puder usar a categoria)
  function botaoWiki(b, ctx, desenhar) {
    if (!b.secaoWiki) return null;
    const perm = RPG.wiki.permitido(ctx.ficha, b.secaoWiki, b.categoriaWiki);
    const troca = ehImplante(b) && b.limite === 1 && b.itens.length >= 1 && !!RPG.oficios;
    if (perm.ok && b.limite && b.itens.length >= b.limite && !troca) perm.ok = false, (perm.motivo = `Só pode ter ${b.limite} aqui. Remova o atual para escolher outro.`);
    return h(
      'button',
      {
        type: 'button',
        class: 'btn pequeno' + (perm.ok ? '' : ' bloqueado'),
        'aria-disabled': String(!perm.ok),
        title: perm.ok ? 'Escolher uma entrada registrada na Wiki' : perm.motivo,
        onClick: () => adicionarDaWiki(b, ctx, desenhar),
      },
      troca ? '🔧 Trocar implante' : '+ Adicionar da Wiki'
    );
  }

  // (modo edição) escolher de qual seção/categoria da Wiki o bloco puxa
  function configWiki(b, ctx) {
    const wiki = RPG.getCamp().wiki;
    const selS = h(
      'select',
      { class: 'sel', onChange: (e) => ((b.secaoWiki = e.target.value), (b.categoriaWiki = ''), (b.grupoWiki = ''), ctx.mudou(), ctx.refazer()) },
      h('option', { value: '' }, '(nenhuma)'),
      wiki.secoes.map((s) => h('option', { value: s.id }, s.nome))
    );
    selS.value = b.secaoWiki || '';
    const sec = wiki.secoes.find((s) => s.id === b.secaoWiki);
    const selC = h(
      'select',
      { class: 'sel', onChange: (e) => ((b.categoriaWiki = e.target.value), (b.grupoWiki = ''), ctx.mudou(), ctx.refazer()) },
      h('option', { value: '' }, '(todas)'),
      (sec ? sec.categorias : []).map((c) => h('option', { value: c.id }, c.nome))
    );
    selC.value = b.categoriaWiki || '';
    const cat = sec && sec.categorias.find((c) => c.id === b.categoriaWiki);
    const selG =
      cat && (cat.grupos || []).length
        ? h(
            'select',
            { class: 'sel', onChange: (e) => ((b.grupoWiki = e.target.value), ctx.mudou(), ctx.refazer()) },
            h('option', { value: '' }, '(entradas da categoria)'),
            cat.grupos.map((g) => h('option', { value: g.id }, g.nome))
          )
        : null;
    if (selG) selG.value = b.grupoWiki || '';
    else if (b.grupoWiki) b.grupoWiki = '';
    return h('div', { class: 'cfg' }, h('label', {}, 'Wiki: seção ', selS), h('label', {}, 'categoria ', selC), selG ? h('label', {}, 'lista ', selG) : null);
  }

  // Campo de valor do ataque: se o texto tem uma palavra do glossário (ex.: Sangramento),
  // mostra o texto com balão informativo; ao clicar vira campo de edição.
  function valorComBalao(c, ctx) {
    const raiz = h('div', { class: 'at-val-wrap' });
    const input = h('input', {
      type: 'text',
      class: 'at-val',
      value: c.valor == null ? '' : c.valor,
      'aria-label': c.rotulo,
      onInput: (e) => ((c.valor = e.target.value), ctx.mudou()),
      onBlur: () => mostrar(),
    });
    const vista = h('div', { class: 'at-val vista', tabindex: '0', title: '' });
    vista.addEventListener('click', () => editar());
    vista.addEventListener('keydown', (e) => (e.key === 'Enter' ? editar() : null));
    function mostrar() {
      if (RPG.temTermo(c.valor)) {
        vista.replaceChildren(...RPG.comBaloes(c.valor));
        raiz.replaceChildren(vista);
      } else raiz.replaceChildren(input);
    }
    function editar() {
      raiz.replaceChildren(input);
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    mostrar();
    return raiz;
  }

  // ---------- verso dos cards (0.80) ----------
  const achaWiki = (it) => (it && it.wikiId && RPG.wiki && RPG.wiki.achaEntrada ? RPG.wiki.achaEntrada(it.wikiId) : null);
  const versoDe = (it) => { const e = achaWiki(it && (it.real || it)); return e && e.verso ? e.verso : null; };
  // a entrada da Wiki como ela aparece agora: se o card está virado, vale o verso (nome, imagem, campos, custos e efeitos próprios)
  function faceDaEntrada(e, virado) {
    if (!e || !virado || !e.verso) return e;
    const v = e.verso;
    return { ...e, nome: v.nome || e.nome, tag: v.tag || e.tag, campos: v.campos || [], imagem: v.imagem, imagemFx: v.imagemFx, descricao: v.descricao || '', condicao: v.condicao, efeitosExtra: v.efeitosExtra, custos: v.custos, efeitoAtivo: v.efeitoAtivo, efeitos: v.efeitos, bonus: undefined };
  }
  const entradaWiki = (it) => faceDaEntrada(achaWiki(it), it && it.virado);
  // a "carta" de combate: virada, ela é uma cópia com a cara do verso (id próprio, para ter recarga/contadores separados)
  function projetar(it) {
    const e = achaWiki(it);
    if (!it.virado || !e || !e.verso) return it;
    const f = faceDaEntrada(e, true);
    return Object.assign(Object.create(it), { id: it.id + ':v', real: it, nome: f.nome, campos: f.campos, tag: f.tag });
  }
  // guarda a hora em que o card virou: se a tela for redesenhada no meio da animação, ela continua de onde estava
  const animarVirada = new WeakMap();
  const marcarVirada = (it) => { if (it) animarVirada.set(it, Date.now()); };
  // ícone do botão de virar: duas setas girando em volta de um losango (nada de emoji)
  const iconeVirar = () => {
    const s = document.createElement('span');
    s.className = 'virar-ic';
    s.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 12.5A8 8 0 0 1 17.6 6.4"/><path d="M18.2 2.8v4.2h-4.2"/><path d="M19.8 11.5A8 8 0 0 1 6.4 17.6"/><path d="M5.8 21.2V17h4.2"/><path d="M12 8.8l3.2 3.2-3.2 3.2-3.2-3.2z" fill="currentColor" stroke="none"/></svg>';
    return s;
  };
  const blocoMagias = (ficha, criar) => {
    if (!ficha.magias && criar) ficha.magias = { tipo: 'ataques', secaoWiki: 'magias', categoriaWiki: '', itens: [] };
    return ficha.magias || null;
  };

  // ---------- imagem do item (vem da Wiki, sem copiar para o save) ----------
  function imagemDoItem(it) {
    if (it.imagem) return it.imagem;
    const e = entradaWiki(it);
    return e && e.imagem ? e.imagem : '';
  }
  function fxDoItem(it) {
    if (it.imagem) return it.imagemFx || [];
    const e = entradaWiki(it);
    return e && e.imagemFx ? e.imagemFx : [];
  }
  // imagem à esquerda, conteúdo à direita (a imagem aparece inteira)
  function arteDoItem(el, it) {
    const src = imagemDoItem(it);
    if (!src) return el;
    const corpo = h('div', { class: 'it-corpo' });
    while (el.firstChild) corpo.append(el.firstChild);
    el.classList.add('com-arte');
    el.append(h('img', { class: 'it-arte', src, alt: '' }), corpo);
    return el;
  }

  // ---------- tag e peso dos itens ----------
  const fmtPeso = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace('.', ',');
  function pesoTotal(ficha) {
    let t = 0;
    for (const b of ficha.blocos) if ((b.tipo === 'lista' || b.tipo === 'ataques') && !b.deRaca) for (const it of b.itens || []) t += Number(it.peso) || 0;
    return t;
  }
  // etiqueta (ataque, implante, habilidade…) e peso do item; em modo edição dá para ajustar o peso
  function infoItem(it, ctx) {
    if (ctx.edit) {
      return h(
        'label',
        { class: 'it-peso-in' },
        'Peso ',
        h('input', {
          type: 'number', min: 0, step: 0.1, class: 'num', value: it.peso || '',
          onInput: (e) => {
            const n = parseFloat(e.target.value);
            if (n > 0) it.peso = n; else delete it.peso;
            ctx.mudou();
            ctx.atualizar();
          },
        })
      );
    }
    if (!it.tag && !(it.peso > 0)) return null;
    return h('div', { class: 'it-info' }, it.tag ? h('span', { class: 'tag-chip' }, it.tag) : null, it.peso > 0 ? h('span', { class: 'peso-chip' }, `Peso ${fmtPeso(it.peso)}`) : null);
  }

  // ---------- ATAQUES ----------
  // op.equipados: mostra só as armas equipadas (quadro Combate); itens vindos da Wiki não se editam na ficha
  function corpoAtaques(b, ctx, op = {}) {
    const pilha = h('div', { class: 'ataques' });
    const barra = h('div', { class: 'bloco-acoes' });
    const raiz = h('div', {}, pilha, barra);

    function desenhar() {
      pilha.replaceChildren(
        ...b.itens.filter((at) => !op.equipados || at.equipado).map((at) => {
          const edita = ctx.edit && !at.wikiId;
          const badge = h('span', { class: 'at-badge', hidden: true });
          const periciaIn = null;
          const campos = h('div', { class: 'at-campos' });
          const desenharCampos = () =>
            campos.replaceChildren(
              ...at.campos.map((c) =>
                h(
                  'div',
                  { class: 'at-campo' },
                  edita
                    ? entrada(c.rotulo, {
                        class: 'at-rot-in',
                        placeholder: 'Campo',
                        onInput: (e) => ((c.rotulo = e.target.value), ctx.mudou()),
                      })
                    : h('span', { class: 'at-rot' }, c.rotulo),
                  at.wikiId ? h('span', { class: 'at-valor-fixo' }, RPG.comBaloes(c.valor)) : valorComBalao(c, ctx),
                  edita
                    ? botaoMini(
                        '✕',
                        'Remover campo',
                        () => {
                          at.campos.splice(at.campos.indexOf(c), 1);
                          desenharCampos();
                          ctx.mudou();
                        },
                        'perigo'
                      )
                    : null
                )
              )
            );
          desenharCampos();
          const cartao = h(
            'article',
            { class: 'ataque' },
            h(
              'div',
              { class: 'at-topo' },
              edita
                ? entrada(at.nome, {
                    class: 'at-nome-in',
                    onInput: (e) => ((at.nome = e.target.value), ctx.mudou()),
                  })
                : h('strong', { class: 'at-nome' }, at.nome),
              periciaIn || badge,
              botaoMini(
                '✕',
                op.equipados ? 'Guardar no inventário (desequipar)' : 'Remover este ataque da ficha',
                async () => {
                  if (op.equipados) {
                    at.equipado = false;
                    ctx.mudou();
                    return ctx.refazer();
                  }
                  if (!(await RPG.confirmar(`Remover "${at.nome}" da ficha?`, 'Remover'))) return;
                  b.itens.splice(b.itens.indexOf(at), 1);
                  const mexeu = reverterBonus(ctx.ficha, at);
                  ctx.mudou();
                  if (mexeu) return ctx.refazer();
                  desenhar();
                  ctx.atualizar();
                },
                'perigo'
              )
            ),
            campos,
            infoItem(at, ctx),
            RPG.linhaBonus(at.bonus),
            edita
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'btn pequeno',
                    onClick: () => {
                      at.campos.push({ id: uid(), rotulo: 'Campo', valor: '' });
                      desenharCampos();
                      ctx.mudou();
                    },
                  },
                  '+ Campo'
                )
              : null
          );
          return arteDoItem(cartao, at);
        })
      );
      if (!pilha.children.length) pilha.append(h('p', { class: 'vazio' }, op.equipados ? 'Nenhuma arma equipada. Abra o Inventário (em Capacidade de Peso) para equipar.' : 'Nada por aqui ainda.'));
    }

    if (!op.equipados) {
      barra.append(...[botaoWiki(b, ctx, desenhar)].filter(Boolean));
      if (ctx.edit) raiz.append(configWiki(b, ctx));
    } else barra.remove();
    desenhar();
    return raiz;
  }
  R.ataques = (b, ctx) => moldura(b, ctx, corpoAtaques(b, ctx));

  // Campos de um item da lista (ex.: Armadura com "Bônus de Vida: +1"). Sempre editáveis.
  function camposDoItem(it, ctx) {
    if (!Array.isArray(it.campos)) it.campos = [];
    const col = h('div', { class: 'it-campos' });
    function desenhar() {
      col.replaceChildren(
        ...it.campos.map((c) =>
          h(
            'div',
            { class: 'at-campo' },
            entrada(c.rotulo, {
              class: 'at-rot-in',
              placeholder: 'Campo',
              onInput: (e) => ((c.rotulo = e.target.value), ctx.mudou(), ctx.atualizar()),
            }),
            entrada(c.valor, {
              class: 'at-val-in',
              placeholder: 'Valor',
              onInput: (e) => ((c.valor = e.target.value), ctx.mudou(), ctx.atualizar()),
            }),
            botaoMini(
              '✕',
              'Remover campo',
              () => {
                it.campos.splice(it.campos.indexOf(c), 1);
                desenhar();
                ctx.mudou();
                ctx.atualizar();
              },
              'perigo'
            )
          )
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'btn-mini texto',
            title: 'Adicionar um campo a este item (ex.: Bônus de Vida)',
            onClick: () => {
              it.campos.push({ id: uid(), rotulo: 'Bônus de Vida', valor: '+1' });
              desenhar();
              ctx.mudou();
              ctx.atualizar();
            },
          },
          '+ campo'
        )
      );
    }
    desenhar();
    return col;
  }

  // ---------- LISTA (sempre editável; pode puxar da Wiki) ----------
  function corpoLista(b, ctx) {
    const col = h('div', { class: 'itens-lista' });
    const barra = h('div', { class: 'bloco-acoes' });
    const raiz = h('div', {}, col, barra);

    function desenhar() {
      col.replaceChildren(
        ...b.itens.map((it) => {
          const fixo = !!it.wikiId; // veio da Wiki: só muda lá
          const desc = fixo
            ? it.descricao
              ? h('p', { class: 'we-desc' }, it.descricao)
              : null
            : h('textarea', {
                class: 'it-desc',
                rows: 1,
                placeholder: 'descrição…',
                onInput: (e) => ((it.descricao = e.target.value), autosize(e.target), ctx.mudou()),
              });
          if (!fixo) {
            desc.value = it.descricao || '';
            requestAnimationFrame(() => autosize(desc));
          }
          const linhaItem = h(
            'div',
            { class: 'item-lista' },
            h(
              'div',
              { class: 'it-linha' },
              fixo
                ? h('strong', { class: 'it-nome-fixo' }, it.nome)
                : entrada(it.nome, {
                    class: 'it-nome',
                    placeholder: 'Nome',
                    onInput: (e) => ((it.nome = e.target.value), ctx.mudou(), ctx.atualizar()),
                  }),
              botaoMini(
                '✕',
                'Remover item',
                async () => {
                  if (ehImplante(b) && RPG.oficios) {
                    if (!(await RPG.oficios.autorizarTroca(ctx.ficha, `Retirar ${it.nome}`))) return;
                    guardarImplante(ctx.ficha, b, it);
                    RPG.toast(`${it.nome} foi para o inventário.`);
                  }
                  b.itens.splice(b.itens.indexOf(it), 1);
                  const mexeu = reverterBonus(ctx.ficha, it);
                  ctx.mudou();
                  if (mexeu) return ctx.refazer();
                  desenhar();
                  ctx.atualizar();
                },
                'perigo'
              )
            ),
            desc,
            fixo
              ? (it.campos || []).length
                ? h('div', { class: 'it-campos' }, it.campos.map((c) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, c.rotulo), h('span', { class: 'at-valor-fixo' }, RPG.comBaloes(c.valor)))))
                : null
              : camposDoItem(it, ctx),
            infoItem(it, ctx),
            RPG.linhaBonus(it.bonus)
          );
          return arteDoItem(linhaItem, it);
        })
      );
      if (!b.itens.length) col.append(h('p', { class: 'vazio' }, 'Nada por aqui ainda.'));
    }
    // itens que a raça traz (traços, listas da raça) só entram pela Wiki; os demais aceitam item em branco
    const soWiki = !!b.deRaca || !!b.limite;
    barra.append(
      ...[botaoWiki(b, ctx, desenhar)].filter(Boolean),
      ...(soWiki
        ? []
        : [
            h(
              'button',
              {
                type: 'button',
                class: 'btn pequeno',
                onClick: () => {
                  b.itens.push({ id: uid(), nome: '', descricao: '' });
                  desenhar();
                  ctx.mudou();
                  const ult = col.querySelectorAll('.it-nome');
                  if (ult.length) ult[ult.length - 1].focus();
                },
              },
              '+ Item em branco'
            ),
          ])
    );
    if (ctx.edit) raiz.append(configWiki(b, ctx));
    desenhar();
    return raiz;
  }
  R.lista = (b, ctx) => moldura(b, ctx, corpoLista(b, ctx));

  // ---------- TEXTO ----------
  R.texto = (b, ctx) => {
    const ta = h('textarea', {
      class: 'texto-livre',
      rows: 2,
      placeholder: 'Escreva aqui…',
      onInput: (e) => ((b.valor = e.target.value), autosize(e.target), ctx.mudou()),
    });
    ta.value = b.valor || '';
    requestAnimationFrame(() => autosize(ta));
    return moldura(b, ctx, ta);
  };

  // ---------- CONTADOR ----------
  R.numero = (b, ctx) => {
    const peso = ctx.embutidos && ctx.embutidos.peso;
    if (b.auto === 'iniciativa') {
      // Iniciativa: número fixo (base da Raça + bônus). Sem botões − e +.
      const iniVal = h('strong', { class: 'ini-valor' });
      ctx.registrar(() => (iniVal.textContent = iniciativaDe(ctx.ficha).texto));
      const ativos = h('div', { class: 'efeitos-ativos' });
      if (!ctx.semEfeitosIni) ctx.registrar(() => ativos.replaceChildren(...(ctx.ficha.efeitos || []).map((ef) => h('span', { class: 'efeito-chip', title: ef.nome }, textoEfeito(ef)))));
      const bb = botaoBonus({ nome: b.titulo }, ctx, false);
      const ini = h(
        'div',
        { class: 'sorte-ini', title: 'Iniciativa = valor da Raça + bônus de habilidades, traços e armas. Maior age primeiro.' },
        h('span', { class: 'at-rot' }, 'Iniciativa'),
        iniVal,
        bb,
        ativos
      );
      if (!peso) {
        const c = h('div', {}, ini);
        c.dataset.semBonus = '1';
        return moldura(b, ctx, c);
      }
      const corpo = h('div', {}, h('div', { class: 'sorte-linha' }, ini, corpoPeso(peso, ctx, true)));
      corpo.dataset.semBonus = '1';
      const sec = moldura(b, ctx, corpo);
      const t = sec.querySelector('.bloco-titulos h3');
      if (t && !ctx.edit) t.textContent = 'Atributos'; // Iniciativa + Capacidade de Peso
      return sec;
    }
    const inp = h('input', {
      type: 'number',
      class: 'contador-valor',
      'aria-label': b.titulo,
      value: Number(b.valor) || 0,
      onInput: (e) => ((b.valor = Number(e.target.value) || 0), ctx.mudou()),
    });
    const mexer = (d) => () => {
      b.valor = (Number(b.valor) || 0) + d;
      inp.value = b.valor;
      ctx.mudou();
    };
    return moldura(b, ctx, h('div', { class: 'contador' }, botaoMini('−', 'Diminuir', mexer(-1)), inp, botaoMini('+', 'Aumentar', mexer(1))));
  };

  // ---------- CAPACIDADE DE PESO ----------
  // Capacidade = base definida pela Raça + bônus.
  function capacidadeDe(ficha, b) {
    const base = ficha.base ? Number(ficha.base.capacidade) || 0 : 0;
    return Math.max(0, base + (Number(b.capacidade) || 0));
  }
  function corpoPeso(b, ctx, embutido) {
    const carga = h('span', { class: 'pc-carga' });
    const capEl = h('span', { class: 'pc-cap-txt' });
    const barra = h('div', { class: 'pc-barra' }, h('span', { class: 'pc-enche' }));
    const aviso = h('div', { class: 'pc-aviso' });
    const regra = h('div', { class: 'pc-regra' });
    ctx.registrar(() => {
      const t = pesoTotal(ctx.ficha);
      const m = capacidadeDe(ctx.ficha, b);
      const base = ctx.ficha.base ? Number(ctx.ficha.base.capacidade) || 0 : 0;
      const ex = Number(b.capacidade) || 0;
      carga.textContent = fmtPeso(t);
      capEl.textContent = fmtPeso(m);
      regra.textContent = `Capacidade = base da raça ${base}${ex ? (ex > 0 ? ' + ' : ' − ') + Math.abs(ex) : ''}`;
      const pct = m > 0 ? Math.min(100, (t / m) * 100) : t > 0 ? 100 : 0;
      barra.firstChild.style.width = pct + '%';
      const cheio = t > m;
      barra.classList.toggle('cheio', cheio);
      barra.classList.toggle('quase', !cheio && pct >= 70);
      carga.classList.toggle('cheio', cheio);
      aviso.textContent = cheio ? `Sobrecarregado em ${fmtPeso(t - m)}` : `Ainda cabem ${fmtPeso(m - t)}`;
    });
    const extra = ctx.edit
      ? h(
          'label',
          { class: 'it-peso-in' },
          'Extra fixo ',
          h('input', {
            type: 'number', step: 1, class: 'num', value: Number(b.capacidade) || 0,
            onInput: (e) => ((b.capacidade = parseFloat(e.target.value) || 0), ctx.mudou(), ctx.atualizar()),
          })
        )
      : null;
    const bb = botaoBonus({ nome: b.titulo }, ctx, false);
    return h(
      'div',
      { class: 'peso-corpo' + (embutido ? ' embutido' : '') },
      embutido ? h('h4', { class: 'sub-titulo' }, b.titulo || 'Capacidade de Peso') : null,
      h('div', { class: 'pc-linha' }, carga, h('span', { class: 'pc-sep' }, '/'), capEl),
      barra,
      aviso,
      regra,
      extra,
      h('div', { class: 'pc-acoes' }, h('button', { type: 'button', class: 'btn pequeno', onClick: () => abrirInventario(ctx) }, 'Inventário'), bb)
    );
  }
  R.peso = (b, ctx) => {
    const corpo = corpoPeso(b, ctx, false);
    return moldura(b, ctx, corpo);
  };

  // ---------- INVENTÁRIO (janela) ----------
  // Armas: ficam no bloco "Ataque" (equipadas aparecem no quadro Combate). Itens: bloco "Equipamento".
  const blocoArmas = (ficha) => ficha.blocos.find((x) => x.tipo === 'ataques' && !x.deRaca && x.secaoWiki === 'ataques');
  function blocoItens(ficha) {
    let e = ficha.blocos.find((x) => x.tipo === 'lista' && !x.deRaca && !x.secaoWiki && norm(x.titulo) === 'equipamento');
    if (!e) {
      e = { ...novo('lista'), titulo: 'Equipamento', secaoWiki: '' };
      ficha.blocos.push(e);
    }
    return e;
  }
  // ---------- Acesso rápido (4 espaços de itens) ----------
  const N_RAPIDOS = 4;
  // itens com número de usos (isqueiro 10, óleo 3…): a Wiki diz o máximo, a ficha guarda quantos já foram gastos
  function usosInfo(it) {
    const alvo = it && (it.real || it);
    const e = achaWiki(alvo);
    const max = e && e.usosMax > 0 ? e.usosMax : 0;
    if (!max) return null;
    const gastos = Math.min(max, Math.max(0, Number(alvo.usosGastos) || 0));
    return { max, gastos, restam: max - gastos, gasto: gastos >= max };
  }
  const itemGasto = (it) => { const u = usosInfo(it); return !!(u && u.gasto); };
  const itemUsavel = (it) => !itemGasto(it) && efeitosDoItem(it).some((x) => x.tipo === 'Remover condição' || valorOk(x.valor));
  // espaço vazio quando o item acabou (foi usado) ou saiu do inventário
  function rapidosDe(ficha) {
    const ids = Array.isArray(ficha.rapidos) ? ficha.rapidos : [];
    const itens = blocoItens(ficha).itens || [];
    return Array.from({ length: N_RAPIDOS }, (_, i) => {
      const it = ids[i] ? itens.find((x) => x.id === ids[i]) : null;
      return it || null;
    });
  }
  function colocarRapido(ficha, it, pos) {
    const atuais = rapidosDe(ficha);
    const ids = atuais.map((x) => (x ? x.id : null));
    const antes = ids.indexOf(it.id);
    if (antes >= 0) ids[antes] = null;
    if (pos == null) pos = ids.indexOf(null);
    if (pos < 0) return 'Os 4 espaços de acesso rápido já estão ocupados.';
    ids[pos] = it.id;
    ficha.rapidos = ids;
    return '';
  }
  function tirarRapido(ficha, it) {
    ficha.rapidos = rapidosDe(ficha).map((x) => (x && x.id !== it.id ? x.id : null));
  }
  const tagBonita = (t) => {
    let x = String(t || '').replace(/([a-zà-ú])([A-Z])/g, '$1 $2').trim();
    if (/^item /i.test(x) && x.length > 5) x = x.slice(5);
    return x;
  };
  const resumoEfeitos = (it) => efeitosDoItem(it).filter((x) => x.tipo === 'Remover condição' || valorOk(x.valor)).map((x) => (x.tipo === 'Remover condição' ? `Remove ${nomeAlvoRemocao(x.condicao)}` : x.tipo === 'Condição' ? `${x.condicao || 'Queimadura'} ${x.valor} (${x.rodadas || 1} rod.)` : x.tipo === 'Recurso' ? `+${x.valor} ${x.recurso || 'recurso'}` : `${x.tipo} ${x.valor}`)).join(' · ');
  function escolherParaRapido(ficha, pos, depois) {
    const ja = rapidosDe(ficha).filter(Boolean).map((x) => x.id);
    const lista = (blocoItens(ficha).itens || []).filter((it) => !ja.includes(it.id) && it.nome).sort((a, b) => Number(itemUsavel(b)) - Number(itemUsavel(a))).map((it) => ({ it }));
    let fechar = () => {};
    const corpo = lista.length
      ? h('div', { class: 'tipos' }, lista.map(({ it }) => h('button', { type: 'button', class: 'tipo', onClick: () => { fechar(); const erro = colocarRapido(ficha, it, pos); if (erro) RPG.toast(erro); depois(); } }, h('div', { class: 'tipo-txt' }, h('strong', {}, it.nome), h('small', {}, resumoEfeitos(it))))))
      : h('p', { class: 'vazio' }, 'Nenhum item sobrando. Adicione itens pelo Inventário.');
    fechar = RPG.modal({ titulo: 'Item para o acesso rápido', corpo, botoes: [{ texto: 'Cancelar' }] });
  }
  // Faixa com os 4 espaços. opc: usar(it, bloco), desabilitado(), aoMudar()
  const RAPIDO_PRONTAS = new Set(); // imagens que já foram decodificadas
  function faixaRapida(ficha, opc = {}) {
    const raiz = h('div', { class: 'rapidos' });
    const mudou = () => { if (opc.aoMudar) opc.aoMudar(); desenhar(); };
    const slots = []; // 1.82: só refaz o espaço que mudou; o item novo só entra depois da imagem estar pronta (a faixa não "pisca")
    const versao = [];
    function montar(it, i, off) {
      const alvo = {
        onDragover: (ev) => ev.preventDefault(),
        draggable: it ? 'true' : null,
        onDragstart: (ev) => { ev.dataTransfer.setData('application/x-rapido', String(i)); ev.dataTransfer.effectAllowed = 'move'; },
        onDrop: (ev) => {
          ev.preventDefault();
          const de = ev.dataTransfer.getData('application/x-rapido'); // 1.82: arrastar um espaço do acesso rápido para outro troca os dois
          if (de !== '') {
            const ids = rapidosDe(ficha).map((x) => (x ? x.id : null));
            const j = parseInt(de, 10);
            [ids[j], ids[i]] = [ids[i], ids[j]];
            ficha.rapidos = ids;
            mudou();
            return;
          }
          const id = ev.dataTransfer.getData('text/plain');
          const x = (blocoItens(ficha).itens || []).find((y) => y.id === id);
          if (!x) return;
          const erro = colocarRapido(ficha, x, i);
          if (erro) RPG.toast(erro);
          mudou();
        },
      };
      if (!it) return { sig: 'v', src: '', el: h('button', { type: 'button', class: 'rapido vazio', title: 'Escolher um item para este espaço', onClick: () => escolherParaRapido(ficha, i, mudou), ...alvo }, h('span', { class: 'mais' }, '+'), h('small', {}, 'vazio')) };
      const src = imagemDoItem(it);
      const util = itemUsavel(it);
      const pre = estadoCustos(ficha, it);
      const sig = [it.id, it.nome, off, pre.ok, pre.motivo, util, itemGasto(it), (usosInfo(it) || {}).restam, src ? src.length + src.slice(-24) : '', JSON.stringify(fxDoItem(it) || ''), it.tag, resumoEfeitos(it)].join('|');
      const el = h(
        'div',
        { class: 'rapido cheio' + (util ? '' : ' ferramenta') + (itemGasto(it) ? ' item-gasto' : '') + (pre.ok ? '' : ' sem-custo') + (src ? ' com-img' : '') + (off ? ' off' : '') + propsCor(it.tag, entradaDoItem(it)).class, style: propsCor(it.tag, entradaDoItem(it)).style || null, ...alvo },
        src ? h('div', { class: 'acao-img', style: `background-image:url("${String(src).replace(/"/g, '%22')}")` }) : null,
        ...(src ? RPG.fxCamadas(fxDoItem(it)) : []),
        h('div', { class: 'acao-veu' }),
        h('button', { type: 'button', class: 'rapido-usar', disabled: off || !util, title: !pre.ok ? pre.motivo : src ? '' : util ? resumoEfeitos(it) || 'Usar' : 'Ferramenta: serve de requisito para outros itens', onClick: () => opc.usar && opc.usar(it, blocoItens(ficha)) }, h('strong', {}, it.nome), h('small', {}, !pre.ok ? pre.motivo : util ? resumoEfeitos(it) : '🔧 ferramenta')),
        usosInfo(it) ? h('span', { class: 'usos-chip' + (itemGasto(it) ? ' gasto' : ''), title: 'Usos restantes' }, itemGasto(it) ? 'GASTO' : usosInfo(it).restam + '/' + usosInfo(it).max) : null,
        src ? h('div', { class: 'rapido-carta', 'aria-hidden': 'true' }, h('img', { src, alt: '' }), ...RPG.fxCamadas(fxDoItem(it)), h('div', { class: 'rapido-carta-veu' }), h('strong', {}, it.nome), h('small', {}, util ? resumoEfeitos(it) : 'ferramenta')) : null,
        h('button', { type: 'button', class: 'rapido-x', title: 'Tirar do acesso rápido', 'aria-label': 'Tirar do acesso rápido', onClick: () => { tirarRapido(ficha, it); mudou(); } }, '✕')
      );
      return { sig, src, el };
    }
    function desenhar() {
      const off = opc.desabilitado ? !!opc.desabilitado() : false;
      rapidosDe(ficha).forEach((it, i) => {
        const feito = montar(it, i, off);
        if (slots[i] && slots[i].sig === feito.sig) return;
        const v = (versao[i] = (versao[i] || 0) + 1);
        const colocar = () => {
          if (versao[i] !== v) return;
          const ant = slots[i] && slots[i].el;
          if (ant && ant.parentNode === raiz) raiz.replaceChild(feito.el, ant); else raiz.append(feito.el);
          slots[i] = { sig: feito.sig, el: feito.el };
        };
        if (feito.src && !RAPIDO_PRONTAS.has(feito.src) && slots[i]) {
          const im = new Image();
          im.src = feito.src;
          const fim = () => { RAPIDO_PRONTAS.add(feito.src); colocar(); };
          (im.decode ? im.decode() : Promise.resolve()).then(fim, fim);
        } else colocar();
      });
    }
    desenhar();
    return raiz;
  }
  function quadroRapidos(ficha, opc = {}) {
    return h('section', { class: 'rapidos-quadro' }, h('div', { class: 'bat-acoes-t' }, '⚡ Acesso rápido ', h('small', {}, '(clique para usar)'), ...(opc.extra ? [opc.extra] : [])), faixaRapida(ficha, opc));
  }

  function abrirInventario(ctx) {
    const corpo = h('div', { class: 'inv' });
    RPG.modal({
      titulo: 'Inventário',
      corpo,
      botoes: [{ texto: 'Fechar', tipo: 'primario' }],
      aoFechar: () => ctx.refazer(),
    });
    const caixas = document.querySelectorAll('.modal-fundo .modal');
    if (caixas.length) caixas[caixas.length - 1].classList.add('largo', 'inv-largo');
    montarInventario(ctx, corpo);
  }
  // o inventário completo (usado na janela e direto na aba Inventário da ficha)
  function montarInventario(ctx, corpo) {
    const ficha = ctx.ficha;

    function desenhar() {
      const armas = blocoArmas(ficha);
      const itens = blocoItens(ficha);
      const cap = ficha.blocos.find((x) => x.tipo === 'peso');
      const m = cap ? capacidadeDe(ficha, cap) : null;
      const rapidoIds = rapidosDe(ficha).filter(Boolean).map((x) => x.id);
      const totalEl = h('div', { class: 'inv-total' });
      const barraEl = h('div', { class: 'inv-barra' }, h('span', {}));
      function atualizaTotal() {
        const t2 = pesoTotal(ficha);
        totalEl.textContent = m != null ? `Carga ${fmtPeso(t2)} / ${fmtPeso(m)}` : `Carga ${fmtPeso(t2)}`;
        const cheio = m != null && t2 > m;
        totalEl.classList.toggle('cheio', cheio);
        barraEl.classList.toggle('cheio', cheio);
        barraEl.classList.toggle('quase', !cheio && m > 0 && t2 / m >= 0.8);
        barraEl.firstChild.style.width = (m > 0 ? Math.min(100, (t2 / m) * 100) : t2 > 0 ? 100 : 0) + '%';
      }
      atualizaTotal();
      const carta = (it, bloco, ehArma) => {
        const src = imagemDoItem(it);
        const usavel = !ehArma && itemUsavel(it);
        const livre = !ehArma && !it.wikiId;
        const tg = norm(it.tag);
        const tipo = ehArma ? (tg === 'defesa' ? 'defesa' : tg === 'efeito' ? 'efeito' : 'ataque') : usavel ? 'efeito' : 'neutro';
        const noRapido = rapidoIds.includes(it.id);
        return h(
          'div',
          {
            class: 'inv-card ' + tipo + (itemGasto(it) ? ' item-gasto' : '') + (src ? ' com-img' : '') + (it.equipado ? ' equipada' : '') + propsCor(it.tag, entradaDoItem(it)).class, style: propsCor(it.tag, entradaDoItem(it)).style || null,
            draggable: !ehArma ? 'true' : 'false',
            onDragstart: (ev) => { if (!ehArma) ev.dataTransfer.setData('text/plain', it.id); },
          },
          src ? h('div', { class: 'acao-img', style: `background-image:url("${String(src).replace(/"/g, '%22')}")` }) : null,
          ...(src ? RPG.fxCamadas(fxDoItem(it)) : []),
          h('div', { class: 'acao-veu' }),
          h('div', { class: 'inv-card-topo' }, it.tag ? h('span', { class: 'inv-tag' }, tagBonita(it.tag)) : null, it.equipado ? h('span', { class: 'inv-eq' }, '✓ Equipada') : noRapido ? h('span', { class: 'inv-q', title: 'No acesso rápido' }, '⚡') : null),
          livre
            ? entrada(it.nome, { class: 'it-nome inv-card-in', placeholder: 'Nome do item', onInput: (e) => ((it.nome = e.target.value), ctx.mudou()) })
            : h('strong', { class: 'inv-card-nome' }, it.nome || 'Sem nome'),
          usavel ? h('small', { class: 'inv-card-fx' }, resumoEfeitos(it)) : null,
          usosInfo(it) ? h('span', { class: 'usos-chip' + (itemGasto(it) ? ' gasto' : ''), title: 'Usos restantes' }, itemGasto(it) ? 'GASTO' : 'Usos ' + usosInfo(it).restam + '/' + usosInfo(it).max) : null,
          livre
            ? h('label', { class: 'it-peso-in' }, 'Peso ', h('input', { type: 'number', min: 0, step: 0.1, class: 'num', value: it.peso || '', onInput: (e) => { const n = parseFloat(e.target.value); if (n > 0) it.peso = n; else delete it.peso; ctx.mudou(); atualizaTotal(); } }))
            : it.peso > 0 ? h('span', { class: 'inv-peso' }, 'Peso ' + fmtPeso(it.peso)) : null,
          h(
            'div',
            { class: 'inv-acoes' },
            usavel ? h('button', { type: 'button', class: 'btn pequeno', title: efeitosDoItem(it).map((x) => `${x.tipo} ${x.valor} (${textoDur(x)})`).join(' · '), onClick: () => { const r = usarItem(ficha, it, bloco); ctx.mudou(); RPG.toast(r.bloqueado ? r.msgs[0] : `${it.nome}: ${r.msgs.join(', ') || 'usado'}.`); desenhar(); } }, 'Usar') : null,
            it.implanteDe ? h('button', { type: 'button', class: 'btn pequeno', title: 'Precisa de uma Mesa de Reparos e de um mecânico', onClick: () => instalarImplante(ctx, it, desenhar) }, '🔧 Instalar') : null,
            ehArma ? h('button', { type: 'button', class: 'btn pequeno' + (it.equipado ? ' ativo' : ''), onClick: () => { if (!it.equipado && vagasDeCombate(ficha) <= 0) return RPG.toast('Os 4 espaços de combate já estão ocupados. Desequipe um antes.'); it.equipado = !it.equipado; ctx.mudou(); desenhar(); } }, it.equipado ? 'Desequipar' : 'Equipar') : null,
            !ehArma ? h('button', { type: 'button', class: 'btn pequeno' + (noRapido ? ' ativo' : ''), title: noRapido ? 'Tirar do acesso rápido' : 'Colocar no acesso rápido', onClick: () => { if (noRapido) tirarRapido(ficha, it); else { const erro = colocarRapido(ficha, it); if (erro) return RPG.toast(erro); } ctx.mudou(); desenhar(); } }, '⚡') : null,
            botaoMini('✕', 'Remover do inventário', async () => {
              if (!(await RPG.confirmar(`Remover "${it.nome || 'item'}" do inventário?`, 'Remover'))) return;
              bloco.itens.splice(bloco.itens.indexOf(it), 1);
              reverterBonus(ficha, it);
              ctx.mudou();
              desenhar();
            }, 'perigo')
          )
        );
      };
      const adicionar = (txt, aoClicar) => h('button', { type: 'button', class: 'inv-card inv-add', onClick: aoClicar }, h('span', { class: 'mais' }, '+'), h('span', {}, txt));
      const listaArmas = (armas && armas.itens) || [];
      const listaMagias = (blocoMagias(ficha) || { itens: [] }).itens;
      corpo.replaceChildren(
        h('div', { class: 'inv-carga-bloco' }, totalEl, barraEl),
        h('div', { class: 'inv-secao' }, h('h4', { class: 'sub-titulo' }, '⚡ Acesso rápido ', h('small', {}, '(arraste um item até aqui, ou use o botão ⚡ da carta; ferramentas como o Detonador também ficam aqui)')), faixaRapida(ficha, { usar: (it, bloco) => { const r = usarItem(ficha, it, bloco); ctx.mudou(); RPG.toast(`${it.nome}: ${r.msgs.join(', ') || 'usado'}.`); desenhar(); }, aoMudar: () => ctx.mudou() })),
        h('div', { class: 'inv-layout' }, h('div', { class: 'inv-col-a' },
        h('div', { class: 'inv-secao' },
          h('h4', { class: 'sub-titulo' }, `🗡️ Armas e armaduras · ${listaArmas.length}`, h('small', {}, ' (as equipadas ocupam os 4 espaços de Habilidades de Combate)')),
          h('div', { class: 'inv-grade' }, ...listaArmas.map((it) => carta(it, armas, true)),
            armas ? adicionar('Da Wiki', async () => { await adicionarDaWiki(armas, { ...ctx, refazer: desenhar, atualizar: () => {} }, desenhar, { equipado: false }, true); desenhar(); }) : null)
        ),
        h('div', { class: 'inv-secao' },
          h('h4', { class: 'sub-titulo' }, `✨ Magias · ${listaMagias.length}`, h('small', {}, ' (as equipadas dividem os 4 espaços de Habilidades de Combate com as armas)')),
          h('div', { class: 'inv-grade' }, ...listaMagias.map((it) => carta(it, blocoMagias(ficha), true)),
            adicionar('Da Wiki', async () => { const mg = blocoMagias(ficha, true); await adicionarDaWiki(mg, { ...ctx, refazer: desenhar, atualizar: () => {} }, desenhar, { equipado: false }); desenhar(); }))
        ),
        ), h('div', { class: 'inv-col-b' },
        h('div', { class: 'inv-secao' },
          h('h4', { class: 'sub-titulo' }, `🎒 Equipamento e itens · ${itens.itens.length}`),
          h('div', { class: 'inv-grade' }, ...itens.itens.map((it) => carta(it, itens, false)),
            adicionar('Da Wiki', async () => { const fonte = Object.assign(Object.create(itens), { secaoWiki: 'ataques', categoriaWiki: 'itens' }); await adicionarDaWiki(fonte, { ...ctx, refazer: desenhar, atualizar: () => {} }, desenhar, undefined, true); desenhar(); }),
            adicionar('Item em branco', () => { itens.itens.push({ id: uid(), nome: '', descricao: '' }); ctx.mudou(); desenhar(); const ins = corpo.querySelectorAll('.inv-card-in'); if (ins.length) ins[ins.length - 1].focus(); }))
        )))
      );
    }
    desenhar();
  }

  // Itens que o personagem carrega (armas + equipamento), para a tela de Inventário da equipe
  function itensDoInventario(ficha) {
    const lista = [];
    const armas = blocoArmas(ficha);
    for (const it of (armas && armas.itens) || []) lista.push({ it, tipo: 'arma' });
    const gear = ficha.blocos.find((x) => x.tipo === 'lista' && !x.deRaca && !x.secaoWiki && norm(x.titulo) === 'equipamento');
    for (const it of (gear && gear.itens) || []) lista.push({ it, tipo: 'item' });
    return lista;
  }
  function cargaDe(ficha) {
    const cap = ficha.blocos.find((x) => x.tipo === 'peso');
    return { total: pesoTotal(ficha), max: cap ? capacidadeDe(ficha, cap) : null };
  }

  // ---------- quadros que juntam blocos ----------
  // Traços: Positivos e Negativos num quadro só
  function quadroTracos(pos, neg, ctx) {
    const col = (bl, nome) => h('div', { class: 'tracos-col' }, h('h4', { class: 'sub-titulo' }, nome), corpoLista(bl, ctx));
    const sec = h('section', { class: 'bloco bloco-tracos' }, h('div', { class: 'bloco-topo' }, h('div', { class: 'bloco-titulos' }, h('h3', {}, 'Traços'))), h('div', { class: 'tracos-cols' }, col(pos, 'Positivos'), col(neg, 'Negativos')));
    sec.style.gridColumn = 'span 6';
    return sec;
  }
  // ---------- Combate: até 4 espaços de ataque/defesa ----------
  // Os espaços são: o ataque/defesa que a raça deu + as armas/armaduras equipadas no Inventário. Máximo 4.
  const MAX_ACOES = 4;
  // Cor da carta: a da própria entrada, senão a da tag (escolhida na Wiki), senão o padrão de algumas tags
  const COR_TAG_PADRAO = { cura: '#2dd4bf' };
  const chaveTag = (t) => norm(t).replace(/[^a-z0-9]/g, '');
  // raridade (como no BG3): muda a borda, o brilho e o nome da carta
  const RARIDADES = { incomum: { nome: 'Incomum', cor: '#5fc46a' }, rara: { nome: 'Rara', cor: '#4c9bff' }, epica: { nome: 'Épica', cor: '#b074ff' }, lendaria: { nome: 'Lendária', cor: '#ff9a2e' } };
  function corTag(tag, ent) {
    if (ent && /^#[0-9a-f]{6}$/i.test(ent.corCard || '')) return ent.corCard;
    const k = chaveTag(tag);
    if (!k) return '';
    const cf = (RPG.getCamp && RPG.getCamp() && RPG.getCamp().config) || {};
    return (cf.coresTags && cf.coresTags[k]) || COR_TAG_PADRAO[k] || '';
  }
  const entradaDoItem = (it) => entradaWiki(it) || it;
  // devolve { class, style } para pôr no elemento da carta (vazio se a cor for a padrão)
  function propsCor(tag, ent) {
    const c = corTag(tag, ent);
    const rar = ent && RARIDADES[ent.raridade];
    const cls = (c ? ' cor-tag' : '') + (rar ? ' rar rar-' + ent.raridade : '');
    const sty = (c ? `--cor-tag:${c};` : '') + (rar ? `--rar:${rar.cor};` : '');
    return { class: cls, style: sty };
  }
  const ehAcaoTag = (it) => ['ataque', 'defesa', 'efeito', 'especial'].includes(norm(it.tag));
  // "Usar em combate" (escolha na Wiki): true = sempre vai para as Habilidades de Combate, false = nunca, vazio = decide a tag
  function combateDe(it) {
    const e = entradaWiki(it);
    const v = e && e.combate !== undefined ? e.combate : it && it.combate;
    return v === true || v === false ? v : null;
  }
  const vaiParaCombate = (it) => {
    const c = combateDe(it);
    return c === null ? ehAcaoTag(it) : c;
  };
  // Especial = tag de habilidade com cor própria. Sem Dano, age como Efeito.
  const ehEspecial = (it) => norm(it && it.tag) === 'especial';
  const ehEfeitoTag = (it) => norm(it.tag) === 'efeito' || ((ehEspecial(it) || !ehAcaoTag(it)) && !danoExpr(it.campos) && !reducaoExpr(it.campos));
  // habilidade passiva: não se usa (não gasta a rodada); os efeitos dela disparam sozinhos
  const ehPassiva = (it) => { const e = it ? entradaWiki(it) : null; return !!(e ? e.passiva : it && it.passiva); };
  const tipoDaAcao = (it) => (norm(it.tag) === 'defesa' ? 'defesa' : 'ataque');
  const numDoCampo = (campos, ...rotulos) => {
    const c = (campos || []).find((k) => rotulos.includes(norm(k.rotulo)));
    const m = c && /\d+/.exec(String(c.valor));
    return m ? parseInt(m[0], 10) : 0;
  };
  // Valores com dado: "1d4", "2d6+1", "1d8-1" (ou só um número). A rolagem acontece na hora de usar.
  function exprDoTexto(txt) {
    const t = String(txt == null ? '' : txt).replace(/\s+/g, '').toLowerCase();
    const d = /\d*d\d+(?:[+-]\d+)*/.exec(t);
    if (d) return d[0];
    const n = /\d+/.exec(t);
    return n && parseInt(n[0], 10) > 0 ? n[0] : '';
  }
  const valorOk = (v) => (typeof v === 'string' ? exprDoTexto(v) !== '' : Number(v) > 0);
  const exprDe = (campos, ...rotulos) => {
    const c = (campos || []).find((k) => rotulos.includes(norm(k.rotulo)));
    return c ? exprDoTexto(c.valor) : '';
  };
  // sorteia a expressão; o resultado nunca fica abaixo de 0
  function rolarExpr(expr) {
    if (!expr) return { total: 0, texto: '' };
    if (/^\d+$/.test(expr)) return { total: parseInt(expr, 10), texto: '' };
    const r = RPG.dados.rolar(expr);
    if (!r) return { total: 0, texto: '' };
    const total = Math.max(0, r.total);
    return { total, texto: `${expr} → ${total}` };
  }
  const danoExpr = (campos) => exprDe(campos, 'dano');
  const reducaoExpr = (campos) => exprDe(campos, 'defesa', 'reducao', 'protecao');
  const danoDe = (campos) => numDoCampo(campos, 'dano');
  // quanto uma defesa reduz do dano (campo "Defesa" ou "Redução")
  const reducaoDe = (campos) => numDoCampo(campos, 'defesa', 'reducao', 'protecao');
  function slotsCombate(ficha) {
    const lista = [];
    // da raça: tudo de uma lista de ataques, ou itens de qualquer lista com a tag Ataque/Defesa (ex.: Pele Rubra, do Controle Rubro)
    for (const bl of ficha.blocos) if (bl.deRaca && Array.isArray(bl.itens)) for (const it of bl.itens) {
        const c = combateDe(it);
        if (c === false) continue;
        if (c === true || bl.tipo === 'ataques' || ehAcaoTag(it)) lista.push(it);
      }
    const armas = blocoArmas(ficha);
    for (const it of (armas && armas.itens) || []) if (it.equipado) lista.push(it);
    for (const it of (blocoMagias(ficha) || { itens: [] }).itens) if (it.equipado) lista.push(it);
    const ord = ficha.ordemCombate || []; // 1.82: ordem escolhida arrastando os cards na ficha
    if (ord.length) {
      const pos = (it) => { const k = ord.indexOf(it.id); return k < 0 ? 1000 + lista.indexOf(it) : k; };
      lista.sort((a, b) => pos(a) - pos(b));
    }
    return lista.slice(0, MAX_ACOES).map((it0) => { const it = projetar(it0); return { it, tipo: tipoDaAcao(it) }; });
  }
  const vagasDeCombate = (ficha) => MAX_ACOES - slotsCombate(ficha).length;
  // Quadro 2x2 (estilo Pokémon); aqui só mostra. Na Batalha, os mesmos espaços viram botões.
  // opc.ligarAjuda(el, x): se existir, cada ação ganha um "?" no canto; quem chama liga o que acontece ao passar o mouse
  // Na Ficha a arte da habilidade ocupa a altura toda do cartão e a largura segue a proporção da imagem
  // (assim ela aparece inteira e sem faixas dos lados).
  const razaoArte = new Map();
  function arteAcao(src) {
    const d = h('div', { class: 'acao-img', style: `background-image:url("${String(src).replace(/"/g, '%22')}")` });
    const aplicar = (r) => { const c = d.closest('.acao'); if (c) c.style.setProperty('--arte', Math.round(Math.max(70, Math.min(300, 200 * r))) + 'px'); };
    if (razaoArte.has(src)) Promise.resolve().then(() => aplicar(razaoArte.get(src)));
    else { const im = new Image(); im.onload = () => { if (im.naturalHeight) { razaoArte.set(src, im.naturalWidth / im.naturalHeight); aplicar(razaoArte.get(src)); } }; im.src = src; }
    return d;
  }
  // contadores de efeitos personalizados: guardados em ficha.contagem["idDaHabilidade:posição"] (-1 = acabou)
  const baseContagem = (acao) => (acao.item && acao.item.id) || acao.id || acao.nome;
  const contagemDe = (dono, acao, idx) => Math.max(-1, Number(((dono && dono.contagem) || {})[baseContagem(acao) + ':' + idx]) || 0);
  function gradeAcoes(acoes, aoClicar, opc = {}) {
    const caixas = [];
    for (let i = 0; i < (opc.um ? 1 : MAX_ACOES); i++) {
      const x = acoes[i];
      if (!x) {
        caixas.push(h('div', { class: 'acao-caixa' }, h('div', { class: 'acao vazia' }, h('span', {}, 'Espaço livre'))));
        continue;
      }
      const defesa = x.tipo === 'defesa';
      const valor = defesa ? reducaoExpr(x.campos) : danoExpr(x.campos);
      const ativo = opc.ficha ? (opc.ficha.efeitos || []).find((ef) => ef.fonte === x.id) : opc.efeitos ? opc.efeitos.find((ef) => ef.fonte === x.id) : null;
      let cust = opc.ficha && x.item ? estadoCustos(opc.ficha, x.item) : null;
      if (opc.previa && x.item) {
        // prévia na Wiki: mostra os custos como etiquetas, sem checar ficha nenhuma
        try {
          const falsa = { nome: '', blocos: [], ouro: 1e9, efeitos: [], recargas: {}, usos: {} };
          const r = estadoCustos(falsa, x.item);
          cust = { itens: r.itens.map((c) => ({ ...c, ok: true })), ok: true, motivo: '' };
        } catch (err) { cust = null; }
      }
      const temCusto = cust && cust.itens.length;
      const semPagar = temCusto && !cust.ok;
      const cor = x.especial ? 'especial' : x.efeito ? 'efeito' : defesa ? 'defesa' : 'ataque';
      const rotulo = x.especial ? 'Especial' : x.efeito ? 'Efeito' : defesa ? 'Defesa' : 'Ataque';
      const mostraValor = !!valor;
      const ativoClasse = ativo ? ' efeito-ativo ef-' + (ativo.tipo === 'Roubo de Vida' ? 'roubo' : 'cura') + (ativo.restam <= 1 && ativo.dur === 'rodadas' ? ' ultima' : '') : '';
      const textoAtivo = ativo ? (ativo.tipo === 'Roubo de Vida' ? `Roubo de vida ${ativo.valor}%` : ativo.cond || ativo.tipo !== 'Cura' ? `${ativo.nome}${ativo.valor ? ' ' + (ativo.expr ? '+' + ativo.expr : (ativo.valor > 0 ? '+' : '') + ativo.valor) : ''}` : `Cura ${ativo.valor}/rodada`) : '';
      const img = x.item ? imagemDoItem(x.item) : x.imagem || '';
      const campos = (x.campos || []).filter((k) => k.valor);
      const tipoDano = (campos.find((k) => norm(k.rotulo) === 'tipo de dano') || {}).valor || '';
      const extras = campos.filter((k) => !['dano', 'defesa', 'reducao', 'protecao', 'tipo de dano'].includes(norm(k.rotulo)));
      const cds = x.item ? efeitosExtraDe(x.item) : [...(x.condicao ? [x.condicao] : []), ...(x.efeitosExtra || [])];
      const passiva = x.item ? ehPassiva(x.item) : false;
      const clicavel = aoClicar && !passiva;
      const el = h(
        clicavel ? 'button' : 'div',
        { class: 'acao ' + (passiva ? 'passiva ' : '') + cor + (x.item ? propsCor(x.item.tag, entradaDoItem(x.item)).class : '') + (img ? ' com-img' : '') + (opc.escolhida === x.id ? ' escolhida' : '') + (semPagar ? ' sem-custo' : '') + ativoClasse, style: (x.item && propsCor(x.item.tag, entradaDoItem(x.item)).style) || null, ...(clicavel ? { type: 'button', disabled: !!opc.travado, onClick: () => aoClicar(x) } : {}) },
        img ? arteAcao(img) : null,
        ...(img ? RPG.fxCamadas(x.item ? fxDoItem(x.item) : x.imagemFx) : []),
        h('div', { class: 'acao-veu' }),
        h('strong', { class: 'acao-nome', title: rotulo }, x.nome || 'Sem nome'),
        passiva ? h('span', { class: 'acao-passiva', title: 'Passiva: funciona sozinha, não precisa (nem dá) para usar' }, 'PASSIVA') : null,
        extras.length ? h('div', { class: 'acao-extras' }, extras.map((k) => h('span', { class: 'acao-chip', title: k.rotulo }, k.valor))) : x.campos ? null : x.extra ? h('small', { class: 'acao-extra' }, x.extra) : null,
        mostraValor ? h('div', { class: 'acao-dano' }, h('span', {}, defesa ? 'Reduz' : 'Dano'), h('strong', {}, String(valor)), !defesa && tipoDano ? h('span', { class: 'acao-tipo-dano', title: 'Tipo de dano: ' + tipoDano }, iconeDano(tipoDano)) : null) : null,
        cds.length ? h('div', { class: 'acao-conds' }, ...cds.slice(0, 4).map((cd) => h('span', { class: 'acao-cond icone', title: descreverEfeito(cd) }, `${chipIcone(cd)}${cd.chance < 100 ? ' ' + cd.chance + '%' : ''}`)), cds.length > 4 ? h('span', { class: 'acao-cond icone' }, '+' + (cds.length - 4)) : null) : null,
        cds.some((cd) => cd.contador) ? h('div', { class: 'acao-contagem', title: 'Contadores: ao chegar no número, o efeito dispara' }, ...cds.map((cd, ix) => (cd.contador ? h('span', { class: 'cont-chip' + (contagemDe(opc.ficha, x, ix) >= cd.contador.n ? ' cheio' : '') }, `🔢 ${Math.max(0, contagemDe(opc.ficha, x, ix))}/${cd.contador.n}`) : null)).filter(Boolean)) : null,
        ativo ? h('div', { class: 'acao-faixa', title: `${ativo.nome}: ${textoDur(ativo)}` }, textoAtivo) : null,
        semPagar ? h('div', { class: 'acao-motivo' }, cust.motivo) : null,
        temCusto || ativo || x.chance != null
          ? h(
              'div',
              { class: 'acao-base' },
              h('span', { class: 'acao-custos', title: temCusto ? (cust.ok ? 'Custo para usar' : cust.motivo) : '' }, ...(temCusto ? cust.itens.map((c) => h('span', { class: 'custo-chip' + (c.ok ? '' : ' falta') }, c.txt)) : [])),
              ativo ? h('span', { class: 'acao-contador', title: `${ativo.nome}: ${textoDur(ativo)}` }, '⏳ ' + (ativo.dur === 'rodadas' && ativo.restam < 900 ? ativo.restam : '∞')) : null,
              x.chance != null ? h('span', { class: 'acao-chance' }, x.chance + '%') : null
            )
          : null
      );
      let ajuda = null;
      if (opc.ligarAjuda) {
        ajuda = h('span', { class: 'acao-ajuda', tabindex: '0', role: 'button', 'aria-label': 'Ver detalhes de ' + (x.nome || 'esta ação') }, '?');
        opc.ligarAjuda(ajuda, x);
      }
      // 🔄 virar o card: de graça; usar a face virada já gasta a rodada
      let virar = null;
      const real = x.item ? x.item.real || x.item : null;
      const vv = opc.virar && real ? versoDe(real) : null;
      if (vv) {
        virar = h('button', { type: 'button', class: 'acao-virar' + (real.virado ? ' virado' : ''), title: real.virado ? 'Desvirar o card (volta à frente)' : 'Virar o card: ' + (vv.nome || 'verso'), 'aria-label': 'Virar o card', onClick: (ev) => { ev.stopPropagation(); if (opc.podeVirar && !opc.podeVirar()) return; real.virado = !real.virado; if (!real.virado) delete real.virado; marcarVirada(real); opc.virar(real); } }, iconeVirar());
        { const t0 = animarVirada.get(real); const dec = t0 ? Date.now() - t0 : 9999; if (dec < 450) { el.classList.add('vira-anim'); el.style.animationDelay = -dec + 'ms'; } }
        if (real.virado) el.classList.add('face-verso');
      }
      caixas.push(h('div', { class: 'acao-caixa' }, el, ajuda, virar));
    }
    return h('div', { class: 'acoes-wrap' }, h('div', { class: 'acoes-grade' + (opc.um ? ' um' : '') }, ...caixas));
  }
  const paraAcao = ({ it, tipo }) => ({ id: it.id, nome: it.nome, tipo, item: it, efeito: ehEfeitoTag(it), especial: ehEspecial(it), campos: it.campos, extra: (it.campos || []).filter((k) => !['dano', 'defesa', 'reducao', 'protecao'].includes(norm(k.rotulo)) && k.valor).map((k) => `${k.rotulo}: ${k.valor}`).join(' · ') });
  // 1.77: o card "abre" numa janela grande, com a arte inteira e os detalhes (igual à entrada da Wiki)
  function abrirCartaGrande(id, ficha, ctx) {
    const acha = () => slotsCombate(ficha).map(paraAcao).find((a) => a.id === id);
    const corpo = h('div', { class: 'card-aberto-corpo' });
    let fechar = null;
    const chip = (txt, cls) => h('span', { class: cls }, txt);
    function montar() {
      const x = acha();
      if (!x) { if (fechar) fechar(); return; }
      const e = entradaWiki(x.item);
      const d = e || x.item;
      const campos = d.campos || [];
      const descricao = (e && e.descricao) || '';
      const efeitosLista = efeitosExtraDe(x.item);
      let custos = [];
      try { const st = estadoCustos(ficha, x.item); custos = st && st.itens ? st.itens : []; } catch (err) { custos = []; }
      const tag = d.tag || x.item.tag;
      const peso = d.peso;
      const carta = gradeAcoes([x], null, { ficha, um: true, virar: () => { ctx.mudou(); montar(); } });
      corpo.replaceChildren(
        h('div', { class: 'card-grande' }, carta),
        h(
          'div',
          { class: 'card-detalhes' },
          h('div', { class: 'we-topo' }, h('h3', {}, d.nome || x.nome || 'Sem nome'), tag ? chip(tag, 'tag-chip') : null, peso > 0 ? chip('Peso ' + String(peso).replace('.', ','), 'peso-chip') : null),
          campos.length ? h('div', { class: 'we-campos' }, campos.map((k) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, k.rotulo), h('span', {}, RPG.comBaloes(k.valor))))) : null,
          RPG.bonusAberto(d.bonus),
          descricao ? h('p', { class: 'we-desc' }, descricao) : null,
          efeitosLista.length ? h('div', { class: 'det-sec' }, h('h4', {}, 'Efeitos'), ...efeitosLista.map((cd) => h('div', { class: 'det-efeito' }, h('span', { class: 'det-ef-ic' }, (infoCond(cd.tipo) || { ic: '❔' }).ic), h('div', {}, h('strong', {}, (infoCond(cd.tipo) || { nome: String(cd.tipo) }).nome), h('small', {}, RPG.efeitosJanela.resumo(cd, { semNome: true })))))) : null,
          custos.length ? h('div', { class: 'det-sec' }, h('h4', {}, 'Custo'), h('div', { class: 'det-custos' }, ...custos.map((c) => h('span', { class: 'custo-chip' + (c.ok ? '' : ' falta'), title: c.ok ? '' : c.motivo || '' }, c.txt)))) : null,
          ehPassiva(x.item) ? h('p', { class: 'det-passiva' }, 'Passiva: funciona sozinha, não precisa ser usada.') : null
        )
      );
    }
    montar();
    const nome = (acha() || {}).nome || 'Habilidade';
    fechar = RPG.modal({ titulo: nome, corpo, botoes: [{ texto: 'Fechar', tipo: 'primario' }], classe: 'card-aberto', aoFechar: () => ctx.refazer() });
  }
  function quadroCombate(ficha, ctx) {
    const acoes = slotsCombate(ficha).map(paraAcao);
    const grade = gradeAcoes(acoes, null, { ficha, virar: () => { ctx.mudou(); ctx.refazer(); } });
    // clique no card (fora do botão de virar): ele abre grande
    grade.addEventListener('click', (ev) => {
      if (ev.target.closest('.acao-virar')) return;
      const cx = ev.target.closest('.acao-caixa');
      if (!cx) return;
      const i = [...grade.querySelectorAll('.acao-caixa')].indexOf(cx);
      if (acoes[i]) abrirCartaGrande(acoes[i].id, ficha, ctx);
    });
    grade.addEventListener('keydown', (ev) => {
      if ((ev.key !== 'Enter' && ev.key !== ' ') || ev.target.closest('.acao-virar')) return;
      const cx = ev.target.closest('.acao-caixa');
      const i = cx ? [...grade.querySelectorAll('.acao-caixa')].indexOf(cx) : -1;
      if (i >= 0 && acoes[i]) { ev.preventDefault(); abrirCartaGrande(acoes[i].id, ficha, ctx); }
    });
    // 1.82: arrastar um card sobre outro troca a ordem (fica guardada na ficha)
    const caixas = [...grade.querySelectorAll('.acao-caixa')];
    caixas.forEach((cx, i) => {
      if (acoes[i]) {
        cx.draggable = true;
        cx.addEventListener('dragstart', (ev) => { ev.dataTransfer.setData('application/x-acao', String(i)); ev.dataTransfer.effectAllowed = 'move'; cx.classList.add('arrastando'); });
        cx.addEventListener('dragend', () => { cx.classList.remove('arrastando'); caixas.forEach((c) => c.classList.remove('alvo-solta')); });
      }
      cx.addEventListener('dragover', (ev) => { if (![...ev.dataTransfer.types].includes('application/x-acao')) return; ev.preventDefault(); cx.classList.add('alvo-solta'); });
      cx.addEventListener('dragleave', () => cx.classList.remove('alvo-solta'));
      cx.addEventListener('drop', (ev) => {
        const de = parseInt(ev.dataTransfer.getData('application/x-acao'), 10);
        if (!Number.isFinite(de)) return;
        ev.preventDefault();
        const ids = acoes.map((a) => a.id);
        const [mov] = ids.splice(de, 1);
        ids.splice(Math.min(i, ids.length), 0, mov);
        ficha.ordemCombate = ids;
        ctx.mudou();
        ctx.refazer();
      });
    });
    grade.querySelectorAll('.acao-caixa').forEach((cx, i) => { if (acoes[i]) { cx.setAttribute('tabindex', '0'); cx.setAttribute('role', 'button'); cx.setAttribute('aria-label', 'Abrir o card ' + (acoes[i].nome || '')); } });
    const sec = h(
      'section',
      { class: 'bloco bloco-combate mesa' },
      h('div', { class: 'bloco-topo' }, h('div', { class: 'bloco-titulos' }, h('h3', {}, 'Habilidades de Combate'), null)),
      h('div', { class: 'mesa-tampo' }, h('span', { class: 'mesa-sigilo', 'aria-hidden': 'true' }), grade),
      h('div', { class: 'legenda-acoes' }, h('span', {}, h('i', { style: 'background:#e5484d' }), 'Ataque'), h('span', {}, h('i', { style: 'background:#4a90e2' }), 'Defesa'), h('span', {}, h('i', { style: 'background:#39d353' }), 'Efeito'), h('span', {}, h('i', { style: 'background:#b25be8' }), 'Especial'), h('span', {}, 'Vêm da raça e das armas/armaduras equipadas no Inventário (máximo 4). Clique num card para abri-lo.'))
    );
    sec.style.gridColumn = 'span 6';
    return sec;
  }
  // 1.77: o Acesso rápido agora fica sobre a imagem do personagem
  function quadroRapidosFicha(ficha, ctx) {
    const faixa = faixaRapida(ficha, { usar: (it, bloco) => { const r = usarItem(ficha, it, bloco); ctx.mudou(); RPG.toast(r.bloqueado ? r.msgs[0] : `${it.nome}: ${r.msgs.join(', ') || 'usado'}.`); ctx.refazer(); }, aoMudar: () => ctx.mudou() });
    const sec = h('section', { class: 'bloco mesa bloco-rapidos' }, h('div', { class: 'bloco-topo' }, h('div', { class: 'bloco-titulos' }, h('h3', {}, 'Acesso rápido'), h('span', { class: 'etq' }, 'passe o mouse para ver o card · clique para usar'))), faixa);
    sec.style.gridColumn = 'span 6';
    return sec;
  }

  // ---------- Efeitos de itens (Cura, Armadura, Iniciativa) ----------
  // Instantâneo: acontece na hora. Rodadas / até o fim da batalha: fica em ficha.efeitos até acabar.
  const TIPOS_EFEITO = ['Cura', 'Armadura', 'Iniciativa', 'Dano', 'Remover condição', 'Condição', 'Recurso'];
  // itens que removem condições (ex.: Pomada remove Queimadura). 'todas' = todas as negativas
  const NEGATIVAS = () => Object.keys(CONDICOES).filter((t) => CONDICOES[t].pas || t === 'Dano por rodada');
  function nomeAlvoRemocao(c) {
    if (!c || c === 'todas') return 'condições negativas';
    if (String(c).startsWith('pacote:')) {
      const p = ((RPG.getCamp() || {}).condicoes || []).find((x) => 'pacote:' + x.id === c);
      return p ? p.nome : 'condição';
    }
    return c;
  }
  // quais efeitos ativos esta remoção atinge
  function atingidosPorRemocao(lista, c) {
    const pacote = String(c || '').startsWith('pacote:') ? nomeAlvoRemocao(c) : null;
    return (lista || []).filter((x) => x.cond && (!c || c === 'todas' ? NEGATIVAS().includes(x.tipo) : pacote ? x.nome === pacote : x.tipo === c));
  }
  function efeitosDoItem(it) {
    const e = entradaWiki(it);
    return (e && e.efeitos) || it.efeitos || [];
  }
  const textoDur = (ef) => (ef.dur === 'rodadas' ? `${ef.restam != null ? ef.restam : ef.rodadas || 1} rodada${(ef.restam != null ? ef.restam : ef.rodadas || 1) === 1 ? '' : 's'}` : ef.dur === 'combate' ? 'até o fim da batalha' : 'na hora');
  function itensUsaveis(ficha) {
    const bloco = blocoItens(ficha);
    return (bloco.itens || []).filter((it) => efeitosDoItem(it).some((x) => valorOk(x.valor))).map((it) => ({ it, bloco }));
  }
  function usarItem(ficha, it, bloco, opc = {}) {
    const msgs = [];
    const danos = [];
    const condicoes = [];
    const pre = estadoCustos(ficha, it);
    if (!pre.ok) return { msgs: [pre.motivo], bloqueado: true };
    if (itemGasto(it)) return { msgs: [`${it.nome} já foi todo usado: só serve para vender.`], bloqueado: true };
    // remover condição: se o item só serve para isso e ninguém tem a condição, não gasta o item
    const remocoes = efeitosDoItem(it).filter((x) => x.tipo === 'Remover condição');
    if (remocoes.length && efeitosDoItem(it).every((x) => x.tipo === 'Remover condição') && !remocoes.some((x) => atingidosPorRemocao(ficha.efeitos, x.condicao).length)) {
      return { msgs: [`${ficha.nome} não tem ${nomeAlvoRemocao(remocoes[0].condicao)} para remover.`], bloqueado: true };
    }
    // itens que causam dano (bombas) só fazem sentido na Batalha: nada é gasto fora dela
    if (!opc.batalha && efeitosDoItem(it).some((x) => (x.tipo === 'Dano' || x.tipo === 'Condição') && valorOk(x.valor))) return { msgs: ['Este item age sobre inimigos: só pode ser usado na Batalha.'], bloqueado: true };
    const v = ficha.blocos.find((x) => x.auto === 'vida');
    ficha.efeitos = ficha.efeitos || [];
    for (const ef of efeitosDoItem(it)) {
      if (ef.tipo === 'Remover condição') {
        const alvos = atingidosPorRemocao(ficha.efeitos, ef.condicao);
        for (const a of alvos) ficha.efeitos.splice(ficha.efeitos.indexOf(a), 1);
        msgs.push(alvos.length ? `removeu ${[...new Set(alvos.map((a) => a.nome || a.tipo))].join(', ')}` : `sem ${nomeAlvoRemocao(ef.condicao)} para remover`);
        continue;
      }
      if (!valorOk(ef.valor)) continue;
      const expr = typeof ef.valor === 'string' ? exprDoTexto(ef.valor) : '';
      const roll = expr ? rolarExpr(expr) : { total: Number(ef.valor) || 0, texto: '' };
      const n = roll.total;
      const dado = roll.texto ? `[${roll.texto}] ` : '';
      if (ef.tipo === 'Recurso') {
        const b = blocoRecurso(ficha, ef.recurso);
        if (!b) { msgs.push(`${ficha.nome} não tem "${ef.recurso || '?'}"`); continue; }
        const a = b.marcados;
        b.marcados = modoRecurso(b) === 'enche' ? Math.max(0, a - n) : Math.min(b.total, a + n);
        msgs.push(`${ef.recurso}: ${b.marcados}/${b.total}`);
        continue;
      }
      if (ef.tipo === 'Condição') {
        condicoes.push({ tipo: ef.condicao || 'Queimadura', valor: expr || n, rodadas: Math.max(1, Number(ef.rodadas) || 1), alvo: ef.alvo === 'todos' ? 'todos' : 'um' });
        continue;
      }
      if (ef.tipo === 'Dano') {
        danos.push({ expr: expr || '', n, dado, alvo: ef.alvo === 'todos' ? 'todos' : 'um' });
        continue;
      }
      const ativo = () => ({ id: uid(), nome: it.nome, tipo: ef.tipo, valor: n, ...(expr && /d/.test(expr) ? { expr } : {}), dur: ef.dur === 'rodadas' ? 'rodadas' : 'combate', restam: Math.max(1, Number(ef.rodadas) || 1) });
      if (ef.tipo === 'Cura' && v && ef.dur !== 'instantaneo') {
        const novo = ativo();
        ficha.efeitos.push(novo);
        msgs.push(`${dado}regenera ${expr ? expr : n} de Vida por rodada (${textoDur(novo)})`);
      } else if (ef.tipo === 'Cura' && v) {
        const a = v.marcados;
        v.marcados = Math.min(v.total, v.marcados + n);
        msgs.push(`${dado}recuperou ${v.marcados - a} de Vida`);
      } else if (ef.tipo === 'Armadura' && v && v.extra) {
        if (ef.dur === 'instantaneo') {
          const a = v.extra.marcados;
          v.extra.marcados = Math.min(v.extra.total, a + n);
          msgs.push(`${dado}recuperou ${v.extra.marcados - a} de Armadura`);
        } else {
          v.extra.total += n;
          v.extra.marcados += n;
          const novo = ativo();
          ficha.efeitos.push(novo);
          msgs.push(`${dado}+${n} Armadura (${textoDur(novo)})`);
        }
      } else if (ef.tipo === 'Iniciativa') {
        const novo = ativo();
        ficha.efeitos.push(novo);
        msgs.push(`${dado}+${n} Iniciativa (${textoDur(novo)})`);
      }
    }
    const ui = usosInfo(it);
    if (ui) {
      // item com vários usos: gasta 1 uso e continua na mochila (acabando, fica inútil e só serve para vender)
      (it.real || it).usosGastos = ui.gastos + 1;
      msgs.push(ui.restam - 1 > 0 ? `restam ${ui.restam - 1}/${ui.max} usos` : 'acabou: só serve para vender');
    } else {
      const i = bloco.itens.indexOf(it);
      if (i >= 0) bloco.itens.splice(i, 1);
      desfazerBonus(ficha, it.id);
    }
    recalcularVida(ficha);
    if (RPG.medidores) RPG.medidores.gatilho('usar', it.nome, [ficha], it.tag);
    return { msgs, danos, condicoes };
  }
  // Habilidades com efeito (ex.: Pele Rubra: "[4 contadores] roubo de vida"): usar a habilidade na Batalha liga o efeito por N rodadas
  function efeitoAtivoDe(it) {
    const e = entradaWiki(it);
    return (e && e.efeitoAtivo) || it.efeitoAtivo || null;
  }
  function ativarHabilidade(ficha, it) {
    const ea = efeitoAtivoDe(it);
    if (!ea) return '';
    ficha.efeitos = (ficha.efeitos || []).filter((x) => x.fonte !== it.id);
    const tipo = ea.tipo === 'roubo' ? 'Roubo de Vida' : 'Cura';
    const novo = { id: uid(), fonte: it.id, nome: it.nome, tipo, valor: ea.valor, dur: 'rodadas', restam: ea.rodadas };
    ficha.efeitos.push(novo);
    return tipo === 'Roubo de Vida' ? `${it.nome} ativa: ${ea.valor}% da Vida que o inimigo perder volta para você (${textoDur(novo)}).` : `${it.nome} ativa: regenera ${ea.valor} de Vida por rodada (${textoDur(novo)}).`;
  }
  // roubo de vida: parte do dano em Vida causado ao inimigo vira cura (arredonda para baixo)
  function roubarVida(ficha, danoVida) {
    const v = ficha.blocos.find((x) => x.auto === 'vida');
    if (!v || danoVida <= 0 || v.marcados <= 0) return 0;
    const pct = (ficha.efeitos || []).filter((x) => x.tipo === 'Roubo de Vida').reduce((a, x) => a + x.valor, 0);
    const cura = Math.floor((danoVida * pct) / 100);
    const antes = v.marcados;
    v.marcados = Math.min(v.total, v.marcados + cura);
    return v.marcados - antes;
  }
  function tirarArmaduraTemp(ficha, ef) {
    const v = ficha.blocos.find((x) => x.auto === 'vida');
    if (ef.tipo === 'Armadura temporária' && v && v.extra) {
      v.extra.total = Math.max(0, v.extra.total - ef.valor);
      v.extra.marcados = Math.min(v.extra.marcados, v.extra.total);
    }
  }
  function expirar(ficha, ef) {
    tirarArmaduraTemp(ficha, ef);
    const v = ficha.blocos.find((x) => x.auto === 'vida');
    if (ef.tipo === 'Armadura' && v && v.extra) {
      v.extra.total = Math.max(0, v.extra.total - ef.valor);
      v.extra.marcados = Math.min(v.extra.marcados, v.extra.total);
    }
    ficha.efeitos = (ficha.efeitos || []).filter((x) => x !== ef);
    if (ef.cond) return `${ef.tipo} acabou.`;
    if (ef.tipo === 'Roubo de Vida') return `${ef.nome}: o roubo de vida acabou.`;
    return `${ef.nome}: ${ef.valor > 0 ? '+' : ''}${ef.valor} ${ef.tipo} acabou.`;
  }
  // fim de uma rodada de Batalha: efeitos por rodadas perdem 1
  function passarRodada(ficha) {
    const msgs = [];
    const v = ficha.blocos.find((x) => x.auto === 'vida');
    for (const ef of [...(ficha.efeitos || [])]) {
      // cura contínua: regenera a cada rodada (quem já caiu não levanta)
      if (ef.tipo === 'Cura' && v && v.marcados > 0 && v.marcados < v.total) {
        const a = v.marcados;
        const q = ef.expr ? rolarExpr(ef.expr) : { total: ef.valor, texto: '' };
        v.marcados = Math.min(v.total, a + q.total);
        msgs.push(`${ficha.nome} — ${ef.nome}: ${q.texto ? `[${q.texto}] ` : ''}regenerou ${v.marcados - a} de Vida.`);
      }
      if (ef.dur !== 'rodadas' || ef.cond) continue;
      ef.restam -= 1;
      if (ef.restam <= 0) msgs.push(`${ficha.nome} — ${expirar(ficha, ef)}`);
    }
    if (v && v.marcados > 0) {
      msgs.push(...tickCondicoes(ficha.efeitos || (ficha.efeitos = []), ficha.nome, {
        dano: (n) => {
          const a = v.marcados;
          v.marcados = Math.max(0, a - n);
          return a - v.marcados;
        },
        cura: (n) => {
          const a = v.marcados;
          v.marcados = Math.min(v.total, a + n);
          return v.marcados - a;
        },
        expira: (ef) => tirarArmaduraTemp(ficha, ef),
        imune: (t) => !!imuneCond(fraquezasDaFicha(ficha), t),
      }));
    }
    for (const k of Object.keys(ficha.recargas || {})) {
      ficha.recargas[k] -= 1;
      if (ficha.recargas[k] <= 0) delete ficha.recargas[k];
    }
    recuperarRecursos(ficha, 'rodada');
    return msgs;
  }
  // fim da Batalha: efeitos "até o fim da batalha" acabam
  function fimDoCombate(ficha) {
    ficha.recargas = {};
    ficha.usos = {};
    ficha.contagem = {};
    for (const b of [...ficha.blocos, ...(ficha.magias ? [ficha.magias] : [])]) for (const it of b.itens || []) if (it.virado) delete it.virado;
    const msgs = [...(ficha.efeitos || [])].filter((ef) => ef.dur === 'combate' || ef.cond).map((ef) => `${ficha.nome} — ${expirar(ficha, ef)}`);
    return msgs.concat(recuperarRecursos(ficha, 'batalha'));
  }

  // Ícone do tipo de dano (o nome completo aparece ao passar o mouse)
  const ICONES_DANO = [['corte', '🗡️'], ['cortante', '🗡️'], ['perfur', '🏹'], ['estocada', '🏹'], ['impacto', '🔨'], ['contus', '🔨'], ['esmag', '🔨'], ['fogo', '🔥'], ['queima', '🔥'], ['calor', '🔥'], ['gelo', '❄️'], ['frio', '❄️'], ['eletr', '⚡'], ['choque', '⚡'], ['acido', '🧪'], ['quimic', '🧪'], ['veneno', '☠️'], ['toxic', '☠️'], ['sangr', '🩸'], ['radia', '☢️'], ['psiqu', '🧠'], ['mental', '🧠'], ['sombr', '🌑'], ['trevas', '🌑'], ['sagrad', '✨'], ['luz', '✨'], ['arcano', '🔮'], ['magic', '🔮'], ['bala', '🔫'], ['tiro', '🔫'], ['explos', '💥']];
  const iconeDano = (nome) => {
    const n = norm(nome);
    const par = ICONES_DANO.find(([k]) => n.includes(k));
    return par ? par[1] : '💢';
  };
  // Texto de um efeito ativo ("Pele Rubra: 50% de roubo de vida · 3 rodadas")
  // nos Efeitos ativos: "Acaba em 1 rodada"
  const acabaEm = (ef) => (ef.dur === 'rodadas' ? 'Acaba em ' : '') + textoDur(ef);
  const textoEfeito = (ef) => {
    if (ef.cond) return `${CONDICOES[ef.tipo].ic} ${ef.nome && ef.nome !== ef.tipo ? ef.nome + ' — ' : ''}${ef.tipo}: ${CONDICOES[ef.tipo].txt(ef)} · ${ef.restam >= 900 ? 'até o fim da batalha' : acabaEm(ef)}`;
    return ef.tipo === 'Roubo de Vida' ? `${ef.nome}: ${ef.valor}% de roubo de vida · ${acabaEm(ef)}` : `${ef.nome}: ${ef.expr ? '+' + ef.expr : (ef.valor > 0 ? '+' : '') + ef.valor} ${ef.tipo} · ${acabaEm(ef)}`;
  };
  // ---------- Condições (Veneno, Sangramento…): "Condição ao acertar" ----------
  const qtd = (ef) => ef.expr || ef.valor;
  const CONDICOES = {
    Veneno: { ic: '🧪', pas: 'envenenado', dot: true, rot: 'Vida por rodada', txt: (ef) => `−${qtd(ef)} Vida/rodada` },
    Sangramento: { ic: '🩸', pas: 'sangrando', dot: true, rot: 'Vida por rodada', txt: (ef) => `−${qtd(ef)} Vida/rodada` },
    Queimadura: { ic: '🔥', pas: 'queimado', dot: true, rot: 'Vida por rodada', txt: (ef) => `−${qtd(ef)} Vida/rodada` },
    Lentidão: { ic: '🐌', pas: 'lento', rot: 'Iniciativa perdida', txt: (ef) => `−${ef.valor} Iniciativa` },
    Paralisia: { ic: '⚡', pas: 'paralisado', rot: '% de perder a vez', txt: (ef) => `${ef.valor}% de perder a vez` },
    Sono: { ic: '💤', pas: 'adormecido', rot: '', txt: () => 'perde a vez até sofrer dano' },
    'Aumento de dano': { ic: '⚔️', rot: 'Dano a mais por golpe', mod: true, txt: (ef) => `${ef.valor >= 0 ? '+' : '−'}${Math.abs(ef.valor)} de dano por golpe` },
    'Redução de dano': { ic: '🛡️', rot: 'Dano a menos por golpe sofrido', mod: true, txt: (ef) => `${ef.valor >= 0 ? '−' : '+'}${Math.abs(ef.valor)} no dano sofrido` },
    'Cura por rodada': { ic: '💚', rot: 'Vida por rodada', hot: true, txt: (ef) => `+${qtd(ef)} Vida/rodada` },
    'Dano por rodada': { ic: '☠️', rot: 'Vida por rodada', dot: true, txt: (ef) => `−${qtd(ef)} Vida/rodada` },
    'Armadura temporária': { ic: '🔰', rot: 'Armadura', txt: (ef) => `+${ef.valor} Armadura` },
    'Reflexo de dano': { ic: '🌵', rot: '% do dano devolvido', txt: (ef) => `devolve ${ef.valor}% do dano recebido` },
    Barreira: { ic: '🔮', rot: 'Pontos absorvidos', txt: (ef) => `absorve ${ef.valor} de dano` },
    'Escudo regenerante': { ic: '♨️', regen: true, rot: 'Pontos da barreira (renova a cada rodada)', txt: (ef) => `barreira de ${ef.max || ef.valor} que se renova a cada rodada` },
    Torre: { ic: '🗼', dado: true, rot: 'Dano por rodada (ex.: 1d6)', txt: (ef) => `dispara ${qtd(ef)} de dano no inimigo a cada rodada` },
    'Resistir até o fim': { ic: '🗿', rot: '', txt: () => 'não cai a 0 de Vida (fica com 1)' },
    'Drenar armadura': { ic: '🧲', inst: true, rot: 'Armadura tirada do alvo e dada a quem usou', txt: (ef) => `tira ${qtd(ef)} de Armadura do alvo e dá a quem usou` },
    'Drenar iniciativa': { ic: '🌀', inst: true, rodadas: true, rot: 'Iniciativa tirada do alvo e dada a quem usou', txt: (ef) => `tira ${qtd(ef)} de Iniciativa do alvo e dá a quem usou` },
    'Roubar ouro': { ic: '🪙', inst: true, rot: 'Ouro roubado (ex.: 1d6)', txt: (ef) => `rouba ${qtd(ef)} de ouro da criatura` },
    'Roubar item': { ic: '🎒', inst: true, rot: '', txt: () => 'rouba um item que a criatura derrubaria' },
    Imunidade: { ic: '🧿', contra: true, rot: '', txt: (ef) => `imune a ${ef.contra && ef.contra !== 'todas' ? ef.contra : 'todas as condições ruins'}` },
    'Segunda chance': { ic: '🍀', rot: '', txt: () => 'rola o dano duas vezes e fica com o melhor' },
    Confusão: { ic: '🌀', pas: 'confuso', chanceNoValor: true, rot: '% de chance de atacar a si mesmo', txt: (ef) => `${ef.valor}% de chance de atacar a si mesmo` },
    Armadilha: { ic: '🪤', dado: true, rot: 'Dano ao atacar (ex.: 2d6)', txt: (ef) => `quem atacar cai na armadilha e leva ${qtd(ef)} de dano (uma vez)` },
    'Contra-ataque': { ic: '↩️', dado: true, rot: 'Dano devolvido (ex.: 1d6)', txt: (ef) => `ao receber dano, contra-ataca com ${qtd(ef)} de dano` },
    Atordoamento: { ic: '💫', pas: 'atordoado', rot: '', txt: () => 'perde a vez (não acorda com dano)' },
    Esquiva: { ic: '👻', chanceNoValor: true, rot: '% de chance de evitar o dano', txt: (ef) => `${ef.valor}% de chance de evitar o dano` },
    'Sangria vampírica': { ic: '🧛', inst: true, rot: 'Vida tirada do alvo e dada a quem usou', txt: (ef) => `tira ${qtd(ef)} de Vida do alvo (ignora a Armadura) e dá a quem usou` },
    'Dano imediato': { ic: '💥', inst: true, rot: 'Dano (ex.: 2d6)', txt: (ef) => `causa ${qtd(ef)} de dano na hora` },
    'Cura imediata': { ic: '💖', inst: true, rot: 'Vida recuperada (ex.: 1d6)', txt: (ef) => `recupera ${qtd(ef)} de Vida na hora` },
    Antídoto: { ic: '💊', inst: true, rot: '', txt: () => 'remove Veneno, Sangramento e outras condições ruins' },
    'Corroer armadura': { ic: '🧪', inst: true, rot: 'Armadura destruída', txt: (ef) => `destrói ${qtd(ef)} de Armadura do alvo` },
    'Roubo de Vida': { ic: '🩸', rot: '% do dano causado que volta como Vida', txt: (ef) => `${ef.valor}% do dano causado volta como Vida` },
    Ressurreição: { ic: '✨', rot: 'Vida ao voltar', txt: (ef) => `volta com ${ef.valor} de Vida ao cair` },
    'Veneno cumulativo': { ic: '☣️', pas: 'gravemente envenenado', dot: true, acumula: true, rot: 'Vida por rodada que cada golpe soma (máx. 10)', txt: (ef) => `−${qtd(ef)} Vida/rodada (cada novo golpe soma mais)` },
    Controle: { ic: '🪆', pas: 'controlado', rot: '', txt: () => 'o jogador escolhe as ações dele' },
    'Elo de dano': { ic: '🔗', pas: 'ligado por um elo', rot: '% do dano repassado aos outros inimigos', txt: (ef) => `${ef.valor}% do dano que sofrer também atinge os outros inimigos` },
    'Elo protetor': { ic: '🪢', pas: 'ligado a um aliado', rot: '% do dano recebido que vai para o aliado invocado', txt: (ef) => `${ef.valor}% do dano que sofrer vai para um aliado invocado` },
    'Duplo de Pano': { ic: '🧸', pas: 'protegido por um duplo', rot: '', txt: () => 'um duplo de pano toma o primeiro golpe que o derrubaria (e se rasga)' },
    'Aliado invocado': { ic: '🤝', invoca: true, rot: 'Rodadas em campo (0 = até cair)', txt: (ef) => `invoca um aliado${ef.valor ? ' por ' + ef.valor + ' rodada(s)' : ''}` },
    Agarrado: { ic: '✊', pas: 'agarrado', rot: '% de se soltar por rodada', txt: (ef) => `não pode trocar de lugar; ${ef.valor}% de se soltar por rodada` },
    Marcado: { ic: '🎯', pas: 'marcado', mod: true, rot: 'Dano a mais por golpe sofrido', txt: (ef) => `+${ef.valor} no dano sofrido (marcado como presa)` },
    'Drenar recurso': { ic: '🔋', inst: true, rot: 'Pontos tirados do recurso do alvo', txt: (ef) => `tira ${qtd(ef)} de ${ef.recurso || 'um recurso'} do alvo e dá a quem usou` },
    'Bônus de Iniciativa': { ic: '💨', rot: '± Iniciativa', txt: (ef) => `${ef.valor > 0 ? '+' : ''}${ef.valor} Iniciativa` },
  };
  const condicaoDe = (it) => {
    const e = entradaWiki(it);
    return (e && e.condicao) || (it && it.condicao) || null;
  };
  // todos os efeitos que uma ação aplica: a condição + os efeitos personalizados
  const efeitosExtraDe = (it) => {
    const e = entradaWiki(it);
    const d = e || it || {};
    return [...(d.condicao ? [d.condicao] : []), ...(d.efeitosExtra || [])];
  };
  // a barreira absorve o dano antes da Armadura e da Vida; some ao zerar
  function absorverBarreira(efs, n) {
    let abs = 0;
    for (const ef of [...efs.filter((x) => x.cond && (x.tipo === 'Barreira' || x.tipo === 'Escudo regenerante'))]) {
      const t = Math.min(ef.valor, n - abs);
      ef.valor -= t;
      abs += t;
      if (ef.valor <= 0 && !ef.max) efs.splice(efs.indexOf(ef), 1);
    }
    return abs;
  }
  // quem cai com Ressurreição volta uma vez com N de Vida (o efeito é consumido)
  function tirarRessurreicao(efs) {
    const ef = efs.find((x) => x.cond && x.tipo === 'Ressurreição');
    if (ef) efs.splice(efs.indexOf(ef), 1);
    return ef ? ef.valor : 0;
  }
  const somaMod = (lista, tipo) => (lista || []).filter((x) => x.cond && x.tipo === tipo).reduce((a, x) => a + x.valor, 0);
  const sortearChance = (pct) => pct == null || pct >= 100 || Math.random() * 100 < pct;
  // cria (ou renova) a condição na lista de efeitos de quem foi atingido
  // nome, ícone e verbo de uma condição (as de fábrica ou as "Minhas condições")
  const GANHOS = ['Fúria', 'Armadura ganha', 'Iniciativa ganha'];
  // card limpo: só o ícone do efeito (com o momento em que dispara); o texto completo fica no "?" e no balão
  const chipIcone = (cd) => (cd.quando === 'eliminar' ? '☠️' : cd.quando === 'inicio' ? '🌅' : cd.quando === 'fim' ? '🌙' : '') + ((infoCond(cd.tipo) || { ic: '❔' }).ic);
  const descreverEfeito = (cd) => { const i = infoCond(cd.tipo) || { ic: '❔', nome: String(cd.tipo) }; return `${i.ic} ${i.nome} — ${RPG.efeitosJanela ? RPG.efeitosJanela.resumo(cd, { semNome: true }) : ''}`; };
  const rotuloChip = (cd) => (cd.quando === 'eliminar' ? '☠️ ' : cd.quando === 'inicio' ? '🌅 ' : cd.quando === 'fim' ? '🌙 ' : '') + (cd.tipo === 'Ganhar recurso' ? `➕ ${cd.valor} ${cd.recurso}` : `${(infoCond(cd.tipo) || { ic: '❔' }).ic} ${(infoCond(cd.tipo) || { nome: cd.tipo }).nome}`);
  function infoCond(tipo) {
    if (tipo === 'Ganhar recurso') return { ic: '➕', nome: 'Ganhar recurso', pas: '' };
    if (String(tipo).startsWith('pacote:')) {
      const p = ((RPG.getCamp() || {}).condicoes || []).find((x) => 'pacote:' + x.id === tipo);
      return p ? { ic: p.icone, nome: p.nome, pas: '', pacote: p } : null;
    }
    const c = CONDICOES[tipo];
    return c ? { ic: c.ic, nome: tipo, pas: c.pas || '' } : null;
  }
  function aplicarCondicao(lista, cd, aoCriar, nomePacote) {
    if (String(cd.tipo).startsWith('pacote:')) {
      const inf = infoCond(cd.tipo);
      let ultimo = null;
      if (inf) for (const p of inf.pacote.efeitos) ultimo = aplicarCondicao(lista, { tipo: p.tipo, rodadas: cd.rodadas, valor: p.valor }, aoCriar, inf.nome);
      return ultimo;
    }
    const cc = CONDICOES[cd.tipo];
    const dado = typeof cd.valor === 'string' && /d/.test(cd.valor);
    const exp = dado && !cc.acumula && (cc.dot || cc.hot || cc.dado) ? cd.valor : null;
    const valor = exp ? 1 : dado ? rolarExpr(cd.valor).total : parseInt(cd.valor, 10) || 0;
    const rod = cd.rodadas === 0 ? 999 : cd.rodadas;
    const ja = lista.find((x) => x.cond && x.tipo === cd.tipo && !GANHOS.includes(x.nome));
    if (ja) {
      ja.restam = Math.max(ja.restam, rod);
      if (cd.quadro && cd.fonte) ja.fonte = cd.fonte;
      if (cd.visual) ja.visual = cd.visual;
      ja.nome = nomePacote || cd.tipo;
      ja.valor = cc.acumula ? Math.min(10, (ja.valor || 0) + valor) : valor;
      if (cc.regen) ja.max = valor;
      if (cd.contra) ja.contra = cd.contra;
      if (exp) ja.expr = exp; else delete ja.expr;
      return ja;
    }
    const novo = { id: uid(), nome: nomePacote || cd.tipo, tipo: cd.tipo, valor, ...(cc.regen ? { max: valor } : {}), ...(cd.contra ? { contra: cd.contra } : {}), ...(exp ? { expr: exp } : {}), cond: true, dur: 'rodadas', restam: rod, ...(cd.quadro && cd.fonte ? { fonte: cd.fonte } : {}), ...(cd.visual ? { visual: cd.visual } : {}) };
    lista.push(novo);
    if (aoCriar) aoCriar(novo);
    return novo;
  }
  // Paralisia (chance) ou Sono (sempre): a vez é perdida
  function perdeAVez(lista) {
    if ((lista || []).find((x) => x.cond && x.tipo === 'Atordoamento')) return 'está atordoado e perde a vez 💫';
    const sono = (lista || []).find((x) => x.cond && x.tipo === 'Sono');
    if (sono) return 'está dormindo e perde a vez 💤';
    const par = (lista || []).find((x) => x.cond && x.tipo === 'Paralisia');
    if (par && sortearChance(par.valor)) return 'está paralisado e perde a vez ⚡';
    return '';
  }
  // 🔋 Recurso com "desliga" (Baterias do Mecanoide): com 0 pontos o sistema falha e a vez se perde (50%)
  function semEnergia(ficha) {
    const b = ficha && (ficha.blocos || []).find((x) => x.tipo === 'trilha' && x.auto !== 'vida' && x.recurso && x.recurso.desliga && modoRecurso(x) !== 'enche');
    return b && b.marcados <= 0 && sortearChance(50) ? `está sem ${b.titulo} e o sistema falha 🔋` : '';
  }
  function acordar(lista) {
    const i = (lista || []).findIndex((x) => x.cond && x.tipo === 'Sono');
    if (i < 0) return false;
    lista.splice(i, 1);
    return true;
  }
  // 🧿 Imunidade a um elemento vale também para o dano por rodada dele: Veneno ↔ Veneno, Queimadura ↔ Fogo, Sangramento ↔ Sangue/Corte/Perfurante
  const ELEMENTO_COND = { Veneno: ['veneno'], Queimadura: ['fogo'], Sangramento: ['sangue', 'corte', 'perfurante'] };
  function imuneCond(fraquezas, tipoCond) {
    const els = ELEMENTO_COND[tipoCond] || [];
    if (!Array.isArray(fraquezas)) return '';
    // imune ao elemento (Veneno, Fogo…) OU à própria condição pelo nome (Sono, Paralisia, Lentidão…)
    const f = fraquezas.find((x) => x && x.imune && (els.includes(norm(x.tipo)) || norm(x.tipo) === norm(tipoCond)));
    return f ? f.tipo : '';
  }
  const fraquezasDaFicha = (ficha) => { const r = ficha && ficha.raca && RPG.wiki && RPG.wiki.achaRaca ? RPG.wiki.achaRaca(ficha.raca) : null; return r ? r.fraquezas : null; };
  // fim da rodada: dano contínuo (ignora Armadura) e contagem; aplicaDano(n) devolve a Vida que realmente caiu
  function tickCondicoes(lista, nome, ops) {
    const msgs = [];
    for (const ef of [...lista]) {
      if (!ef.cond) continue;
      const c = CONDICOES[ef.tipo];
      if (c.regen && ef.max) ef.valor = ef.max;
      if (c.dot && ops.imune && ops.imune(ef.tipo)) {
        lista.splice(lista.indexOf(ef), 1);
        msgs.push(`${nome} — 🧿 é imune a ${ef.tipo}: a condição some.`);
        continue;
      }
      if (c.dot || c.hot) {
        const q = ef.expr ? rolarExpr(ef.expr) : { total: ef.valor, texto: '' };
        const real = c.dot ? ops.dano(q.total) : ops.cura ? ops.cura(q.total) : 0;
        if (real > 0) msgs.push(`${nome} — ${c.ic} ${ef.tipo}: ${q.texto ? `[${q.texto}] ` : ''}${c.dot ? 'perde' : 'recupera'} ${real} de Vida.`);
      }
      ef.restam -= 1;
      if (ef.restam <= 0) {
        lista.splice(lista.indexOf(ef), 1);
        if (ops.expira) ops.expira(ef);
        msgs.push(`${nome} — ${ef.tipo} acabou.`);
      }
    }
    return msgs;
  }
  // ---------- Custos das habilidades ----------
  // Cada habilidade pode ter custos (Wiki): recurso da raça, estresse, vida, armadura, recarga, usos por batalha, item, moeda.
  const TIPOS_CUSTO = ['requisito', 'recurso', 'estresse', 'vida', 'armadura', 'recarga', 'usos', 'item', 'moeda', 'suga'];
  function custosDe(it) {
    const e = entradaWiki(it);
    const base = (e && e.custos) || (it && it.custos) || [];
    return base;
  }
  const blocoRecurso = (ficha, nome) => ficha.blocos.find((b) => b.tipo === 'trilha' && b.auto !== 'vida' && norm(b.titulo) === norm(nome));
  const modoRecurso = (b) => (b && b.recurso && b.recurso.modo === 'enche' ? 'enche' : 'gasta');
  function itemPorNome(ficha, nome) {
    const bl = blocoItens(ficha);
    return (bl.itens || []).find((x) => norm(x.nome) === norm(nome));
  }
  // vê cada custo: { c, txt (chip), ok, motivo }
  // procura o item exigido por um requisito; se tem usos, só vale quem ainda tem usos suficientes
  // nomes aceitos por um requisito de item: "A|B|C" -> ['A','B','C']
  const nomesRequisito = (c) => String((c && c.recurso) || '?').split('|').map((s) => s.trim()).filter(Boolean);
  const textoNomes = (c, e) => nomesRequisito(c).join(e || ' / ');
  function acharRequisito(ficha, c) {
    const onde = c.onde || 'rapido';
    // 1.145.2: o nome pode trazer alternativas separadas por | (ex.: "Isqueiro|Tocha|Lamparina"): vale qualquer uma,
    // e gasta a primeira da lista que ainda tiver usos (a ordem escrita é a ordem de preferência)
    const nomes = nomesRequisito(c);
    const gasta = Number(c.gasta) || 0;
    const casa = (x) => nomes.some((n) => norm(x.nome) === norm(n));
    let lista = [];
    try {
      lista = onde === 'rapido' ? rapidosDe(ficha).filter((x) => x && casa(x)) : onde === 'equipado' ? ((blocoArmas(ficha) || {}).itens || []).filter((x) => x.equipado && casa(x)) : (blocoItens(ficha).itens || []).filter((x) => casa(x));
    } catch (err) { lista = []; }
    const ordem = (x) => nomes.findIndex((n) => norm(x.nome) === norm(n));
    lista.sort((x, y) => ordem(x) - ordem(y));
    const achado = lista.find((x) => { const u = usosInfo(x); return !u || u.restam >= Math.max(1, gasta); }) || null;
    return { achado, existe: lista[0] || null };
  }
  function estadoCustos(ficha, it) {
    const v = ficha.blocos.find((x) => x.auto === 'vida');
    const itens = custosDe(it).map((c) => {
      const n = Math.max(1, Number(c.valor) || 1);
      const r = { c, txt: '', ok: true, motivo: '' };
      if (c.tipo === 'requisito') {
        // não gasta nada: só exige ter o item (no acesso rápido, equipado ou no inventário)
        const onde = c.onde || 'rapido';
        const nome = textoNomes(c, ' / ');
        r.txt = '🔧 ' + (String(c.rotulo || '').trim() || nome); // rotulo: nome curto só para o cartão (ex.: "Fonte de fogo")
        const gasta = Number(c.gasta) || 0;
        if (gasta > 0) r.txt += ' −' + gasta;
        const { achado, existe } = acharRequisito(ficha, c);
        if (!achado) {
          r.ok = false;
          const varios = nomesRequisito(c).length > 1;
          if (existe) {
            const u = usosInfo(existe);
            r.motivo = varios ? `Nenhuma fonte tem usos sobrando (${nome}).` : u && u.gasto ? `\"${nome}\" já foi todo usado.` : `\"${nome}\" tem só ${u ? u.restam : 0} uso(s); precisa de ${gasta}.`;
          } else r.motivo = varios ? `Precisa de uma destas coisas ${onde === 'rapido' ? 'no acesso rápido' : onde === 'equipado' ? 'equipadas' : 'no inventário'}: ${nomesRequisito(c).join(', ')}.` : `Precisa de \"${nome}\" ${onde === 'rapido' ? 'no acesso rápido' : onde === 'equipado' ? 'equipado' : 'no inventário'}.`;
        }
      } else if (c.tipo === 'recurso' || c.tipo === 'estresse') {
        const nome = c.recurso || (c.tipo === 'estresse' ? 'Estresse' : '');
        const b = blocoRecurso(ficha, nome);
        r.txt = (c.tipo === 'estresse' ? '🧠+' : '⚡') + (c.tudo ? 'tudo de' : n) + ' ' + nome;
        if (!b) { r.ok = false; r.motivo = `${ficha.nome} não tem "${nome}".`; }
        else if (c.tipo === 'recurso' && !c.tudo && modoRecurso(b) !== 'enche' && b.marcados < n && b.recurso && b.recurso.vidaSeVazio) {
          const falta = n - b.marcados;
          r.txt = `⚡${b.marcados} ${nome} + ❤${falta}`;
          if (!v || v.marcados <= falta) { r.ok = false; r.motivo = `${nome} acabou e a Vida está baixa demais para pagar.`; }
        }
        else if (c.tudo) { if (!(b.marcados >= 1)) { r.ok = false; r.motivo = `${nome} vazio: nada para gastar.`; } else r.txt = `⚡${b.marcados} ${nome}` + (c.dano ? ` (+${b.marcados * c.dano} dano)` : ''); }
        else if (modoRecurso(b) === 'enche' ? b.marcados + n > b.total : b.marcados < n) { r.ok = false; r.motivo = modoRecurso(b) === 'enche' ? `${nome} cheio demais (${b.marcados}/${b.total}).` : `${nome} insuficiente (${b.marcados}/${n}).`; }
      } else if (c.tipo === 'vida') {
        r.txt = '❤' + n;
        if (!v || v.marcados <= n) { r.ok = false; r.motivo = 'Vida baixa demais para pagar.'; }
      } else if (c.tipo === 'armadura') {
        r.txt = '🛡' + n;
        if (!v || !v.extra || v.extra.marcados < n) { r.ok = false; r.motivo = 'Armadura insuficiente.'; }
      } else if (c.tipo === 'recarga') {
        const rest = (ficha.recargas || {})[it.id] || 0;
        r.txt = '⏳' + n;
        if (rest > 0) { r.ok = false; r.motivo = `Em recarga: ${rest} rodada${rest === 1 ? '' : 's'}.`; }
      } else if (c.tipo === 'usos') {
        const usados = (ficha.usos || {})[it.id] || 0;
        r.txt = '●'.repeat(Math.max(0, n - usados)) + '○'.repeat(Math.min(n, usados));
        if (usados >= n) { r.ok = false; r.motivo = 'Sem usos nesta batalha.'; }
      } else if (c.tipo === 'item') {
        r.txt = '🎒 ' + (c.recurso || '?');
        if (!itemPorNome(ficha, c.recurso)) { r.ok = false; r.motivo = `Falta o item "${c.recurso}".`; }
      } else if (c.tipo === 'suga') {
        r.txt = `🩸+${n}% do dano → ${c.recurso || 'recurso'}`;
        if (!blocoRecurso(ficha, c.recurso || '')) { r.ok = false; r.motivo = `${ficha.nome} não tem "${c.recurso}".`; }
      } else if (c.tipo === 'moeda') {
        const m = RPG.moeda();
        r.txt = '💰' + n;
        if ((Number(ficha.ouro) || 0) < n) { r.ok = false; r.motivo = `${(m.nl || 'Moeda').charAt(0).toUpperCase() + (m.nl || 'Moeda').slice(1)} insuficiente.`; }
      }
      return r;
    });
    const falha = itens.find((x) => !x.ok);
    return { itens, ok: !falha, motivo: falha ? falha.motivo : '' };
  }
  let boteExtra = 0; // dano extra do último custo "gasta tudo" (Bote do Felinus); a Batalha pega com tomarBote()
  // 🩸 Sucção: devolve ao recurso uma parte do dano causado (custo "suga"); retorna texto ou ''
  function sugarDano(ficha, it, danoVida) {
    let txt = '';
    for (const c of custosDe(it)) {
      if (c.tipo !== 'suga' || !(danoVida > 0)) continue;
      const b = blocoRecurso(ficha, c.recurso || '');
      if (!b) continue;
      const g = Math.max(1, Math.floor((danoVida * (Number(c.valor) || 50)) / 100));
      const antes = b.marcados;
      b.marcados = modoRecurso(b) === 'enche' ? Math.max(0, b.marcados - g) : Math.min(b.total, b.marcados + g);
      txt += `${b.titulo} ${modoRecurso(b) === 'enche' ? '-' : '+'}${Math.abs(b.marcados - antes)} (${b.marcados}/${b.total})`;
    }
    return txt;
  }
  const tomarBote = () => { const n = boteExtra; boteExtra = 0; return n; };
  function pagarCustos(ficha, it) {
    const msgs = [];
    boteExtra = 0;
    const v = ficha.blocos.find((x) => x.auto === 'vida');
    for (const c of custosDe(it)) {
      const n = Math.max(1, Number(c.valor) || 1);
      if (c.tipo === 'requisito') {
        const gasta = Number(c.gasta) || 0;
        const { achado } = acharRequisito(ficha, c);
        const u = achado && usosInfo(achado);
        if (gasta > 0 && u) {
          (achado.real || achado).usosGastos = u.gastos + gasta;
          const rest = Math.max(0, u.restam - gasta);
          msgs.push(rest > 0 ? `${achado.nome}: ${rest}/${u.max} usos` : `${achado.nome} acabou`);
        }
        continue;
      }
      if (c.tipo === 'recurso' || c.tipo === 'estresse') {
        const nome = c.recurso || 'Estresse';
        const b = blocoRecurso(ficha, nome);
        if (!b) continue;
        if (c.tudo) {
          const gasto = b.marcados;
          b.marcados = 0;
          boteExtra += gasto * (Number(c.dano) || 0);
          msgs.push(`-${gasto} ${nome} (0/${b.total})`);
          continue;
        }
        if (c.dano > 0 && c.tipo === 'recurso') boteExtra += n * c.dano; // Encantar: dano extra por ponto gasto
        if (modoRecurso(b) !== 'enche' && b.marcados < n && b.recurso && b.recurso.vidaSeVazio && v) {
          const falta = n - b.marcados;
          v.marcados = Math.max(1, v.marcados - falta);
          msgs.push(`-${falta} de Vida (${nome} acabou)`);
          b.marcados = Math.max(0, b.marcados - n);
          msgs.push(`-${n - falta} ${nome} (${b.marcados}/${b.total})`);
          continue;
        }
        if (modoRecurso(b) === 'enche') b.marcados = Math.min(b.total, b.marcados + n);
        else b.marcados = Math.max(0, b.marcados - n);
        msgs.push(c.tipo === 'estresse' ? `${nome} +${n} (${b.marcados}/${b.total})` : `-${n} ${nome} (${b.marcados}/${b.total})`);
      } else if (c.tipo === 'vida' && v) {
        v.marcados = Math.max(1, v.marcados - n);
        msgs.push(`-${n} de Vida`);
      } else if (c.tipo === 'armadura' && v && v.extra) {
        v.extra.marcados = Math.max(0, v.extra.marcados - n);
        msgs.push(`-${n} de Armadura`);
      } else if (c.tipo === 'recarga') {
        ficha.recargas = ficha.recargas || {};
        ficha.recargas[it.id] = n + 1; // o fim da rodada atual já tira 1
        msgs.push(`recarga de ${n} rodada${n === 1 ? '' : 's'}`);
      } else if (c.tipo === 'usos') {
        ficha.usos = ficha.usos || {};
        ficha.usos[it.id] = (ficha.usos[it.id] || 0) + 1;
        msgs.push(`uso ${ficha.usos[it.id]}/${n}`);
      } else if (c.tipo === 'item') {
        const bl = blocoItens(ficha);
        const x = itemPorNome(ficha, c.recurso);
        if (x) {
          bl.itens.splice(bl.itens.indexOf(x), 1);
          desfazerBonus(ficha, x.id);
          msgs.push(`gasta ${x.nome}`);
        }
      } else if (c.tipo === 'moeda') {
        ficha.ouro = Math.max(0, (Number(ficha.ouro) || 0) - n);
        msgs.push(`-${n} ${RPG.moeda().nl || ''}`.trim());
      }
    }
    recalcularVida(ficha);
    return msgs;
  }
  // 1.89 — recursos da raça que enchem sozinhos ('espera' = usou uma defesa; 'esquiva' = evitou um golpe) e recursos que salvam da morte (Sete Vidas)
  function ganharPorGatilho(ficha, gatilho) {
    const msgs = [];
    for (const b of ficha.blocos) {
      if (b.tipo !== 'trilha' || b.auto === 'vida' || !b.deRaca || !b.recurso || !(b.recurso.ganha || []).includes(gatilho)) continue;
      const novo = Math.min(b.total, (b.marcados || 0) + 1);
      if (novo !== b.marcados) { b.marcados = novo; msgs.push(`${b.titulo} +1 (${novo}/${b.total})`); }
    }
    return msgs;
  }
  function salvarDaMorte(ficha) {
    for (const b of ficha.blocos) {
      if (b.tipo !== 'trilha' || !b.recurso || !b.recurso.salva || modoRecurso(b) === 'enche' || !(b.marcados > 0)) continue;
      b.marcados--;
      return `${b.titulo}: ${b.marcados}/${b.total}`;
    }
    return '';
  }
  // recuperação dos recursos: 'rodada', 'batalha' (fim da batalha), 'descanso' (+8h). Sem regra = descanso.
  function recuperarRecursos(ficha, quando) {
    const msgs = [];
    const ordem = { rodada: 0, batalha: 1, descanso: 2 };
    for (const b of ficha.blocos) {
      if (b.tipo !== 'trilha' || b.auto === 'vida' || !b.deRaca) continue;
      const rec = (b.recurso && b.recurso.recupera) || 'descanso';
      if (rec === 'nunca') continue;
      if (quando === 'rodada' ? rec !== 'rodada' : ordem[rec] > ordem[quando]) continue;
      const enche = modoRecurso(b) === 'enche';
      const novo = quando === 'rodada' ? (enche ? Math.max(0, b.marcados - 1) : Math.min(b.total, b.marcados + 1)) : enche ? 0 : b.total;
      if (novo !== b.marcados) {
        b.marcados = novo;
        if (quando !== 'rodada') msgs.push(`${ficha.nome} — ${b.titulo} recuperado.`);
      }
    }
    return msgs;
  }
  function descansar(ficha) {
    ficha.recargas = {};
    ficha.usos = {};
    desfazerBonus(ficha, 'prato'); // 1.129: o bônus do prato da Cozinha acaba no descanso
    return recuperarRecursos(ficha, 'descanso');
  }

  // ---------- Batalha ----------
  // Iniciativa = valor fixo da Raça + bônus (habilidades, traços, armas…). O bônus fica no bloco Iniciativa.
  function iniciativaDe(ficha) {
    const bl = ficha.blocos.find((b) => b.auto === 'iniciativa');
    const temp = (ficha.efeitos || []).filter((x) => ['Iniciativa', 'Lentidão', 'Bônus de Iniciativa'].includes(x.tipo)).reduce((a, x) => a + (x.tipo === 'Lentidão' ? -x.valor : x.valor), 0);
    const n = (ficha.base ? Number(ficha.base.iniciativa) || 0 : 0) + (bl ? Number(bl.valor) || 0 : 0) + temp;
    return { valor: n, texto: String(n) };
  }
  function iniciativaCriatura(cr, efeitos) {
    const n = (Number(cr.iniciativa) || 0) - (efeitos || []).filter((x) => x.tipo === 'Lentidão').reduce((a, x) => a + x.valor, 0) + (efeitos || []).filter((x) => x.tipo === 'Bônus de Iniciativa').reduce((a, x) => a + x.valor, 0);
    return { valor: n, texto: String(n) };
  }
  const sorteDe = () => 0;
  const armasEquipadas = (ficha) => {
    const a = blocoArmas(ficha);
    return a ? a.itens.filter((it) => it.equipado) : [];
  };
  // Quadros da janela de combate: Vida (com Armadura e Baterias), mecânicas da raça, Combate e Sorte
  function pecasBatalha(ficha, ctx) {
    const bl = ficha.blocos;
    const vida = bl.find((b) => b.auto === 'vida');
    const bat = vida && bl.find((b) => b.tipo === 'trilha' && b !== vida && !b.auto && norm(b.titulo) === 'baterias');
    const sorte = bl.find((b) => b.auto === 'iniciativa');
    ctx.embutidos = { bat, peso: null };
    const ehTraco = (b) => /traco/.test(norm(b.titulo || '')) || /traco/.test(norm(String(b.deRaca || '')));
    const racial = bl.filter((b) => b.deRaca && b !== bat && !ehTraco(b) && b.deRaca !== 'implantes' && (b.tipo === 'trilha' || b.tipo === 'lista' || b.tipo === 'numero') && !(b.tipo === 'lista' && (!(b.itens || []).length || b.itens.every(ehAcaoTag))));
    const implantes = bl.filter((b) => b.deRaca === 'implantes');
    const vidaEl = vida ? renderizar(vida, ctx) : null;
    const donoMed = vidaEl && vidaEl.querySelector('.trilha');
    const sobra = [];
    for (const b of racial) { // 1.82: Sangromancia e outras caixas da raça ficam dentro da janela Combate, abaixo da Armadura
      const el = renderizar(b, ctx);
      if (!el) continue;
      if (!(b.tipo === 'trilha' || b.tipo === 'numero') || !fundirNaVida(donoMed, b, el)) sobra.push(el);
    }
    return {
      vida: vidaEl,
      racial: sobra, // implantes já aparecem em "Suas ações"
      sorte: sorte ? renderizar(sorte, ctx) : null,
    };
  }

  // Traços: usa a janela original (tracos-positivos/negativos) ou, se ela foi apagada, as listas
  // criadas pelo jogador chamadas "Traço(s) Positivo(s)" / "Traço(s) Negativo(s)"
  function acharTracos(bl) {
    const cand = (std, re) => {
      const todos = bl.filter((b) => b.tipo === 'lista' && b.deRaca && (b.deRaca === std || re.test(norm(String(b.titulo || '')))));
      const cheio = (b) => (b.itens || []).length > 0;
      const o = todos.find((b) => b.deRaca === std);
      const escolhido = o && cheio(o) ? o : todos.find((b) => b.deRaca !== std && cheio(b)) || todos.find((b) => b.deRaca !== std) || o;
      return { escolhido, ocultos: todos.filter((b) => b !== escolhido && !cheio(b)) };
    };
    const p = cand('tracos-positivos', /^traco(s)?\s+positiv/);
    const n = cand('tracos-negativos', /^traco(s)?\s+negativ/);
    return { pos: p.escolhido, neg: n.escolhido, ocultos: new Set([...p.ocultos, ...n.ocultos]) };
  }
  // Caixa da raça (Sangromancia, Bateria…) entra na janela Combate, logo depois da Armadura; o Bônus fica na frente do nome
  function fundirNaVida(donoMed, b, el) {
    if (!donoMed) return false;
    const corpo = [...el.children].filter((c) => !c.classList.contains('bloco-topo'));
    const caixa = h('div', { class: 'med-raca' }, ...(b.deRaca === 'baterias' && b.tipo === 'trilha' ? [] : [h('span', { class: 'tr-extra-rot' }, b.titulo || '')]), ...corpo);
    const rot = caixa.querySelector('.tr-extra-rot');
    const bon = caixa.querySelector('.p-bonus') || el.querySelector('.p-bonus'); // o Bônus pode estar no título da janela original
    if (rot && bon) { const cab = h('div', { class: 'med-cab' }); rot.replaceWith(cab); cab.append(rot, bon); }
    const nota = donoMed.querySelector(':scope > .tr-padrao');
    if (nota) donoMed.insertBefore(caixa, nota); else donoMed.append(caixa);
    return true;
  }
  // A ficha em abas: Combate (Vida, Atributos, mecânicas, habilidades) e Personagem (o resto)
  function renderizarGradeAbas(ficha, ctx) {
    const bl = ficha.blocos;
    const vida = bl.find((x) => x.auto === 'vida');
    const sorte = bl.find((x) => x.auto === 'iniciativa');
    const bat = null; // as Baterias têm janela própria (Cibernética)
    const peso = sorte && bl.find((x) => x.tipo === 'peso');
    const { pos, neg, ocultos } = acharTracos(bl);
    const armas = blocoArmas(ficha);
    const itens = bl.find((x) => x.tipo === 'lista' && !x.deRaca && !x.secaoWiki && norm(x.titulo) === 'equipamento');
    ctx.embutidos = { bat, peso };
    const combate = [];
    const personagem = [];
    const origem = [];
    let quadro = null;
    let vidaEl = null;
    const medRaca = [];
    const esq = [];
    let atrEl = null;
    let origemEl = null;
    for (const b of bl) {
      if (b === bat || b === peso || b === itens || b.auto === 'iniciativa' || ocultos.has(b) || (pos && neg && b === neg)) continue; // Iniciativa agora fica ao lado do Ouro; sem janela Atributos
      if (armas && b === armas) {
        quadro = quadroCombate(ficha, ctx);
        continue;
      }
      let el;
      if (pos && neg && b === pos) el = quadroTracos(pos, neg, ctx);
      else el = renderizar(b, ctx);
      if (!el) continue;
      if (b === vida) vidaEl = el;
      if (b !== vida && b.deRaca && (b.tipo === 'trilha' || b.tipo === 'numero')) {
        medRaca.push({ b, el }); // 1.78: as caixas da raça vão para dentro da janela Combate
      } else if (b === vida || b.auto === 'iniciativa') {
        combate.push(el);
        if (b.auto === 'iniciativa') atrEl = el; else esq.push(el);
      }
      else if (b.deRaca && b.tipo === 'lista') origem.push(el);
      else personagem.push(el);
    }
    // caixas da raça (Sangromancia, Bateria…) entram na janela Combate, logo depois da Armadura
    const donoMed = vidaEl && vidaEl.querySelector('.trilha');
    for (const { b, el } of medRaca) {
      if (!fundirNaVida(donoMed, b, el)) { combate.push(el); esq.push(el); }
    }
    if (quadro) combate.push(quadro);
    if (origem.length) {
      const sub = h('div', { class: 'ficha-grade ficha-origem-grade' }, ...origem);
      const det = h('details', { class: 'ficha-origem', open: true }, h('summary', {}, h('strong', {}, 'Origem: ' + (ficha.raca || 'escolhas')), h('small', {}, ' escolhas e habilidades vindas da raça')), sub);
      det.style.gridColumn = 'span 6';
      personagem.push(det);
      origemEl = det;
    }
    return { combate, personagem, esq, atr: atrEl, quadro, origemEl, rapidos: armas ? quadroRapidosFicha(ficha, ctx) : null };
  }
  // aba Inventário: resumo + atalho para a janela completa
  function painelInventario(ficha, ctx) {
    const corpo = h('div', { class: 'inv inv-embutido inv-largo' });
    montarInventario(ctx, corpo);
    const sec = h('section', { class: 'bloco bloco-inv bloco-inv-cheio' }, corpo);
    sec.style.gridColumn = '1 / -1';
    return sec;
  }
  // Iniciativa (ao lado do Ouro): valor + Bônus + efeitos ativos
  function chipIniciativa(ctx) {
    const b = ctx.ficha.blocos.find((x) => x.auto === 'iniciativa');
    if (!b) return null;
    const iniVal = h('strong', { class: 'ini-valor' });
    ctx.registrar(() => (iniVal.textContent = iniciativaDe(ctx.ficha).texto));
    const ativos = h('div', { class: 'efeitos-ativos' });
    ctx.registrar(() => ativos.replaceChildren(...(ctx.ficha.efeitos || []).map((ef) => h('span', { class: 'efeito-chip', title: ef.nome }, textoEfeito(ef)))));
    const bb = botaoBonus({ nome: b.titulo }, ctx, false);
    return h(
      'div',
      { class: 'id-placa id-ini', title: 'Iniciativa = valor da Raça + bônus de habilidades, traços e armas. Maior age primeiro.' },
      h('div', { class: 'id-txt' }, h('span', { class: 'rotulo' }, 'Iniciativa'), iniVal),
      bb,
      ativos
    );
  }
  // Termômetro do botão Inventário: carga, capacidade e explicação
  function infoCarga(ficha) {
    const c = cargaDe(ficha);
    const base = ficha.base ? Number(ficha.base.capacidade) || 0 : 0;
    const max = c.max;
    const pct = max > 0 ? Math.min(100, (c.total / max) * 100) : c.total > 0 ? 100 : 0;
    const cheio = max != null && c.total > max;
    const quase = !cheio && max > 0 && pct >= 70;
    const dica = max == null ? `Carga ${fmtPeso(c.total)}` : `Carga ${fmtPeso(c.total)} / ${fmtPeso(max)} — capacidade = base da raça ${fmtPeso(base)}${max !== base ? ' + bônus ' + fmtPeso(max - base) : ''}${cheio ? ` — sobrecarregado em ${fmtPeso(c.total - max)}` : ` — ainda cabem ${fmtPeso(max - c.total)}`}`;
    return { total: c.total, max, pct, cheio, quase, dica };
  }

  function renderizar(b, ctx) {
    return R[b.tipo] ? R[b.tipo](b, ctx) : null;
  }

  RPG.blocos = {
    pesoTotal,
    TIPOS,
    CORES,
    novo,
    valorPericia,
    recalcularVida,
    copiarDaWiki,
    blocoArmas,
    blocoItens,
    TIPOS_EFEITO,
    efeitosDoItem,
    itensUsaveis,
    usarItem,
    passarRodada,
    fimDoCombate,
    ativarHabilidade,
    roubarVida,
    efeitoAtivoDe, nomeAlvoRemocao, NEGATIVAS, ehEfeitoTag, ehEspecial, vaiParaCombate, combateDe, corTag, propsCor, entradaDoItem, RARIDADES, chaveTag, quadroRapidos, faixaRapida,
    blocoRecurso, adicionarDaWiki, baseContagem, contagemDe, textoEfeito, CONDICOES, infoCond, condicaoDe, efeitosExtraDe, somaMod, absorverBarreira, tirarRessurreicao, sortearChance, imuneCond, fraquezasDaFicha, aplicarCondicao, perdeAVez, acordar, tickCondicoes, TIPOS_CUSTO, custosDe, usosInfo, itemGasto, estadoCustos, pagarCustos, tomarBote, sugarDano, semEnergia, ganharPorGatilho, salvarDaMorte, recuperarRecursos, descansar,
    textoDur,
    registrarBonus,
    desfazerBonus,
    lerDado,
    formatarDado,
    mesmoNome,
    imagemDoItem,
    fxDoItem,
    iniciativaDe,
    iniciativaCriatura,
    sorteDe,
    armasEquipadas,
    slotsCombate, marcarVirada, ehPassiva, chipIcone, descreverEfeito, versoDe, entradaWiki, blocoMagias,
    gradeAcoes,
    danoDe,
    reducaoDe,
    danoExpr, reducaoExpr, rolarExpr, exprDoTexto,
    MAX_ACOES,
    pecasBatalha,
    itensDoInventario,
    cargaDe,
    chipIniciativa, infoCarga,
    fmtPeso,
    abrirInventarioDe: (ficha, mudou, refazer) => abrirInventario({ ficha, mudou, refazer, atualizar: () => {}, registrar: (fn) => fn() }),
    renderizar,
    renderizarGradeAbas, painelInventario, quadroRapidosFicha,
    abrirInventario,
  };
})();
