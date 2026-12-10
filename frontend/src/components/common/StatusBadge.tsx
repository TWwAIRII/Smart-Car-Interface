import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography } from '../../theme/tokens';

export type BadgeTone = 'accent' | 'warning' | 'danger' | 'info' | 'warm' | 'muted';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  withDot?: boolean;
  tabular?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function getEcodrivingTone(score: number): BadgeTone {
  if (score >= 80) return 'accent';
  if (score >= 50) return 'warning';
  return 'danger';
}

export function getRoleTone(role: string): BadgeTone {
  if (role === 'admin') return 'warm';
  if (role === 'driver') return 'accent';
  return 'info';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'accent',
  withDot = false,
  tabular = false,
  style,
}) => {
  const palette = (() => {
    switch (tone) {
      case 'warning':
        return {
          bg: colors.statusWarningGlow,
          border: colors.statusWarningBorder,
          fg: colors.statusWarning,
        };
      case 'danger':
        return {
          bg: colors.statusDangerGlow,
          border: colors.statusDangerBorder,
          fg: colors.statusDanger,
        };
      case 'info':
        return {
          bg: colors.statusInfoGlow,
          border: colors.statusInfoBorder,
          fg: colors.statusInfo,
        };
      case 'warm':
        return {
          bg: colors.webastoWarmGlow,
          border: colors.webastoWarmBorder,
          fg: colors.webastoWarm,
        };
      case 'muted':
        return {
          bg: colors.bgElevated,
          border: colors.borderSubtle,
          fg: colors.textSecondary,
        };
      case 'accent':
      default:
        return {
          bg: colors.accentGlow,
          border: colors.borderAccent,
          fg: colors.accentSoft,
        };
    }
  })();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      {withDot ? <View style={[styles.dot, { backgroundColor: palette.fg }]} /> : null}
      <Text
        style={[
          styles.label,
          { color: palette.fg },
          tabular ? typography.tabularNums : null,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    marginRight: 6,
  },
  label: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
