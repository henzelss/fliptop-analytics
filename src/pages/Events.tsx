import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Calendar, Trophy, ChevronDown, ChevronUp } from 'lucide-react';
import { db, battlesById, getRapperName, formatSide, formatWinner } from '../data/useDatabase';
import { VerificationBadge } from '../components/VerificationBadge';
import { YouTubeLinks } from '../components/YouTubeLinks';

export function Events() {
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const years = useMemo(() => {
    const set = new Set<string>();
    db.events.forEach((e) => {
      if (e.year) set.add(String(e.year));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.events.filter((e) => {
      if (year !== 'all' && String(e.year) !== year) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        (e.location ?? '').toLowerCase().includes(q) ||
        (e.venue ?? '').toLowerCase().includes(q) ||
        (e.tournament ?? '').toLowerCase().includes(q)
      );
    });
  }, [query, year]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">FlipTop Events</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          {db.events.length} official FlipTop Battle League events (2010–2026) with venues, participating emcees, and recorded battles.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 bg-zinc-900/60 border border-zinc-800 rounded-lg p-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search event name, venue, location, tournament..."
            className="w-full pl-9 pr-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-md text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60"
          />
        </div>
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="bg-zinc-950 border border-zinc-800 rounded-md px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60"
        >
          <option value="all">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {filtered.map((ev) => {
          const isOpen = expandedId === ev.id;
          const evBattles = ev.battle_ids.map((bid) => battlesById[bid]).filter(Boolean);
          return (
            <div key={ev.id} className="rounded-lg border border-zinc-800 bg-zinc-900/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : ev.id)}
                className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-zinc-800/30 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-semibold text-white">{ev.name}</span>
                    {ev.tournament && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        <Trophy className="w-3 h-3" /> {ev.tournament}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                      {ev.event_date ?? ev.year ?? '—'}
                    </span>
                    {(ev.venue || ev.location) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                        {ev.venue ?? ev.location}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right font-mono text-xs">
                    <div className="text-zinc-200">{evBattles.length} battles</div>
                    <div className="text-zinc-500">{ev.participating_rappers.length} rappers</div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-zinc-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-zinc-800 px-5 py-4 bg-zinc-950/50 space-y-4">
                  {ev.tournament_results?.champion && (
                    <div className="text-xs text-amber-300 flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5" />
                      Tournament Champion:{' '}
                      <Link to={`/rappers/${ev.tournament_results.champion}`} className="underline font-semibold">
                        {getRapperName(ev.tournament_results.champion)}
                      </Link>
                    </div>
                  )}

                  {ev.participating_rappers.length > 0 && (
                    <div>
                      <div className="text-[11px] font-mono uppercase text-zinc-500 mb-2">
                        Participating Rappers
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ev.participating_rappers.map((pid) => (
                          <Link
                            key={pid}
                            to={`/rappers/${pid}`}
                            className="px-2 py-1 rounded text-xs bg-zinc-900 border border-zinc-800 text-zinc-200 hover:border-amber-500/50"
                          >
                            {getRapperName(pid)}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {evBattles.length > 0 ? (
                    <div>
                      <div className="text-[11px] font-mono uppercase text-zinc-500 mb-2">
                        Recorded Battles
                      </div>
                      <div className="divide-y divide-zinc-800/70 border border-zinc-800 rounded-md">
                        {evBattles.map((b) => (
                          <div key={b.id} className="px-3 py-2 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <span className="font-medium text-zinc-100">
                                {formatSide(b.team_a, b.rapper_a)} vs {formatSide(b.team_b, b.rapper_b)}
                              </span>
                              <span className="text-zinc-500 ml-2">
                                • Winner: <span className="text-zinc-300">{formatWinner(b)}</span>
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0">
                              {b.youtube?.duration_formatted && (
                                <span className="font-mono text-zinc-400">
                                  {b.youtube.duration_formatted}
                                </span>
                              )}
                              <VerificationBadge status={b.verification_status} isJudged={b.is_judged} />
                              <YouTubeLinks youtube={b.youtube} compact />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500">
                      No individual battle cards indexed for this event yet.
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
