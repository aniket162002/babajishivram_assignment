import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  FolderTree,
  Globe,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getTimeZoneOptions } from '../utils/timezones';

export default function Navbar() {
  const { user, timezone, updateTimezone, logout, socketConnected } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const tzOptions = getTimeZoneOptions(timezone);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = (path) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-brand-50 text-brand-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">EventPortal</p>
              <p className="text-[11px] font-medium text-slate-500">Babaji Shivram</p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1">
            <Link to="/" className={navLinkClass('/')}>
              <CalendarDays className="h-4 w-4" />
              Events
            </Link>
            <Link to="/events/new" className={navLinkClass('/events/new')}>
              <PlusCircle className="h-4 w-4" />
              Add Event
            </Link>
            {user?.role === 'ADMIN' && (
              <>
                <Link to="/admin/events" className={navLinkClass('/admin/events')}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin Events
                </Link>
                <Link to="/admin/categories" className={navLinkClass('/admin/categories')}>
                  <FolderTree className="h-4 w-4" />
                  Categories
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <Globe className="h-4 w-4 text-slate-500" />
            <select
              aria-label="Select Timezone"
              value={timezone}
              onChange={(e) => updateTimezone(e.target.value)}
              className="max-w-[180px] bg-transparent text-xs font-medium text-slate-700 outline-none"
            >
              {tzOptions.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>

          <div
            title={
              socketConnected
                ? 'Real-time single-session protection active'
                : 'Connecting real-time session guard...'
            }
            className={`hidden items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium sm:inline-flex ${
              socketConnected
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {socketConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {socketConnected ? 'Live' : 'Sync'}
          </div>

          <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-900">{user?.fullName}</p>
              <p className="text-[11px] text-slate-500">
                @{user?.username} · {user?.role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-red-50 hover:text-red-700 hover:border-red-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
