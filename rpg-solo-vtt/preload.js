// Ponte segura entre a interface (src/) e o processo principal (main.js).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  carregar: (id) => ipcRenderer.invoke('carregar', id),
  temArteMenu: () => ipcRenderer.invoke('tem-arte-menu'),
  faunaLer: () => ipcRenderer.invoke('fauna-ler'),
  faunaSalvar: (texto) => ipcRenderer.invoke('fauna-salvar', texto),
  faunaArte: (id, url) => ipcRenderer.invoke('fauna-arte', id, url),
  salvar: (id, dados) => ipcRenderer.invoke('salvar', id, dados),
  salvarSync: (id, dados) => ipcRenderer.sendSync('salvar-sync', id, dados),
  obterAtual: () => ipcRenderer.invoke('obter-atual'),
  definirAtual: (id) => ipcRenderer.invoke('definir-atual', id),
  listarCampanhas: () => ipcRenderer.invoke('listar-campanhas'),
  excluirCampanha: (id) => ipcRenderer.invoke('excluir-campanha', id),
  exportarFicha: (ficha, opc) => ipcRenderer.invoke('exportar-ficha', ficha, opc),
  importarFicha: (opc) => ipcRenderer.invoke('importar-ficha', opc),
  listarBackups: (id) => ipcRenderer.invoke('listar-backups', id),
  lerBackup: (id, nome) => ipcRenderer.invoke('ler-backup', id, nome),
  abrirPasta: () => ipcRenderer.invoke('abrir-pasta'),
  versao: () => ipcRenderer.invoke('versao'),
});
