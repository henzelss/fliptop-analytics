import { useState } from 'react';
import { ClipboardList, X } from 'lucide-react';
import { getRapperName, formatSide } from '../data/useDatabase';
import type { Battle } from '../types/fliptop';

function formatCell(val: string | null | undefined): { text: string; cls: string } {
  if (!val) return { text: '—', cls: 'text-zinc-500' };
  if (val.toLowerCase() === 'tie' || val.toLowerCase() === 'draw') {
    return { text: 'Tie', cls: 'text-amber-300' };
  }
  return { text: getRapperName(val), cls: 'text-zinc-100' };
}

export function JudgeScorecardButton({ battle }: { battle: Battle }) {
  const [open, setOpen] = useState(false);
  const scorecard = battle.judge_scorecard;
  if (!scorecard || scorecard.length === 0) return null;

  const sideA = battle.team_a[0] ?? battle.rapper_a ?? '';
  const sideB = battle.team_b[0] ?? battle.rapper_b ?? '';
  const nameA = formatSide(battle.team_a, battle.rapper_a);
  const nameB = formatSide(battle.team_b, battle.rapper_b);

  const tallyRound = (key: 'round_1' | 'round_2' | 'round_3') => {
    let a = 0;
    let b = 0;
    let ties = 0;
    for (const j of scorecard) {
      const v = j[key];
      if (!v) continue;
      if (v === sideA) a += 1;
      else if (v === sideB) b += 1;
      else if (v === 'tie' || v === 'draw') ties += 1;
    }
    if (a + b + ties === 0) return '—';
    return `${nameA} ${a} · ${nameB} ${b}${ties > 0 ? ` · Tie ${ties}` : ''}`;
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className="ml-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[10px] font-mono text-amber-300 transition-colors cursor-pointer"
        title="View per-judge & per-round votes"
      >
        <ClipboardList className="w-3 h-3" />
        <span>Judges</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-lg border border-zinc-800 bg-[#0d0d10] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono uppercase text-amber-400">
                  {battle.event_name} · Official {battle.judge_votes ?? 'Scorecard'}
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {nameA} vs {nameB}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                aria-label="Close scorecard"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 bg-zinc-950/70 border-b border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
              <div>
                <span className="text-zinc-500">R1: </span>
                <span className="text-zinc-200">{tallyRound('round_1')}</span>
              </div>
              <div>
                <span className="text-zinc-500">R2: </span>
                <span className="text-zinc-200">{tallyRound('round_2')}</span>
              </div>
              <div>
                <span className="text-zinc-500">R3: </span>
                <span className="text-zinc-200">{tallyRound('round_3')}</span>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[65vh]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase text-zinc-400 bg-zinc-950/40">
                    <th className="py-2.5 px-4">Judge</th>
                    <th className="py-2.5 px-3">Round 1</th>
                    <th className="py-2.5 px-3">Round 2</th>
                    <th className="py-2.5 px-3">Round 3</th>
                    <th className="py-2.5 px-4">Final Vote</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {scorecard.map((j) => {
                    const r1 = formatCell(j.round_1);
                    const r2 = formatCell(j.round_2);
                    const r3 = formatCell(j.round_3);
                    const fv = formatCell(j.vote);
                    return (
                      <tr key={j.judge} className="hover:bg-zinc-900/60">
                        <td className="py-2.5 px-4 font-medium text-zinc-200">
                          <div>{j.judge}</div>
                          {j.notes && <div className="text-[10px] text-zinc-500">{j.notes}</div>}
                        </td>
                        <td className={`py-2.5 px-3 font-mono ${r1.cls}`}>{r1.text}</td>
                        <td className={`py-2.5 px-3 font-mono ${r2.cls}`}>{r2.text}</td>
                        <td className={`py-2.5 px-3 font-mono ${r3.cls}`}>{r3.text}</td>
                        <td className="py-2.5 px-4 font-mono font-semibold text-emerald-400">
                          {fv.text}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
