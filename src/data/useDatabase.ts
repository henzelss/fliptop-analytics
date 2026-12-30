import rawDb from './database.json';
import type { FlipTopDatabase, Rapper, Battle, FlipTopEvent } from '../types/fliptop';

export const db = rawDb as unknown as FlipTopDatabase;

export const rappersById: Record<string, Rapper> = Object.fromEntries(
  db.rappers.map((r) => [r.id, r])
);

export const eventsById: Record<string, FlipTopEvent> = Object.fromEntries(
  db.events.map((e) => [e.id, e])
);

export const battlesById: Record<string, Battle> = Object.fromEntries(
  db.battles.map((b) => [b.id, b])
);

export function getRapperName(id: string | null | undefined): string {
  if (!id) return 'Unknown';
  return rappersById[id]?.stage_name ?? id.replace(/-/g, ' ');
}

export function formatSide(ids: string[], fallback: string | null): string {
  if (ids && ids.length > 0) {
    return ids.map((id) => getRapperName(id)).join(' & ');
  }
  return fallback ? getRapperName(fallback) : 'TBD';
}

export function formatWinner(b: Battle): string {
  if (b.decision_type === 'draw') return 'Draw';
  if (!b.is_judged || b.battle_format === 'exhibition') return 'Exhibition (Unjudged)';
  if (!b.winner) return 'Unknown';
  if (Array.isArray(b.winner)) {
    return b.winner.map((id) => getRapperName(id)).join(' & ');
  }
  return getRapperName(b.winner);
}

export function formatViews(n: number | null | undefined): string {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || seconds <= 0) return '—';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}
