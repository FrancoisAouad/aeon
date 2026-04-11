"""
Aeon Backend - Simulated Traffic Generator
Generates realistic, moderate traffic to populate Grafana dashboards.
"""

import random
import time
import requests
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

BASE_URL = "http://localhost:5021/api/v2"

# ── Define routes to hit ─────────────────────────────────────────────────────
ROUTES = [
    {"method": "GET", "path": "/health", "weight": 20},
    {"method": "GET", "path": "/alarms", "weight": 15},
    {"method": "GET", "path": "/clients", "weight": 15},
    {"method": "GET", "path": "/products", "weight": 10},
    {"method": "GET", "path": "/releases", "weight": 10},
    {"method": "GET", "path": "/inventories", "weight": 10},
    {"method": "GET", "path": "/dashboards", "weight": 10},
    # These will return 401/404 — good for error rate metrics
    {"method": "GET", "path": "/alarms/nonexistent-id", "weight": 3},
    {"method": "GET", "path": "/clients/nonexistent-id", "weight": 3},
    {"method": "POST", "path": "/auth/login", "weight": 4, "body": {"email": "test@test.com", "password": "wrong"}},
]

# ── Config ───────────────────────────────────────────────────────────────────
DURATION_SECONDS = 300     # run for 5 minutes
MAX_WORKERS = 5            # concurrent threads
MIN_DELAY = 0.3            # min seconds between requests per thread
MAX_DELAY = 1.5            # max seconds between requests per thread

# ── Stats ────────────────────────────────────────────────────────────────────
stats = {"total": 0, "success": 0, "client_error": 0, "server_error": 0, "failed": 0}


def weighted_random_route():
    weights = [r["weight"] for r in ROUTES]
    return random.choices(ROUTES, weights=weights, k=1)[0]


def make_request(route):
    method = route["method"]
    url = f"{BASE_URL}{route['path']}"
    body = route.get("body")

    try:
        if method == "GET":
            resp = requests.get(url, timeout=10)
        elif method == "POST":
            resp = requests.post(url, json=body, timeout=10)
        else:
            return

        stats["total"] += 1
        code = resp.status_code

        if 200 <= code < 400:
            stats["success"] += 1
        elif 400 <= code < 500:
            stats["client_error"] += 1
        elif code >= 500:
            stats["server_error"] += 1

        return code

    except requests.exceptions.RequestException:
        stats["total"] += 1
        stats["failed"] += 1
        return None


def worker(end_time):
    while time.time() < end_time:
        route = weighted_random_route()
        code = make_request(route)

        timestamp = datetime.now().strftime("%H:%M:%S")
        status = code if code else "FAIL"
        print(f"[{timestamp}] {route['method']} {route['path']} -> {status}")

        time.sleep(random.uniform(MIN_DELAY, MAX_DELAY))


def main():
    print(f"Starting traffic simulation against {BASE_URL}")
    print(f"Duration: {DURATION_SECONDS}s | Workers: {MAX_WORKERS}")
    print("-" * 50)

    end_time = time.time() + DURATION_SECONDS

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        futures = [pool.submit(worker, end_time) for _ in range(MAX_WORKERS)]
        for f in futures:
            f.result()

    print("\n" + "=" * 50)
    print("Results:")
    print(f"  Total:        {stats['total']}")
    print(f"  Success:      {stats['success']}")
    print(f"  Client Error: {stats['client_error']}")
    print(f"  Server Error: {stats['server_error']}")
    print(f"  Failed:       {stats['failed']}")
    print("=" * 50)


if __name__ == "__main__":
    main()