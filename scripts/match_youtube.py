#!/usr/bin/env python3
"""
Matches all FlipTop battle YAML records against the official @fliptopbattles
YouTube channel catalog (data/statistics/youtube_channel_cache.jsonl), adding:
- youtube.video_id
- youtube.url
- youtube.title
- youtube.view_count
- youtube.duration_seconds
- youtube.duration_formatted

Also normalizes/preserves existing YouTube fields and never infers winners from YouTube titles.
"""

from __future__ import annotations

import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parent.parent
BATTLES_DIR = ROOT / "data" / "battles"
CACHE_FILE = ROOT / "data" / "statistics" / "youtube_channel_cache.jsonl"

NON_BATTLE_KEYWORDS = (
    "sound check",
    "anygma machine",
    "flipsides",
    "post-battle",
    "pre-battle",
    "teaser",
    "trailer",
    "highlights",
    "highlight",
    "recap",
    "interview",
    "cypher",
    "live performance",
    "music video",
    "announcement",
    "presscon",
    "weigh-in",
    "face off",
    "salitang ugat",
    "das wak",
    "alyas",
    "bara-bara",
)


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def canon(text: str) -> str:
    # Transliterate accents (e.g. Protégé -> Protege) and $ -> s ($tep G -> Step G)
    norm = unicodedata.normalize("NFKD", text.replace("$", "s")).encode("ascii", "ignore").decode("ascii")
    c = re.sub(r"[^a-z0-9]", "", norm.lower())
    aliases = {
        "protg": "protege",
        "daddyjoed": "daddiejoed",
        "neghogy": "neghog",
        "wisewunn": "wisewun",
        "chimax": "climax",
        "jamhenj": "jahmenj",
        # Matchbox PreviousNames
        "nico": "akt",
        "tim": "cleaveheckler",
        "flipzydot1": "flip",
        "frooztreittedhoemmizyd": "frooz",
        "spade": "goriongtalas",
        "heartythabomb": "hearty",
        "juantamad": "juanlazy",
        "hallucinate": "krisdelano",
        "ran": "onlison",
        "parengelbiz": "elbiz",
        "billy": "prosecutorbilly",
        "psycho": "psykadelik",
        "makatangtagamindanao": "rudic",
        "icerocks": "saintice",
        "stieloloco": "stielo",
        "stiffler": "stiff",
        # FlipTop Alter Egos & Common Variants
        "deadpan": "shehyee",
        "miasonin": "batangrebelde",
        "eveready": "mzhayt",
        "carlito": "sayadd",
        "freaksanchez": "tipsyd",
        "ghostly": "goriongtalas",
        "markongbungo": "poison13",
        "no144": "emarindustriya",
        "1cewater": "jblaque",
        "sinagtala": "gl",
        "sheyee": "shehyee",
        "tipsyd": "tipsyd",
        "mzhayt": "mzhayt",
        "kregga": "kregga",
    }
    return aliases.get(c, c)


def format_duration(seconds: int | float | None) -> str | None:
    if seconds is None:
        return None
    total = int(round(seconds))
    if total <= 0:
        return None
    h, rem = divmod(total, 3600)
    m, s = divmod(rem, 60)
    if h > 0:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def extract_participants_from_title(title: str) -> list[str]:
    # Strip "FlipTop -" or "FlipTop:" prefix
    clean = re.sub(r"^FlipTop\s*[-:|]?\s*", "", title, flags=re.IGNORECASE).strip()
    # Strip trailing "@ Event", "| Tournament", "(Event)", "[Event]", "*ROYAL RUMBLE*", "- Royal Rumble", "- 3-Way Battle"
    clean = re.split(r"\s*[@|(\[*]\s*", clean, maxsplit=1)[0].strip()
    clean = re.sub(r"\s*[-–]\s*(?:royal\s+rumble|3-way\s+battle|3\s+way\s+battle).*$", "", clean, flags=re.IGNORECASE).strip()
    # Strip trailing part/rematch numbers e.g. "pt. 1", "pt 2", "part 1", " 2", " 3"
    clean = re.sub(r"\s+(?:pt\.?|part)\s*\d+$", "", clean, flags=re.IGNORECASE).strip()
    clean = re.sub(r"\s+[23]$", "", clean).strip()
    if " vs " not in clean.lower() and " vs. " not in clean.lower():
        return []
    sides = re.split(r"\s+vs\.?\s+", clean, flags=re.IGNORECASE)
    participants: list[str] = []
    for side in sides:
        for part in re.split(r"\s*[/&,+]\s*", side):
            s = canon(part)
            if s:
                participants.append(s)
    return participants


