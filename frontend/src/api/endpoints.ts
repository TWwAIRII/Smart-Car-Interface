import { apiRequest } from './client';
import {
  AuthLoginResponse,
  ClimateSettings,
  ClimateUpdatePayload,
  LockUpdateResponse,
  LoginPayload,
  ObdClearResponse,
  ObdError,
  ObdErrorCreatePayload,
  RegisterPayload,
  Trip,
  TripEndPayload,
  TripStartPayload,
  User,
  UserStatusUpdatePayload,
  Vehicle,
  VehicleCreatePayload,
  VehicleDashboard,
  VehicleLocation,
  VehicleNotification,
  VehicleUpdatePayload,
} from './types';

export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<AuthLoginResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
      suppressUnauthorizedLogout: true,
    }),

  register: (payload: RegisterPayload) =>
    apiRequest<User>('/api/auth/register', {
      method: 'POST',
      body: payload,
      skipAuth: true,
      suppressUnauthorizedLogout: true,
    }),

  getMe: () => apiRequest<User>('/api/auth/me'),
};

export const vehiclesApi = {
  listVehicles: () => apiRequest<Vehicle[]>('/api/vehicles'),

  getVehicle: (vehicleId: number) => apiRequest<Vehicle>(`/api/vehicles/${vehicleId}`),

  createVehicle: (payload: VehicleCreatePayload) =>
    apiRequest<Vehicle>('/api/vehicles', {
      method: 'POST',
      body: payload,
    }),

  updateVehicle: (vehicleId: number, payload: VehicleUpdatePayload) =>
    apiRequest<Vehicle>(`/api/vehicles/${vehicleId}`, {
      method: 'PUT',
      body: payload,
    }),

  deleteVehicle: (vehicleId: number) =>
    apiRequest<void>(`/api/vehicles/${vehicleId}`, {
      method: 'DELETE',
    }),

  getDashboard: (vehicleId: number) =>
    apiRequest<VehicleDashboard>(`/api/vehicles/${vehicleId}/dashboard`),

  setLock: (vehicleId: number, isLocked: boolean) =>
    apiRequest<LockUpdateResponse>(`/api/vehicles/${vehicleId}/lock`, {
      method: 'POST',
      body: { is_locked: isLocked },
    }),

  updateClimate: (vehicleId: number, payload: ClimateUpdatePayload) =>
    apiRequest<ClimateSettings>(`/api/vehicles/${vehicleId}/climate`, {
      method: 'PUT',
      body: payload,
    }),

  getObdErrors: (vehicleId: number, activeOnly = true) =>
    apiRequest<ObdError[]>(`/api/vehicles/${vehicleId}/obd?active_only=${activeOnly}`),

  reportObdError: (vehicleId: number, payload: ObdErrorCreatePayload) =>
    apiRequest<ObdError>(`/api/vehicles/${vehicleId}/obd`, {
      method: 'POST',
      body: payload,
    }),

  clearObdErrors: (vehicleId: number) =>
    apiRequest<ObdClearResponse>(`/api/vehicles/${vehicleId}/obd`, {
      method: 'DELETE',
    }),

  getNotifications: (vehicleId: number) =>
    apiRequest<VehicleNotification[]>(`/api/vehicles/${vehicleId}/notifications`),

  markNotificationRead: (vehicleId: number, notificationId: number) =>
    apiRequest<VehicleNotification>(
      `/api/vehicles/${vehicleId}/notifications/${notificationId}/read`,
      { method: 'PATCH' }
    ),

  deleteNotification: (vehicleId: number, notificationId: number) =>
    apiRequest<void>(`/api/vehicles/${vehicleId}/notifications/${notificationId}`, {
      method: 'DELETE',
    }),

  getLocations: (vehicleId: number, limit = 25) =>
    apiRequest<VehicleLocation[]>(`/api/vehicles/${vehicleId}/locations?limit=${limit}`),

  getTrips: (vehicleId: number) => apiRequest<Trip[]>(`/api/vehicles/${vehicleId}/trips`),

  startTrip: (vehicleId: number, payload: TripStartPayload) =>
    apiRequest<Trip>(`/api/vehicles/${vehicleId}/trips/start`, {
      method: 'POST',
      body: payload,
    }),

  endTrip: (vehicleId: number, tripId: number, payload: TripEndPayload) =>
    apiRequest<Trip>(`/api/vehicles/${vehicleId}/trips/${tripId}/end`, {
      method: 'POST',
      body: payload,
    }),

  deleteTrip: (vehicleId: number, tripId: number) =>
    apiRequest<void>(`/api/vehicles/${vehicleId}/trips/${tripId}`, {
      method: 'DELETE',
    }),
};

export const adminApi = {
  listUsers: () => apiRequest<User[]>('/api/admin/users'),

  updateUserStatus: (userId: number, payload: UserStatusUpdatePayload) =>
    apiRequest<User>(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: payload,
    }),

  deleteUser: (userId: number) =>
    apiRequest<void>(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    }),
};
