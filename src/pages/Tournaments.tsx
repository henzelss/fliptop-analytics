import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Calendar, Users, ChevronDown, ChevronUp, GitBranch, List } from 'lucide-react';
import { db, formatSide, formatWinner, getRapperName } from '../data/useDatabase';
import { VerificationBadge } from '../components/VerificationBadge';
import { YouTubeLinks } from '../components/YouTubeLinks';
import type { Battle } from '../types/fliptop';

interface TournamentGroup {
  name: string;
  series: 'Isabuhay' | 'Dos Por Dos' | 'Langit Lupa' | 'Other';
  year: number;
  battles: Battle[];
  participants: string[];
  champion: string | null;
  rounds: { label: string; battles: Battle[] }[];
}

function getWinnerIds(b: Battle): Set<string> {
  if (!b.winner) return new Set();
  if (Array.isArray(b.winner)) return new Set(b.winner);
  return new Set([b.winner]);
}

function isSideWinner(b: Battle, sideIds: string[], fallbackId: string | null): boolean {
  const winners = getWinnerIds(b);
  if (winners.size === 0) return false;
  if (sideIds.length > 0) {
    return sideIds.some((id) => winners.has(id));
  }
  return fallbackId ? winners.has(fallbackId) : false;
}

function buildBracketRounds(sorted: Battle[]): { label: string; battles: Battle[] }[] {
  if (sorted.length === 0) return [];
  if (sorted.length <= 2) {
    return [{ label: 'Matchups', battles: sorted }];
  }

  // Trace rounds backward from the latest battle (Finals)
  const remaining = [...sorted];
  const finals = remaining.pop()!;
  const roundsRev: { label: string; battles: Battle[] }[] = [
    { label: 'Finals', battles: [finals] },
  ];

  let nextRoundParticipants = new Set(finals.participants);
  const roundNames = ['Semifinals', 'Quarterfinals', 'Round of 16', 'Eliminations'];
  let nameIdx = 0;

  while (remaining.length > 0 && nameIdx < roundNames.length) {
    const matched: Battle[] = [];
    const leftover: Battle[] = [];
    for (const b of remaining) {
      const winners = getWinnerIds(b);
      const advances = Array.from(winners).some((w) => nextRoundParticipants.has(w));
      if (advances) {
        matched.push(b);
      } else {
        leftover.push(b);
      }
    }
    if (matched.length === 0) break;
    roundsRev.push({ label: roundNames[nameIdx], battles: matched });
    nextRoundParticipants = new Set(matched.flatMap((b) => b.participants));
    remaining.length = 0;
    remaining.push(...leftover);
    nameIdx++;
  }

  if (remaining.length > 0) {
    roundsRev.push({ label: 'Eliminations / Play-In', battles: remaining });
  }

  return roundsRev.reverse();
}

