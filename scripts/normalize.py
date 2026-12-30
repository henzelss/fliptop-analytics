#!/usr/bin/env python3
"""
Normalizes YAML records, removes non-battle podcast episodes (e.g. EPxx Anygma Machine),
detects/resolves duplicate battles, and syncs event battle_ids/participating_rappers.
"""

from __future__ import annotations

import re
from collections import defaultdict
from pathlib import Path
from typing import Any
import yaml

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAPPERS_DIR = DATA_DIR / "rappers"
EVENTS_DIR = DATA_DIR / "events"
BATTLES_DIR = DATA_DIR / "battles"


def load_all(directory: Path) -> list[tuple[Path, dict[str, Any]]]:
    items = []
    for p in sorted(directory.glob("*.yaml")):
        with p.open("r", encoding="utf-8") as f:
            data = yaml.safe_load(f) or {}
        items.append((p, data))
    return items


def save_yaml(path: Path, data: dict[str, Any]) -> None:
    with path.open("w", encoding="utf-8") as f:
        yaml.safe_dump(data, f, sort_keys=False, allow_unicode=True, default_flow_style=False)


def main() -> None:
    battles = load_all(BATTLES_DIR)
    seen_yt: dict[str, tuple[Path, dict[str, Any]]] = {}
    duplicates_removed = 0
    episodes_removed = 0

    for path, b in battles:
        # Remove Anygma Machine / podcast review episodes (e.g. *-ep05-*)
        if re.search(r"-ep\d+-", b["id"]):
            path.unlink()
            episodes_removed += 1
            continue

        vid = (b.get("youtube") or {}).get("video_id")
        if vid and vid in seen_yt:
            canon_path, canon = seen_yt[vid]
            canon["source_urls"] = sorted(set((canon.get("source_urls") or []) + (b.get("source_urls") or [])))
            if canon.get("verification_status") != "verified" and b.get("verification_status") == "verified":
                for k in ("winner", "loser", "decision_type", "judge_votes", "rounds", "verification_status", "notes"):
                    canon[k] = b.get(k)
            save_yaml(canon_path, canon)
            path.unlink()
            duplicates_removed += 1
        elif vid:
            seen_yt[vid] = (path, b)

    # Rebuild event battle_ids and participating_rappers from surviving battles
    surviving_battles = load_all(BATTLES_DIR)
    event_battles: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for _, b in surviving_battles:
        event_battles[b["event_id"]].append(b)

    for path, ev in load_all(EVENTS_DIR):
        eid = ev["id"]
        blist = event_battles.get(eid, [])
        ev["battle_ids"] = [b["id"] for b in blist]
        ev["participating_rappers"] = sorted({p for b in blist for p in (b.get("participants") or [])})
        save_yaml(path, ev)

    # Normalize empty strings to None
    for directory in (RAPPERS_DIR, BATTLES_DIR, EVENTS_DIR):
        for path, obj in load_all(directory):
            changed = False
            for k, v in list(obj.items()):
                if isinstance(v, str) and v.strip() == "":
                    obj[k] = None
                    changed = True
            if changed:
                save_yaml(path, obj)

    print(
        f"Normalization complete. Duplicates removed: {duplicates_removed}, "
        f"non-battle episodes removed: {episodes_removed}"
    )


if __name__ == "__main__":
    main()
