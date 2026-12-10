import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  FlaskConical,
  LayoutDashboard,
  Map,
  Package,
  Radio,
  ShieldAlert,
  Truck,
  Pause,
  Play,
  ClipboardCheck,
} from 'lucide-react';
import { useRelief } from '@/state/ReliefContext';
import { badgeClass } from '@/lib/format';
import { DemoMode } from '@/components/DemoMode';

const NAV = [
  { to: '/', label: 'Command Centre', icon: LayoutDashboard, end: true },
  { to: '/map', label: 'Live Map', icon: Map, end: false },
  { to: '/agents', label: 'Agent Control Room', icon: Radio, end: false },
  { to: '/supply', label: 'Supply Chain', icon: Package, end: false },
  { to: '/fleet', label: 'Fleet', icon: Truck, end: false },
  { to: '/missions', label: 'Mission Control', icon: ClipboardCheck, end: false },
  { to: '/simulation', label: 'Simulation Lab', icon: FlaskConical, end: false },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
];

export default function AppLayout() {
  const { activeScenario, running, paused, togglePause, messages } = useRelief();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  const criticalCount = messages.filter(
    (m) => m.priority === 'CRITICAL' && Date.now() - m.ts < 60_000,
  ).length;

  return (
    <div className="min-h-screen bg-navy-950">
      <header className="sticky top-0 z-40 border-b border-navy-700/60 bg-navy-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <button
            className="rounded p-1 text-slate-400 hover:text-cyan-300 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            <Activity className="h-5 w-5" />
          </button>
          <NavLink to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 ring-1 ring-cyan-400/40">
              <ShieldAlert className="h-4 w-4 text-cyan-300" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-50">
              RELIEF<span className="text-cyan-400">-X</span>
            </span>
            <span className="ml-2 hidden rounded border border-navy-600 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-widest text-slate-400 md:inline">
              Autonomous Relief Swarm
            </span>
          </NavLink>

          <div className="ml-auto flex items-center gap-3">
            {activeScenario && (
              <span className="badge hidden border border-amber-500/30 bg-amber-500/10 text-amber-300 sm:inline-flex">
                {activeScenario.replace('_', ' ')}
              </span>
            )}
            {criticalCount > 0 && (
              <span className="badge border border-red-500/30 bg-red-500/10 text-red-300">
                {criticalCount} critical
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                running && !paused
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-navy-600 bg-navy-800/60 text-slate-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  running && !paused ? 'animate-pulse bg-emerald-400' : 'bg-slate-500'
                }`}
              />
              {running && !paused ? 'Swarm live' : 'Standby'}
            </span>
            {running && (
              <button className="btn-ghost !px-2.5 !py-1.5" onClick={togglePause}>
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {paused ? 'Resume' : 'Pause'}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside
          className={`${open ? 'block' : 'hidden'} fixed inset-x-4 top-16 z-30 rounded-xl border border-navy-700 bg-navy-900 p-2 shadow-2xl lg:sticky lg:top-20 lg:block lg:h-fit lg:w-56 lg:shrink-0 lg:border-navy-700/60 lg:bg-navy-900/60 lg:shadow-none`}
        >
          <nav className="flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-cyan-500/10 font-medium text-cyan-300 ring-1 ring-cyan-400/30'
                      : 'text-slate-400 hover:bg-navy-800/70 hover:text-slate-200'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 pb-16">
          <Outlet />
        </main>
      </div>
      <DemoMode />
    </div>
  );
}
