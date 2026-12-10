import { Platform } from 'react-native';

const TOKEN_STORAGE_KEY = 'smartcar_jwt_token';
const VEHICLE_ID_STORAGE_KEY = 'smartcar_selected_vehicle_id';

// Pamięć zapasowa na środowiskach mobilnych bez natywnego AsyncStorage
const memoryStore = new Map<string, string>();

function canUseWebLocalStorage(): boolean {
  if (Platform.OS !== 'web') {
    return false;
  }
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

async function getItem(key: string): Promise<string | null> {
  if (canUseWebLocalStorage()) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  }
  return memoryStore.get(key) ?? null;
}

async function setItem(key: string, value: string): Promise<void> {
  memoryStore.set(key, value);
  if (canUseWebLocalStorage()) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignorujemy blokadę prywatności przeglądarki — zostaje memoryStore
    }
  }
}

async function removeItem(key: string): Promise<void> {
  memoryStore.delete(key);
  if (canUseWebLocalStorage()) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignorujemy błędy dostępu do localStorage
    }
  }
}

export const tokenStorage = {
  getToken: () => getItem(TOKEN_STORAGE_KEY),
  setToken: (token: string) => setItem(TOKEN_STORAGE_KEY, token),
  clearToken: () => removeItem(TOKEN_STORAGE_KEY),
  getSelectedVehicleId: async (): Promise<number | null> => {
    const raw = await getItem(VEHICLE_ID_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  },
  setSelectedVehicleId: (id: number) => setItem(VEHICLE_ID_STORAGE_KEY, String(id)),
};
