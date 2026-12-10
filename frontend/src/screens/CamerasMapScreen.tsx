import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ApiClientError, resolveMediaStreamUrl } from '../api/client';
import { vehiclesApi } from '../api/endpoints';
import { VehicleLocation } from '../api/types';
import { AppIcon } from '../components/common/AppIcon';
import { StatusBadge } from '../components/common/StatusBadge';
import { ScreenWrapper } from '../components/layout/ScreenWrapper';
import { CameraMode, CameraPlayer } from '../components/media/CameraPlayer';
import { useAuth } from '../context/AuthContext';
import { useVehicle } from '../context/VehicleContext';
import { colors, radii, spacing, touchTargets, typography } from '../theme/tokens';

function formatTimestamp(iso?: string): string {
  if (!iso) return '--:--:--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

export const CamerasMapScreen: React.FC = () => {
  const { showToast } = useAuth();
  const { vehicleId, dashboard, wsState, refreshDashboard } = useVehicle();

  const [cameraMode, setCameraMode] = useState<CameraMode>('front');
  const [locations, setLocations] = useState<VehicleLocation[]>([]);
  const [isLoadingLocations, setIsLoadingLocations] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadLocations = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoadingLocations(true);
      }
      try {
        const history = await vehiclesApi.getLocations(vehicleId, 15);
        setLocations(history);
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Nie udało się pobrać historii pozycji GPS.';
        showToast(msg, 'error', 'Błąd modułu GPS');
      } finally {
        setIsLoadingLocations(false);
        setIsRefreshing(false);
      }
    },
    [vehicleId, showToast]
  );

  useEffect(() => {
    void loadLocations(false);
  }, [loadLocations]);

  const handlePullRefresh = async () => {
    await Promise.all([refreshDashboard(true), loadLocations(true)]);
  };

  const frontStreamUrl = resolveMediaStreamUrl(
    dashboard?.camera_streams?.front_camera_mp4,
    'front_camera.mp4'
  );
  const rearStreamUrl = resolveMediaStreamUrl(
    dashboard?.camera_streams?.rear_camera_mp4,
    'rear_camera.mp4'
  );

  const activeStreamUrl = cameraMode === 'front' ? frontStreamUrl : rearStreamUrl;
  const liveSpeed = Number(dashboard?.latest_telemetry?.speed ?? 0);
  const currentLoc = dashboard?.latest_location ?? locations[0] ?? null;

  const openExternalMap = (lat: number, lon: number) => {
    const mapUrl = `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=16/${lat.toFixed(6)}/${lon.toFixed(6)}`;
    void Linking.openURL(mapUrl);
  };

  return (
    <ScreenWrapper
      refreshing={isRefreshing}
      onRefresh={() => void handlePullRefresh()}
      wideOnDesktop={false}
    >
      {/* Nagłówek ekranu */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.heading}>Kamery i Lokalizacja GPS</Text>
          <Text style={styles.subheading}>
            Podgląd wideo przód/tył oraz telemetria satelitarna pojazdu
          </Text>
        </View>
        <StatusBadge
          label={wsState === 'LIVE' ? 'GPS LIVE' : 'GPS CACHE'}
          tone={wsState === 'LIVE' ? 'info' : 'muted'}
          withDot
        />
      </View>

      {/* Przełącznik Kamer (CameraSwitcher) */}
      <View style={styles.cameraSwitcher}>
        <Pressable
          onPress={() => setCameraMode('front')}
          accessibilityRole="tab"
          accessibilityState={{ selected: cameraMode === 'front' }}
          style={[
            styles.switcherTab,
            cameraMode === 'front' && styles.switcherTabActive,
          ]}
        >
          <AppIcon
            name="videocam"
            size={18}
            color={cameraMode === 'front' ? colors.accentPrimary : colors.textMuted}
          />
          <Text
            style={[
              styles.switcherText,
              cameraMode === 'front' && styles.switcherTextActive,
            ]}
          >
            Kamera przednia
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setCameraMode('rear')}
          accessibilityRole="tab"
          accessibilityState={{ selected: cameraMode === 'rear' }}
          style={[
            styles.switcherTab,
            cameraMode === 'rear' && styles.switcherTabActive,
          ]}
        >
          <AppIcon
            name="videocam"
            size={18}
            color={cameraMode === 'rear' ? colors.accentPrimary : colors.textMuted}
          />
          <Text
            style={[
              styles.switcherText,
              cameraMode === 'rear' && styles.switcherTextActive,
            ]}
          >
            Kamera cofania
          </Text>
        </Pressable>
      </View>

      {/* Odtwarzacz Wideo z nakładką HUD */}
      <CameraPlayer
        mode={cameraMode}
        streamUrl={activeStreamUrl}
        liveSpeedKmh={liveSpeed}
        isWsLive={wsState === 'LIVE'}
      />

      {/* Karta aktualnej lokalizacji GPS (LocationCard) */}
      <View style={styles.locationCard}>
        <View style={styles.locHeader}>
          <View style={styles.locTitleRow}>
            <AppIcon name="mapPin" size={20} color={colors.statusInfo} />
            <Text style={styles.cardTitle}>Aktualna pozycja GPS</Text>
          </View>
          <Pressable
            onPress={() => void loadLocations(true)}
            style={styles.refreshIconBtn}
            accessibilityRole="button"
            accessibilityLabel="Odśwież historię GPS"
          >
            <AppIcon name="refresh" size={18} color={colors.accentSoft} />
          </Pressable>
        </View>

        {currentLoc ? (
          <View style={styles.coordsContainer}>
            <View style={styles.coordsRow}>
              <View style={styles.coordBox}>
                <Text style={styles.coordLabel}>SZEROKOŚĆ (LAT)</Text>
                <Text style={[styles.coordValue, typography.tabularNums]}>
                  {Number(currentLoc.latitude).toFixed(6)}° N
                </Text>
              </View>
              <View style={styles.coordBox}>
                <Text style={styles.coordLabel}>DŁUGOŚĆ (LON)</Text>
                <Text style={[styles.coordValue, typography.tabularNums]}>
                  {Number(currentLoc.longitude).toFixed(6)}° E
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() =>
                openExternalMap(Number(currentLoc.latitude), Number(currentLoc.longitude))
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.openMapBtn,
                pressed && styles.openMapBtnPressed,
              ]}
            >
              <AppIcon name="mapPin" size={16} color={colors.statusInfo} />
              <Text style={styles.openMapBtnText}>
                Pokaż punkt na mapie OpenStreetMap
              </Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.emptyHint}>
            Brak zapisanych współrzędnych GPS dla wybranego pojazdu.
          </Text>
        )}

        {/* Lista historii ostatnich punktów GPS */}
        <View style={styles.historySection}>
          <Text style={styles.historyHeading}>
            Ostatnie punkty trasy ({locations.length})
          </Text>

          {isLoadingLocations ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="small" color={colors.accentPrimary} />
            </View>
          ) : locations.length === 0 ? (
            <Text style={styles.emptyHint}>
              Historia lokalizacji jest pusta — oczekuję na pakiety z symulatora.
            </Text>
          ) : (
            <View style={styles.historyList}>
              {locations.map((loc, idx) => (
                <View
                  key={loc.id ?? `${loc.recorded_at}-${idx}`}
                  style={styles.historyRow}
                >
                  <View style={styles.historyIndexDot}>
                    <Text style={[styles.historyIndexText, typography.tabularNums]}>
                      {idx + 1}
                    </Text>
                  </View>
                  <Text style={[styles.historyCoords, typography.tabularNums]}>
                    {Number(loc.latitude).toFixed(5)}, {Number(loc.longitude).toFixed(5)}
                  </Text>
                  <Text style={[styles.historyTime, typography.tabularNums]}>
                    {formatTimestamp(loc.recorded_at)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heading: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
  },
  subheading: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  cameraSwitcher: {
    flexDirection: 'row',
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 5,
    gap: 6,
  },
  switcherTab: {
    flex: 1,
    minHeight: touchTargets.min,
    borderRadius: radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  switcherTabActive: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  switcherText: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  switcherTextActive: {
    color: colors.accentSoft,
  },
  locationCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  locHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  refreshIconBtn: {
    minWidth: touchTargets.min,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.control,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  coordsContainer: {
    gap: spacing.sm,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  coordBox: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: 4,
  },
  coordLabel: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
  },
  coordValue: {
    color: colors.statusInfo,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
  },
  openMapBtn: {
    minHeight: touchTargets.min,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.statusInfoBorder,
    backgroundColor: colors.statusInfoGlow,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  openMapBtnPressed: {
    backgroundColor: colors.bgElevated,
  },
  openMapBtnText: {
    color: colors.statusInfo,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  historySection: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  historyHeading: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  loaderWrap: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  emptyHint: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
  },
  historyList: {
    gap: spacing.xs,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  historyIndexDot: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyIndexText: {
    color: colors.accentSoft,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  historyCoords: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
  historyTime: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
  },
});
