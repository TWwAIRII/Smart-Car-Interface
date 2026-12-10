import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ApiClientError } from '../api/client';
import { adminApi, vehiclesApi } from '../api/endpoints';
import { User, UserRole, Vehicle, VehicleNotification } from '../api/types';
import { ActionButton } from '../components/common/ActionButton';
import { AppIcon } from '../components/common/AppIcon';
import { RoleGuard } from '../components/common/RoleGuard';
import { getRoleTone, StatusBadge } from '../components/common/StatusBadge';
import { ScreenWrapper } from '../components/layout/ScreenWrapper';
import { useAuth } from '../context/AuthContext';
import { useVehicle } from '../context/VehicleContext';
import { colors, layout, radii, spacing, touchTargets, typography } from '../theme/tokens';

const ROLES: UserRole[] = ['admin', 'driver', 'guest'];

function formatDate(iso?: string): string {
  if (!iso) return '--';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ProfileAdminScreen: React.FC = () => {
  const { user, logout, showToast } = useAuth();
  const {
    vehicleId,
    vehicles,
    selectVehicle,
    refreshFleet,
    syncUnreadNotifications,
  } = useVehicle();

  const isAdmin = user?.role === 'admin';
  const isGuest = user?.role === 'guest';

  // Stan powiadomień
  const [notifications, setNotifications] = useState<VehicleNotification[]>([]);
  const [isLoadingNotifs, setIsLoadingNotifs] = useState<boolean>(true);

  // Stan Panelu Admina (użytkownicy i modal dodawania/edycji pojazdu)
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Modal CRUD pojazdu
  const [vehicleModalOpen, setVehicleModalOpen] = useState<boolean>(false);
  const [editingVehicleId, setEditingVehicleId] = useState<number | null>(null);
  const [formMake, setFormMake] = useState<string>('Opel');
  const [formModel, setFormModel] = useState<string>('Corsa B GSi 1.6 16V');
  const [formYear, setFormYear] = useState<string>('1998');
  const [formVin, setFormVin] = useState<string>('W0L000073W4999999');
  const [formTank, setFormTank] = useState<string>('46.0');
  const [formConsumption, setFormConsumption] = useState<string>('7.2');
  const [isSavingVehicle, setIsSavingVehicle] = useState<boolean>(false);

  const loadData = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoadingNotifs(true);
        if (isAdmin) setIsLoadingUsers(true);
      }

      try {
        const notifsPromise = vehiclesApi.getNotifications(vehicleId);
        if (isAdmin) {
          const [fetchedNotifs, fetchedUsers] = await Promise.all([
            notifsPromise,
            adminApi.listUsers(),
            refreshFleet(),
          ]);
          setNotifications(fetchedNotifs);
          syncUnreadNotifications(fetchedNotifs);
          setAllUsers(fetchedUsers);
        } else {
          const fetchedNotifs = await notifsPromise;
          setNotifications(fetchedNotifs);
          syncUnreadNotifications(fetchedNotifs);
        }
      } catch (err) {
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Nie udało się załadować powiadomień lub danych konta.';
        showToast(msg, 'error', 'Błąd synchronizacji');
      } finally {
        setIsLoadingNotifs(false);
        setIsLoadingUsers(false);
        setIsRefreshing(false);
      }
    },
    [vehicleId, isAdmin, refreshFleet, syncUnreadNotifications, showToast]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // --- AKCJE POWIADOMIEŃ ---
  const handleMarkRead = async (notifId: number) => {
    try {
      const updated = await vehiclesApi.markNotificationRead(vehicleId, notifId);
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === updated.id ? updated : n));
        syncUnreadNotifications(next);
        return next;
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się oznaczyć powiadomienia jako przeczytane.';
      showToast(msg, 'error');
    }
  };

  const handleDeleteNotification = async (notifId: number) => {
    try {
      await vehiclesApi.deleteNotification(vehicleId, notifId);
      setNotifications((prev) => {
        const next = prev.filter((n) => n.id !== notifId);
        syncUnreadNotifications(next);
        return next;
      });
      showToast('Usunięto powiadomienie.', 'info');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się usunąć powiadomienia.';
      showToast(msg, 'error');
    }
  };

  // --- AKCJE ADMINISTRATORA (UŻYTKOWNICY) ---
  const handleUpdateUser = async (
    targetUser: User,
    nextActive: boolean,
    nextRole: UserRole
  ) => {
    try {
      const updated = await adminApi.updateUserStatus(targetUser.id, {
        is_active: nextActive,
        role: nextRole,
      });
      setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast(
        `Zaktualizowano użytkownika ${updated.username} (rola: ${updated.role.toUpperCase()}, aktywny: ${
          updated.is_active ? 'TAK' : 'NIE'
        }).`,
        'success',
        'Panel Administratora'
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się zaktualizować konta użytkownika.';
      showToast(msg, 'error');
    }
  };

  const handleDeleteUser = async (targetUser: User) => {
    try {
      await adminApi.deleteUser(targetUser.id);
      setAllUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
      showToast(`Usunięto konto użytkownika ${targetUser.username}.`, 'info');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się usunąć użytkownika.';
      showToast(msg, 'error');
    }
  };

  // --- AKCJE ADMINISTRATORA (FLOTA POJAZDÓW CRUD) ---
  const openAddVehicleModal = () => {
    setEditingVehicleId(null);
    setFormMake('Opel');
    setFormModel('Corsa B GSi 1.6');
    setFormYear('1998');
    setFormVin(`W0L000073W${Math.floor(1000000 + Math.random() * 8999999)}`);
    setFormTank('46.0');
    setFormConsumption('7.0');
    setVehicleModalOpen(true);
  };

  const openEditVehicleModal = (v: Vehicle) => {
    setEditingVehicleId(v.id);
    setFormMake(v.make);
    setFormModel(v.model);
    setFormYear(String(v.year));
    setFormVin(v.vin);
    setFormTank(String(v.fuel_tank_capacity_l));
    setFormConsumption(String(v.base_avg_consumption));
    setVehicleModalOpen(true);
  };

  const handleSaveVehicle = async () => {
    const yearNum = Number(formYear);
    const tankNum = Number(formTank.replace(',', '.'));
    const consNum = Number(formConsumption.replace(',', '.'));

    if (!formMake.trim() || !formModel.trim() || formVin.trim().length < 5) {
      showToast('Uzupełnij markę, model oraz numer VIN (5–17 znaków).', 'warning');
      return;
    }
    if (!Number.isFinite(yearNum) || yearNum < 1950 || yearNum > 2100) {
      showToast('Podaj prawidłowy rok produkcji (1950–2100).', 'warning');
      return;
    }

    setIsSavingVehicle(true);
    try {
      const payload = {
        make: formMake.trim(),
        model: formModel.trim(),
        year: yearNum,
        vin: formVin.trim().toUpperCase(),
        is_locked: true,
        fuel_tank_capacity_l: Number.isFinite(tankNum) && tankNum > 0 ? tankNum : 46.0,
        base_avg_consumption: Number.isFinite(consNum) && consNum > 0.5 ? consNum : 6.4,
      };

      if (editingVehicleId !== null) {
        await vehiclesApi.updateVehicle(editingVehicleId, payload);
        showToast('Zaktualizowano parametry pojazdu we flocie.', 'success');
      } else {
        await vehiclesApi.createVehicle(payload);
        showToast('Dodano nowy pojazd do floty SmartCarInterface.', 'success');
      }
      await refreshFleet();
      setVehicleModalOpen(false);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Operacja zapisu pojazdu nie powiodła się.';
      showToast(msg, 'error', 'Błąd floty');
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const handleDeleteVehicle = async (target: Vehicle) => {
    try {
      await vehiclesApi.deleteVehicle(target.id);
      const updatedFleet = await refreshFleet();
      if (target.id === vehicleId && updatedFleet.length > 0) {
        await selectVehicle(updatedFleet[0].id);
      }
      showToast(`Usunięto pojazd ${target.make} ${target.model}.`, 'info');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Nie udało się usunąć pojazdu.';
      showToast(msg, 'error');
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <ScreenWrapper
      refreshing={isRefreshing}
      onRefresh={() => void loadData(true)}
      wideOnDesktop={false}
    >
      {/* 1. Karta Użytkownika (UserProfileCard) */}
      <View style={styles.profileCard}>
        <View style={styles.profileTopRow}>
          <View style={styles.avatarCircle}>
            <AppIcon
              name={isAdmin ? 'shield' : 'person'}
              size={28}
              color={isAdmin ? colors.webastoWarm : colors.accentPrimary}
            />
          </View>

          <View style={styles.userInfoCol}>
            <View style={styles.usernameRow}>
              <Text style={styles.usernameText}>{user?.username ?? 'Użytkownik'}</Text>
              <StatusBadge
                label={(user?.role ?? 'guest').toUpperCase()}
                tone={getRoleTone(user?.role ?? 'guest')}
              />
            </View>
            <Text style={styles.emailText}>{user?.email ?? '--'}</Text>
            {user?.created_at ? (
              <Text style={styles.metaText}>
                Konto aktywne od: {formatDate(user.created_at)}
              </Text>
            ) : null}
          </View>
        </View>

        <ActionButton
          label="Wyloguj z systemu"
          icon="logout"
          variant="danger"
          onPress={() => void logout('Wylogowano z aplikacji SmartCarInterface.')}
        />
      </View>

      {/* 2. Centrum Powiadomień (NotificationsList) */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <AppIcon name="bell" size={19} color={colors.accentPrimary} />
            <Text style={styles.sectionTitle}>Centrum Powiadomień</Text>
          </View>
          <StatusBadge
            label={unreadCount > 0 ? `${unreadCount} NOWE` : 'WSZYSTKIE PRZECZYTANE'}
            tone={unreadCount > 0 ? 'danger' : 'muted'}
            tabular
          />
        </View>

        {isLoadingNotifs ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="small" color={colors.accentPrimary} />
          </View>
        ) : notifications.length === 0 ? (
          <Text style={styles.emptyText}>
            Brak powiadomień systemowych dla aktualnie wybranego pojazdu.
          </Text>
        ) : (
          <View style={styles.itemsStack}>
            {notifications.map((notif) => (
              <View
                key={notif.id}
                style={[
                  styles.notifItem,
                  !notif.is_read && styles.notifItemUnread,
                ]}
              >
                <View style={styles.notifTopRow}>
                  <StatusBadge
                    label={notif.type}
                    tone={notif.is_read ? 'muted' : 'accent'}
                    withDot={!notif.is_read}
                  />
                  <Text style={[styles.notifDate, typography.tabularNums]}>
                    {formatDate(notif.created_at)}
                  </Text>
                </View>

                <Text style={styles.notifMessage}>{notif.message}</Text>

                {!isGuest ? (
                  <View style={styles.notifActionsRow}>
                    {!notif.is_read ? (
                      <Pressable
                        onPress={() => void handleMarkRead(notif.id)}
                        accessibilityRole="button"
                        style={styles.smallActionBtn}
                      >
                        <AppIcon name="check" size={15} color={colors.accentSoft} />
                        <Text style={styles.smallActionText}>
                          Oznacz jako przeczytane
                        </Text>
                      </Pressable>
                    ) : null}

                    <Pressable
                      onPress={() => void handleDeleteNotification(notif.id)}
                      accessibilityRole="button"
                      style={[styles.smallActionBtn, styles.smallDangerBtn]}
                    >
                      <AppIcon name="trash" size={15} color={colors.statusDanger} />
                      <Text style={styles.smallDangerText}>Usuń</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </View>

      {/* 3. Panel Administratora — renderowany WYŁĄCZNIE dla roli admin */}
      <RoleGuard userRole={user?.role} allowedRoles={['admin']} mode="hide">
        <View style={styles.adminContainer}>
          <View style={styles.adminBanner}>
            <AppIcon name="shield" size={20} color={colors.webastoWarm} />
            <Text style={styles.adminBannerTitle}>
              Panel Administratora Systemu (RBAC: ADMIN)
            </Text>
          </View>

          {/* 3A. Zarządzanie Użytkownikami */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleWrap}>
                <AppIcon name="person" size={19} color={colors.webastoWarm} />
                <Text style={styles.sectionTitle}>
                  Użytkownicy ({allUsers.length})
                </Text>
              </View>
            </View>

            {isLoadingUsers ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="small" color={colors.accentPrimary} />
              </View>
            ) : (
              <View style={styles.itemsStack}>
                {allUsers.map((u) => {
                  const isSelf = u.id === user?.id;
                  return (
                    <View key={u.id} style={styles.adminUserCard}>
                      <View style={styles.userCardTop}>
                        <View style={styles.userMetaCol}>
                          <Text style={styles.adminUsername}>
                            #{u.id} {u.username} {isSelf ? '(Ty)' : ''}
                          </Text>
                          <Text style={styles.adminUserEmail}>{u.email}</Text>
                        </View>
                        <StatusBadge
                          label={u.is_active ? 'AKTYWNY' : 'ZABLOKOWANY'}
                          tone={u.is_active ? 'accent' : 'danger'}
                        />
                      </View>

                      {/* Zmiana roli RBAC */}
                      <View style={styles.roleChipsRow}>
                        {ROLES.map((r) => {
                          const selected = u.role === r;
                          return (
                            <Pressable
                              key={r}
                              onPress={() => {
                                if (!selected) {
                                  void handleUpdateUser(u, u.is_active, r);
                                }
                              }}
                              accessibilityRole="button"
                              style={[
                                styles.roleChip,
                                selected && styles.roleChipActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.roleChipText,
                                  selected && styles.roleChipTextActive,
                                ]}
                              >
                                {r.toUpperCase()}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      <View style={styles.adminUserActions}>
                        <Pressable
                          onPress={() =>
                            void handleUpdateUser(
                              u,
                              !u.is_active,
                              u.role as UserRole
                            )
                          }
                          disabled={isSelf}
                          accessibilityRole="button"
                          style={[
                            styles.smallActionBtn,
                            isSelf && styles.disabledBtn,
                          ]}
                        >
                          <Text style={styles.smallActionText}>
                            {u.is_active ? 'Zablokuj konto' : 'Odblokuj konto'}
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => void handleDeleteUser(u)}
                          disabled={isSelf}
                          accessibilityRole="button"
                          style={[
                            styles.smallActionBtn,
                            styles.smallDangerBtn,
                            isSelf && styles.disabledBtn,
                          ]}
                        >
                          <AppIcon name="trash" size={14} color={colors.statusDanger} />
                          <Text style={styles.smallDangerText}>Usuń konto</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* 3B. Zarządzanie Flotą Pojazdów (CRUD) */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleWrap}>
                <AppIcon name="car" size={19} color={colors.accentPrimary} />
                <Text style={styles.sectionTitle}>
                  Flota Pojazdów ({vehicles.length})
                </Text>
              </View>

              <Pressable
                onPress={openAddVehicleModal}
                accessibilityRole="button"
                style={styles.addFleetBtn}
              >
                <AppIcon name="plus" size={16} color={colors.textOnAccent} />
                <Text style={styles.addFleetBtnText}>Dodaj pojazd</Text>
              </Pressable>
            </View>

            <View style={styles.itemsStack}>
              {vehicles.map((v) => {
                const isSelected = v.id === vehicleId;
                return (
                  <View
                    key={v.id}
                    style={[
                      styles.fleetItemCard,
                      isSelected && styles.fleetItemCardActive,
                    ]}
                  >
                    <View style={styles.userCardTop}>
                      <View style={styles.userMetaCol}>
                        <Text style={styles.adminUsername}>
                          #{v.id} {v.make} {v.model} ({v.year})
                        </Text>
                        <Text style={[styles.adminUserEmail, typography.tabularNums]}>
                          VIN: {v.vin} • Bak: {Number(v.fuel_tank_capacity_l).toFixed(0)}L •
                          Spalanie bazowe: {Number(v.base_avg_consumption).toFixed(1)}L/100km
                        </Text>
                      </View>
                      {isSelected ? (
                        <StatusBadge label="AKTYWNY" tone="accent" withDot />
                      ) : null}
                    </View>

                    <View style={styles.adminUserActions}>
                      {!isSelected ? (
                        <Pressable
                          onPress={() => void selectVehicle(v.id)}
                          accessibilityRole="button"
                          style={styles.smallActionBtn}
                        >
                          <Text style={styles.smallActionText}>Przełącz kokpit</Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => openEditVehicleModal(v)}
                        accessibilityRole="button"
                        style={styles.smallActionBtn}
                      >
                        <Text style={styles.smallActionText}>Edytuj</Text>
                      </Pressable>

                      {vehicles.length > 1 ? (
                        <Pressable
                          onPress={() => void handleDeleteVehicle(v)}
                          accessibilityRole="button"
                          style={[styles.smallActionBtn, styles.smallDangerBtn]}
                        >
                          <AppIcon name="trash" size={14} color={colors.statusDanger} />
                          <Text style={styles.smallDangerText}>Usuń</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </RoleGuard>

      {/* Modal Dodawania / Edycji Pojazdu */}
      <Modal
        visible={vehicleModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setVehicleModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingVehicleId !== null
                ? `Edycja pojazdu #${editingVehicleId}`
                : 'Dodaj nowy pojazd do floty'}
            </Text>

            <View style={styles.modalGridRow}>
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Marka</Text>
                <TextInput
                  value={formMake}
                  onChangeText={setFormMake}
                  placeholder="Opel"
                  placeholderTextColor={colors.textMuted}
                  style={styles.modalInput}
                />
              </View>
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Rocznik</Text>
                <TextInput
                  value={formYear}
                  onChangeText={setFormYear}
                  keyboardType="number-pad"
                  placeholder="1998"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.modalInput, typography.tabularNums]}
                />
              </View>
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Model i wersja silnikowa</Text>
              <TextInput
                value={formModel}
                onChangeText={setFormModel}
                placeholder="Corsa B 1.4i 16V"
                placeholderTextColor={colors.textMuted}
                style={styles.modalInput}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.modalLabel}>Numer nadwozia VIN (5–17 znaków)</Text>
              <TextInput
                value={formVin}
                onChangeText={setFormVin}
                autoCapitalize="characters"
                maxLength={17}
                placeholder="W0L000073W4999999"
                placeholderTextColor={colors.textMuted}
                style={[styles.modalInput, typography.tabularNums]}
              />
            </View>

            <View style={styles.modalGridRow}>
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Pojemność baku (L)</Text>
                <TextInput
                  value={formTank}
                  onChangeText={setFormTank}
                  keyboardType="decimal-pad"
                  style={[styles.modalInput, typography.tabularNums]}
                />
              </View>
              <View style={styles.modalField}>
                <Text style={styles.modalLabel}>Spalanie (L/100km)</Text>
                <TextInput
                  value={formConsumption}
                  onChangeText={setFormConsumption}
                  keyboardType="decimal-pad"
                  style={[styles.modalInput, typography.tabularNums]}
                />
              </View>
            </View>

            <View style={styles.modalButtonsRow}>
              <ActionButton
                label="Anuluj"
                variant="ghost"
                onPress={() => setVehicleModalOpen(false)}
                style={styles.flexBtn}
              />
              <ActionButton
                label={editingVehicleId !== null ? 'Zapisz zmiany' : 'Utwórz pojazd'}
                icon="check"
                loading={isSavingVehicle}
                onPress={() => void handleSaveVehicle()}
                style={styles.flexBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  profileCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: radii.card,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfoCol: {
    flex: 1,
    gap: 4,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  usernameText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
  },
  emailText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },
  metaText: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
  },
  sectionCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  sectionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  loaderBox: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
  },
  itemsStack: {
    gap: spacing.sm,
  },
  notifItem: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: spacing.xs,
  },
  notifItemUnread: {
    borderColor: colors.borderAccent,
    backgroundColor: colors.bgElevated,
  },
  notifTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  notifDate: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
  },
  notifMessage: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },
  notifActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: 4,
  },
  smallActionBtn: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    backgroundColor: colors.bgSecondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  smallActionText: {
    color: colors.accentSoft,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  smallDangerBtn: {
    borderColor: colors.statusDangerBorder,
    backgroundColor: colors.statusDangerGlow,
  },
  smallDangerText: {
    color: colors.statusDanger,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  disabledBtn: {
    opacity: 0.35,
  },
  adminContainer: {
    gap: spacing.md,
  },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.webastoWarmGlow,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.webastoWarmBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  adminBannerTitle: {
    color: colors.webastoWarm,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  adminUserCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: spacing.sm,
  },
  userCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  userMetaCol: {
    flex: 1,
    gap: 2,
  },
  adminUsername: {
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
  },
  adminUserEmail: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
  },
  roleChipsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  roleChip: {
    flex: 1,
    minHeight: touchTargets.min,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleChipActive: {
    borderColor: colors.accentPrimary,
    backgroundColor: colors.accentGlow,
  },
  roleChipText: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  roleChipTextActive: {
    color: colors.accentSoft,
  },
  adminUserActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  addFleetBtn: {
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    borderRadius: radii.control,
    backgroundColor: colors.accentPrimary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addFleetBtnText: {
    color: colors.textOnAccent,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  fleetItemCard: {
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: spacing.sm,
  },
  fleetItemCardActive: {
    borderColor: colors.borderAccent,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlayBackdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: layout.mobileMaxWidth,
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
  },
  modalGridRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalField: {
    flex: 1,
    gap: 4,
  },
  modalLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    textTransform: 'uppercase',
  },
  modalInput: {
    minHeight: touchTargets.min,
    backgroundColor: colors.bgInput,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  flexBtn: {
    flex: 1,
  },
});
