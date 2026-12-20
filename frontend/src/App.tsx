
import { useEffect, useState, type FormEvent } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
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
  if (aqi <= 50)
    return {
      category: "Good",
      message: "Air quality is satisfactory. Enjoy normal outdoor activities.",
      className: "bg-emerald-50 border-emerald-200 text-emerald-900",
    };

  if (aqi <= 100)
    return {
      category: "Moderate",
      message:
        "Air quality is acceptable. Sensitive individuals should consider limiting prolonged outdoor exertion.",
      className: "bg-amber-50 border-amber-200 text-amber-900",
    };

  if (aqi <= 150)
    return {
      category: "Unhealthy for Sensitive Groups",
      message:
        "Children, older adults, and people with respiratory conditions should reduce prolonged outdoor exertion.",
      className: "bg-orange-50 border-orange-200 text-orange-900",
    };

  if (aqi <= 200)
    return {
      category: "Unhealthy",
      message: "Everyone should consider reducing prolonged outdoor activities.",
      className: "bg-rose-50 border-rose-200 text-rose-900",
    };

  if (aqi <= 300)
    return {
      category: "Very Unhealthy",
      message:
        "Avoid prolonged outdoor activities. Sensitive individuals should stay indoors where possible.",
      className: "bg-purple-50 border-purple-200 text-purple-900",
    };

  return {
    category: "Hazardous",
    message:
      "Avoid outdoor activities and follow official local health advisories.",
    className: "bg-red-50 border-red-200 text-red-900",
  };
}

