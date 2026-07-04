import { ProviderDefinition } from './types';

export const DEFAULT_PROVIDERS: ProviderDefinition[] = [
  {
    id: 'cheapvivecode',
    name: 'CheapViveCode',
    baseURL: 'https://api.dellmar.xyz/v1',
    envVar: 'CVC_API_KEY',
    npm: '@ai-sdk/openai-compatible',
    models: [
      { id: 'gpt-5.4', name: 'GPT-5.4' },
      { id: 'gpt-5.4-mini', name: 'GPT-5.4 Mini' },
      { id: 'gpt-5.5', name: 'GPT-5.5' },
      { id: 'kr/claude-opus-4.6', name: 'Claude Opus 4.6' },
      { id: 'kr/claude-sonnet-5', name: 'Claude Sonnet 5' },
      { id: 'kr/claude-haiku-4.5', name: 'Claude Haiku 4.5' },
    ],
  },
  {
    id: 'codexfree',
    name: 'Codex Free',
    baseURL: 'https://codex-free.com/v1',
    envVar: 'CODEX_FREE_API_KEY',
    npm: '@ai-sdk/openai-compatible',
    models: [
      { id: 'claude-opus-4-8', name: 'Claude Opus 4.8' },
      { id: 'claude-opus-4-8-thinking-medium', name: 'Claude Opus 4.8 Thinking Medium' },
      { id: 'claude-opus-4-7', name: 'Claude Opus 4.7' },
      { id: 'claude-opus-4-6', name: 'Claude Opus 4.6' },
      { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
      { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5' },
      { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5' },
      { id: 'gpt-5.5', name: 'GPT-5.5' },
      { id: 'gpt-5.4', name: 'GPT-5.4' },
      { id: 'gpt-5.4-mini', name: 'GPT-5.4 Mini' },
      { id: 'gpt-5.3', name: 'GPT-5.3' },
    ],
  },
];
