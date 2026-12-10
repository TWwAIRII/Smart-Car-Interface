import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { NavigationTabId } from '../../api/types';
import { colors, layout, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { AppIcon, IconName } from '../common/AppIcon';

interface NavTabConfig {
  id: NavigationTabId;
  label: string;
  icon: IconName;
}

const NAV_TABS: NavTabConfig[] = [
  { id: 'dashboard', label: 'Kokpit', icon: 'gauge' },
  { id: 'climate', label: 'Klimat', icon: 'thermometer' },
  { id: 'cameras', label: 'Kamery', icon: 'videocam' },
  { id: 'diagnostics', label: 'Trasy i OBD', icon: 'pulse' },
  { id: 'profile', label: 'Profil', icon: 'person' },
];

interface BottomNavBarProps {
  activeTab: NavigationTabId;
  onSelectTab: (tab: NavigationTabId) => void;
  unreadNotificationsCount: number;
  activeObdErrorsCount: number;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onSelectTab,
  unreadNotificationsCount,
  activeObdErrorsCount,
}) => {
  const { width } = useWindowDimensions();
  const isWide = width >= layout.desktopBreakpoint;

  return (
    <View style={styles.outerAnchor} pointerEvents="box-none">
      <View
        style={[
          styles.dock,
          isWide ? styles.dockFloating : styles.dockMobile,
        ]}
      >
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const showObdWarning = tab.id === 'diagnostics' && activeObdErrorsCount > 0;
          const showNotifBadge = tab.id === 'profile' && unreadNotificationsCount > 0;

          return (
            <Pressable
              key={tab.id}
              onPress={() => onSelectTab(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              style={({ pressed }) => [
                styles.tabButton,
                isActive && styles.tabButtonActive,
                pressed && !isActive && styles.tabButtonPressed,
              ]}
            >
              {/* Górny pasek aktywnej zakładki */}
              <View
                style={[
                  styles.topIndicator,
                  {
                    backgroundColor: isActive ? colors.accentPrimary : colors.transparent,
                  },
                ]}
              />

              <View style={styles.iconContainer}>
                <AppIcon
                  name={tab.icon}
                  size={21}
                  color={isActive ? colors.accentPrimary : colors.textMuted}
                />

                {showObdWarning ? (
                  <View style={styles.obdWarningBadge}>
                    <Text style={[styles.badgeCountText, typography.tabularNums]}>
                      !
                    </Text>
                  </View>
                ) : null}

                {showNotifBadge ? (
                  <View style={styles.notifDangerBadge}>
                    <Text style={[styles.badgeCountText, typography.tabularNums]}>
                      {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  { color: isActive ? colors.accentPrimary : colors.textMuted },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? spacing.md : spacing.xs,
    zIndex: 50,
  },
  dock: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgSecondary,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.xs,
    paddingVertical: 6,
    gap: 4,
    shadowColor: colors.shadowDark,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 14,
  },
  dockMobile: {
    maxWidth: layout.mobileMaxWidth,
    borderRadius: radii.card,
  },
  dockFloating: {
    maxWidth: 640,
    borderRadius: radii.navDock,
    marginBottom: spacing.xs,
  },
  tabButton: {
    flex: 1,
    minHeight: touchTargets.min + 6,
    minWidth: touchTargets.min,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  tabButtonActive: {
    backgroundColor: colors.accentGlow,
  },
  tabButtonPressed: {
    backgroundColor: colors.bgElevated,
  },
  topIndicator: {
    width: 22,
    height: 3,
    borderRadius: radii.pill,
    marginBottom: 4,
  },
  iconContainer: {
    position: 'relative',
    width: 28,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    marginTop: 2,
    letterSpacing: 0.1,
  },
  obdWarningBadge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: radii.pill,
    backgroundColor: colors.statusWarning,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notifDangerBadge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: radii.pill,
    backgroundColor: colors.statusDanger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeCountText: {
    color: colors.textOnAccent,
    fontSize: 10,
    fontWeight: typography.weights.heavy,
  },
});
