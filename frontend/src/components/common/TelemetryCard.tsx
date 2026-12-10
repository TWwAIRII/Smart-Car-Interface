import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon, IconName } from './AppIcon';

export type TelemetryAlertState = 'normal' | 'warning' | 'danger' | 'info';

interface TelemetryCardProps {
  icon: IconName;
  label: string;
  value: string;
  unit?: string;
  subtitle?: string;
  alertState?: TelemetryAlertState;
  onPress?: () => void;
}

export const TelemetryCard: React.FC<TelemetryCardProps> = ({
  icon,
  label,
  value,
  unit,
  subtitle,
  alertState = 'normal',
  onPress,
}) => {
  const accent = (() => {
    switch (alertState) {
      case 'warning':
        return {
          border: colors.statusWarningBorder,
          iconColor: colors.statusWarning,
          iconBg: colors.statusWarningGlow,
          valueColor: colors.statusWarning,
        };
      case 'danger':
        return {
          border: colors.statusDangerBorder,
          iconColor: colors.statusDanger,
          iconBg: colors.statusDangerGlow,
          valueColor: colors.statusDanger,
        };
      case 'info':
        return {
          border: colors.statusInfoBorder,
          iconColor: colors.statusInfo,
          iconBg: colors.statusInfoGlow,
          valueColor: colors.textPrimary,
        };
      case 'normal':
      default:
        return {
          border: colors.borderSubtle,
          iconColor: colors.accentPrimary,
          iconBg: colors.accentGlow,
          valueColor: colors.textPrimary,
        };
    }
  })();

  const cardInner = (
    <>
      <View style={styles.topRow}>
        <View style={[styles.iconBadge, { backgroundColor: accent.iconBg }]}>
          <AppIcon name={icon} size={18} color={accent.iconColor} />
        </View>
        {onPress ? <Text style={styles.chevron}>→</Text> : null}
      </View>

      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>

      <View style={styles.valueRow}>
        <Text
          style={[
            styles.value,
            typography.tabularNums,
            { color: accent.valueColor },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>

      {subtitle ? (
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.card,
          {
            borderColor: accent.border,
            backgroundColor: pressed ? colors.bgElevated : colors.bgSecondary,
          },
        ]}
      >
        {cardInner}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, { borderColor: accent.border }]}>
      {cardInner}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '47%',
    minHeight: touchTargets.min * 2.4,
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevron: {
    color: colors.accentSoft,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
  label: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  value: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
  },
  unit: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    marginTop: 4,
  },
});
