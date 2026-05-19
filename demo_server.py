#!/usr/bin/env python3
"""Local AdLume Vision MVP demo server.

This is intentionally local-only. It serves the static mockup and exposes a
small API that turns the AdLume demo data into an audit, a plan, and a persisted
decision log. It does not call Meta, Google, GTM, Slack, AWS, or any provider.
"""

from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parent
DEMO_DIR = ROOT / "demo"
INPUT_PATH = DEMO_DIR / "adlume_input.json"
STATE_DIR = DEMO_DIR / "state"
LATEST_AUDIT_PATH = STATE_DIR / "latest_audit.json"
DECISION_LOG_PATH = STATE_DIR / "decision_log.jsonl"


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def load_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


def number_or_none(value: Any) -> float | int | None:
    if value in ("", None):
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    if parsed.is_integer():
        return int(parsed)
    return parsed


def apply_overrides(data: dict[str, Any], overrides: dict[str, Any]) -> dict[str, Any]:
    meta = data["sources"]["meta_ads"]
    tracking = data["sources"]["tracking"]

    for field, key in [
        ("spend_pln", "meta_spend_pln"),
        ("clicks", "meta_clicks"),
        ("start_trials", "meta_start_trials"),
    ]:
        if key in overrides:
            meta[field] = number_or_none(overrides.get(key))

    if "quality_join_confirmed" in overrides:
        tracking["quality_join_confirmed"] = bool(overrides["quality_join_confirmed"])

    return data


def build_audit(data: dict[str, Any]) -> dict[str, Any]:
    meta = data["sources"]["meta_ads"]
    tracking = data["sources"]["tracking"]
    goal = data["goal"]

    spend = number_or_none(meta.get("spend_pln"))
    clicks = number_or_none(meta.get("clicks"))
    trials = number_or_none(meta.get("start_trials"))
    target_cpt = number_or_none(goal.get("target_cost_per_trial_pln")) or 100
    budget_cap = number_or_none(meta.get("budget_cap_pln")) or 0

    missing_data: list[str] = []
    if spend is None:
        missing_data.append("Meta spend")
    if clicks is None:
        missing_data.append("Meta clicks")
    if trials is None:
        missing_data.append("Start Trial count")
    if not tracking.get("quality_join_confirmed"):
        missing_data.append("Join Meta spend/clicks -> Start Trial quality")

    rules: list[dict[str, Any]] = []
    cost_per_trial = None

    if spend is None or trials is None:
        primary_blocker = "Brakuje pełnego połączenia spend -> Start Trial."
        verdict = "Nie skalować jeszcze. Najpierw domknąć tracking clarity."
        confidence = "medium" if tracking.get("event_confirmed") else "low"
        rules.append({
            "id": "tracking_unknown",
            "status": "fail",
            "why": "Nie mamy kompletu danych potrzebnych do decyzji o budżecie."
        })
    elif spend > 0 and trials == 0:
        primary_blocker = "Kampania wydaje budżet, ale nie dowozi Start Trial."
        verdict = "Nie skalować. Przygotować iterację kreacji/oferty albo stop testu."
        confidence = "high" if tracking.get("quality_join_confirmed") else "medium"
        rules.append({
            "id": "spend_without_trial",
            "status": "fail",
            "why": "Spend > 0 i Start Trial = 0."
        })
    else:
        cost_per_trial = round(float(spend) / float(trials), 2) if trials else None
        if cost_per_trial is not None and cost_per_trial <= target_cpt:
            primary_blocker = "Sygnał wygląda obiecująco, ale write nadal wymaga zgody."
            verdict = "Przygotować decyzję: utrzymać strukturę i zwiększyć test tylko po zatwierdzeniu."
            confidence = "high" if tracking.get("quality_join_confirmed") else "medium"
            rules.append({
                "id": "cost_per_trial_ok",
                "status": "pass",
                "why": f"Cost per Start Trial = {cost_per_trial} PLN przy celu {target_cpt} PLN."
            })
        else:
            primary_blocker = "Cost per Start Trial przekracza próg testu."
            verdict = "Nie skalować. Przygotować iterację albo kill decision."
            confidence = "high" if tracking.get("quality_join_confirmed") else "medium"
            rules.append({
                "id": "cost_per_trial_high",
                "status": "fail",
                "why": f"Cost per Start Trial = {cost_per_trial} PLN przy celu {target_cpt} PLN."
            })

    if clicks is not None and clicks == 0 and spend and spend > 0:
        rules.append({
            "id": "spend_without_clicks",
            "status": "fail",
            "why": "Spend > 0 i clicks = 0, więc trzeba sprawdzić źródło danych."
        })

    source_facts = [
        f"Campaign: {meta.get('campaign_name')} with {budget_cap} PLN cap.",
        f"Spend: {spend if spend is not None else '[BRAK DANYCH]'} PLN.",
        f"Clicks: {clicks if clicks is not None else '[BRAK DANYCH]'}.",
        f"Start Trial: {trials if trials is not None else '[BRAK DANYCH]'}.",
        f"Primary event confirmed: {tracking.get('event_confirmed')}.",
        f"Quality join confirmed: {tracking.get('quality_join_confirmed')}."
    ]

    actions = [
        {
            "id": "A1",
            "title": "Domknąć tracking clarity",
            "why": "Bez połączenia spend/clicks -> Start Trial Lumy nie powinien rekomendować skalowania.",
            "tier": "T0",
            "risk": "low",
            "effort": "S",
            "requires_approval": True,
            "status": "proposed"
        },
        {
            "id": "A2",
            "title": "Przygotować decyzję Meta W19",
            "why": "Po uzupełnieniu brakujących danych operator ma wrócić z decyzją: iterate, scale albo kill.",
            "tier": "T1",
            "risk": "medium",
            "effort": "S",
            "requires_approval": True,
            "status": "proposed"
        },
        {
            "id": "A3",
            "title": "Zaplanować następny check",
            "why": "Operator ma wrócić z kolejnym statusem bez ręcznego chodzenia po panelach.",
            "tier": "T0",
            "risk": "low",
            "effort": "S",
            "requires_approval": True,
            "status": "proposed"
        }
    ]

    audit = {
        "audit_id": f"adlume_operator_demo_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}",
        "created_at": utc_now(),
        "client": data["client"],
        "summary": verdict,
        "primary_blocker": primary_blocker,
        "confidence": confidence,
        "cost_per_trial_pln": cost_per_trial,
        "missing_data": missing_data,
        "source_facts": source_facts,
        "rules": rules,
        "actions": actions,
        "operator_log": [
            "Loaded AdLume business context.",
            "Checked Meta W19 decision inputs.",
            "Generated blocker, rules, and three-action plan.",
            "Stopped before write actions and requested approval."
        ],
        "sources": [
            "demo/adlume_input.json",
            "PLAN_OPERACYJNY.md",
            "DECISION_LOG.md",
            "WIEDZA/06_PRODUKT/00_PRODUKT_MASTER.md"
        ]
    }
    write_json(LATEST_AUDIT_PATH, audit)
    return audit


class DemoHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, payload: dict[str, Any], status: HTTPStatus = HTTPStatus.OK) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status.value)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_body(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length == 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self) -> None:  # noqa: N802 - stdlib handler API
        if self.path == "/api/audit/current":
            if LATEST_AUDIT_PATH.exists():
                self.send_json(load_json(LATEST_AUDIT_PATH))
                return
            self.send_json(build_audit(load_json(INPUT_PATH)))
            return
        super().do_GET()

    def do_POST(self) -> None:  # noqa: N802 - stdlib handler API
        if self.path == "/api/audit/run":
            payload = self.read_body()
            data = apply_overrides(load_json(INPUT_PATH), payload)
            self.send_json(build_audit(data))
            return

        if self.path == "/api/decision":
            payload = self.read_body()
            entry = {
                "created_at": utc_now(),
                "audit_id": payload.get("audit_id"),
                "action_id": payload.get("action_id"),
                "decision": payload.get("decision"),
                "note": payload.get("note", "")
            }
            STATE_DIR.mkdir(parents=True, exist_ok=True)
            with DECISION_LOG_PATH.open("a", encoding="utf-8") as handle:
                handle.write(json.dumps(entry, ensure_ascii=False) + "\n")
            self.send_json({"ok": True, "entry": entry})
            return

        self.send_json({"error": "Not found"}, HTTPStatus.NOT_FOUND)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=5187)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()

    server = ThreadingHTTPServer((args.host, args.port), DemoHandler)
    print(f"Serving AdLume Vision MVP at http://{args.host}:{args.port}/")
    print("Local-only demo. No external APIs are called.")
    server.serve_forever()


if __name__ == "__main__":
    main()
