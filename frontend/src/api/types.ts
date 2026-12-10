export type UserRole = 'admin' | 'driver' | 'guest';

export type NavigationTabId =
  | 'dashboard'
  | 'climate'
  | 'cameras'
  | 'diagnostics'
  | 'profile';

// --- UŻYTKOWNICY I AUTORYZACJA ---
export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface AuthLoginResponse {
  access_token: string;
  token_type: string;
  user?: User;
}

export interface UserStatusUpdatePayload {
  is_active: boolean;
  role?: UserRole;
}

// --- POJAZDY (CRUD) ---
export interface Vehicle {
  id: number;
  vin: string;
  make: string;
  model: string;
  year: number;
  is_locked: boolean;
  fuel_tank_capacity_l: number;
  base_avg_consumption: number;
}

export interface VehicleCreatePayload {
  vin: string;
  make: string;
  model: string;
  year: number;
  is_locked?: boolean;
  fuel_tank_capacity_l: number;
  base_avg_consumption: number;
}

export type VehicleUpdatePayload = VehicleCreatePayload;

// --- TELEMETRIA ---
export interface Telemetry {
  id?: number;
  vehicle_id?: number;
  speed: number;
  fuel_level: number;
  tire_pressure_psi: number;
  estimated_range_km: number;
  current_interior_temp: number;
  current_exterior_temp: number;
  battery_voltage: number;
  engine_rpm: number;
  engine_temp?: number;
  updated_at: string;
}

// --- KLIMATYZACJA I WEBASTO ---
export interface ClimateSettings {
  vehicle_id?: number;
  target_temperature: number;
  is_active: boolean;
  webasto_active: boolean;
  fan_speed: number;
  scheduled_time: string | null;
  updated_at?: string;
}

export interface ClimateUpdatePayload {
  target_temperature: number;
  is_active: boolean;
  webasto_active: boolean;
  fan_speed: number;
  scheduled_time: string | null;
}

// --- ZAMEK CENTRALNY ---
export interface LockUpdatePayload {
  is_locked: boolean;
}

export interface LockUpdateResponse {
  vehicle_id: number;
  is_locked: boolean;
}

// --- DIAGNOSTYKA OBD-II ---
export type ObdSeverity = 'warning' | 'critical';

export interface ObdError {
  id: number;
  vehicle_id?: number;
  code: string;
  description: string;
  severity: ObdSeverity;
  is_active?: boolean;
  detected_at?: string;
}

export interface ObdErrorCreatePayload {
  code: string;
  description: string;
  severity: ObdSeverity;
}

export interface ObdClearResponse {
  vehicle_id: number;
  cleared_count: number;
}

// --- POWIADOMIENIA ---
export interface VehicleNotification {
  id: number;
  vehicle_id?: number;
  type: string;
  message: string;
  is_read: boolean;
  created_at?: string;
}

// --- LOKALIZACJA GPS I TRASY ---
export interface VehicleLocation {
  id?: number;
  vehicle_id?: number;
  latitude: number;
  longitude: number;
  recorded_at: string;
}

export interface Trip {
  id: number;
  vehicle_id: number;
  start_location: string;
  end_location: string | null;
  distance_km: number;
  avg_consumption: number;
  ecodriving_score: number;
  started_at: string;
  ended_at: string | null;
}

export interface TripStartPayload {
  start_location: string;
}

export interface TripEndPayload {
  end_location: string;
  distance_km: number;
}

// --- ZBIORCZY DASHBOARD ---
export interface CameraStreams {
  front_camera_mp4?: string;
  rear_camera_mp4?: string;
  [key: string]: string | undefined;
}

export interface VehicleDashboard {
  id: number;
  vin: string;
  make: string;
  model: string;
  year: number;
  is_locked: boolean;
  latest_telemetry: Telemetry | null;
  climate: ClimateSettings | null;
  active_obd_errors: ObdError[];
  unread_notifications: VehicleNotification[];
  latest_location: VehicleLocation | null;
  camera_streams: CameraStreams;
}

// --- KOMUNIKATY WEBSOCKET ---
export interface WsTelemetryUpdateEvent {
  event: 'TELEMETRY_UPDATE';
  vehicle_id: number;
  is_locked: boolean;
  telemetry: Telemetry;
  latitude?: number | null;
  longitude?: number | null;
  new_notifications?: Array<{
    id: number;
    type: string;
    message: string;
  }>;
}

export interface WsClimateChangeEvent {
  event: 'CLIMATE_CHANGE';
  vehicle_id: number;
  climate: ClimateSettings;
}

export interface WsLockStateChangeEvent {
  event: 'LOCK_STATE_CHANGE';
  vehicle_id: number;
  is_locked: boolean;
}

export interface WsObdErrorDetectedEvent {
  event: 'OBD_ERROR_DETECTED';
  vehicle_id: number;
  obd_error: ObdError;
}

export interface WsObdErrorsClearedEvent {
  event: 'OBD_ERRORS_CLEARED';
  vehicle_id: number;
  cleared_count: number;
}

export interface WsPongEvent {
  event: 'PONG';
  vehicle_id: number;
}

export type VehicleWsMessage =
  | WsTelemetryUpdateEvent
  | WsClimateChangeEvent
  | WsLockStateChangeEvent
  | WsObdErrorDetectedEvent
  | WsObdErrorsClearedEvent
  | WsPongEvent;

// --- FORMAT BŁĘDÓW BACKENDU ---
export interface ValidationErrorDetailItem {
  field: string;
  message: string;
  type: string;
}

export interface ApiErrorPayload {
  status_code?: number;
  error?: string;
  detail?: string | ValidationErrorDetailItem[];
  path?: string;
  timestamp?: string;
}

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
}
