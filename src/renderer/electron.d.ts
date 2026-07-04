export {};

interface ElectronAPI {
  config: {
    getPath: () => Promise<string>;
    load: () => Promise<any>;
    save: (config: any) => Promise<{ success: boolean }>;
    backup: () => Promise<{ success: boolean; path: string | null }>;
    getBackups: () => Promise<string[]>;
    restoreBackup: (name: string) => Promise<any>;
    addProvider: (id: string, config: any) => Promise<any>;
    replaceProvider: (id: string, config: any) => Promise<any>;
    removeProvider: (id: string) => Promise<any>;
    validate: (config: any) => Promise<{ valid: boolean; errors: string[] }>;
    openFolder: () => Promise<void>;
  };
  env: {
    set: (name: string, value: string) => Promise<{ success: boolean; message: string }>;
    get: (name: string) => Promise<string | undefined>;
    has: (name: string) => Promise<boolean>;
    mask: (key: string) => Promise<string>;
    hasVSCodeExtension: () => Promise<boolean>;
  };
  provider: {
    test: (baseURL: string, apiKey: string) => Promise<{ success: boolean; message: string; models?: Array<{ id: string; name?: string }> }>;
    fetchModels: (baseURL: string, apiKey: string) => Promise<{ success: boolean; message: string; models?: Array<{ id: string; name?: string }> }>;
    testModel: (baseURL: string, apiKey: string, modelId: string) => Promise<{ success: boolean; message: string }>;
  };
  opencode: {
    check: () => Promise<{ installed: boolean; version?: string; message: string }>;
    launch: (projectPath: string) => Promise<{ success: boolean; message: string }>;
    npmPrefix: () => Promise<string>;
  };
  dialog: {
    selectFolder: () => Promise<string | null>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
