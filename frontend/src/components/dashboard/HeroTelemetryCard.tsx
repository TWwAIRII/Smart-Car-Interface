import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Telemetry } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import { AppIcon } from '../common/AppIcon';
import { StatusBadge } from '../common/StatusBadge';

interface HeroTelemetryCardProps {
  telemetry: Telemetry | null;
  webastoActive: boolean;
}

function clampPercent(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, val));
}

export const HeroTelemetryCard: React.FC<HeroTelemetryCardProps> = ({
  telemetry,
  webastoActive,
}) => {
  const speed = Number(telemetry?.speed ?? 0);
  const rpm = Number(telemetry?.engine_rpm ?? 0);
  const fuelLevel = Number(telemetry?.fuel_level ?? 0);
  const rangeKm = Number(telemetry?.estimated_range_km ?? 0);

  const speedPct = clampPercent((speed / 180) * 100);
  const rpmPct = clampPercent((rpm / 6500) * 100);
  const fuelPct = clampPercent(fuelLevel);
  const isLowFuel = telemetry !== null && fuelLevel < 15;
  const isHighRpm = rpm > 4200;

  return (
    <View style={styles.card}>
      {/* Górny pasek stanu napędu */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <AppIcon name="gauge" size={18} color={colors.accentPrimary} />
          <Text style={styles.sectionTitle}>Zegary Cyfrowe i Zasięg</Text>
        </View>
        {webastoActive ? (
          <StatusBadge label="WEBASTO ON" tone="warm" withDot />
        ) : (
          <StatusBadge
            label={speed > 0 ? 'W RUCHU' : rpm > 0 ? 'BIEG JAŁOWY' : 'POSTÓJ'}
            tone={speed > 0 ? 'accent' : 'muted'}
          />
        )}
      </View>

      {/* Dwa cyfrowe zegary: Prędkość i Obroty */}
      <View style={styles.gaugesRow}>
        {/* Zegar Prędkości */}
        <View style={styles.gaugeBlock}>
          <Text style={styles.gaugeLabel}>PRĘDKOŚĆ</Text>
          <View style={styles.readingRow}>
            <Text style={[styles.heroNumber, typography.tabularNums]}>
              {Math.round(speed)}
            </Text>
            <Text style={styles.readingUnit}>km/h</Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.trackFill,
                {
                  width: `${speedPct}%`,
                  backgroundColor: colors.accentPrimary,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.verticalDivider} />

        {/* Zegar Obrotów Silnika */}
        <View style={styles.gaugeBlock}>
          <Text style={styles.gaugeLabel}>OBROTY SILNIKA</Text>
          <View style={styles.readingRow}>
            <Text
              style={[
                styles.heroNumber,
                typography.tabularNums,
                isHighRpm && { color: colors.statusWarning },
              ]}
            >
              {Math.round(rpm)}
            </Text>
            <Text style={styles.readingUnit}>RPM</Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.trackFill,
                {
                  width: `${rpmPct}%`,
                  backgroundColor: isHighRpm ? colors.statusWarning : colors.accentSoft,
                },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Sekcja poziomu paliwa i szacowanego zasięgu */}
      <View style={styles.fuelSection}>
        <View style={styles.fuelTopRow}>
          <View style={styles.fuelTitleWrap}>
            <AppIcon
              name="fuel"
              size={17}
              color={isLowFuel ? colors.statusWarning : colors.accentSoft}
            />
            <Text style={styles.fuelLabel}>Poziom paliwa</Text>
            <Text
              style={[
                styles.fuelPercent,
                typography.tabularNums,
                { color: isLowFuel ? colors.statusWarning : colors.textPrimary },
              ]}
            >
              {fuelLevel.toFixed(1)}%
            </Text>
          </View>

          <View style={styles.rangeWrap}>
            <Text style={styles.rangeCaption}>Zasięg:</Text>
            <Text style={[styles.rangeValue, typography.tabularNums]}>
              {Math.round(rangeKm)} km
            </Text>
          </View>
        </View>

        <View style={styles.fuelTrack}>
          <View
            style={[
              styles.fuelFill,
              {
                width: `${fuelPct}%`,
                backgroundColor: isLowFuel ? colors.statusWarning : colors.accentPrimary,
              },
            ]}
          />
        </View>

        {isLowFuel ? (
          <Text style={styles.lowFuelAlert}>
            Rezerwa paliwa (&lt; 15%) — zalecane tankowanie przed uruchomieniem Webasto.
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  gaugesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.md,
  },
  gaugeBlock: {
    flex: 1,
    gap: spacing.xs,
  },
  verticalDivider: {
    width: 1,
    backgroundColor: colors.borderSubtle,
  },
  gaugeLabel: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.7,
  },
  readingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  heroNumber: {
    color: colors.textPrimary,
    fontSize: typography.sizes.hero,
    fontWeight: typography.weights.heavy,
    lineHeight: 46,
  },
  readingUnit: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
  track: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.bgPrimary,
    overflow: 'hidden',
    marginTop: 4,
  },
  trackFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  fuelSection: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  fuelTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  fuelTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fuelLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
  fuelPercent: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
  },
  rangeWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  rangeCaption: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  rangeValue: {
    color: colors.accentSoft,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
  },
  fuelTrack: {
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    overflow: 'hidden',
  },
  fuelFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  lowFuelAlert: {
    color: colors.statusWarning,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    marginTop: 2,
  },
});
