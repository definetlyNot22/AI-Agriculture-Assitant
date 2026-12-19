"""Weather intelligence service integrating legitimate live weather APIs with caching,
request deduplication, centralized HTTP 429 cooldown, and controlled post-cooldown probing."""

import asyncio
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import logging
import math
import re
import threading
import time
from typing import Dict, Optional, Tuple
import httpx

from app.utils.config import get_settings

logger = logging.getLogger("smart_agriculture.weather")

HTTP_TIMEOUT = httpx.Timeout(connect=5.0, read=10.0, write=5.0, pool=5.0)
HTTP_HEADERS = {"User-Agent": "SmartAgricultureAssistant/1.0"}

GEOCODE_CACHE_TTL_SECONDS = 86400  # 24 hours
DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS = 60.0
MAX_RATE_LIMIT_COOLDOWN_SECONDS = 3600.0
MAX_SHORT_RETRY_AFTER_SECONDS = 2.0

# Thread-safe in-memory caches, centralized cooldown state, and request deduplication
_state_lock = threading.Lock()
_weather_cache: Dict[str, Tuple[float, dict]] = {}  # cache_key -> (stored_monotonic_ts, payload)
_geocode_cache: Dict[str, Tuple[float, dict]] = {}  # norm_location -> (stored_monotonic_ts, place)
_rate_limit_until: Dict[str, float] = {}  # provider_key -> monotonic deadline
_rate_limit_until_utc: Dict[str, datetime] = {}  # provider_key -> UTC wall-clock deadline
_consecutive_rate_limits: Dict[str, int] = {}  # provider_key -> consecutive 429 count
_needs_cooldown_probe: Dict[str, bool] = {}  # provider_key -> True after a 429 until a 200 succeeds
_last_success_by_key: Dict[str, datetime] = {}  # cache_key -> last successful UTC timestamp
_in_flight_requests: Dict[Tuple[int, str], asyncio.Task] = {}
_probe_in_flight: Dict[str, Tuple[int, asyncio.Event]] = {}

# WMO Weather interpretation codes for Open-Meteo
WMO_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Thunderstorm with heavy hail",
}


class RateLimitExceededError(Exception):
    """Raised internally when a weather provider returns HTTP 429 or is in cooldown."""

    def __init__(
        self,
        provider_label: str,
        retry_after_seconds: float,
        cooldown_until: datetime,
        message: str,
    ) -> None:
        super().__init__(message)
        self.provider_label = provider_label
        self.retry_after_seconds = retry_after_seconds
        self.cooldown_until = cooldown_until


def clear_weather_cache() -> None:
    """Clear all weather, geocode, cooldown, and in-flight state (primarily for tests)."""
    with _state_lock:
        _weather_cache.clear()
        _geocode_cache.clear()
        _rate_limit_until.clear()
        _rate_limit_until_utc.clear()
        _consecutive_rate_limits.clear()
        _needs_cooldown_probe.clear()
        _last_success_by_key.clear()
        _in_flight_requests.clear()
        _probe_in_flight.clear()


def get_cooldown_status(provider_key: str = "open_meteo") -> dict:
    """Return the centralized cooldown timer state for a weather provider."""
    now = time.monotonic()
    with _state_lock:
        until = _rate_limit_until.get(provider_key, 0.0)
        if until > now:
            remaining = until - now
            until_utc = _rate_limit_until_utc.get(provider_key) or (
                datetime.now(timezone.utc) + timedelta(seconds=remaining)
            )
            return {
                "cooldown_active": True,
                "retry_after_seconds": max(1, int(math.ceil(remaining))),
                "cooldown_until": until_utc,
                "consecutive_rate_limits": _consecutive_rate_limits.get(provider_key, 1),
            }
        _rate_limit_until.pop(provider_key, None)
        _rate_limit_until_utc.pop(provider_key, None)
        return {
            "cooldown_active": False,
            "retry_after_seconds": None,
            "cooldown_until": None,
            "consecutive_rate_limits": _consecutive_rate_limits.get(provider_key, 0),
        }


