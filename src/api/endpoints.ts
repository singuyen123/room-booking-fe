import { api } from './client';
import type {
  Booking,
  BookingStatus,
  Department,
  Location,
  LocationType,
  LoginResult,
  PaginatedResult,
  User,
  UserRole,
  WeekDay,
} from '@/types';

// All routes are URI-versioned under /v1 by the NestJS backend.
const V = '/v1';

/* ----------------------------- Auth ----------------------------- */

export const authApi = {
  login: (body: { email: string; password: string }) =>
    api.post<LoginResult>(`${V}/auth/login`, body).then((r) => r.data),
};

/* -------------------------- Departments -------------------------- */

export interface DepartmentInput {
  name: string;
  description?: string | null;
  isActive?: boolean;
}

export const departmentsApi = {
  list: (params?: { isActive?: boolean }) =>
    api.get<Department[]>(`${V}/departments`, { params }).then((r) => r.data),
  get: (id: string) => api.get<Department>(`${V}/departments/${id}`).then((r) => r.data),
  create: (body: DepartmentInput) =>
    api.post<Department>(`${V}/departments`, body).then((r) => r.data),
  update: (id: string, body: Partial<DepartmentInput>) =>
    api.patch<Department>(`${V}/departments/${id}`, body).then((r) => r.data),
  remove: (id: string) =>
    api.delete<{ id: string }>(`${V}/departments/${id}`).then((r) => r.data),
};

/* ----------------------------- Users ----------------------------- */

export interface UserInput {
  name: string;
  email: string;
  phone?: string | null;
  password?: string;
  departmentId?: string | null;
  role?: UserRole;
  isActive?: boolean;
}

export const usersApi = {
  list: (params?: { departmentId?: string; role?: UserRole; isActive?: boolean }) =>
    api.get<User[]>(`${V}/users`, { params }).then((r) => r.data),
  get: (id: string) => api.get<User>(`${V}/users/${id}`).then((r) => r.data),
  create: (body: UserInput) => api.post<User>(`${V}/users`, body).then((r) => r.data),
  update: (id: string, body: Partial<UserInput>) =>
    api.patch<User>(`${V}/users/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete<{ id: string }>(`${V}/users/${id}`).then((r) => r.data),
};

/* --------------------------- Locations --------------------------- */

export interface LocationInput {
  name: string;
  type: LocationType;
  parentId?: string | null;
  description?: string | null;
  capacity?: number | null;
  openTime?: string | null;
  closeTime?: string | null;
  openDays?: WeekDay[] | null;
  departmentId?: string | null;
  isActive?: boolean;
}

export interface RemoveLocationResult {
  id: string;
  removedDescendants: number;
}

export const locationsApi = {
  tree: (rootId?: string) =>
    api
      .get<Location[]>(`${V}/locations/tree`, { params: rootId ? { rootId } : undefined })
      .then((r) => r.data),
  list: (params?: { type?: LocationType; departmentId?: string; isActive?: boolean }) =>
    api.get<Location[]>(`${V}/locations`, { params }).then((r) => r.data),
  get: (id: string) => api.get<Location>(`${V}/locations/${id}`).then((r) => r.data),
  create: (body: LocationInput) =>
    api.post<Location>(`${V}/locations`, body).then((r) => r.data),
  update: (id: string, body: Partial<LocationInput>) =>
    api.patch<Location>(`${V}/locations/${id}`, body).then((r) => r.data),
  remove: (id: string) =>
    api.delete<RemoveLocationResult>(`${V}/locations/${id}`).then((r) => r.data),
};

/* ---------------------------- Bookings ---------------------------- */

export interface BookingInput {
  roomId: string;
  title: string;
  organizer: string;
  attendeesCount: number;
  invitees?: string[];
  startTime: string;
  endTime: string;
  notes?: string | null;
}

export interface BookingFilters {
  roomId?: string;
  status?: BookingStatus;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export const bookingsApi = {
  list: (params?: BookingFilters) =>
    api.get<PaginatedResult<Booking>>(`${V}/bookings`, { params }).then((r) => r.data),
  get: (id: string) => api.get<Booking>(`${V}/bookings/${id}`).then((r) => r.data),
  create: (body: BookingInput) => api.post<Booking>(`${V}/bookings`, body).then((r) => r.data),
  cancel: (id: string) => api.patch<Booking>(`${V}/bookings/${id}/cancel`).then((r) => r.data),
};
