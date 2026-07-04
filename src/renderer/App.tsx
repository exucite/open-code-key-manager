import React, { useState, useCallback } from 'react';
import { LogEntry, AppView } from '../shared/types';
import ProvidersView from './components/ProvidersView';
import ModelsView from './components/ModelsView';
import ConfigView from './components/ConfigView';
import SetupChecklist from './components/SetupChecklist';
import LaunchPanel from './components/LaunchPanel';
import LogsPanel from './components/LogsPanel';
import Toast from './components/Toast';

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'providers', label: 'Провайдеры' },
  { id: 'models', label: 'Модели' },
  { id: 'config', label: 'Конфиг' },
  { id: 'vscode', label: 'Настройка VS Code' },
  { id: 'launch', label: 'Запуск' },
  { id: 'logs', label: 'Логи' },
];

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('providers');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const addLog = useCallback((message: string, level: LogEntry['level'] = 'info') => {
    const entry: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      message,
      level,
    };
    setLogs((prev) => [entry, ...prev].slice(0, 200));
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 4000);
  }, []);

  const renderView = () => {
    switch (currentView) {
      case 'providers':
        return (
          <ProvidersView
            selectedProviderId={selectedProviderId}
            onSelectProvider={setSelectedProviderId}
            addLog={addLog}
            showToast={showToast}
          />
        );
      case 'models':
        return <ModelsView selectedProviderId={selectedProviderId} addLog={addLog} showToast={showToast} />;
      case 'config':
        return <ConfigView addLog={addLog} showToast={showToast} />;
      case 'vscode':
        return <SetupChecklist addLog={addLog} showToast={showToast} />;
      case 'launch':
        return <LaunchPanel addLog={addLog} />;
      case 'logs':
        return <LogsPanel logs={logs} />;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-bg text-text">
      {/* Custom title bar / drag region */}
      <div
        className="h-8 bg-bg border-b border-border flex items-center px-4 shrink-0"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <span className="text-small text-muted select-none">OpenCode Key Manager</span>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[220px] bg-surface border-r border-border flex flex-col">
          <nav className="flex-1 py-4">
            {NAV_ITEMS.map((item) => {
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`relative w-full text-left px-5 py-2 text-body transition-colors duration-[120ms] ease-out ${
                    active
                      ? 'text-text font-medium'
                      : 'text-secondary hover:text-text'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-0 bottom-0 w-px bg-accent" />
                  )}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-10 py-10">
            {renderView()}
          </div>
        </main>
      </div>

      {toast && <Toast message={toast} />}
    </div>
  );
}
