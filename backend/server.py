import json
import math
import os
import sys
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

import numpy as np
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BASE_DIR)

FULL_EXPORT_PATH = os.path.join(BASE_DIR, "data", "power_bi_tower_ops_export.csv")
SAMPLE_OUTPUT_PATH = os.path.join(BASE_DIR, "data", "FULL_telecom_dataset.csv")
FRONTEND_DIST_DIR = os.path.join(BASE_DIR, "frontend", "dist")

PORT = int(os.environ.get("PORT", "8000"))


class TelemetryStore:
    """Thread-safe in-memory analytical store backed by the processed telecom CSV."""

    def __init__(self):
        self._lock = threading.RLock()
        self.df = pd.DataFrame()
        self.dataset_name = ""
        self.loaded_at = ""
        self.load_data()

    def load_data(self):
        with self._lock:
            path = FULL_EXPORT_PATH if os.path.exists(FULL_EXPORT_PATH) else SAMPLE_OUTPUT_PATH
            use_cols = [
                "id", "radio", "mcc", "mnc", "tac", "cid", "lon", "lat", "range",
                "country", "network", "drop_calls", "total_calls", "drop_rate",
                "avg_load", "signal_strength", "speed", "latency", "qoe",
                "coverage_gap", "signal_quality", "tower_status", "priority",
                "maintenance_type", "maintenance_date", "labor_cost_egp",
                "parts_cost_egp", "downtime_hours", "vendor", "notes",
            ]

            header = pd.read_csv(path, nrows=0)
            col_map = {c.strip().lower(): c for c in header.columns}
            actual_cols = [col_map[c] for c in use_cols if c in col_map]

            df = pd.read_csv(path, usecols=actual_cols, low_memory=False)
            df.columns = df.columns.str.strip().str.lower()

            df["maint_year"] = pd.to_numeric(
                df["maintenance_date"].astype(str).str.slice(0, 4), errors="coerce"
            ).fillna(0).astype(int)
            df["coverage_gap"] = df["coverage_gap"].astype(str).str.lower().isin(["1", "true", "yes"])
            df["notes"] = df["notes"].fillna("").astype(str)
            df["total_cost_egp"] = df["labor_cost_egp"].fillna(0) + df["parts_cost_egp"].fillna(0)

            self.df = df
            self.dataset_name = os.path.basename(path)
            self.loaded_at = datetime.now(timezone.utc).isoformat()
            print(f"[Backend] Loaded {len(self.df):,} rows from {self.dataset_name}")

    def filter_df(self, params: dict) -> pd.DataFrame:
        df = self.df
        mappings = {
            "network": "network",
            "radio": "radio",
            "tower_status": "tower_status",
            "vendor": "vendor",
            "maintenance_type": "maintenance_type",
            "priority": "priority",
            "signal_quality": "signal_quality",
        }
        for q_key, col in mappings.items():
            val = params.get(q_key, [None])[0]
            if val and val != "All":
                df = df[df[col] == val]

        year_val = params.get("year", [None])[0]
        if year_val and year_val != "All":
            try:
                df = df[df["maint_year"] == int(year_val)]
            except ValueError:
                pass
        return df

    def get_filters(self) -> dict:
        df = self.df
        years = sorted([int(y) for y in df["maint_year"].unique() if y > 0])
        return {
            "networks": sorted(df["network"].dropna().unique().tolist()),
            "radios": sorted(df["radio"].dropna().unique().tolist()),
            "tower_statuses": ["Healthy", "Warning", "Critical", "Down"],
            "vendors": sorted(df["vendor"].dropna().unique().tolist()),
            "maintenance_types": ["preventive", "predictive", "emergency"],
            "priorities": ["P1", "P2", "P3"],
            "signal_qualities": ["Excellent", "Good", "Fair", "Poor", "Very Poor"],
            "years": years,
        }

    def get_dashboard(self, params: dict) -> dict:
        df = self.filter_df(params)
        n = len(df)
        if n == 0:
            return {
                "kpis": {
                    "total_records": 0, "unique_cids": 0, "healthy_count": 0,
                    "healthy_pct": 0, "warning_count": 0, "critical_count": 0,
                    "down_count": 0, "avg_drop_rate": 0, "avg_qoe": 0,
                    "avg_signal_strength": 0, "avg_speed": 0, "avg_latency": 0,
                    "total_labor_cost": 0, "total_parts_cost": 0,
                    "total_maintenance_cost": 0, "total_downtime_hours": 0,
                    "coverage_gap_count": 0, "coverage_gap_pct": 0, "total_calls": 0,
                },
                "status_distribution": [],
                "priority_distribution": [],
                "vendor_performance": [],
                "network_breakdown": [],
                "radio_breakdown": [],
                "maintenance_types": [],
                "signal_quality": [],
                "cost_trend": [],
                "coverage_gaps_by_network": [],
                "drop_rate_buckets": [],
                "root_causes": [],
            }

        status_counts = df["tower_status"].value_counts()
        healthy_c = int(status_counts.get("Healthy", 0))
        warning_c = int(status_counts.get("Warning", 0))
        critical_c = int(status_counts.get("Critical", 0))
        down_c = int(status_counts.get("Down", 0))
        gap_c = int(df["coverage_gap"].sum())

        kpis = {
            "total_records": int(n),
            "unique_cids": int(df["cid"].nunique()),
            "healthy_count": healthy_c,
            "healthy_pct": round((healthy_c / n) * 100, 2),
            "warning_count": warning_c,
            "critical_count": critical_c,
            "down_count": down_c,
            "avg_drop_rate": round(float(df["drop_rate"].mean()), 2),
            "avg_qoe": round(float(df["qoe"].mean()), 2),
            "avg_signal_strength": round(float(df["signal_strength"].mean()), 1),
            "avg_speed": round(float(df["speed"].mean()), 1),
            "avg_latency": round(float(df["latency"].mean()), 1),
            "total_labor_cost": round(float(df["labor_cost_egp"].sum()), 0),
            "total_parts_cost": round(float(df["parts_cost_egp"].sum()), 0),
            "total_maintenance_cost": round(float(df["total_cost_egp"].sum()), 0),
            "total_downtime_hours": round(float(df["downtime_hours"].sum()), 1),
            "coverage_gap_count": gap_c,
            "coverage_gap_pct": round((gap_c / n) * 100, 2),
            "total_calls": int(df["total_calls"].sum()),
        }

        status_order = ["Healthy", "Warning", "Critical", "Down"]
        status_dist = [
            {
                "status": s,
                "count": int(status_counts.get(s, 0)),
                "pct": round((int(status_counts.get(s, 0)) / n) * 100, 2),
            }
            for s in status_order
            if status_counts.get(s, 0) > 0
        ]

        prio_counts = df["priority"].value_counts()
        priority_dist = [
            {
                "priority": p,
                "count": int(prio_counts.get(p, 0)),
                "pct": round((int(prio_counts.get(p, 0)) / n) * 100, 2),
            }
            for p in ["P1", "P2", "P3"]
            if prio_counts.get(p, 0) > 0
        ]

        v_grp = df.groupby("vendor", as_index=False).agg(
            labor_cost=("labor_cost_egp", "sum"),
            parts_cost=("parts_cost_egp", "sum"),
            total_cost=("total_cost_egp", "sum"),
            downtime_hours=("downtime_hours", "sum"),
            tower_count=("cid", "count"),
            avg_drop_rate=("drop_rate", "mean"),
        ).sort_values("total_cost", ascending=False)
        vendor_perf = [
            {
                "vendor": r["vendor"],
                "labor_cost": round(float(r["labor_cost"]), 0),
                "parts_cost": round(float(r["parts_cost"]), 0),
                "total_cost": round(float(r["total_cost"]), 0),
                "downtime_hours": round(float(r["downtime_hours"]), 1),
                "tower_count": int(r["tower_count"]),
                "avg_drop_rate": round(float(r["avg_drop_rate"]), 2),
            }
            for _, r in v_grp.iterrows()
        ]

        net_grp = df.groupby("network", as_index=False).agg(
            tower_count=("cid", "count"),
            avg_qoe=("qoe", "mean"),
            avg_drop_rate=("drop_rate", "mean"),
            total_cost=("total_cost_egp", "sum"),
            downtime_hours=("downtime_hours", "sum"),
        ).sort_values("tower_count", ascending=False)
        net_healthy = df[df["tower_status"] == "Healthy"].groupby("network")["cid"].count()
        net_alerts = df[df["tower_status"].isin(["Critical", "Down"])].groupby("network")["cid"].count()
        network_breakdown = [
            {
                "network": r["network"],
                "tower_count": int(r["tower_count"]),
                "healthy_count": int(net_healthy.get(r["network"], 0)),
                "alert_count": int(net_alerts.get(r["network"], 0)),
                "avg_qoe": round(float(r["avg_qoe"]), 2),
                "avg_drop_rate": round(float(r["avg_drop_rate"]), 2),
                "total_cost": round(float(r["total_cost"]), 0),
                "downtime_hours": round(float(r["downtime_hours"]), 1),
            }
            for _, r in net_grp.iterrows()
        ]

        rad_grp = df.groupby("radio", as_index=False).agg(
            count=("cid", "count"),
            avg_speed=("speed", "mean"),
            avg_latency=("latency", "mean"),
            avg_qoe=("qoe", "mean"),
        ).sort_values("count", ascending=False)
        radio_breakdown = [
            {
                "radio": r["radio"],
                "count": int(r["count"]),
                "avg_speed": round(float(r["avg_speed"]), 1),
                "avg_latency": round(float(r["avg_latency"]), 1),
                "avg_qoe": round(float(r["avg_qoe"]), 2),
            }
            for _, r in rad_grp.iterrows()
        ]

        m_grp = df.groupby("maintenance_type", as_index=False).agg(
            count=("cid", "count"),
            labor_cost=("labor_cost_egp", "sum"),
            parts_cost=("parts_cost_egp", "sum"),
            downtime_hours=("downtime_hours", "sum"),
        ).sort_values("count", ascending=False)
        maintenance_types = [
            {
                "type": r["maintenance_type"],
                "count": int(r["count"]),
                "pct": round((int(r["count"]) / n) * 100, 2),
                "labor_cost": round(float(r["labor_cost"]), 0),
                "parts_cost": round(float(r["parts_cost"]), 0),
                "downtime_hours": round(float(r["downtime_hours"]), 1),
            }
            for _, r in m_grp.iterrows()
        ]

        sig_order = ["Excellent", "Good", "Fair", "Poor", "Very Poor"]
        s_grp = df.groupby("signal_quality", as_index=False).agg(
            count=("cid", "count"),
            avg_qoe=("qoe", "mean"),
            avg_signal=("signal_strength", "mean"),
        )
        s_map = {r["signal_quality"]: r for _, r in s_grp.iterrows()}
        signal_quality = [
            {
                "quality": q,
                "count": int(s_map[q]["count"]),
                "avg_qoe": round(float(s_map[q]["avg_qoe"]), 2),
                "avg_signal": round(float(s_map[q]["avg_signal"]), 1),
            }
            for q in sig_order
            if q in s_map
        ]

        t_grp = df[df["maint_year"] > 0].groupby("maint_year", as_index=False).agg(
            labor_cost=("labor_cost_egp", "sum"),
            parts_cost=("parts_cost_egp", "sum"),
            total_cost=("total_cost_egp", "sum"),
            downtime_hours=("downtime_hours", "sum"),
            incidents=("cid", "count"),
        ).sort_values("maint_year")
        cost_trend = [
            {
                "year": int(r["maint_year"]),
                "labor_cost": round(float(r["labor_cost"]), 0),
                "parts_cost": round(float(r["parts_cost"]), 0),
                "total_cost": round(float(r["total_cost"]), 0),
                "downtime_hours": round(float(r["downtime_hours"]), 1),
                "incidents": int(r["incidents"]),
            }
            for _, r in t_grp.iterrows()
        ]

        gap_grp = df.groupby("network", as_index=False).agg(
            total_cells=("cid", "count"),
            gap_cells=("coverage_gap", "sum"),
        ).sort_values("gap_cells", ascending=False)
        coverage_gaps_by_network = [
            {
                "network": r["network"],
                "gap_cells": int(r["gap_cells"]),
                "gap_pct": round((int(r["gap_cells"]) / max(1, int(r["total_cells"]))) * 100, 2),
            }
            for _, r in gap_grp.iterrows()
        ]

        bins = [-0.01, 1, 2, 5, 10, 101]
        labels = ["0-1%", "1-2%", "2-5%", "5-10%", "10%+"]
        bucket_counts = pd.cut(df["drop_rate"], bins=bins, labels=labels).value_counts()
        drop_rate_buckets = [
            {"bucket": lbl, "count": int(bucket_counts.get(lbl, 0))}
            for lbl in labels
        ]

        notes_df = df[df["notes"].str.len() > 0]
        if len(notes_df) > 0:
            rc_grp = notes_df.groupby("notes", as_index=False).agg(
                incidents=("cid", "count"),
                downtime_hours=("downtime_hours", "sum"),
            ).sort_values("incidents", ascending=False).head(8)
            root_causes = [
                {
                    "cause": r["notes"],
                    "incidents": int(r["incidents"]),
                    "downtime_hours": round(float(r["downtime_hours"]), 1),
                }
                for _, r in rc_grp.iterrows()
            ]
        else:
            root_causes = []

        return {
            "kpis": kpis,
            "status_distribution": status_dist,
            "priority_distribution": priority_dist,
            "vendor_performance": vendor_perf,
            "network_breakdown": network_breakdown,
            "radio_breakdown": radio_breakdown,
            "maintenance_types": maintenance_types,
            "signal_quality": signal_quality,
            "cost_trend": cost_trend,
            "coverage_gaps_by_network": coverage_gaps_by_network,
            "drop_rate_buckets": drop_rate_buckets,
            "root_causes": root_causes,
        }

    def get_map_towers(self, params: dict) -> dict:
        df = self.filter_df(params)
        limit = min(int(params.get("limit", ["600"])[0]), 2000)
        total = len(df)
        if total == 0:
            return {"total_matching": 0, "returned": 0, "towers": []}

        # Prioritize showing Down/Critical/Warning towers alongside Healthy sample
        if total > limit:
            frames = []
            for st, frac in [("Down", 0.2), ("Critical", 0.25), ("Warning", 0.25), ("Healthy", 0.3)]:
                sub = df[df["tower_status"] == st]
                take = min(len(sub), max(1, int(limit * frac)))
                if len(sub) > 0:
                    frames.append(sub.sample(n=take, random_state=42))
            sampled = pd.concat(frames).head(limit)
        else:
            sampled = df

        cols = [
            "id", "cid", "tac", "lat", "lon", "network", "radio", "tower_status",
            "signal_quality", "drop_rate", "qoe", "vendor", "priority", "range",
            "coverage_gap", "maintenance_type", "downtime_hours", "labor_cost_egp",
        ]
        records = sampled[cols].copy()
        records["drop_rate"] = records["drop_rate"].round(2)
        records["qoe"] = records["qoe"].round(2)
        records["downtime_hours"] = records["downtime_hours"].round(1)
        return {
            "total_matching": int(total),
            "returned": len(records),
            "towers": records.to_dict(orient="records"),
        }

    def get_towers_table(self, params: dict) -> dict:
        df = self.filter_df(params)
        search = (params.get("search", [""])[0] or "").strip().lower()
        if search:
            mask = (
                df["cid"].astype(str).str.contains(search, na=False)
                | df["vendor"].astype(str).str.lower().str.contains(search, na=False)
                | df["network"].astype(str).str.lower().str.contains(search, na=False)
                | df["notes"].astype(str).str.lower().str.contains(search, na=False)
            )
            df = df[mask]

        sort_by = params.get("sort_by", ["drop_rate"])[0]
        sort_dir = params.get("sort_dir", ["desc"])[0]
        allowed_sorts = {
            "cid", "network", "radio", "tower_status", "priority",
            "drop_rate", "qoe", "signal_strength", "downtime_hours", "labor_cost_egp",
        }
        if sort_by in allowed_sorts:
            df = df.sort_values(sort_by, ascending=(sort_dir == "asc"))

        page = max(1, int(params.get("page", ["1"])[0]))
        page_size = min(100, max(5, int(params.get("page_size", ["15"])[0])))
        total = len(df)
        total_pages = max(1, math.ceil(total / page_size))
        start = (page - 1) * page_size
        slice_df = df.iloc[start : start + page_size].copy()

        cols = [
            "id", "cid", "tac", "network", "radio", "lat", "lon", "range",
            "tower_status", "priority", "signal_quality", "signal_strength",
            "drop_rate", "qoe", "speed", "latency", "vendor", "maintenance_type",
            "maintenance_date", "labor_cost_egp", "parts_cost_egp",
            "downtime_hours", "coverage_gap", "notes",
        ]
        slice_df = slice_df[cols]
        for c in ["drop_rate", "qoe", "speed", "latency"]:
            slice_df[c] = slice_df[c].round(2)
        slice_df["maintenance_date"] = slice_df["maintenance_date"].astype(str).str.slice(0, 10)

        return {
            "page": page,
            "page_size": page_size,
            "total": int(total),
            "total_pages": int(total_pages),
            "items": slice_df.to_dict(orient="records"),
        }


