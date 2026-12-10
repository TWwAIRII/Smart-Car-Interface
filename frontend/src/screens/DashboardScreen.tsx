import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { NavigationTabId } from '../api/types';
import { AppIcon } from '../components/common/AppIcon';
import { StatusBadge } from '../components/common/StatusBadge';
import { TelemetryCard } from '../components/common/TelemetryCard';
import { HeroTelemetryCard } from '../components/dashboard/HeroTelemetryCard';
import { QuickActionsRow } from '../components/dashboard/QuickActionsRow';
import { ScreenWrapper } from '../components/layout/ScreenWrapper';
import { useAuth } from '../context/AuthContext';
import { useVehicle } from '../context/VehicleContext';
import { colors, layout, radii, spacing, touchTargets, typography } from '../theme/tokens';

interface DashboardScreenProps {
  onNavigateTab: (tab: NavigationTabId) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const {
    vehicleId,
    vehicles,
    dashboard,
    wsState,
    isLoadingDashboard,
    isRefreshingDashboard,
    isLockUpdating,
    isClimateUpdating,
    selectVehicle,
    refreshDashboard,
    toggleCentralLock,
    quickToggleWebasto,
  } = useVehicle();

  const { width } = useWindowDimensions();
  const isTwoColumnDesktop = width >= layout.desktopBreakpoint;

  if (isLoadingDashboard && !dashboard) {
    return (
      <ScreenWrapper>
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color={colors.accentPrimary} />
          <Text style={styles.loadingText}>Łączenie ze sterownikiem pojazdu...</Text>
        </View>
      </ScreenWrapper>
    );
  }

  if (!dashboard) {
    return (
      <ScreenWrapper onRefresh={() => void refreshDashboard(false)}>
        <View style={styles.loadingCard}>
          <AppIcon name="alert" size={28} color={colors.statusWarning} />
          <Text style={styles.emptyTitle}>Brak danych pojazdu</Text>
          <Text style={styles.loadingText}>
            Sprawdź czy backend FastAPI działa pod adresem http://localhost:8000.
          </Text>
          <Pressable
            onPress={() => void refreshDashboard(false)}
            style={styles.retryBtn}
            accessibilityRole="button"
          >
            <Text style={styles.retryBtnText}>Ponów połączenie</Text>
          </Pressable>
        </View>
      </ScreenWrapper>
    );
  }

  const telemetry = dashboard.latest_telemetry;
  const climate = dashboard.climate;
  const interiorTemp = Number(telemetry?.current_interior_temp ?? 0);
  const exteriorTemp = Number(telemetry?.current_exterior_temp ?? 0);
  const batteryV = Number(telemetry?.battery_voltage ?? 0);
  const tirePsi = Number(telemetry?.tire_pressure_psi ?? 0);
  const engineTemp = telemetry?.engine_temp;
  const obdCount = dashboard.active_obd_errors.length;
  const hasCriticalObd = dashboard.active_obd_errors.some((e) => e.severity === 'critical');

  const isLowBattery = telemetry !== null && batteryV < 11.8;
  const isLowTire = telemetry !== null && tirePsi < 28.0;

