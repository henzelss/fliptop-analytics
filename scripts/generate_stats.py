#!/usr/bin/env python3
"""
Calculates rapper statistics, streaks, head-to-head records, and league-wide
aggregations from canonical YAML files, and outputs:
- Updated statistics section in data/rappers/*.yaml
- data/statistics/summary.yaml
- src/data/database.json (consumed by the Vite/React frontend)
"""

from __future__ import annotations

import datetime as dt
import json
from collections import defaultdict
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
STATS_DIR = DATA_DIR / "statistics"
WEB_DATA = ROOT / "src" / "data" / "database.json"


def load_dir(path: Path) -> dict[str, dict[str, Any]]:
    out = {}
    for p in sorted(path.glob("*.yaml")):
        with p.open("r", encoding="utf-8") as f:
            d = yaml.safe_load(f) or {}
        if "id" in d:
            out[d["id"]] = d
    return out


def save_yaml(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        yaml.safe_dump(data, f, sort_keys=False, allow_unicode=True, default_flow_style=False)


def empty_bucket() -> dict[str, Any]:
    return {
        "battles": 0,
        "verified_battles": 0,
        "wins": 0,
        "losses": 0,
        "draws": 0,
        "unknown": 0,
        "win_percentage": None,
    }


def wilson_score(wins: int, decided: int, z: float = 1.96) -> float | None:
    if decided <= 0:
        return None
    p = wins / decided
    z2 = z * z
    denom = 1.0 + z2 / decided
    center = p + z2 / (2.0 * decided)
    margin = z * ((p * (1.0 - p) + z2 / (4.0 * decided)) / decided) ** 0.5
    return round(((center - margin) / denom) * 100, 1)


def finalize_bucket(b: dict[str, Any]) -> dict[str, Any]:
    decided = b["wins"] + b["losses"] + b["draws"]
    if decided > 0:
        b["win_percentage"] = round((b["wins"] / decided) * 100, 1)
    else:
        b["win_percentage"] = None
    return b


def sort_key_date(battle: dict[str, Any]) -> str:
    d = battle.get("event_date") or "0000"
    if len(d) == 4:
        return f"{d}-12-31"
    return d


def is_rapper_winner(battle: dict[str, Any], rid: str) -> bool:
    w = battle.get("winner")
    if isinstance(w, list):
        return rid in w
    return w == rid


def is_rapper_loser(battle: dict[str, Any], rid: str) -> bool:
    l = battle.get("loser")
    if isinstance(l, list):
        return rid in l
    return l == rid


def main() -> None:
    rappers = load_dir(DATA_DIR / "rappers")
    events = load_dir(DATA_DIR / "events")
    battles = load_dir(DATA_DIR / "battles")

    sorted_battles = sorted(battles.values(), key=sort_key_date)

    # Chronological 1v1 ELO calculation
    elo: dict[str, float] = defaultdict(lambda: 1500.0)
    elo_peak: dict[str, float] = defaultdict(lambda: 1500.0)
    elo_battles: dict[str, int] = defaultdict(int)
    upset_wins: dict[str, int] = defaultdict(int)

    for b in sorted_battles:
        parts = b.get("participants") or []
        if (
            b.get("battle_format") == "1v1"
            and b.get("is_judged", True)
            and b.get("verification_status") == "verified"
            and len(parts) == 2
        ):
            ra, rb = parts[0], parts[1]
            ea = 1.0 / (1.0 + 10.0 ** ((elo[rb] - elo[ra]) / 400.0))
            eb = 1.0 - ea
            if b.get("decision_type") == "draw":
                sa, sb = 0.5, 0.5
            elif is_rapper_winner(b, ra):
                sa, sb = 1.0, 0.0
                if elo[rb] > elo[ra]:
                    upset_wins[ra] += 1
            elif is_rapper_winner(b, rb):
                sa, sb = 0.0, 1.0
                if elo[ra] > elo[rb]:
                    upset_wins[rb] += 1
            else:
                continue

            elo[ra] += 32.0 * (sa - ea)
            elo[rb] += 32.0 * (sb - eb)
            elo_peak[ra] = max(elo_peak[ra], elo[ra])
            elo_peak[rb] = max(elo_peak[rb], elo[rb])
            elo_battles[ra] += 1
            elo_battles[rb] += 1

    # Index battles per rapper
    rapper_battles: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for b in sorted_battles:
        for pid in b.get("participants") or []:
            rapper_battles[pid].append(b)

    for rid, r in rappers.items():
        r_battles = rapper_battles.get(rid, [])
        overall = empty_bucket()
        by_format: dict[str, dict[str, Any]] = {
            "1v1": empty_bucket(),
            "2v2": empty_bucket(),
            "royal_rumble": empty_bucket(),
            "tournament": empty_bucket(),
            "promo": empty_bucket(),
        }
        h2h: dict[str, dict[str, Any]] = {}
        opponents_set: set[str] = set()
        events_set: set[str] = set()

        cur_win = 0
        cur_loss = 0
        max_win = 0
        max_loss = 0

        for b in r_battles:
            fmt = b.get("battle_format", "other")
            is_judged = b.get("is_judged", True) and fmt != "promo"
            is_verified = b.get("verification_status") == "verified"
            events_set.add(b["event_id"])

            # Opponents
            if fmt in ("1v1", "2v2", "promo"):
                if rid in (b.get("team_a") or []):
                    opps = b.get("team_b") or []
                elif rid in (b.get("team_b") or []):
                    opps = b.get("team_a") or []
                else:
                    opps = [p for p in (b.get("participants") or []) if p != rid]
            else:
                opps = [p for p in (b.get("participants") or []) if p != rid]

            for opp in opps:
                opponents_set.add(opp)

            # Determine outcome for this rapper
            outcome = "unknown"
            if not is_judged:
                outcome = "promo"
            elif is_verified:
                if b.get("decision_type") == "draw":
                    outcome = "draw"
                elif is_rapper_winner(b, rid):
                    outcome = "win"
                elif is_rapper_loser(b, rid):
                    outcome = "loss"

            # Update overall (only judged battles count in W/L/D; promos are tracked separately)
            overall["battles"] += 1
            if fmt in by_format:
                by_format[fmt]["battles"] += 1
            if b.get("tournament"):
                by_format["tournament"]["battles"] += 1

            if outcome == "win":
                overall["verified_battles"] += 1
                overall["wins"] += 1
                cur_win += 1
                cur_loss = 0
                max_win = max(max_win, cur_win)
                if fmt in by_format:
                    by_format[fmt]["verified_battles"] += 1
                    by_format[fmt]["wins"] += 1
                if b.get("tournament"):
                    by_format["tournament"]["verified_battles"] += 1
                    by_format["tournament"]["wins"] += 1
            elif outcome == "loss":
                overall["verified_battles"] += 1
                overall["losses"] += 1
                cur_loss += 1
                cur_win = 0
                max_loss = max(max_loss, cur_loss)
                if fmt in by_format:
                    by_format[fmt]["verified_battles"] += 1
                    by_format[fmt]["losses"] += 1
                if b.get("tournament"):
                    by_format["tournament"]["verified_battles"] += 1
                    by_format["tournament"]["losses"] += 1
            elif outcome == "draw":
                overall["verified_battles"] += 1
                overall["draws"] += 1
                cur_win = 0
                cur_loss = 0
                if fmt in by_format:
                    by_format[fmt]["verified_battles"] += 1
                    by_format[fmt]["draws"] += 1
                if b.get("tournament"):
                    by_format["tournament"]["verified_battles"] += 1
                    by_format["tournament"]["draws"] += 1
            elif outcome == "promo":
                by_format["promo"]["verified_battles"] += 1
            else:
                overall["unknown"] += 1
                if fmt in by_format:
                    by_format[fmt]["unknown"] += 1
                if b.get("tournament"):
                    by_format["tournament"]["unknown"] += 1

            # Update H2H
            for opp in opps:
                if opp not in h2h:
                    h2h[opp] = {
                        "battles": 0,
                        "wins": 0,
                        "losses": 0,
                        "draws": 0,
                        "unknown": 0,
                        "win_percentage": None,
                        "battle_ids": [],
                    }
                h2h[opp]["battles"] += 1
                h2h[opp]["battle_ids"].append(b["id"])
                if outcome == "win":
                    h2h[opp]["wins"] += 1
                elif outcome == "loss":
                    h2h[opp]["losses"] += 1
                elif outcome == "draw":
                    h2h[opp]["draws"] += 1
                elif outcome == "unknown":
                    h2h[opp]["unknown"] += 1

        finalize_bucket(overall)
        for fb in by_format.values():
            finalize_bucket(fb)
        for hb in h2h.values():
            finalize_bucket(hb)

        overall["current_win_streak"] = cur_win
        overall["current_loss_streak"] = cur_loss
        overall["longest_win_streak"] = max_win
        overall["longest_loss_streak"] = max_loss
        decided_overall = overall["wins"] + overall["losses"] + overall["draws"]
        overall["wilson_score"] = wilson_score(overall["wins"], decided_overall)
        overall["elo_rating"] = round(elo[rid]) if elo_battles[rid] > 0 else None
        overall["elo_peak"] = round(elo_peak[rid]) if elo_battles[rid] > 0 else None
        overall["elo_provisional"] = elo_battles[rid] < 5
        overall["upset_wins"] = upset_wins[rid]

        total_views = 0
        videos_with_views = 0
        durations: list[int] = []
        for b in r_battles:
            yt = b.get("youtube") or {}
            if yt.get("view_count") is not None:
                total_views += int(yt["view_count"])
                videos_with_views += 1
            if yt.get("duration_seconds") is not None:
                durations.append(int(yt["duration_seconds"]))

        r["statistics"] = {
            "overall": overall,
            "by_format": by_format,
            "battle_ids": [b["id"] for b in r_battles],
            "opponents": sorted(opponents_set),
            "events": sorted(events_set),
            "head_to_head": h2h,
            "media": {
                "total_views": total_views,
                "videos_with_views": videos_with_views,
                "avg_views": round(total_views / videos_with_views) if videos_with_views else None,
                "avg_duration_seconds": round(sum(durations) / len(durations)) if durations else None,
                "longest_battle_seconds": max(durations) if durations else None,
            },
        }
        save_yaml(DATA_DIR / "rappers" / f"{rid}.yaml", r)

    # League-wide summary
    yearly_counts: dict[str, dict[str, int]] = defaultdict(lambda: {"battles": 0, "verified": 0, "events": 0})
    for ev in events.values():
        yr = str(ev.get("year") or (ev.get("event_date") or "")[:4] or "Unknown")
        yearly_counts[yr]["events"] += 1
    for b in sorted_battles:
        yr = str((b.get("event_date") or "")[:4] or "Unknown")
        yearly_counts[yr]["battles"] += 1
        if b.get("verification_status") == "verified":
            yearly_counts[yr]["verified"] += 1

    verified_battles = sum(1 for b in sorted_battles if b.get("verification_status") == "verified")
    unverified_battles = len(sorted_battles) - verified_battles

    summary = {
        "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "totals": {
            "rappers": len(rappers),
            "battles": len(sorted_battles),
            "events": len(events),
            "verified_battles": verified_battles,
            "unverified_or_unknown_battles": unverified_battles,
        },
        "yearly_activity": [
            {"year": yr, **vals}
            for yr, vals in sorted(yearly_counts.items())
            if yr.isdigit()
        ],
    }
    save_yaml(STATS_DIR / "summary.yaml", summary)

    # Export JSON for frontend
    WEB_DATA.parent.mkdir(parents=True, exist_ok=True)
    db_json = {
        "summary": summary,
        "rappers": sorted(rappers.values(), key=lambda x: x["stage_name"].lower()),
        "events": sorted(events.values(), key=lambda x: x.get("event_date") or "0000", reverse=True),
        "battles": sorted(sorted_battles, key=sort_key_date, reverse=True),
    }
    with WEB_DATA.open("w", encoding="utf-8") as f:
        json.dump(db_json, f, ensure_ascii=False, separators=(",", ":"))

    print(
        f"Statistics generated: {len(rappers)} rappers, {len(sorted_battles)} battles "
        f"({verified_battles} verified, {unverified_battles} unverified/unknown), {len(events)} events."
    )


if __name__ == "__main__":
    main()
