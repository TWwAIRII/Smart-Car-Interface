import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiClientError, getWebSocketUrl } from '../api/client';
import { vehiclesApi } from '../api/endpoints';
import { tokenStorage } from '../api/storage';
import {
  ClimateUpdatePayload,
  ObdError,
  Vehicle,
  VehicleDashboard,
  VehicleNotification,
  VehicleWsMessage,
} from '../api/types';
import { useAuth } from './AuthContext';

export type WsConnectionState = 'LIVE' | 'CONNECTING' | 'OFFLINE';

interface UseVehicleWebSocketParams {
  vehicleId: number;
  token: string | null;
  enabled: boolean;
  onMessage: (msg: VehicleWsMessage) => void;
}

/**
 * Hook useVehicleWebSocket z automatycznym ponawianiem połączenia co 3 sekundy
 * zgodnie z wymaganiami sekcji 6.3 specyfikacji Agents.md.
 */
export function useVehicleWebSocket({
  vehicleId,
  token,
  enabled,
  onMessage,
}: UseVehicleWebSocketParams): WsConnectionState {
  const [connectionState, setConnectionState] = useState<WsConnectionState>('OFFLINE');
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!enabled || !token || vehicleId <= 0) {
      setConnectionState('OFFLINE');
      return;
    }

    let isCancelled = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingInterval: ReturnType<typeof setInterval> | null = null;

    const cleanupSocket = () => {
      if (pingInterval) {
        clearInterval(pingInterval);
        pingInterval = null;
      }
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        try {
          ws.close();
        } catch {
          // Ignorujemy błąd przy zamykaniu martwego gniazda
        }
        ws = null;
      }
    };

    const connect = () => {
      if (isCancelled) return;
      cleanupSocket();
      setConnectionState('CONNECTING');

      try {
        const wsUrl = getWebSocketUrl(vehicleId, token);
        ws = new WebSocket(wsUrl);
      } catch {
        setConnectionState('OFFLINE');
        reconnectTimer = setTimeout(connect, 3000);
        return;
      }

      ws.onopen = () => {
        if (isCancelled) return;
        setConnectionState('LIVE');
        pingInterval = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            try {
              ws.send(JSON.stringify({ action: 'PING' }));
            } catch {
              // Jeśli wysyłka PING się nie powiedzie, onclose wywoła reconnect
            }
          }
        }, 15000);
      };

      ws.onmessage = (event) => {
        if (isCancelled) return;
        try {
          const parsed = JSON.parse(String(event.data)) as VehicleWsMessage;
          if (parsed && typeof parsed === 'object' && 'event' in parsed) {
            onMessageRef.current(parsed);
          }
        } catch {
          // Ignorujemy niepoprawne ramki spoza protokołu JSON
        }
      };

      ws.onerror = () => {
        if (isCancelled) return;
        setConnectionState('OFFLINE');
      };

      ws.onclose = () => {
        if (isCancelled) return;
        if (pingInterval) {
          clearInterval(pingInterval);
          pingInterval = null;
        }
        setConnectionState('OFFLINE');
        // Auto-reconnect co 3 sekundy po utracie połączenia
        reconnectTimer = setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      isCancelled = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
      cleanupSocket();
    };
  }, [vehicleId, token, enabled]);

  return connectionState;
}

interface VehicleContextValue {
  vehicleId: number;
  vehicles: Vehicle[];
  dashboard: VehicleDashboard | null;
  wsState: WsConnectionState;
  isLoadingDashboard: boolean;
  isRefreshingDashboard: boolean;
  isLockUpdating: boolean;
  isClimateUpdating: boolean;
  unreadNotificationsCount: number;
  activeObdErrorsCount: number;
  selectVehicle: (nextVehicleId: number) => Promise<void>;
  refreshDashboard: (silent?: boolean) => Promise<void>;
  refreshFleet: () => Promise<Vehicle[]>;
  toggleCentralLock: () => Promise<void>;
  quickToggleWebasto: () => Promise<void>;
  saveClimateSettings: (payload: ClimateUpdatePayload) => Promise<void>;
  syncObdErrors: (errors: ObdError[]) => void;
  syncUnreadNotifications: (allNotifications: VehicleNotification[]) => void;
}

const VehicleContext = createContext<VehicleContextValue | undefined>(undefined);

