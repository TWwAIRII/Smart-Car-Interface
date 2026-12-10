import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { UserRole } from '../../api/types';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import { AppIcon } from './AppIcon';

interface RoleGuardProps {
  userRole: UserRole | undefined;
  allowedRoles: UserRole[];
  /**
   * 'hide' — całkowicie ukrywa sekcję (np. Panel Admina tylko dla admina)
   * 'preview' — wyświetla informację o trybie podglądu (dla roli guest)
   */
  mode?: 'hide' | 'preview';
  previewMessage?: string;
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  userRole,
  allowedRoles,
  mode = 'hide',
  previewMessage = 'Tryb podglądu (rola Guest) — sterowanie pojazdem zablokowane.',
  children,
}) => {
  const hasAccess = Boolean(userRole && allowedRoles.includes(userRole));

  if (hasAccess) {
    return <>{children}</>;
  }

  if (mode === 'hide') {
    return null;
  }

  return (
    <View style={styles.previewContainer}>
      <View style={styles.banner}>
        <AppIcon name="lock" size={16} color={colors.statusWarning} />
        <Text style={styles.bannerText}>{previewMessage}</Text>
      </View>
      <View style={styles.disabledOverlay} pointerEvents="none">
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  previewContainer: {
    gap: spacing.xs,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.statusWarningGlow,
    borderColor: colors.statusWarningBorder,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  bannerText: {
    flex: 1,
    color: colors.statusWarning,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  disabledOverlay: {
    opacity: 0.45,
  },
});
