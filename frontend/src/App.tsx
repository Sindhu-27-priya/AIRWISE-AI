import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
const FixedMapContainer = MapContainer as any;
const FixedTileLayer = TileLayer as any;
import "leaflet/dist/leaflet.css";
import { useState, type FormEvent } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import api from "./services/api";

interface Location {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

interface AirQuality {
  current: {
    time: string;
    us_aqi: number;
    european_aqi: number;
    pm2_5: number;
    pm10: number;
    carbon_monoxide: number;
    nitrogen_dioxide: number;
    sulphur_dioxide: number;
    ozone: number;
  };
  source: string;
  data_type: string;
  aqi_note?: string;
}

interface ForecastData {
  hourly: {
    time: string[];
    us_aqi: number[];
    european_aqi: number[];
    pm2_5: number[];
    pm10: number[];
  };
  source: string;
  data_type: string;
}

function getAQIRecommendation(aqi: number) {
  if (aqi <= 50) {
    return {
      category: "Good",
      message: "Air quality is satisfactory. Enjoy normal outdoor activities.",
    };
  } else if (aqi <= 100) {
    return {
      category: "Moderate",
      message: "Air quality is acceptable. Sensitive individuals should consider limiting prolonged outdoor exertion.",
    };
  } else if (aqi <= 150) {
    return {
      category: "Unhealthy for Sensitive Groups",
      message: "Children, older adults, and people with respiratory conditions should reduce prolonged outdoor exertion.",
    };
  } else if (aqi <= 200) {
    return {
      category: "Unhealthy",
      message: "Everyone should consider reducing prolonged outdoor activities.",
    };
  } else if (aqi <= 300) {
    return {
      category: "Very Unhealthy",
      message: "Avoid prolonged outdoor activities. Sensitive individuals should stay indoors where possible.",
    };
  } else {
    return {
      category: "Hazardous",
      message: "Avoid outdoor activities and follow official local health advisories.",
    };
  }
}

function App() {
  const [city, setCity] = useState("");
  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState<Location | null>(null);
  const [air, setAir] = useState<AirQuality | null>(null);
  const [forecast, setForecast] = useState<ForecastData | null>(null);
  const [comparisonCity, setComparisonCity] = useState("");
const [comparisonAir, setComparisonAir] = useState<AirQuality | null>(null);
const [comparisonLocation, setComparisonLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function searchCity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!city.trim()) {
      setError("Please enter a city name.");
      return;
    }

    setError("");
    setAir(null);
    setForecast(null);
    setSelected(null);
    setLocations([]);
    setLoading(true);

    try {
      const response = await api.get("/api/search-location", {
        params: { name: city },
      });

      setLocations(response.data.results);

      if (response.data.results.length === 0) {
        setError("No matching locations found.");
      }
    } catch {
      setError("Unable to search for this city.");
    } finally {
      setLoading(false);
    }
  }

  async function selectLocation(location: Location) {
    setSelected(location);
    setAir(null);
    setForecast(null);
    setError("");
    setLoading(true);

    try {
      const [airResponse, forecastResponse] = await Promise.all([
        api.get("/api/air-quality", {
          params: {
            latitude: location.latitude,
            longitude: location.longitude,
          },
        }),
        api.get("/api/forecast", {
          params: {
            latitude: location.latitude,
            longitude: location.longitude,
            days: 3,
          },
        }),
      ]);

      setAir(airResponse.data);
      setForecast(forecastResponse.data);
    } catch {
      setError("Unable to retrieve air-quality or forecast data. Check the backend.");
    } finally {
      setLoading(false);
    }
  }

async function compareCity() {
  setError("");
  setComparisonAir(null);
  setComparisonLocation(null);

  if (!comparisonCity.trim()) {
    setError("Enter another city to compare.");
    return;
  }

  setLoading(true);

  try {
    const searchResponse = await api.get("/api/search-location", {
      params: { name: comparisonCity },
    });

    const results: Location[] = searchResponse.data.results;

    if (results.length === 0) {
      setError("Comparison city not found.");
      return;
    }

    const location = results[0];

    const airResponse = await api.get("/api/air-quality", {
      params: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
    });

    setComparisonLocation(location);
    setComparisonAir(airResponse.data);
  } catch {
    setError("Unable to retrieve comparison city data.");
  } finally {
    setLoading(false);
  }
}

