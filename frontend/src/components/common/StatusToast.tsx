import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ToastMessage, ToastVariant } from '../../api/types';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon, IconName } from './AppIcon';

interface StatusToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

function getToastVisuals(variant: ToastVariant): {
  bg: string;
  border: string;
  accent: string;
  icon: IconName;
  defaultTitle: string;
} {
  switch (variant) {
    case 'success':
      return {
        bg: colors.bgElevated,
        border: colors.borderAccent,
        accent: colors.accentPrimary,
        icon: 'check',
        defaultTitle: 'Operacja zakończona',
      };
    case 'warning':
      return {
        bg: colors.bgElevated,
        border: colors.statusWarningBorder,
        accent: colors.statusWarning,
        icon: 'alert',
        defaultTitle: 'Ostrzeżenie pojazdu',
      };
    case 'info':
      return {
        bg: colors.bgElevated,
        border: colors.statusInfoBorder,
        accent: colors.statusInfo,
        icon: 'bell',
        defaultTitle: 'Informacja systemowa',
      };
    case 'error':
    default:
      return {
        bg: colors.bgElevated,
        border: colors.statusDangerBorder,
        accent: colors.statusDanger,
        icon: 'alert',
        defaultTitle: 'Komunikat systemu',
      };
  }
}

export const StatusToast: React.FC<StatusToastProps> = ({ toast, onDismiss }) => {
  if (!toast) {
    return null;
  }

  const visuals = getToastVisuals(toast.variant);

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <View
        style={[
          styles.container,
          {
            backgroundColor: visuals.bg,
            borderColor: visuals.border,
          },
        ]}
      >
        <View style={[styles.accentBar, { backgroundColor: visuals.accent }]} />
        <View style={styles.iconWrap}>
          <AppIcon name={visuals.icon} size={20} color={visuals.accent} />
        </View>
        <View style={styles.textColumn}>
          <Text style={[styles.title, { color: visuals.accent }]}>
            {toast.title || visuals.defaultTitle}
          </Text>
          <Text style={styles.message}>{toast.message}</Text>
        </View>
        <Pressable
          onPress={onDismiss}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Zamknij komunikat"
        >
          <Text style={styles.closeLabel}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 999,
  },
  container: {
    width: '100%',
    maxWidth: 540,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.control,
    borderWidth: 1,
    overflow: 'hidden',
    paddingVertical: spacing.sm,
    paddingRight: spacing.xs,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  accentBar: {
    width: 4,
    alignSelf: 'stretch',
    marginRight: spacing.sm,
  },
  iconWrap: {
    marginRight: spacing.sm,
  },
  textColumn: {
    flex: 1,
    paddingRight: spacing.xs,
  },
  title: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  message: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    lineHeight: 19,
  },
  closeBtn: {
    minWidth: touchTargets.min,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
});
