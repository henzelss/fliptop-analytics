import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { GitCompare, ExternalLink } from 'lucide-react';
import { db, rappersById, battlesById, formatSide, formatWinner } from '../data/useDatabase';
import { VerificationBadge } from '../components/VerificationBadge';

export function HeadToHead() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Default to first rapper with H2H battles if no query params
  const defaultPair = useMemo(() => {
    for (const r of db.rappers) {
      const h2hKeys = Object.keys(r.statistics.head_to_head);
      if (h2hKeys.length > 0 && r.statistics.overall.verified_battles >= 2) {
        return { a: r.id, b: h2hKeys[0] };
      }
    }
    return { a: db.rappers[0]?.id ?? '', b: db.rappers[1]?.id ?? '' };
  }, []);

  const [rapperAId, setRapperAId] = useState(searchParams.get('a') || defaultPair.a);
  const [rapperBId, setRapperBId] = useState(searchParams.get('b') || defaultPair.b);

  const rapperA = rappersById[rapperAId];
  const rapperB = rappersById[rapperBId];

  const h2hRecord = rapperA?.statistics.head_to_head[rapperBId];
  const matchups = useMemo(() => {
    if (!h2hRecord) return [];
    return h2hRecord.battle_ids.map((id) => battlesById[id]).filter(Boolean);
  }, [h2hRecord]);

  const updateSelection = (a: string, b: string) => {
    setRapperAId(a);
    setRapperBId(b);
    setSearchParams({ a, b });
  };

  // Notable H2H pairs in dataset for quick-pick
  const quickPairs = useMemo(() => {
    const pairs: { a: string; b: string; label: string }[] = [];
    const seen = new Set<string>();
    for (const b of db.battles) {
      if (b.battle_format === '1v1' && b.participants.length === 2 && b.verification_status === 'verified') {
        const key = [...b.participants].sort().join('::');
        if (!seen.has(key)) {
          seen.add(key);
          const ra = rappersById[b.participants[0]];
          const rb = rappersById[b.participants[1]];
          if (ra && rb) {
            pairs.push({ a: ra.id, b: rb.id, label: `${ra.stage_name} vs ${rb.stage_name}` });
          }
        }
      }
      if (pairs.length >= 6) break;
    }
    return pairs;
  }, []);

  const totalMatchups = h2hRecord?.battles ?? 0;
  const winsA = h2hRecord?.wins ?? 0;
  const winsB = h2hRecord?.losses ?? 0;
  const draws = h2hRecord?.draws ?? 0;
  const decided = winsA + winsB + draws;
  const pctA = decided > 0 ? ((winsA / decided) * 100).toFixed(1) : '—';
  const pctB = decided > 0 ? ((winsB / decided) * 100).toFixed(1) : '—';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Head-to-Head Comparison</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          Compare two FlipTop emcees across career statistics and direct head-to-head matchups.
        </p>
      </div>

      {/* Selectors */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div>
            <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1.5">
              Emcee A
            </label>
            <select
              value={rapperAId}
              onChange={(e) => updateSelection(e.target.value, rapperBId)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
            >
              {db.rappers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.stage_name} ({r.statistics.overall.wins}-{r.statistics.overall.losses})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center">
            <div className="w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-amber-400">
              <GitCompare className="w-4 h-4" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-zinc-400 mb-1.5">
              Emcee B
            </label>
            <select
              value={rapperBId}
              onChange={(e) => updateSelection(rapperAId, e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-md px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/60"
            >
              {db.rappers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.stage_name} ({r.statistics.overall.wins}-{r.statistics.overall.losses})
                </option>
              ))}
            </select>
          </div>
        </div>

        {quickPairs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-mono text-zinc-500">Quick matchups:</span>
            {quickPairs.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => updateSelection(p.a, p.b)}
                className="px-2.5 py-1 rounded text-xs bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-amber-500/50 hover:text-white transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* H2H Summary */}
      {rapperA && rapperB && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 text-center">
            <Link to={`/rappers/${rapperA.id}`} className="text-lg font-bold text-white hover:text-amber-400">
              {rapperA.stage_name}
            </Link>
            <div className="text-xs text-zinc-400 mt-1">
              Career: {rapperA.statistics.overall.wins}W-{rapperA.statistics.overall.losses}L (
              {rapperA.statistics.overall.win_percentage ?? '—'}%)
            </div>
            <div className="mt-4 text-3xl font-bold font-mono text-emerald-400">{winsA}</div>
            <div className="text-xs font-mono text-zinc-500 mt-1">H2H Wins ({pctA}%)</div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 flex flex-col items-center justify-center text-center">
            <div className="text-xs font-mono uppercase text-zinc-500">Recorded Matchups</div>
            <div className="text-4xl font-bold font-mono text-white my-2">{totalMatchups}</div>
            <div className="text-xs text-zinc-400">
              Draws: <span className="font-mono text-zinc-200">{draws}</span> • Unknown:{' '}
              <span className="font-mono text-zinc-200">{h2hRecord?.unknown ?? 0}</span>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 text-center">
            <Link to={`/rappers/${rapperB.id}`} className="text-lg font-bold text-white hover:text-amber-400">
              {rapperB.stage_name}
            </Link>
            <div className="text-xs text-zinc-400 mt-1">
              Career: {rapperB.statistics.overall.wins}W-{rapperB.statistics.overall.losses}L (
              {rapperB.statistics.overall.win_percentage ?? '—'}%)
            </div>
            <div className="mt-4 text-3xl font-bold font-mono text-sky-400">{winsB}</div>
            <div className="text-xs font-mono text-zinc-500 mt-1">H2H Wins ({pctB}%)</div>
          </div>
        </div>
      )}

      {/* Matchup History */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-white">Direct Matchup History</h2>
        </div>
        {matchups.length > 0 ? (
          <div className="divide-y divide-zinc-800/70">
            {matchups.map((b) => (
              <div key={b.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div>
                  <div className="font-medium text-white">
                    {formatSide(b.team_a, b.rapper_a)} vs {formatSide(b.team_b, b.rapper_b)}
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    {b.event_name} ({b.event_date ?? '—'}) • Format: {b.battle_format} • Winner:{' '}
                    <span className="text-zinc-200 font-medium">{formatWinner(b)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <VerificationBadge status={b.verification_status} isJudged={b.is_judged} />
                  {b.youtube?.url && (
                    <a
                      href={b.youtube.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline"
                    >
                      Watch <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-zinc-500">
            No documented head-to-head battles between {rapperA?.stage_name} and {rapperB?.stage_name} in the current dataset.
          </div>
        )}
      </div>
    </div>
  );
}
