"""Weather intelligence service integrating legitimate live weather APIs."""

from datetime import datetime, timezone
from typing import List, Optional
import httpx

from app.utils.config import get_settings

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


def generate_farming_advisories(
    temp_c: float,
    humidity: float,
    rainfall_mm: float,
    wind_kmh: float,
    forecast_rain_max: float = 0.0,
) -> List[str]:
    """Generate practical agronomic advisories from real observed/forecast weather."""
    advisories: List[str] = []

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


async def _fetch_open_meteo(location: str) -> dict:
    async with httpx.AsyncClient(timeout=12.0) as client:
        geo_resp = await client.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": location, "count": 1, "language": "en", "format": "json"},
        )
        geo_resp.raise_for_status()
        geo_data = geo_resp.json()
        results = geo_data.get("results") or []
        if not results:
            return {
                "available": False,
                "provider": "open_meteo",
                "location": location,
                "error_message": f"Location '{location}' could not be resolved by the geocoding service. Try a major city or district name.",
            }

        place = results[0]
        lat = float(place["latitude"])
        lon = float(place["longitude"])
        resolved_name = ", ".join(
            [p for p in [place.get("name"), place.get("admin1"), place.get("country")] if p]
        )

        weather_resp = await client.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,rain,weather_code,wind_speed_10m",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean",
                "forecast_days": 5,
                "timezone": "auto",
            },
        )
        weather_resp.raise_for_status()
        w = weather_resp.json()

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

    return {
        "available": True,
        "provider": "Open-Meteo",
        "location": resolved_name or location,
        "latitude": lat,
        "longitude": lon,
        "temperature_c": round(temp_c, 1),
        "humidity": round(humidity, 1),
        "rainfall_mm": round(rain_mm, 2),
        "wind_speed_kmh": round(wind_kmh, 1),
        "condition_text": condition,
        "forecast": forecast_days,
        "advisories": advisories,
        "fetched_at": datetime.now(timezone.utc),
    }


async def _fetch_openweather(location: str, api_key: str) -> dict:
    if not api_key:
        return {
            "available": False,
            "provider": "OpenWeatherMap",
            "location": location,
            "error_message": (
                "OPENWEATHER_API_KEY is not configured. Set OPENWEATHER_API_KEY in .env "
                "or switch WEATHER_PROVIDER=open_meteo."
            ),
        }

    async with httpx.AsyncClient(timeout=12.0) as client:
        cur_resp = await client.get(
            "https://api.openweathermap.org/data/2.5/weather",
            params={"q": location, "appid": api_key, "units": "metric"},
        )
        if cur_resp.status_code == 404:
            return {
                "available": False,
                "provider": "OpenWeatherMap",
                "location": location,
                "error_message": f"Location '{location}' was not found by OpenWeatherMap.",
            }
        cur_resp.raise_for_status()
        cur = cur_resp.json()

        fc_resp = await client.get(
            "https://api.openweathermap.org/data/2.5/forecast",
            params={"q": location, "appid": api_key, "units": "metric"},
        )
        fc_resp.raise_for_status()
        fc = fc_resp.json()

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

    return {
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
        "fetched_at": datetime.now(timezone.utc),
    }


async def get_weather_for_location(location: str) -> dict:
    """Fetch live weather from configured provider; never fabricate unavailable weather."""
    settings = get_settings()
    clean_location = (location or "").strip()
    if not clean_location:
        return {
            "available": False,
            "provider": settings.WEATHER_PROVIDER,
            "location": "",
            "error_message": "Please enter a city, town, or district name.",
        }

    try:
        if settings.WEATHER_PROVIDER == "openweather":
            return await _fetch_openweather(clean_location, settings.OPENWEATHER_API_KEY)
        return await _fetch_open_meteo(clean_location)
    except httpx.TimeoutException:
        return {
            "available": False,
            "provider": settings.WEATHER_PROVIDER,
            "location": clean_location,
            "error_message": "Weather service timed out. Please try again in a moment.",
        }
    except httpx.HTTPError as exc:
        return {
            "available": False,
            "provider": settings.WEATHER_PROVIDER,
            "location": clean_location,
            "error_message": f"Live weather API is currently unavailable ({exc.__class__.__name__}). No fabricated data is shown.",
        }
