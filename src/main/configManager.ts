import * as fs from 'fs';
import * as path from 'path';
import { OpenCodeConfig, ProviderConfig } from '../shared/types';

const CONFIG_DIR = path.join(process.env.USERPROFILE || process.env.HOME || '', '.config', 'opencode');
const CONFIG_FILE = path.join(CONFIG_DIR, 'opencode.json');

export function getConfigPath(): string {
  return CONFIG_FILE;
}

export function getConfigDir(): string {
  return CONFIG_DIR;
}

export function ensureConfigExists(): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
  if (!fs.existsSync(CONFIG_FILE)) {
    const defaultConfig: OpenCodeConfig = {
      $schema: 'https://opencode.ai/config.json',
      provider: {},
    };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2), 'utf-8');
  }
}

export function loadConfig(): OpenCodeConfig {
  ensureConfigExists();
  const content = fs.readFileSync(CONFIG_FILE, 'utf-8');
  return JSON.parse(content) as OpenCodeConfig;
}

export function saveConfig(config: OpenCodeConfig): void {
  ensureConfigExists();
  const json = JSON.stringify(config, null, 2);
  // Validate JSON before saving
  JSON.parse(json);
  fs.writeFileSync(CONFIG_FILE, json, 'utf-8');
}

export function backupConfig(): string | null {
  if (!fs.existsSync(CONFIG_FILE)) {
    return null;
  }
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backupName = `opencode.backup.${timestamp}.json`;
  const backupPath = path.join(CONFIG_DIR, backupName);
  fs.copyFileSync(CONFIG_FILE, backupPath);
  return backupPath;
}

export function getBackups(): string[] {
  if (!fs.existsSync(CONFIG_DIR)) return [];
  return fs
    .readdirSync(CONFIG_DIR)
    .filter((f) => f.startsWith('opencode.backup.') && f.endsWith('.json'))
    .sort()
    .reverse();
}

export function restoreBackup(backupName: string): OpenCodeConfig {
  const backupPath = path.join(CONFIG_DIR, backupName);
  if (!fs.existsSync(backupPath)) {
    throw new Error(`Backup file not found: ${backupName}`);
  }
  const content = fs.readFileSync(backupPath, 'utf-8');
  const config = JSON.parse(content) as OpenCodeConfig;
  saveConfig(config);
  return config;
}

export function addOrUpdateProvider(providerId: string, providerConfig: ProviderConfig): OpenCodeConfig {
  backupConfig();
  const config = loadConfig();
  if (!config.provider) {
    config.provider = {};
  }
  config.provider[providerId] = providerConfig;
  saveConfig(config);
  return config;
}

export function replaceWithProvider(providerId: string, providerConfig: ProviderConfig): OpenCodeConfig {
  backupConfig();
  const config: OpenCodeConfig = {
    $schema: 'https://opencode.ai/config.json',
    provider: {
      [providerId]: providerConfig,
    },
  };
  saveConfig(config);
  return config;
}

export function removeProvider(providerId: string): OpenCodeConfig {
  backupConfig();
  const config = loadConfig();
  if (config.provider && config.provider[providerId]) {
    delete config.provider[providerId];
  }
  saveConfig(config);
  return config;
}

export function validateConfig(config: OpenCodeConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (config.provider) {
    for (const [id, prov] of Object.entries(config.provider)) {
      if (!id || id.includes(' ')) {
        errors.push(`Некорректный ID провайдера "${id}" (пустой или содержит пробелы).`);
      }
      if (!prov.options?.baseURL) {
        errors.push(`У провайдера "${id}" не задан baseURL.`);
      }
      if (!prov.options?.apiKey) {
        errors.push(`У провайдера "${id}" не задан apiKey.`);
      }
      if (prov.options?.apiKey && !prov.options.apiKey.startsWith('{env:')) {
        errors.push(`У провайдера "${id}" ключ записан напрямую. Используйте формат {env:VARIABLE_NAME}.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
