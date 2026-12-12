// Rolagem de dados: expressões como 2d6+1, atalhos d4…d100 e histórico guardado na campanha.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const { h } = RPG;
  const camp = () => RPG.getCamp();

  const sorteia = (n) => 1 + Math.floor(Math.random() * n);

  // "2d6+1d4-2" -> { total, detalhe } ou null se a expressão for inválida
  function rolar(expr) {
    const t = String(expr || '').toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');
    if (!t || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(t)) return null;
    const partes = t.match(/[+-]?(\d*d\d+|\d+)/g);
    let total = 0;
    const det = [];
    const anim = [];
    for (const p of partes) {
      const sinal = p[0] === '-' ? -1 : 1;
      const corpo = p.replace(/^[+-]/, '');
      if (corpo.includes('d')) {
        const [a, b] = corpo.split('d');
        const qtd = a === '' ? 1 : parseInt(a, 10);
        const lados = parseInt(b, 10);
        if (qtd < 1 || qtd > 100 || lados < 2 || lados > 1000) return null;
        const rs = Array.from({ length: qtd }, () => sorteia(lados));
        total += sinal * rs.reduce((x, y) => x + y, 0);
        rs.forEach((v) => anim.push({ lados, valor: v }));
        det.push((sinal < 0 ? '−' : '') + `${qtd}d${lados} [${rs.join(', ')}]`);
      } else {
        total += sinal * parseInt(corpo, 10);
        det.push((sinal < 0 ? '−' : '+') + corpo);
      }
    }
    try { RPG.dados3d && RPG.dados3d.mostrar(anim); } catch (e) {}
    return { total, detalhe: det.join(' '), anim };
  }

  function lancar(expr) {
    const r = rolar(expr);
    if (!r) return null;
    const c = camp();
    c.dados = c.dados || [];
    c.dados.unshift({ id: RPG.uid(), expr: String(expr).trim(), total: r.total, detalhe: r.detalhe });
    c.dados = c.dados.slice(0, 40);
    return r;
  }

  function janela() {
    const c = camp();
    const saida = h('div', { class: 'dados-saida' });
    const hist = h('ul', { class: 'dados-hist' });
    const entrada = h('input', { type: 'text', class: 'dados-in', placeholder: 'ex.: 2d6+1', 'aria-label': 'Expressão de dados' });
    const desenhar = () => {
      hist.replaceChildren(...(c.dados || []).slice(0, 12).map((d) => h('li', {}, h('strong', {}, String(d.total)), ' ', h('small', {}, `${d.expr} → ${d.detalhe}`))));
      if (!hist.children.length) hist.append(h('li', { class: 'vazio' }, 'Nenhuma rolagem ainda.'));
    };
    const rola = (expr) => {
      const r = lancar(expr);
      if (!r) return RPG.toast('Expressão inválida. Use algo como 1d20, 2d6+3 ou d100.');
      saida.replaceChildren(h('div', { class: 'dados-total' }, String(r.total)), h('small', {}, `${expr} → ${r.detalhe}`));
      if (RPG.drama) RPG.drama.mostrar(expr, r);
      desenhar();
      RPG.aoMudarRelogio && RPG.aoMudarRelogio();
    };
    entrada.addEventListener('keydown', (e) => e.key === 'Enter' && rola(entrada.value));
    desenhar();
    const corpo = h(
      'div',
      { class: 'dados' },
      h('div', { class: 'dados-rapidos' }, [4, 6, 8, 10, 12, 20, 100].map((n) => h('button', { type: 'button', class: 'btn pequeno', onClick: () => rola('1d' + n) }, 'd' + n))),
      h('div', { class: 'dados-linha' }, entrada, h('button', { type: 'button', class: 'btn primario', onClick: () => rola(entrada.value) }, 'Rolar')),
      h('label', { class: 'dados-anim' }, 'Animação 3D: ', (() => {
        const sel = h('select', { 'aria-label': 'Animação dos dados' },
          h('option', { value: 'rapido' }, '3D rápido'), h('option', { value: 'completo' }, '3D completo'), h('option', { value: 'off' }, 'Desligado'));
        sel.value = RPG.dados3d ? RPG.dados3d.modo() : 'off';
        sel.addEventListener('change', () => RPG.dados3d && RPG.dados3d.setModo(sel.value));
        return sel;
      })()),
      saida,
      h('h4', { class: 'sub-titulo' }, 'Histórico'),
      hist
    );
    RPG.modal({ titulo: '🎲 Dados', corpo, botoes: [{ texto: 'Fechar' }] });
    setTimeout(() => entrada.focus(), 50);
  }

  RPG.dados = { rolar, lancar, janela };
})();
