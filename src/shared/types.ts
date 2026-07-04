export interface ProviderModel {
  id: string;
  name: string;
  enabled?: boolean;
}

export interface ProviderDefinition {
  id: string;
  name: string;
  baseURL: string;
  envVar: string;
  npm: string;
  models: ProviderModel[];
}

export interface ProviderConfig {
  npm: string;
  name: string;
  options: {
    baseURL: string;
    apiKey: string;
  };
  models: Record<string, { name: string }>;
}

export interface OpenCodeConfig {
  $schema?: string;
  provider?: Record<string, ProviderConfig>;
  [key: string]: unknown;
}

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  models?: Array<{ id: string; name?: string }>;
}

export interface LogEntry {
  timestamp: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

export type AppView = 'providers' | 'models' | 'config' | 'vscode' | 'launch' | 'logs';

export interface AppState {
  currentView: AppView;
  selectedProviderId: string | null;
  logs: LogEntry[];
}
