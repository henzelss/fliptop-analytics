import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  TrendingUp,
  Trophy,
  Swords,
  Eye,
  BarChart2,
  Flame,
  Zap,
  Crown,
} from 'lucide-react';
import { db, formatViews } from '../data/useDatabase';
import type { Rapper } from '../types/fliptop';

type CategoryKey =
  | 'elo'
  | 'wilson'
  | 'wins'
  | 'battles'
  | 'views'
  | 'avg_views'
  | 'streak'
  | 'upsets';

interface CategoryMeta {
  key: CategoryKey;
  label: string;
  description: string;
  icon: typeof Award;
  metricLabel: string;
}

const CATEGORIES: CategoryMeta[] = [
  {
    key: 'elo',
    label: 'ELO Rating',
    description: 'Chronological 1v1 skill rating starting at 1500 (excludes provisional < 5 battles).',
    icon: TrendingUp,
    metricLabel: 'ELO',
  },
  {
    key: 'wilson',
    label: 'Wilson Win Rate',
    description: '95% confidence lower-bound win rate accounting for sample size (min. 5 battles).',
    icon: Award,
    metricLabel: 'Wilson %',
  },
  {
    key: 'wins',
    label: 'Most Wins',
    description: 'All-time verified judged battle victories.',
    icon: Trophy,
    metricLabel: 'Wins',
  },
  {
    key: 'battles',
    label: 'Most Battles',
    description: 'Veteran longevity across all documented FlipTop appearances.',
    icon: Swords,
    metricLabel: 'Battles',
  },
  {
    key: 'views',
    label: 'Total Views',
    description: 'Cumulative @fliptopbattles YouTube viewership across all matched videos.',
    icon: Eye,
    metricLabel: 'Views',
  },
  {
    key: 'avg_views',
    label: 'Avg Views',
    description: 'Average YouTube views per matched battle (min. 3 videos).',
    icon: BarChart2,
    metricLabel: 'Avg Views',
  },
  {
    key: 'streak',
    label: 'Win Streaks',
    description: 'Longest consecutive verified judged win streak.',
    icon: Flame,
    metricLabel: 'Streak',
  },
  {
    key: 'upsets',
    label: 'Upset Wins',
    description: '1v1 victories over opponents with a higher ELO rating at the time of battle.',
    icon: Zap,
    metricLabel: 'Upsets',
  },
];

function getScore(r: Rapper, cat: CategoryKey): number {
  const o = r.statistics.overall;
  switch (cat) {
    case 'elo':
      return o.elo_rating ?? 0;
    case 'wilson':
      return o.wilson_score ?? 0;
    case 'wins':
      return o.wins;
    case 'battles':
      return o.battles;
    case 'views':
      return r.statistics.media?.total_views ?? 0;
    case 'avg_views':
      return r.statistics.media?.avg_views ?? 0;
    case 'streak':
      return o.longest_win_streak;
    case 'upsets':
      return o.upset_wins ?? 0;
  }
}

function formatMetric(r: Rapper, cat: CategoryKey): string {
  const o = r.statistics.overall;
  switch (cat) {
    case 'elo':
      return `${o.elo_rating ?? '—'}${o.elo_provisional ? '?' : ''}`;
    case 'wilson':
      return o.wilson_score != null ? `${o.wilson_score}%` : '—';
    case 'wins':
      return `${o.wins}`;
    case 'battles':
      return `${o.battles}`;
    case 'views':
      return formatViews(r.statistics.media?.total_views);
    case 'avg_views':
      return formatViews(r.statistics.media?.avg_views);
    case 'streak':
      return `${o.longest_win_streak}W`;
    case 'upsets':
      return `${o.upset_wins ?? 0}`;
  }
}

