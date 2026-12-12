// Salvar/carregar. No programa (Electron) usa arquivos em Documentos/RPG Solo.
// Se abrir o index.html num navegador comum (para testes), usa o localStorage.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const CHAVE = 'rpgsolo.campanha';
  const api = window.api;

  const CHAVE_LISTA = 'rpgsolo.campanhas'; // navegador: ids das campanhas além da principal
  const CHAVE_ATUAL = 'rpgsolo.atual';
  const chaveDe = (id) => (id === 'principal' ? CHAVE : CHAVE + '.' + id);
  const chaveBkp = (id) => 'rpgsolo.backups' + (id === 'principal' ? '' : '.' + id);
  const lerJson = (k, vazio) => {
    try {
      const s = localStorage.getItem(k);
      return s ? JSON.parse(s) : vazio;
    } catch (e) {
      return vazio;
    }
  };
  const lerBkpLocal = (id) => lerJson(chaveBkp(id), []);
  const idsLocais = () => lerJson(CHAVE_LISTA, []);

  RPG.store = {
    id: 'principal', // campanha aberta no momento

    async obterAtual() {
      if (api) return api.obterAtual();
      const id = localStorage.getItem(CHAVE_ATUAL);
      return id && (id === 'principal' || idsLocais().includes(id)) ? id : 'principal';
    },
    async definirAtual(id) {
      if (api) return api.definirAtual(id);
      localStorage.setItem(CHAVE_ATUAL, id);
      return true;
    },
    async listarCampanhas() {
      if (api) return api.listarCampanhas();
      const ids = [...(localStorage.getItem(CHAVE) ? ['principal'] : []), ...idsLocais()];
      return ids.map((id) => {
        const d = lerJson(chaveDe(id), {});
        return { id, nome: d.nome || id, tema: (d.config && d.config.tema) || '', data: 0 };
      });
    },
    async excluirCampanha(id) {
      if (api) return api.excluirCampanha(id);
      localStorage.removeItem(chaveDe(id));
      localStorage.setItem(CHAVE_LISTA, JSON.stringify(idsLocais().filter((x) => x !== id)));
      return true;
    },

    async carregarDe(id) {
      if (api) return api.carregar(id);
      return lerJson(chaveDe(id), null);
    },

    async carregar() {
      if (api) return api.carregar(RPG.store.id);
      return lerJson(chaveDe(RPG.store.id), null);
    },

    async salvar(camp) {
      return RPG.store.salvarEm(RPG.store.id, camp);
    },
    async salvarEm(id, camp) {
      if (api) return api.salvar(id, JSON.stringify(camp)); // texto compacto: mais leve que copiar o objeto inteiro entre processos
      localStorage.setItem(chaveDe(id), JSON.stringify(camp));
      if (id !== 'principal' && !idsLocais().includes(id)) localStorage.setItem(CHAVE_LISTA, JSON.stringify([...idsLocais(), id]));
      RPG.store.copiaLocal(id, camp);
      return true;
    },

    // usado ao fechar a janela (precisa ser instantaneo)
    salvarSync(camp) {
      try {
        if (api) return api.salvarSync(RPG.store.id, JSON.stringify(camp));
        localStorage.setItem(chaveDe(RPG.store.id), JSON.stringify(camp));
      } catch (e) {}
    },

    async exportarFicha(ficha, opc = {}) {
      if (api) return api.exportarFicha(ficha, opc);
      const blob = new Blob([JSON.stringify(ficha, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (opc.nome || ficha.nome || 'ficha') + '.' + (opc.sufixo || 'ficha') + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return true;
    },

    // devolve o objeto lido, null (cancelou) ou {__erro}
    async importarFicha(opc = {}) {
      if (api) return api.importarFicha(opc);
      return new Promise((res) => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.json,application/json';
        inp.onchange = async () => {
          const f = inp.files[0];
          if (!f) return res(null);
          try {
            res(JSON.parse(await f.text()));
          } catch (e) {
            res({ __erro: 'Arquivo inválido' });
          }
        };
        inp.click();
      });
    },

    // ---- backups: no programa ficam em Documentos/RPG Solo/backups; no navegador, no localStorage
    async listarBackups() {
      if (api) return api.listarBackups(RPG.store.id);
      return lerBkpLocal(RPG.store.id).map((b) => ({ nome: b.nome, tamanho: b.json.length, data: b.data }));
    },
    async lerBackup(nome) {
      if (api) return api.lerBackup(RPG.store.id, nome);
      const b = lerBkpLocal(RPG.store.id).find((x) => x.nome === nome);
      return b ? JSON.parse(b.json) : null;
    },
    // so no navegador (no programa, o main.js faz isso sozinho)
    copiaLocal(id, camp) {
      if (api) return;
      try {
        const lista = lerBkpLocal(id);
        if (lista[0] && Date.now() - lista[0].data < 10 * 60 * 1000) return;
        lista.unshift({ nome: 'campanha_' + new Date().toISOString(), data: Date.now(), json: JSON.stringify(camp) });
        localStorage.setItem(chaveBkp(id), JSON.stringify(lista.slice(0, 10)));
      } catch (e) {}
    },

    async abrirPasta() {
      if (api) return api.abrirPasta();
      RPG.toast('Abrir pasta só funciona no programa instalado.');
    },
  };
})();
