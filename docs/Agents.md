# Specyfikacja UI/UX i Instrukcja Implementacji dla Agentów AI (Antigravity)

> **Projekt:** SmartCarInterface (Opel Corsa B IoT)  
> **Stack Frontend:** React Native (Expo + Expo Web), TypeScript  
> **Backend (istniejący):** FastAPI (`http://localhost:8000`), WebSockets, JWT + RBAC  
> **Styl wizualny:** Modern Dark Automotive / Deep Forest & Emerald Green (ergonomiczny interfejs ciemnozielony)

---

## 1. Cel dokumentu i rola Agenta AI

Twoim zadaniem jest zaprojektowanie i zaimplementowanie nowoczesnego, ergonomicznego interfejsu użytkownika (UI) aplikacji **SmartCarInterface** w React Native (kompatybilnego w 100% z **Expo Web** oraz urządzeniami mobilnymi).

Interfejs musi łączyć się z istniejącym backendem FastAPI, respektować role użytkowników (**RBAC**: `admin`, `driver`, `guest`), odbierać telemetrię w czasie rzeczywistym przez **WebSocket** oraz zapewniać wygodną obsługę dotykową (ergonomia samochodowa — duże strefy kliknięcia, wysoki kontrast, czytelna hierarchia).

---

## 2. System Designu (Dark Green Automotive Theme)

Wszystkie kolory, rozmiary i odstępy **MUSZĄ** pochodzić z centralnego pliku `src/theme/tokens.ts`. Zakazane jest wpisywanie surowych kolorów HEX bezpośrednio w komponentach.

### 2.1. Paleta kolorów (Ciemna zieleń / Deep Forest & Emerald)

| Token | Wartość HEX | Zastosowanie |
| :--- | :--- | :--- |
| `bgPrimary` | `#07110D` | Główne tło aplikacji (bardzo głęboka, niemal czarna zieleń) |
| `bgSecondary` | `#0D1D16` | Tło kart, paneli, dolnego paska nawigacji (`BottomNavBar`) |
| `bgElevated` | `#142A20` | Karty aktywne, modale, pola formularzy, stan hover/pressed |
| `borderSubtle` | `#1E3D2F` | Delikatne obramowania kart i separatorów (`1px`) |
| `borderAccent` | `#2E6F51` | Obramowania aktywnych elementów i pól z focusem |
| `accentPrimary` | `#10B981` | Główny akcent (Emerald) — aktywne ikony, przyciski CTA, suwaki |
| `accentGlow` | `rgba(16, 185, 129, 0.18)` | Poświata pod aktywnymi przyciskami i ikonami w dolnym menu |
| `accentSoft` | `#34D399` | Wyróżnienia liczb, wskaźniki pozytywne (np. wysoki Ecodriving) |
| `textPrimary` | `#ECFDF5` | Główny tekst i wartości liczbowe (bardzo jasna mięta/biel) |
| `textSecondary` | `#86A898` | Etykiety, opisy, jednostki (`km/h`, `RPM`, `°C`) |
| `textMuted` | `#4E6E5F` | Teksty nieaktywne, placeholdery, ikony nieaktywnych zakładek |
| `statusWarning` | `#F59E0B` | Ostrzeżenia (niskie paliwo `< 15%`, aktywne błędy OBD `warning`) |
| `statusDanger` | `#EF4444` | Błędy krytyczne, blokady bezpieczeństwa, przycisk wylogowania/usuwania |
| `statusInfo` | `#38BDF8` | Informacje o chłodzeniu, połączeniu GPS / WebSocket |
| `webastoWarm` | `#F97316` | Akcent grzania postojowego (Webasto ON) |

### 2.2. Zasady ergonomii i typografii
* **Minimalna strefa dotyku (Touch Target):** Każdy interaktywny przycisk, przełącznik i element dolnego menu musi mieć minimum `48x48 px` (dla głównych akcji sterowania pojazdem: `56px` wysokości).
* **Typografia (Tabular Nums):** Wszystkie wartości liczbowe zmieniające się na żywo (prędkość, obroty, temperatura, zasięg) muszą używać `fontVariant: ['tabular-nums']`, aby cyfry nie „skakały” poziomo przy odświeżaniu WebSocketem.
* **Zaokrąglenia (`borderRadius`):**
  * Karty główne: `20px`
  * Przyciski i pola tekstowe: `14px`
  * Dolny pasek nawigacji (pływający / dock): `24px` (lub pełna szerokość na mobile z górnym zaokrągleniem `20px`)
  * Pigułki statusu (Badges): `999px`
