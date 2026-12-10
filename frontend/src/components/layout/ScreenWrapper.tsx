import React from 'react';
import {
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { colors, layout, spacing } from '../../theme/tokens';

interface ScreenWrapperProps {
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  wideOnDesktop?: boolean;
}

export const ScreenWrapper: React.FC<ScreenWrapperProps> = ({
  children,
  refreshing = false,
  onRefresh,
  wideOnDesktop = true,
}) => {
  const { width } = useWindowDimensions();
  const isDesktop = wideOnDesktop && width >= layout.desktopBreakpoint;
  const containerMaxWidth = isDesktop ? layout.desktopMaxWidth : layout.mobileMaxWidth;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accentPrimary}
              colors={[colors.accentPrimary]}
            />
          ) : undefined
        }
      >
        <View style={[styles.centeredColumn, { maxWidth: containerMaxWidth }]}>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollView: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: layout.bottomNavReserve,
  },
  centeredColumn: {
    width: '100%',
    alignSelf: 'center',
    gap: spacing.md,
  },
});
