import { ConnectionTestResult } from '../shared/types';

/**
 * Test connection to a provider by fetching /models endpoint.
 */
export async function testConnection(baseURL: string, apiKey: string): Promise<ConnectionTestResult> {
  if (!baseURL) {
    return { success: false, message: 'Base URL не задан.' };
  }
  if (!apiKey) {
    return { success: false, message: 'API-ключ не задан.' };
  }

  const url = baseURL.endsWith('/') ? `${baseURL}models` : `${baseURL}/models`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.status === 401 || response.status === 403) {
      return { success: false, message: 'Неверный API-ключ или у него нет доступа.' };
    }

    if (response.status === 404) {
      return { success: false, message: 'Возможно, Base URL указан неправильно. Эндпоинт не найден.' };
    }

    if (!response.ok) {
      return { success: false, message: `Сервер вернул статус ${response.status}: ${response.statusText}` };
    }

    const data: any = await response.json();

    if (data && data.data && Array.isArray(data.data)) {
      const models = data.data.map((m: any) => ({
        id: m.id,
        name: m.id,
      }));
      return {
        success: true,
        message: `Подключение работает. Найдено моделей: ${models.length}.`,
        models,
      };
    }

    return { success: true, message: 'Подключение работает, но список моделей не получен.', models: [] };
  } catch (error: any) {
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return { success: false, message: 'Не удалось подключиться к провайдеру. Проверьте сеть и Base URL.' };
    }
    return { success: false, message: `Сетевая ошибка: ${error.message}` };
  }
}

/**
 * Fetch available models from provider.
 */
export async function fetchModels(baseURL: string, apiKey: string): Promise<ConnectionTestResult> {
  return testConnection(baseURL, apiKey);
}

/**
 * Test a specific model by sending a minimal chat completion request.
 */
export async function testModel(baseURL: string, apiKey: string, modelId: string): Promise<ConnectionTestResult> {
  if (!baseURL) {
    return { success: false, message: 'Base URL не задан.' };
  }
  if (!apiKey) {
    return { success: false, message: 'API-ключ не задан.' };
  }
  if (!modelId) {
    return { success: false, message: 'ID модели не задан.' };
  }

  const url = baseURL.endsWith('/') ? `${baseURL}chat/completions` : `${baseURL}/chat/completions`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: modelId,
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 1,
      }),
    });

    if (response.status === 401 || response.status === 403) {
      return { success: false, message: 'Неверный API-ключ или нет доступа.' };
    }

    if (response.status === 404) {
      return { success: false, message: 'Модель не найдена или Base URL неверный.' };
    }

    if (response.status === 400) {
      // Some providers return 400 for invalid model id
      const data: any = await response.json().catch(() => ({}));
      const msg = data?.error?.message || data?.message || 'Неверный запрос.';
      return { success: false, message: msg };
    }

    if (!response.ok) {
      return { success: false, message: `Сервер вернул статус ${response.status}: ${response.statusText}` };
    }

    return { success: true, message: 'OK' };
  } catch (error: any) {
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return { success: false, message: 'Не удалось подключиться к провайдеру.' };
    }
    return { success: false, message: `Сетевая ошибка: ${error.message}` };
  }
}
