import { ExternalLink } from 'lucide-react';
import type { YouTubeMeta } from '../types/fliptop';

interface Props {
  youtube: YouTubeMeta | null | undefined;
  compact?: boolean;
}

export function YouTubeLinks({ youtube, compact = false }: Props) {
  if (!youtube) {
    return <span className="text-zinc-600">—</span>;
  }

  if (youtube.parts && youtube.parts.length >= 2) {
    return (
      <div className="inline-flex items-center gap-1 flex-wrap justify-end">
        {youtube.parts.map((pt, i) => (
          <a
            key={pt.video_id}
            href={pt.url}
            target="_blank"
            rel="noreferrer"
            title={`${pt.label}${pt.duration_formatted ? ` (${pt.duration_formatted})` : ''}`}
            className={`inline-flex items-center gap-0.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 ${
              compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs'
            }`}
          >
            Pt {i + 1} <ExternalLink className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          </a>
        ))}
      </div>
    );
  }

  if (!youtube.url) {
    return <span className="text-zinc-600">—</span>;
  }

  return (
    <a
      href={youtube.url}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1 rounded bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs'
      }`}
    >
      Watch <ExternalLink className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
    </a>
  );
}
