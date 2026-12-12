// Glossário dos "balões informativos": ao passar o mouse sobre estas palavras
// (em ataques na ficha e na Wiki) aparece a descrição.
// Para criar outro, copie uma linha e mude o termo e a descrição.
(function () {
  const RPG = (window.RPG = window.RPG || {});

  RPG.GLOSSARIO = [
    {
      termo: 'Sangramento',
      descricao: "Destreza x Resistência ┃ Inimigo ganha 1 Ferimento por 1d2 Turno's.",
    },
  ];

  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = () =>
    RPG.GLOSSARIO.length ? new RegExp('(' + RPG.GLOSSARIO.map((g) => esc(g.termo)).join('|') + ')', 'gi') : null;

  RPG.temTermo = (texto) => {
    const r = regex();
    return !!(r && r.test(String(texto == null ? '' : texto)));
  };

  // devolve uma lista de nós: texto comum + <span class="termo" data-balao="…"> nas palavras do glossário
  RPG.comBaloes = (texto) => {
    texto = String(texto == null ? '' : texto);
    const r = regex();
    if (!r) return [document.createTextNode(texto)];
    return texto.split(r).map((parte, i) => {
      if (i % 2 === 0) return document.createTextNode(parte);
      const g = RPG.GLOSSARIO.find((x) => x.termo.toLowerCase() === parte.toLowerCase());
      return RPG.h('span', { class: 'termo', tabindex: '0', 'data-balao': g ? g.descricao : '' }, parte);
    });
  };

  // Linha "Bônus de Perícia" (Wiki e ficha) com balão listando os pontos ganhos/perdidos
  RPG.textoBonus = (bonus) =>
    'Bônus de Perícia\n' + bonus.map((b) => `${b.valor > 0 ? '+' : '−'}${Math.abs(b.valor)} ${b.pericia}`).join('\n');
  RPG.linhaBonus = (bonus) => {
    const lista = (bonus || []).filter((b) => b.pericia && b.valor);
    if (!lista.length) return null;
    return RPG.h(
      'div',
      { class: 'at-campo at-bonus-linha' },
      RPG.h('span', { class: 'at-rot' }, RPG.h('span', { class: 'termo', tabindex: '0', 'data-balao': RPG.textoBonus(lista) }, 'Bônus de Perícia')),
      RPG.h('span', { class: 'bonus-resumo' }, lista.length === 1 ? '1 perícia' : lista.length + ' perícias')
    );
  };

  // Versão aberta (sem balão) do Bônus de Perícia, para a Wiki: mostra todos os pontos como etiquetas
  RPG.bonusAberto = (bonus) => {
    const lista = (bonus || []).filter((b) => b.pericia && b.valor);
    if (!lista.length) return null;
    return RPG.h(
      'div',
      { class: 'bonus-aberto' },
      RPG.h('div', { class: 'bonus-aberto-t' }, 'Bônus de Perícia'),
      RPG.h('div', { class: 'bonus-chips' }, lista.map((b) => RPG.h('span', { class: 'bonus-chip ' + (b.valor < 0 ? 'neg' : 'pos') }, `${b.valor > 0 ? '+' : '−'}${Math.abs(b.valor)} ${b.pericia}`)))
    );
  };
})();
