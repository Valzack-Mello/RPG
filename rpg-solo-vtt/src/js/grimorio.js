// Grimório do demônio (Pactos): tela cheia — card grande da magia à esquerda, informações à direita,
// PNG transparente do demônio no meio com os efeitos escolhidos (chamas, fumaça, gelo, raios, sangue…).
(() => {
  const { h } = RPG;
  let aberto = null;

  function custoTxt(c) {
    const r = c.recurso || '';
    if (c.tipo === 'requisito') return `Requer ${c.valor > 1 ? c.valor + '× ' : ''}${r}`;
    return `${r} ${c.valor}`.trim();
  }

  function abrir({ nome, demonio, magias, inicial }) {
    fechar(true);
    const lista = (magias || []).filter((m) => m && m.nome);
    let i = Math.max(0, lista.findIndex((m) => m.id === inicial));
    const d = demonio || {};
    const raiz = h('div', { class: 'grim', style: `--brilho:${d.cor || '#d9531e'}` });
    const esq = h('aside', { class: 'grim-esq' });
    const dir = h('section', { class: 'grim-dir' });
    const estante = h('nav', { class: 'grim-estante' });

    const demo = h('div', { class: 'grim-demo' },
      h('div', { class: 'grim-aura' }),
      d.imagem ? h('div', { class: 'grim-demo-q' }, h('img', { class: 'grim-demo-img', src: d.imagem, alt: nome || '' }), h('div', { class: 'grim-fx' }, ...RPG.fxCamadas(d.imagemFx))) : h('div', { class: 'grim-demo-vazio' }, '😈'));

    function cardGrande(m) {
      return h('article', { class: 'grim-card' },
        m.imagem ? h('div', { class: 'grim-card-arte' }, h('img', { src: m.imagem, alt: '' }), ...RPG.fxCamadas(m.imagemFx)) : h('div', { class: 'grim-card-arte vazio' }, '✨'),
        h('div', { class: 'grim-card-nome' }, h('strong', {}, m.nome), m.tag ? h('span', {}, m.tag) : null));
    }
    function info(m) {
      const conds = [m.condicao, ...(Array.isArray(m.efeitosExtra) ? m.efeitosExtra : [])].filter(Boolean);
      const B = RPG.blocos || {};
      const campos = (m.campos || []).filter((c) => c.rotulo || c.valor);
      return h('div', { class: 'grim-info' },
        h('h2', {}, m.nome),
        m.tag ? h('div', { class: 'grim-tag' }, m.tag) : null,
        campos.length ? h('div', { class: 'grim-campos' }, ...campos.map((c) => h('div', { class: 'grim-campo' }, h('small', {}, c.rotulo || ''), h('b', {}, c.valor || '—')))) : null,
        (m.custos || []).length ? h('div', { class: 'grim-bloco' }, h('small', {}, 'Custo'), h('div', { class: 'grim-chips' }, ...m.custos.map((c) => h('span', { class: 'grim-chip' }, custoTxt(c))))) : null,
        m.descricao ? h('p', { class: 'grim-desc' }, m.descricao) : null,
        conds.length ? h('div', { class: 'grim-bloco' }, h('small', {}, 'Efeitos'), h('div', { class: 'grim-efs' }, ...conds.map((cd) => h('div', { class: 'grim-ef' }, B.descreverEfeito ? B.descreverEfeito(cd) : String(cd.tipo || ''))))) : null,
        m.preco > 0 ? h('div', { class: 'grim-bloco' }, h('small', {}, 'Preço'), h('b', {}, m.preco + ' ' + RPG.moeda().nl)) : null);
    }
    function mostrar(troca) {
      const m = lista[i];
      if (!m) {
        esq.replaceChildren();
        dir.replaceChildren(h('div', { class: 'grim-info' }, h('h2', {}, nome || 'Demônio'), d.descricao ? h('p', { class: 'grim-desc' }, d.descricao) : null, h('p', { class: 'grim-desc' }, 'Este demônio ainda não tem magias. Crie-as na Wiki > Pactos.')));
        return;
      }
      esq.replaceChildren(cardGrande(m));
      dir.replaceChildren(info(m));
      if (troca) for (const el of [esq, dir]) { el.classList.remove('troca'); void el.offsetWidth; el.classList.add('troca'); }
      estante.querySelectorAll('.grim-mini').forEach((b, k) => b.classList.toggle('on', k === i));
    }
    const ir = (k) => { if (!lista.length) return; i = (k + lista.length) % lista.length; mostrar(true); };
    lista.forEach((m, k) => estante.append(h('button', { type: 'button', class: 'grim-mini', title: m.nome, onClick: () => ir(k) }, m.imagem ? h('img', { src: m.imagem, alt: '' }) : h('span', {}, '✨'), h('em', {}, m.nome))));

    raiz.append(
      h('div', { class: 'grim-fundo' }),
      h('header', { class: 'grim-topo' }, h('div', {}, h('small', {}, d.pacto ? 'Pacto' : 'Demônio'), h('strong', {}, d.pacto || nome || 'Demônio'), d.pacto && nome ? h('span', {}, nome) : null), h('button', { type: 'button', class: 'btn', onClick: () => fechar() }, '✕ Fechar')),
      h('div', { class: 'grim-palco' }, esq, demo, dir),
      lista.length > 1 ? h('button', { type: 'button', class: 'grim-seta ant', 'aria-label': 'Magia anterior', onClick: () => ir(i - 1) }, '‹') : null,
      lista.length > 1 ? h('button', { type: 'button', class: 'grim-seta prox', 'aria-label': 'Próxima magia', onClick: () => ir(i + 1) }, '›') : null,
      estante
    );
    const tecla = (ev) => {
      if (ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); fechar(); }
      else if (ev.key === 'ArrowLeft') ir(i - 1);
      else if (ev.key === 'ArrowRight') ir(i + 1);
    };
    document.addEventListener('keydown', tecla, true);
    document.body.append(raiz);
    mostrar(false);
    requestAnimationFrame(() => raiz.classList.add('on'));
    aberto = { raiz, tecla };
  }
  function fechar(rapido) {
    if (!aberto) return;
    const { raiz, tecla } = aberto;
    aberto = null;
    document.removeEventListener('keydown', tecla, true);
    if (rapido) return raiz.remove();
    raiz.classList.remove('on');
    setTimeout(() => raiz.remove(), 280);
  }
  RPG.grimorio = { abrir, fechar };
})();