def is_battle_video(title: str) -> bool:
    tl = title.lower()
    if any(kw in tl for kw in NON_BATTLE_KEYWORDS):
        return False
    return " vs " in tl or " vs. " in tl


def load_yt_catalog() -> dict[tuple[str, ...], list[dict[str, Any]]]:
    by_participants: dict[tuple[str, ...], list[dict[str, Any]]] = defaultdict(list)
    if not CACHE_FILE.exists():
        raise FileNotFoundError(f"Missing YouTube cache: {CACHE_FILE}")

    with CACHE_FILE.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            item = json.loads(line)
            title = item.get("title") or ""
            if not is_battle_video(title):
                continue
            parts = extract_participants_from_title(title)
            if len(parts) < 2:
                continue
            key = tuple(sorted(parts))
            by_participants[key].append(item)
    return by_participants


def score_candidate(battle: dict[str, Any], yt_item: dict[str, Any]) -> int:
    score = 0
    title_l = (yt_item.get("title") or "").lower()
    ev_name = (battle.get("event_name") or "").lower()
    tourn = (battle.get("tournament") or "").lower()
    ev_year = (battle.get("event_date") or "")[:4]

    if ev_name and ev_name in title_l:
        score += 10
    if tourn and tourn in title_l:
        score += 8
    if ev_year and ev_year in title_l:
        score += 5
    # Prefer exact 1v1 order match
    p = battle.get("participants") or []
    yt_parts = extract_participants_from_title(yt_item.get("title") or "")
    if p == yt_parts:
        score += 2
    return score