def _parse_coordinates(location: str) -> Optional[Tuple[float, float]]:
    """Parse 'lat, lon' coordinate strings if valid."""
    match = re.match(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$", location)
    if not match:
        return None
    lat = float(match.group(1))
    lon = float(match.group(2))
    if -90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0:
        return lat, lon
    return None


def _normalize_location_key(location: str) -> str:
    """Normalize location strings or coordinates to a canonical lowercase cache key."""
    coords = _parse_coordinates(location)
    if coords is not None:
        return f"coord:{coords[0]:.3f},{coords[1]:.3f}"
    collapsed = re.sub(r"\s+", " ", location.strip().lower())
    return re.sub(r"\s*,\s*", ", ", collapsed)


def _coord_cache_key(lat: float, lon: float) -> str:
    return f"coord:{lat:.3f},{lon:.3f}"


def _format_age(age_seconds: int) -> str:
    if age_seconds < 60:
        return f"{age_seconds}s"
    minutes = max(1, round(age_seconds / 60))
    if minutes < 60:
        return f"{minutes} min"
    hours = round(minutes / 60, 1)
    return f"{hours} hr"


def _get_cached_weather(
    keys: list[str], ttl_seconds: int, stale_max_age_seconds: int
) -> Optional[Tuple[dict, bool, int]]:
    """Look up a cached weather entry across candidate keys.

    Returns (payload_copy, is_stale, age_seconds) or None if missing/expired past stale window.
    """
    now = time.monotonic()
    with _state_lock:
        best_stale: Optional[Tuple[dict, int]] = None
        for key in keys:
            entry = _weather_cache.get(key)
            if not entry:
                continue
            stored_ts, payload = entry
            age = max(0, int(now - stored_ts))
            if age <= ttl_seconds:
                return deepcopy(payload), False, age
            if age <= stale_max_age_seconds:
                if best_stale is None or age < best_stale[1]:
                    best_stale = (payload, age)
        if best_stale is not None:
            return deepcopy(best_stale[0]), True, best_stale[1]
    return None


def _get_last_success_ts(keys: list[str]) -> Optional[datetime]:
    with _state_lock:
        latest: Optional[datetime] = None
        for key in keys:
            ts = _last_success_by_key.get(key)
            if ts and (latest is None or ts > latest):
                latest = ts
        return latest


def _store_cached_weather(keys: list[str], payload: dict) -> None:
    now = time.monotonic()
    stored = deepcopy(payload)
    fetched_at = stored.get("fetched_at") or datetime.now(timezone.utc)
    stored["last_successful_at"] = fetched_at
    with _state_lock:
        for key in keys:
            if key:
                _weather_cache[key] = (now, stored)
                _last_success_by_key[key] = fetched_at


def _get_cached_geocode(norm_loc: str) -> Optional[dict]:
    now = time.monotonic()
    with _state_lock:
        entry = _geocode_cache.get(norm_loc)
        if not entry:
            return None
        stored_ts, place = entry
        if (now - stored_ts) <= GEOCODE_CACHE_TTL_SECONDS:
            return deepcopy(place)
        _geocode_cache.pop(norm_loc, None)
    return None


def _store_cached_geocode(norm_loc: str, place: dict) -> None:
    now = time.monotonic()
    with _state_lock:
        _geocode_cache[norm_loc] = (now, deepcopy(place))


def _record_rate_limit_hit(provider_key: str, retry_after: Optional[float]) -> Tuple[float, datetime]:
    """Activate or escalate centralized provider cooldown after an HTTP 429 response."""
    with _state_lock:
        streak = _consecutive_rate_limits.get(provider_key, 0) + 1
        _consecutive_rate_limits[provider_key] = streak
        _needs_cooldown_probe[provider_key] = True

        if retry_after is not None and retry_after > 0:
            cooldown_seconds = min(MAX_RATE_LIMIT_COOLDOWN_SECONDS, max(1.0, float(retry_after)))
        else:
            cooldown_seconds = min(
                MAX_RATE_LIMIT_COOLDOWN_SECONDS,
                DEFAULT_RATE_LIMIT_COOLDOWN_SECONDS * (2 ** min(streak - 1, 4)),
            )

        now_mono = time.monotonic()
        now_utc = datetime.now(timezone.utc)
        deadline_mono = now_mono + cooldown_seconds
        deadline_utc = now_utc + timedelta(seconds=cooldown_seconds)

        existing_mono = _rate_limit_until.get(provider_key, 0.0)
        if deadline_mono > existing_mono:
            _rate_limit_until[provider_key] = deadline_mono
            _rate_limit_until_utc[provider_key] = deadline_utc
        else:
            cooldown_seconds = max(1.0, existing_mono - now_mono)
            deadline_utc = _rate_limit_until_utc.get(provider_key, deadline_utc)

    return cooldown_seconds, deadline_utc


def _record_provider_success(provider_key: str) -> None:
    """Reset consecutive rate-limit streak and probe flag after a successful upstream call."""
    with _state_lock:
        _consecutive_rate_limits.pop(provider_key, None)
        _needs_cooldown_probe.pop(provider_key, None)
        _rate_limit_until.pop(provider_key, None)
        _rate_limit_until_utc.pop(provider_key, None)


def _parse_retry_after(header_value: Optional[str]) -> Optional[float]:
    if not header_value:
        return None
    raw = header_value.strip()
    if not raw:
        return None
    try:
        return max(0.0, float(raw))
    except ValueError:
        pass
    try:
        dt = parsedate_to_datetime(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        delta = (dt - datetime.now(timezone.utc)).total_seconds()
        return max(0.0, delta)
    except Exception:
        return None


def _redact_secrets(text: str) -> str:
    """Remove any API key or token query parameters from URLs or error text before logging."""
    if not text:
        return ""
    return re.sub(r"(appid|api_key|key|token)=([^&\s]+)", r"\1=[REDACTED]", text, flags=re.IGNORECASE)


def _extract_provider_error_detail(response: httpx.Response) -> str:
    """Extract a concise, safe error description from an upstream HTTP error response."""
    try:
        payload = response.json()
        if isinstance(payload, dict):
            for key in ("reason", "message", "error", "detail"):
                val = payload.get(key)
                if isinstance(val, str) and val.strip():
                    return _redact_secrets(val.strip())[:240]
    except Exception:
        pass
    raw_text = (response.text or "").strip()
    return _redact_secrets(raw_text)[:240]


def _format_http_status_error(
    provider_label: str, location: str, exc: httpx.HTTPStatusError
) -> str:
    """Translate an upstream HTTPStatusError into an accurate, actionable message."""
    status_code = exc.response.status_code
    detail = _extract_provider_error_detail(exc.response)
    safe_url = _redact_secrets(str(exc.request.url))

    logger.warning(
        "Weather provider HTTPStatusError: provider=%s status=%s url=%s location=%r detail=%r",
        provider_label,
        status_code,
        safe_url,
        location,
        detail,
    )

    if status_code == 401:
        if provider_label == "OpenWeatherMap":
            return (
                "OpenWeatherMap rejected the API key (HTTP 401). Verify OPENWEATHER_API_KEY "
                "or switch WEATHER_PROVIDER=open_meteo."
            )
        return f"{provider_label} authorization failed (HTTP 401). No fabricated data is shown."

    if status_code == 403:
        suffix = f": {detail}" if detail else ""
        return (
            f"{provider_label} request blocked or forbidden (HTTP 403{suffix}). "
            "Check outbound network/proxy access or provider credentials. No fabricated data is shown."
        )

    if status_code == 404:
        return f"Location '{location}' was not found by {provider_label} (HTTP 404)."

    if status_code == 429:
        return f"{provider_label} rate limit exceeded (HTTP 429). Please retry after cooldown."

    if status_code == 400:
        suffix = f": {detail}" if detail else ""
        return f"{provider_label} rejected the weather request (HTTP 400{suffix})."

    if status_code >= 500:
        return (
            f"{provider_label} is temporarily unavailable (HTTP {status_code}). "
            "Please try again later. No fabricated data is shown."
        )

    return (
        f"Live weather API returned HTTP {status_code} ({provider_label}). "
        "No fabricated data is shown."
    )


async def _get_with_rate_limit_backoff(
    client: httpx.AsyncClient,
    url: str,
    *,
    params: dict,
    provider_key: str,
    provider_label: str,
    location: str,
) -> httpx.Response:
    """Execute GET and activate centralized cooldown on HTTP 429 without retry storms."""
    resp = await client.get(url, params=params)
    if resp.status_code != 429:
        return resp

    retry_after = _parse_retry_after(resp.headers.get("Retry-After"))
    detail = _extract_provider_error_detail(resp)
    safe_url = _redact_secrets(str(resp.request.url))

    # Only perform a single short inline retry if upstream explicitly sent a tiny Retry-After (<= 2s).
    # Otherwise enter the centralized cooldown immediately instead of sending extra 429-triggering hits.
    if retry_after is not None and 0 < retry_after <= MAX_SHORT_RETRY_AFTER_SECONDS:
        logger.warning(
            "HTTP 429 from %s (%s) for location=%r with Retry-After=%.2fs; waiting once before retry",
            provider_label,
            safe_url,
            location,
            retry_after,
        )
        await asyncio.sleep(retry_after)
        resp = await client.get(url, params=params)
        if resp.status_code != 429:
            return resp
        retry_after = _parse_retry_after(resp.headers.get("Retry-After"))
        detail = _extract_provider_error_detail(resp)

    cooldown_seconds, cooldown_until = _record_rate_limit_hit(provider_key, retry_after)
    wait_secs = max(1, int(math.ceil(cooldown_seconds)))
    logger.warning(
        "Rate limit exceeded on %s (%s) for location=%r; centralized cooldown=%ss until=%s (Retry-After=%r, detail=%r)",
        provider_label,
        safe_url,
        location,
        wait_secs,
        cooldown_until.isoformat(),
        resp.headers.get("Retry-After"),
        detail,
    )
    raise RateLimitExceededError(
        provider_label,
        wait_secs,
        cooldown_until,
        f"{provider_label} rate limit exceeded (HTTP 429). Fresh requests paused for {wait_secs}s.",
    )


def generate_farming_advisories(
    temp_c: float,
    humidity: float,
    rainfall_mm: float,
    wind_kmh: float,
    forecast_rain_max: float = 0.0,
) -> list[str]:
    """Generate practical agronomic advisories from real observed/forecast weather."""
    advisories: list[str] = []

    if rainfall_mm >= 10.0 or forecast_rain_max >= 15.0:
        advisories.append(
            "Significant rainfall detected or forecast: postpone urea top-dressing and foliar spraying to avoid nutrient runoff; inspect field drainage channels."
        )
    elif rainfall_mm == 0.0 and forecast_rain_max < 2.0 and temp_c >= 30.0:
        advisories.append(
            "Dry and warm conditions: schedule root-zone irrigation early in the morning and consider organic mulching to reduce soil evaporation."
        )

    if humidity >= 80.0:
        advisories.append(
            "High relative humidity (>=80%): inspect crops closely for fungal diseases such as early/late blight, powdery mildew, and leaf rust."
        )

    if temp_c >= 35.0:
        advisories.append(
            "Heat stress risk (>=35°C): avoid midday pesticide/foliar applications to prevent leaf scorching and ensure crops at flowering have adequate moisture."
        )
    elif temp_c <= 5.0:
        advisories.append(
            "Cold/frost risk (<=5°C): protect sensitive vegetable seedlings with row covers or light evening irrigation."
        )

    if wind_kmh >= 20.0:
        advisories.append(
            "High wind speed (>=20 km/h): delay spraying crop protection products to prevent chemical drift and uneven coverage."
        )

    if not advisories:
        advisories.append(
            "Weather conditions are generally favorable for routine field scouting, weeding, and scheduled morning irrigation."
        )

    return advisories


async def _geocode_open_meteo(
    client: httpx.AsyncClient, location: str, norm_loc: str
) -> Optional[dict]:
    """Resolve a location string via Open-Meteo geocoding with 24h cache and comma fallback."""
    coords = _parse_coordinates(location)
    if coords is not None:
        return {
            "name": f"{coords[0]:.3f}, {coords[1]:.3f}",
            "latitude": coords[0],
            "longitude": coords[1],
        }

    cached_place = _get_cached_geocode(norm_loc)
    if cached_place is not None:
        return cached_place

    candidates = [location]
    if "," in location:
        primary_part = location.split(",", 1)[0].strip()
        if primary_part and primary_part.lower() != location.lower():
            candidates.append(primary_part)

    for candidate in candidates:
        geo_resp = await _get_with_rate_limit_backoff(
            client,
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": candidate, "count": 1, "language": "en", "format": "json"},
            provider_key="open_meteo",
            provider_label="Open-Meteo",
            location=location,
        )
        geo_resp.raise_for_status()
        geo_data = geo_resp.json()
        results = geo_data.get("results") or []
        if results:
            _store_cached_geocode(norm_loc, results[0])
            return results[0]
    return None


async def _fetch_open_meteo(
    location: str,
    norm_loc: str,
    ttl_seconds: int,
    stale_max_age_seconds: int,
) -> Tuple[dict, list[str]]:
    async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, headers=HTTP_HEADERS) as client:
        place = await _geocode_open_meteo(client, location, norm_loc)
        if not place:
            logger.info("Open-Meteo geocoding returned no results for location=%r", location)
            _record_provider_success("open_meteo")
            return (
                {
                    "available": False,
                    "provider": "Open-Meteo",
                    "location": location,
                    "error_message": (
                        f"Location '{location}' could not be resolved by the geocoding service. "
                        "Try a major city or district name."
                    ),
                },
                [],
            )

        lat = float(place["latitude"])
        lon = float(place["longitude"])
        resolved_name = ", ".join(
            [p for p in [place.get("name"), place.get("admin1"), place.get("country")] if p]
        ) or location

        coord_key = f"open_meteo:{_coord_cache_key(lat, lon)}"
        resolved_key = f"open_meteo:{_normalize_location_key(resolved_name)}"
        input_key = f"open_meteo:{norm_loc}"

        # Reuse coordinate-level cache if another query alias already fetched this location
        coord_cached = _get_cached_weather(
            [coord_key, resolved_key], ttl_seconds, stale_max_age_seconds
        )
        if coord_cached is not None and not coord_cached[1]:
            payload, _, age = coord_cached
            payload["cached"] = True
            payload["is_stale"] = False
            payload["cache_age_seconds"] = age
            payload["cooldown_active"] = False
            payload["retry_after_seconds"] = None
            payload["cooldown_until"] = None
            payload["notice"] = f"Cached weather data ({_format_age(age)} old)."
            _store_cached_weather([input_key], payload)
            return payload, []

        weather_resp = await _get_with_rate_limit_backoff(
            client,
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,rain,weather_code,wind_speed_10m",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean",
                "forecast_days": 5,
                "timezone": "auto",
            },
            provider_key="open_meteo",
            provider_label="Open-Meteo",
            location=location,
        )
        weather_resp.raise_for_status()
        w = weather_resp.json()

    _record_provider_success("open_meteo")

    current = w.get("current", {})
    daily = w.get("daily", {})

    temp_c = float(current.get("temperature_2m", 0.0))
    humidity = float(current.get("relative_humidity_2m", 0.0))
    rain_mm = float(current.get("rain", 0.0))
    wind_kmh = float(current.get("wind_speed_10m", 0.0))
    wmo_code = int(current.get("weather_code", 0))
    condition = WMO_CODES.get(wmo_code, "Variable conditions")

    forecast_days = []
    dates = daily.get("date", daily.get("time", []))
    t_mins = daily.get("temperature_2m_min", [])
    t_maxs = daily.get("temperature_2m_max", [])
    precips = daily.get("precipitation_sum", [])
    hums = daily.get("relative_humidity_2m_mean", [])
    codes = daily.get("weather_code", [])

    max_forecast_rain = 0.0
    for i, d_str in enumerate(dates):
        p_val = float(precips[i]) if i < len(precips) and precips[i] is not None else 0.0
        max_forecast_rain = max(max_forecast_rain, p_val)
        c_code = int(codes[i]) if i < len(codes) and codes[i] is not None else 0
        forecast_days.append(
            {
                "date": d_str,
                "temp_min_c": float(t_mins[i]) if i < len(t_mins) else temp_c,
                "temp_max_c": float(t_maxs[i]) if i < len(t_maxs) else temp_c,
                "precipitation_mm": round(p_val, 2),
                "humidity_mean": float(hums[i]) if i < len(hums) and hums[i] is not None else None,
                "condition": WMO_CODES.get(c_code, "Variable"),
            }
        )

    advisories = generate_farming_advisories(
        temp_c=temp_c,
        humidity=humidity,
        rainfall_mm=rain_mm,
        wind_kmh=wind_kmh,
        forecast_rain_max=max_forecast_rain,
    )

    now_utc = datetime.now(timezone.utc)
    logger.info(
        "Fetched live Open-Meteo weather for location=%r resolved=%r temp_c=%.1f",
        location,
        resolved_name,
        temp_c,
    )

    payload = {
        "available": True,
        "provider": "Open-Meteo",
        "location": resolved_name,
        "latitude": lat,
        "longitude": lon,
        "temperature_c": round(temp_c, 1),
        "humidity": round(humidity, 1),
        "rainfall_mm": round(rain_mm, 2),
        "wind_speed_kmh": round(wind_kmh, 1),
        "condition_text": condition,
        "forecast": forecast_days,
        "advisories": advisories,
        "fetched_at": now_utc,
        "last_successful_at": now_utc,
        "cached": False,
        "is_stale": False,
        "cache_age_seconds": 0,
        "cooldown_active": False,
        "retry_after_seconds": None,
        "cooldown_until": None,
        "notice": None,
    }
    cache_keys = list(dict.fromkeys([input_key, coord_key, resolved_key]))
    return payload, cache_keys


