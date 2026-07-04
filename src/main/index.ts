import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as configManager from './configManager';
import * as envManager from './envManager';
import * as providerTester from './providerTester';
import * as opencodeLauncher from './opencodeLauncher';

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  const iconPath = path.join(__dirname, '..', '..', '..', 'build', 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    title: 'OpenCode Key Manager',
    icon: iconPath,
    backgroundColor: '#0E0E0E',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0E0E0E',
      symbolColor: '#A3A3A3',
      height: 32,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenu(null);

  // Check if built renderer exists; if so, use it. Otherwise try dev server.
  const rendererPath = path.join(__dirname, '..', '..', 'renderer', 'index.html');
  const useDevServer = process.env.VITE_DEV_SERVER === '1';

  if (useDevServer) {
    mainWindow.loadURL('http://localhost:5173');
  } else if (fs.existsSync(rendererPath)) {
    mainWindow.loadFile(rendererPath);
  } else {
    mainWindow.loadURL('http://localhost:5173');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  app.quit();
});

// ===== IPC Handlers =====

// Config management
ipcMain.handle('config:getPath', () => configManager.getConfigPath());
ipcMain.handle('config:load', () => configManager.loadConfig());
ipcMain.handle('config:save', (_event, config) => {
  configManager.saveConfig(config);
  return { success: true };
});
ipcMain.handle('config:backup', () => {
  const backupPath = configManager.backupConfig();
  return { success: true, path: backupPath };
});
ipcMain.handle('config:getBackups', () => configManager.getBackups());
ipcMain.handle('config:restoreBackup', (_event, name) => {
  return configManager.restoreBackup(name);
});
ipcMain.handle('config:addProvider', (_event, providerId, providerConfig) => {
  return configManager.addOrUpdateProvider(providerId, providerConfig);
});
ipcMain.handle('config:replaceProvider', (_event, providerId, providerConfig) => {
  return configManager.replaceWithProvider(providerId, providerConfig);
});
ipcMain.handle('config:removeProvider', (_event, providerId) => {
  return configManager.removeProvider(providerId);
});
ipcMain.handle('config:validate', (_event, config) => {
  return configManager.validateConfig(config);
});
ipcMain.handle('config:openFolder', () => {
  shell.openPath(configManager.getConfigDir());
});

// Environment management
ipcMain.handle('env:set', (_event, name, value) => {
  return envManager.setUserEnvVar(name, value);
});
ipcMain.handle('env:get', (_event, name) => {
  return envManager.getCurrentEnvVar(name);
});
ipcMain.handle('env:has', (_event, name) => {
  return envManager.hasEnvVar(name);
});
ipcMain.handle('env:mask', (_event, key) => {
  return envManager.maskKey(key);
});

// Provider testing
ipcMain.handle('provider:test', async (_event, baseURL, apiKey) => {
  return providerTester.testConnection(baseURL, apiKey);
});
ipcMain.handle('provider:fetchModels', async (_event, baseURL, apiKey) => {
  return providerTester.fetchModels(baseURL, apiKey);
});
ipcMain.handle('provider:testModel', async (_event, baseURL, apiKey, modelId) => {
  return providerTester.testModel(baseURL, apiKey, modelId);
});

// OpenCode launcher
ipcMain.handle('opencode:check', () => {
  return opencodeLauncher.checkOpenCodeInstalled();
});
ipcMain.handle('opencode:launch', (_event, projectPath) => {
  return opencodeLauncher.launchOpenCode(projectPath);
});
ipcMain.handle('opencode:npmPrefix', () => {
  return opencodeLauncher.getNpmPrefix();
});

// VS Code extension check
ipcMain.handle('env:hasVSCodeExtension', () => {
  return envManager.hasVSCodeExtension();
});

// Dialog
ipcMain.handle('dialog:selectFolder', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});