export const VehicleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, isAuthenticated, showToast } = useAuth();

  const [vehicleId, setVehicleId] = useState<number>(1);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [dashboard, setDashboard] = useState<VehicleDashboard | null>(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState<boolean>(true);
  const [isRefreshingDashboard, setIsRefreshingDashboard] = useState<boolean>(false);
  const [isLockUpdating, setIsLockUpdating] = useState<boolean>(false);
  const [isClimateUpdating, setIsClimateUpdating] = useState<boolean>(false);

  const refreshFleet = useCallback(async (): Promise<Vehicle[]> => {
    const list = await vehiclesApi.listVehicles();
    setVehicles(list);
    return list;
  }, []);

  const fetchDashboardForVehicle = useCallback(
    async (targetId: number, silent = false) => {
      if (silent) {
        setIsRefreshingDashboard(true);
      } else {
        setIsLoadingDashboard(true);
      }
      try {
        const snap = await vehiclesApi.getDashboard(targetId);
        setDashboard(snap);
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Nie udało się pobrać stanu pojazdu z endpointu /dashboard.';
        showToast(msg, 'error', 'Błąd telemetrii');
      } finally {
        setIsLoadingDashboard(false);
        setIsRefreshingDashboard(false);
      }
    },
    [showToast]
  );

  // Inicjalizacja po zalogowaniu — odczyt floty i domyślnego pojazdu (ID=1 lub pierwszego dostępnego)
  useEffect(() => {
    if (!isAuthenticated || !token) {
      setDashboard(null);
      setVehicles([]);
      setIsLoadingDashboard(false);
      return;
    }

    let isMounted = true;

    const initVehicleState = async () => {
      setIsLoadingDashboard(true);
      try {
        const savedId = await tokenStorage.getSelectedVehicleId();
        const fleet = await vehiclesApi.listVehicles();
        if (!isMounted) return;
        setVehicles(fleet);

        let targetId = savedId ?? 1;
        if (fleet.length > 0 && !fleet.some((v) => v.id === targetId)) {
          targetId = fleet[0].id;
        }
        setVehicleId(targetId);
        const snap = await vehiclesApi.getDashboard(targetId);
        if (isMounted) {
          setDashboard(snap);
        }
      } catch (err) {
        if (!isMounted) return;
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Nie udało się zainicjalizować danych pojazdu.';
        showToast(msg, 'error', 'Błąd połączenia');
      } finally {
        if (isMounted) {
          setIsLoadingDashboard(false);
        }
      }
    };

    void initVehicleState();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, token, showToast]);

  const selectVehicle = useCallback(
    async (nextVehicleId: number) => {
      setVehicleId(nextVehicleId);
      await tokenStorage.setSelectedVehicleId(nextVehicleId);
      await fetchDashboardForVehicle(nextVehicleId, false);
    },
    [fetchDashboardForVehicle]
  );

  const refreshDashboard = useCallback(
    async (silent = true) => {
      await fetchDashboardForVehicle(vehicleId, silent);
    },
    [fetchDashboardForVehicle, vehicleId]
  );

  // Obsługa komunikatów przychodzących na żywo przez WebSocket
  const handleWsMessage = useCallback((msg: VehicleWsMessage) => {
    switch (msg.event) {
      case 'TELEMETRY_UPDATE':
        setDashboard((prev) => {
          if (!prev || prev.id !== msg.vehicle_id) return prev;

          const incomingNotifs: VehicleNotification[] = (msg.new_notifications ?? []).map(
            (n) => ({
              id: n.id,
              vehicle_id: msg.vehicle_id,
              type: n.type,
              message: n.message,
              is_read: false,
              created_at: new Date().toISOString(),
            })
          );

          const existingIds = new Set(prev.unread_notifications.map((n) => n.id));
          const mergedUnread = [
            ...incomingNotifs.filter((n) => !existingIds.has(n.id)),
            ...prev.unread_notifications,
          ];

          const nextLocation =
            msg.latitude != null && msg.longitude != null
              ? {
                  vehicle_id: msg.vehicle_id,
                  latitude: msg.latitude,
                  longitude: msg.longitude,
                  recorded_at: msg.telemetry.updated_at || new Date().toISOString(),
                }
              : prev.latest_location;

          return {
            ...prev,
            is_locked: msg.is_locked,
            latest_telemetry: {
              ...prev.latest_telemetry,
              ...msg.telemetry,
            },
            latest_location: nextLocation,
            unread_notifications: mergedUnread,
          };
        });
        break;

      case 'LOCK_STATE_CHANGE':
        setDashboard((prev) =>
          prev && prev.id === msg.vehicle_id ? { ...prev, is_locked: msg.is_locked } : prev
        );
        break;

      case 'CLIMATE_CHANGE':
        setDashboard((prev) =>
          prev && prev.id === msg.vehicle_id
            ? {
                ...prev,
                climate: {
                  ...prev.climate,
                  ...msg.climate,
                },
              }
            : prev
        );
        break;

      case 'OBD_ERROR_DETECTED':
        setDashboard((prev) => {
          if (!prev || prev.id !== msg.vehicle_id) return prev;
          const exists = prev.active_obd_errors.some((e) => e.id === msg.obd_error.id);
          if (exists) return prev;
          return {
            ...prev,
            active_obd_errors: [
              {
                ...msg.obd_error,
                is_active: true,
                detected_at: new Date().toISOString(),
              },
              ...prev.active_obd_errors,
            ],
          };
        });
        break;

      case 'OBD_ERRORS_CLEARED':
        setDashboard((prev) =>
          prev && prev.id === msg.vehicle_id ? { ...prev, active_obd_errors: [] } : prev
        );
        break;

      case 'PONG':
      default:
        break;
    }
  }, []);

  const wsState = useVehicleWebSocket({
    vehicleId,
    token,
    enabled: isAuthenticated,
    onMessage: handleWsMessage,
  });

  const toggleCentralLock = useCallback(async () => {
    if (!dashboard) return;
    const nextLocked = !dashboard.is_locked;
    setIsLockUpdating(true);
    try {
      const res = await vehiclesApi.setLock(vehicleId, nextLocked);
      setDashboard((prev) => (prev ? { ...prev, is_locked: res.is_locked } : prev));
      showToast(
        res.is_locked
          ? 'Zamek centralny zablokowany (pojazd zamknięty).'
          : 'Zamek centralny odblokowany (pojazd otwarty).',
        'success',
        'Zamek centralny'
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się zmienić stanu zamka centralnego.';
      showToast(msg, 'error', 'Błąd sterowania zamkiem');
    } finally {
      setIsLockUpdating(false);
    }
  }, [dashboard, vehicleId, showToast]);

  const saveClimateSettings = useCallback(
    async (payload: ClimateUpdatePayload) => {
      setIsClimateUpdating(true);
      try {
        const updated = await vehiclesApi.updateClimate(vehicleId, payload);
        setDashboard((prev) => (prev ? { ...prev, climate: updated } : prev));
        showToast(
          updated.webasto_active
            ? `Webasto AKTYWNE • zadano ${Number(updated.target_temperature).toFixed(1)}°C (nawiew ${updated.fan_speed}).`
            : `Zapisano ustawienia klimatu (${Number(updated.target_temperature).toFixed(1)}°C, nawiew ${updated.fan_speed}).`,
          'success',
          'Klimatyzacja i Webasto'
        );
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Nie udało się zapisać ustawień klimatyzacji/Webasto.';
        showToast(msg, 'error', 'Blokada bezpieczeństwa Webasto');
        throw err;
      } finally {
        setIsClimateUpdating(false);
      }
    },
    [vehicleId, showToast]
  );

  const quickToggleWebasto = useCallback(async () => {
    const current = dashboard?.climate;
    const nextWebasto = !(current?.webasto_active ?? false);
    const nextFan = nextWebasto && (current?.fan_speed ?? 0) === 0 ? 2 : current?.fan_speed ?? 1;

    await saveClimateSettings({
      target_temperature: Number(current?.target_temperature ?? 21.5),
      is_active: nextWebasto || nextFan > 0,
      webasto_active: nextWebasto,
      fan_speed: nextFan,
      scheduled_time: current?.scheduled_time ?? '07:30',
    });
  }, [dashboard, saveClimateSettings]);

  const syncObdErrors = useCallback((errors: ObdError[]) => {
    setDashboard((prev) =>
      prev ? { ...prev, active_obd_errors: errors.filter((e) => e.is_active !== false) } : prev
    );
  }, []);

  const syncUnreadNotifications = useCallback((allNotifications: VehicleNotification[]) => {
    setDashboard((prev) =>
      prev
        ? {
            ...prev,
            unread_notifications: allNotifications.filter((n) => !n.is_read),
          }
        : prev
    );
  }, []);

  const unreadNotificationsCount = dashboard?.unread_notifications.length ?? 0;
  const activeObdErrorsCount = dashboard?.active_obd_errors.length ?? 0;

  const value = useMemo<VehicleContextValue>(
    () => ({
      vehicleId,
      vehicles,
      dashboard,
      wsState,
      isLoadingDashboard,
      isRefreshingDashboard,
      isLockUpdating,
      isClimateUpdating,
      unreadNotificationsCount,
      activeObdErrorsCount,
      selectVehicle,
      refreshDashboard,
      refreshFleet,
      toggleCentralLock,
      quickToggleWebasto,
      saveClimateSettings,
      syncObdErrors,
      syncUnreadNotifications,
    }),
    [
      vehicleId,
      vehicles,
      dashboard,
      wsState,
      isLoadingDashboard,
      isRefreshingDashboard,
      isLockUpdating,
      isClimateUpdating,
      unreadNotificationsCount,
      activeObdErrorsCount,
      selectVehicle,
      refreshDashboard,
      refreshFleet,
      toggleCentralLock,
      quickToggleWebasto,
      saveClimateSettings,
      syncObdErrors,
      syncUnreadNotifications,
    ]
  );

  return <VehicleContext.Provider value={value}>{children}</VehicleContext.Provider>;
};

export function useVehicle(): VehicleContextValue {
  const ctx = useContext(VehicleContext);
  if (!ctx) {
    throw new Error('useVehicle musi być używany wewnątrz VehicleProvider.');
  }
  return ctx;
}
