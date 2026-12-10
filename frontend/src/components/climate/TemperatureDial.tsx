import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon } from '../common/AppIcon';

interface TemperatureDialProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  webastoActive?: boolean;
  disabled?: boolean;
  onChange: (nextTemp: number) => void;
}

const PRESET_TEMPS = [18.0, 21.5, 24.5];

export const TemperatureDial: React.FC<TemperatureDialProps> = ({
  value,
  min = 16.0,
  max = 28.0,
  step = 0.5,
  webastoActive = false,
  disabled = false,
  onChange,
}) => {
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  const adjust = (delta: number) => {
    const next = Math.round((value + delta) * 2) / 2;
    const clamped = Math.max(min, Math.min(max, next));
    onChange(clamped);
  };

  const accentColor = webastoActive ? colors.webastoWarm : colors.accentPrimary;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Temperatura zadana</Text>
        <Text style={styles.rangeHint}>
          Zakres {min.toFixed(1)}°C – {max.toFixed(1)}°C
        </Text>
      </View>

      <View style={styles.dialRow}>
        <Pressable
          onPress={() => adjust(-step)}
          disabled={!canDecrease}
          accessibilityRole="button"
          accessibilityLabel="Zmniejsz temperaturę o 0.5 stopnia"
          style={({ pressed }) => [
            styles.stepBtn,
            pressed && canDecrease && styles.stepBtnPressed,
            !canDecrease && styles.stepBtnDisabled,
          ]}
        >
          <AppIcon name="minus" size={24} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.centerReadout}>
          <Text
            style={[
              styles.tempText,
              typography.tabularNums,
              { color: accentColor },
            ]}
          >
            {value.toFixed(1)}°C
          </Text>
          <Text style={styles.stepCaption}>Krok regulacji 0.5°C</Text>
        </View>

        <Pressable
          onPress={() => adjust(step)}
          disabled={!canIncrease}
          accessibilityRole="button"
          accessibilityLabel="Zwiększ temperaturę o 0.5 stopnia"
          style={({ pressed }) => [
            styles.stepBtn,
            pressed && canIncrease && styles.stepBtnPressed,
            !canIncrease && styles.stepBtnDisabled,
          ]}
        >
          <AppIcon name="plus" size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Szybkie presety temperatury */}
      <View style={styles.presetsRow}>
        {PRESET_TEMPS.map((preset) => {
          const isSelected = Math.abs(value - preset) < 0.05;
          return (
            <Pressable
              key={preset}
              onPress={() => onChange(preset)}
              disabled={disabled}
              accessibilityRole="button"
              style={[
                styles.presetPill,
                isSelected && {
                  borderColor: accentColor,
                  backgroundColor: webastoActive
                    ? colors.webastoWarmGlow
                    : colors.accentGlow,
                },
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  typography.tabularNums,
                  isSelected && { color: accentColor },
                ]}
              >
                {preset.toFixed(1)}°C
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  rangeHint: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
  },
  dialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  stepBtn: {
    width: touchTargets.primaryAction + 8,
    height: touchTargets.primaryAction + 8,
    borderRadius: radii.card,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPressed: {
    backgroundColor: colors.bgCardPressed,
  },
  stepBtnDisabled: {
    opacity: 0.38,
    borderColor: colors.borderSubtle,
  },
  centerReadout: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tempText: {
    fontSize: typography.sizes.dial,
    fontWeight: typography.weights.heavy,
  },
  stepCaption: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  presetPill: {
    flex: 1,
    minHeight: touchTargets.min,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
});
