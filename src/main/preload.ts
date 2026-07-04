import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Config
  config: {
    getPath: () => ipcRenderer.invoke('config:getPath'),
    load: () => ipcRenderer.invoke('config:load'),
    save: (config: any) => ipcRenderer.invoke('config:save', config),
    backup: () => ipcRenderer.invoke('config:backup'),
    getBackups: () => ipcRenderer.invoke('config:getBackups'),
    restoreBackup: (name: string) => ipcRenderer.invoke('config:restoreBackup', name),
    addProvider: (id: string, config: any) => ipcRenderer.invoke('config:addProvider', id, config),
    replaceProvider: (id: string, config: any) => ipcRenderer.invoke('config:replaceProvider', id, config),
    removeProvider: (id: string) => ipcRenderer.invoke('config:removeProvider', id),
    validate: (config: any) => ipcRenderer.invoke('config:validate', config),
    openFolder: () => ipcRenderer.invoke('config:openFolder'),
  },
  // Environment
  env: {
    set: (name: string, value: string) => ipcRenderer.invoke('env:set', name, value),
    get: (name: string) => ipcRenderer.invoke('env:get', name),
    has: (name: string) => ipcRenderer.invoke('env:has', name),
    mask: (key: string) => ipcRenderer.invoke('env:mask', key),
    hasVSCodeExtension: () => ipcRenderer.invoke('env:hasVSCodeExtension'),
  },
  // Provider
  provider: {
    test: (baseURL: string, apiKey: string) => ipcRenderer.invoke('provider:test', baseURL, apiKey),
    fetchModels: (baseURL: string, apiKey: string) => ipcRenderer.invoke('provider:fetchModels', baseURL, apiKey),
    testModel: (baseURL: string, apiKey: string, modelId: string) => ipcRenderer.invoke('provider:testModel', baseURL, apiKey, modelId),
  },
  // OpenCode
  opencode: {
    check: () => ipcRenderer.invoke('opencode:check'),
    launch: (projectPath: string) => ipcRenderer.invoke('opencode:launch', projectPath),
    npmPrefix: () => ipcRenderer.invoke('opencode:npmPrefix'),
  },
  // Dialog
  dialog: {
    selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
  },
});