// SMART HEALTH ADVISORY
function getHealthAdvisories(aqi: number) {
  if (aqi <= 50) {
    return [
      {
        group: "Children",
        icon: "🧒",
        status: "Good conditions",
        advice: "Children can enjoy their usual outdoor activities.",
        action: "Allow normal outdoor play and encourage regular water breaks.",
        color: "border-emerald-200 bg-emerald-50 text-emerald-900",
      },
      {
        group: "Older Adults",
        icon: "👴",
        status: "Good conditions",
        advice: "Normal outdoor activities are generally suitable.",
        action: "Continue usual routines and pay attention to any discomfort.",
        color: "border-emerald-200 bg-emerald-50 text-emerald-900",
      },
      {
        group: "Respiratory-Sensitive People",
        icon: "🫁",
        status: "Good conditions",
        advice: "Air quality is generally suitable for normal activities.",
        action: "Continue your usual routine and monitor any symptoms.",
        color: "border-emerald-200 bg-emerald-50 text-emerald-900",
      },
      {
        group: "General Public",
        icon: "👥",
        status: "Good conditions",
        advice: "Air quality is satisfactory for the general population.",
        action: "Enjoy normal outdoor activities.",
        color: "border-emerald-200 bg-emerald-50 text-emerald-900",
      },
    ];
  }

  if (aqi <= 100) {
    return [
      {
        group: "Children",
        icon: "🧒",
        status: "Generally acceptable",
        advice: "Most children can continue normal outdoor activities.",
        action: "Watch for coughing or breathing discomfort during prolonged play.",
        color: "border-amber-200 bg-amber-50 text-amber-900",
      },
      {
        group: "Older Adults",
        icon: "👴",
        status: "Use awareness",
        advice: "Most older adults can continue normal activities.",
        action: "Consider reducing prolonged outdoor exertion if discomfort occurs.",
        color: "border-amber-200 bg-amber-50 text-amber-900",
      },
      {
        group: "Respiratory-Sensitive People",
        icon: "🫁",
        status: "Be attentive",
        advice: "Unusually sensitive individuals may experience symptoms.",
        action: "Monitor symptoms and consider reducing prolonged outdoor exertion.",
        color: "border-amber-200 bg-amber-50 text-amber-900",
      },
      {
        group: "General Public",
        icon: "👥",
        status: "Generally acceptable",
        advice: "Air quality is generally acceptable.",
        action: "Continue normal activities and pay attention to unusual discomfort.",
        color: "border-amber-200 bg-amber-50 text-amber-900",
      },
    ];
  }

  if (aqi <= 150) {
    return [
      {
        group: "Children",
        icon: "🧒",
        status: "Reduce outdoor exertion",
        advice: "Children may be more affected by polluted air.",
        action: "Reduce prolonged outdoor play and choose less strenuous activities.",
        color: "border-orange-200 bg-orange-50 text-orange-900",
      },
      {
        group: "Older Adults",
        icon: "👴",
        status: "Take precautions",
        advice: "Older adults may be more sensitive to air pollution.",
        action: "Reduce prolonged outdoor exertion and consider indoor activities.",
        color: "border-orange-200 bg-orange-50 text-orange-900",
      },
      {
        group: "Respiratory-Sensitive People",
        icon: "🫁",
        status: "Limit outdoor exposure",
        advice: "People with respiratory conditions may experience increased symptoms.",
        action: "Avoid prolonged outdoor exertion and follow your healthcare professional's guidance.",
        color: "border-orange-200 bg-orange-50 text-orange-900",
      },
      {
        group: "General Public",
        icon: "👥",
        status: "Be cautious",
        advice: "Most people may not experience effects, but some may be affected.",
        action: "Monitor how you feel and reduce prolonged outdoor exertion if discomfort occurs.",
        color: "border-orange-200 bg-orange-50 text-orange-900",
      },
    ];
  }

  if (aqi <= 200) {
    return [
      {
        group: "Children",
        icon: "🧒",
        status: "Avoid prolonged outdoor activity",
        advice: "Children should reduce exposure to polluted outdoor air.",
        action: "Prefer indoor activities and avoid strenuous outdoor play.",
        color: "border-rose-200 bg-rose-50 text-rose-900",
      },
      {
        group: "Older Adults",
        icon: "👴",
        status: "Limit outdoor exposure",
        advice: "Older adults should take extra care.",
        action: "Stay indoors when possible and avoid strenuous outdoor activities.",
        color: "border-rose-200 bg-rose-50 text-rose-900",
      },
      {
        group: "Respiratory-Sensitive People",
        icon: "🫁",
        status: "High caution",
        advice: "Air pollution may worsen respiratory symptoms.",
        action: "Avoid outdoor exertion and follow medical and official health guidance.",
        color: "border-rose-200 bg-rose-50 text-rose-900",
      },
      {
        group: "General Public",
        icon: "👥",
        status: "Reduce outdoor activity",
        advice: "Everyone may begin to experience health effects.",
        action: "Reduce prolonged or strenuous outdoor activities.",
        color: "border-rose-200 bg-rose-50 text-rose-900",
      },
    ];
  }

  if (aqi <= 300) {
    return [
      {
        group: "Children",
        icon: "🧒",
        status: "Avoid outdoor activities",
        advice: "Children should avoid outdoor physical activity.",
        action: "Stay indoors where possible and follow official health guidance.",
        color: "border-purple-200 bg-purple-50 text-purple-900",
      },
      {
        group: "Older Adults",
        icon: "👴",
        status: "Avoid outdoor exposure",
        advice: "Older adults should minimise outdoor exposure.",
        action: "Prefer indoor environments and seek medical advice if symptoms occur.",
        color: "border-purple-200 bg-purple-50 text-purple-900",
      },
      {
        group: "Respiratory-Sensitive People",
        icon: "🫁",
        status: "Very high caution",
        advice: "Sensitive individuals may experience serious effects.",
        action: "Remain indoors where possible and follow official medical guidance.",
        color: "border-purple-200 bg-purple-50 text-purple-900",
      },
      {
        group: "General Public",
        icon: "👥",
        status: "Limit outdoor exposure",
        advice: "Health effects may occur for everyone.",
        action: "Avoid outdoor exertion and reduce unnecessary outdoor exposure.",
        color: "border-purple-200 bg-purple-50 text-purple-900",
      },
    ];
  }

  return [
    {
      group: "Children",
      icon: "🧒",
      status: "Hazardous conditions",
      advice: "Children should avoid outdoor activities.",
      action: "Stay indoors where possible and follow official health advisories.",
      color: "border-red-200 bg-red-50 text-red-900",
    },
    {
      group: "Older Adults",
      icon: "👴",
      status: "Hazardous conditions",
      advice: "Older adults should avoid outdoor exposure.",
      action: "Remain indoors where possible and follow official health guidance.",
      color: "border-red-200 bg-red-50 text-red-900",
    },
    {
      group: "Respiratory-Sensitive People",
      icon: "🫁",
      status: "Very high risk",
      advice: "People with respiratory conditions should take extra precautions.",
      action: "Avoid outdoor exposure and follow healthcare professional guidance.",
      color: "border-red-200 bg-red-50 text-red-900",
    },
    {
      group: "General Public",
      icon: "👥",
      status: "Hazardous conditions",
      advice: "Everyone may experience serious health effects.",
      action: "Avoid outdoor activities and follow official local health advisories.",
      color: "border-red-200 bg-red-50 text-red-900",
    },
  ];
}

const panel =
  "rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-7";

const eyebrow =
  "text-xs font-bold uppercase tracking-[0.18em] text-emerald-700";

const heading =
  "mt-1 text-xl font-bold tracking-tight text-slate-800 sm:text-2xl";

const muted = "text-sm leading-6 text-slate-500";

const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-50";

