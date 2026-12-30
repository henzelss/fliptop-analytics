#!/usr/bin/env python3
"""
Validates all YAML records against schemas/*.schema.yaml and performs
referential integrity and data-quality checks.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

import jsonschema
import yaml

ROOT = Path(__file__).resolve().parent.parent
SCHEMAS_DIR = ROOT / "schemas"
DATA_DIR = ROOT / "data"


def load_yaml(path: Path) -> Any:
    with path.open("r", encoding="utf-8") as f:
        return yaml.safe_load(f)


def main() -> int:
    rapper_schema = load_yaml(SCHEMAS_DIR / "rapper.schema.yaml")
    battle_schema = load_yaml(SCHEMAS_DIR / "battle.schema.yaml")
    event_schema = load_yaml(SCHEMAS_DIR / "event.schema.yaml")

    errors: list[str] = []
    rappers: dict[str, dict[str, Any]] = {}
    events: dict[str, dict[str, Any]] = {}
    battles: dict[str, dict[str, Any]] = {}

    for p in sorted((DATA_DIR / "rappers").glob("*.yaml")):
        data = load_yaml(p)
        try:
            jsonschema.validate(instance=data, schema=rapper_schema)
        except jsonschema.ValidationError as e:
            errors.append(f"Rapper schema error in {p.name}: {e.message}")
        rappers[data["id"]] = data

    for p in sorted((DATA_DIR / "events").glob("*.yaml")):
        data = load_yaml(p)
        try:
            jsonschema.validate(instance=data, schema=event_schema)
        except jsonschema.ValidationError as e:
            errors.append(f"Event schema error in {p.name}: {e.message}")
        events[data["id"]] = data

    for p in sorted((DATA_DIR / "battles").glob("*.yaml")):
        data = load_yaml(p)
        try:
            jsonschema.validate(instance=data, schema=battle_schema)
        except jsonschema.ValidationError as e:
            errors.append(f"Battle schema error in {p.name}: {e.message}")
        battles[data["id"]] = data

    # Referential integrity & data quality checks
    for bid, b in battles.items():
        if not isinstance(b, dict) or "event_id" not in b or "decision_type" not in b:
            continue
        if b["event_id"] not in events:
            errors.append(f"Battle {bid}: missing event_id '{b['event_id']}'")
        for pid in b.get("participants") or []:
            if pid not in rappers:
                errors.append(f"Battle {bid}: missing participant rapper '{pid}'")
        w = b.get("winner")
        l = b.get("loser")
        if b["decision_type"] == "unknown" and (w is not None or l is not None):
            errors.append(f"Battle {bid}: decision_type is 'unknown' but winner/loser is non-null")
        if isinstance(w, str) and w not in rappers:
            errors.append(f"Battle {bid}: winner '{w}' not in rappers")
        if isinstance(l, str) and l not in rappers:
            errors.append(f"Battle {bid}: loser '{l}' not in rappers")

    for eid, ev in events.items():
        for bid in ev.get("battle_ids") or []:
            if bid not in battles:
                errors.append(f"Event {eid}: missing battle_id '{bid}'")

    if errors:
        print(f"Validation FAILED with {len(errors)} error(s):")
        for err in errors[:30]:
            print("  -", err)
        return 1

    print(
        f"Validation PASSED: {len(rappers)} rappers, {len(events)} events, {len(battles)} battles."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