def main() -> None:
    catalog = load_yt_catalog()
    total_yt_entries = sum(len(v) for v in catalog.values())
    print(f"Loaded {total_yt_entries} battle videos across {len(catalog)} unique matchups from @fliptopbattles.")

    battle_files = sorted(BATTLES_DIR.glob("*.yaml"))
    matched = 0
    unmatched = 0
    newly_matched: list[tuple[str, str, str]] = []
    used_ids: set[str] = set()

    # Load all battles first so we can match best candidates
    battles: list[tuple[Path, dict[str, Any]]] = []
    for p in battle_files:
        with p.open("r", encoding="utf-8") as f:
            battles.append((p, yaml.safe_load(f) or {}))

    for path, b in battles:
        had_yt = bool((b.get("youtube") or {}).get("video_id"))
        key = tuple(sorted(canon(p) for p in (b.get("participants") or [])))
        candidates = [c for c in catalog.get(key, []) if c.get("id") not in used_ids]

        if not candidates:
            # Also check if existing youtube has duration_seconds
            yt = b.get("youtube")
            if yt and yt.get("video_id"):
                matched += 1
                if yt.get("duration_seconds") and not yt.get("duration_formatted"):
                    yt["duration_formatted"] = format_duration(yt["duration_seconds"])
                    with path.open("w", encoding="utf-8") as f:
                        yaml.safe_dump(b, f, sort_keys=False, allow_unicode=True, default_flow_style=False)
            else:
                unmatched += 1
            continue

        best = max(candidates, key=lambda c: score_candidate(b, c))

        # Check if this battle is split into Part 1 / Part 2 (or more)
        part_match = re.search(r"\b(?:pt\.?|part)\s*(\d+)\b", best.get("title") or "", re.IGNORECASE)
        parts_list: list[dict[str, Any]] = []
        if part_match:
            # Gather all parts for the same matchup that have pt./part N
            all_part_cands = [
                c for c in candidates
                if re.search(r"\b(?:pt\.?|part)\s*(\d+)\b", c.get("title") or "", re.IGNORECASE)
            ]
            # Sort by part number
            def part_num(c: dict[str, Any]) -> int:
                m = re.search(r"\b(?:pt\.?|part)\s*(\d+)\b", c.get("title") or "", re.IGNORECASE)
                return int(m.group(1)) if m else 99

            all_part_cands.sort(key=part_num)
            seen_part_nums: set[int] = set()
            for pc in all_part_cands:
                pn = part_num(pc)
                if pn in seen_part_nums:
                    continue
                seen_part_nums.add(pn)
                p_vid = pc["id"]
                used_ids.add(p_vid)
                p_dur = int(round(pc["duration"])) if pc.get("duration") else None
                p_vc = int(pc["view_count"]) if pc.get("view_count") is not None else None
                parts_list.append({
                    "label": f"Part {pn}",
                    "video_id": p_vid,
                    "url": f"https://www.youtube.com/watch?v={p_vid}",
                    "title": pc.get("title"),
                    "view_count": p_vc,
                    "duration_seconds": p_dur,
                    "duration_formatted": format_duration(p_dur),
                })

        if len(parts_list) >= 2:
            primary = parts_list[0]
            vid = primary["video_id"]
            total_dur = sum(p["duration_seconds"] for p in parts_list if p["duration_seconds"] is not None) or None
            total_vc = sum(p["view_count"] for p in parts_list if p["view_count"] is not None) or None
            existing_yt = b.get("youtube") or {}
            b["youtube"] = {
                "video_id": vid,
                "url": primary["url"],
                "title": primary["title"],
                "published_at": existing_yt.get("published_at"),
                "view_count": total_vc,
                "like_count": existing_yt.get("like_count"),
                "comment_count": existing_yt.get("comment_count"),
                "duration_seconds": total_dur,
                "duration_formatted": format_duration(total_dur),
                "parts": parts_list,
            }
            for p_item in parts_list:
                if p_item["url"] not in (b.get("source_urls") or []):
                    b["source_urls"] = (b.get("source_urls") or []) + [p_item["url"]]
        else:
            vid = best["id"]
            used_ids.add(vid)

            dur_sec = int(round(best["duration"])) if best.get("duration") else None
            vc = int(best["view_count"]) if best.get("view_count") is not None else None
            existing_yt = b.get("youtube") or {}

            b["youtube"] = {
                "video_id": vid,
                "url": f"https://www.youtube.com/watch?v={vid}",
                "title": best.get("title") or existing_yt.get("title"),
                "published_at": existing_yt.get("published_at"),
                "view_count": vc if vc is not None else existing_yt.get("view_count"),
                "like_count": existing_yt.get("like_count"),
                "comment_count": existing_yt.get("comment_count"),
                "duration_seconds": dur_sec if dur_sec is not None else existing_yt.get("duration_seconds"),
                "duration_formatted": format_duration(dur_sec) or existing_yt.get("duration_formatted"),
            }

            yt_url = b["youtube"]["url"]
            if yt_url not in (b.get("source_urls") or []):
                b["source_urls"] = (b.get("source_urls") or []) + [yt_url]

        with path.open("w", encoding="utf-8") as f:
            yaml.safe_dump(b, f, sort_keys=False, allow_unicode=True, default_flow_style=False)
        matched += 1
        if not had_yt:
            newly_matched.append((b["id"], best.get("title") or "", yt_url))

    print(f"YouTube matching complete: {matched}/{len(battles)} battles matched ({unmatched} unmatched).")
    if newly_matched:
        print(f"Newly matched in this run ({len(newly_matched)}):")
        for bid, ytitle, yurl in newly_matched:
            print(f"  - {bid} | {ytitle} | {yurl}")


if __name__ == "__main__":
    main()
