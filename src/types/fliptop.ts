export type VerificationStatus = 'verified' | 'unverified' | 'conflicting' | 'unknown';
export type BattleFormat = '1v1' | '2v2' | 'royal_rumble' | 'promo' | 'other';
export type DecisionType = 'unanimous_decision' | 'split_decision' | 'draw' | 'other_documented' | 'unknown';

export interface StatBucket {
  battles: number;
  verified_battles: number;
  wins: number;
  losses: number;
  draws: number;
  unknown: number;
  win_percentage: number | null;
}

export interface OverallStats extends StatBucket {
  current_win_streak: number;
  current_loss_streak: number;
  longest_win_streak: number;
  longest_loss_streak: number;
  wilson_score?: number | null;
}

export interface HeadToHeadRecord {
  battles: number;
  wins: number;
  losses: number;
  draws: number;
  unknown: number;
  win_percentage: number | null;
  battle_ids: string[];
}

export interface RapperStatistics {
  overall: OverallStats;
  by_format: {
    '1v1': StatBucket;
    '2v2': StatBucket;
    royal_rumble: StatBucket;
    tournament: StatBucket;
    promo: StatBucket;
  };
  battle_ids: string[];
  opponents: string[];
  events: string[];
  head_to_head: Record<string, HeadToHeadRecord>;
  media?: {
    total_views: number;
    videos_with_views: number;
    avg_views?: number | null;
    avg_duration_seconds: number | null;
    longest_battle_seconds: number | null;
  };
}

export interface Rapper {
  id: string;
  stage_name: string;
  previous_names?: string[];
  alter_egos?: string[];
  real_name: string | null;
  division: string | null;
  hometown: string | null;
  reppin: string[];
  former_reppin?: string[];
  debut_date: string | null;
  year_joined: number | null;
  titles: string[];
  source_urls: string[];
  collected_at: string;
  verification_status: VerificationStatus;
  statistics: RapperStatistics;
}

export interface YouTubePart {
  label: string;
  video_id: string;
  url: string;
  title: string | null;
  view_count: number | null;
  duration_seconds: number | null;
  duration_formatted: string | null;
}

export interface YouTubeMeta {
  video_id: string | null;
  url: string | null;
  title: string | null;
  published_at: string | null;
  view_count: number | null;
  like_count: number | null;
  comment_count: number | null;
  duration_seconds: number | null;
  duration_formatted: string | null;
  parts?: YouTubePart[];
}

export interface JudgeVoteEntry {
  judge: string;
  vote: string;
  round_1?: string | null;
  round_2?: string | null;
  round_3?: string | null;
  notes?: string | null;
}

export interface Battle {
  id: string;
  rapper_a: string | null;
  rapper_b: string | null;
  team_a: string[];
  team_b: string[];
  participants: string[];
  event_id: string;
  event_name: string;
  event_date: string | null;
  battle_format: BattleFormat;
  tournament: string | null;
  tournament_round: string | null;
  is_judged: boolean;
  rounds: number | null;
  winner: string | string[] | null;
  loser: string | string[] | null;
  decision_type: DecisionType;
  judge_votes: string | null;
  judge_scorecard?: JudgeVoteEntry[] | null;
  youtube: YouTubeMeta | null;
  source_urls: string[];
  collected_at: string;
  verification_status: VerificationStatus;
  notes: string | null;
}

export interface FlipTopEvent {
  id: string;
  name: string;
  event_date: string | null;
  year: number | null;
  location: string | null;
  division: string | null;
  venue: string | null;
  tournament: string | null;
  tournament_results: { champion?: string; tournament?: string } | null;
  participating_rappers: string[];
  battle_ids: string[];
  source_urls: string[];
  collected_at: string;
  verification_status: VerificationStatus;
}

export interface YearlyActivity {
  year: string;
  battles: number;
  verified: number;
  events: number;
}

export interface DatabaseSummary {
  generated_at: string;
  totals: {
    rappers: number;
    battles: number;
    events: number;
    verified_battles: number;
    unverified_or_unknown_battles: number;
  };
  yearly_activity: YearlyActivity[];
}

export interface FlipTopDatabase {
  summary: DatabaseSummary;
  rappers: Rapper[];
  events: FlipTopEvent[];
  battles: Battle[];
}
