import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ApiClientError } from '../api/client';
import { FanSpeedSelector } from '../components/climate/FanSpeedSelector';
import { TemperatureDial } from '../components/climate/TemperatureDial';
import { ActionButton } from '../components/common/ActionButton';
import { AppIcon } from '../components/common/AppIcon';
import { RoleGuard } from '../components/common/RoleGuard';
import { StatusBadge } from '../components/common/StatusBadge';
import { ScreenWrapper } from '../components/layout/ScreenWrapper';
import { useAuth } from '../context/AuthContext';
import { useVehicle } from '../context/VehicleContext';
import { colors, radii, spacing, touchTargets, typography } from '../theme/tokens';

const SCHEDULE_PRESETS = ['06:30', '07:30', '08:15'];

export const ClimateScreen: React.FC = () => {
  const { user } = useAuth();
  const {
    dashboard,
    isRefreshingDashboard,
    isClimateUpdating,
    refreshDashboard,
    saveClimateSettings,
  } = useVehicle();

  const climate = dashboard?.climate;
  const telemetry = dashboard?.latest_telemetry;

  const [webastoActive, setWebastoActive] = useState<boolean>(
    Boolean(climate?.webasto_active)
  );
  const [targetTemp, setTargetTemp] = useState<number>(
    Number(climate?.target_temperature ?? 21.5)
  );
  const [fanSpeed, setFanSpeed] = useState<number>(Number(climate?.fan_speed ?? 1));
  const [scheduledTime, setScheduledTime] = useState<string>(
    climate?.scheduled_time ?? '07:30'
  );
  const [safetyAlert, setSafetyAlert] = useState<string | null>(null);

  // Synchronizujemy lokalny formularz po nadpisaniu stanu z backendu / WebSocketu
  useEffect(() => {
    if (!climate) return;
    setWebastoActive(Boolean(climate.webasto_active));
    setTargetTemp(
      Math.max(16.0, Math.min(28.0, Number(climate.target_temperature ?? 21.5)))
    );
    setFanSpeed(Number(climate.fan_speed ?? 0));
    setScheduledTime(climate.scheduled_time ?? '');
  }, [
    climate?.webasto_active,
    climate?.target_temperature,
    climate?.fan_speed,
    climate?.scheduled_time,
  ]);

  const interiorTemp = Number(telemetry?.current_interior_temp ?? 0);
  const fuelLevel = Number(telemetry?.fuel_level ?? 0);
  const batteryV = Number(telemetry?.battery_voltage ?? 0);
  const isGuest = user?.role === 'guest';

  const handleSave = async () => {
    setSafetyAlert(null);
    const trimmedSchedule = scheduledTime.trim();
    try {
      await saveClimateSettings({
        target_temperature: targetTemp,
        is_active: webastoActive || fanSpeed > 0,
        webasto_active: webastoActive,
        fan_speed: fanSpeed,
        scheduled_time: trimmedSchedule.length > 0 ? trimmedSchedule : null,
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        setSafetyAlert(err.message);
      } else {
        setSafetyAlert('Wystąpił błąd podczas zapisu ustawień klimatyzacji.');
      }
    }
  };

  return (
    <ScreenWrapper
      refreshing={isRefreshingDashboard}
      onRefresh={() => void refreshDashboard(true)}
      wideOnDesktop={false}
    >
      {/* Nagłówek ekranu Klimatu */}
      <View style={styles.screenHeader}>
        <View>
          <Text style={styles.heading}>Klimat i Webasto</Text>
          <Text style={styles.subheading}>
            Ogrzewanie postojowe, wentylacja kabiny i harmonogram startu
          </Text>
        </View>
        <StatusBadge
          label={webastoActive ? 'GRZANIE ON' : 'STANDBY'}
          tone={webastoActive ? 'warm' : 'muted'}
          withDot
        />
      </View>

      {/* Alert bezpieczeństwa z backendu (np. HTTP 400: paliwo < 10% lub akumulator < 11.5 V) */}
      {safetyAlert ? (
        <View style={styles.safetyBanner}>
          <AppIcon name="alert" size={20} color={colors.statusDanger} />
          <View style={styles.safetyTextCol}>
            <Text style={styles.safetyTitle}>Blokada bezpieczeństwa Webasto</Text>
            <Text style={styles.safetyDetail}>{safetyAlert}</Text>
          </View>
        </View>
      ) : null}

      {/* Główny przełącznik Webasto (WebastoToggleCard) */}
      <Pressable
        onPress={() => {
          if (!isGuest) {
            setWebastoActive((prev) => !prev);
            setSafetyAlert(null);
          }
        }}
        disabled={isGuest}
        accessibilityRole="switch"
        accessibilityState={{ checked: webastoActive, disabled: isGuest }}
        style={[
          styles.webastoCard,
          webastoActive ? styles.webastoCardActive : styles.webastoCardIdle,
        ]}
      >
        <View style={styles.webastoTopRow}>
          <View style={styles.webastoIconTitle}>
            <View
              style={[
                styles.flameBadge,
                {
                  backgroundColor: webastoActive
                    ? colors.webastoWarmGlow
                    : colors.accentGlow,
                },
              ]}
            >
              <AppIcon
                name="flame"
                size={24}
                color={webastoActive ? colors.webastoWarm : colors.accentPrimary}
              />
            </View>
            <View>
              <Text style={styles.webastoTitle}>Ogrzewanie postojowe Webasto</Text>
              <Text style={styles.webastoSubtitle}>
                {webastoActive
                  ? 'Palnik aktywny — trwa nagrzewanie wnętrza'
                  : 'Dotknij, aby uruchomić dogrzewanie kabiny'}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.switchTrack,
              {
                backgroundColor: webastoActive
                  ? colors.webastoWarm
                  : colors.bgPrimary,
                borderColor: webastoActive
                  ? colors.webastoWarm
                  : colors.borderSubtle,
              },
            ]}
          >
            <View
              style={[
                styles.switchThumb,
                webastoActive ? styles.switchThumbOn : styles.switchThumbOff,
              ]}
            />
          </View>
        </View>

        {/* Porównanie temperatury wewnątrz vs zadanej */}
        <View style={styles.tempCompareRow}>
          <View style={styles.tempMetric}>
            <Text style={styles.metricLabel}>Wewnątrz kabiny</Text>
            <Text style={[styles.metricValue, typography.tabularNums]}>
              {telemetry ? `${interiorTemp.toFixed(1)}°C` : '--'}
            </Text>
          </View>
          <View style={styles.metricSeparator} />
          <View style={styles.tempMetric}>
            <Text style={styles.metricLabel}>Cel regulacji</Text>
            <Text
              style={[
                styles.metricValue,
                typography.tabularNums,
                {
                  color: webastoActive ? colors.webastoWarm : colors.accentSoft,
                },
              ]}
            >
              {targetTemp.toFixed(1)}°C
            </Text>
          </View>
        </View>

        {/* Pasek warunków brzegowych Webasto */}
        <View style={styles.prereqRow}>
          <Text
            style={[
              styles.prereqItem,
              typography.tabularNums,
              fuelLevel < 10 && { color: colors.statusDanger },
            ]}
          >
            Paliwo: {telemetry ? `${fuelLevel.toFixed(1)}%` : '--'} (min. 10%)
          </Text>
          <Text
            style={[
              styles.prereqItem,
              typography.tabularNums,
              batteryV > 0 && batteryV < 11.5 && { color: colors.statusDanger },
            ]}
          >
            Akumulator: {telemetry ? `${batteryV.toFixed(2)} V` : '--'} (min. 11.5 V)
          </Text>
        </View>
      </Pressable>

      {/* Kontrolki regulacji owinięte w RoleGuard dla roli Guest */}
      <RoleGuard
        userRole={user?.role}
        allowedRoles={['admin', 'driver']}
        mode="preview"
      >
        <View style={styles.controlsStack}>
          {/* Kontroler temperatury 16.0 - 28.0 °C */}
          <TemperatureDial
            value={targetTemp}
            min={16.0}
            max={28.0}
            step={0.5}
            webastoActive={webastoActive}
            disabled={isGuest}
            onChange={setTargetTemp}
          />

          {/* Selektor nawiewu 0-4 */}
          <FanSpeedSelector
            fanSpeed={fanSpeed}
            webastoActive={webastoActive}
            disabled={isGuest}
            onSelect={setFanSpeed}
          />

          {/* Karta Harmonogramu (ScheduleCard) */}
          <View style={styles.scheduleCard}>
            <View style={styles.scheduleHeader}>
              <AppIcon name="clock" size={18} color={colors.accentPrimary} />
              <Text style={styles.scheduleTitle}>Harmonogram automatycznego startu</Text>
            </View>

            <View style={styles.scheduleInputRow}>
              <TextInput
                value={scheduledTime}
                onChangeText={setScheduledTime}
                placeholder="GG:MM (np. 07:30)"
                placeholderTextColor={colors.textMuted}
                maxLength={5}
                editable={!isGuest}
                style={[styles.scheduleInput, typography.tabularNums]}
              />

              {SCHEDULE_PRESETS.map((timePreset) => {
                const selected = scheduledTime === timePreset;
                return (
                  <Pressable
                    key={timePreset}
                    onPress={() => setScheduledTime(timePreset)}
                    disabled={isGuest}
                    accessibilityRole="button"
                    style={[
                      styles.timeChip,
                      selected && styles.timeChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.timeChipText,
                        typography.tabularNums,
                        selected && styles.timeChipTextActive,
                      ]}
                    >
                      {timePreset}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ActionButton
            label="Zapisz ustawienia klimatu"
            icon={webastoActive ? 'flame' : 'check'}
            variant={webastoActive ? 'warm' : 'primary'}
            loading={isClimateUpdating}
            disabled={isGuest}
            large
            onPress={() => void handleSave()}
          />
        </View>
      </RoleGuard>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  screenHeader: {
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
  safetyBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.statusDangerGlow,
    borderColor: colors.statusDangerBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  safetyTextCol: {
    flex: 1,
    gap: 2,
  },
  safetyTitle: {
    color: colors.statusDanger,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  safetyDetail: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
  },
  webastoCard: {
    borderRadius: radii.card,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  webastoCardIdle: {
    backgroundColor: colors.bgSecondary,
    borderColor: colors.borderAccent,
  },
  webastoCardActive: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.webastoWarmBorder,
  },
  webastoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  webastoIconTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flameBadge: {
    width: 48,
    height: 48,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  webastoTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  webastoSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  switchTrack: {
    width: 56,
    height: 32,
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
  },
  switchThumbOn: {
    alignSelf: 'flex-end',
    backgroundColor: colors.textOnAccent,
  },
  switchThumbOff: {
    alignSelf: 'flex-start',
    backgroundColor: colors.textSecondary,
  },
  tempCompareRow: {
    flexDirection: 'row',
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
  },
  tempMetric: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricSeparator: {
    width: 1,
    backgroundColor: colors.borderSubtle,
  },
  metricLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metricValue: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
  },
  prereqRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  prereqItem: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  controlsStack: {
    gap: spacing.md,
  },
  scheduleCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  scheduleTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  scheduleInputRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
  },
  scheduleInput: {
    flex: 1,
    minWidth: 110,
    minHeight: touchTargets.min,
    backgroundColor: colors.bgInput,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  timeChip: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChipActive: {
    borderColor: colors.accentPrimary,
    backgroundColor: colors.accentGlow,
  },
  timeChipText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  timeChipTextActive: {
    color: colors.accentSoft,
  },
});
