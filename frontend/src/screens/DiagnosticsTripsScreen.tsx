import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ApiClientError } from '../api/client';
import { vehiclesApi } from '../api/endpoints';
import { ObdError, ObdSeverity, Trip } from '../api/types';
import { ActionButton } from '../components/common/ActionButton';
import { AppIcon } from '../components/common/AppIcon';
import { RoleGuard } from '../components/common/RoleGuard';
import { getEcodrivingTone, StatusBadge } from '../components/common/StatusBadge';
import { ScreenWrapper } from '../components/layout/ScreenWrapper';
import { useAuth } from '../context/AuthContext';
import { useVehicle } from '../context/VehicleContext';
import { colors, radii, spacing, touchTargets, typography } from '../theme/tokens';

type SectionTab = 'obd' | 'trips';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const DiagnosticsTripsScreen: React.FC = () => {
  const { user, showToast } = useAuth();
  const { vehicleId, dashboard, syncObdErrors } = useVehicle();

  const [section, setSection] = useState<SectionTab>('obd');

  // Stan OBD-II
  const [obdErrors, setObdErrors] = useState<ObdError[]>(
    dashboard?.active_obd_errors ?? []
  );
  const [isLoadingObd, setIsLoadingObd] = useState<boolean>(true);
  const [isClearingObd, setIsClearingObd] = useState<boolean>(false);
  const [showAddObdForm, setShowAddObdForm] = useState<boolean>(false);
  const [newObdCode, setNewObdCode] = useState<string>('P0170');
  const [newObdDesc, setNewObdDesc] = useState<string>(
    'Nieprawidłowy skład mieszanki paliwowo-powietrznej (Bank 1)'
  );
  const [newObdSeverity, setNewObdSeverity] = useState<ObdSeverity>('warning');
  const [isReportingObd, setIsReportingObd] = useState<boolean>(false);

  // Stan Tras i Ecodrivingu
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoadingTrips, setIsLoadingTrips] = useState<boolean>(true);
  const [startLocationInput, setStartLocationInput] = useState<string>(
    'Kraków, Politechnika'
  );
  const [endLocationInput, setEndLocationInput] = useState<string>('Wieliczka, Rynek');
  const [distanceInput, setDistanceInput] = useState<string>('14.5');
  const [isTripMutating, setIsTripMutating] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadAll = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoadingObd(true);
        setIsLoadingTrips(true);
      }
      try {
        const [fetchedObd, fetchedTrips] = await Promise.all([
          vehiclesApi.getObdErrors(vehicleId, true),
          vehiclesApi.getTrips(vehicleId),
        ]);
        setObdErrors(fetchedObd);
        syncObdErrors(fetchedObd);
        setTrips(fetchedTrips);
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Nie udało się pobrać danych diagnostycznych OBD-II i tras.';
        showToast(msg, 'error', 'Błąd diagnostyki');
      } finally {
        setIsLoadingObd(false);
        setIsLoadingTrips(false);
        setIsRefreshing(false);
      }
    },
    [vehicleId, syncObdErrors, showToast]
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  // Synchronizuj z WebSocketem, gdy symulator wyśle OBD_ERROR_DETECTED / OBD_ERRORS_CLEARED
  useEffect(() => {
    if (dashboard?.active_obd_errors) {
      setObdErrors(dashboard.active_obd_errors);
    }
  }, [dashboard?.active_obd_errors]);

  const currentSpeed = Number(dashboard?.latest_telemetry?.speed ?? 0);
  const isMoving = currentSpeed > 0;
  const isGuest = user?.role === 'guest';

  const handleClearObd = async () => {
    setIsClearingObd(true);
    try {
      const res = await vehiclesApi.clearObdErrors(vehicleId);
      setObdErrors([]);
      syncObdErrors([]);
      showToast(
        `Wykasowano kody błędów ze sterownika ECU (liczba: ${res.cleared_count}).`,
        'success',
        'Sterownik OBD-II'
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się wykasować kodów błędów OBD-II.';
      showToast(msg, 'error', 'Blokada kasowania OBD-II');
    } finally {
      setIsClearingObd(false);
    }
  };

  const handleReportObd = async () => {
    const code = newObdCode.trim().toUpperCase();
    const desc = newObdDesc.trim();
    if (code.length < 3 || desc.length < 3) {
      showToast('Podaj kod DTC (np. P0170) oraz opis usterki.', 'warning');
      return;
    }
    setIsReportingObd(true);
    try {
      await vehiclesApi.reportObdError(vehicleId, {
        code,
        description: desc,
        severity: newObdSeverity,
      });
      const updated = await vehiclesApi.getObdErrors(vehicleId, true);
      setObdErrors(updated);
      syncObdErrors(updated);
      setShowAddObdForm(false);
      showToast(`Zarejestrowano kod usterki ${code}.`, 'warning', 'Nowy błąd OBD-II');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się zgłosić kodu błędu OBD-II.';
      showToast(msg, 'error');
    } finally {
      setIsReportingObd(false);
    }
  };

  const activeTrip = trips.find((t) => t.ended_at === null) ?? null;
  const completedTrips = trips.filter((t) => t.ended_at !== null);

  const handleStartTrip = async () => {
    const loc = startLocationInput.trim();
    if (loc.length < 2) {
      showToast('Podaj miejsce rozpoczęcia trasy.', 'warning');
      return;
    }
    setIsTripMutating(true);
    try {
      const created = await vehiclesApi.startTrip(vehicleId, { start_location: loc });
      setTrips((prev) => [created, ...prev]);
      showToast(`Rozpoczęto rejestrację trasy z: ${created.start_location}.`, 'success');
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Nie udało się rozpocząć trasy.';
      showToast(msg, 'error');
    } finally {
      setIsTripMutating(false);
    }
  };

  const handleEndTrip = async (tripId: number) => {
    const endLoc = endLocationInput.trim();
    const dist = Number(distanceInput.replace(',', '.'));
    if (endLoc.length < 2) {
      showToast('Podaj miejsce docelowe trasy.', 'warning');
      return;
    }
    if (!Number.isFinite(dist) || dist <= 0.1) {
      showToast('Dystans trasy musi być większy niż 0.1 km.', 'warning');
      return;
    }
    setIsTripMutating(true);
    try {
      const finished = await vehiclesApi.endTrip(vehicleId, tripId, {
        end_location: endLoc,
        distance_km: dist,
      });
      setTrips((prev) => prev.map((t) => (t.id === finished.id ? finished : t)));
      showToast(
        `Trasa zakończona! Wynik Ecodriving: ${finished.ecodriving_score}/100 pkt (${Number(
          finished.avg_consumption
        ).toFixed(1)} L/100km).`,
        'success',
        'Podsumowanie Ecodriving'
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Nie udało się zakończyć trasy.';
      showToast(msg, 'error');
    } finally {
      setIsTripMutating(false);
    }
  };

  const handleDeleteTrip = async (tripId: number) => {
    try {
      await vehiclesApi.deleteTrip(vehicleId, tripId);
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
      showToast('Usunięto wpis z dziennika tras.', 'info');
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Nie udało się usunąć trasy.';
      showToast(msg, 'error');
    }
  };

  return (
    <ScreenWrapper
      refreshing={isRefreshing}
      onRefresh={() => void loadAll(true)}
      wideOnDesktop={false}
    >
      {/* Nagłówek */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.heading}>Diagnostyka OBD-II i Trasy</Text>
          <Text style={styles.subheading}>
            Pamięć usterek ECU silnika oraz dziennik Ecodrivingu
          </Text>
        </View>
        {obdErrors.length > 0 ? (
          <StatusBadge
            label={`${obdErrors.length} DTC`}
            tone="warning"
            withDot
            tabular
          />
        ) : (
          <StatusBadge label="ECU OK" tone="accent" withDot />
        )}
      </View>

      {/* Wewnętrzne zakładki: Diagnostyka OBD | Dziennik Tras */}
      <View style={styles.segmentedTabs}>
        <Pressable
          onPress={() => setSection('obd')}
          accessibilityRole="tab"
          accessibilityState={{ selected: section === 'obd' }}
          style={[styles.tabBtn, section === 'obd' && styles.tabBtnActive]}
        >
          <AppIcon
            name="pulse"
            size={18}
            color={section === 'obd' ? colors.accentPrimary : colors.textMuted}
          />
          <Text style={[styles.tabText, section === 'obd' && styles.tabTextActive]}>
            Diagnostyka OBD ({obdErrors.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSection('trips')}
          accessibilityRole="tab"
          accessibilityState={{ selected: section === 'trips' }}
          style={[styles.tabBtn, section === 'trips' && styles.tabBtnActive]}
        >
          <AppIcon
            name="route"
            size={18}
            color={section === 'trips' ? colors.accentPrimary : colors.textMuted}
          />
          <Text style={[styles.tabText, section === 'trips' && styles.tabTextActive]}>
            Dziennik Tras ({trips.length})
          </Text>
        </Pressable>
      </View>

      {section === 'obd' ? (
        <View style={styles.sectionStack}>
          {/* Ostrzeżenie o jeździe przy kasowaniu błędów OBD */}
          {isMoving ? (
            <View style={styles.movingWarningCard}>
              <AppIcon name="alert" size={20} color={colors.statusWarning} />
              <View style={styles.movingWarningCol}>
                <Text style={styles.movingWarningTitle}>
                  Zatrzymaj pojazd, aby skasować błędy
                </Text>
                <Text style={[styles.movingWarningDesc, typography.tabularNums]}>
                  Aktualna prędkość: {Math.round(currentSpeed)} km/h. Sterownik ECU blokuje
                  kasowanie pamięci DTC w ruchu (HTTP 400).
                </Text>
              </View>
            </View>
          ) : null}

          {/* Lista aktywnych błędów OBD-II */}
          {isLoadingObd ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator size="large" color={colors.accentPrimary} />
              <Text style={styles.emptySubtitle}>Odczyt kodów DTC ze sterownika...</Text>
            </View>
          ) : obdErrors.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.okCircle}>
                <AppIcon name="check" size={28} color={colors.accentPrimary} />
              </View>
              <Text style={styles.emptyTitle}>
                Brak aktywnych błędów OBD-II — silnik pracuje prawidłowo
              </Text>
              <Text style={styles.emptySubtitle}>
                Wszystkie parametry mieszanki, zapłonu i czujników mieszczą się w normie.
              </Text>
            </View>
          ) : (
            <View style={styles.listStack}>
              {obdErrors.map((err) => {
                const isCritical = err.severity === 'critical';
                return (
                  <View
                    key={err.id}
                    style={[
                      styles.obdErrorCard,
                      {
                        borderColor: isCritical
                          ? colors.statusDangerBorder
                          : colors.statusWarningBorder,
                      },
                    ]}
                  >
                    <View style={styles.obdTopRow}>
                      <View style={styles.codeWrap}>
                        <AppIcon
                          name="alert"
                          size={18}
                          color={
                            isCritical ? colors.statusDanger : colors.statusWarning
                          }
                        />
                        <Text style={[styles.obdCode, typography.tabularNums]}>
                          {err.code}
                        </Text>
                      </View>
                      <StatusBadge
                        label={isCritical ? 'CRITICAL' : 'WARNING'}
                        tone={isCritical ? 'danger' : 'warning'}
                      />
                    </View>

                    <Text style={styles.obdDescription}>{err.description}</Text>

                    <Text style={[styles.obdDate, typography.tabularNums]}>
                      Wykryto: {formatDateTime(err.detected_at)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Akcje sterowania OBD-II (chronione przez RoleGuard dla roli Guest) */}
          <RoleGuard
            userRole={user?.role}
            allowedRoles={['admin', 'driver']}
            mode="preview"
          >
            <View style={styles.actionsGroup}>
              <ActionButton
                label={
                  isMoving
                    ? 'Zatrzymaj pojazd, aby skasować błędy'
                    : 'Skasuj aktywne błędy OBD-II'
                }
                icon="trash"
                variant={isMoving ? 'outline' : 'danger'}
                loading={isClearingObd}
                disabled={isGuest || obdErrors.length === 0}
                large
                onPress={() => void handleClearObd()}
              />

              <Pressable
                onPress={() => setShowAddObdForm((prev) => !prev)}
                disabled={isGuest}
                accessibilityRole="button"
                style={styles.toggleSimulatorBtn}
              >
                <Text style={styles.toggleSimulatorText}>
                  {showAddObdForm
                    ? 'Ukryj formularz testowego błędu DTC'
                    : '+ Zgłoś testowy kod błędu OBD-II (POST /obd)'}
                </Text>
              </Pressable>

              {showAddObdForm ? (
                <View style={styles.formCard}>
                  <Text style={styles.formTitle}>Symulacja usterki OBD-II</Text>
                  <View style={styles.rowInputs}>
                    <TextInput
                      value={newObdCode}
                      onChangeText={setNewObdCode}
                      placeholder="Kod (np. P0170)"
                      placeholderTextColor={colors.textMuted}
                      autoCapitalize="characters"
                      style={[styles.input, styles.codeInput]}
                    />
                    <View style={styles.severitySwitch}>
                      <Pressable
                        onPress={() => setNewObdSeverity('warning')}
                        style={[
                          styles.sevBtn,
                          newObdSeverity === 'warning' && styles.sevBtnWarnActive,
                        ]}
                      >
                        <Text style={styles.sevBtnText}>Warning</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setNewObdSeverity('critical')}
                        style={[
                          styles.sevBtn,
                          newObdSeverity === 'critical' && styles.sevBtnCritActive,
                        ]}
                      >
                        <Text style={styles.sevBtnText}>Critical</Text>
                      </Pressable>
                    </View>
                  </View>

                  <TextInput
                    value={newObdDesc}
                    onChangeText={setNewObdDesc}
                    placeholder="Opis diagnostyczny usterki"
                    placeholderTextColor={colors.textMuted}
                    style={styles.input}
                  />

                  <ActionButton
                    label="Zarejestruj kod błędu w ECU"
                    icon="pulse"
                    variant="outline"
                    loading={isReportingObd}
                    onPress={() => void handleReportObd()}
                  />
                </View>
              ) : null}
            </View>
          </RoleGuard>
        </View>
      ) : (
        /* Sekcja Tras i Ecodrivingu */
        <View style={styles.sectionStack}>
          <RoleGuard
            userRole={user?.role}
            allowedRoles={['admin', 'driver']}
            mode="preview"
          >
            {activeTrip ? (
              <View style={[styles.formCard, styles.activeTripCard]}>
                <View style={styles.activeTripHeader}>
                  <StatusBadge label="TRASA W TOKU" tone="accent" withDot />
                  <Text style={[styles.tripStartMeta, typography.tabularNums]}>
                    Start: {formatDateTime(activeTrip.started_at)}
                  </Text>
                </View>

                <Text style={styles.activeTripOrigin}>
                  Punkt początkowy: {activeTrip.start_location}
                </Text>

                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>Miejsce docelowe</Text>
                  <TextInput
                    value={endLocationInput}
                    onChangeText={setEndLocationInput}
                    placeholder="np. Wieliczka, Rynek"
                    placeholderTextColor={colors.textMuted}
                    editable={!isGuest}
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>Przejechany dystans (km)</Text>
                  <TextInput
                    value={distanceInput}
                    onChangeText={setDistanceInput}
                    placeholder="np. 14.5"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    editable={!isGuest}
                    style={[styles.input, typography.tabularNums]}
                  />
                </View>

                <ActionButton
                  label="Zakończ trasę i wylicz Ecodriving"
                  icon="check"
                  variant="primary"
                  loading={isTripMutating}
                  disabled={isGuest}
                  large
                  onPress={() => void handleEndTrip(activeTrip.id)}
                />
              </View>
            ) : (
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>Nowa trasa pomiarowa</Text>
                <View style={styles.fieldCol}>
                  <Text style={styles.fieldLabel}>Lokalizacja początkowa</Text>
                  <TextInput
                    value={startLocationInput}
                    onChangeText={setStartLocationInput}
                    placeholder="np. Kraków, Politechnika"
                    placeholderTextColor={colors.textMuted}
                    editable={!isGuest}
                    style={styles.input}
                  />
                </View>
                <ActionButton
                  label="Rozpocznij trasę"
                  icon="route"
                  variant="primary"
                  loading={isTripMutating}
                  disabled={isGuest}
                  large
                  onPress={() => void handleStartTrip()}
                />
              </View>
            )}
          </RoleGuard>

          {/* Lista zakończonych tras z oceną Ecodriving */}
          <Text style={styles.subSectionHeading}>
            Zakończone trasy ({completedTrips.length})
          </Text>

          {isLoadingTrips ? (
            <View style={styles.emptyCard}>
              <ActivityIndicator size="large" color={colors.accentPrimary} />
            </View>
          ) : completedTrips.length === 0 ? (
            <View style={styles.emptyCard}>
              <AppIcon name="leaf" size={28} color={colors.accentPrimary} />
              <Text style={styles.emptyTitle}>Brak zakończonych tras</Text>
              <Text style={styles.emptySubtitle}>
                Rozpocznij i zakończ pierwszą trasę, aby wyliczyć punktację Ecodrivingu (0–100).
              </Text>
            </View>
          ) : (
            <View style={styles.listStack}>
              {completedTrips.map((trip) => {
                const score = Number(trip.ecodriving_score ?? 0);
                const tone = getEcodrivingTone(score);

                return (
                  <View key={trip.id} style={styles.tripCard}>
                    <View style={styles.tripTopRow}>
                      <View style={styles.tripRouteCol}>
                        <Text style={styles.tripRouteText}>
                          {trip.start_location} → {trip.end_location || 'Cel'}
                        </Text>
                        <Text style={[styles.tripDates, typography.tabularNums]}>
                          {formatDateTime(trip.started_at)} – {formatDateTime(trip.ended_at)}
                        </Text>
                      </View>

                      <StatusBadge
                        label={`ECO ${score}/100`}
                        tone={tone}
                        tabular
                      />
                    </View>

                    <View style={styles.tripMetricsRow}>
                      <View style={styles.tripStat}>
                        <Text style={styles.tripStatLabel}>DYSTANS</Text>
                        <Text style={[styles.tripStatValue, typography.tabularNums]}>
                          {Number(trip.distance_km).toFixed(1)} km
                        </Text>
                      </View>

                      <View style={styles.tripStat}>
                        <Text style={styles.tripStatLabel}>ŚR. SPALANIE</Text>
                        <Text style={[styles.tripStatValue, typography.tabularNums]}>
                          {Number(trip.avg_consumption).toFixed(2)} L/100km
                        </Text>
                      </View>

                      {!isGuest ? (
                        <Pressable
                          onPress={() => void handleDeleteTrip(trip.id)}
                          accessibilityRole="button"
                          accessibilityLabel="Usuń trasę"
                          style={styles.deleteIconBtn}
                        >
                          <AppIcon name="trash" size={17} color={colors.statusDanger} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heading: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
  },
  subheading: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  segmentedTabs: {
    flexDirection: 'row',
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 5,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: touchTargets.min,
    borderRadius: radii.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  tabBtnActive: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  tabTextActive: {
    color: colors.accentSoft,
  },
  sectionStack: {
    gap: spacing.md,
  },
  movingWarningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.statusWarningGlow,
    borderColor: colors.statusWarningBorder,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  movingWarningCol: {
    flex: 1,
    gap: 2,
  },
  movingWarningTitle: {
    color: colors.statusWarning,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  movingWarningDesc: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xs,
    lineHeight: 17,
  },
  emptyCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  okCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.accentGlow,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    textAlign: 'center',
    lineHeight: 18,
  },
  listStack: {
    gap: spacing.sm,
  },
  obdErrorCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },
  obdTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  obdCode: {
    color: colors.textPrimary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.6,
  },
  obdDescription: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },
  obdDate: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
  },
  actionsGroup: {
    gap: spacing.sm,
  },
  toggleSimulatorBtn: {
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgSecondary,
  },
  toggleSimulatorText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  formCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  activeTripCard: {
    borderColor: colors.borderAccent,
    backgroundColor: colors.bgElevated,
  },
  activeTripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tripStartMeta: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
  },
  activeTripOrigin: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  formTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  fieldCol: {
    gap: 4,
  },
  fieldLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    minHeight: touchTargets.min,
    backgroundColor: colors.bgInput,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
  },
  codeInput: {
    flex: 1,
    fontWeight: typography.weights.bold,
  },
  severitySwitch: {
    flexDirection: 'row',
    gap: 6,
  },
  sevBtn: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sevBtnWarnActive: {
    borderColor: colors.statusWarning,
    backgroundColor: colors.statusWarningGlow,
  },
  sevBtnCritActive: {
    borderColor: colors.statusDanger,
    backgroundColor: colors.statusDangerGlow,
  },
  sevBtnText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  subSectionHeading: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.xs,
  },
  tripCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: spacing.sm,
  },
  tripTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  tripRouteCol: {
    flex: 1,
    gap: 2,
  },
  tripRouteText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  tripDates: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
  },
  tripMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  tripStat: {
    flex: 1,
    gap: 2,
  },
  tripStatLabel: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  tripStatValue: {
    color: colors.accentSoft,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.heavy,
  },
  deleteIconBtn: {
    minWidth: touchTargets.min,
    minHeight: touchTargets.min,
    borderRadius: radii.control,
    backgroundColor: colors.statusDangerGlow,
    borderWidth: 1,
    borderColor: colors.statusDangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