  return (
    <ScreenWrapper
      refreshing={isRefreshingDashboard}
      onRefresh={() => void refreshDashboard(true)}
    >
      {/* Nagłówek pojazdu (VehicleHeader) */}
      <View style={styles.vehicleHeader}>
        <View style={styles.headerTitleCol}>
          <View style={styles.makeRow}>
            <AppIcon name="car" size={20} color={colors.accentPrimary} />
            <Text style={styles.vehicleTitle} numberOfLines={1}>
              {dashboard.make} {dashboard.model}
            </Text>
          </View>
          <Text style={styles.vinSubtitle}>
            Rocznik {dashboard.year} • VIN: {dashboard.vin}
          </Text>
        </View>

        <View style={styles.badgesCol}>
          <StatusBadge
            label={wsState === 'LIVE' ? 'LIVE' : wsState === 'CONNECTING' ? 'ŁĄCZENIE' : 'OFFLINE'}
            tone={wsState === 'LIVE' ? 'accent' : wsState === 'CONNECTING' ? 'info' : 'danger'}
            withDot
          />
          <View style={styles.lockPill}>
            <AppIcon
              name={dashboard.is_locked ? 'lock' : 'unlock'}
              size={14}
              color={dashboard.is_locked ? colors.accentSoft : colors.statusWarning}
            />
            <Text
              style={[
                styles.lockPillText,
                {
                  color: dashboard.is_locked ? colors.accentSoft : colors.statusWarning,
                },
              ]}
            >
              {dashboard.is_locked ? 'ZAMKNIĘTY' : 'OTWARTY'}
            </Text>
          </View>
        </View>
      </View>

      {/* Przełącznik pojazdów, jeśli we flocie jest więcej niż 1 auto */}
      {vehicles.length > 1 ? (
        <View style={styles.fleetSwitchRow}>
          {vehicles.map((v) => {
            const active = v.id === vehicleId;
            return (
              <Pressable
                key={v.id}
                onPress={() => void selectVehicle(v.id)}
                accessibilityRole="button"
                style={[styles.fleetChip, active && styles.fleetChipActive]}
              >
                <Text style={[styles.fleetChipText, active && styles.fleetChipTextActive]}>
                  #{v.id} {v.make} {v.model}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Układ responsywny: na szerokich ekranach 2 kolumny, na mobile 1 kolumna */}
      <View style={isTwoColumnDesktop ? styles.desktopColumns : styles.mobileStack}>
        <View style={styles.primaryColumn}>
          <HeroTelemetryCard
            telemetry={telemetry}
            webastoActive={Boolean(climate?.webasto_active)}
          />

          <QuickActionsRow
            isLocked={dashboard.is_locked}
            webastoActive={Boolean(climate?.webasto_active)}
            targetTemp={Number(climate?.target_temperature ?? 21.5)}
            userRole={user?.role}
            isLockLoading={isLockUpdating}
            isWebastoLoading={isClimateUpdating}
            onToggleLock={() => void toggleCentralLock()}
            onToggleWebasto={() => void quickToggleWebasto()}
          />
        </View>

        {/* Siatka Parametrów (TelemetryGrid — 2 kolumny x 2 wiersze) */}
        <View style={styles.secondaryColumn}>
          <View style={styles.gridRow}>
            <TelemetryCard
              icon="thermometer"
              label="Kabina / Zewn."
              value={
                telemetry
                  ? `${interiorTemp.toFixed(1)}° / ${exteriorTemp.toFixed(1)}°`
                  : '--'
              }
              unit="C"
              subtitle={
                climate?.webasto_active
                  ? `Grzanie do ${Number(climate.target_temperature).toFixed(1)}°C`
                  : 'Czujniki temperatury'
              }
              alertState={exteriorTemp <= 2 ? 'info' : 'normal'}
              onPress={() => onNavigateTab('climate')}
            />

            {engineTemp !== undefined ? (
              <TelemetryCard
                icon="flame"
                label="Temp. silnika"
                value={`${Number(engineTemp).toFixed(0)}`}
                unit="°C"
                subtitle={Number(engineTemp) > 102 ? 'Przegrzanie!' : 'Norma robocza'}
                alertState={Number(engineTemp) > 102 ? 'danger' : 'normal'}
              />
            ) : (
              <TelemetryCard
                icon="tire"
                label="Ciśnienie opon"
                value={telemetry ? tirePsi.toFixed(1) : '--'}
                unit="PSI"
                subtitle={isLowTire ? 'Niskie ciśnienie (<28 PSI)' : 'Zalecane: 32.0 PSI'}
                alertState={isLowTire ? 'warning' : 'normal'}
              />
            )}
          </View>

          <View style={styles.gridRow}>
            <TelemetryCard
              icon="battery"
              label="Akumulator 12V"
              value={telemetry ? batteryV.toFixed(2) : '--'}
              unit="V"
              subtitle={
                isLowBattery
                  ? 'Niskie napięcie (<11.8 V)!'
                  : batteryV >= 13.4
                  ? 'Ładowanie alternatora'
                  : 'Napięcie spoczynkowe OK'
              }
              alertState={isLowBattery ? 'danger' : 'normal'}
            />

            <TelemetryCard
              icon="pulse"
              label="Diagnostyka OBD"
              value={obdCount === 0 ? 'OK' : String(obdCount)}
              unit={obdCount === 0 ? '' : obdCount === 1 ? 'błąd' : 'błędy'}
              subtitle={
                obdCount === 0
                  ? 'Brak błędów sterownika'
                  : `Kod: ${dashboard.active_obd_errors[0].code} — sprawdź`
              }
              alertState={
                obdCount === 0 ? 'normal' : hasCriticalObd ? 'danger' : 'warning'
              }
              onPress={() => onNavigateTab('diagnostics')}
            />
          </View>
        </View>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  loadingCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
  retryBtn: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.control,
    backgroundColor: colors.accentPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryBtnText: {
    color: colors.textOnAccent,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  vehicleHeader: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerTitleCol: {
    flex: 1,
    gap: 4,
  },
  makeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  vehicleTitle: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
  },
  vinSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
  },
  badgesCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lockPillText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
  },
  fleetSwitchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  fleetChip: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgSecondary,
    justifyContent: 'center',
  },
  fleetChipActive: {
    borderColor: colors.accentPrimary,
    backgroundColor: colors.accentGlow,
  },
  fleetChipText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  fleetChipTextActive: {
    color: colors.accentSoft,
  },
  mobileStack: {
    gap: spacing.md,
  },
  desktopColumns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  primaryColumn: {
    flex: 1.15,
    gap: spacing.md,
  },
  secondaryColumn: {
    flex: 1,
    gap: spacing.sm,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
