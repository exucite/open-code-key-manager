import React, { useState, useEffect } from 'react';
import { LogEntry, ProviderModel } from '../../shared/types';
import { DEFAULT_PROVIDERS } from '../../shared/providers';
import { humanizeModelId } from '../../shared/modelName';

interface Props {
  selectedProviderId: string | null;
  addLog: (message: string, level?: LogEntry['level']) => void;
  showToast: (message: string) => void;
}

interface FetchedModel {
  id: string;
  name: string;
  selected: boolean;
}

type TestStatus = 'idle' | 'testing' | 'ok' | 'error';

interface ModelTestState {
  status: TestStatus;
  message: string;
}

export default function ModelsView({ selectedProviderId, addLog, showToast }: Props) {
  const [models, setModels] = useState<(ProviderModel & { enabled: boolean })[]>([]);
  const [newModelId, setNewModelId] = useState('');
  const [loading, setLoading] = useState(false);
  const [testingAll, setTestingAll] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<FetchedModel[]>([]);
  const [showFetched, setShowFetched] = useState(false);
  const [testStates, setTestStates] = useState<Record<string, ModelTestState>>({});

  const provider = DEFAULT_PROVIDERS.find((p) => p.id === selectedProviderId);

  useEffect(() => {
    if (provider) {
      setModels(provider.models.map((m) => ({ ...m, enabled: true })));
    }
    setFetchedModels([]);
    setShowFetched(false);
    setTestStates({});
  }, [selectedProviderId]);

  async function handleFetchModels() {
    if (!provider) return;
    setLoading(true);
    const key = await window.electronAPI.env.get(provider.envVar);
    if (!key) {
      addLog('Нельзя загрузить модели: не задан API-ключ', 'error');
      setLoading(false);
      return;
    }
    const result = await window.electronAPI.provider.fetchModels(provider.baseURL, key);
    if (result.success && result.models) {
      const fetched: FetchedModel[] = result.models.map((m) => ({
        id: m.id,
        name: humanizeModelId(m.id),
        selected: true,
      }));
      setFetchedModels(fetched);
      setShowFetched(true);
      addLog(`Загружено из API: ${fetched.length} моделей`, 'success');
    } else {
      addLog(`Не удалось загрузить модели: ${result.message}`, 'error');
    }
    setLoading(false);
  }

  async function handleTestModel(modelId: string) {
    if (!provider) return;
    setTestStates((prev) => ({ ...prev, [modelId]: { status: 'testing', message: '' } }));
    const key = await window.electronAPI.env.get(provider.envVar);
    if (!key) {
      setTestStates((prev) => ({ ...prev, [modelId]: { status: 'error', message: 'API-ключ не задан' } }));
      return;
    }
    const result = await window.electronAPI.provider.testModel(provider.baseURL, key, modelId);
    setTestStates((prev) => ({
      ...prev,
      [modelId]: { status: result.success ? 'ok' : 'error', message: result.message },
    }));
    addLog(`Тест ${modelId}: ${result.message}`, result.success ? 'success' : 'error');
  }

  async function handleTestAll() {
    if (!provider || models.length === 0) return;
    setTestingAll(true);
    const key = await window.electronAPI.env.get(provider.envVar);
    if (!key) {
      addLog('Нельзя тестировать: не задан API-ключ', 'error');
      setTestingAll(false);
      return;
    }
    // Mark all as testing
    setTestStates((prev) => {
      const next = { ...prev };
      for (const m of models) next[m.id] = { status: 'testing', message: '' };
      return next;
    });
    // Run all in parallel, update each result as it comes in
    await Promise.all(
      models.map(async (m) => {
        const result = await window.electronAPI.provider.testModel(provider.baseURL, key, m.id);
        setTestStates((prev) => ({
          ...prev,
          [m.id]: { status: result.success ? 'ok' : 'error', message: result.message },
        }));
      })
    );
    setTestingAll(false);
    addLog(`Тест всех моделей завершён (${models.length})`, 'info');
  }

  function handleToggleFetched(id: string) {
    setFetchedModels((prev) => prev.map((m) => (m.id === id ? { ...m, selected: !m.selected } : m)));
  }

  function handleSelectAllFetched() {
    const allSelected = fetchedModels.every((m) => m.selected);
    setFetchedModels((prev) => prev.map((m) => ({ ...m, selected: !allSelected })));
  }

  function handleApplyFetched() {
    const selected = fetchedModels.filter((m) => m.selected);
    setModels(selected.map((m) => ({ id: m.id, name: m.name, enabled: true })));
    setShowFetched(false);
    addLog(`Импортировано моделей: ${selected.length}`, 'success');
  }

  function handleToggle(id: string) {
    setModels((prev) => prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)));
  }

  function handleDelete(id: string) {
    setModels((prev) => prev.filter((m) => m.id !== id));
  }

  function handleAddModel() {
    if (!newModelId.trim()) return;
    const id = newModelId.trim();
    if (models.some((m) => m.id === id)) {
      addLog(`Модель ${id} уже есть`, 'warning');
      return;
    }
    setModels((prev) => [...prev, { id, name: humanizeModelId(id), enabled: true }]);
    setNewModelId('');
  }

  function handleRemoveDisabled() {
    const count = models.filter((m) => !m.enabled).length;
    setModels((prev) => prev.filter((m) => m.enabled));
    addLog(`Удалено выключенных: ${count}`, 'info');
  }

  async function handleSaveModels() {
    if (!provider) return;
    const enabled = models.filter((m) => m.enabled);
    const modelsConfig: Record<string, { name: string }> = {};
    for (const m of enabled) modelsConfig[m.id] = { name: m.name };

    const providerConfig = {
      npm: provider.npm,
      name: provider.name,
      options: {
        baseURL: provider.baseURL,
        apiKey: `{env:${provider.envVar}}`,
      },
      models: modelsConfig,
    };

    try {
      await window.electronAPI.config.addProvider(provider.id, providerConfig);
      addLog(`Сохранено моделей: ${enabled.length} (${provider.name})`, 'success');
      showToast('Модели сохранены.');
    } catch (err: any) {
      addLog(`Не удалось сохранить: ${err.message}`, 'error');
    }
  }

  if (!provider) {
    return (
      <div>
        <h1 className="text-h1 text-text mb-2">Модели</h1>
        <p className="text-body text-secondary">Сначала выберите провайдера на вкладке «Провайдеры».</p>
      </div>
    );
  }

  // ====== Fetched models selection screen ======
  if (showFetched && fetchedModels.length > 0) {
    const selectedCount = fetchedModels.filter((m) => m.selected).length;
    return (
      <div>
        <button onClick={() => setShowFetched(false)} className="btn btn-ghost !px-0 mb-6">
          ← Назад к списку
        </button>
        <h1 className="text-h1 text-text mb-1">Выбор моделей</h1>
        <p className="text-body text-secondary mb-6">
          Выбрано: {selectedCount} из {fetchedModels.length}
        </p>
        <div className="flex gap-2 mb-4">
          <button onClick={handleSelectAllFetched} className="btn btn-secondary">
            {fetchedModels.every((m) => m.selected) ? 'Снять все' : 'Выбрать все'}
          </button>
          <button onClick={handleApplyFetched} disabled={selectedCount === 0} className="btn btn-primary ml-auto">
            Применить
          </button>
        </div>
        <div>
          <div className="grid grid-cols-[24px_1fr_1fr] gap-4">
            <div className="th"></div>
            <div className="th">ID модели</div>
            <div className="th">Название</div>
          </div>
          {fetchedModels.map((m) => (
            <div
              key={m.id}
              className={`grid grid-cols-[24px_1fr_1fr] gap-4 items-center td ${!m.selected ? 'opacity-40' : ''}`}
            >
              <input
                type="checkbox"
                checked={m.selected}
                onChange={() => handleToggleFetched(m.id)}
                className="w-3.5 h-3.5 accent-white"
              />
              <div className="mono text-text truncate">{m.id}</div>
              <div className="text-body text-secondary truncate">{m.name}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ====== Main models list ======
  return (
    <div>
      <h1 className="text-h1 text-text mb-1">Модели</h1>
      <p className="text-body text-secondary mb-2">{provider.name}</p>
      <p className="text-small text-muted font-mono mb-10">
        В OpenCode использовать как {provider.id}/model-id
      </p>

      {/* Actions */}
      <div className="flex gap-2 mb-4">
        <button onClick={handleFetchModels} disabled={loading} className="btn btn-secondary">
          {loading ? 'Загрузка' : 'Загрузить из API'}
        </button>
        <button onClick={handleTestAll} disabled={testingAll || models.length === 0} className="btn btn-secondary">
          {testingAll ? 'Тестирование...' : 'Тестировать все'}
        </button>
        <button onClick={handleRemoveDisabled} className="btn btn-secondary">
          Удалить выключенные
        </button>
        <button onClick={handleSaveModels} className="btn btn-primary ml-auto">
          Сохранить
        </button>
      </div>

      {/* Add model */}
      <div className="flex gap-2 mb-8">
        <input
          type="text"
          value={newModelId}
          onChange={(e) => setNewModelId(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddModel()}
          placeholder="ID модели"
          className="input input-mono flex-1"
        />
        <button onClick={handleAddModel} disabled={!newModelId.trim()} className="btn btn-secondary">
          Добавить
        </button>
      </div>

      {/* Table */}
      <div>
        <div className="grid grid-cols-[24px_1fr_1fr_80px_auto] gap-4">
          <div className="th"></div>
          <div className="th">ID модели</div>
          <div className="th">Название</div>
          <div className="th">Статус</div>
          <div className="th"></div>
        </div>
        {models.map((m) => {
          const ts = testStates[m.id];
          return (
            <div
              key={m.id}
              className={`grid grid-cols-[24px_1fr_1fr_80px_auto] gap-4 items-center td ${!m.enabled ? 'opacity-40' : ''}`}
            >
              <input
                type="checkbox"
                checked={m.enabled}
                onChange={() => handleToggle(m.id)}
                className="w-3.5 h-3.5 accent-white"
              />
              <div className="mono text-text truncate">{m.id}</div>
              <div className="text-body text-secondary truncate">{m.name}</div>
              <div className="text-small truncate">
                {!ts || ts.status === 'idle' ? (
                  <span className="text-muted">—</span>
                ) : ts.status === 'testing' ? (
                  <span className="text-secondary">...</span>
                ) : ts.status === 'ok' ? (
                  <span className="text-success" title={ts.message}>OK</span>
                ) : (
                  <span className="text-error" title={ts.message}>Ошибка</span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleTestModel(m.id)}
                  disabled={ts?.status === 'testing'}
                  className="btn btn-secondary !px-2 !h-7"
                >
                  Тест
                </button>
                <button onClick={() => handleDelete(m.id)} className="btn btn-destructive !px-2 !h-7">
                  Удалить
                </button>
              </div>
            </div>
          );
        })}
        {models.length === 0 && (
          <div className="text-small text-muted py-8 text-center">Моделей нет</div>
        )}
      </div>
    </div>
  );
}
