import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon, IconName } from './AppIcon';

export type ActionButtonVariant = 'primary' | 'danger' | 'warm' | 'outline' | 'ghost';

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  variant?: ActionButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  large?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  large = false,
  style,
}) => {
  const isDisabled = disabled || loading;

  const palette = (() => {
    switch (variant) {
      case 'danger':
        return {
          bg: colors.statusDanger,
          pressedBg: colors.statusDangerGlow,
          border: colors.statusDanger,
          text: colors.textOnDanger,
        };
      case 'warm':
        return {
          bg: colors.webastoWarm,
          pressedBg: colors.webastoWarmGlow,
          border: colors.webastoWarm,
          text: colors.textOnAccent,
        };
      case 'outline':
        return {
          bg: colors.bgElevated,
          pressedBg: colors.bgCardPressed,
          border: colors.borderAccent,
          text: colors.textPrimary,
        };
      case 'ghost':
        return {
          bg: colors.transparent,
          pressedBg: colors.bgElevated,
          border: colors.borderSubtle,
          text: colors.textSecondary,
        };
      case 'primary':
      default:
        return {
          bg: colors.accentPrimary,
          pressedBg: colors.accentSoft,
          border: colors.accentPrimary,
          text: colors.textOnAccent,
        };
    }
  })();

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: large ? touchTargets.primaryAction : touchTargets.min,
          backgroundColor: pressed && !isDisabled ? palette.pressedBg : palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.48 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <View style={styles.iconGap}>
              <AppIcon name={icon} size={18} color={palette.text} />
            </View>
          ) : null}
          <Text style={[styles.label, { color: palette.text }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGap: {
    marginRight: spacing.xs,
  },
  label: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.2,
  },
});
