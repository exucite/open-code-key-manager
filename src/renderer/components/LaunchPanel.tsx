import React, { useState, useEffect } from 'react';
import { LogEntry } from '../../shared/types';

interface Props {
  addLog: (message: string, level?: LogEntry['level']) => void;
}

export default function LaunchPanel({ addLog }: Props) {
  const [projectPath, setProjectPath] = useState('');
  const [status, setStatus] = useState<{ installed: boolean; message: string }>({ installed: false, message: '' });
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    check();
  }, []);

  async function check() {
    const result = await window.electronAPI.opencode.check();
    setStatus(result);
  }

  async function handleBrowse() {
    const folder = await window.electronAPI.dialog.selectFolder();
    if (folder) setProjectPath(folder);
  }

  async function handleLaunch() {
    if (!projectPath.trim()) {
      addLog('Сначала выберите папку проекта', 'warning');
      return;
    }
    setLaunching(true);
    const result = await window.electronAPI.opencode.launch(projectPath);
    if (result.success) {
      addLog(`OpenCode запущен в ${projectPath}`, 'success');
    } else {
      addLog(result.message, 'error');
    }
    setLaunching(false);
  }

  return (
    <div>
      <h1 className="text-h1 text-text mb-2">Запуск</h1>
      <p className="text-body text-secondary mb-10">Запустить OpenCode в папке проекта.</p>

      {/* Status */}
      <section className="mb-8">
        <h2 className="text-h2 text-text mb-3">Статус CLI</h2>
        <div className="flex items-center gap-2">
          <span className={`dot ${status.installed ? 'bg-success' : 'bg-error'}`} />
          <span className="text-body text-secondary">
            {status.installed ? status.message : 'OpenCode CLI не установлен или не в PATH.'}
          </span>
        </div>
        {!status.installed && (
          <div className="mt-4">
            <div className="text-small text-muted mb-1">Установить:</div>
            <div className="mono text-text bg-elevated border border-border rounded px-3 py-2 inline-block">
              npm install -g opencode-ai
            </div>
          </div>
        )}
      </section>

      {/* Path */}
      <section className="mb-8">
        <h2 className="text-h2 text-text mb-3">Папка проекта</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={projectPath}
            onChange={(e) => setProjectPath(e.target.value)}
            placeholder="C:\путь\к\проекту"
            className="input input-mono flex-1"
          />
          <button onClick={handleBrowse} className="btn btn-secondary">Выбрать</button>
        </div>
      </section>

      <button
        onClick={handleLaunch}
        disabled={launching || !status.installed || !projectPath.trim()}
        className="btn btn-primary"
      >
        {launching ? 'Запуск' : 'Запустить OpenCode'}
      </button>
    </div>
  );
}
