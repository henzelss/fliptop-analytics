import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUpDown, AlertTriangle } from 'lucide-react';
import { db, formatViews } from '../data/useDatabase';
import type { Rapper } from '../types/fliptop';

type SortKey = 'elo' | 'wilson' | 'win_percentage' | 'wins' | 'battles' | 'losses' | 'views';
type FormatFilter = 'overall' | '1v1' | '2v2' | 'royal_rumble' | 'tournament';

export function Rankings() {
  const [query, setQuery] = useState('');
  const [division, setDivision] = useState('all');
  const [format, setFormat] = useState<FormatFilter>('1v1');
  const [sortKey, setSortKey] = useState<SortKey>('win_percentage');
  const [sortAsc, setSortAsc] = useState(false);
  const [minVerified, setMinVerified] = useState(3);
  const [showUnranked, setShowUnranked] = useState(false);

  const getBucket = (r: Rapper) =>
    format === 'overall' ? r.statistics.overall : r.statistics.by_format[format];

  const divisions = useMemo(() => {
    const s = new Set<string>();
    db.rappers.forEach((r) => {
      if (r.division) s.add(r.division);
    });
    return Array.from(s).sort();
  }, []);

  const { ranked, unranked } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = db.rappers.filter((r) => {
      if (division !== 'all' && r.division !== division) return false;
      if (!q) return true;
      return (
        r.stage_name.toLowerCase().includes(q) ||
        r.reppin.some((g) => g.toLowerCase().includes(q)) ||
        (r.alter_egos ?? []).some((a) => a.toLowerCase().includes(q)) ||
        (r.previous_names ?? []).some((p) => p.toLowerCase().includes(q)) ||
        (r.division ?? '').toLowerCase().includes(q) ||
        (r.hometown ?? '').toLowerCase().includes(q)
      );
    });

    const rankedList: Rapper[] = [];
    const unrankedList: Rapper[] = [];

    for (const r of filtered) {
      const b = getBucket(r);
      if (b.verified_battles >= minVerified) {
        rankedList.push(r);
      } else if (b.battles > 0) {
        unrankedList.push(r);
      }
    }

    const comparator = (a: Rapper, b: Rapper) => {
      const ba = getBucket(a);
      const bb = getBucket(b);
      let va = 0;
      let vb = 0;
      if (sortKey === 'elo') {
        va = a.statistics.overall.elo_rating ?? -1;
        vb = b.statistics.overall.elo_rating ?? -1;
      } else if (sortKey === 'wilson') {
        va = a.statistics.overall.wilson_score ?? -1;
        vb = b.statistics.overall.wilson_score ?? -1;
      } else if (sortKey === 'win_percentage') {
        va = ba.win_percentage ?? -1;
        vb = bb.win_percentage ?? -1;
      } else if (sortKey === 'views') {
        va = a.statistics.media?.total_views ?? 0;
        vb = b.statistics.media?.total_views ?? 0;
      } else {
        va = ba[sortKey];
        vb = bb[sortKey];
      }
      if (va === vb) {
        return bb.wins - ba.wins || bb.battles - ba.battles;
      }
      return sortAsc ? va - vb : vb - va;
    };

    rankedList.sort(comparator);
    unrankedList.sort((a, b) => getBucket(b).battles - getBucket(a).battles);
    return { ranked: rankedList, unranked: unrankedList };
  }, [query, division, format, sortKey, sortAsc, minVerified]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Rapper Rankings</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          Calculated exclusively from verified, judged FlipTop battles. Rappers below the minimum verified threshold are excluded from official ranks.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-zinc-900/60 border border-zinc-800 rounded-lg p-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search emcee, group/reppin, alter ego, division..."
            className="w-full pl-9 pr-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={division}
            onChange={(e) => setDivision(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60"
          >
            <option value="all">All Divisions</option>
            {divisions.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as FormatFilter)}
            className="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60"
          >
            <option value="1v1">1v1 Official (Personal)</option>
            <option value="overall">Overall (1v1 + 2v2 + Rumble)</option>
            <option value="2v2">2v2 (Dos Por Dos)</option>
            <option value="royal_rumble">Royal Rumble</option>
            <option value="tournament">Tournament Battles</option>
          </select>

          <select
            value={minVerified}
            onChange={(e) => setMinVerified(Number(e.target.value))}
            className="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60"
          >
            <option value={1}>Min 1 verified</option>
            <option value={3}>Min 3 verified (Recommended)</option>
            <option value={5}>Min 5 verified</option>
          </select>

          <button
            type="button"
            onClick={() => setShowUnranked(!showUnranked)}
            className={`px-2.5 py-1.5 rounded-md text-xs border transition-colors ${
              showUnranked
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {showUnranked ? 'Hide' : 'Show'} Insufficient Data ({unranked.length})
          </button>
        </div>
      </div>

      {/* Ranked Table */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400 bg-zinc-950/60">
                <th className="py-3 px-4 w-14">Rank</th>
                <th className="py-3 px-4">Rapper</th>
                <th className="py-3 px-4 hidden sm:table-cell">Division</th>
                <th className="py-3 px-4 text-right">
                  <button onClick={() => toggleSort('battles')} className="inline-flex items-center gap-1 hover:text-white">
                    Battles <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button onClick={() => toggleSort('wins')} className="inline-flex items-center gap-1 hover:text-white">
                    Wins <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button onClick={() => toggleSort('losses')} className="inline-flex items-center gap-1 hover:text-white">
                    Losses <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">Draws</th>
                <th className="py-3 px-4 text-right">
                  <button onClick={() => toggleSort('win_percentage')} className="inline-flex items-center gap-1 hover:text-white">
                    Win % <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right hidden lg:table-cell">
                  <button onClick={() => toggleSort('wilson')} className="inline-flex items-center gap-1 hover:text-white" title="95% CI Wilson Score Win Rate">
                    Wilson % <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button onClick={() => toggleSort('elo')} className="inline-flex items-center gap-1 hover:text-white" title="1v1 ELO Rating">
                    ELO <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right hidden md:table-cell">
                  <button onClick={() => toggleSort('views')} className="inline-flex items-center gap-1 hover:text-white">
                    YT Views <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70 text-sm">
              {ranked.map((r, idx) => {
                const b = getBucket(r);
                return (
                  <tr key={r.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-zinc-500">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <Link
                        to={`/rappers/${r.id}`}
                        className="font-semibold text-zinc-100 hover:text-amber-400 transition-colors"
                      >
                        {r.stage_name}
                      </Link>
                      {r.titles.length > 0 && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Champion
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-400 hidden sm:table-cell">
                      {r.division ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-300">
                      {b.battles}
                      {b.unknown > 0 && (
                        <span className="text-[11px] text-zinc-500 ml-1" title="Includes unverified/unknown">
                          ({b.verified_battles}v)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-400">{b.wins}</td>
                    <td className="py-3 px-4 text-right font-mono text-rose-400">{b.losses}</td>
                    <td className="py-3 px-4 text-right font-mono text-zinc-400">{b.draws}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-white">
                      {b.win_percentage != null ? `${b.win_percentage}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-zinc-300 hidden lg:table-cell">
                      {r.statistics.overall.wilson_score != null ? `${r.statistics.overall.wilson_score}%` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-amber-400 font-semibold">
                      {r.statistics.overall.elo_rating ?? '—'}
                      {r.statistics.overall.elo_rating != null && r.statistics.overall.elo_provisional ? '?' : ''}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-sky-400 hidden md:table-cell">
                      {formatViews(r.statistics.media?.total_views)}
                    </td>
                  </tr>
                );
              })}
              {ranked.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-zinc-500 text-sm">
                    No rappers match the current filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unranked / Insufficient Data Section */}
      {showUnranked && unranked.length > 0 && (
        <div className="rounded-lg border border-amber-500/20 bg-zinc-900/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-medium">
            <AlertTriangle className="w-4 h-4" />
            <span>
              Unranked Emcees — Fewer than {minVerified} verified battles in this format (statistics are partial)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {unranked.map((r) => {
              const b = getBucket(r);
              return (
                <Link
                  key={r.id}
                  to={`/rappers/${r.id}`}
                  className="flex items-center justify-between px-3 py-2 rounded border border-zinc-800 bg-zinc-950/60 hover:border-zinc-700 text-xs"
                >
                  <span className="font-medium text-zinc-200">{r.stage_name}</span>
                  <span className="font-mono text-zinc-400">
                    {b.wins}W-{b.losses}L ({b.battles} doc)
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
