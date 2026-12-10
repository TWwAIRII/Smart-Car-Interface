import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationTabId } from './src/api/types';
import { StatusToast } from './src/components/common/StatusToast';
import { BottomNavBar } from './src/components/layout/BottomNavBar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { useVehicle, VehicleProvider } from './src/context/VehicleContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { CamerasMapScreen } from './src/screens/CamerasMapScreen';
import { ClimateScreen } from './src/screens/ClimateScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { DiagnosticsTripsScreen } from './src/screens/DiagnosticsTripsScreen';
import { ProfileAdminScreen } from './src/screens/ProfileAdminScreen';
import { colors, spacing, typography } from './src/theme/tokens';

const MainAuthenticatedApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavigationTabId>('dashboard');
  const { unreadNotificationsCount, activeObdErrorsCount } = useVehicle();

  const renderActiveScreen = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardScreen onNavigateTab={setActiveTab} />;
      case 'climate':
        return <ClimateScreen />;
      case 'cameras':
        return <CamerasMapScreen />;
      case 'diagnostics':
        return <DiagnosticsTripsScreen />;
      case 'profile':
        return <ProfileAdminScreen />;
    }
  };

  return (
    <View style={styles.mainContainer}>
      <View style={styles.screenArea}>{renderActiveScreen()}</View>
      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadNotificationsCount={unreadNotificationsCount}
        activeObdErrorsCount={activeObdErrorsCount}
      />
    </View>
  );
};

const RootNavigator: React.FC = () => {
  const { isAuthenticated, isBootstrapping, toast, dismissToast } = useAuth();

  if (isBootstrapping) {
    return (
      <View style={styles.bootContainer}>
        <ActivityIndicator size="large" color={colors.accentPrimary} />
        <Text style={styles.bootLabel}>Inicjalizacja SmartCarInterface...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {isAuthenticated ? (
        <VehicleProvider>
          <MainAuthenticatedApp />
        </VehicleProvider>
      ) : (
        <AuthScreen />
      )}
      <StatusToast toast={toast} onDismiss={dismissToast} />
    </View>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  mainContainer: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  screenArea: {
    flex: 1,
  },
  bootContainer: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  bootLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
});