* **Responsywność (Web + Mobile):** Na szerokich ekranach (przeglądarka) główny kontener aplikacji powinien być wyśrodkowany z `maxWidth: 480px` (lub `960px` w układzie 2-kolumnowym dla tabletu/desktopu) przy zachowaniu dolnego panelu nawigacji przypiętego na dole ekranu.

---

## 3. Architektura Nawigacji i Dolny Panel (`BottomNavBar`)

Aplikacja dzieli się na dwa główne stany:
1. **Strefa Autoryzacji (`AuthStack`):** Ekran logowania i rejestracji (widoczny, gdy brak ważnego tokenu JWT).
2. **Strefa Główna (`MainApp`):** Stały, ergonomiczny **dolny panel nawigacji (`BottomNavBar`)** przełączający pomiędzy 5 widokami bez przeładowywania stanu WebSocket.

### Struktura 5 zakładek w `BottomNavBar`

| Kolejność | Nazwa zakładki | Ikona (Lucide / Ionicons) | Główna funkcja ekranu |
| :---: | :--- | :--- | :--- |
| **1** | **Kokpit** | `gauge` / `car-sport` | Live telemetria, wizualizacja stanu auta, szybkie akcje (Zamek, Webasto), zasięg |
| **2** | **Klimat** | `thermometer` / `flame` | Panel sterowania Webasto, temperatura zadana, biegi nawiewu (`0-4`), harmonogram |
| **3** | **Kamery** | `videocam` / `map` | Podgląd kamer pokładowych (Przód/Tył `.mp4`), aktualne GPS i historia lokalizacji |
| **4** | **Trasy i OBD** | `pulse` / `analytics` | Diagnostyka błędów OBD-II (z kasowaniem), start/stop trasy, historia z oceną Ecodriving |
| **5** | **Profil** | `person` / `shield` | Dane konta (`/auth/me`), centrum powiadomień, **Panel Admina** (tylko dla roli `admin`) |

### Wymagania dla komponentu `BottomNavBar`
* Umieszczony na stałe na dole ekranu (`position: 'absolute'` lub przypięty w głównym `Flex` layoutcie z `SafeAreaView`).
* Aktywna zakładka podświetlona kolorem `accentPrimary` (`#10B981`) z subtelnym tłem `accentGlow` i wskaźnikiem (kropka lub pasek) nad/pod ikoną.
* Jeśli istnieją nieprzeczytane powiadomienia (`unread_notifications_count > 0`), na ikonie **Profil** wyświetla się czerwona kropka z liczbą.
* Jeśli istnieją aktywne błędy silnika (`active_obd_errors.length > 0`), na ikonie **Trasy i OBD** wyświetla się pomarańczowy wskaźnik ostrzegawczy.

---

## 4. Szczegółowa specyfikacja ekranów i komponentów

### 4.1. Ekran Logowania i Rejestracji (`AuthScreen`)
* Ciemnozielone tło z subtelnym gradientem u góry i minimalistycznym logo **SmartCarInterface** (podpis: *Opel Corsa B IoT*).
* Przełącznik segmentowy (Segmented Control): **Logowanie** / **Rejestracja**.
* Pola: `username`, `password` (przy rejestracji dodatkowo `email`).
* Przyciski szybkiego wypełnienia dla celów demo (opcjonalnie mały pasek pod formularzem: *Demo: Admin* / *Demo: Kierowca*).
* Obsługa błędów z backendu: wyświetlanie pola `detail` z odpowiedzi JSON (`401`, `403`, `409`, `422`) w czytelnym banerze `StatusToast`.