async def _fetch_openweather(location: str, norm_loc: str, api_key: str) -> Tuple[dict, list[str]]:
    if not api_key:
        logger.warning("OpenWeatherMap requested without OPENWEATHER_API_KEY configured.")
        return (
            {
                "available": False,
                "provider": "OpenWeatherMap",
                "location": location,
                "error_message": (
                    "OPENWEATHER_API_KEY is not configured. Set OPENWEATHER_API_KEY in .env "
                    "or switch WEATHER_PROVIDER=open_meteo."
                ),
            },
            [],
        )

    async with httpx.AsyncClient(timeout=HTTP_TIMEOUT, headers=HTTP_HEADERS) as client:
        cur_resp = await _get_with_rate_limit_backoff(
            client,
            "https://api.openweathermap.org/data/2.5/weather",
            params={"q": location, "appid": api_key, "units": "metric"},
            provider_key="openweather",
            provider_label="OpenWeatherMap",
            location=location,
        )
        if cur_resp.status_code == 404:
            _record_provider_success("openweather")
            return (
                {
                    "available": False,
                    "provider": "OpenWeatherMap",
                    "location": location,
                    "error_message": f"Location '{location}' was not found by OpenWeatherMap.",
                },
                [],
            )
        cur_resp.raise_for_status()
        cur = cur_resp.json()

        fc_resp = await _get_with_rate_limit_backoff(
            client,
            "https://api.openweathermap.org/data/2.5/forecast",
            params={"q": location, "appid": api_key, "units": "metric"},
            provider_key="openweather",
            provider_label="OpenWeatherMap",
            location=location,
        )
        fc_resp.raise_for_status()
        fc = fc_resp.json()

    _record_provider_success("openweather")

    temp_c = float(cur["main"]["temp"])
    humidity = float(cur["main"]["humidity"])
    rain_mm = float(cur.get("rain", {}).get("1h", 0.0))
    wind_kmh = float(cur.get("wind", {}).get("speed", 0.0)) * 3.6
    condition = cur.get("weather", [{}])[0].get("description", "Clear").title()
    lat = cur.get("coord", {}).get("lat")
    lon = cur.get("coord", {}).get("lon")
    resolved_name = f"{cur.get('name', location)}, {cur.get('sys', {}).get('country', '')}".strip(", ")

    # Group 3-hour forecast slots into daily summaries
    daily_buckets = {}
    for entry in fc.get("list", []):
        date_str = entry["dt_txt"].split(" ")[0]
        bucket = daily_buckets.setdefault(
            date_str, {"mins": [], "maxs": [], "rain": 0.0, "hums": [], "conds": []}
        )
        bucket["mins"].append(float(entry["main"]["temp_min"]))
        bucket["maxs"].append(float(entry["main"]["temp_max"]))
        bucket["hums"].append(float(entry["main"]["humidity"]))
        bucket["rain"] += float(entry.get("rain", {}).get("3h", 0.0))
        bucket["conds"].append(entry.get("weather", [{}])[0].get("description", "").title())

    forecast_days = []
    max_fc_rain = 0.0
    for date_str, b in list(daily_buckets.items())[:5]:
        max_fc_rain = max(max_fc_rain, b["rain"])
        forecast_days.append(
            {
                "date": date_str,
                "temp_min_c": round(min(b["mins"]), 1),
                "temp_max_c": round(max(b["maxs"]), 1),
                "precipitation_mm": round(b["rain"], 2),
                "humidity_mean": round(sum(b["hums"]) / len(b["hums"]), 1),
                "condition": b["conds"][len(b["conds"]) // 2] if b["conds"] else "Variable",
            }
        )

    advisories = generate_farming_advisories(
        temp_c=temp_c,
        humidity=humidity,
        rainfall_mm=rain_mm,
        wind_kmh=wind_kmh,
        forecast_rain_max=max_fc_rain,
    )

    now_utc = datetime.now(timezone.utc)
    logger.info(
        "Fetched live OpenWeatherMap weather for location=%r resolved=%r temp_c=%.1f",
        location,
        resolved_name,
        temp_c,
    )

    payload = {
        "available": True,
        "provider": "OpenWeatherMap",
        "location": resolved_name,
        "latitude": lat,
        "longitude": lon,
        "temperature_c": round(temp_c, 1),
        "humidity": round(humidity, 1),
        "rainfall_mm": round(rain_mm, 2),
        "wind_speed_kmh": round(wind_kmh, 1),
        "condition_text": condition,
        "forecast": forecast_days,
        "advisories": advisories,
        "fetched_at": now_utc,
        "last_successful_at": now_utc,
        "cached": False,
        "is_stale": False,
        "cache_age_seconds": 0,
        "cooldown_active": False,
        "retry_after_seconds": None,
        "cooldown_until": None,
        "notice": None,
    }
    keys = [f"openweather:{norm_loc}", f"openweather:{_normalize_location_key(resolved_name)}"]
    if lat is not None and lon is not None:
        keys.append(f"openweather:{_coord_cache_key(float(lat), float(lon))}")
    return payload, list(dict.fromkeys(keys))


def _stale_fallback_or_error(
    candidate_keys: list[str],
    ttl_seconds: int,
    stale_max_age_seconds: int,
    provider_label: str,
    location: str,
    reason_message: str,
    *,
    cooldown_active: bool = False,
    retry_after_seconds: Optional[int] = None,
    cooldown_until: Optional[datetime] = None,
) -> dict:
    """Return stale cached weather (clearly marked) if available, otherwise an honest error."""
    cached = _get_cached_weather(candidate_keys, ttl_seconds, stale_max_age_seconds)
    last_success = _get_last_success_ts(candidate_keys)

    if cached is not None:
        payload, _, age = cached
        payload["cached"] = True
        payload["is_stale"] = True
        payload["cache_age_seconds"] = age
        payload["cooldown_active"] = cooldown_active
        payload["retry_after_seconds"] = retry_after_seconds
        payload["cooldown_until"] = cooldown_until
        payload["last_successful_at"] = payload.get("fetched_at") or last_success
        payload["notice"] = (
            f"Fresh weather data is temporarily unavailable ({reason_message}). "
            f"Showing cached forecast from {_format_age(age)} ago."
        )
        return payload

    return {
        "available": False,
        "provider": provider_label,
        "location": location,
        "error_message": reason_message,
        "last_successful_at": last_success,
        "cooldown_active": cooldown_active,
        "retry_after_seconds": retry_after_seconds,
        "cooldown_until": cooldown_until,
    }


def _cooldown_response(
    candidate_keys: list[str],
    ttl_seconds: int,
    stale_max_age_seconds: int,
    provider_label: str,
    location: str,
    cooldown_info: dict,
) -> dict:
    retry_secs = cooldown_info["retry_after_seconds"] or 1
    reason = (
        f"{provider_label} rate limit cooldown active. "
        f"Next fresh attempt allowed in {retry_secs}s."
    )
    return _stale_fallback_or_error(
        candidate_keys,
        ttl_seconds,
        stale_max_age_seconds,
        provider_label,
        location,
        reason,
        cooldown_active=True,
        retry_after_seconds=retry_secs,
        cooldown_until=cooldown_info["cooldown_until"],
    )


async def _execute_weather_fetch(
    clean_location: str,
    norm_loc: str,
    provider_key: str,
    provider_label: str,
    is_openweather: bool,
    ttl_seconds: int,
    stale_max_age_seconds: int,
    openweather_api_key: str,
) -> dict:
    candidate_keys = [f"{provider_key}:{norm_loc}"]
    cached_place = _get_cached_geocode(norm_loc) if not is_openweather else None
    if cached_place and "latitude" in cached_place and "longitude" in cached_place:
        candidate_keys.append(
            f"{provider_key}:{_coord_cache_key(float(cached_place['latitude']), float(cached_place['longitude']))}"
        )

    # 1. Never send upstream requests while cooldown is active
    cooldown_info = get_cooldown_status(provider_key)
    if cooldown_info["cooldown_active"]:
        return _cooldown_response(
            candidate_keys,
            ttl_seconds,
            stale_max_age_seconds,
            provider_label,
            clean_location,
            cooldown_info,
        )

    # 2. Post-cooldown half-open probe gate: allow only ONE controlled fresh request at a time
    # across all locations when recovering from an HTTP 429 cooldown.
    loop_id = id(asyncio.get_running_loop())
    is_probe_owner = False
    probe_event: Optional[asyncio.Event] = None
    wait_event: Optional[asyncio.Event] = None

    with _state_lock:
        if _needs_cooldown_probe.get(provider_key):
            existing_probe = _probe_in_flight.get(provider_key)
            if existing_probe is not None and existing_probe[0] == loop_id and not existing_probe[1].is_set():
                wait_event = existing_probe[1]
            else:
                probe_event = asyncio.Event()
                _probe_in_flight[provider_key] = (loop_id, probe_event)
                is_probe_owner = True

    if wait_event is not None:
        await wait_event.wait()
        post_probe_cooldown = get_cooldown_status(provider_key)
        if post_probe_cooldown["cooldown_active"]:
            return _cooldown_response(
                candidate_keys,
                ttl_seconds,
                stale_max_age_seconds,
                provider_label,
                clean_location,
                post_probe_cooldown,
            )

    try:
        if is_openweather:
            payload, store_keys = await _fetch_openweather(
                clean_location, norm_loc, openweather_api_key
            )
        else:
            payload, store_keys = await _fetch_open_meteo(
                clean_location, norm_loc, ttl_seconds, stale_max_age_seconds
            )
        if payload.get("available") and store_keys:
            _store_cached_weather(store_keys, payload)
        return payload
    except RateLimitExceededError as exc:
        return _stale_fallback_or_error(
            candidate_keys,
            ttl_seconds,
            stale_max_age_seconds,
            provider_label,
            clean_location,
            str(exc),
            cooldown_active=True,
            retry_after_seconds=max(1, int(math.ceil(exc.retry_after_seconds))),
            cooldown_until=exc.cooldown_until,
        )
    except httpx.TimeoutException:
        logger.warning(
            "Weather provider request timed out: provider=%s location=%r",
            provider_label,
            clean_location,
        )
        return _stale_fallback_or_error(
            candidate_keys,
            ttl_seconds,
            stale_max_age_seconds,
            provider_label,
            clean_location,
            f"{provider_label} timed out. Please try again in a moment.",
        )
    except httpx.HTTPStatusError as exc:
        reason = _format_http_status_error(provider_label, clean_location, exc)
        return _stale_fallback_or_error(
            candidate_keys,
            ttl_seconds,
            stale_max_age_seconds,
            provider_label,
            clean_location,
            reason,
        )
    except httpx.HTTPError as exc:
        logger.warning(
            "Weather provider transport error: provider=%s location=%r error=%s",
            provider_label,
            clean_location,
            _redact_secrets(str(exc)),
        )
        return _stale_fallback_or_error(
            candidate_keys,
            ttl_seconds,
            stale_max_age_seconds,
            provider_label,
            clean_location,
            f"Unable to reach {provider_label} ({exc.__class__.__name__}). No fabricated data is shown.",
        )
    finally:
        if is_probe_owner and probe_event is not None:
            with _state_lock:
                current_probe = _probe_in_flight.get(provider_key)
                if current_probe is not None and current_probe[1] is probe_event:
                    _probe_in_flight.pop(provider_key, None)
            probe_event.set()


async def get_weather_for_location(location: str) -> dict:
    """Fetch live weather using server-side TTL cache, centralized cooldown, and request deduplication."""
    settings = get_settings()
    clean_location = (location or "").strip()
    raw_provider = settings.WEATHER_PROVIDER.strip().lower().replace("-", "_")

    if not clean_location:
        return {
            "available": False,
            "provider": raw_provider or "none",
            "location": "",
            "error_message": "Please enter a city, town, or district name.",
        }

    is_openweather = raw_provider in ("openweather", "openweathermap")
    is_open_meteo = raw_provider in ("open_meteo", "openmeteo", "")
    provider_key = "openweather" if is_openweather else "open_meteo" if is_open_meteo else raw_provider
    provider_label = "OpenWeatherMap" if is_openweather else "Open-Meteo" if is_open_meteo else raw_provider

    if not is_openweather and not is_open_meteo:
        logger.error("Unsupported WEATHER_PROVIDER=%r configured.", settings.WEATHER_PROVIDER)
        return {
            "available": False,
            "provider": provider_label,
            "location": clean_location,
            "error_message": (
                f"Unsupported WEATHER_PROVIDER '{settings.WEATHER_PROVIDER}'. "
                "Use 'open_meteo' or 'openweather'."
            ),
        }

    ttl_seconds = max(60, settings.WEATHER_CACHE_TTL_SECONDS)
    stale_max_age_seconds = max(ttl_seconds, settings.WEATHER_STALE_MAX_AGE_SECONDS)
    norm_loc = _normalize_location_key(clean_location)

    candidate_keys = [f"{provider_key}:{norm_loc}"]
    cached_place = _get_cached_geocode(norm_loc) if is_open_meteo else None
    if cached_place and "latitude" in cached_place and "longitude" in cached_place:
        candidate_keys.append(
            f"{provider_key}:{_coord_cache_key(float(cached_place['latitude']), float(cached_place['longitude']))}"
        )

    # 1. Fast path: return fresh cached weather without hitting external API
    cached_hit = _get_cached_weather(candidate_keys, ttl_seconds, stale_max_age_seconds)
    if cached_hit is not None and not cached_hit[1]:
        payload, _, age = cached_hit
        payload["cached"] = True
        payload["is_stale"] = False
        payload["cache_age_seconds"] = age
        payload["cooldown_active"] = False
        payload["retry_after_seconds"] = None
        payload["cooldown_until"] = None
        payload["last_successful_at"] = payload.get("fetched_at") or _get_last_success_ts(candidate_keys)
        payload["notice"] = f"Cached weather data ({_format_age(age)} old)."
        logger.debug("Weather cache hit for location=%r age=%ss", clean_location, age)
        return payload

    # 2. Centralized cooldown check BEFORE opening any external call
    cooldown_info = get_cooldown_status(provider_key)
    if cooldown_info["cooldown_active"]:
        return _cooldown_response(
            candidate_keys,
            ttl_seconds,
            stale_max_age_seconds,
            provider_label,
            clean_location,
            cooldown_info,
        )

    # 3. Request deduplication: coalesce concurrent fetches for the same normalized location
    loop_id = id(asyncio.get_running_loop())
    flight_key = (loop_id, f"{provider_key}:{norm_loc}")
    is_owner = False

    with _state_lock:
        task = _in_flight_requests.get(flight_key)
        if task is None or task.done():
            task = asyncio.create_task(
                _execute_weather_fetch(
                    clean_location=clean_location,
                    norm_loc=norm_loc,
                    provider_key=provider_key,
                    provider_label=provider_label,
                    is_openweather=is_openweather,
                    ttl_seconds=ttl_seconds,
                    stale_max_age_seconds=stale_max_age_seconds,
                    openweather_api_key=settings.OPENWEATHER_API_KEY,
                )
            )
            _in_flight_requests[flight_key] = task
            is_owner = True

    try:
        result = await asyncio.shield(task)
        return deepcopy(result)
    finally:
        if is_owner:
            with _state_lock:
                if _in_flight_requests.get(flight_key) is task:
                    _in_flight_requests.pop(flight_key, None)