export function Tournaments() {
  const [seriesFilter, setSeriesFilter] = useState<'all' | 'Isabuhay' | 'Dos Por Dos' | 'Langit Lupa'>('all');
  const [expanded, setExpanded] = useState<string | null>('Isabuhay 2025');
  const [viewMode, setViewMode] = useState<'bracket' | 'list'>('bracket');

  const tournaments = useMemo(() => {
    const map = new Map<string, Battle[]>();
    for (const b of db.battles) {
      if (!b.tournament) continue;
      const list = map.get(b.tournament) ?? [];
      list.push(b);
      map.set(b.tournament, list);
    }

    const groups: TournamentGroup[] = [];
    for (const [name, list] of map.entries()) {
      const sorted = [...list].sort((a, b) =>
        (a.event_date ?? '0000').localeCompare(b.event_date ?? '0000')
      );
      const yearMatch = name.match(/(20\d{2})/);
      const year = yearMatch ? Number(yearMatch[1]) : 0;
      const series = name.toLowerCase().includes('isabuhay')
        ? 'Isabuhay'
        : name.toLowerCase().includes('dos por dos')
        ? 'Dos Por Dos'
        : name.toLowerCase().includes('langit lupa')
        ? 'Langit Lupa'
        : 'Other';

      const participantSet = new Set<string>();
      for (const b of sorted) {
        for (const p of b.participants) participantSet.add(p);
      }

      const latestJudged = [...sorted]
        .reverse()
        .find((b) => b.is_judged && b.winner != null);
      let champion: string | null = null;
      if (latestJudged && sorted.length >= 4) {
        champion = formatWinner(latestJudged);
      }

      groups.push({
        name,
        series,
        year,
        battles: sorted,
        participants: Array.from(participantSet),
        champion,
        rounds: buildBracketRounds(sorted),
      });
    }

    groups.sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
    return groups;
  }, []);

  const filtered = useMemo(() => {
    if (seriesFilter === 'all') return tournaments;
    return tournaments.filter((t) => t.series === seriesFilter);
  }, [tournaments, seriesFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Tournaments</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Isabuhay, Dos Por Dos, and Langit Lupa brackets. Advancing winners are highlighted in{' '}
            <span className="text-red-400 font-medium">red</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-zinc-900/60 border border-zinc-800 rounded-lg p-1">
            {(['all', 'Isabuhay', 'Dos Por Dos', 'Langit Lupa'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSeriesFilter(s)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  seriesFilter === s
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {s === 'all' ? 'All Series' : s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-zinc-900/60 border border-zinc-800 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setViewMode('bracket')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                viewMode === 'bracket'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" /> Bracket
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((t) => {
          const isOpen = expanded === t.name;
          return (
            <div key={t.name} className="rounded-lg border border-zinc-800 bg-zinc-900/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : t.name)}
                className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-zinc-800/30 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-base font-bold text-white">{t.name}</span>
                    {t.champion && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-red-500/15 text-red-400 border border-red-500/30 font-semibold">
                        <Trophy className="w-3 h-3" /> Champion: {t.champion}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500" /> {t.year}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-zinc-500" /> {t.participants.length} emcees
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs text-zinc-300">{t.battles.length} battles</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-zinc-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-zinc-800 px-5 py-4 bg-zinc-950/50 space-y-5">
                  {viewMode === 'bracket' ? (
                    <div className="overflow-x-auto pb-2">
                      <div className="flex gap-5 min-w-max items-start">
                        {t.rounds.map((round) => (
                          <div key={round.label} className="w-64 shrink-0 space-y-2.5">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 pb-1 border-b border-zinc-800">
                              {round.label} ({round.battles.length})
                            </div>
                            <div className="space-y-3">
                              {round.battles.map((b) => {
                                const aWon = isSideWinner(b, b.team_a, b.rapper_a);
                                const bWon = isSideWinner(b, b.team_b, b.rapper_b);
                                return (
                                  <div
                                    key={b.id}
                                    className="rounded-md border border-zinc-800 bg-zinc-900/90 overflow-hidden text-xs"
                                  >
                                    <div
                                      className={`px-3 py-2 flex items-center justify-between gap-2 border-b border-zinc-800/80 ${
                                        aWon
                                          ? 'bg-red-500/15 border-l-2 border-l-red-500 text-red-400 font-semibold'
                                          : b.winner
                                          ? 'text-zinc-500'
                                          : 'text-zinc-200'
                                      }`}
                                    >
                                      <span className="truncate">{formatSide(b.team_a, b.rapper_a)}</span>
                                      {aWon && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-red-500/20 text-red-300 shrink-0">
                                          ADV
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      className={`px-3 py-2 flex items-center justify-between gap-2 ${
                                        bWon
                                          ? 'bg-red-500/15 border-l-2 border-l-red-500 text-red-400 font-semibold'
                                          : b.winner
                                          ? 'text-zinc-500'
                                          : 'text-zinc-200'
                                      }`}
                                    >
                                      <span className="truncate">{formatSide(b.team_b, b.rapper_b)}</span>
                                      {bWon && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-red-500/20 text-red-300 shrink-0">
                                          ADV
                                        </span>
                                      )}
                                    </div>
                                    <div className="px-3 py-1.5 bg-zinc-950/70 flex items-center justify-between text-[10px] text-zinc-500">
                                      <span className="truncate">{b.event_name}</span>
                                      <div className="flex items-center gap-2 shrink-0">
                                        {b.youtube?.duration_formatted && (
                                          <span className="font-mono">{b.youtube.duration_formatted}</span>
                                        )}
                                        <YouTubeLinks youtube={b.youtube} compact />
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}

                        {t.champion && (
                          <div className="w-52 shrink-0 space-y-2.5">
                            <div className="text-[11px] font-mono uppercase tracking-wider text-red-400 pb-1 border-b border-red-500/30">
                              Champion
                            </div>
                            <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 flex items-center gap-2.5">
                              <Trophy className="w-4 h-4 text-red-400 shrink-0" />
                              <span className="text-sm font-bold text-red-300">{t.champion}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="divide-y divide-zinc-800/70 border border-zinc-800 rounded-md">
                      {t.battles.map((b) => (
                        <div
                          key={b.id}
                          className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-medium text-zinc-100">
                              {formatSide(b.team_a, b.rapper_a)} vs {formatSide(b.team_b, b.rapper_b)}
                            </span>
                            <span className="text-zinc-500 ml-2">
                              • {b.event_name} ({b.event_date ?? '—'})
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-red-400 font-semibold">
                              Advanced: {formatWinner(b)}
                            </span>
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
                  )}

                  <div>
                    <div className="text-[11px] font-mono uppercase text-zinc-500 mb-2">
                      Participants
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {t.participants.map((pid) => (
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
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