  const chartData =
    forecast?.hourly.time.map((time, index) => ({
      time: time.slice(5, 16).replace("T", " "),
      us_aqi: forecast.hourly.us_aqi[index],
      pm2_5: forecast.hourly.pm2_5[index],
    })) ?? [];

  return (
    <main
      style={{
        maxWidth: "1100px",
        margin: "0 auto",
        padding: "30px 20px",
        fontFamily: "Arial, sans-serif",
        color: "#0f172a",
      }}
    >
      <header style={{ marginBottom: "30px" }}>
        <h1 style={{ color: "#0f766e", fontSize: "36px" }}>
          AIRWISE AI
        </h1>
        <p>Air Quality Intelligence and Outdoor Activity Planning</p>
      </header>

      <section
        style={{
          background: "#f1f5f9",
          padding: "24px",
          borderRadius: "12px",
        }}
      >
        <h2>Search Air Quality by City</h2>

        <form
          onSubmit={searchCity}
          style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}
        >
          <input
            type="text"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Enter city name (e.g. Kurnool)"
            style={{
              flex: "1",
              minWidth: "220px",
              padding: "12px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "16px",
            }}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "12px 22px",
              background: "#0f766e",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Search
          </button>
        </form>
      </section>

      {loading && <p>Loading air-quality information...</p>}

      {error && (
        <p style={{ color: "#dc2626", marginTop: "20px" }}>
          {error}
        </p>
      )}

      {locations.length > 0 && (
        <section style={{ marginTop: "25px" }}>
          <h2>Select a Location</h2>

          {locations.map((location, index) => (
            <button
              key={`${location.name}-${location.latitude}-${index}`}
              onClick={() => selectLocation(location)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                padding: "14px",
                marginBottom: "10px",
                background: "white",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              <strong>{location.name}</strong>
              {" — "}
              {location.admin1 ? `${location.admin1}, ` : ""}
              {location.country ?? "Unknown country"}
            </button>
          ))}
        </section>
      )}

      {selected && (
        <section style={{ marginTop: "30px" }}>
          <h2>
            Air Quality: {selected.name}, {selected.country}
          </h2>
          <p>Timezone: {selected.timezone ?? "Not available"}</p>
          <p>
            Coordinates: {selected.latitude}, {selected.longitude}
          </p>
        </section>
      )}
{selected && (
  <section
    style={{
      marginTop: "25px",
      background: "white",
      padding: "20px",
      borderRadius: "12px",
    }}
  >
    <h2>Air Quality Location Map</h2>

    <div style={{ height: "400px", width: "100%" }}>
      <FixedMapContainer
        center={[selected.latitude, selected.longitude]}
        zoom={11}
        style={{ height: "100%", width: "100%" }}
        key={`${selected.latitude}-${selected.longitude}`}
      >
        <FixedTileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        >
          </FixedTileLayer>

        <Marker position={[selected.latitude, selected.longitude]}>
          <Popup>
            {selected.name}, {selected.country}
          </Popup>
        </Marker>
      </FixedMapContainer>
    </div>

    <p>Map data © OpenStreetMap contributors.</p>
  </section>
)}
      {air && (
        <section style={{ marginTop: "25px" }}>
          <h2>Current Air Quality</h2>

          <p>
            <strong>Provider time:</strong> {air.current.time}
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "15px",
            }}
          >
            {[
              ["US AQI", air.current.us_aqi],
              ["European AQI", air.current.european_aqi],
              ["PM2.5", `${air.current.pm2_5} μg/m³`],
              ["PM10", `${air.current.pm10} μg/m³`],
              ["Carbon Monoxide", `${air.current.carbon_monoxide} μg/m³`],
              ["Nitrogen Dioxide", `${air.current.nitrogen_dioxide} μg/m³`],
              ["Sulphur Dioxide", `${air.current.sulphur_dioxide} μg/m³`],
              ["Ozone", `${air.current.ozone} μg/m³`],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                style={{
                  background: "#f1f5f9",
                  padding: "18px",
                  borderRadius: "10px",
                }}
              >
                <p style={{ color: "#475569" }}>{label}</p>
                <h2 style={{ color: "#0f766e" }}>{value}</h2>
              </div>
            ))}
          </div>

