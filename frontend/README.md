# SmartCarInterface UI — Frontend (Expo + Expo Web)

Nowoczesny, ergonomiczny interfejs użytkownika systemu **SmartCarInterface (Opel Corsa B IoT)** w stylistyce **Dark Green Automotive (Deep Forest & Emerald)**, zrealizowany zgodnie ze specyfikacją `docs/Agents.md`.

## Architektura katalogu `src/`

* `src/theme/tokens.ts` — Centralny zestaw tokenów kolorystycznych, typografii (`tabular-nums`), zaokrągleń i stref dotykowych (`>= 48px`).
* `src/api/` — Typowany klient HTTP (`fetch`), bezpieczny magazyn tokenu JWT (`localStorage` / fallback mobilny), obsługa błędów FastAPI (`detail`) oraz auto-wylogowanie dla `401 Unauthorized`.
* `src/context/` — `AuthContext` (logowanie, rejestracja, sesja `/api/auth/me`, powiadomienia `StatusToast`) oraz `VehicleContext` (`useVehicleWebSocket` z auto-reconnect co 3 sekundy).
* `src/components/` — Modularne komponenty wspólne, dolny panel `BottomNavBar`, zegary kokpitu, kontrolery klimatu i odtwarzacz MP4 z nakładką HUD.
* `src/screens/` — 6 ekranów aplikacji (`AuthScreen`, `DashboardScreen`, `ClimateScreen`, `CamerasMapScreen`, `DiagnosticsTripsScreen`, `ProfileAdminScreen`).

## Uruchomienie

1. Upewnij się, że backend FastAPI działa pod adresem `http://localhost:8000` (lub ustaw zmienną `EXPO_PUBLIC_API_URL`).
2. Przejdź do katalogu `frontend/` i uruchom serwer Expo Web:

```bash
cd frontend
npx expo start --web
```

3. Weryfikacja typów TypeScript:

```bash
cd frontend
npx tsc --noEmit
```
