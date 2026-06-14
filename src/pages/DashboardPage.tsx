import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { useBookings, useDepartments, useLocations } from '@/hooks/queries';
import { BookingStatus, LocationType, UserRole } from '@/types';
import { Badge } from '@/components/ui';
import { LoadingState, PageHeader } from '@/components/states';
import { formatDateTime } from '@/lib/format';
import { useI18n } from '@/i18n/I18nContext';

export function DashboardPage() {
  const { t } = useI18n();
  const { user, hasRole } = useAuth();
  const isManager = hasRole(UserRole.ADMIN, UserRole.MANAGER);

  const recent = useBookings({ status: BookingStatus.CONFIRMED, page: 1, limit: 5 });
  const departments = useDepartments({ isActive: true }, isManager);
  const rooms = useLocations({ type: LocationType.ROOM });

  return (
    <>
      <PageHeader
        title={t('dashboard.greeting', { name: user?.name ?? '' })}
        subtitle={t('dashboard.subtitle')}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={t('dashboard.statUpcoming')}
          value={recent.data?.total ?? (recent.isLoading ? '…' : 0)}
          tone="brand"
          to="/bookings"
        />
        {isManager && (
          <>
            <StatCard
              label={t('dashboard.statRooms')}
              value={rooms.data?.length ?? (rooms.isLoading ? '…' : 0)}
              tone="emerald"
              to="/locations"
            />
            <StatCard
              label={t('dashboard.statDepartments')}
              value={departments.data?.length ?? (departments.isLoading ? '…' : 0)}
              tone="amber"
              to="/departments"
            />
          </>
        )}
      </div>

      <div className="mt-6 card">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-semibold text-slate-800">{t('dashboard.recentTitle')}</h2>
          <Link to="/bookings" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            {t('dashboard.viewAll')}
          </Link>
        </div>
        {recent.isLoading ? (
          <LoadingState />
        ) : !recent.data || recent.data.data.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            {t('dashboard.noBookings')}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.data.data.map((b) => (
              <li key={b.id} className="flex items-center justify-between px-5 py-3.5">
                <div>
                  <div className="font-medium text-slate-800">{b.title}</div>
                  <div className="text-xs text-slate-500">
                    {b.room?.name ?? t('booking.colRoom')} ·{' '}
                    {t('dashboard.people', { count: b.attendeesCount })}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-600">{formatDateTime(b.startTime)}</div>
                  <Badge tone="green">{t('booking.confirmed')}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

const tones: Record<string, string> = {
  brand: 'from-brand-500 to-brand-700',
  emerald: 'from-emerald-500 to-emerald-700',
  amber: 'from-amber-500 to-amber-600',
};

function StatCard({
  label,
  value,
  tone,
  to,
}: {
  label: string;
  value: ReactNode;
  tone: keyof typeof tones | string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className={`block rounded-xl bg-gradient-to-br ${tones[tone] ?? tones.brand} p-5 text-white shadow-sm transition hover:shadow-md`}
    >
      <div className="text-sm font-medium text-white/80">{label}</div>
      <div className="mt-2 text-3xl font-semibold">{value}</div>
    </Link>
  );
}
