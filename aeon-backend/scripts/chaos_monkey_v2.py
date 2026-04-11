"""
Aeon Backend - Advanced Stress Test v2
Finds performance bottlenecks by testing concurrency, large payloads,
filtered queries, pagination edge cases, dashboard APIs, and burst traffic.
"""

import random
import time
import json
import requests
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from collections import defaultdict

BASE_URL = "http://localhost:5021/api/v2"

# ── Route definitions with different test scenarios ──────────────────────────
ROUTES = [
    # Basic endpoints
    {"method": "GET", "path": "/health", "weight": 5, "category": "health"},

    # List endpoints — unfiltered (tests estimated count path)
    {"method": "GET", "path": "/alarms", "weight": 10, "category": "list"},
    {"method": "GET", "path": "/clients", "weight": 10, "category": "list"},
    {"method": "GET", "path": "/products", "weight": 8, "category": "list"},
    {"method": "GET", "path": "/releases", "weight": 8, "category": "list"},
    {"method": "GET", "path": "/inventories", "weight": 8, "category": "list"},

    # Filtered queries (tests exact count + search path)
    {"method": "GET", "path": "/alarms?search=alarm", "weight": 5, "category": "search"},
    {"method": "GET", "path": "/alarms?search=a", "weight": 3, "category": "search"},
    {"method": "GET", "path": "/alarms?search=critical", "weight": 3, "category": "search"},
    {"method": "GET", "path": "/inventories?search=item", "weight": 3, "category": "search"},
    {"method": "GET", "path": "/clients?search=client", "weight": 3, "category": "search"},
    {"method": "GET", "path": "/products?search=prod", "weight": 3, "category": "search"},

    # Pagination edge cases
    {"method": "GET", "path": "/alarms?page=1&limit=100", "weight": 3, "category": "pagination"},
    {"method": "GET", "path": "/alarms?page=50&limit=10", "weight": 3, "category": "pagination"},
    {"method": "GET", "path": "/alarms?page=100&limit=100", "weight": 2, "category": "pagination"},
    {"method": "GET", "path": "/inventories?page=1&limit=100", "weight": 2, "category": "pagination"},
    {"method": "GET", "path": "/inventories?page=50&limit=10", "weight": 2, "category": "pagination"},

    # Sorting variations
    {"method": "GET", "path": "/alarms?sortBy=createdAt&sort=asc", "weight": 3, "category": "sort"},
    {"method": "GET", "path": "/alarms?sortBy=createdAt&sort=desc", "weight": 3, "category": "sort"},
    {"method": "GET", "path": "/inventories?sortBy=name&sort=asc", "weight": 2, "category": "sort"},

    # Combined search + pagination + sort
    {"method": "GET", "path": "/alarms?search=alarm&page=2&limit=20&sortBy=createdAt&sort=desc", "weight": 3, "category": "combined"},
    {"method": "GET", "path": "/inventories?search=item&page=1&limit=50&sortBy=name&sort=asc", "weight": 2, "category": "combined"},

    # Filter with JSON body params
    {"method": "GET", "path": '/alarms?filter={"state":"OK"}', "weight": 3, "category": "filter"},
    {"method": "GET", "path": '/alarms?filter={"severity":"CRITICAL"}', "weight": 3, "category": "filter"},
    {"method": "GET", "path": '/alarms?filter={"status":"Enabled"}', "weight": 2, "category": "filter"},
    {"method": "GET", "path": '/inventories?filter={"category":"Electronics"}', "weight": 2, "category": "filter"},

    # Dashboard endpoints — 30d range (primary)
    {"method": "GET", "path": "/dashboards/stats?range=30d", "weight": 8, "category": "dashboard"},
    {"method": "GET", "path": "/dashboards/alarms-dist?range=30d", "weight": 8, "category": "dashboard"},
    {"method": "GET", "path": "/dashboards/resource-usage?range=30d", "weight": 6, "category": "dashboard"},
    {"method": "GET", "path": "/dashboards/incident-trends?range=30d", "weight": 6, "category": "dashboard"},
    {"method": "GET", "path": "/dashboards/availability?range=30d", "weight": 6, "category": "dashboard"},
    {"method": "GET", "path": "/dashboards/daily-volume?range=30d", "weight": 6, "category": "dashboard"},
    # Other ranges
    {"method": "GET", "path": "/dashboards/stats?range=7d", "weight": 3, "category": "dashboard"},
    {"method": "GET", "path": "/dashboards/alarms-dist?range=7d", "weight": 3, "category": "dashboard"},
    {"method": "GET", "path": "/dashboards/incident-trends?range=7d", "weight": 3, "category": "dashboard"},

    # Single record lookups
    {"method": "GET", "path": "/alarms/nonexistent-id", "weight": 3, "category": "detail"},
    {"method": "GET", "path": "/clients/nonexistent-id", "weight": 3, "category": "detail"},

    # Auth endpoints
    {"method": "POST", "path": "/auth/login", "weight": 3, "category": "auth",
     "body": {"email": "test@test.com", "password": "wrong123"}},
    {"method": "POST", "path": "/auth/login", "weight": 2, "category": "auth",
     "body": {"email": "admin@aeon.com", "password": "password123"}},
]

