// Tela "Inventário": uma tira horizontal por personagem do grupo, com a imagem de cada item.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;

  // Janela com as informações de um item
  function abrirItem(ficha, x) {
    const it = x.it;
    const e = RPG.wiki.achaEntrada(it.wikiId);
    const campos = (it.campos && it.campos.length ? it.campos : (e && e.campos) || []).filter((c) => c.rotulo || c.valor);
    const desc = it.descricao || (e && e.descricao) || '';
    const img = RPG.blocos.imagemDoItem(it);
    const corpo = h(
      'div',
      { class: 'item-info' + (img ? ' com-arte' : '') },
      img ? h('img', { class: 'item-info-img', src: img, alt: '' }) : null,
      h(
        'div',
        { class: 'item-info-txt' },
        h(
          'div',
          { class: 'item-info-chips' },
          it.tag ? h('span', { class: 'tag-chip' }, it.tag) : null,
          it.pericia ? h('span', { class: 'at-badge' }, 'Perícia Chave: ' + it.pericia) : null,
          it.peso > 0 ? h('span', { class: 'peso-chip' }, 'Peso ' + RPG.blocos.fmtPeso(it.peso)) : null,
          x.tipo === 'arma' ? h('span', { class: 'peso-chip' }, it.equipado ? 'Equipada' : 'No inventário') : null
        ),
        campos.length ? h('div', { class: 'we-campos' }, campos.map((c) => h('div', { class: 'at-campo' }, h('span', { class: 'at-rot' }, c.rotulo), h('span', {}, RPG.comBaloes(c.valor))))) : null,
        desc ? h('p', { class: 'we-desc' }, desc) : null,
        RPG.bonusAberto(it.bonus),
        h('p', { class: 'dica' }, `De ${ficha.nome}`)
      )
    );
    RPG.modal({ titulo: it.nome || 'Item', corpo, botoes: [{ texto: 'Fechar', tipo: 'primario' }] });
    const caixas = document.querySelectorAll('.modal-fundo .modal');
    if (caixas.length) caixas[caixas.length - 1].classList.add('largo');
  }

  function tile(ficha, x) {
    const it = x.it;
    const img = RPG.blocos.imagemDoItem(it);
    return h(
      'button',
      { type: 'button', class: 'inv-tile' + (img ? '' : ' sem-img'), title: it.nome, onClick: () => abrirItem(ficha, x) },
      img ? h('img', { src: img, alt: '' }) : h('span', { class: 'inv-tile-inicial' }, (it.nome || '?').trim().charAt(0).toUpperCase() || '?'),
      h('span', { class: 'inv-tile-nome' }, it.nome || 'Sem nome'),
      x.tipo === 'arma' && it.equipado ? h('span', { class: 'inv-tile-sel' }, 'Equipada') : null
    );
  }

  function render(container, camp, o) {
    container.replaceChildren();
    const refazer = () => render(container, camp, o);
    const secoes = camp.grupo.map((f) => {
      const itens = RPG.blocos.itensDoInventario(f);
      const c = RPG.blocos.cargaDe(f);
      const fmt = RPG.blocos.fmtPeso;
      return h(
        'section',
        { class: 'inv-membro' },
        h(
          'header',
          { class: 'inv-membro-cab' },
          h('div', { class: 'inv-retrato' }, f.imagem ? h('img', { src: f.imagem, alt: '' }) : h('span', {}, (f.nome || '?').trim().charAt(0).toUpperCase() || '?')),
          h('div', { class: 'inv-membro-id' }, h('strong', {}, f.nome || 'Sem nome'), h('span', {}, f.raca || 'Sem raça')),
          h('span', { class: 'inv-carga' + (c.max != null && c.total > c.max ? ' cheio' : '') }, c.max != null ? `Carga ${fmt(c.total)} / ${fmt(c.max)}` : `Carga ${fmt(c.total)}`),
          h('button', { type: 'button', class: 'btn pequeno', onClick: () => RPG.blocos.abrirInventarioDe(f, o.mudou, refazer) }, 'Gerenciar itens')
        ),
        itens.length
          ? h('div', { class: 'inv-tira' }, itens.map((x) => tile(f, x)))
          : h('p', { class: 'vazio' }, 'Nenhum item ainda. Use "Gerenciar itens" para adicionar armas da Wiki e equipamento.')
      );
    });
    container.append(
      h(
        'div',
        { class: 'inv-tela' },
        h('h2', {}, 'Inventário da equipe'),
        h('p', { class: 'sub' }, 'Clique na imagem de um item para ver as informações dele.'),
        camp.grupo.length ? secoes : h('p', { class: 'vazio' }, 'Nenhum personagem no grupo.')
      )
    );
  }

  RPG.inventario = { render };
})();
