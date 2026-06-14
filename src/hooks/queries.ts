import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type UseMutationOptions,
} from '@tanstack/react-query';
import {
  bookingsApi,
  departmentsApi,
  locationsApi,
  usersApi,
  type BookingFilters,
  type BookingInput,
  type DepartmentInput,
  type LocationInput,
  type UserInput,
} from '@/api/endpoints';
import type { LocationType, UserRole } from '@/types';

export const qk = {
  departments: (params?: { isActive?: boolean }) => ['departments', params ?? {}] as const,
  department: (id: string) => ['departments', id] as const,
  users: (params?: { departmentId?: string; role?: UserRole; isActive?: boolean }) =>
    ['users', params ?? {}] as const,
  locations: (params?: { type?: LocationType; departmentId?: string; isActive?: boolean }) =>
    ['locations', params ?? {}] as const,
  locationTree: (rootId?: string) => ['locations', 'tree', rootId ?? null] as const,
  bookings: (params?: BookingFilters) => ['bookings', params ?? {}] as const,
};

/**
 * Build the mutation `onSuccess` so the relevant query caches are always
 * invalidated (refreshing the screen) before the caller's own `onSuccess`
 * (toast, close modal) runs. Without this, a caller-supplied `onSuccess` would
 * otherwise replace the invalidation and the list would go stale.
 */
function withInvalidation<TData, TVariables>(
  qc: QueryClient,
  keys: string[][],
  opts: UseMutationOptions<TData, unknown, TVariables> | undefined,
): NonNullable<UseMutationOptions<TData, unknown, TVariables>['onSuccess']> {
  type OnSuccess = NonNullable<UseMutationOptions<TData, unknown, TVariables>['onSuccess']>;
  return (...args: Parameters<OnSuccess>) => {
    keys.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
    opts?.onSuccess?.(...args);
  };
}

/* --------------------------- Departments --------------------------- */

export function useDepartments(params?: { isActive?: boolean }, enabled = true) {
  return useQuery({
    queryKey: qk.departments(params),
    queryFn: () => departmentsApi.list(params),
    enabled,
  });
}

export function useCreateDepartment(opts?: UseMutationOptions<unknown, unknown, DepartmentInput>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: DepartmentInput) => departmentsApi.create(body),
    ...opts,
    onSuccess: withInvalidation(qc, [['departments']], opts),
  });
}

export function useUpdateDepartment(
  opts?: UseMutationOptions<unknown, unknown, { id: string; body: Partial<DepartmentInput> }>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<DepartmentInput> }) =>
      departmentsApi.update(id, body),
    ...opts,
    onSuccess: withInvalidation(qc, [['departments']], opts),
  });
}

export function useDeleteDepartment(opts?: UseMutationOptions<unknown, unknown, string>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => departmentsApi.remove(id),
    ...opts,
    // Deleting a department clears ownership on its rooms, so refresh locations too.
    onSuccess: withInvalidation(qc, [['departments'], ['locations']], opts),
  });
}

/* ------------------------------ Users ------------------------------ */

export function useUsers(params?: { departmentId?: string; role?: UserRole; isActive?: boolean }) {
  return useQuery({ queryKey: qk.users(params), queryFn: () => usersApi.list(params) });
}

export function useCreateUser(opts?: UseMutationOptions<unknown, unknown, UserInput>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UserInput) => usersApi.create(body),
    ...opts,
    onSuccess: withInvalidation(qc, [['users']], opts),
  });
}

export function useUpdateUser(
  opts?: UseMutationOptions<unknown, unknown, { id: string; body: Partial<UserInput> }>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<UserInput> }) =>
      usersApi.update(id, body),
    ...opts,
    onSuccess: withInvalidation(qc, [['users']], opts),
  });
}

export function useDeleteUser(opts?: UseMutationOptions<unknown, unknown, string>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    ...opts,
    onSuccess: withInvalidation(qc, [['users']], opts),
  });
}

/* ---------------------------- Locations ---------------------------- */

export function useLocationTree(rootId?: string) {
  return useQuery({
    queryKey: qk.locationTree(rootId),
    queryFn: () => locationsApi.tree(rootId),
  });
}

export function useLocations(params?: {
  type?: LocationType;
  departmentId?: string;
  isActive?: boolean;
}) {
  return useQuery({ queryKey: qk.locations(params), queryFn: () => locationsApi.list(params) });
}

export function useCreateLocation(opts?: UseMutationOptions<unknown, unknown, LocationInput>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: LocationInput) => locationsApi.create(body),
    ...opts,
    onSuccess: withInvalidation(qc, [['locations']], opts),
  });
}

export function useUpdateLocation(
  opts?: UseMutationOptions<unknown, unknown, { id: string; body: Partial<LocationInput> }>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<LocationInput> }) =>
      locationsApi.update(id, body),
    ...opts,
    onSuccess: withInvalidation(qc, [['locations']], opts),
  });
}

export function useDeleteLocation(opts?: UseMutationOptions<unknown, unknown, string>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => locationsApi.remove(id),
    ...opts,
    onSuccess: withInvalidation(qc, [['locations']], opts),
  });
}

/* ----------------------------- Bookings ----------------------------- */

export function useBookings(params?: BookingFilters) {
  return useQuery({ queryKey: qk.bookings(params), queryFn: () => bookingsApi.list(params) });
}

export function useCreateBooking(opts?: UseMutationOptions<unknown, unknown, BookingInput>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BookingInput) => bookingsApi.create(body),
    ...opts,
    onSuccess: withInvalidation(qc, [['bookings']], opts),
  });
}

export function useCancelBooking(opts?: UseMutationOptions<unknown, unknown, string>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingsApi.cancel(id),
    ...opts,
    onSuccess: withInvalidation(qc, [['bookings']], opts),
  });
}