const field =
  "min-w-0 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100";

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [city, setCity] = useState("");
  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState<Location | null>(null);

  const [air, setAir] = useState<AirQuality | null>(null);
  const [forecast, setForecast] = useState<ForecastData | null>(null);

  const [comparisonCity, setComparisonCity] = useState("");
  const [comparisonAir, setComparisonAir] =
    useState<AirQuality | null>(null);
  const [comparisonLocation, setComparisonLocation] =
    useState<Location | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [favorites, setFavorites] = useState<Location[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);

  const [aqiThreshold, setAqiThreshold] = useState(100);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [savingAlerts, setSavingAlerts] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");

  const [historyRows, setHistoryRows] = useState<any[]>([]);

  const [featureMessage, setFeatureMessage] = useState("");
  const [featureMessageType, setFeatureMessageType] =
    useState<"success" | "error" | "">("");

  // Smart Outdoor Activity Planner state
  const [activityType, setActivityType] = useState("Walking");
  const [activityDuration, setActivityDuration] = useState(30);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) setError("Unable to check login session.");

      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function loadUserFeatures(userId: string) {
    const [
      favoriteResult,
      preferenceResult,
      historyResult,
    ] = await Promise.all([
      supabase
        .from("favorites")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),

      supabase
        .from("alert_preferences")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),

      supabase
        .from("aqi_history")
        .select("*")
        .eq("user_id", userId)
        .order("recorded_at", { ascending: false })
        .limit(10),
    ]);

    if (!favoriteResult.error) {
      setFavorites(
        (favoriteResult.data ?? []).map((item: any) => ({
          name: item.city_name,
          country: item.country,
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
        }))
      );
    }

    if (preferenceResult.error) {
      console.error("Alert settings load error:", preferenceResult.error);
    } else if (preferenceResult.data) {
      setAqiThreshold(preferenceResult.data.aqi_threshold ?? 100);
      setAlertsEnabled(preferenceResult.data.alerts_enabled ?? true);
    }

    if (!historyResult.error) {
      setHistoryRows(historyResult.data ?? []);
    }
  }

  useEffect(() => {
    if (session?.user.id) {
      loadUserFeatures(session.user.id);
    } else {
      setFavorites([]);
      setHistoryRows([]);
    }
  }, [session?.user.id]);

  function showFeatureMessage(
    message: string,
    type: "success" | "error"
  ) {
    setFeatureMessage(message);
    setFeatureMessageType(type);
  }

  async function toggleFavorite() {
    if (!session || !selected) {
      showFeatureMessage(
        "Please login and select a city first.",
        "error"
      );
      return;
    }

    setFeatureMessage("");

    if (isFavorite) {
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", session.user.id)
        .eq("city_name", selected.name)
        .eq("latitude", selected.latitude)
        .eq("longitude", selected.longitude);

      if (error) {
        showFeatureMessage(
          `Could not remove favorite: ${error.message}`,
          "error"
        );
        return;
      }

      setIsFavorite(false);

      setFavorites((old) =>
        old.filter(
          (item) =>
            !(
              item.name === selected.name &&
              item.latitude === selected.latitude &&
              item.longitude === selected.longitude
            )
        )
      );

      showFeatureMessage("Location removed from favorites.", "success");
    } else {
      const { error } = await supabase.from("favorites").insert({
        user_id: session.user.id,
        city_name: selected.name,
        country: selected.country ?? "",
        latitude: selected.latitude,
        longitude: selected.longitude,
      });

      if (error) {
        showFeatureMessage(
          `Could not save favorite: ${error.message}`,
          "error"
        );
        return;
      }

      setIsFavorite(true);
      setFavorites((old) => [...old, selected]);

      showFeatureMessage("Location saved to favorites!", "success");
    }
  }

  async function saveAlertSettings() {
    if (!session?.user.id) {
      showFeatureMessage(
        "Please login to save alert settings.",
        "error"
      );
      return;
    }

    setSavingAlerts(true);
    setFeatureMessage("");

    try {
      const { error } = await supabase
        .from("alert_preferences")
        .upsert(
          {
            user_id: session.user.id,
            aqi_threshold: aqiThreshold,
            alerts_enabled: alertsEnabled,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (error) throw error;

      showFeatureMessage(
        "Your AQI alert settings have been saved successfully!",
        "success"
      );
    } catch (err: any) {
      console.error("Save alert settings error:", err);

      showFeatureMessage(
        `Unable to save alert settings: ${
          err.message ?? "Unknown error"
        }`,
        "error"
      );
    } finally {
      setSavingAlerts(false);
    }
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
    setIsFavorite(false);
    setAlertMessage("");
    setLoading(true);

    try {
      const response = await api.get("/api/search-location", {
        params: { name: city.trim() },
      });

      setLocations(response.data.results ?? []);

      if (!response.data.results?.length) {
        setError("No matching locations found. Try another city.");
      }
    } catch (err) {
      console.error(err);
      setError("Unable to search for this city. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function selectLocation(location: Location) {
    setSelected(location);
    setAir(null);
    setForecast(null);
    setError("");
    setAlertMessage("");
    setFeatureMessage("");
    setComparisonAir(null);
    setComparisonLocation(null);
    setLoading(true);

    setIsFavorite(
      favorites.some(
        (item) =>
          item.name === location.name &&
          item.latitude === location.latitude &&
          item.longitude === location.longitude
      )
    );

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

      if (session?.user.id) {
        const { error: historyError } = await supabase
          .from("aqi_history")
          .insert({
            user_id: session.user.id,
            city_name: location.name,
            us_aqi: airResponse.data.current.us_aqi,
            european_aqi: airResponse.data.current.european_aqi,
            pm2_5: airResponse.data.current.pm2_5,
            pm10: airResponse.data.current.pm10,
          });

        if (!historyError) {
          const { data, error: readError } = await supabase
            .from("aqi_history")
            .select("*")
            .eq("user_id", session.user.id)
            .order("recorded_at", { ascending: false })
            .limit(10);

          if (!readError) setHistoryRows(data ?? []);
        }

        if (
          alertsEnabled &&
          airResponse.data.current.us_aqi >= aqiThreshold
        ) {
          setAlertMessage(
            `AQI Alert: ${location.name} has a US AQI of ${airResponse.data.current.us_aqi}, which has reached your threshold of ${aqiThreshold}.`
          );
        }
      }
    } catch (err) {
      console.error(err);
      setError(
        "Unable to retrieve air-quality or forecast data. Please check the backend."
      );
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
        params: { name: comparisonCity.trim() },
      });

      const results: Location[] = searchResponse.data.results ?? [];

      if (!results.length) {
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
    } catch (err) {
      console.error(err);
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

  // Smart Outdoor Activity Planner calculations
  const activitySuggestions = (() => {
    if (!forecast) return [];

    const hourly = forecast.hourly;

    const durationHours = Math.max(
      1,
      Math.ceil(activityDuration / 60)
    );

    const suggestions: {
      time: string;
      aqi: number;
      category: string;
      message: string;
      className: string;
    }[] = [];

    const maxStartIndex = Math.min(
      24,
      hourly.time.length - durationHours + 1
    );

    for (let i = 0; i < maxStartIndex; i++) {
      const values = hourly.us_aqi.slice(i, i + durationHours);

      if (
        values.length !== durationHours ||
        values.some((value) => !Number.isFinite(value))
      ) {
        continue;
      }

      const maximumAQI = Math.max(...values);

      let message = "";
      let category = "";
      let className = "";

      if (maximumAQI <= 50) {
        category = "Good window";
        message = "Suitable forecast conditions for this activity.";
        className = "border-emerald-200 bg-emerald-50 text-emerald-900";
      } else if (maximumAQI <= 100) {
        category = "Generally acceptable";
        message = "Generally acceptable. Sensitive individuals should use caution.";
        className = "border-amber-200 bg-amber-50 text-amber-900";
      } else if (maximumAQI <= 150) {
        category = "Use caution";
        message = "Consider reducing intensity or postponing, especially for sensitive groups.";
        className = "border-orange-200 bg-orange-50 text-orange-900";
      } else {
        category = "Not recommended";
        message = "Avoid strenuous outdoor activity during this forecast period.";
        className = "border-rose-200 bg-rose-50 text-rose-900";
      }

      suggestions.push({
        time: hourly.time[i],
        aqi: maximumAQI,
        category,
        message,
        className,
      });
    }

    return suggestions.sort((a, b) => a.aqi - b.aqi).slice(0, 3);
  })();

  // Smart Health Advisory calculations
  const healthAdvisories = air
    ? getHealthAdvisories(air.current.us_aqi)
    : [];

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

    [
      `Location: ${selected.name}, ${selected.country ?? "Unknown country"}`,
      `Coordinates: ${selected.latitude}, ${selected.longitude}`,
      `Generated: ${new Date().toLocaleString()}`,
    ].forEach((line) => {
      pdf.text(line, margin, y);
      y += 7;
    });

    y += 5;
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
    y += recommendationLines.length * 6 + 4;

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

      const rows = forecast.hourly.time.slice(0, 24).map(
        (time, index) =>
          `${time.replace("T", " ")} | US AQI: ${
            forecast.hourly.us_aqi[index]
          } | PM2.5: ${forecast.hourly.pm2_5[index]}`
      );

      rows.forEach((line) => {
        if (y > 280) {
          pdf.addPage();
          y = 20;
        }

        pdf.text(line, margin, y);
        y += 6;
      });

      if (y > 275) {
        pdf.addPage();
        y = 20;
      }

      pdf.text(
        pdf.splitTextToSize(
          forecast.data_type || "Forecast values are model predictions.",
          pageWidth - margin * 2
        ),
        margin,
        y
      );
    }

    pdf.save(
      `AIRWISE_AI_${selected.name.replace(/[^a-z0-9-_]/gi, "_")}_AQI_Report.pdf`
    );
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-emerald-50 text-emerald-900">
        <div className="mb-4 h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700" />
        <h2 className="text-2xl font-bold">AIRWISE AI</h2>
        <p className="mt-2 text-sm text-slate-500">
          Preparing your air quality dashboard...
        </p>
      </div>
    );
  }

  if (!session) return <Auth onLogin={() => {}} />;

  const recommendation = air
    ? getAQIRecommendation(air.current.us_aqi)
    : null;

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,_#dff5e9_0%,_transparent_38%),linear-gradient(135deg,_#f5faf6_0%,_#eef7f2_55%,_#f7fbff_100%)] px-4 py-5 text-slate-800 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <header className="mb-6 flex flex-col gap-4 rounded-3xl border border-white/80 bg-white/85 p-5 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-3xl">
              🌿
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight text-emerald-900 sm:text-3xl">
                AIRWISE <span className="text-emerald-600">AI</span>
              </h1>

              <p className="text-xs font-medium text-slate-500 sm:text-sm">
                Air Quality Intelligence & Outdoor Activity Planning
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="max-w-full truncate rounded-full bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800">
              Welcome,{" "}
              {session.user.user_metadata?.full_name || session.user.email}
            </span>

            <button
              className={secondaryButton}
              onClick={async () => {
                const { error } = await supabase.auth.signOut();

                if (error) {
                  setError("Unable to log out. Please try again.");
                }
              }}
            >
              Logout
            </button>
          </div>
        </header>

        {/* HERO */}
        <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-600 px-6 py-9 text-white shadow-lg sm:px-10 sm:py-12">
          <div className="relative z-10 max-w-2xl">
            <span className="text-xs font-bold tracking-[0.2em] text-emerald-100">
              YOUR PERSONAL AIR QUALITY ASSISTANT
            </span>

            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">
              Breathe Smart.
              <br className="hidden sm:block" /> Live Better.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-emerald-50 sm:text-base">
              Monitor air quality, understand pollution levels, and make informed outdoor activity decisions.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-lime-300" />
              Your air quality companion
            </div>
          </div>

          <div className="pointer-events-none absolute -right-5 -top-12 text-[180px] opacity-15 sm:right-8 sm:text-[230px]">
            🌿
          </div>

          <div className="pointer-events-none absolute -bottom-16 right-28 h-56 w-56 rounded-full border-[30px] border-white/10" />
        </section>

        {/* PERSONAL DASHBOARD */}
        <section className={`${panel} mb-6`}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className={eyebrow}>PERSONAL DASHBOARD</span>
              <h2 className={heading}>Your AIRWISE AI Tools</h2>
            </div>

            <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
              ● Account active
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">

            {/* FAVORITES */}
            <div className="rounded-2xl border border-emerald-100 bg-[#f8fcf9] p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="text-2xl">📍</span>
                <h3 className="font-bold text-slate-800">Saved Locations</h3>
              </div>

              {favorites.length === 0 ? (
                <p className={muted}>
                  No favorites yet. Search for a city and save it.
                </p>
              ) : (
                <div className="space-y-2">
                  {favorites.map((item, index) => (
                    <button
                      key={`${item.name}-${item.latitude}-${index}`}
                      className="flex w-full items-center justify-between rounded-xl border border-emerald-100 bg-white px-3 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                      onClick={() => selectLocation(item)}
                    >
                      <span>
                        {item.name}
                        {item.country ? `, ${item.country}` : ""}
                      </span>
                      <span className="text-emerald-700">→</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ALERT SETTINGS */}
            <div className="rounded-2xl border border-emerald-100 bg-[#f8fcf9] p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="text-2xl">🔔</span>
                <h3 className="font-bold text-slate-800">AQI Alert Settings</h3>
              </div>

              <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-600">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-emerald-700"
                  checked={alertsEnabled}
                  onChange={(e) => setAlertsEnabled(e.target.checked)}
                />
                Enable in-app AQI alerts
              </label>

              <div className="mt-5 flex items-center justify-between text-sm">
                <span className="text-slate-600">Alert threshold</span>
                <strong className="text-emerald-800">{aqiThreshold} AQI</strong>
              </div>

              <input
                aria-label="AQI alert threshold"
                className="mt-3 w-full accent-emerald-700"
                type="range"
                min="25"
                max="300"
                step="5"
                value={aqiThreshold}
                onChange={(e) => setAqiThreshold(Number(e.target.value))}
              />

              <div className="flex justify-between text-xs text-slate-400">
                <span>25</span>
                <span>300</span>
              </div>

              <button
                className={`${primaryButton} mt-4 w-full`}
                onClick={saveAlertSettings}
                disabled={savingAlerts}
              >
                {savingAlerts ? "Saving settings..." : "Save Alert Settings"}
              </button>
            </div>

            {/* HISTORY */}
            <div className="rounded-2xl border border-emerald-100 bg-[#f8fcf9] p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="text-2xl">📊</span>
                <h3 className="font-bold text-slate-800">Recent AQI History</h3>
              </div>

              {historyRows.length === 0 ? (
                <p className={muted}>Your AQI searches will appear here.</p>
              ) : (
                <div className="space-y-3">
                  {historyRows.slice(0, 5).map((item, index) => (
                    <div
                      className="flex items-center justify-between border-b border-emerald-100 pb-2 last:border-0"
                      key={item.id ?? index}
                    >
                      <div className="min-w-0">
                        <strong className="block truncate text-sm text-slate-700">
                          {item.city_name}
                        </strong>

                        <small className="text-xs text-slate-400">
                          {new Date(item.recorded_at).toLocaleString()}
                        </small>
                      </div>

                      <span className="rounded-lg bg-emerald-100 px-3 py-1 font-bold text-emerald-800">
                        {item.us_aqi}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {featureMessage && (
            <div
              role="status"
              className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                featureMessageType === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {featureMessageType === "error" ? "⚠ " : "✓ "}
              {featureMessage}
            </div>
          )}
        </section>

        {/* ALERT MESSAGE */}
        {alertMessage && (
          <div
            role="alert"
            className="mb-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
          >
            <span className="text-xl">⚠️</span>
            <div>
              <strong>AQI Health Alert</strong>
              <p className="mt-1 text-sm">{alertMessage}</p>
            </div>
          </div>
        )}

        {/* CITY SEARCH */}
        <section className={`${panel} mb-6`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className={eyebrow}>EXPLORE YOUR CITY</span>
              <h2 className={heading}>Search Air Quality</h2>
              <p className={`${muted} mt-1`}>
                Enter a city to view its latest air quality information.
              </p>
            </div>

            <span className="text-4xl">🌤️</span>
          </div>

          <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={searchCity}>
            <input
              className={field}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city name (e.g. Kurnool)"
            />

            <button
              className={`${primaryButton} shrink-0`}
              type="submit"
              disabled={loading}
            >
              {loading ? "Searching..." : "Search City →"}
            </button>
          </form>
        </section>

        {/* LOADING */}
        {loading && (
          <div className="mb-5 flex items-center justify-center gap-3 rounded-2xl bg-white/80 p-4 text-sm font-medium text-emerald-800">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-700" />
            Loading air-quality information...
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {/* SEARCH RESULTS */}
        {locations.length > 0 && (
          <section className={`${panel} mb-6`}>
            <span className={eyebrow}>SEARCH RESULTS</span>
            <h2 className={heading}>Select a Location</h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {locations.map((location, index) => (
                <button
                  key={`${location.name}-${location.latitude}-${index}`}
                  className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-[#f8fcf9] p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
                  onClick={() => selectLocation(location)}
                >
                  <span className="text-2xl">📍</span>

                  <span className="min-w-0 flex-1">
                    <strong className="block text-slate-800">{location.name}</strong>

                    <small className="text-slate-500">
                      {location.admin1 ? `${location.admin1}, ` : ""}
                      {location.country ?? "Unknown country"}
                    </small>
                  </span>

                  <span className="text-emerald-700">→</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* SELECTED LOCATION */}
        {selected && (
          <section className={`${panel} mb-6`}>
            <span className={eyebrow}>SELECTED LOCATION</span>

            <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className={heading}>
                  {selected.name}
                  {selected.country ? `, ${selected.country}` : ""}
                </h2>

                <p className={`${muted} mt-2`}>
                  Timezone: {selected.timezone ?? "Not available"}
                </p>

                <p className={muted}>
                  Coordinates: {selected.latitude}, {selected.longitude}
                </p>
              </div>

              <span className="text-4xl">📍</span>
            </div>
          </section>
        )}

        {/* LOCATION MAP */}
        {selected && (
          <section className={`${panel} mb-6`}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className={eyebrow}>LOCATION OVERVIEW</span>
                <h2 className={heading}>Air Quality Location Map</h2>
              </div>

              <span className="text-2xl">🗺️</span>
            </div>

            <div className="h-[340px] overflow-hidden rounded-2xl border border-emerald-100">
              <MapContainer
                center={[selected.latitude, selected.longitude]}
                zoom={11}
                style={{ height: "100%", width: "100%" }}
                key={`${selected.latitude}-${selected.longitude}`}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <Marker position={[selected.latitude, selected.longitude]}>
                  <Popup>
                    {selected.name}, {selected.country}
                  </Popup>
                </Marker>
              </MapContainer>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Map data © OpenStreetMap contributors.
            </p>
          </section>
        )}

        {/* CURRENT AIR QUALITY */}
        {air && selected && (
          <section className={`${panel} mb-6`}>
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <span className={eyebrow}>LIVE AIR QUALITY DATA</span>
                <h2 className={heading}>Current Air Quality</h2>

                <p className={`${muted} mt-1`}>
                  Provider time: {air.current.time}
                </p>
              </div>

              <div className="rounded-2xl bg-emerald-50 px-7 py-4 text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  US AQI
                </span>

                <strong className="block text-5xl font-black tracking-tight text-emerald-800">
                  {air.current.us_aqi}
                </strong>

                <small className="font-semibold text-emerald-700">
                  {recommendation?.category}
                </small>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["European AQI", air.current.european_aqi, "🌍"],
                ["PM2.5", `${air.current.pm2_5} μg/m³`, "🌫️"],
                ["PM10", `${air.current.pm10} μg/m³`, "💨"],
                ["Carbon Monoxide", `${air.current.carbon_monoxide} μg/m³`, "🧪"],
                ["Nitrogen Dioxide", `${air.current.nitrogen_dioxide} μg/m³`, "🔬"],
                ["Sulphur Dioxide", `${air.current.sulphur_dioxide} μg/m³`, "⚗️"],
                ["Ozone", `${air.current.ozone} μg/m³`, "☀️"],
              ].map(([label, value, icon]) => (
                <div
                  key={String(label)}
                  className="rounded-2xl border border-emerald-100 bg-[#f8fcf9] p-4"
                >
                  <span className="text-2xl">{icon}</span>

                  <p className="mt-3 text-xs font-medium text-slate-500">{label}</p>

                  <strong className="mt-1 block break-words text-xl font-bold text-slate-800">
                    {value}
                  </strong>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              <strong className="text-slate-700">Source:</strong> {air.source}
              <p className="mt-1">{air.data_type}</p>

              {air.aqi_note && <p className="mt-1">{air.aqi_note}</p>}
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                className={isFavorite ? secondaryButton : primaryButton}
                onClick={toggleFavorite}
              >
                {isFavorite ? "★ Remove from Favorites" : "☆ Add to Favorites"}
              </button>

              <button className={secondaryButton} onClick={downloadPDFReport}>
                ↓ Download PDF Report
              </button>
            </div>

            <div className={`mt-6 rounded-2xl border p-5 ${recommendation?.className}`}>
              <span className="text-xs font-bold uppercase tracking-widest opacity-75">
                HEALTH RECOMMENDATION
              </span>

              <h2 className="mt-2 text-xl font-bold">
                {recommendation?.category}
              </h2>

              <p className="mt-2 text-sm leading-6">
                {recommendation?.message}
              </p>

              <small className="mt-3 block opacity-75">
                Recommendations are based on the US AQI scale, not India's CPCB AQI scale. Follow official local health guidance.
              </small>
            </div>
          </section>
        )}

        {/* FORECAST */}
        {forecast && (
          <section className={`${panel} mb-6`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className={eyebrow}>UPCOMING CONDITIONS</span>
                <h2 className={heading}>Air Quality Forecast</h2>

                <p className={`${muted} mt-1`}>
                  Hourly US AQI and PM2.5 predictions for the next 3 days.
                </p>
              </div>

              <span className="text-3xl">📈</span>
            </div>

            <div className="mt-6 h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2eee7" />
                  <XAxis
                    dataKey="time"
                    interval="preserveStartEnd"
                    tick={{ fontSize: 11, fill: "#64786d" }}
                  />
                  <YAxis tick={{ fill: "#64786d" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #dcebe1",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="us_aqi"
                    name="US AQI"
                    stroke="#0f9279"
                    strokeWidth={3}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="pm2_5"
                    name="PM2.5"
                    stroke="#e9a23b"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              <strong>Source:</strong> {forecast.source}
              <p className="mt-1">{forecast.data_type}</p>

              <small className="mt-1 block">
                Forecast values are model predictions, not direct monitoring station observations.
              </small>
            </div>
          </section>
        )}

        {/* SMART OUTDOOR ACTIVITY PLANNER */}
        {selected && air && forecast && (
          <section className={`${panel} mb-6`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className={eyebrow}>SMART ACTIVITY ASSISTANT</span>
                <h2 className={heading}>Smart Outdoor Activity Planner</h2>

                <p className={`${muted} mt-1`}>
                  Find forecast time slots with comparatively lower air pollution for your outdoor activities.
                </p>
              </div>

              <span className="text-4xl">🏃</span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Choose your activity
                </label>

                <select
                  className={field}
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value)}
                >
                  <option value="Walking">🚶 Walking</option>
                  <option value="Jogging">🏃 Jogging</option>
                  <option value="Cycling">🚴 Cycling</option>
                  <option value="Outdoor Yoga">🧘 Outdoor Yoga</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Activity duration
                </label>

                <select
                  className={field}
                  value={activityDuration}
                  onChange={(e) => setActivityDuration(Number(e.target.value))}
                >
                  <option value={30}>30 Minutes</option>
                  <option value={45}>45 Minutes</option>
                  <option value={60}>60 Minutes</option>
                </select>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-emerald-100 bg-[#f2faf5] p-5">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🌱</span>

                <div>
                  <h3 className="font-bold text-emerald-900">Your Activity Plan</h3>
                  <p className="text-sm text-emerald-700">
                    {activityType} · {activityDuration} minutes · {selected.name}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-slate-600">
                We analyse the next 24 hours of hourly US AQI forecast values and identify time slots with lower predicted pollution. The displayed AQI is the maximum forecast value across the selected activity window.
              </p>
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-bold text-slate-800">Recommended Time Slots</h3>
              <p className="mt-1 text-sm text-slate-500">
                Top 3 available forecast windows ranked by lower AQI.
              </p>

              {activitySuggestions.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                  No suitable forecast time slots could be calculated. Please check the forecast data and try again.
                </div>
              ) : (
                <div className="mt-4 grid gap-4 lg:grid-cols-3">
                  {activitySuggestions.map((slot, index) => (
                    <div
                      key={`${slot.time}-${index}`}
                      className={`rounded-2xl border p-5 ${slot.className}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider opacity-75">
                          OPTION {index + 1}
                        </span>

                        <span className="text-2xl">
                          {slot.aqi <= 50
                            ? "🌿"
                            : slot.aqi <= 100
                              ? "🌤️"
                              : slot.aqi <= 150
                                ? "⚠️"
                                : "🚫"}
                        </span>
                      </div>

                      <p className="mt-3 text-xs font-semibold opacity-75">FORECAST TIME</p>
                      <h4 className="mt-1 text-lg font-bold">{slot.time.replace("T", " ")}</h4>

                      <div className="mt-4 flex items-end gap-2">
                        <strong className="text-4xl font-black">{slot.aqi}</strong>
                        <span className="pb-1 text-xs font-semibold">US AQI</span>
                      </div>

                      <p className="mt-3 text-sm font-bold">{slot.category}</p>
                      <p className="mt-2 text-sm leading-6">{slot.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 rounded-xl border border-sky-100 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
              <strong>Important:</strong> These are forecast-based suggestions, not guarantees of safe conditions. AQI forecasts may change. People who are sensitive to air pollution should follow official health advice and avoid outdoor exercise when conditions are unhealthy. This planner uses the US AQI scale.
            </div>
          </section>
        )}

        {/* NEW FEATURE: SMART HEALTH ADVISORY */}
        {selected && air && (
          <section className={`${panel} mb-6`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className={eyebrow}>PERSONAL HEALTH AWARENESS</span>
                <h2 className={heading}>Smart Health Advisory</h2>
                <p className={`${muted} mt-1`}>
                  Understand how the current air quality may affect different groups of people.
                </p>
              </div>

              <span className="text-4xl">🩺</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-[#f2faf5] p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                  CURRENT AIR QUALITY IN {selected.name.toUpperCase()}
                </p>
                <h3 className="mt-2 text-xl font-bold text-slate-800">
                  {recommendation?.category}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {recommendation?.message}
                </p>
              </div>

              <div className="rounded-2xl bg-white px-6 py-3 text-center shadow-sm">
                <span className="text-xs font-bold text-emerald-700">US AQI</span>
                <strong className="block text-4xl font-black text-emerald-800">
                  {air.current.us_aqi}
                </strong>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-lg font-bold text-slate-800">
                Health Guidance by Population Group
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Select the guidance relevant to the people you care about.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {healthAdvisories.map((item) => (
                  <div
                    key={item.group}
                    className={`rounded-2xl border p-5 ${item.color}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{item.icon}</span>
                      <div>
                        <h4 className="font-bold">{item.group}</h4>
                        <span className="mt-1 block text-xs font-bold uppercase tracking-wide opacity-75">
                          {item.status}
                        </span>
                      </div>
                    </div>

                    <p className="mt-4 text-sm font-medium leading-6">
                      {item.advice}
                    </p>

                    <div className="mt-3 rounded-xl bg-white/70 p-3">
                      <p className="text-xs font-bold uppercase tracking-wide opacity-70">
                        Recommended Action
                      </p>
                      <p className="mt-1 text-sm leading-6">
                        {item.action}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-sky-100 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
              <strong>Health Disclaimer:</strong> This advisory provides general awareness information based on the current US AQI value. It is not a medical diagnosis or personalised medical advice. Individual sensitivity can vary. Follow official local health advisories and consult a qualified healthcare professional if you have concerns or symptoms. This feature uses the US AQI scale, not India's CPCB AQI scale.
            </div>
          </section>
        )}

        {/* CITY COMPARISON */}
        {selected && air && (
          <section className={`${panel} mb-6`}>
            <span className={eyebrow}>CITY COMPARISON</span>
            <h2 className={heading}>Compare Air Quality Between Cities</h2>

            <p className={`${muted} mt-1`}>
              Compare pollution levels between two locations.
            </p>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                className={field}
                value={comparisonCity}
                onChange={(e) => setComparisonCity(e.target.value)}
                placeholder="Enter another city"
              />

              <button
                className={`${primaryButton} shrink-0`}
                onClick={compareCity}
                disabled={loading}
              >
                Compare Cities
              </button>
            </div>

            {comparisonAir && comparisonLocation && (
              <>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-100 bg-[#f8fcf9] p-5">
                    <span className={eyebrow}>CITY 1</span>

                    <h3 className="mt-2 text-lg font-bold text-slate-800">
                      {selected.name}
                    </h3>

                    <strong className="mt-2 block text-4xl font-black text-emerald-800">
                      {air.current.us_aqi}
                    </strong>

                    <p className="text-sm text-slate-500">US AQI</p>
                    <small className="text-slate-500">
                      PM2.5: {air.current.pm2_5} μg/m³
                    </small>
                  </div>

                  <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5">
                    <span className="text-xs font-bold uppercase tracking-widest text-sky-700">
                      CITY 2
                    </span>

                    <h3 className="mt-2 text-lg font-bold text-slate-800">
                      {comparisonLocation.name}
                    </h3>

                    <strong className="mt-2 block text-4xl font-black text-sky-800">
                      {comparisonAir.current.us_aqi}
                    </strong>

                    <p className="text-sm text-slate-500">US AQI</p>
                    <small className="text-slate-500">
                      PM2.5: {comparisonAir.current.pm2_5} μg/m³
                    </small>
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
                  <strong>Comparison Result</strong>

                  <p className="mt-1">
                    {air.current.us_aqi < comparisonAir.current.us_aqi
                      ? `${selected.name} currently has a lower US AQI.`
                      : air.current.us_aqi > comparisonAir.current.us_aqi
                        ? `${comparisonLocation.name} currently has a lower US AQI.`
                        : "Both cities currently have the same US AQI."}
                  </p>
                </div>
              </>
            )}
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-8 rounded-3xl border border-white/80 bg-white/70 px-5 py-7 text-center">
          <div className="text-lg font-black text-emerald-800">
            🌿 AIRWISE AI
          </div>

          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500">
            Air quality information is model-based and should not replace official health guidance.
          </p>

          <small className="mt-3 block font-semibold text-emerald-700">
            Breathe Smart. Live Better.
          </small>
        </footer>
      </div>
    </main>
  );
}

export default App;
