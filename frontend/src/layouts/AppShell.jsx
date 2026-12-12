import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Code2,
  Store,
  CreditCard,
  Wallet,
  BookOpen,
  Moon,
  Sun,
  LogOut,
  Menu,
  X,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useThemeStore } from '../stores/themeStore';
import BrandLogo from '../components/BrandLogo';
import { getRoleLabel } from '../lib/roles';

const links = [
  {
    to: '/admin',
    label: 'Administração',
    icon: LayoutDashboard,
    roles: ['superadmin', 'admin'],
  },
  {
    to: '/developers',
    label: 'Desenvolvedores',
    icon: Code2,
    roles: ['superadmin', 'admin', 'developer'],
  },
  {
    to: '/comerciante',
    label: 'Comerciante',
    icon: Store,
    roles: ['superadmin', 'admin', 'merchant'],
  },
  {
    to: '/assinatura',
    label: 'Planos',
    icon: Wallet,
    roles: ['superadmin', 'admin', 'developer', 'merchant'],
  },
  {
    to: '/perfil',
    label: 'Perfil',
    icon: UserRound,
    roles: ['superadmin', 'admin', 'developer', 'merchant'],
  },
  {
    to: '/checkout/demo',
    label: 'Checkout',
    icon: CreditCard,
    roles: ['superadmin', 'admin', 'developer', 'merchant'],
  },
  {
    to: '/docs',
    label: 'Documentação',
    icon: BookOpen,
    roles: ['superadmin', 'admin', 'developer', 'merchant'],
  },
];

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const { user, clearSession } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  const visibleLinks = links.filter(
    (link) =>
      !user?.role ||
      user.role === 'superadmin' ||
      link.roles.includes(user.role),
  );

  const roleLabel = getRoleLabel(user?.role);
  const displayName = user?.full_name || user?.email?.split('@')[0] || 'Utilizador';

  function handleLogout() {
    clearSession();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-white/10 bg-navy text-white transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-4">
          <BrandLogo size={36} className="text-base" wordmarkClassName="leading-tight" />
          <button
            type="button"
            className="rounded-md p-2 hover:bg-white/10 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Fechar menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  isActive ? 'bg-brand text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-4">
          <p className="truncate text-sm font-medium text-white">{displayName}</p>
          <p className="mt-0.5 truncate text-xs text-white/55">{user?.email}</p>
          <p className="mt-2 inline-flex rounded-md bg-brand/20 px-2 py-1 text-xs font-medium text-brand-light">
            {roleLabel}
          </p>
        </div>
      </aside>

      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-navy/40 lg:hidden"
          aria-label="Fechar overlay"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-navy/10 bg-white/80 px-4 backdrop-blur dark:border-white/10 dark:bg-[#0f172a]/80">
          <button
            type="button"
            className="rounded-md p-2 text-navy hover:bg-surface dark:text-white dark:hover:bg-white/10 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
          >
            <Menu size={18} />
          </button>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-navy dark:text-white">{displayName}</p>
              <p className="text-xs text-navy/55 dark:text-white/55">
                {roleLabel}
                {user?.email ? ` · ${user.email}` : ''}
              </p>
            </div>
            <span className="rounded-md bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand sm:hidden">
              {roleLabel}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-md p-2 hover:bg-surface dark:hover:bg-white/10"
              aria-label="Alternar tema"
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-surface dark:hover:bg-white/10"
            >
              <LogOut size={16} />
              Sair
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
