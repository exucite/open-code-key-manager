import React, { useState, useEffect } from 'react';
import { LogEntry } from '../../shared/types';

interface Props {
  addLog: (message: string, level?: LogEntry['level']) => void;
  showToast: (message: string) => void;
}

interface CheckItem {
  id: string;
  label: string;
  checked: boolean;
  detail?: string;
}

export default function SetupChecklist({ addLog, showToast }: Props) {
  const [checks, setChecks] = useState<CheckItem[]>([
    { id: 'cli', label: 'OpenCode CLI установлен', checked: false },
    { id: 'envKey', label: 'API-ключ сохранён в переменной окружения', checked: false },
    { id: 'configExists', label: 'Файл opencode.json существует', checked: false },
    { id: 'vscodeRestarted', label: 'VS Code перезапущен после setx', checked: false },
    { id: 'extension', label: 'Расширение OpenCode установлено', checked: false },
    { id: 'terminal', label: 'В терминале работает opencode --version', checked: false },
  ]);
  const [npmPrefix, setNpmPrefix] = useState('');

  useEffect(() => {
    runChecks();
  }, []);

  async function runChecks() {
    const updated = [...checks];
    const cliResult = await window.electronAPI.opencode.check();
    updated[0].checked = cliResult.installed;
    updated[0].detail = cliResult.installed ? `Версия ${cliResult.version}` : 'CLI не найден в PATH';
    updated[5].checked = cliResult.installed;
    updated[5].detail = cliResult.installed ? cliResult.version : 'Не найден';

    try {
      await window.electronAPI.config.load();
      updated[2].checked = true;
      updated[2].detail = 'Файл найден';
    } catch {
      updated[2].checked = false;
      updated[2].detail = 'Файл не найден';
    }

    // Check VS Code extension
    const hasExt = await window.electronAPI.env.hasVSCodeExtension();
    updated[4].checked = hasExt;
    updated[4].detail = hasExt ? 'Расширение найдено' : 'Не найдено в .vscode/extensions';

    const prefix = await window.electronAPI.opencode.npmPrefix();
    setNpmPrefix(prefix);

    setChecks(updated);
    addLog('Проверка окружения выполнена', 'info');
  }

  function handleCopyInstructions() {
    const instructions = [
      'Настройка OpenCode для VS Code',
      '',
      '1. Установите OpenCode CLI:',
      '   npm install -g opencode-ai',
      '',
      '2. Проверьте установку:',
      '   opencode --version',
      '',
      '3. Если команда не найдена, добавьте npm global bin в PATH:',
      '   npm config get prefix',
      '',
      '4. Настройте файл opencode.json:',
      '   %USERPROFILE%\\.config\\opencode\\opencode.json',
      '',
      '5. Сохраните API-ключ:',
      '   setx CVC_API_KEY "ваш-ключ"',
      '',
      '6. Полностью перезапустите VS Code.',
      '',
      '7. Откройте OpenCode: Ctrl+Shift+P затем OpenCode: New Session.',
    ].join('\n');

    navigator.clipboard.writeText(instructions);
    showToast('Скопировано');
  }

  return (
    <div>
      <h1 className="text-h1 text-text mb-2">Настройка VS Code</h1>
      <p className="text-body text-secondary mb-10">
        Проверьте, что всё готово для работы OpenCode в VS Code.
      </p>

      {/* Checklist */}
      <div className="mb-8">
        {checks.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-[auto_1fr] gap-4 items-start td"
          >
            <span className={`dot mt-2 ${item.checked ? 'bg-success' : 'dot-empty'}`} />
            <div>
              <div className="text-body text-text">{item.label}</div>
              {item.detail && <div className="text-small text-muted mt-0.5">{item.detail}</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mb-10">
        <button onClick={runChecks} className="btn btn-secondary">Проверить заново</button>
        <button onClick={handleCopyInstructions} className="btn btn-secondary">
          Скопировать инструкцию
        </button>
      </div>

      {/* Install */}
      <section className="mb-8">
        <h2 className="text-h2 text-text mb-3">Установка</h2>
        <div className="mono text-text bg-elevated border border-border rounded px-3 py-2">
          npm install -g opencode-ai
        </div>
        <p className="text-small text-muted mt-2">После установки перезапустите терминал и VS Code.</p>
      </section>

      {npmPrefix && (
        <section>
          <h2 className="text-h2 text-text mb-3">Путь к npm global</h2>
          <div className="mono text-text bg-elevated border border-border rounded px-3 py-2">
            {npmPrefix}
          </div>
          <p className="text-small text-muted mt-2">
            Если команда opencode не находится, добавьте этот путь в PATH.
          </p>
        </section>
      )}
    </div>
  );
}