          <p style={{ marginTop: "20px" }}>
            Source: {air.source}
          </p>
          <p>{air.data_type}</p>
          <p>{air.aqi_note}</p>

<div
  style={{
    background: "#ecfdf5",
    padding: "20px",
    marginTop: "20px",
    borderRadius: "12px",
    border: "1px solid #a7f3d0",
  }}
>
  <h2>Health Recommendations</h2>
  <h3>{getAQIRecommendation(air.current.us_aqi).category}</h3>
  <p>{getAQIRecommendation(air.current.us_aqi).message}</p>
  <p>
    Recommendations are based on the US AQI scale, not India's CPCB AQI scale.
  </p>
</div>

        </section>
      )}

      {forecast && (
        <section
          style={{
            background: "white",
            padding: "20px",
            marginTop: "25px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
          }}
        >
          <h2>Air Quality Forecast</h2>
          <p>Hourly US AQI and PM2.5 predictions for the next 3 days.</p>

          <div style={{ width: "100%", height: "320px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="time"
                  interval="preserveStartEnd"
                  tick={{ fontSize: 11 }}
                />
                <YAxis />
                <Tooltip />
                <Legend />

                <Line
                  type="monotone"
                  dataKey="us_aqi"
                  name="US AQI"
                  stroke="#0f766e"
                  dot={false}
                />

                <Line
                  type="monotone"
                  dataKey="pm2_5"
                  name="PM2.5"
                  stroke="#f59e0b"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <p>Source: {forecast.source}</p>
          <p>{forecast.data_type}</p>
          <p>
            Forecast values are model predictions, not direct monitoring
            station observations.
          </p>
        </section>
      )}

{selected && air && (
  <section
    style={{
      marginTop: "30px",
      padding: "20px",
      background: "#f1f5f9",
      borderRadius: "12px",
    }}
  >
    <h2>Compare Air Quality Between Cities</h2>

    <input
      type="text"
      value={comparisonCity}
      onChange={(event) => setComparisonCity(event.target.value)}
      placeholder="Enter another city"
      style={{
        padding: "12px",
        width: "65%",
        minWidth: "180px",
        marginRight: "10px",
        border: "1px solid #cbd5e1",
        borderRadius: "8px",
      }}
    />

    <button
      onClick={compareCity}
      disabled={loading}
      style={{
        padding: "12px 20px",
        background: "#0f766e",
        color: "white",
        border: "none",
        borderRadius: "8px",
        cursor: "pointer",
      }}
    >
      Compare
    </button>

    {comparisonAir && comparisonLocation && (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "15px",
          marginTop: "20px",
        }}
      >
        <div style={{ background: "white", padding: "20px", borderRadius: "10px" }}>
          <h3>{selected.name}</h3>
          <p>US AQI: {air.current.us_aqi}</p>
          <p>PM2.5: {air.current.pm2_5} μg/m³</p>
        </div>

        <div style={{ background: "white", padding: "20px", borderRadius: "10px" }}>
          <h3>{comparisonLocation.name}</h3>
          <p>US AQI: {comparisonAir.current.us_aqi}</p>
          <p>PM2.5: {comparisonAir.current.pm2_5} μg/m³</p>
        </div>

        <div style={{ gridColumn: "1 / -1" }}>
          <h3>Comparison Result</h3>
          <p>
            {air.current.us_aqi < comparisonAir.current.us_aqi
              ? `${selected.name} currently has a lower US AQI.`
              : air.current.us_aqi > comparisonAir.current.us_aqi
              ? `${comparisonLocation.name} currently has a lower US AQI.`
              : "Both cities currently have the same US AQI."}
          </p>
        </div>
      </div>
    )}
  </section>
)}

      <footer
        style={{
          marginTop: "40px",
          padding: "20px",
          borderTop: "1px solid #cbd5e1",
          color: "#64748b",
        }}
      >
        <p>
          AIRWISE AI | Air quality information is model-based and should
          not replace official health guidance.
        </p>
      </footer>
    </main>
  );
}

export default App;
