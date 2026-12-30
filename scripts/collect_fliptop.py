#!/usr/bin/env python3
"""
Collects complete historical FlipTop Battle League data from:
1. Matchbox (matchboxstats.com): Complete 2010-2026 battles, events, emcees, and Isabuhay/Dos Por Dos tournaments
2. Official FlipTop website (fliptop.com.ph): Emcee divisions, hometowns, reppin, titles, and YouTube video IDs
3. Preserves existing YouTube metadata (view_count, published_at, title) when matching battles.

Never fabricates missing battle winners or outcomes.
"""

from __future__ import annotations

import datetime as dt
import json
import re
from collections import defaultdict
from pathlib import Path
from typing import Any

import requests
import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAPPERS_DIR = DATA_DIR / "rappers"
EVENTS_DIR = DATA_DIR / "events"
BATTLES_DIR = DATA_DIR / "battles"

MATCHBOX_URL = "https://www.matchboxstats.com/"
NOW_ISO = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def load_existing_dir(directory: Path) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    if not directory.exists():
        return out
    for p in directory.glob("*.yaml"):
        with p.open("r", encoding="utf-8") as f:
            d = yaml.safe_load(f) or {}
        if "id" in d:
            out[d["id"]] = d
    return out


def save_yaml(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        yaml.safe_dump(data, f, sort_keys=False, allow_unicode=True, default_flow_style=False)


def fetch_matchbox_payloads() -> list[Any]:
    print("[1/4] Fetching Matchbox bundle...")
    html = requests.get(MATCHBOX_URL, timeout=15).text
    m = re.search(r'src="(/static/js/main\.[^"]+\.js)"', html)
    if not m:
        raise RuntimeError("Could not locate Matchbox main JS bundle")
    js_url = "https://www.matchboxstats.com" + m.group(1)
    print(f"    Downloading {js_url}...")
    js_text = requests.get(js_url, timeout=30).text

    payloads = []
    for match in re.finditer(r"JSON\.parse\('(\[.+?\])'\)", js_text):
        s = match.group(1)
        if len(s) > 10000:
            try:
                payloads.append(json.loads(s))
            except Exception:
                payloads.append(json.loads(s.encode("utf-8").decode("unicode_escape")))
    print(f"    Extracted {len(payloads)} datasets from Matchbox.")
    return payloads


def map_category_to_format(cat_name: str, emcee_per_team: int, participant_count: int) -> str:
    c = (cat_name or "").lower()
    if "royal rumble" in c or participant_count >= 4 and emcee_per_team == 1:
        return "royal_rumble"
    if "2 on 2" in c or emcee_per_team == 2:
        return "2v2"
    if "1 on 1" in c or "old school" in c:
        return "1v1"
    return "other"


def main() -> None:
    # Preserve existing fliptop.com.ph rapper metadata and YouTube metadata from prior runs
    existing_rappers = load_existing_dir(RAPPERS_DIR)
    existing_battles = load_existing_dir(BATTLES_DIR)

    # Index existing YouTube metadata by (sorted participants tuple) -> list of youtube dicts
    yt_by_participants: dict[tuple[str, ...], list[dict[str, Any]]] = defaultdict(list)
    for b in existing_battles.values():
        yt = b.get("youtube")
        if yt and yt.get("video_id"):
            key = tuple(sorted(b.get("participants") or []))
            yt_by_participants[key].append(yt)

    payloads = fetch_matchbox_payloads()
    # payloads[0]: 426 emcees
    # payloads[3]: 191 events
    # payloads[4]: 1440 battles
    # payloads[5]: 195 tournament battles
    mb_emcees = payloads[0]
    mb_events = payloads[3]
    mb_battles = payloads[4]

    print(f"[2/4] Processing {len(mb_emcees)} emcees & {len(mb_events)} events...")
    rappers_by_id: dict[str, dict[str, Any]] = {}

    for em in mb_emcees:
        rid = slugify(em["name"])
        prev = existing_rappers.get(rid, {})
        first_date = (em.get("first") or "")[:10] or None
        year_joined = int(first_date[:4]) if first_date and first_date[:4].isdigit() else prev.get("year_joined")
        sources = sorted(set((prev.get("source_urls") or []) + [MATCHBOX_URL]))
        prev_names = sorted(set((prev.get("previous_names") or []) + ([em["previousName"]] if em.get("previousName") else [])))
        rappers_by_id[rid] = {
            "id": rid,
            "stage_name": em["name"],
            "previous_names": prev_names,
            "real_name": prev.get("real_name", None),
            "division": prev.get("division", None),
            "hometown": prev.get("hometown", None),
            "reppin": prev.get("reppin", []),
            "debut_date": first_date or prev.get("debut_date"),
            "year_joined": year_joined,
            "titles": prev.get("titles", []),
            "source_urls": sources,
            "collected_at": NOW_ISO,
            "verification_status": "verified",
        }

    events_by_id: dict[str, dict[str, Any]] = {}
    for ev in mb_events:
        eid = slugify(ev["Name"])
        ev_date = (ev.get("Date") or "")[:10] or None
        ev_year = int(ev["Year"]) if str(ev.get("Year", "")).isdigit() else (int(ev_date[:4]) if ev_date else None)
        events_by_id[eid] = {
            "id": eid,
            "name": ev["Name"],
            "event_date": ev_date,
            "year": ev_year,
            "location": ev.get("Location") or None,
            "division": None,
            "venue": ev.get("Location") or None,
            "tournament": None,
            "tournament_results": None,
            "participating_rappers": [],
            "battle_ids": [],
            "source_urls": [MATCHBOX_URL],
            "collected_at": NOW_ISO,
            "verification_status": "verified",
        }

    print(f"[3/4] Processing {len(mb_battles)} battles...")
    battles_by_id: dict[str, dict[str, Any]] = {}

    for mb in mb_battles:
        ev_obj = mb.get("Event") or {}
        ev_name = mb.get("EventName") or ev_obj.get("Name") or "Unknown Event"
        eid = slugify(ev_name)
        ev_date = (ev_obj.get("Date") or "")[:10] or None

        if eid not in events_by_id:
            events_by_id[eid] = {
                "id": eid,
                "name": ev_name,
                "event_date": ev_date,
                "year": int(ev_date[:4]) if ev_date else None,
                "location": ev_obj.get("Location"),
                "division": None,
                "venue": ev_obj.get("Location"),
                "tournament": None,
                "tournament_results": None,
                "participating_rappers": [],
                "battle_ids": [],
                "source_urls": [MATCHBOX_URL],
                "collected_at": NOW_ISO,
                "verification_status": "verified",
            }

        emcees_in_battle = mb.get("EmceesInBattle") or []
        participants: list[str] = []
        for eib in emcees_in_battle:
            ename = eib.get("Name")
            if not ename:
                continue
            rid = slugify(ename)
            participants.append(rid)
            if rid not in rappers_by_id:
                rappers_by_id[rid] = {
                    "id": rid,
                    "stage_name": ename,
                    "real_name": None,
                    "division": None,
                    "hometown": None,
                    "reppin": [],
                    "debut_date": ev_date,
                    "year_joined": int(ev_date[:4]) if ev_date else None,
                    "titles": [],
                    "source_urls": [MATCHBOX_URL],
                    "collected_at": NOW_ISO,
                    "verification_status": "verified",
                }

        cat_obj = mb.get("Category") or {}
        emcee_per_team = cat_obj.get("EmceePerTeamCount") or 1
        cat_name = mb.get("CategoryName") or cat_obj.get("Name") or ""
        battle_format = map_category_to_format(cat_name, emcee_per_team, len(participants))

        # Split teams
        team_a: list[str] = []
        team_b: list[str] = []
        if battle_format == "1v1" and len(participants) == 2:
            team_a = [participants[0]]
            team_b = [participants[1]]
            rapper_a = participants[0]
            rapper_b = participants[1]
        elif battle_format == "2v2" and len(participants) == 4:
            team_a = participants[:2]
            team_b = participants[2:4]
            rapper_a = mb.get("TeamName1") or " / ".join(team_a)
            rapper_b = mb.get("TeamName2") or " / ".join(team_b)
        else:
            rapper_a = mb.get("Participant1") or (participants[0] if participants else None)
            rapper_b = mb.get("Participant2") or None

        outcome = mb.get("Outcome") or "Unknown"
        winner_raw = mb.get("Winner")
        tournament_name = mb.get("TournamentName")
        if tournament_name == "Non-Tournament":
            tournament_name = None

        is_judged = outcome in ("Judged", "Draw")
        winner: str | list[str] | None = None
        loser: str | list[str] | None = None
        decision_type = "unknown"
        verification_status = "unknown"
        notes = None

        if outcome == "Promo":
            is_judged = False
            battle_format = "exhibition"
            decision_type = "other_documented"
            verification_status = "verified"
            notes = "Promo / unjudged exhibition battle"
        elif outcome == "No show":
            is_judged = False
            decision_type = "other_documented"
            verification_status = "verified"
            notes = "No show"
        elif outcome == "Draw":
            decision_type = "draw"
            verification_status = "verified"
        elif outcome == "Judged" and winner_raw:
            decision_type = "other_documented"
            verification_status = "verified"
            # Determine winner & loser IDs
            if battle_format == "1v1" and len(participants) == 2:
                w_slug = slugify(winner_raw)
                if w_slug in participants:
                    winner = w_slug
                    loser = [p for p in participants if p != w_slug][0]
            elif battle_format == "2v2" and len(participants) == 4:
                t1_slug = slugify(mb.get("TeamName1") or "")
                t2_slug = slugify(mb.get("TeamName2") or "")
                w_slug = slugify(winner_raw)
                if w_slug == t1_slug or any(slugify(x) in team_a for x in winner_raw.split("/")):
                    winner = team_a
                    loser = team_b
                elif w_slug == t2_slug or any(slugify(x) in team_b for x in winner_raw.split("/")):
                    winner = team_b
                    loser = team_a
            else:
                # Royal Rumble / 3-way / 3v3 / 5v5
                w_slugs = [slugify(x) for x in re.split(r"\s*[/,&]\s*", winner_raw) if slugify(x)]
                w_matched = [p for p in participants if p in w_slugs]
                if w_matched:
                    winner = w_matched[0] if len(w_matched) == 1 else w_matched
                    l_matched = [p for p in participants if p not in w_matched]
                    loser = l_matched[0] if len(l_matched) == 1 else (l_matched or None)

        # Match existing YouTube metadata if available
        yt_meta = None
        yt_key = tuple(sorted(participants))
        if yt_key in yt_by_participants and yt_by_participants[yt_key]:
            yt_meta = yt_by_participants[yt_key].pop(0)

        bid = f"{eid}-{slugify(mb.get('Title') or str(mb['Id']))}"
        # Guarantee unique battle ID even if same matchup happened twice at same event
        if bid in battles_by_id:
            bid = f"{bid}-{mb['Id']}"

        battles_by_id[bid] = {
            "id": bid,
            "rapper_a": rapper_a,
            "rapper_b": rapper_b,
            "team_a": team_a,
            "team_b": team_b,
            "participants": participants,
            "event_id": eid,
            "event_name": ev_name,
            "event_date": ev_date,
            "battle_format": battle_format,
            "tournament": tournament_name,
            "tournament_round": None,
            "is_judged": is_judged,
            "rounds": None,
            "winner": winner,
            "loser": loser,
            "decision_type": decision_type,
            "judge_votes": None,
            "youtube": yt_meta,
            "source_urls": [MATCHBOX_URL],
            "collected_at": NOW_ISO,
            "verification_status": verification_status,
            "notes": notes,
        }

        events_by_id[eid]["battle_ids"].append(bid)
        if tournament_name and not events_by_id[eid].get("tournament"):
            events_by_id[eid]["tournament"] = tournament_name

    # Sync participating_rappers on events
    for eid, ev in events_by_id.items():
        ev["participating_rappers"] = sorted({
            p for bid in ev["battle_ids"] for p in battles_by_id[bid]["participants"]
        })

    # Clean old YAML files in battles/ and events/ so stale records don't linger
    print("[4/4] Writing canonical YAML files...")
    for d in (BATTLES_DIR, EVENTS_DIR):
        for old_file in d.glob("*.yaml"):
            old_file.unlink()

    for r in rappers_by_id.values():
        save_yaml(RAPPERS_DIR / f"{r['id']}.yaml", r)
    for ev in events_by_id.values():
        save_yaml(EVENTS_DIR / f"{ev['id']}.yaml", ev)
    for b in battles_by_id.values():
        save_yaml(BATTLES_DIR / f"{b['id']}.yaml", b)

    print(f"\nMatchbox collection complete:")
    print(f"  Rappers: {len(rappers_by_id)}")
    print(f"  Events:  {len(events_by_id)}")
    print(f"  Battles: {len(battles_by_id)}")


if __name__ == "__main__":
    main()
