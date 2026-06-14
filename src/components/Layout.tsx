import { NavLink, Outlet } from 'react-router-dom';
import clsx from 'clsx';
import { useAuth } from '@/auth/AuthContext';
import { UserRole } from '@/types';
import { Button } from './ui';
import { LangSwitcher } from './LangSwitcher';
import { useI18n } from '@/i18n/I18nContext';

interface NavItem {
  to: string;
  labelKey: string;
  roles: UserRole[];
  icon: string;
}

const NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.MEMBER], icon: 'M3 12l9-9 9 9M5 10v10h14V10' },
  { to: '/bookings', labelKey: 'nav.bookings', roles: [UserRole.ADMIN, UserRole.MANAGER, UserRole.MEMBER], icon: 'M8 7V3m8 4V3M3 11h18M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z' },
  { to: '/locations', labelKey: 'nav.locations', roles: [UserRole.ADMIN, UserRole.MANAGER], icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m14 0h2M5 21H3m6-4h6' },
  { to: '/departments', labelKey: 'nav.departments', roles: [UserRole.ADMIN, UserRole.MANAGER], icon: 'M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m6-1.13a4 4 0 10-4-4 4 4 0 004 4z' },
  { to: '/users', labelKey: 'nav.users', roles: [UserRole.ADMIN], icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
];

export function Layout() {
  const { user, logout, hasRole } = useAuth();
  const { t } = useI18n();
  const items = NAV.filter((item) => hasRole(...item.roles));

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 flex-col border-r border-slate-200 bg-white sm:flex">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01" />
            </svg>
          </div>
          <span className="text-lg font-semibold text-slate-800">Room Booking</span>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )
              }
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5">
          <div className="sm:hidden text-base font-semibold text-brand-700">Room Booking</div>
          <div className="ml-auto flex items-center gap-4">
            <LangSwitcher />
            <div className="text-right">
              <div className="text-sm font-medium text-slate-800">{user?.name}</div>
              <div className="text-xs text-slate-500">
                {user ? t(`role.${user.role}`) : ''}
              </div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <Button variant="secondary" onClick={logout}>
              {t('auth.logout')}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
