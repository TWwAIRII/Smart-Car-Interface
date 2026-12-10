import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { API_BASE_URL, ApiClientError } from '../api/client';
import { ActionButton } from '../components/common/ActionButton';
import { AppIcon } from '../components/common/AppIcon';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { colors, layout, radii, spacing, touchTargets, typography } from '../theme/tokens';

type AuthMode = 'login' | 'register';

export const AuthScreen: React.FC = () => {
  const { login, register, isSubmitting, showToast } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setInlineError(null);
  };

  const applyDemoCredentials = (demoUser: string, demoPass: string) => {
    setMode('login');
    setUsername(demoUser);
    setPassword(demoPass);
    setInlineError(null);
  };

  const handleSubmit = async () => {
    setInlineError(null);
    const trimmedUser = username.trim();
    const trimmedEmail = email.trim();

    if (trimmedUser.length < 3) {
      const msg = 'Nazwa użytkownika musi zawierać co najmniej 3 znaki.';
      setInlineError(msg);
      showToast(msg, 'warning', 'Walidacja formularza');
      return;
    }

    if (mode === 'register' && !trimmedEmail.includes('@')) {
      const msg = 'Podaj poprawny adres e-mail (np. kierowca@smartcar.local).';
      setInlineError(msg);
      showToast(msg, 'warning', 'Walidacja formularza');
      return;
    }

    if (password.length < 6) {
      const msg = 'Hasło musi zawierać minimum 6 znaków.';
      setInlineError(msg);
      showToast(msg, 'warning', 'Walidacja formularza');
      return;
    }

    try {
      if (mode === 'login') {
        await login({ username: trimmedUser, password });
      } else {
        await register({
          username: trimmedUser,
          email: trimmedEmail,
          password,
        });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setInlineError(err.message);
      } else {
        setInlineError('Wystąpił błąd podczas komunikacji z API.');
      }
    }
  };

  return (
    <View style={styles.screen}>
      {/* Subtelna poświata w górnej części ekranu */}
      <View style={styles.topGlow} pointerEvents="none" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.centerCardWrap}>
            {/* Branding i minimalistyczne logo */}
            <View style={styles.brandSection}>
              <View style={styles.logoCircle}>
                <AppIcon name="car" size={32} color={colors.accentPrimary} />
              </View>
              <StatusBadge label="CONNECTED CAR IOT" tone="accent" withDot />
              <Text style={styles.appTitle}>SmartCarInterface</Text>
              <Text style={styles.appSubtitle}>Opel Corsa B IoT • System Telemetrii i Sterowania</Text>
            </View>

            {/* Karta formularza autoryzacji */}
            <View style={styles.card}>
              {/* Przełącznik segmentowy: Logowanie / Rejestracja */}
              <View style={styles.segmentedControl}>
                <Pressable
                  onPress={() => switchMode('login')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'login' }}
                  style={[
                    styles.segmentButton,
                    mode === 'login' && styles.segmentButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      mode === 'login' && styles.segmentTextActive,
                    ]}
                  >
                    Logowanie
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => switchMode('register')}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'register' }}
                  style={[
                    styles.segmentButton,
                    mode === 'register' && styles.segmentButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      mode === 'register' && styles.segmentTextActive,
                    ]}
                  >
                    Rejestracja
                  </Text>
                </Pressable>
              </View>

              {/* Pola formularza */}
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Nazwa użytkownika</Text>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  placeholder="np. kierowca lub admin"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onFocus={() => setFocusedField('username')}
                  onBlur={() => setFocusedField(null)}
                  style={[
                    styles.input,
                    focusedField === 'username' && styles.inputFocused,
                  ]}
                />
              </View>

              {mode === 'register' ? (
                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>Adres e-mail</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="np. janek@smartcar.local"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    style={[
                      styles.input,
                      focusedField === 'email' && styles.inputFocused,
                    ]}
                  />
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Hasło dostępu</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Minimum 6 znaków"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  onSubmitEditing={() => void handleSubmit()}
                  style={[
                    styles.input,
                    focusedField === 'password' && styles.inputFocused,
                  ]}
                />
              </View>

              {inlineError ? (
                <View style={styles.errorBanner}>
                  <AppIcon name="alert" size={16} color={colors.statusDanger} />
                  <Text style={styles.errorText}>{inlineError}</Text>
                </View>
              ) : null}

              <ActionButton
                label={mode === 'login' ? 'Zaloguj do kokpitu' : 'Utwórz konto kierowcy'}
                icon={mode === 'login' ? 'unlock' : 'person'}
                onPress={() => void handleSubmit()}
                loading={isSubmitting}
                large
                style={styles.submitBtn}
              />

              {/* Pasek szybkiego wypełniania dla kont demonstracyjnych (seed z backendu) */}
              <View style={styles.demoSection}>
                <Text style={styles.demoHeading}>Szybki wybór konta startowego (Demo):</Text>
                <View style={styles.demoRow}>
                  <Pressable
                    onPress={() => applyDemoCredentials('admin', 'admin123')}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.demoChip,
                      pressed && styles.demoChipPressed,
                    ]}
                  >
                    <AppIcon name="shield" size={15} color={colors.webastoWarm} />
                    <Text style={styles.demoChipText}>Demo: Admin</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => applyDemoCredentials('kierowca', 'corsa123')}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.demoChip,
                      pressed && styles.demoChipPressed,
                    ]}
                  >
                    <AppIcon name="car" size={15} color={colors.accentPrimary} />
                    <Text style={styles.demoChipText}>Demo: Kierowca</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            <Text style={styles.endpointFooter}>
              Serwer FastAPI: {API_BASE_URL}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  topGlow: {
    position: 'absolute',
    top: -120,
    alignSelf: 'center',
    width: 460,
    height: 280,
    borderRadius: radii.pill,
    backgroundColor: colors.bgHeaderGradientTop,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxl,
  },
  centerCardWrap: {
    width: '100%',
    maxWidth: layout.mobileMaxWidth,
    alignSelf: 'center',
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    gap: spacing.xs,
  },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: radii.card,
    backgroundColor: colors.bgSecondary,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  appTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    letterSpacing: 0.3,
  },
  appSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
    gap: spacing.md,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.bgPrimary,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    minHeight: touchTargets.min,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  segmentText: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  segmentTextActive: {
    color: colors.accentSoft,
  },
  fieldGroup: {
    gap: 6,
  },
  inputLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    minHeight: touchTargets.min + 4,
    backgroundColor: colors.bgInput,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.sizes.md,
  },
  inputFocused: {
    borderColor: colors.borderAccent,
    backgroundColor: colors.bgElevated,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.statusDangerGlow,
    borderColor: colors.statusDangerBorder,
    borderWidth: 1,
    borderRadius: radii.control,
    padding: spacing.sm,
  },
  errorText: {
    flex: 1,
    color: colors.statusDanger,
    fontSize: typography.sizes.sm,
  },
  submitBtn: {
    marginTop: spacing.xxs,
  },
  demoSection: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  demoHeading: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    textAlign: 'center',
  },
  demoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  demoChip: {
    flex: 1,
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: spacing.sm,
  },
  demoChipPressed: {
    borderColor: colors.borderAccent,
    backgroundColor: colors.bgCardPressed,
  },
  demoChipText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
  },
  endpointFooter: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
