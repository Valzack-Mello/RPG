// Tela "Anotações": diário da campanha. Lista de anotações à esquerda, editor à direita.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, uid, norm } = RPG;
  let selecionada = null;
  let busca = '';

  const data = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  function render(container, camp, o) {
    camp.anotacoes = Array.isArray(camp.anotacoes) ? camp.anotacoes : [];
    const lista = camp.anotacoes;
    if (!lista.some((a) => a.id === selecionada)) selecionada = lista.length ? [...lista].sort((a, b) => b.atualizada - a.atualizada)[0].id : null;

    const painelLista = h('div', { class: 'an-lista' });
    const editor = h('div', { class: 'an-editor' });

    function desenharLista() {
      const q = norm(busca);
      const itens = [...lista]
        .sort((a, b) => b.atualizada - a.atualizada)
        .filter((a) => !q || norm(a.titulo).includes(q) || norm(a.texto).includes(q));
      painelLista.replaceChildren(
        ...(itens.length
          ? itens.map((a) =>
              h(
                'button',
                { type: 'button', class: 'an-item' + (a.id === selecionada ? ' ativo' : ''), onClick: () => ((selecionada = a.id), desenharLista(), desenharEditor()) },
                h('strong', {}, a.titulo || 'Sem título'),
                h('span', { class: 'an-previa' }, (a.texto || '').replace(/\s+/g, ' ').slice(0, 70) || 'Vazia'),
                h('span', { class: 'an-data' }, data(a.atualizada))
              )
            )
          : [h('p', { class: 'vazio' }, lista.length ? 'Nada encontrado.' : 'Nenhuma anotação ainda.')])
      );
    }

    function desenharEditor() {
      const a = lista.find((x) => x.id === selecionada);
      if (!a) {
        editor.replaceChildren(h('div', { class: 'vazio-grande' }, h('h2', {}, 'Anotações da campanha'), h('p', {}, 'Registre sessões, pistas, nomes, ideias.'), h('button', { type: 'button', class: 'btn primario', onClick: nova }, '+ Nova anotação')));
        return;
      }
      const tocar = () => ((a.atualizada = Date.now()), o.mudou(), desenharLista());
      const titulo = h('input', { type: 'text', class: 'an-titulo', value: a.titulo, placeholder: 'Título da anotação', 'aria-label': 'Título', onInput: (e) => ((a.titulo = e.target.value), tocar()) });
      const texto = h('textarea', { class: 'an-texto', placeholder: 'Escreva aqui…', 'aria-label': 'Texto da anotação', onInput: (e) => ((a.texto = e.target.value), tocar()) });
      texto.value = a.texto;
      editor.replaceChildren(
        h(
          'div',
          { class: 'an-cab' },
          titulo,
          h(
            'button',
            {
              type: 'button',
              class: 'btn perigo-suave',
              onClick: async () => {
                if (!(await RPG.confirmar(`Excluir a anotação "${a.titulo || 'Sem título'}"?`, 'Excluir'))) return;
                lista.splice(lista.indexOf(a), 1);
                selecionada = null;
                o.mudou();
                render(container, camp, o);
              },
            },
            'Excluir'
          )
        ),
        h('div', { class: 'an-meta' }, `Criada em ${data(a.criada)} · editada em ${data(a.atualizada)}`),
        texto
      );
    }

    function nova() {
      const a = { id: uid(), titulo: '', texto: '', criada: Date.now(), atualizada: Date.now() };
      lista.push(a);
      selecionada = a.id;
      o.mudou();
      render(container, camp, o);
      const t = container.querySelector('.an-titulo');
      if (t) t.focus();
    }

    container.replaceChildren(
      h(
        'div',
        { class: 'an-tela' },
        h(
          'aside',
          { class: 'an-lado' },
          h('h2', {}, 'Anotações'),
          h('button', { type: 'button', class: 'btn primario', onClick: nova }, '+ Nova anotação'),
          h('input', { type: 'search', class: 'an-busca', placeholder: 'Buscar…', value: busca, 'aria-label': 'Buscar anotações', onInput: (e) => ((busca = e.target.value), desenharLista()) }),
          painelLista
        ),
        editor
      )
    );
    desenharLista();
    desenharEditor();
  }

  RPG.anotacoes = { render };
})();