### 4.2. Ekran 1: Kokpit (`DashboardScreen`)
Główny ekran po zalogowaniu. Zasilany na żywo przez WebSocket (`ws://localhost:8000/api/vehicles/ws/1?token=...`) z początkowym pobraniem `GET /api/vehicles/1/dashboard`.
* **Nagłówek (`VehicleHeader`):** Nazwa auta (`Opel Corsa B`), status połączenia na żywo (zielona pulsująca kropka *LIVE* lub *OFFLINE*), ikona kłódki ze statusem zamka.
* **Karta Główna — Status i Zasięg (`HeroTelemetryCard`):**
  * Duży odczyt prędkości (`km/h`) i obrotów (`RPM`) w układzie cyfrowych zegarów lub minimalistycznych pasków postępu.
  * Pasek poziomu paliwa (`fuel_level` %) + dynamicznie obliczony zasięg (`estimated_range_km` km). Jeśli paliwo `< 15%`, pasek zmienia kolor na `statusWarning`.
* **Pasek Szybkich Akcji (`QuickActionsRow`):**
  * 2 duże, ergonomiczne kafelki (`height: 72px`):
    1. **Zamek centralny:** Pokazuje stan *Zamknięty / Otwarty*. Kliknięcie wywołuje `POST /api/vehicles/1/lock` z `{"is_locked": !current}`.
    2. **Webasto:** Pokazuje stan *Włączone / Wyłączone*. Kliknięcie szybko przełącza ogrzewanie (`PUT /api/vehicles/1/climate`).
  * **Reguła RBAC:** Jeśli użytkownik ma rolę `guest`, przyciski są wyszarzone (`disabled`) z ikoną kłódki i podpisem *Tryb podglądu*.
* **Siatka Parametrów (`TelemetryGrid` — 2 kolumny):**
  * 4 kompaktowe komponenty `TelemetryCard`:
    * Temperatura kabiny (`interior_temp` °C) vs zewnętrzna (`exterior_temp` °C)
    * Temperatura silnika (`engine_temp` °C)
    * Napięcie akumulatora (`battery_voltage` V — alert `< 11.8 V`)
    * Aktywne alerty / błędy OBD (skrót klikalny przenoszący do odpowiedniej zakładki)

### 4.3. Ekran 2: Klimatyzacja i Webasto (`ClimateScreen`)
* **Główny przełącznik Webasto (`WebastoToggleCard`):**
  * Duży przełącznik zmieniający akcent karty z `accentPrimary` na `webastoWarm` (`#F97316`), gdy ogrzewanie postojowe pracuje.
  * Wyświetla aktualną temperaturę wewnątrz vs temperaturę zadaną.
* **Kontroler Temperatury (`TemperatureDial`):**
  * Duże przyciski `−` i `+` (krok `0.5°C`, zakres `16.0°C – 28.0°C`) z wyraźnym odczytem pośrodku.
* **Selektor Nawiewu (`FanSpeedSelector`):**
  * 5 ergonomicznych przycisków poziomych: `0 (OFF)`, `1`, `2`, `3`, `4`.
* **Harmonogram (`ScheduleCard`):**
  * Pole wyboru godziny startu (`scheduled_time`, np. `07:30`).
* **Obsługa reguł bezpieczeństwa backendu:**
  * Przycisk *Zapisz ustawienia* (`PUT /api/vehicles/1/climate`). Jeśli backend zwróci `400 Bad Request` (np. za mało paliwa `< 10%` lub słaby akumulator `< 11.5 V`), wyświetlić wyraźny alert z komunikatem z `detail`.

### 4.4. Ekran 3: Kamery i Mapa (`CamerasMapScreen`)
* **Przełącznik Kamer (`CameraSwitcher`):**
  * Zakładki: **Kamera przednia** / **Kamera cofania**.
* **Odtwarzacz Wideo (`CameraPlayer`):**
  * Odtwarza zapętlony strumień MP4 z `http://localhost:8000/media/front_camera.mp4` lub `rear_camera.mp4` (użyć `<video autoPlay loop muted playsInline>` dla Expo Web oraz `expo-av` / `expo-video` dla mobile).
  * Nakładka HUD w narożniku wideo: napis `REC ● FRONT CAM` + aktualna prędkość z WebSocketu.
