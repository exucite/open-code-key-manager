import React, { useState, useEffect, useCallback } from 'react';
import { LogEntry } from '../../shared/types';

interface Props {
  addLog: (message: string, level?: LogEntry['level']) => void;
  showToast: (message: string) => void;
}

export default function ConfigView({ addLog, showToast }: Props) {
  const [configPath, setConfigPath] = useState('');
  const [configJson, setConfigJson] = useState('');
  const [savedJson, setSavedJson] = useState('');
  const [backups, setBackups] = useState<string[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const hasChanges = configJson !== savedJson;

  useEffect(() => {
    loadAll();
  }, []);

  // Keyboard shortcut: Ctrl+S to save
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        if (hasChanges) handleSave();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [configJson, savedJson]);

  async function loadAll() {
    setLoading(true);
    try {
      const path = await window.electronAPI.config.getPath();
      setConfigPath(path);
      const cfg = await window.electronAPI.config.load();
      const json = JSON.stringify(cfg, null, 2);
      setConfigJson(json);
      setSavedJson(json);
      const bkps = await window.electronAPI.config.getBackups();
      setBackups(bkps);
      addLog('Конфиг загружен', 'info');
    } catch (err: any) {
      addLog(`Не удалось загрузить конфиг: ${err.message}`, 'error');
    }
    setLoading(false);
  }

  async function handleValidate() {
    try {
      const parsed = JSON.parse(configJson);
      const result = await window.electronAPI.config.validate(parsed);
      setValidationErrors(result.errors);
      if (result.valid) {
        addLog('Конфиг корректен', 'success');
        showToast('Валидно');
      } else {
        addLog(`В конфиге ошибок: ${result.errors.length}`, 'warning');
      }
    } catch (err: any) {
      setValidationErrors([`Некорректный JSON: ${err.message}`]);
      addLog('JSON конфига повреждён', 'error');
    }
  }

  async function handleSave() {
    try {
      const parsed = JSON.parse(configJson);
      const validation = await window.electronAPI.config.validate(parsed);
      if (!validation.valid) {
        setValidationErrors(validation.errors);
        addLog('Нельзя сохранить: есть ошибки', 'error');
        return;
      }
      await window.electronAPI.config.backup();
      await window.electronAPI.config.save(parsed);
      setSavedJson(configJson);
      addLog('Конфиг сохранён', 'success');
      showToast('Сохранено');
      const bkps = await window.electronAPI.config.getBackups();
      setBackups(bkps);
    } catch (err: any) {
      addLog(`Не удалось сохранить: ${err.message}`, 'error');
    }
  }

  async function handleRestore(name: string) {
    try {
      const restored = await window.electronAPI.config.restoreBackup(name);
      const json = JSON.stringify(restored, null, 2);
      setConfigJson(json);
      setSavedJson(json);
      setValidationErrors([]);
      addLog(`Восстановлено из ${name}`, 'success');
      showToast('Восстановлено');
    } catch (err: any) {
      addLog(`Не удалось восстановить: ${err.message}`, 'error');
    }
  }

  async function handleOpenFolder() {
    await window.electronAPI.config.openFolder();
  }

  function handleCopyToClipboard() {
    navigator.clipboard.writeText(configJson);
    showToast('Скопировано');
  }

  async function handleBackup() {
    const result = await window.electronAPI.config.backup();
    if (result.path) {
      addLog(`Создан бэкап`, 'success');
      showToast('Бэкап создан');
      const bkps = await window.electronAPI.config.getBackups();
      setBackups(bkps);
    }
  }

  if (loading) {
    return <p className="text-secondary">Загрузка</p>;
  }

  return (
    <div>
      <div className="flex items-baseline gap-3 mb-1">
        <h1 className="text-h1 text-text">Конфиг</h1>
        {hasChanges && <span className="text-small text-warning">несохранённые изменения</span>}
      </div>
      <p className="text-small text-muted font-mono mb-10">{configPath}</p>

      {/* Actions */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <button onClick={handleValidate} className="btn btn-secondary">Проверить</button>
        <button onClick={handleSave} className="btn btn-primary">Сохранить</button>
        <button onClick={handleBackup} className="btn btn-secondary">Бэкап</button>
        <button onClick={handleCopyToClipboard} className="btn btn-secondary">Копировать</button>
        <button onClick={handleOpenFolder} className="btn btn-secondary">Открыть папку</button>
        <button onClick={loadAll} className="btn btn-ghost">Перечитать</button>
      </div>

      {/* Errors */}
      {validationErrors.length > 0 && (
        <div className="border border-border rounded p-4 mb-6">
          <div className="text-small text-error mb-2">Ошибки валидации</div>
          {validationErrors.map((err, i) => (
            <div key={i} className="text-small text-secondary mono">— {err}</div>
          ))}
        </div>
      )}

      {/* Editor */}
      <textarea
        value={configJson}
        onChange={(e) => setConfigJson(e.target.value)}
        className="textarea-mono h-80"
        spellCheck={false}
      />

      {/* Backups */}
      {backups.length > 0 && (
        <section className="mt-8">
          <h2 className="text-h2 text-text mb-4">Бэкапы</h2>
          <div>
            <div className="grid grid-cols-[1fr_auto] gap-4">
              <div className="th">Файл</div>
              <div className="th"></div>
            </div>
            {backups.map((name) => (
              <div key={name} className="grid grid-cols-[1fr_auto] gap-4 items-center td">
                <span className="mono text-text truncate">{name}</span>
                <button
                  onClick={() => handleRestore(name)}
                  className="btn btn-secondary !h-7"
                >
                  Восстановить
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
