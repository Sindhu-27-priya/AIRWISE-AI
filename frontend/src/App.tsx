import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
const FixedMapContainer = MapContainer as any;
const FixedTileLayer = TileLayer as any;
import "leaflet/dist/leaflet.css";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabase";
import Auth from "./Auth";
import type { Session } from "@supabase/supabase-js";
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
import { jsPDF } from "jspdf";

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
  const [session, setSession] = useState<Session | null>(null);
const [authLoading, setAuthLoading] = useState(true);

useEffect(() => {
  supabase.auth.getSession().then(({ data }) => {
    setSession(data.session);
    setAuthLoading(false);
  });

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    setSession(session);
    setAuthLoading(false);
  });

  return () => subscription.unsubscribe();
}, []);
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
  const [favorites, setFavorites] = useState<Location[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [aqiThreshold, setAqiThreshold] = useState(100);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [alertMessage, setAlertMessage] = useState("");
  const [historyRows, setHistoryRows] = useState<any[]>([]);
  const [featureMessage, setFeatureMessage] = useState("");

  async function loadUserFeatures(userId: string) {
    const [favoriteResult, preferenceResult, historyResult] = await Promise.all([
      supabase.from("favorites").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("alert_preferences").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("aqi_history").select("*").eq("user_id", userId).order("recorded_at", { ascending: false }).limit(10),
    ]);

    if (!favoriteResult.error) {
      setFavorites(favoriteResult.data.map((item: any) => ({
        name: item.city_name,
        country: item.country,
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
      })));
    }
    if (preferenceResult.data) {
      setAqiThreshold(preferenceResult.data.aqi_threshold ?? 100);
      setAlertsEnabled(preferenceResult.data.alerts_enabled ?? true);
    }
    if (!historyResult.error) setHistoryRows(historyResult.data ?? []);
  }

  useEffect(() => {
    if (session?.user.id) loadUserFeatures(session.user.id);
  }, [session?.user.id]);

  async function toggleFavorite() {
    if (!session || !selected) return;
    setFeatureMessage("");
    if (isFavorite) {
      const { error } = await supabase.from("favorites")
        .delete()
        .eq("user_id", session.user.id)
        .eq("city_name", selected.name)
        .eq("latitude", selected.latitude)
        .eq("longitude", selected.longitude);
      if (error) setFeatureMessage(`Could not remove favorite: ${error.message}`);
      else {
        setIsFavorite(false);
        setFavorites((old) => old.filter((item) =>
          !(item.name === selected.name && item.latitude === selected.latitude && item.longitude === selected.longitude)
        ));
        setFeatureMessage("Removed from favorites.");
      }
    } else {
      const { error } = await supabase.from("favorites").insert({
        user_id: session.user.id,
        city_name: selected.name,
        country: selected.country ?? "",
        latitude: selected.latitude,
        longitude: selected.longitude,
      });
      if (error) setFeatureMessage(`Could not save favorite: ${error.message}`);
      else {
        setIsFavorite(true);
        setFavorites((old) => [...old, selected]);
        setFeatureMessage("Location saved to favorites.");
      }
    }
  }

  async function saveAlertSettings() {
    if (!session) return;
    const { error } = await supabase.from("alert_preferences").upsert({
      user_id: session.user.id,
      aqi_threshold: aqiThreshold,
      alerts_enabled: alertsEnabled,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    setFeatureMessage(error ? `Could not save alert settings: ${error.message}` : "Alert settings saved.");
  }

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

      const favoriteMatch = favorites.some((item) =>
        item.name === location.name &&
        item.latitude === location.latitude &&
        item.longitude === location.longitude
      );
      setIsFavorite(favoriteMatch);

      if (session?.user.id) {
        const { error: historyError } = await supabase.from("aqi_history").insert({
          user_id: session.user.id,
          city_name: location.name,
          us_aqi: airResponse.data.current.us_aqi,
          european_aqi: airResponse.data.current.european_aqi,
          pm2_5: airResponse.data.current.pm2_5,
          pm10: airResponse.data.current.pm10,
        });
        if (!historyError) {
          const { data } = await supabase.from("aqi_history")
            .select("*").eq("user_id", session.user.id)
            .order("recorded_at", { ascending: false }).limit(10);
          setHistoryRows(data ?? []);
        }

        if (alertsEnabled && airResponse.data.current.us_aqi >= aqiThreshold) {
          setAlertMessage(`AQI alert: ${location.name} has a US AQI of ${airResponse.data.current.us_aqi}, at or above your threshold of ${aqiThreshold}.`);
        } else {
          setAlertMessage("");
        }
      }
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

  function downloadPDFReport() {
    if (!selected || !air) return;

    const pdf = new jsPDF();
    const recommendation = getAQIRecommendation(air.current.us_aqi);
    const pageWidth = pdf.internal.pageSize.getWidth();
    const margin = 16;
    let y = 20;

    pdf.setFontSize(20);
    pdf.setTextColor(15, 118, 110);
    pdf.text("AIRWISE AI - Air Quality Report", margin, y);
    y += 10;

    pdf.setFontSize(11);
    pdf.setTextColor(45, 55, 72);
    pdf.text(`Location: ${selected.name}, ${selected.country ?? "Unknown country"}`, margin, y);
    y += 7;
    pdf.text(`Coordinates: ${selected.latitude}, ${selected.longitude}`, margin, y);
    y += 7;
    pdf.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
    y += 11;

    pdf.setFontSize(14);
    pdf.setTextColor(15, 118, 110);
    pdf.text("Current Air Quality", margin, y);
    y += 8;

    pdf.setFontSize(11);
    pdf.setTextColor(45, 55, 72);
    const currentDetails = [
      `US AQI: ${air.current.us_aqi}`,
      `European AQI: ${air.current.european_aqi}`,
      `PM2.5: ${air.current.pm2_5} micrograms/m3`,
      `PM10: ${air.current.pm10} micrograms/m3`,
      `Carbon Monoxide: ${air.current.carbon_monoxide} micrograms/m3`,
      `Nitrogen Dioxide: ${air.current.nitrogen_dioxide} micrograms/m3`,
      `Sulphur Dioxide: ${air.current.sulphur_dioxide} micrograms/m3`,
      `Ozone: ${air.current.ozone} micrograms/m3`,
      `Provider time: ${air.current.time}`,
      `Source: ${air.source}`,
    ];
    currentDetails.forEach((line) => {
      pdf.text(line, margin, y);
      y += 7;
    });

    y += 4;
    pdf.setFontSize(14);
    pdf.setTextColor(15, 118, 110);
    pdf.text("Health Recommendation", margin, y);
    y += 8;

    pdf.setFontSize(11);
    pdf.setTextColor(45, 55, 72);
    const recommendationLines = pdf.splitTextToSize(
      `${recommendation.category}: ${recommendation.message}`,
      pageWidth - margin * 2
    );
    pdf.text(recommendationLines, margin, y);
    y += recommendationLines.length * 6 + 3;

    const noteLines = pdf.splitTextToSize(
      "Recommendations are based on the US AQI scale, not India's CPCB AQI scale. This report is informational and does not replace official health guidance.",
      pageWidth - margin * 2
    );
    pdf.text(noteLines, margin, y);
    y += noteLines.length * 6 + 7;

    if (forecast) {
      if (y > 245) {
        pdf.addPage();
        y = 20;
      }
      pdf.setFontSize(14);
      pdf.setTextColor(15, 118, 110);
      pdf.text("Hourly Forecast (first 24 hours)", margin, y);
      y += 8;

      pdf.setFontSize(9);
      pdf.setTextColor(45, 55, 72);
      const forecastRows = forecast.hourly.time.slice(0, 24).map((time, index) =>
        `${time.replace("T", " ")} | US AQI: ${forecast.hourly.us_aqi[index]} | PM2.5: ${forecast.hourly.pm2_5[index]}`
      );
      forecastRows.forEach((line) => {
        if (y > 280) {
          pdf.addPage();
          y = 20;
        }
        pdf.text(line, margin, y);
        y += 6;
      });
      const forecastNote = forecast.data_type || "Forecast values are model predictions.";
      if (y > 275) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(pdf.splitTextToSize(forecastNote, pageWidth - margin * 2), margin, y);
    }

    const safeCityName = selected.name.replace(/[^a-z0-9-_]/gi, "_");
    pdf.save(`AIRWISE_AI_${safeCityName}_AQI_Report.pdf`);
  }

  if (authLoading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#f1f8f4",
        color: "#244b3b",
        fontFamily: "Arial, sans-serif"
      }}>
        Loading AIRWISE AI...
      </div>
    );
  }

  if (!session) {
    return <Auth onLogin={() => {}} />;
  }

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
      <header style={{
        marginBottom: "30px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "16px",
        flexWrap: "wrap"
      }}>
        <div>
          <h1 style={{ color: "#0f766e", fontSize: "36px", marginBottom: "8px" }}>
            AIRWISE AI
          </h1>
          <p>Air Quality Intelligence and Outdoor Activity Planning</p>
        </div>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap"
        }}>
          <span style={{ color: "#334155", fontSize: "14px" }}>
            Welcome, {session.user.user_metadata?.full_name || session.user.email}
          </span>
          <button
            onClick={async () => {
              const { error } = await supabase.auth.signOut();
              if (error) {
                setError("Unable to log out. Please try again.");
              }
            }}
            style={{
              padding: "10px 16px",
              background: "#16845c",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer"
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <section style={{ marginBottom: "22px", padding: "20px", background: "#e8f5ee", borderRadius: "12px" }}>
        <h2 style={{ marginTop: 0 }}>Your AIRWISE AI tools</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "18px" }}>
          <div>
            <h3>Saved locations</h3>
            {favorites.length === 0 ? <p>No favorites yet. Search for a city and save it.</p> : favorites.map((item, index) => (
              <button key={`${item.name}-${item.latitude}-${index}`} onClick={() => selectLocation(item)}
                style={{ display: "block", width: "100%", textAlign: "left", marginBottom: "7px", padding: "9px", border: "1px solid #b7d8c5", borderRadius: "7px", background: "white", cursor: "pointer" }}>
                {item.name}{item.country ? `, ${item.country}` : ""}
              </button>
            ))}
          </div>
          <div>
            <h3>AQI alert settings</h3>
            <label style={{ display: "block", marginBottom: "10px" }}>
              <input type="checkbox" checked={alertsEnabled} onChange={(event) => setAlertsEnabled(event.target.checked)} /> Enable in-app AQI alerts
            </label>
            <label style={{ display: "block", marginBottom: "10px" }}>
              Alert when US AQI reaches: <strong>{aqiThreshold}</strong>
            </label>
            <input type="range" min="25" max="300" step="5" value={aqiThreshold}
              onChange={(event) => setAqiThreshold(Number(event.target.value))} style={{ width: "100%" }} />
            <button onClick={saveAlertSettings} style={{ marginTop: "10px", padding: "9px 14px", background: "#16845c", color: "white", border: 0, borderRadius: "7px", cursor: "pointer" }}>
              Save alert settings
            </button>
          </div>
          <div>
            <h3>Recent AQI history</h3>
            {historyRows.length === 0 ? <p>Your AQI searches will appear here.</p> : historyRows.slice(0, 5).map((item, index) => (
              <p key={item.id ?? index} style={{ margin: "7px 0" }}>
                <strong>{item.city_name}</strong>: AQI {item.us_aqi}
                <br /><small>{new Date(item.recorded_at).toLocaleString()}</small>
              </p>
            ))}
          </div>
        </div>
        {featureMessage && <p style={{ color: "#166534" }}>{featureMessage}</p>}
      </section>

      {alertMessage && (
        <div role="alert" style={{ padding: "14px", marginBottom: "18px", background: "#fff1f0", border: "1px solid #f3b4ad", color: "#9f2d20", borderRadius: "9px" }}>
          <strong>{alertMessage}</strong>
        </div>
      )}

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

          <button onClick={toggleFavorite} style={{ padding: "10px 16px", background: isFavorite ? "#64748b" : "#16845c", color: "white", border: 0, borderRadius: "8px", cursor: "pointer" }}>
            {isFavorite ? "Remove from Favorites" : "★ Add to Favorites"}
          </button>

          <button
            onClick={downloadPDFReport}
            style={{
              marginLeft: "10px",
              marginTop: "8px",
              padding: "10px 16px",
              background: "#0f766e",
              color: "white",
              border: 0,
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Download PDF Report
          </button>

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
