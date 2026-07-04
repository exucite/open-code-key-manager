import { execSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Set a user-level environment variable using setx (persists across sessions).
 */
export function setUserEnvVar(name: string, value: string): { success: boolean; message: string } {
  try {
    if (!name || name.includes(' ')) {
      return { success: false, message: 'Некорректное имя переменной окружения.' };
    }
    if (!value) {
      return { success: false, message: 'Значение не может быть пустым.' };
    }

    execSync(`setx ${name} "${value}"`, { windowsHide: true });

    // Also set for current process so Test Connection works immediately
    process.env[name] = value;

    return { success: true, message: `Ключ сохранён в ${name}. Перезапустите VS Code и PowerShell, чтобы применить.` };
  } catch (error: any) {
    return { success: false, message: `Не удалось сохранить переменную окружения: ${error.message}` };
  }
}

/**
 * Get current value of an environment variable.
 * Checks current process env first, then reads from registry for fresh value.
 */
export function getCurrentEnvVar(name: string): string | undefined {
  // Process env (includes values set in this session)
  if (process.env[name]) {
    return process.env[name];
  }
  // Try reading from user registry (catches setx from other processes)
  try {
    const output = execSync(`reg query HKCU\\Environment /v ${name}`, {
      encoding: 'utf-8',
      windowsHide: true,
    });
    const match = output.match(/REG_(?:SZ|EXPAND_SZ)\s+(.+)/);
    if (match && match[1]) {
      const val = match[1].trim();
      // Cache in process.env for future use
      process.env[name] = val;
      return val;
    }
  } catch {}
  return undefined;
}

/**
 * Check if an environment variable is set (non-empty).
 */
export function hasEnvVar(name: string): boolean {
  const val = getCurrentEnvVar(name);
  return !!val && val.trim().length > 0;
}

/**
 * Mask an API key for display. Shows first 3 and last 4 characters.
 */
export function maskKey(key: string): string {
  if (!key || key.length < 10) {
    return '****';
  }
  const start = key.slice(0, 3);
  const end = key.slice(-4);
  return `${start}****${end}`;
}

/**
 * Check if VS Code OpenCode extension is installed.
 */
export function hasVSCodeExtension(): boolean {
  const extensionsDir = path.join(
    process.env.USERPROFILE || process.env.HOME || '',
    '.vscode',
    'extensions'
  );
  if (!fs.existsSync(extensionsDir)) return false;
  try {
    const dirs = fs.readdirSync(extensionsDir);
    return dirs.some((d) => d.toLowerCase().startsWith('opencode'));
  } catch {
    return false;
  }
}
