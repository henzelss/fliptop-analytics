import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Trophy, Flame, ShieldAlert, ExternalLink, GitCompare, Eye, Clock } from 'lucide-react';
import {
  rappersById,
  battlesById,
  eventsById,
  getRapperName,
  formatSide,
  formatWinner,
  formatViews,
  formatDuration,
} from '../data/useDatabase';
import { VerificationBadge } from '../components/VerificationBadge';
import { YouTubeLinks } from '../components/YouTubeLinks';
import { JudgeScorecardButton } from '../components/JudgeScorecardButton';
import { SpoilerReveal } from '../context/SpoilerContext';

export function RapperProfile() {
  const { id } = useParams<{ id: string }>();
  const rapper = id ? rappersById[id] : undefined;

  if (!rapper) {
    return (
      <div className="space-y-4">
        <Link to="/rankings" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Rankings
        </Link>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-8 text-center text-zinc-400">
          Rapper record not found.
        </div>
      </div>
    );
  }

  const { overall, by_format, battle_ids, opponents, events, head_to_head, media } = rapper.statistics;
  const officialUrl = rapper.source_urls.find((u) => u.includes('fliptop.com.ph/emcees/'));
  const rapperBattles = battle_ids
    .map((bid) => battlesById[bid])
    .filter(Boolean)
    .reverse();

  const formatEntries = [
    { key: '1v1', label: '1v1' },
    { key: '2v2', label: '2v2' },
    { key: 'royal_rumble', label: 'Royal Rumble' },
    { key: 'tournament', label: 'Tournament' },
    { key: 'promo', label: 'Promo' },
  ] as const;

  return (
    <div className="space-y-6">
      <Link to="/rankings" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Rankings
      </Link>

      {/* Header Card */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-3xl font-bold tracking-tight text-white">
                {rapper.stage_name}
              </h1>
              <VerificationBadge status={rapper.verification_status} />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
              {rapper.division && <span>Division: <strong className="text-zinc-200">{rapper.division}</strong></span>}
              {rapper.hometown && <span>Hometown: <strong className="text-zinc-200">{rapper.hometown}</strong></span>}
              {rapper.year_joined && <span>Joined: <strong className="text-zinc-200">{rapper.year_joined}</strong></span>}
              {rapper.real_name && <span>Real Name: <strong className="text-zinc-200">{rapper.real_name}</strong></span>}
            </div>
            {rapper.previous_names && rapper.previous_names.length > 0 && (
              <div className="text-xs text-zinc-400">
                Formerly known as: <span className="text-amber-300 font-medium">{rapper.previous_names.join(', ')}</span>
              </div>
            )}
            {rapper.alter_egos && rapper.alter_egos.length > 0 && (
              <div className="text-xs text-zinc-400">
                Alter Ego: <span className="text-red-400 font-medium">{rapper.alter_egos.join(', ')}</span>
              </div>
            )}
            {rapper.reppin.length > 0 && (
              <div className="text-xs text-zinc-400">
                Reppin: <span className="text-zinc-300">{rapper.reppin.join(', ')}</span>
              </div>
            )}
            {rapper.former_reppin && rapper.former_reppin.length > 0 && (
              <div className="text-xs text-zinc-500">
                Former Reppin: <span className="text-zinc-400">{rapper.former_reppin.join(', ')}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {officialUrl && (
                <a
                  href={officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
                >
                  Official FlipTop Profile <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {media && media.total_views > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400">
                  <Eye className="w-3.5 h-3.5" /> {formatViews(media.total_views)} total YT views
                </span>
              )}
              {media?.avg_duration_seconds && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400">
                  <Clock className="w-3.5 h-3.5" /> Avg {formatDuration(media.avg_duration_seconds)} (Max {formatDuration(media.longest_battle_seconds)})
                </span>
              )}
            </div>
            {rapper.titles.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {rapper.titles.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  >
                    <Trophy className="w-3 h-3" /> {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Career Record Box */}
          <div className="flex flex-wrap items-center gap-6 bg-zinc-950/80 border border-zinc-800 rounded-lg px-5 py-4 shrink-0">
            <div>
              <div className="text-[11px] font-mono uppercase text-zinc-500">Official 1v1 Record</div>
              <div className="text-2xl font-bold font-mono text-white mt-0.5">
                <span className="text-emerald-400">{by_format['1v1'].wins}</span>
                <span className="text-zinc-600">-</span>
                <span className="text-rose-400">{by_format['1v1'].losses}</span>
                {by_format['1v1'].draws > 0 && (
                  <>
                    <span className="text-zinc-600">-</span>
                    <span className="text-zinc-300">{by_format['1v1'].draws}</span>
                  </>
                )}
              </div>
              <div className="text-[11px] text-zinc-500 mt-0.5">
                {by_format['1v1'].win_percentage != null ? `${by_format['1v1'].win_percentage}% win` : 'No 1v1'} · {by_format['1v1'].battles} 1v1
              </div>
            </div>
            <div className="border-l border-zinc-800 pl-6">
              <div className="text-[11px] font-mono uppercase text-zinc-500">Overall (All Formats)</div>
              <div className="text-lg font-bold font-mono text-zinc-200 mt-0.5">
                {overall.wins}-{overall.losses}
                {overall.draws > 0 ? `-${overall.draws}` : ''}
              </div>
              <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                2v2: {by_format['2v2'].wins}-{by_format['2v2'].losses} · Promo: {by_format.promo.battles}
              </div>
            </div>
            {overall.wilson_score != null && (
              <div className="border-l border-zinc-800 pl-6">
                <div className="text-[11px] font-mono uppercase text-zinc-500">Wilson %</div>
                <div className="text-2xl font-bold font-mono text-amber-400 mt-0.5">
                  {overall.wilson_score}%
                </div>
                <div className="text-[11px] font-mono text-zinc-500 mt-0.5" title="95% CI lower-bound win rate">
                  95% CI win rate
                </div>
              </div>
            )}
          </div>
        </div>

        {overall.unknown > 0 && (
          <div className="mt-4 flex items-center gap-2 text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded px-3 py-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              Partial record notice: {overall.unknown} documented battle(s) for {rapper.stage_name} currently have unknown or unverified outcomes and are excluded from Win/Loss totals.
            </span>
          </div>
        )}
      </div>

      {/* Streaks & Format Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" /> Streaks (Verified Judged)
          </h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-zinc-950/60 border border-zinc-800/80 rounded p-3">
              <div className="text-[11px] text-zinc-500">Current Win Streak</div>
              <div className="text-lg font-mono font-bold text-emerald-400">{overall.current_win_streak}</div>
            </div>
            <div className="bg-zinc-950/60 border border-zinc-800/80 rounded p-3">
              <div className="text-[11px] text-zinc-500">Longest Win Streak</div>
              <div className="text-lg font-mono font-bold text-white">{overall.longest_win_streak}</div>
            </div>
            <div className="bg-zinc-950/60 border border-zinc-800/80 rounded p-3">
              <div className="text-[11px] text-zinc-500">Current Loss Streak</div>
              <div className="text-lg font-mono font-bold text-rose-400">{overall.current_loss_streak}</div>
            </div>
            <div className="bg-zinc-950/60 border border-zinc-800/80 rounded p-3">
              <div className="text-[11px] text-zinc-500">Longest Loss Streak</div>
              <div className="text-lg font-mono font-bold text-zinc-300">{overall.longest_loss_streak}</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-400">
            Format Breakdown (Separated)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {formatEntries.map(({ key, label }) => {
              const fb = by_format[key];
              return (
                <div key={key} className="bg-zinc-950/60 border border-zinc-800/80 rounded p-3">
                  <div className="text-[11px] text-zinc-400 font-medium">{label}</div>
                  <div className="text-base font-mono font-bold text-white mt-1">
                    {key === 'promo'
                      ? `${fb.battles} doc`
                      : `${fb.wins}-${fb.losses}${fb.draws ? `-${fb.draws}` : ''}`}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                    {key === 'promo'
                      ? 'Unjudged'
                      : fb.win_percentage != null
                      ? `${fb.win_percentage}% (${fb.battles} tot)`
                      : `${fb.battles} tot`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Battle History */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Battle History ({rapperBattles.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase text-zinc-400 bg-zinc-950/60">
                <th className="py-2.5 px-4">Matchup</th>
                <th className="py-2.5 px-4">Event</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Format</th>
                <th className="py-2.5 px-4">Winner</th>
                <th className="py-2.5 px-4 text-right">Duration</th>
                <th className="py-2.5 px-4 text-right">Views</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">YouTube</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {rapperBattles.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-800/30">
                  <td className="py-2.5 px-4 font-medium text-zinc-100">
                    {formatSide(b.team_a, b.rapper_a)} vs {formatSide(b.team_b, b.rapper_b)}
                  </td>
                  <td className="py-2.5 px-4 text-zinc-300">{b.event_name}</td>
                  <td className="py-2.5 px-4 font-mono text-xs text-zinc-400">{b.event_date ?? '—'}</td>
                  <td className="py-2.5 px-4 font-mono text-xs text-zinc-400">{b.battle_format}</td>
                  <td className="py-2.5 px-4 text-zinc-200">
                    <SpoilerReveal>
                      {formatWinner(b)}
                      {b.judge_votes && (
                        <span className="ml-1.5 font-mono text-[11px] text-amber-300">({b.judge_votes})</span>
                      )}
                      <JudgeScorecardButton battle={b} />
                    </SpoilerReveal>
                  </td>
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
              {rapperBattles.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-zinc-500">
                    No battles documented in current dataset for this emcee.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Head-to-Head & Event Participation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-semibold text-white mb-3">
            Opponents & Head-to-Head ({opponents.length})
          </h2>
          <div className="divide-y divide-zinc-800/70 max-h-80 overflow-y-auto">
            {Object.entries(head_to_head).map(([oppId, rec]) => (
              <div key={oppId} className="py-2 flex items-center justify-between text-sm">
                <Link to={`/rappers/${oppId}`} className="text-zinc-200 hover:text-amber-400 font-medium">
                  {getRapperName(oppId)}
                </Link>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-zinc-400">
                    {rec.wins}W-{rec.losses}L{rec.draws ? `-${rec.draws}D` : ''}
                  </span>
                  <Link
                    to={`/head-to-head?a=${rapper.id}&b=${oppId}`}
                    className="text-xs text-amber-400 hover:underline inline-flex items-center gap-1"
                    title="Compare Head-to-Head"
                  >
                    <GitCompare className="w-3 h-3" /> H2H
                  </Link>
                </div>
              </div>
            ))}
            {opponents.length === 0 && (
              <div className="text-xs text-zinc-500 py-4">No recorded opponents yet.</div>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5">
          <h2 className="text-sm font-semibold text-white mb-3">
            Event Participation ({events.length})
          </h2>
          <div className="divide-y divide-zinc-800/70 max-h-80 overflow-y-auto">
            {events.map((eid) => {
              const ev = eventsById[eid];
              return (
                <div key={eid} className="py-2 flex items-center justify-between text-sm">
                  <span className="text-zinc-200">{ev?.name ?? eid}</span>
                  <span className="font-mono text-xs text-zinc-500">{ev?.event_date ?? '—'}</span>
                </div>
              );
            })}
            {events.length === 0 && (
              <div className="text-xs text-zinc-500 py-4">No recorded event appearances yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