# ── Test phases ──────────────────────────────────────────────────────────────
PHASES = [
    {"name": "Warmup", "workers": 2, "duration": 30, "min_delay": 1.0, "max_delay": 2.0},
    {"name": "Normal Load", "workers": 5, "duration": 60, "min_delay": 0.5, "max_delay": 1.5},
    {"name": "Heavy Load", "workers": 10, "duration": 60, "min_delay": 0.2, "max_delay": 0.8},
    {"name": "Burst", "workers": 20, "duration": 30, "min_delay": 0.05, "max_delay": 0.2},
    {"name": "Cooldown", "workers": 3, "duration": 30, "min_delay": 1.0, "max_delay": 2.0},
]

# ── Stats tracking ───────────────────────────────────────────────────────────
stats = {
    "total": 0,
    "success": 0,
    "client_error": 0,
    "server_error": 0,
    "failed": 0,
    "by_category": defaultdict(lambda: {"count": 0, "success": 0, "fail": 0, "total_time": 0.0, "max_time": 0.0}),
    "by_route": defaultdict(lambda: {"count": 0, "success": 0, "fail": 0, "total_time": 0.0, "max_time": 0.0}),
    "slow_requests": [],
}

SLOW_THRESHOLD = 3.0  # seconds


def weighted_random_route():
    weights = [r["weight"] for r in ROUTES]
    return random.choices(ROUTES, weights=weights, k=1)[0]


def make_request(route):
    method = route["method"]
    url = f"{BASE_URL}{route['path']}"
    body = route.get("body")
    category = route.get("category", "unknown")

    start = time.time()
    try:
        if method == "GET":
            resp = requests.get(url, timeout=15)
        elif method == "POST":
            resp = requests.post(url, json=body, timeout=15)
        else:
            return None

        elapsed = time.time() - start
        code = resp.status_code
        stats["total"] += 1

        cat = stats["by_category"][category]
        cat["count"] += 1
        cat["total_time"] += elapsed
        cat["max_time"] = max(cat["max_time"], elapsed)

        rt = stats["by_route"][route["path"][:80]]
        rt["count"] += 1
        rt["total_time"] += elapsed
        rt["max_time"] = max(rt["max_time"], elapsed)

        if 200 <= code < 400:
            stats["success"] += 1
            cat["success"] += 1
            rt["success"] += 1
        elif 400 <= code < 500:
            stats["client_error"] += 1
            cat["success"] += 1
            rt["success"] += 1
        elif code >= 500:
            stats["server_error"] += 1
            cat["fail"] += 1
            rt["fail"] += 1

        if elapsed > SLOW_THRESHOLD:
            stats["slow_requests"].append({
                "path": route["path"],
                "method": method,
                "status": code,
                "time": round(elapsed, 2),
                "category": category,
            })

        return code, elapsed

    except requests.exceptions.RequestException:
        elapsed = time.time() - start
        stats["total"] += 1
        stats["failed"] += 1

        cat = stats["by_category"][category]
        cat["count"] += 1
        cat["fail"] += 1
        cat["total_time"] += elapsed
        cat["max_time"] = max(cat["max_time"], elapsed)

        rt = stats["by_route"][route["path"][:80]]
        rt["count"] += 1
        rt["fail"] += 1
        rt["total_time"] += elapsed
        rt["max_time"] = max(rt["max_time"], elapsed)

        if elapsed > SLOW_THRESHOLD:
            stats["slow_requests"].append({
                "path": route["path"],
                "method": method,
                "status": "FAIL",
                "time": round(elapsed, 2),
                "category": category,
            })

        return None, elapsed


def worker(end_time, min_delay, max_delay):
    while time.time() < end_time:
        route = weighted_random_route()
        result = make_request(route)

        if result:
            code, elapsed = result
            timestamp = datetime.now().strftime("%H:%M:%S")
            status = code if code else "FAIL"
            indicator = "🟢" if code and code < 400 else "🟡" if code and code < 500 else "🔴"
            time_str = f"{elapsed:.0f}ms" if elapsed < 1 else f"{elapsed:.1f}s"
            print(f"[{timestamp}] {indicator} {route['method']} {route['path'][:60]:<60} {status}  {time_str}")

        time.sleep(random.uniform(min_delay, max_delay))


