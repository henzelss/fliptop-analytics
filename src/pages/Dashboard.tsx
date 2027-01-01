import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Swords, Users, Calendar, CheckCircle2, Eye, EyeOff, Flame, Award, ExternalLink, Search, Youtube } from 'lucide-react';
import { db, formatSide, formatWinner, formatViews } from '../data/useDatabase';
import { YouTubeLinks } from '../components/YouTubeLinks';

export function Dashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showRecentResults, setShowRecentResults] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const { summary, rappers, battles } = db;
  const { totals, yearly_activity } = summary;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return rappers
      .filter((r) => {
        return (
          r.stage_name.toLowerCase().includes(q) ||
          r.reppin.some((g) => g.toLowerCase().includes(q)) ||
          (r.former_reppin ?? []).some((g) => g.toLowerCase().includes(q)) ||
          (r.alter_egos ?? []).some((a) => a.toLowerCase().includes(q)) ||
          (r.previous_names ?? []).some((p) => p.toLowerCase().includes(q)) ||
          (r.division ?? '').toLowerCase().includes(q) ||
          (r.hometown ?? '').toLowerCase().includes(q) ||
          r.titles.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.statistics.overall.battles - a.statistics.overall.battles)
      .slice(0, 12);
  }, [searchQuery, rappers]);

  const verifiedPct = totals.battles
    ? ((totals.verified_battles / totals.battles) * 100).toFixed(1)
    : '0.0';

  const formatCounts = useMemo(() => {
    let oneVOne = 0;
    let twoVTwo = 0;
    let rumble = 0;
    let promo = 0;
    for (const b of battles) {
      if (b.battle_format === 'promo' || !b.is_judged) promo += 1;
      else if (b.battle_format === '1v1') oneVOne += 1;
      else if (b.battle_format === '2v2') twoVTwo += 1;
      else if (b.battle_format === 'royal_rumble') rumble += 1;
    }
    return { oneVOne, twoVTwo, rumble, promo };
  }, [battles]);

  const mostActive = [...rappers]
    .sort((a, b) => b.statistics.by_format['1v1'].battles - a.statistics.by_format['1v1'].battles)
    .slice(0, 8);

  const topWinning = [...rappers]
    .filter(
      (r) =>
        r.statistics.by_format['1v1'].verified_battles >= 3 &&
        r.statistics.by_format['1v1'].win_percentage !== null
    )
    .sort(
      (a, b) =>
        (b.statistics.by_format['1v1'].win_percentage ?? 0) -
          (a.statistics.by_format['1v1'].win_percentage ?? 0) ||
        b.statistics.by_format['1v1'].wins - a.statistics.by_format['1v1'].wins
    )
    .slice(0, 8);

  const mostViewed = [...battles]
    .filter((b) => b.youtube?.view_count != null)
    .sort((a, b) => (b.youtube?.view_count ?? 0) - (a.youtube?.view_count ?? 0))
    .slice(0, 8);

  const recentYoutube = useMemo(
    () =>
      [...battles]
        .filter((b) => Boolean(b.youtube?.url))
        .sort((a, b) => (b.event_date ?? '').localeCompare(a.event_date ?? ''))
        .slice(0, 8),
    [battles]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            League Overview
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            FlipTop Battle League historical analytics, verified win/loss records, and YouTube viewership (2010–2026).
          </p>
        </div>
        <div className="text-xs font-mono text-zinc-500">
          Generated: {summary.generated_at.slice(0, 10)}
        </div>
      </div>

      {/* Global MC / Group / Reppin / Alter Ego Search */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search MC, group/reppin (e.g. Uprising, Illustrado, 3GS), alter ego (e.g. Ghostly, Carlito), division, or hometown..."
            className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60"
          />
        </div>
        {searchQuery.trim() && (
          <div className="space-y-2">
            <div className="text-[11px] font-mono text-zinc-400">
              {searchResults.length > 0
                ? `Found ${searchResults.length} matching MC(s)`
                : 'No MCs match that name, group, alter ego, or location.'}
            </div>
            {searchResults.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {searchResults.map((r) => (
                  <Link
                    key={r.id}
                    to={`/rappers/${r.id}`}
                    className="rounded-md border border-zinc-800 bg-zinc-950/70 hover:border-amber-500/50 p-3 flex flex-col justify-between gap-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">{r.stage_name}</span>
                      <span className="font-mono text-xs text-emerald-400" title="Official 1v1 Judged Record">
                        1v1: {r.statistics.by_format['1v1'].wins}W-{r.statistics.by_format['1v1'].losses}L
                      </span>
                    </div>
                    {r.reppin.length > 0 && (
                      <div className="text-[11px] text-zinc-400 truncate">
                        Reppin: <span className="text-zinc-300">{r.reppin.join(', ')}</span>
                      </div>
                    )}
                    {r.former_reppin && r.former_reppin.length > 0 && (
                      <div className="text-[11px] text-zinc-500 truncate">
                        Former: <span className="text-zinc-400">{r.former_reppin.join(', ')}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                      {r.division && <span className="text-zinc-500">{r.division}</span>}
                      {r.statistics.by_format['2v2'].battles > 0 && (
                        <span className="text-sky-400">
                          2v2: {r.statistics.by_format['2v2'].wins}-{r.statistics.by_format['2v2'].losses}
                        </span>
                      )}
                      {r.statistics.by_format.promo.battles > 0 && (
                        <span className="text-zinc-400">
                          Promo: {r.statistics.by_format.promo.battles}
                        </span>
                      )}
                      {r.alter_egos && r.alter_egos.length > 0 && (
                        <span className="text-red-400">Alter Ego: {r.alter_egos.join(', ')}</span>
                      )}
                      {r.previous_names && r.previous_names.length > 0 && (
                        <span className="text-amber-300">FKA: {r.previous_names.join(', ')}</span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Documented Battles</span>
            <Swords className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            {totals.battles.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {formatCounts.oneVOne} 1v1 · {formatCounts.twoVTwo} 2v2 · {formatCounts.promo} promo
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Total Rappers</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            {totals.rappers.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            Official roster & opponents
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Total Events</span>
            <Calendar className="w-4 h-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            {totals.events.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            Official FlipTop event cards
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-medium">
            <span>Verified Results</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            {totals.verified_battles.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {verifiedPct}% of documented battles
          </div>
        </div>
      </div>

      {/* Activity Chart */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Battle & Event Activity Over Time
            </h2>
            <p className="text-xs text-zinc-400">
              Documented events, battles, and verified outcomes by year
            </p>
          </div>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={yearly_activity} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis dataKey="year" stroke="#71717a" fontSize={11} tickLine={false} />
              <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#18181b',
                  borderColor: '#3f3f46',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  color: '#f4f4f5',
                }}
              />
              <Bar dataKey="events" name="Events" fill="#6366f1" radius={[3, 3, 0, 0]} />
              <Bar dataKey="battles" name="Documented Battles" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              <Bar dataKey="verified" name="Verified Results" fill="#10b981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Leaderboards Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Active Rappers */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-400" />
              Most Active Rappers
            </h2>
            <Link to="/rankings" className="text-xs text-amber-400 hover:underline">
              Full rankings →
            </Link>
          </div>
          <div className="divide-y divide-zinc-800/70">
            {mostActive.map((r, idx) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-zinc-500 w-5">{idx + 1}.</span>
                  <Link
                    to={`/rappers/${r.id}`}
                    className="font-medium text-zinc-100 hover:text-amber-400 transition-colors"
                  >
                    {r.stage_name}
                  </Link>
                  {r.division && (
                    <span className="text-[11px] text-zinc-500 hidden sm:inline">
                      {r.division}
                    </span>
                  )}
                </div>
                <div className="font-mono text-xs text-zinc-300 flex items-center gap-2">
                  <span>
                    1v1: {r.statistics.by_format['1v1'].wins}-{r.statistics.by_format['1v1'].losses}
                  </span>
                  {r.statistics.by_format['2v2'].battles > 0 && (
                    <span className="text-sky-400/90 hidden sm:inline">
                      · 2v2: {r.statistics.by_format['2v2'].wins}-{r.statistics.by_format['2v2'].losses}
                    </span>
                  )}
                  {r.statistics.by_format.promo.battles > 0 && (
                    <span className="text-zinc-500 hidden md:inline">
                      · Promo: {r.statistics.by_format.promo.battles}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Winning Emcees */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              Top Winning Emcees
              <span className="text-[11px] font-normal text-zinc-500">(1v1 Official, min. 3)</span>
            </h2>
            <Link to="/rankings" className="text-xs text-amber-400 hover:underline">
              Full rankings →
            </Link>
          </div>
          <div className="divide-y divide-zinc-800/70">
            {topWinning.map((r, idx) => {
              const solo = r.statistics.by_format['1v1'];
              return (
                <div key={r.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-zinc-500 w-5">{idx + 1}.</span>
                    <Link
                      to={`/rappers/${r.id}`}
                      className="font-medium text-zinc-100 hover:text-amber-400 transition-colors"
                    >
                      {r.stage_name}
                    </Link>
                  </div>
                  <div className="font-mono text-xs flex items-center gap-3">
                    <span className="text-zinc-400">
                      {solo.wins}W-{solo.losses}L
                    </span>
                    <span className="text-emerald-400 font-semibold w-12 text-right">
                      {solo.win_percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Most Viewed & Recent Battles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-sky-400" />
              Most-Viewed Battles
            </h2>
            <Link to="/battles" className="text-xs text-amber-400 hover:underline">
              Browse all →
            </Link>
          </div>
          <div className="divide-y divide-zinc-800/70">
            {mostViewed.map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-zinc-100 truncate">
                    {formatSide(b.team_a, b.rapper_a)} vs {formatSide(b.team_b, b.rapper_b)}
                  </div>
                  <div className="text-xs text-zinc-500 truncate">
                    {b.event_name} • {b.event_date ?? 'Date unknown'}
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  {b.youtube?.duration_formatted && (
                    <span className="font-mono text-[11px] text-zinc-500">
                      {b.youtube.duration_formatted}
                    </span>
                  )}
                  <span className="font-mono text-xs text-sky-400">
                    {formatViews(b.youtube?.view_count)}
                  </span>
                  {b.youtube?.url && (
                    <a
                      href={b.youtube.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-zinc-500 hover:text-zinc-200"
                      title="Watch on YouTube"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Youtube className="w-4 h-4 text-red-500" />
              Recent YouTube Battles
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRecentResults((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
                  showRecentResults
                    ? 'bg-zinc-800 text-zinc-200 border-zinc-700'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                }`}
                title="Toggle battle winners on recent YouTube uploads"
              >
                {showRecentResults ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                <span>{showRecentResults ? 'Results ON' : 'No Spoiler'}</span>
              </button>
              <Link to="/battles" className="text-xs text-amber-400 hover:underline">
                Browse all →
              </Link>
            </div>
          </div>
          <div className="divide-y divide-zinc-800/70">
            {recentYoutube.map((b) => {
              const isRevealed = showRecentResults || Boolean(revealedIds[b.id]);
              return (
                <div key={b.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-zinc-100 truncate">
                      {formatSide(b.team_a, b.rapper_a)} vs {formatSide(b.team_b, b.rapper_b)}
                    </div>
                    <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="truncate">{b.event_name}</span>
                      <span>•</span>
                      {isRevealed ? (
                        <span className="text-emerald-400 font-medium">
                          {formatWinner(b)}
                          {b.judge_votes ? ` (${b.judge_votes})` : ''}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({ ...prev, [b.id]: true }))
                          }
                          className="text-[11px] font-mono text-zinc-400 hover:text-amber-400 underline decoration-dotted cursor-pointer"
                        >
                          Reveal result
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {b.youtube?.view_count != null && (
                      <span className="font-mono text-xs text-sky-400 hidden sm:inline">
                        {formatViews(b.youtube.view_count)}
                      </span>
                    )}
                    <YouTubeLinks youtube={b.youtube} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
