import { NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Trophy,
  Swords,
  Calendar,
  GitCompare,
  Mic2,
  Database,
  Crown,
} from 'lucide-react';
import { db } from '../data/useDatabase';
import { SpoilerToggleButton } from '../context/SpoilerContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: BarChart3 },
  { to: '/rankings', label: 'Rankings', icon: Trophy },
  { to: '/hall-of-fame', label: 'Hall of Fame', icon: Crown },
  { to: '/battles', label: 'Battles', icon: Swords },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/tournaments', label: 'Tournaments', icon: Trophy },
  { to: '/head-to-head', label: 'Head-to-Head', icon: GitCompare },
];

export function Layout() {
  const { totals } = db.summary;
  const verifiedPct = totals.battles
    ? Math.round((totals.verified_battles / totals.battles) * 100)
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-md bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Mic2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white leading-none">
                FLIPTOP ANALYTICS
              </div>
              <div className="text-[10px] font-mono text-zinc-400 tracking-wider mt-0.5">
                HISTORICAL DB // 2010–2026
              </div>
            </div>
          </NavLink>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-zinc-800 text-white border border-zinc-700'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <SpoilerToggleButton />
            <div className="hidden xl:flex items-center gap-2 text-[11px] font-mono text-zinc-400">
              <Database className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {totals.verified_battles}/{totals.battles} verified ({verifiedPct}%)
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-zinc-800/80 py-5 px-4 sm:px-6 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="space-y-1">
            <p>
              FlipTop Analytics — Static dataset compiled from official FlipTop Battle League archives, Matchbox, and public YouTube metadata.
            </p>
            <p className="font-mono text-[11px] text-zinc-400">
              Only verified, judged battles count toward Win/Loss records. Unknown results are never fabricated.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            <a href="https://www.fliptop.com.ph" target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-amber-400">
              fliptop.com.ph
            </a>
            <span className="text-zinc-700">•</span>
            <a href="https://www.youtube.com/@fliptopbattles" target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-amber-400">
              @fliptopbattles
            </a>
            <span className="text-zinc-700">•</span>
            <a href="https://www.matchboxstats.com" target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-amber-400">
              matchboxstats.com
            </a>
            <span className="text-zinc-700">•</span>
            <a href="https://battlerapph.com" target="_blank" rel="noreferrer" className="text-zinc-400 hover:text-amber-400">
              battlerapph.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
