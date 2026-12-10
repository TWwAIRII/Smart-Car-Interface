import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon } from '../common/AppIcon';

interface FanSpeedSelectorProps {
  fanSpeed: number;
  webastoActive?: boolean;
  disabled?: boolean;
  onSelect: (speed: number) => void;
}

const FAN_LEVELS = [
  { value: 0, label: '0 (OFF)' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
];

export const FanSpeedSelector: React.FC<FanSpeedSelectorProps> = ({
  fanSpeed,
  webastoActive = false,
  disabled = false,
  onSelect,
}) => {
  const activeAccent = webastoActive ? colors.webastoWarm : colors.accentPrimary;
  const activeBg = webastoActive ? colors.webastoWarmGlow : colors.accentGlow;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <AppIcon name="fan" size={18} color={activeAccent} />
          <Text style={styles.title}>Bieg wentylatora nawiewu</Text>
        </View>
        <Text style={[styles.statusLabel, typography.tabularNums]}>
          {fanSpeed === 0 ? 'Nawiew wyłączony' : `Bieg ${fanSpeed} / 4`}
        </Text>
      </View>

      <View style={styles.buttonsRow}>
        {FAN_LEVELS.map((item) => {
          const isSelected = fanSpeed === item.value;
          return (
            <Pressable
              key={item.value}
              onPress={() => onSelect(item.value)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled }}
              style={({ pressed }) => [
                styles.speedButton,
                isSelected && {
                  backgroundColor: activeBg,
                  borderColor: activeAccent,
                },
                pressed && !disabled && !isSelected && styles.speedButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.speedText,
                  typography.tabularNums,
                  isSelected && { color: activeAccent },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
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
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  statusLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  speedButton: {
    flex: 1,
    minHeight: touchTargets.min + 4,
    minWidth: touchTargets.min,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  speedButtonPressed: {
    backgroundColor: colors.bgElevated,
  },
  speedText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
});