def print_report():
    print("\n" + "=" * 90)
    print("STRESS TEST REPORT")
    print("=" * 90)

    print(f"\n{'OVERVIEW':─^90}")
    print(f"  Total Requests:  {stats['total']}")
    print(f"  Success (2xx):   {stats['success']}")
    print(f"  Client (4xx):    {stats['client_error']}")
    print(f"  Server (5xx):    {stats['server_error']}")
    print(f"  Failed:          {stats['failed']}")
    if stats['total'] > 0:
        fail_rate = (stats['failed'] + stats['server_error']) / stats['total'] * 100
        print(f"  Failure Rate:    {fail_rate:.1f}%")

    print(f"\n{'PERFORMANCE BY CATEGORY':─^90}")
    print(f"  {'Category':<15} {'Count':>8} {'Avg':>10} {'Max':>10} {'Fail%':>8}")
    print(f"  {'─' * 55}")
    for cat, data in sorted(stats["by_category"].items(), key=lambda x: x[1]["max_time"], reverse=True):
        avg = data["total_time"] / data["count"] * 1000 if data["count"] > 0 else 0
        max_t = data["max_time"] * 1000
        fail_pct = data["fail"] / data["count"] * 100 if data["count"] > 0 else 0
        avg_str = f"{avg:.0f}ms" if avg < 1000 else f"{avg / 1000:.1f}s"
        max_str = f"{max_t:.0f}ms" if max_t < 1000 else f"{max_t / 1000:.1f}s"
        print(f"  {cat:<15} {data['count']:>8} {avg_str:>10} {max_str:>10} {fail_pct:>7.1f}%")

    print(f"\n{'PERFORMANCE BY ROUTE':─^90}")
    print(f"  {'Route':<60} {'Count':>6} {'Avg':>8} {'Max':>8} {'Fail%':>7}")
    print(f"  {'─' * 85}")
    for route, data in sorted(stats["by_route"].items(), key=lambda x: x[1]["max_time"], reverse=True):
        avg = data["total_time"] / data["count"] * 1000 if data["count"] > 0 else 0
        max_t = data["max_time"] * 1000
        fail_pct = data["fail"] / data["count"] * 100 if data["count"] > 0 else 0
        avg_str = f"{avg:.0f}ms" if avg < 1000 else f"{avg / 1000:.1f}s"
        max_str = f"{max_t:.0f}ms" if max_t < 1000 else f"{max_t / 1000:.1f}s"
        print(f"  {route:<60} {data['count']:>6} {avg_str:>8} {max_str:>8} {fail_pct:>6.1f}%")

    if stats["slow_requests"]:
        print(f"\n{'SLOW REQUESTS (>{SLOW_THRESHOLD}s)':─^90}")
        slow_summary = defaultdict(lambda: {"count": 0, "max": 0.0})
        for req in stats["slow_requests"]:
            key = f"{req['method']} {req['path'][:60]}"
            slow_summary[key]["count"] += 1
            slow_summary[key]["max"] = max(slow_summary[key]["max"], req["time"])

        print(f"  {'Request':<60} {'Count':>8} {'Max':>10}")
        print(f"  {'─' * 80}")
        for req, data in sorted(slow_summary.items(), key=lambda x: x[1]["max"], reverse=True)[:15]:
            print(f"  {req:<60} {data['count']:>8} {data['max']:>9.1f}s")
    else:
        print(f"\n  ✅ No requests exceeded {SLOW_THRESHOLD}s threshold")

    print("\n" + "=" * 90)


def main():
    print("=" * 90)
    print("AEON BACKEND — ADVANCED STRESS TEST")
    print(f"Target: {BASE_URL}")
    total_duration = sum(p["duration"] for p in PHASES)
    print(f"Phases: {len(PHASES)} | Total Duration: {total_duration}s")
    print("=" * 90)

    for phase in PHASES:
        print(f"\n{'─' * 90}")
        print(f"Phase: {phase['name']} | Workers: {phase['workers']} | Duration: {phase['duration']}s | Delay: {phase['min_delay']}-{phase['max_delay']}s")
        print(f"{'─' * 90}")

        end_time = time.time() + phase["duration"]

        with ThreadPoolExecutor(max_workers=phase["workers"]) as pool:
            futures = [
                pool.submit(worker, end_time, phase["min_delay"], phase["max_delay"])
                for _ in range(phase["workers"])
            ]
            for f in futures:
                f.result()

    print_report()


if __name__ == "__main__":
    main()