* **Karta Lokalizacji GPS (`LocationCard`):**
  * Wyświetla aktualne współrzędne (`latitude`, `longitude`) oraz listę ostatnich punktów z `GET /api/vehicles/1/locations`.

### 4.5. Ekran 4: Diagnostyka OBD-II i Trasy (`DiagnosticsTripsScreen`)
Podzielony na dwie czytelne sekcje (lub górne zakładki wewnętrzne: **Diagnostyka OBD** | **Dziennik Tras**):
* **Sekcja OBD-II:**
  * Lista aktywnych błędów z `GET /api/vehicles/1/obd` (każdy element jako `ObdErrorCard`: kod np. `P0170`, opis, badge `warning` / `critical`, data).
  * Przycisk **Skasuj błędy (`DELETE /api/vehicles/1/obd`)**:
    * Jeśli aktualna prędkość pojazdu `speed > 0`, przycisk pokazuje ostrzeżenie *Zatrzymaj pojazd, aby skasować błędy* (a w razie wymuszenia obsługuje `400 Bad Request` z backendu).
* **Sekcja Tras i Ecodrivingu:**
  * Karta aktywnej trasy: przycisk **Rozpocznij trasę** (`POST /trips/start`) lub **Zakończ trasę** (`POST /trips/{id}/end` z polem dystansu i miejsca docelowego).
  * Lista zakończonych tras (`GET /trips`) z komponentem `EcodrivingBadge` (kolorowanie punktacji `0–100`: zielony `>= 80`, żółty `50–79`, czerwony `< 50`) oraz średnim spalaniem.

### 4.6. Ekran 5: Profil, Powiadomienia i Panel Admina (`ProfileAdminScreen`)
* **Karta Użytkownika (`UserProfileCard`):** Dane z `GET /api/auth/me` (`username`, `email`, kolorowy badge roli: `ADMIN`, `DRIVER`, `GUEST`) oraz przycisk **Wyloguj**.
* **Centrum Powiadomień (`NotificationsList`):**
  * Lista z `GET /api/vehicles/1/notifications`.
  * Akcje przy każdym elemencie: *Oznacz jako przeczytane* (`PATCH .../read`) oraz *Usuń* (`DELETE .../{id}`).
* **Panel Administratora (`AdminSection` — renderowany WYŁĄCZNIE gdy `user.role === 'admin'`):**
  * Lista użytkowników (`GET /api/admin/users`) z możliwością przełączania statusu `is_active` i roli (`PATCH /api/admin/users/{id}/status`) oraz usuwania konta (`DELETE /api/admin/users/{id}`).
  * Sekcja zarządzania flotą (`GET /api/vehicles`, przycisk *Dodaj pojazd* -> modal `POST /api/vehicles`).

---

## 5. Architektura plików i komponentów (Folder Structure)

Agent AI powinien utrzymywać czystą, modularną strukturę w katalogu `src/`:

```text
src/
├── theme/
│   └── tokens.ts              # Paleta Dark Green, spacing, radii, typography
├── api/
│   ├── client.ts              # Konfiguracja fetch/axios, baseURL, doklejanie Bearer JWT
│   ├── endpoints.ts           # Typowane funkcje dla wszystkich endpointów REST
│   └── types.ts               # Interfejsy TypeScript (Vehicle, Telemetry, User, Trip, ObdError...)
├── context/
│   ├── AuthContext.tsx        # Stan tokenu JWT, usera, login/register/logout, auto-odczyt /auth/me
│   └── VehicleContext.tsx     # Stan pojazdu, WebSocket (useVehicleWebSocket), odświeżanie
├── components/
│   ├── layout/
│   │   ├── ScreenWrapper.tsx  # Tło bgPrimary, SafeArea, maxWidth na Web
│   │   └── BottomNavBar.tsx   # Dolny panel z 5 zakładkami i badge'ami
│   ├── common/
│   │   ├── TelemetryCard.tsx  # Kafelek z ikoną, etykietą i wartością liczbową
│   │   ├── ActionButton.tsx   # Ergonomiczny przycisk (primary, danger, outline, loading)
│   │   ├── StatusBadge.tsx    # Pigułka statusu (LIVE, LOCKED, ADMIN, Ecodriving)
│   │   ├── RoleGuard.tsx      # Wrapper ukrywający/blokujący elementy wg roli RBAC
│   │   └── StatusToast.tsx    # Pływające powiadomienie o sukcesie lub błędzie API
│   ├── dashboard/
│   │   ├── HeroTelemetryCard.tsx
│   │   └── QuickActionsRow.tsx
│   ├── climate/
│   │   ├── TemperatureDial.tsx
│   │   └── FanSpeedSelector.tsx
│   └── media/
│       └── CameraPlayer.tsx
└── screens/
    ├── AuthScreen.tsx
    ├── DashboardScreen.tsx
    ├── ClimateScreen.tsx
    ├── CamerasMapScreen.tsx
    ├── DiagnosticsTripsScreen.tsx
    └── ProfileAdminScreen.tsx
```

