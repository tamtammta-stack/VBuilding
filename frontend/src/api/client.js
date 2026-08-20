import axios from 'axios';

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

// Gắn access token vào mọi request.
api.interceptors.request.use((config) => {
  const auth = loadAuth();
  if (auth?.accessToken) {
    config.headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  return config;
});

// Access token hết hạn -> tự refresh một lần rồi gọi lại request.
let refreshing = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const auth = loadAuth();

    if (error.response?.status === 401 && auth?.refreshToken && !original._retried) {
      original._retried = true;
      try {
        refreshing =
          refreshing || axios.post(`${baseURL}/api/auth/refresh`, { refreshToken: auth.refreshToken });
        const { data } = await refreshing;
        refreshing = null;
        saveAuth(data);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (e) {
        refreshing = null;
        clearAuth();
        window.location.href = '/login';
        return Promise.reject(e);
      }
    }

    return Promise.reject(error);
  },
);

/**
 * ABP trả lỗi theo dạng { error: { code, message, details, validationErrors } }.
 * Hàm này gom về một chuỗi để hiển thị.
 */
export function errorMessage(error, fallback = 'Đã có lỗi xảy ra.') {
  const abpError = error?.response?.data?.error;
  if (abpError) {
    const validation = abpError.validationErrors?.map((v) => v.message).join(' ');
    return [abpError.message, abpError.details, validation].filter(Boolean).join(' — ');
  }
  return error?.message || fallback;
}

/** Chuyển page/pageSize của MUI sang SkipCount/MaxResultCount của ABP. */
export function paging(page, pageSize) {
  return { SkipCount: page * pageSize, MaxResultCount: pageSize };
}

export default api;
