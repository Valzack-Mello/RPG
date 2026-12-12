// "Balão informativo": ao passar o mouse sobre uma palavra registrada (ex.: Sangramento),
// aparece uma descrição. As palavras e textos vêm da Wiki, seção "Balões informativos" (id 'baloes').
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h, norm } = RPG;

  const ID_SECAO = 'baloes';

  // [{ nome, texto, chave }] — maiores primeiro, para "Dano de fogo" ganhar de "Dano"
  function termos() {
    const camp = RPG.getCamp && RPG.getCamp();
    const sec = camp && camp.wiki.secoes.find((s) => s.id === ID_SECAO);
    if (!sec) return [];
    const lista = [];
    for (const c of sec.categorias)
      for (const e of c.entradas) if (norm(e.nome) && e.descricao) lista.push({ chave: norm(e.nome), texto: e.descricao });
    return lista.sort((a, b) => b.chave.length - a.chave.length);
  }

  // mesma "forma" do texto original, mas sem acento e em minúsculas (1 letra = 1 letra)
  const semAcento = (t) =>
    t
      .split('')
      .map((c) => c.normalize('NFD')[0].toLowerCase())
      .join('');
  const ehLetra = (c) => !!c && /[a-z0-9]/.test(c);

  // texto -> lista de nós: texto comum + <span class="termo" data-balao="..."> nos termos achados
  function nodes(texto) {
    texto = String(texto == null ? '' : texto);
    const ts = termos();
    if (!ts.length || !texto) return [texto];
    const base = semAcento(texto);
    const achados = [];
    for (const t of ts) {
      let i = 0;
      while ((i = base.indexOf(t.chave, i)) !== -1) {
        const fim = i + t.chave.length;
        const livre = !achados.some((a) => i < a.fim && fim > a.ini);
        if (livre && !ehLetra(base[i - 1]) && !ehLetra(base[fim])) achados.push({ ini: i, fim, texto: t.texto });
        i = fim;
      }
    }
    if (!achados.length) return [texto];
    achados.sort((a, b) => a.ini - b.ini);
    const saida = [];
    let pos = 0;
    for (const a of achados) {
      if (a.ini > pos) saida.push(texto.slice(pos, a.ini));
      saida.push(h('span', { class: 'termo', 'data-balao': a.texto, tabindex: '0' }, texto.slice(a.ini, a.fim)));
      pos = a.fim;
    }
    if (pos < texto.length) saida.push(texto.slice(pos));
    return saida;
  }

  const temTermo = (texto) => nodes(texto).some((n) => typeof n !== 'string');

  // Campo de texto editável que, quando tem um termo, mostra o balão ao passar o mouse.
  // Parado ele mostra o texto "vestido"; ao clicar, vira campo para editar.
  function campo(valor, { classe, rotulo, onInput }) {
    const entrada = h('input', {
      type: 'text',
      class: classe,
      value: valor == null ? '' : valor,
      'aria-label': rotulo,
      onInput: (e) => onInput(e.target.value),
    });
    const vista = h('div', { class: 'campo-vista ' + classe });
    const raiz = h('div', { class: 'campo-balao' }, vista, entrada);

    function atualizar() {
      const usar = temTermo(entrada.value) && document.activeElement !== entrada;
      vista.hidden = !usar;
      entrada.hidden = usar;
      if (usar) vista.replaceChildren(...nodes(entrada.value));
    }
    vista.addEventListener('mousedown', (e) => {
      if (e.target.closest('.termo') && e.detail === 1) {
        // um clique simples no termo só mostra o balão; duplo clique ou clique fora edita
      }
      e.preventDefault();
      vista.hidden = true;
      entrada.hidden = false;
      entrada.focus();
    });
    entrada.addEventListener('blur', atualizar);
    atualizar();
    return raiz;
  }

  RPG.balao = { nodes, campo, termos, ID_SECAO };
})();
