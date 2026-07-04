import React, { useState, useEffect } from 'react';
import { ProviderDefinition, LogEntry } from '../../shared/types';
import { DEFAULT_PROVIDERS } from '../../shared/providers';
import { humanizeModelId } from '../../shared/modelName';
import ConfirmModal from './ConfirmModal';

interface Props {
  selectedProviderId: string | null;
  onSelectProvider: (id: string | null) => void;
  addLog: (message: string, level?: LogEntry['level']) => void;
  showToast: (message: string) => void;
}

type ProviderStatus = 'configured' | 'missing_key' | 'not_tested' | 'invalid';

function StatusDot({ status }: { status: ProviderStatus }) {
  const label = {
    configured: 'Настроен',
    missing_key: 'Нет ключа',
    not_tested: 'Не проверен',
    invalid: 'Ошибка',
  }[status];
  const dotClass = {
    configured: 'dot bg-success',
    missing_key: 'dot bg-muted',
    not_tested: 'dot dot-empty',
    invalid: 'dot bg-error',
  }[status];
  return (
    <div className="flex items-center gap-2">
      <span className={dotClass} />
      <span className="text-small text-secondary">{label}</span>
    </div>
  );
}

export default function ProvidersView({ selectedProviderId, onSelectProvider, addLog, showToast }: Props) {
  const [providers, setProviders] = useState<ProviderDefinition[]>(DEFAULT_PROVIDERS);
  const [statuses, setStatuses] = useState<Record<string, ProviderStatus>>({});
  const [editingProvider, setEditingProvider] = useState<ProviderDefinition | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [maskedKey, setMaskedKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ message: string; success: boolean } | null>(null);
  const [fetchedModels, setFetchedModels] = useState<Array<{ id: string; name?: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [customForm, setCustomForm] = useState({
    id: '',
    name: '',
    baseURL: '',
    envVar: '',
    npm: '@ai-sdk/openai-compatible',
  });

  useEffect(() => {
    checkStatuses();
  }, []);

  async function checkStatuses() {
    const newStatuses: Record<string, ProviderStatus> = {};
    for (const p of providers) {
      const hasKey = await window.electronAPI.env.has(p.envVar);
      newStatuses[p.id] = hasKey ? 'not_tested' : 'missing_key';
    }
    try {
      const config = await window.electronAPI.config.load();
      if (config.provider) {
        for (const id of Object.keys(config.provider)) {
          if (newStatuses[id] === 'not_tested') {
            newStatuses[id] = 'configured';
          }
        }
      }
    } catch {}
    setStatuses(newStatuses);
  }

  async function handleSelectProvider(provider: ProviderDefinition) {
    setEditingProvider(provider);
    onSelectProvider(provider.id);
    setTestResult(null);
    setFetchedModels([]);
    setApiKey('');
    setShowKey(false);
    const currentKey = await window.electronAPI.env.get(provider.envVar);
    if (currentKey) {
      const masked = await window.electronAPI.env.mask(currentKey);
      setMaskedKey(masked);
      // Auto-test if key exists
      setTesting(true);
      const result = await window.electronAPI.provider.test(provider.baseURL, currentKey);
      setTestResult({ message: result.message, success: result.success });
      setTesting(false);
      if (result.success) {
        if (result.models) setFetchedModels(result.models);
        setStatuses((prev) => ({ ...prev, [provider.id]: 'configured' }));
        addLog(`Подключение к ${provider.name} успешно`, 'success');
      } else {
        setStatuses((prev) => ({ ...prev, [provider.id]: 'invalid' }));
      }
    } else {
      setMaskedKey('');
    }
  }

  async function handleSaveKey() {
    if (!editingProvider || !apiKey.trim()) return;
    const result = await window.electronAPI.env.set(editingProvider.envVar, apiKey.trim());
    if (result.success) {
      addLog(`Ключ сохранён в ${editingProvider.envVar}`, 'success');
      showToast('Ключ сохранён. Перезапустите VS Code, чтобы применить.');
      const masked = await window.electronAPI.env.mask(apiKey.trim());
      setMaskedKey(masked);
      setApiKey('');
      setShowKey(false);
      setStatuses((prev) => ({ ...prev, [editingProvider.id]: 'not_tested' }));
    } else {
      addLog(result.message, 'error');
    }
  }

  async function handleTestConnection() {
    if (!editingProvider) return;
    setTesting(true);
    setTestResult(null);
    const currentKey = await window.electronAPI.env.get(editingProvider.envVar);
    if (!currentKey) {
      setTestResult({ message: 'API-ключ не задан. Сначала сохраните ключ.', success: false });
      setTesting(false);
      addLog('Проверка не выполнена: нет API-ключа', 'error');
      return;
    }
    const result = await window.electronAPI.provider.test(editingProvider.baseURL, currentKey);
    setTestResult({ message: result.message, success: result.success });
    setTesting(false);
    if (result.success) {
      addLog(`Подключение к ${editingProvider.name} успешно`, 'success');
      if (result.models) setFetchedModels(result.models);
      setStatuses((prev) => ({ ...prev, [editingProvider.id]: 'configured' }));
    } else {
      addLog(`Ошибка подключения: ${result.message}`, 'error');
      setStatuses((prev) => ({ ...prev, [editingProvider.id]: 'invalid' }));
    }
  }

  async function handleSaveToConfig(mode: 'add' | 'replace') {
    if (!editingProvider) return;
    if (mode === 'replace' && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    setConfirmReplace(false);
    setSaving(true);
    const models: Record<string, { name: string }> = {};
    const modelsToSave = fetchedModels.length > 0 ? fetchedModels : editingProvider.models;
    for (const m of modelsToSave) {
      models[m.id] = { name: m.name || humanizeModelId(m.id) };
    }
    const providerConfig = {
      npm: editingProvider.npm,
      name: editingProvider.name,
      options: {
        baseURL: editingProvider.baseURL,
        apiKey: `{env:${editingProvider.envVar}}`,
      },
      models,
    };
    try {
      if (mode === 'replace') {
        await window.electronAPI.config.replaceProvider(editingProvider.id, providerConfig);
        addLog(`Конфиг заменён на ${editingProvider.name}`, 'success');
        showToast('Конфиг заменён.');
      } else {
        await window.electronAPI.config.addProvider(editingProvider.id, providerConfig);
        addLog(`Провайдер ${editingProvider.name} добавлен в конфиг`, 'success');
        showToast('Провайдер сохранён.');
      }
      setStatuses((prev) => ({ ...prev, [editingProvider.id]: 'configured' }));
    } catch (err: any) {
      addLog(`Не удалось сохранить конфиг: ${err.message}`, 'error');
    }
    setSaving(false);
  }

  function handleAddCustomProvider() {
    const { id, name, baseURL, envVar, npm } = customForm;
    if (!id.trim() || id.includes(' ')) {
      addLog('ID провайдера не может быть пустым или содержать пробелы', 'error');
      return;
    }
    if (!name.trim()) { addLog('Название не может быть пустым', 'error'); return; }
    if (!baseURL.trim()) { addLog('Base URL не может быть пустым', 'error'); return; }
    if (!envVar.trim() || envVar.includes(' ')) { addLog('Имя переменной некорректно', 'error'); return; }

    if (providers.some((p) => p.id === id.trim())) {
      addLog(`Провайдер с ID "${id.trim()}" уже существует`, 'warning');
      return;
    }

    const newProvider: ProviderDefinition = {
      id: id.trim(),
      name: name.trim(),
      baseURL: baseURL.trim().replace(/\/$/, ''),
      envVar: envVar.trim(),
      npm: npm.trim() || '@ai-sdk/openai-compatible',
      models: [],
    };
    setProviders((prev) => [...prev, newProvider]);
    setStatuses((prev) => ({ ...prev, [newProvider.id]: 'missing_key' }));
    setShowCustomForm(false);
    setCustomForm({ id: '', name: '', baseURL: '', envVar: '', npm: '@ai-sdk/openai-compatible' });
    addLog(`Провайдер ${newProvider.name} добавлен`, 'success');
    showToast('Провайдер создан.');
  }

  function handleExportProvider() {
    if (!editingProvider) return;
    const profile = {
      id: editingProvider.id,
      name: editingProvider.name,
      baseURL: editingProvider.baseURL,
      envVar: editingProvider.envVar,
      npm: editingProvider.npm,
      models: editingProvider.models,
    };
    const json = JSON.stringify(profile, null, 2);
    navigator.clipboard.writeText(json);
    showToast('Профиль скопирован в буфер.');
    addLog(`Профиль ${editingProvider.name} экспортирован`, 'info');
  }

  // ====== RENDER: editing a provider ======
  if (editingProvider) {
    return (
      <div>
        <button
          onClick={() => { setEditingProvider(null); onSelectProvider(null); }}
          className="btn btn-ghost !px-0 mb-6"
        >
          ← Назад
        </button>

        <h1 className="text-h1 text-text mb-1">{editingProvider.name}</h1>
        <p className="text-small text-muted font-mono mb-10">{editingProvider.baseURL}</p>

        {/* Details */}
        <section className="mb-8">
          <h2 className="text-h2 text-text mb-4">Параметры</h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <div className="field-label">ID провайдера</div>
              <div className="mono text-text">{editingProvider.id}</div>
            </div>
            <div>
              <div className="field-label">NPM-пакет</div>
              <div className="mono text-text">{editingProvider.npm}</div>
            </div>
            <div>
              <div className="field-label">Base URL</div>
              <div className="mono text-text">{editingProvider.baseURL}</div>
            </div>
            <div>
              <div className="field-label">Переменная окружения</div>
              <div className="mono text-text">{editingProvider.envVar}</div>
            </div>
          </div>
        </section>

        {/* API Key */}
        <section className="mb-8">
          <h2 className="text-h2 text-text mb-4">API-ключ</h2>
          {maskedKey && (
            <div className="text-small text-secondary mb-3">
              Текущий: <span className="mono text-text">{maskedKey}</span>
            </div>
          )}
          <div className="flex gap-2 mb-2">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Введите API-ключ"
              className="input input-mono flex-1"
            />
            <button onClick={() => setShowKey(!showKey)} className="btn btn-secondary">
              {showKey ? 'Скрыть' : 'Показать'}
            </button>
            <button onClick={handleSaveKey} disabled={!apiKey.trim()} className="btn btn-primary">
              Сохранить
            </button>
          </div>
          <p className="text-small text-muted">Сохраняется через setx. В opencode.json не пишется.</p>
        </section>

        {/* Test Connection */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-h2 text-text">Подключение</h2>
            <button onClick={handleTestConnection} disabled={testing} className="btn btn-secondary">
              {testing ? 'Проверка' : 'Проверить'}
            </button>
          </div>
          {testResult && (
            <div className="flex items-center gap-2">
              <span className={`dot ${testResult.success ? 'bg-success' : 'bg-error'}`} />
              <span className="text-body text-secondary">{testResult.message}</span>
            </div>
          )}
        </section>

        {/* Fetched Models */}
        {fetchedModels.length > 0 && (
          <section className="mb-8">
            <h2 className="text-h2 text-text mb-4">Найдено моделей: {fetchedModels.length}</h2>
            <div className="border border-border rounded max-h-52 overflow-y-auto">
              {fetchedModels.map((m) => (
                <div key={m.id} className="flex justify-between px-4 py-2 border-b border-border last:border-b-0">
                  <span className="mono text-text">{m.id}</span>
                  <span className="text-small text-muted">{humanizeModelId(m.id)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Save to Config */}
        <section className="mb-8">
          <h2 className="text-h2 text-text mb-4">Сохранить в opencode.json</h2>
          <div className="flex gap-2">
            <button onClick={() => handleSaveToConfig('add')} disabled={saving} className="btn btn-primary">
              Добавить провайдера
            </button>
            <button onClick={() => handleSaveToConfig('replace')} disabled={saving} className="btn btn-secondary">
              Заменить конфиг
            </button>
          </div>
          <p className="text-small text-muted mt-3">
            «Добавить» сохраняет других провайдеров. «Заменить» удаляет их.
          </p>
        </section>

        {/* Export */}
        <section>
          <button onClick={handleExportProvider} className="btn btn-secondary">
            Экспортировать профиль
          </button>
        </section>

        {/* Confirm Replace Modal */}
        {confirmReplace && (
          <ConfirmModal
            title="Заменить конфиг?"
            description="Все существующие провайдеры будут удалены. Останется только текущий. Перед заменой будет создан бэкап."
            confirmLabel="Заменить"
            destructive
            onConfirm={() => handleSaveToConfig('replace')}
            onCancel={() => setConfirmReplace(false)}
          />
        )}
      </div>
    );
  }

  // ====== RENDER: custom provider form ======
  if (showCustomForm) {
    return (
      <div>
        <button onClick={() => setShowCustomForm(false)} className="btn btn-ghost !px-0 mb-6">
          ← Назад
        </button>

        <h1 className="text-h1 text-text mb-2">Новый провайдер</h1>
        <p className="text-body text-secondary mb-10">Добавить OpenAI-совместимый API.</p>

        <div className="space-y-5 max-w-md">
          <div>
            <label className="field-label">ID провайдера</label>
            <input
              value={customForm.id}
              onChange={(e) => setCustomForm((f) => ({ ...f, id: e.target.value }))}
              placeholder="my-provider"
              className="input input-mono"
            />
          </div>
          <div>
            <label className="field-label">Название</label>
            <input
              value={customForm.name}
              onChange={(e) => setCustomForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="My Provider"
              className="input"
            />
          </div>
          <div>
            <label className="field-label">Base URL</label>
            <input
              value={customForm.baseURL}
              onChange={(e) => setCustomForm((f) => ({ ...f, baseURL: e.target.value }))}
              placeholder="https://api.example.com/v1"
              className="input input-mono"
            />
          </div>
          <div>
            <label className="field-label">Переменная окружения</label>
            <input
              value={customForm.envVar}
              onChange={(e) => setCustomForm((f) => ({ ...f, envVar: e.target.value }))}
              placeholder="MY_PROVIDER_API_KEY"
              className="input input-mono"
            />
          </div>
          <div>
            <label className="field-label">NPM-пакет</label>
            <input
              value={customForm.npm}
              onChange={(e) => setCustomForm((f) => ({ ...f, npm: e.target.value }))}
              placeholder="@ai-sdk/openai-compatible"
              className="input input-mono"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-8">
          <button onClick={handleAddCustomProvider} className="btn btn-primary">Создать</button>
          <button onClick={() => setShowCustomForm(false)} className="btn btn-ghost">Отмена</button>
        </div>
      </div>
    );
  }

  // ====== RENDER: provider list ======
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <h1 className="text-h1 text-text">Провайдеры</h1>
        <button onClick={() => setShowCustomForm(true)} className="btn btn-secondary">
          Добавить
        </button>
      </div>
      <p className="text-body text-secondary mb-10">
        Управление провайдерами, ключами и моделями без ручного редактирования JSON.
      </p>

      <div className="grid gap-3">
        {providers.map((provider) => (
          <button
            key={provider.id}
            onClick={() => handleSelectProvider(provider)}
            className="card text-left transition-colors duration-[120ms] ease-out"
          >
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <div className="text-h2 text-text">{provider.name}</div>
                <div className="text-small text-muted mono mt-1">{provider.baseURL}</div>
                <div className="text-small text-muted mt-1">env: {provider.envVar}</div>
              </div>
              <StatusDot status={statuses[provider.id] || 'missing_key'} />
            </div>
            <div className="text-small text-muted mt-4">
              Доступно моделей: {provider.models.length}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