export function HallOfFame() {
  const [category, setCategory] = useState<CategoryKey>('elo');
  const activeMeta = CATEGORIES.find((c) => c.key === category) ?? CATEGORIES[0];

  const leaders = useMemo(() => {
    const eligible = db.rappers.filter((r) => {
      const o = r.statistics.overall;
      switch (category) {
        case 'elo':
          return o.elo_rating != null && !o.elo_provisional;
        case 'wilson':
          return o.verified_battles >= 5 && o.wilson_score != null;
        case 'avg_views':
          return (r.statistics.media?.videos_with_views ?? 0) >= 3;
        case 'upsets':
          return (o.upset_wins ?? 0) > 0;
        case 'streak':
          return o.longest_win_streak > 0;
        default:
          return o.battles > 0;
      }
    });

    return [...eligible]
      .sort((a, b) => {
        const diff = getScore(b, category) - getScore(a, category);
        if (diff !== 0) return diff;
        return b.statistics.overall.wins - a.statistics.overall.wins;
      })
      .slice(0, 50);
  }, [category]);

  const podium = leaders.slice(0, 3);
  const podiumStyles = [
    {
      badge: '1ST',
      border: 'border-amber-500/40 bg-amber-500/5',
      text: 'text-amber-400',
    },
    {
      badge: '2ND',
      border: 'border-zinc-400/30 bg-zinc-400/5',
      text: 'text-zinc-300',
    },
    {
      badge: '3RD',
      border: 'border-orange-700/40 bg-orange-900/10',
      text: 'text-orange-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <Crown className="w-6 h-6 text-amber-400" />
          Hall of Fame
        </h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          All-time FlipTop leaderboards across skill rating, consistency, longevity, and cultural reach.
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(({ key, label, icon: Icon }) => {
          const active = key === category;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                  : 'bg-zinc-900/60 text-zinc-400 border-zinc-800 hover:text-zinc-100 hover:border-zinc-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="text-xs text-zinc-400 bg-zinc-900/40 border border-zinc-800/80 rounded-md px-3 py-2">
        {activeMeta.description}
      </div>

      {/* Top 3 Podium */}
      {podium.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {podium.map((r, idx) => {
            const style = podiumStyles[idx];
            const o = r.statistics.overall;
            return (
              <Link
                key={r.id}
                to={`/rappers/${r.id}`}
                className={`rounded-lg border p-4 transition-colors hover:border-amber-500/60 ${style.border}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-mono font-bold ${style.text}`}>
                    #{idx + 1} · {style.badge}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-400">
                    1v1: {r.statistics.by_format['1v1'].wins}-{r.statistics.by_format['1v1'].losses}
                    {r.statistics.by_format['1v1'].draws ? `-${r.statistics.by_format['1v1'].draws}` : ''} (
                    {r.statistics.by_format['1v1'].win_percentage ?? '—'}%)
                  </span>
                </div>
                <div className="text-lg font-bold text-white mt-2">{r.stage_name}</div>
                <div className="text-xs text-zinc-400 truncate mt-0.5">
                  {r.division || 'Independent'} {r.reppin.length > 0 ? `· ${r.reppin[0]}` : ''}
                </div>
                <div className="mt-3 pt-3 border-t border-zinc-800/70 flex items-baseline justify-between">
                  <span className="text-[11px] font-mono uppercase text-zinc-500">
                    {activeMeta.metricLabel}
                  </span>
                  <span className={`text-xl font-mono font-bold ${style.text}`}>
                    {formatMetric(r, category)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Full Top 50 Table */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase text-zinc-400 bg-zinc-950/50">
                <th className="py-2.5 px-3 w-12">#</th>
                <th className="py-2.5 px-3">Emcee</th>
                <th className="py-2.5 px-3">Division</th>
                <th className="py-2.5 px-3 text-right">1v1 Record</th>
                <th className="py-2.5 px-3 text-right">1v1 Win %</th>
                <th className="py-2.5 px-3 text-right">ELO</th>
                <th className="py-2.5 px-3 text-right text-amber-400">{activeMeta.metricLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {leaders.map((r, idx) => {
                const o = r.statistics.overall;
                return (
                  <tr key={r.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-xs text-zinc-500">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-medium">
                      <Link to={`/rappers/${r.id}`} className="text-zinc-100 hover:text-amber-400">
                        {r.stage_name}
                      </Link>
                      {r.titles.length > 0 && (
                        <span className="ml-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          {r.titles[0]}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-zinc-400">{r.division ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-zinc-300">
                      {r.statistics.by_format['1v1'].wins}-{r.statistics.by_format['1v1'].losses}
                      {r.statistics.by_format['1v1'].draws ? `-${r.statistics.by_format['1v1'].draws}` : ''}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-zinc-400">
                      {r.statistics.by_format['1v1'].win_percentage != null
                        ? `${r.statistics.by_format['1v1'].win_percentage}%`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-zinc-300">
                      {o.elo_rating ?? '—'}
                      {o.elo_rating != null && o.elo_provisional ? '?' : ''}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-amber-400">
                      {formatMetric(r, category)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
