import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiClientError, setApiAuthToken, setOnUnauthorizedHandler } from '../api/client';
import { authApi } from '../api/endpoints';
import { tokenStorage } from '../api/storage';
import {
  LoginPayload,
  RegisterPayload,
  ToastMessage,
  ToastVariant,
  User,
} from '../api/types';

interface AuthContextValue {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  isSubmitting: boolean;
  toast: ToastMessage | null;
  showToast: (message: string, variant?: ToastVariant, title?: string) => void;
  dismissToast: () => void;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: (reasonMessage?: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'info', title?: string) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      const nextToast: ToastMessage = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        variant,
        title,
        message,
      };
      setToast(nextToast);
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 5000);
    },
    []
  );

  const logout = useCallback(
    async (reasonMessage?: string) => {
      setApiAuthToken(null);
      setToken(null);
      setUser(null);
      await tokenStorage.clearToken();
      if (reasonMessage) {
        showToast(reasonMessage, 'warning', 'Sesja zakończona');
      }
    },
    [showToast]
  );

  useEffect(() => {
    setOnUnauthorizedHandler(() => {
      void logout('Sesja wygasła (401 Unauthorized). Zaloguj się ponownie.');
    });
    return () => {
      setOnUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    let isMounted = true;

    const bootstrapSession = async () => {
      try {
        const savedToken = await tokenStorage.getToken();
        if (!savedToken) {
          return;
        }
        setApiAuthToken(savedToken);
        const me = await authApi.getMe();
        if (isMounted) {
          setToken(savedToken);
          setUser(me);
        }
      } catch {
        setApiAuthToken(null);
        await tokenStorage.clearToken();
        if (isMounted) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsBootstrapping(false);
        }
      }
    };

    void bootstrapSession();

    return () => {
      isMounted = false;
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!token) return;
    const me = await authApi.getMe();
    setUser(me);
  }, [token]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      setIsSubmitting(true);
      try {
        const authRes = await authApi.login(payload);
        const jwt = authRes.access_token;
        setApiAuthToken(jwt);
        await tokenStorage.setToken(jwt);

        const profile = await authApi.getMe();
        setToken(jwt);
        setUser(profile);
        showToast(
          `Zalogowano pomyślnie jako ${profile.username} (${profile.role.toUpperCase()}).`,
          'success',
          'Połączono z pojazdem'
        );
      } catch (err) {
        setApiAuthToken(null);
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Nie udało się zalogować. Sprawdź dane i połączenie z serwerem.';
        showToast(msg, 'error', 'Błąd autoryzacji');
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [showToast]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      setIsSubmitting(true);
      try {
        await authApi.register(payload);
        // Po udanej rejestracji automatycznie logujemy użytkownika
        const authRes = await authApi.login({
          username: payload.username,
          password: payload.password,
        });
        const jwt = authRes.access_token;
        setApiAuthToken(jwt);
        await tokenStorage.setToken(jwt);

        const profile = await authApi.getMe();
        setToken(jwt);
        setUser(profile);
        showToast(
          `Utworzono konto ${profile.username} i zalogowano do systemu.`,
          'success',
          'Rejestracja zakończona'
        );
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Rejestracja nie powiodła się. Sprawdź wprowadzone pola.';
        showToast(msg, 'error', 'Błąd rejestracji');
        throw err;
      } finally {
        setIsSubmitting(false);
      }
    },
    [showToast]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isBootstrapping,
      isSubmitting,
      toast,
      showToast,
      dismissToast,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [
      token,
      user,
      isBootstrapping,
      isSubmitting,
      toast,
      showToast,
      dismissToast,
      login,
      register,
      logout,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth musi być używany wewnątrz AuthProvider.');
  }
  return ctx;
}
