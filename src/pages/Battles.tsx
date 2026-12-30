import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { db, formatSide, formatWinner, formatViews } from '../data/useDatabase';
import { VerificationBadge } from '../components/VerificationBadge';
import { YouTubeLinks } from '../components/YouTubeLinks';

export function Battles() {
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('all');
  const [format, setFormat] = useState('all');
  const [status, setStatus] = useState('all');
  const [eventFilter, setEventFilter] = useState('all');

  const years = useMemo(() => {
    const set = new Set<string>();
    db.battles.forEach((b) => {
      if (b.event_date && b.event_date.length >= 4) {
        set.add(b.event_date.slice(0, 4));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.battles.filter((b) => {
      if (year !== 'all' && !(b.event_date ?? '').startsWith(year)) return false;
      if (format !== 'all' && b.battle_format !== format) return false;
      if (status !== 'all' && b.verification_status !== status) return false;
      if (eventFilter !== 'all' && b.event_id !== eventFilter) return false;
      if (!q) return true;
      const sideA = formatSide(b.team_a, b.rapper_a).toLowerCase();
      const sideB = formatSide(b.team_b, b.rapper_b).toLowerCase();
      const winner = formatWinner(b).toLowerCase();
      return (
        sideA.includes(q) ||
        sideB.includes(q) ||
        winner.includes(q) ||
        b.event_name.toLowerCase().includes(q) ||
        (b.tournament ?? '').toLowerCase().includes(q)
      );
    });
  }, [query, year, format, status, eventFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Battle Database</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          Search and filter {db.battles.length} documented FlipTop battles by emcee, event, year, format, or verification status.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-zinc-900/60 border border-zinc-800 rounded-lg p-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rapper, winner, event, tournament..."
            className="w-full pl-9 pr-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60"
          />
        </div>

        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60"
        >
          <option value="all">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60"
        >
          <option value="all">All Formats</option>
          <option value="1v1">1v1</option>
          <option value="2v2">2v2</option>
          <option value="royal_rumble">Royal Rumble</option>
          <option value="exhibition">Exhibition</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60"
        >
          <option value="all">All Verification</option>
          <option value="verified">Verified</option>
          <option value="unknown">Unknown</option>
          <option value="unverified">Unverified</option>
        </select>
      </div>

      <div className="text-xs font-mono text-zinc-500">
        Showing {filtered.length} of {db.battles.length} battles
      </div>

      {/* Table */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase text-zinc-400 bg-zinc-950/60">
                <th className="py-3 px-4">Rapper A</th>
                <th className="py-3 px-4">Rapper B</th>
                <th className="py-3 px-4">Winner</th>
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Format</th>
                <th className="py-3 px-4 text-right">Duration</th>
                <th className="py-3 px-4 text-right">Views</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4 text-right">YouTube</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-800/30">
                  <td className="py-2.5 px-4 font-medium text-zinc-100">
                    {b.team_a.length === 1 ? (
                      <Link to={`/rappers/${b.team_a[0]}`} className="hover:text-amber-400">
                        {formatSide(b.team_a, b.rapper_a)}
                      </Link>
                    ) : (
                      formatSide(b.team_a, b.rapper_a)
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-zinc-100">
                    {b.team_b.length === 1 ? (
                      <Link to={`/rappers/${b.team_b[0]}`} className="hover:text-amber-400">
                        {formatSide(b.team_b, b.rapper_b)}
                      </Link>
                    ) : (
                      formatSide(b.team_b, b.rapper_b)
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-zinc-200">
                    {formatWinner(b)}
                    {b.judge_votes && (
                      <span className="ml-1.5 font-mono text-[11px] text-amber-300">({b.judge_votes})</span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-zinc-300">
                    <div>{b.event_name}</div>
                    {b.tournament && (
                      <div className="text-[11px] text-amber-400/90">{b.tournament}</div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-zinc-400 whitespace-nowrap">
                    {b.event_date ?? '—'}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-zinc-400">{b.battle_format}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs text-zinc-400">
                    {b.youtube?.duration_formatted ?? '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs text-sky-400">
                    {formatViews(b.youtube?.view_count)}
                  </td>
                  <td className="py-2.5 px-4">
                    <VerificationBadge status={b.verification_status} isJudged={b.is_judged} />
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <YouTubeLinks youtube={b.youtube} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-zinc-500">
                    No battles match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