---

## 6. Zasady techniczne dla Agentów AI (Kluczowe wymagania)

1. **Kompatybilność z Expo Web:** Unikaj bibliotek natywnych, które psują kompilację w przeglądarce (`npx expo start --web`). Do zapisu tokenu JWT użyj bezpiecznego wrappera (np. `localStorage` na Webie i `AsyncStorage` na mobile).
2. **Obsługa błędów API:** Backend zwraca ujednolicony format błędów:
   ```json
   {
     "status_code": 400,
     "error": "Bad Request",
     "detail": "Komunikat po polsku..."
   }
   ```
   Zawsze parsuj pole `detail` i pokazuj je użytkownikowi w `StatusToast`. Przy kodzie `401 Unauthorized` automatycznie wyloguj użytkownika i przenieś na `AuthScreen`.
3. **WebSocket z Auto-Reconnect:** Hook `useVehicleWebSocket` musi łączyć się z `ws://localhost:8000/api/vehicles/ws/1?token=${token}`. W przypadku zerwania połączenia powinien ponawiać próbę co 3 sekundy i ustawiać wskaźnik w nagłówku na `OFFLINE`.
4. **Brak danych zaślepkowych (Mocków):** Wszystkie ekrany muszą korzystać z prawdziwych danych z backendu (`http://localhost:8000`). Użyj czytelnych stanów ładowania (`ActivityIndicator` w kolorze `accentPrimary`) oraz pustych stanów (*Brak aktywnych błędów OBD-II — silnik pracuje prawidłowo*).

---

## 7. Plan wdrożenia krok po kroku (Checklist dla Agenta)

Wykonuj zadania w poniższej kolejności, weryfikując poprawność kompilacji po każdym etapie:

- [ ] **Etap 1: Fundamenty** — Utwórz `src/theme/tokens.ts`, typy w `src/api/types.ts` oraz klienta HTTP w `src/api/client.ts` z obsługą JWT i globalnych błędów.
- [ ] **Etap 2: Autoryzacja** — Zbuduj `AuthContext.tsx` oraz `AuthScreen.tsx` (Logowanie + Rejestracja).
- [ ] **Etap 3: Szkielet i Dolna Nawigacja** — Zbuduj `ScreenWrapper.tsx`, `BottomNavBar.tsx` oraz `VehicleContext.tsx` (REST `/dashboard` + WebSocket live).
- [ ] **Etap 4: Kokpit i Klimatyzacja** — Zaimplementuj `DashboardScreen.tsx` (z szybkimi akcjami i regułami RBAC) oraz `ClimateScreen.tsx` (Webasto, temperatura, nawiew).
- [ ] **Etap 5: Kamery, OBD i Trasy** — Zaimplementuj `CamerasMapScreen.tsx` (odtwarzacz `.mp4` + GPS) oraz `DiagnosticsTripsScreen.tsx` (OBD-II + trasy z Ecodrivingiem).
- [ ] **Etap 6: Profil i Panel Admina** — Zaimplementuj `ProfileAdminScreen.tsx` z powiadomieniami oraz sekcją administracyjną widoczną tylko dla roli `admin`.