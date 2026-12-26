const isLocalBackend =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  window.location.port !== '5173';

export const API_BASE_URL = isLocalBackend
  ? ''
  : 'https://app.dikshitech.com/ChatbotAPI';

export function installApiBaseUrl() {
  if (typeof window === 'undefined') return;
  window.API_BASE_URL = API_BASE_URL;
  if (!API_BASE_URL || window.__apiFetchPatched) return;

  const origFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    if (typeof input === 'string' && (input.startsWith('/api/') || input.startsWith('/uploads/'))) {
      return origFetch(`${API_BASE_URL}${input}`, init);
    }
    return origFetch(input, init);
  };
  window.__apiFetchPatched = true;
}
