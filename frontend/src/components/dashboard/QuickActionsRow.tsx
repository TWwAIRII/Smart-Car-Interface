import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { UserRole } from '../../api/types';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon } from '../common/AppIcon';

interface QuickActionsRowProps {
  isLocked: boolean;
  webastoActive: boolean;
  targetTemp: number;
  userRole: UserRole | undefined;
  isLockLoading: boolean;
  isWebastoLoading: boolean;
  onToggleLock: () => void;
  onToggleWebasto: () => void;
}

export const QuickActionsRow: React.FC<QuickActionsRowProps> = ({
  isLocked,
  webastoActive,
  targetTemp,
  userRole,
  isLockLoading,
  isWebastoLoading,
  onToggleLock,
  onToggleWebasto,
}) => {
  const isGuest = userRole === 'guest';

  return (
    <View style={styles.row}>
      {/* Kafelek 1: Zamek centralny */}
      <Pressable
        onPress={onToggleLock}
        disabled={isGuest || isLockLoading}
        accessibilityRole="button"
        accessibilityState={{ disabled: isGuest || isLockLoading }}
        style={({ pressed }) => [
          styles.tile,
          isLocked ? styles.tileLockedActive : styles.tileUnlocked,
          pressed && !isGuest && styles.tilePressed,
          isGuest && styles.tileGuestDisabled,
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isGuest
                ? colors.bgPrimary
                : isLocked
                ? colors.accentGlow
                : colors.statusWarningGlow,
            },
          ]}
        >
          {isLockLoading ? (
            <ActivityIndicator size="small" color={colors.accentPrimary} />
          ) : (
            <AppIcon
              name={isGuest ? 'lock' : isLocked ? 'lock' : 'unlock'}
              size={22}
              color={
                isGuest
                  ? colors.textMuted
                  : isLocked
                  ? colors.accentPrimary
                  : colors.statusWarning
              }
            />
          )}
        </View>

        <View style={styles.tileTextCol}>
          <Text style={styles.tileTitle}>Zamek centralny</Text>
          <Text
            style={[
              styles.tileState,
              {
                color: isGuest
                  ? colors.textMuted
                  : isLocked
                  ? colors.accentSoft
                  : colors.statusWarning,
              },
            ]}
            numberOfLines={1}
          >
            {isGuest ? '🔒 Tryb podglądu' : isLocked ? 'Zamknięty' : 'Otwarty'}
          </Text>
        </View>
      </Pressable>

      {/* Kafelek 2: Webasto (Ogrzewanie postojowe) */}
      <Pressable
        onPress={onToggleWebasto}
        disabled={isGuest || isWebastoLoading}
        accessibilityRole="button"
        accessibilityState={{ disabled: isGuest || isWebastoLoading }}
        style={({ pressed }) => [
          styles.tile,
          webastoActive ? styles.tileWebastoOn : styles.tileDefault,
          pressed && !isGuest && styles.tilePressed,
          isGuest && styles.tileGuestDisabled,
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isGuest
                ? colors.bgPrimary
                : webastoActive
                ? colors.webastoWarmGlow
                : colors.bgPrimary,
            },
          ]}
        >
          {isWebastoLoading ? (
            <ActivityIndicator size="small" color={colors.webastoWarm} />
          ) : (
            <AppIcon
              name={isGuest ? 'lock' : 'flame'}
              size={22}
              color={
                isGuest
                  ? colors.textMuted
                  : webastoActive
                  ? colors.webastoWarm
                  : colors.textSecondary
              }
            />
          )}
        </View>

        <View style={styles.tileTextCol}>
          <Text style={styles.tileTitle}>Webasto</Text>
          <Text
            style={[
              styles.tileState,
              typography.tabularNums,
              {
                color: isGuest
                  ? colors.textMuted
                  : webastoActive
                  ? colors.webastoWarm
                  : colors.textSecondary,
              },
            ]}
            numberOfLines={1}
          >
            {isGuest
              ? '🔒 Tryb podglądu'
              : webastoActive
              ? `Włączone (${targetTemp.toFixed(1)}°C)`
              : 'Wyłączone'}
          </Text>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tile: {
    flex: 1,
    minHeight: touchTargets.quickAction,
    borderRadius: radii.card,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tileDefault: {
    backgroundColor: colors.bgSecondary,
    borderColor: colors.borderSubtle,
  },
  tileLockedActive: {
    backgroundColor: colors.bgSecondary,
    borderColor: colors.borderAccent,
  },
  tileUnlocked: {
    backgroundColor: colors.bgSecondary,
    borderColor: colors.statusWarningBorder,
  },
  tileWebastoOn: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.webastoWarmBorder,
  },
  tilePressed: {
    backgroundColor: colors.bgCardPressed,
  },
  tileGuestDisabled: {
    backgroundColor: colors.bgSecondary,
    borderColor: colors.borderSubtle,
    opacity: 0.58,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTextCol: {
    flex: 1,
    gap: 2,
  },
  tileTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  tileState: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
});
