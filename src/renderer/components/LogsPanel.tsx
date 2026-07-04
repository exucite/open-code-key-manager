import React from 'react';
import { LogEntry } from '../../shared/types';

interface Props {
  logs: LogEntry[];
}

export default function LogsPanel({ logs }: Props) {
  return (
    <div>
      <h1 className="text-h1 text-text mb-2">Логи</h1>
      <p className="text-body text-secondary mb-10">Последние действия. API-ключи в логи не попадают.</p>

      {logs.length === 0 ? (
        <p className="text-secondary">Пока пусто.</p>
      ) : (
        <div className="border border-border rounded bg-elevated">
          {logs.map((log, i) => (
            <div
              key={i}
              className="grid grid-cols-[80px_1fr] gap-4 px-4 py-2 border-b border-border last:border-b-0 mono"
            >
              <span className="text-muted">{log.timestamp}</span>
              <span
                className={
                  log.level === 'success' ? 'text-success' :
                  log.level === 'error' ? 'text-error' :
                  log.level === 'warning' ? 'text-warning' :
                  'text-text'
                }
              >
                {log.message}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
