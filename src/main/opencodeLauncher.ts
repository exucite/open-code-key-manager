import { execSync, spawn } from 'child_process';

/**
 * Check if OpenCode CLI is installed and accessible.
 */
export function checkOpenCodeInstalled(): { installed: boolean; version?: string; message: string } {
  try {
    const result = execSync('opencode --version', { encoding: 'utf-8', windowsHide: true });
    return { installed: true, version: result.trim(), message: `OpenCode ${result.trim()} установлен.` };
  } catch {
    return {
      installed: false,
      message: 'OpenCode CLI не установлен или не в PATH.',
    };
  }
}

/**
 * Launch OpenCode in the specified project directory.
 */
export function launchOpenCode(projectPath: string): { success: boolean; message: string } {
  try {
    const child = spawn('opencode', [], {
      cwd: projectPath,
      detached: true,
      shell: true,
      stdio: 'ignore',
      windowsHide: false,
    });
    child.unref();
    return { success: true, message: `OpenCode запущен в ${projectPath}` };
  } catch (error: any) {
    return { success: false, message: `Не удалось запустить OpenCode: ${error.message}` };
  }
}

/**
 * Get npm global prefix path (useful for troubleshooting PATH issues).
 */
export function getNpmPrefix(): string {
  try {
    return execSync('npm config get prefix', { encoding: 'utf-8', windowsHide: true }).trim();
  } catch {
    return '';
  }
}
