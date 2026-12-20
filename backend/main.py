
import httpx
from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# Initialize FastAPI application
app = FastAPI(
    title="AIRWISE AI",
    description="Air Quality Intelligence and Outdoor Activity Planning",
    version="1.0.0"
)

# Configure CORS for local and deployed frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://sindhu-27-priya.github.io",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to AIRWISE AI",
        "status": "Backend is running"
    }


# Health check endpoint
@app.get("/api/health")
def health():
    return {
        "application": "AIRWISE AI",
        "status": "healthy"
    }


# Current air quality endpoint
@app.get("/api/air-quality")
async def get_air_quality(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180)
):
    url = "https://air-quality-api.open-meteo.com/v1/air-quality"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": (
            "us_aqi,european_aqi,pm2_5,pm10,"
            "carbon_monoxide,nitrogen_dioxide,"
            "sulphur_dioxide,ozone"
        ),
        "timezone": "auto"
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()

        return {
            "location": {
                "latitude": data["latitude"],
                "longitude": data["longitude"],
                "timezone": data["timezone"]
            },
            "source": "Open-Meteo Air Quality API",
            "data_type": "Model-based current conditions",
            "aqi_note": "US AQI and European AQI are separate standards, not CPCB AQI.",
            "current": data.get("current"),
            "units": data.get("current_units")
        }

    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Air quality data provider error: {str(error)}"
        )


# Search city/location endpoint
@app.get("/api/search-location")
async def search_location(
    name: str = Query(..., min_length=2)
):
    url = "https://geocoding-api.open-meteo.com/v1/search"

    params = {
        "name": name,
        "count": 10,
        "language": "en",
        "format": "json"
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()

        return {
            "search": name,
            "results": [
                {
                    "name": place.get("name"),
                    "country": place.get("country"),
                    "admin1": place.get("admin1"),
                    "latitude": place.get("latitude"),
                    "longitude": place.get("longitude"),
                    "timezone": place.get("timezone")
                }
                for place in data.get("results", [])
            ]
        }

    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Location provider error: {str(error)}"
        )


# Air quality forecast endpoint
@app.get("/api/forecast")
async def get_air_quality_forecast(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
    days: int = Query(3, ge=1, le=5)
):
    url = "https://air-quality-api.open-meteo.com/v1/air-quality"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "hourly": "us_aqi,european_aqi,pm2_5,pm10",
        "forecast_days": days,
        "timezone": "auto"
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            data = response.json()

        return {
            "location": {
                "latitude": data["latitude"],
                "longitude": data["longitude"],
                "timezone": data["timezone"]
            },
            "source": "Open-Meteo Air Quality API",
            "data_type": "Model-based hourly forecast",
            "aqi_note": "US AQI and European AQI are separate standards, not CPCB AQI.",
            "hourly": data.get("hourly"),
            "units": data.get("hourly_units")
        }

    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Forecast provider error: {str(error)}"
        )