store = TelemetryStore()


class TowerPulseHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, data: dict, status: int = 200):
        payload = json.dumps(data, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_OPTIONS(self):
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        params = parse_qs(parsed.query)

        try:
            if path == "/api/health":
                self._send_json({
                    "status": "ok",
                    "dataset": store.dataset_name,
                    "total_rows": int(len(store.df)),
                    "loaded_at": store.loaded_at,
                })
            elif path == "/api/filters":
                self._send_json(store.get_filters())
            elif path == "/api/dashboard":
                self._send_json(store.get_dashboard(params))
            elif path == "/api/towers/map":
                self._send_json(store.get_map_towers(params))
            elif path == "/api/towers":
                self._send_json(store.get_towers_table(params))
            elif path == "/api/schema":
                self._send_json({
                    "fact_table": "Fact_Cell_Performance",
                    "dimensions": ["Dim_Network", "Dim_Tower", "Dim_Maintenance", "Dim_Date"],
                    "etl_stages": ["Extract (CSV)", "Transform (KPIs & Classifications)", "Load (Analytical Export / Star Schema)"],
                })
            else:
                self._serve_static(path)
        except Exception as exc:
            self._send_json({"error": str(exc)}, status=500)

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/pipeline/run":
            try:
                t0 = time.time()
                from src.config import COLUMNS_TO_DROP, INPUT_FILE, OUTPUT_FILE, TARGET_COUNTRY
                from src.extract import DataExtractor
                from src.load import DataLoader
                from src.transform import DataTransformer

                extractor = DataExtractor(INPUT_FILE)
                raw = extractor.extract_csv()
                transformer = DataTransformer(raw, TARGET_COUNTRY, COLUMNS_TO_DROP)
                clean = transformer.execute_pipeline()
                loader = DataLoader(clean)
                loader.save_to_csv(OUTPUT_FILE)
                store.load_data()
                elapsed = round(time.time() - t0, 2)
                self._send_json({
                    "status": "completed",
                    "processed_sample_rows": int(len(clean)),
                    "active_dataset": store.dataset_name,
                    "active_rows": int(len(store.df)),
                    "elapsed_seconds": elapsed,
                })
            except Exception as exc:
                self._send_json({"status": "error", "error": str(exc)}, status=500)
        else:
            self._send_json({"error": "Not found"}, status=404)

    def _serve_static(self, req_path: str):
        if not os.path.isdir(FRONTEND_DIST_DIR):
            self._send_json({"error": "Endpoint not found"}, status=404)
            return

        rel = req_path.lstrip("/") or "index.html"
        target = os.path.normpath(os.path.join(FRONTEND_DIST_DIR, rel))
        if not target.startswith(FRONTEND_DIST_DIR) or not os.path.isfile(target):
            target = os.path.join(FRONTEND_DIST_DIR, "index.html")

        if not os.path.isfile(target):
            self._send_json({"error": "Frontend build not found"}, status=404)
            return

        ext = os.path.splitext(target)[1].lower()
        mime = {
            ".html": "text/html; charset=utf-8",
            ".js": "application/javascript; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".svg": "image/svg+xml",
            ".png": "image/png",
            ".json": "application/json",
        }.get(ext, "application/octet-stream")

        with open(target, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), TowerPulseHandler)
    print(f"Tower Pulse Backend API running on http://localhost:{PORT}")
    server.serve_forever()
