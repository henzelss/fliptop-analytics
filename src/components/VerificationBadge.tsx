import type { VerificationStatus } from '../types/fliptop';

interface Props {
  status: VerificationStatus;
  isJudged?: boolean;
}

export function VerificationBadge({ status, isJudged = true }: Props) {
  if (!isJudged) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800 text-zinc-300 border border-zinc-700">
        Exhibition
      </span>
    );
  }
  switch (status) {
    case 'verified':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          Verified
        </span>
      );
    case 'conflicting':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
          Conflicting
        </span>
      );
    case 'unverified':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
          Unverified
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800/80 text-zinc-400 border border-zinc-700/80">
          Unknown
        </span>
      );
  }
}
