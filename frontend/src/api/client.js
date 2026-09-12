import axios from 'axios';
import i18n from '../i18n';

const baseURL = import.meta.env.VITE_API_URL || 'https://localhost:44300';

export const STORAGE_KEY = 'vbuilding.auth';

export function loadAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuth(auth) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
}

export function clearAuth() {
  localStorage.removeItem(STORAGE_KEY);
}

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const auth = loadAuth();
  if (auth?.accessToken) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  // ABP resolves the request culture from this header, so server messages and
  // generated Excel templates come back in the language the user picked.
  // resolvedLanguage is the supported language actually in use ("en" rather than "en-US").
  config.headers['Accept-Language'] = i18n.resolvedLanguage || i18n.language || 'vi';
  return config;
});

// When the access token expires, refresh once and replay the original request.
let refreshing = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const auth = loadAuth();

    if (error.response?.status === 401 && auth?.refreshToken && !original._retried) {
      original._retried = true;
      try {
        // Cleared in finally on the shared promise, not by each waiter: a burst of parallel 401s
        // must all ride the same refresh, otherwise a second one replays an already-rotated token.
        if (!refreshing) {
          refreshing = axios
            .post(`${baseURL}/api/auth/refresh`, { refreshToken: auth.refreshToken })
            .finally(() => {
              refreshing = null;
            });
        }

        const { data } = await refreshing;
        saveAuth(data);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (e) {
        clearAuth();
        window.location.href = '/login';
        return Promise.reject(e);
      }
    }

    return Promise.reject(error);
  },
);

/**
 * ABP returns errors as { error: { code, message, details, validationErrors } }.
 * This flattens them into a single string for display.
 */
export function errorMessage(error, fallback) {
  const abpError = error?.response?.data?.error;
  if (abpError) {
    const validation = abpError.validationErrors?.map((v) => v.message).join(' ');
    return [abpError.message, abpError.details, validation].filter(Boolean).join(' — ');
  }
  return error?.message || fallback || i18n.t('common.unknownError');
}

/** Translates MUI's page/pageSize into ABP's SkipCount/MaxResultCount. */
export function paging(page, pageSize) {
  return { SkipCount: page * pageSize, MaxResultCount: pageSize };
}

export default api;
