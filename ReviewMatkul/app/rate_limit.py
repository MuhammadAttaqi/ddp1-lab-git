from __future__ import annotations

import time
from collections import defaultdict
from fastapi import Request

_hits: dict[str, list[float]] = defaultdict(list)


def rate_limit(key: str, limit: int, window_ms: int) -> bool:
    now = time.time() * 1000.0
    recent = [t for t in _hits.get(key, []) if now - t < window_ms]
    if len(recent) >= limit:
        _hits[key] = recent
        return False
    recent.append(now)
    _hits[key] = recent
    return True


def client_key(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        first = fwd.split(",")[0].strip()
        if first:
            return first
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip
    if request.client and request.client.host:
        return request.client.host
    return "local"
