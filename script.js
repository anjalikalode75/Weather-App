/*
 * SkyCast Weather Dashboard - Phase 3
 * Open-Meteo Geocoding & Forecast API Integration
 * No API key or external libraries required.
 */

// ---------------------------------------------------------------------------
// 1. API Endpoints
// ---------------------------------------------------------------------------
const GEOCODING_API_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API_URL = "https://api.open-meteo.com/v1/forecast";
const LAST_SEARCHED_CITY_KEY = "lastSearchedCity";

// ---------------------------------------------------------------------------
// 2. DOM Element References
// ---------------------------------------------------------------------------
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-search");
const searchBtn = document.getElementById("search-btn");
const statusBanner = document.getElementById("status-message");
const dashboardMain = document.getElementById("dashboard-main");
const currentCard = document.querySelector(".current-weather");

// Header & status elements
const brandSubtitle = document.getElementById("brand-subtitle");
const statusPill = document.getElementById("status-pill");
const footerNote = document.getElementById("footer-note");

// Current weather elements
const currentCityEl = document.getElementById("current-city");
const currentDateEl = document.getElementById("current-date");
const currentTempEl = document.getElementById("current-temp");
const weatherConditionEl = document.getElementById("weather-condition");
const tempHighEl = document.getElementById("temp-high");
const tempLowEl = document.getElementById("temp-low");
const weatherIconHeroEl = document.getElementById("weather-icon-hero");
const feelsLikeEl = document.getElementById("feels-like-value");
const conditionSummaryEl = document.getElementById("condition-summary");

// Highlight metric card elements
const humidityValueEl = document.getElementById("humidity-value");
const humidityBarEl = document.getElementById("humidity-bar");
const humidityNoteEl = document.getElementById("humidity-note");

const windValueEl = document.getElementById("wind-value");
const windBadgeEl = document.getElementById("wind-badge");
const windNoteEl = document.getElementById("wind-note");

const pressureValueEl = document.getElementById("pressure-value");
const pressureBarEl = document.getElementById("pressure-bar");
const pressureNoteEl = document.getElementById("pressure-note");

const visibilityValueEl = document.getElementById("visibility-value");
const visibilityBarEl = document.getElementById("visibility-bar");
const visibilityNoteEl = document.getElementById("visibility-note");

// 5-day forecast elements
const forecastMetaEl = document.getElementById("forecast-meta");
const forecastGridEl = document.getElementById("forecast-grid");

// Save default search button HTML so we can restore it after loading
const DEFAULT_BTN_HTML = searchBtn.innerHTML;

// Counter to ensure every generated SVG gradient has a unique DOM id
let svgIdCounter = 0;

// ---------------------------------------------------------------------------
// 3. WMO Weather Code Mapping (Condition Text, Summary & Icon Type)
// ---------------------------------------------------------------------------
const WEATHER_CODES = {
  0: { label: "Clear Sky", icon: "clear", summary: "Bright skies with clear visibility" },
  1: { label: "Mainly Clear", icon: "mainly-clear", summary: "Mostly clear with gentle sunlight" },
  2: { label: "Partly Cloudy", icon: "partly-cloudy", summary: "Mix of clouds and open sky" },
  3: { label: "Overcast", icon: "overcast", summary: "Cloudy skies expected across the area" },
  45: { label: "Fog", icon: "fog", summary: "Low mist reducing distant visibility" },
  48: { label: "Rime Fog", icon: "fog", summary: "Dense freezing fog; drive cautiously" },
  51: { label: "Light Drizzle", icon: "drizzle", summary: "Occasional light drizzle outdoors" },
  53: { label: "Moderate Drizzle", icon: "drizzle", summary: "Steady light drizzle across the city" },
  55: { label: "Dense Drizzle", icon: "drizzle", summary: "Persistent damp drizzle and overcast air" },
  56: { label: "Freezing Drizzle", icon: "snow", summary: "Chilly drizzle with icy surface risk" },
  57: { label: "Dense Freezing Drizzle", icon: "snow", summary: "Cold freezing drizzle; use caution" },
  61: { label: "Light Rain", icon: "rain", summary: "Light showers passing through" },
  63: { label: "Moderate Rain", icon: "rain", summary: "Steady rain; carry an umbrella" },
  65: { label: "Heavy Rain", icon: "heavy-rain", summary: "Heavy rainfall across the region" },
  66: { label: "Light Freezing Rain", icon: "snow", summary: "Cold rain mixed with freezing droplets" },
  67: { label: "Heavy Freezing Rain", icon: "snow", summary: "Heavy icy rainfall; travel carefully" },
  71: { label: "Light Snow", icon: "snow", summary: "Gentle snow flurries in the air" },
  73: { label: "Moderate Snow", icon: "snow", summary: "Steady snowfall accumulating outside" },
  75: { label: "Heavy Snow", icon: "snow", summary: "Heavy snowfall; low visibility expected" },
  77: { label: "Snow Grains", icon: "snow", summary: "Fine icy snow grains falling lightly" },
  80: { label: "Light Showers", icon: "rain", summary: "Brief passing rain showers" },
  81: { label: "Moderate Showers", icon: "rain", summary: "Scattered moderate rain showers" },
  82: { label: "Violent Showers", icon: "heavy-rain", summary: "Intense downpours; stay indoors if possible" },
  85: { label: "Light Snow Showers", icon: "snow", summary: "Brief waves of light snow" },
  86: { label: "Heavy Snow Showers", icon: "snow", summary: "Heavy bursts of falling snow" },
  95: { label: "Thunderstorm", icon: "thunder", summary: "Active thunderstorm with lightning" },
  96: { label: "Thunderstorm & Hail", icon: "thunder", summary: "Stormy conditions with light hail" },
  99: { label: "Severe Thunderstorm", icon: "thunder", summary: "Severe storm with hail; stay safe indoors" },
};

function getWeatherInfo(code, isDay = 1) {
  const info = WEATHER_CODES[code] || {
    label: "Variable Weather",
    icon: "partly-cloudy",
    summary: "Changing sky conditions",
  };

  if (!isDay && (code === 0 || code === 1)) {
    return {
      ...info,
      summary:
        code === 0
          ? "Clear night sky with calm visibility"
          : "Mostly clear night sky",
    };
  }

  return info;
}

// ---------------------------------------------------------------------------
// 4. Inline SVG Weather Icon Generator (Day / Night Aware)
// ---------------------------------------------------------------------------
function createWeatherSvg(iconType, isDay = 1, isHero = false) {
  const uid = `wx-${++svgIdCounter}`;
  const viewBox = isHero ? "0 0 120 100" : "0 0 48 48";

  // Helper scale/position wrapper so icons look balanced in both hero and forecast sizes
  const sunGrad = `<linearGradient id="${uid}-sun" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop stop-color="#FEF08A" />
    <stop offset="0.55" stop-color="#FACC15" />
    <stop offset="1" stop-color="#F97316" />
  </linearGradient>`;

  const moonGrad = `<linearGradient id="${uid}-moon" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop stop-color="#E0E7FF" />
    <stop offset="1" stop-color="#818CF8" />
  </linearGradient>`;

  const cloudGrad = `<linearGradient id="${uid}-cloud" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop stop-color="#FFFFFF" />
    <stop offset="0.6" stop-color="#E2E8F0" />
    <stop offset="1" stop-color="#94A3B8" />
  </linearGradient>`;

  const darkCloudGrad = `<linearGradient id="${uid}-dark" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop stop-color="#CBD5E1" />
    <stop offset="0.55" stop-color="#64748B" />
    <stop offset="1" stop-color="#475569" />
  </linearGradient>`;

  const cloudShape = (fill = `url(#${uid}-cloud)`, dx = 0, dy = 0) =>
    `<path transform="translate(${dx},${dy})" d="M14 33H34.5C38.6 33 42 29.6 42 25.5C42 21.7 39.2 18.6 35.5 18.1C34.4 13.6 30.3 10.3 25.5 10.3C20.1 10.3 15.7 14.4 15.2 19.7C14.8 19.6 14.4 19.6 14 19.6C10.3 19.6 7.25 22.6 7.25 26.3C7.25 30 10.3 33 14 33Z" fill="${fill}" />`;

  let body = "";

  switch (iconType) {
    case "clear":
    case "mainly-clear":
      if (isDay) {
        body = `
          <circle cx="24" cy="24" r="14" fill="#FDE047" opacity="0.16" />
          <circle cx="24" cy="24" r="9.5" fill="url(#${uid}-sun)" />
          <g stroke="#FCD34D" stroke-width="2.4" stroke-linecap="round">
            <line x1="24" y1="5" x2="24" y2="9.5" />
            <line x1="24" y1="38.5" x2="24" y2="43" />
            <line x1="5" y1="24" x2="9.5" y2="24" />
            <line x1="38.5" y1="24" x2="43" y2="24" />
            <line x1="10.6" y1="10.6" x2="13.8" y2="13.8" />
            <line x1="34.2" y1="34.2" x2="37.4" y2="37.4" />
            <line x1="37.4" y1="10.6" x2="34.2" y2="13.8" />
            <line x1="13.8" y1="34.2" x2="10.6" y2="37.4" />
          </g>
        `;
      } else {
        body = `
          <circle cx="24" cy="24" r="14" fill="#818CF8" opacity="0.18" />
          <path d="M29.5 31.5C22.6 31.5 17 25.9 17 19C17 15.8 18.2 12.9 20.2 10.7C14.7 12.1 10.6 17.1 10.6 23C10.6 30 16.3 35.7 23.3 35.7C27.5 35.7 31.2 33.7 33.5 30.6C32.2 31.2 30.9 31.5 29.5 31.5Z" fill="url(#${uid}-moon)" />
          <circle cx="33" cy="14" r="1.6" fill="#E0E7FF" />
          <circle cx="37.5" cy="21" r="1.1" fill="#C7D2FE" />
        `;
      }
      break;

    case "partly-cloudy":
      if (isDay) {
        body = `
          <circle cx="19" cy="17" r="10.5" fill="#FDE047" opacity="0.18" />
          <circle cx="19" cy="17" r="7.8" fill="url(#${uid}-sun)" />
          ${cloudShape(`url(#${uid}-cloud)`, 0, 2)}
        `;
      } else {
        body = `
          <path d="M22.5 22C17.8 22 14 18.2 14 13.5C14 11.4 14.8 9.4 16.1 7.9C12.3 8.9 9.5 12.3 9.5 16.4C9.5 21.2 13.4 25.1 18.2 25.1C21.1 25.1 23.6 23.7 25.2 21.6C24.3 21.9 23.4 22 22.5 22Z" fill="url(#${uid}-moon)" />
          ${cloudShape(`url(#${uid}-cloud)`, 1, 3)}
        `;
      }
      break;

    case "overcast":
      body = `
        <g opacity="0.72" transform="translate(5,-4) scale(0.84)">
          ${cloudShape("#64748B")}
        </g>
        ${cloudShape(`url(#${uid}-cloud)`, -1, 3)}
      `;
      break;

    case "fog":
      body = `
        ${cloudShape(`url(#${uid}-cloud)`, 0, -3)}
        <g stroke="#94A3B8" stroke-width="2.6" stroke-linecap="round">
          <line x1="10" y1="35" x2="36" y2="35" opacity="0.9" />
          <line x1="14" y1="40.5" x2="33" y2="40.5" opacity="0.6" />
        </g>
      `;
      break;

    case "drizzle":
      body = `
        ${cloudShape(`url(#${uid}-cloud)`, 0, -4)}
        <g stroke="#7DD3FC" stroke-width="2.3" stroke-linecap="round">
          <line x1="17" y1="34" x2="15.8" y2="37.5" />
          <line x1="25" y1="36" x2="23.8" y2="39.5" />
          <line x1="33" y1="34" x2="31.8" y2="37.5" />
        </g>
      `;
      break;

    case "rain":
    case "heavy-rain":
      body = `
        ${cloudShape(iconType === "heavy-rain" ? `url(#${uid}-dark)` : `url(#${uid}-cloud)`, 0, -4)}
        <g stroke="#38BDF8" stroke-width="${iconType === "heavy-rain" ? "2.8" : "2.4"}" stroke-linecap="round">
          <line x1="16" y1="33.5" x2="13.5" y2="40.5" />
          <line x1="24" y1="33.5" x2="21.5" y2="41.5" />
          <line x1="32" y1="33.5" x2="29.5" y2="40.5" />
          ${iconType === "heavy-rain" ? '<line x1="20" y1="38" x2="18.2" y2="43.5" /><line x1="28" y1="38" x2="26.2" y2="43.5" />' : ""}
        </g>
      `;
      break;

    case "snow":
      body = `
        ${cloudShape(`url(#${uid}-cloud)`, 0, -4)}
        <g fill="#E0F2FE">
          <circle cx="16" cy="36" r="2.2" />
          <circle cx="24" cy="40" r="2.4" />
          <circle cx="32" cy="36" r="2.2" />
          <circle cx="20" cy="42.5" r="1.4" opacity="0.8" />
          <circle cx="28" cy="42.5" r="1.4" opacity="0.8" />
        </g>
      `;
      break;

    case "thunder":
      body = `
        ${cloudShape(`url(#${uid}-dark)`, 0, -4)}
        <path d="M25.5 28L18.5 37H24L22.5 44L30.5 33.5H24.8L25.5 28Z" fill="#FACC15" stroke="#FEF08A" stroke-width="0.6" stroke-linejoin="round" />
      `;
      break;

    default:
      body = cloudShape(`url(#${uid}-cloud)`, 0, 0);
  }

  // Wrap cleanly so the 48×48 icon design scales into the 120×100 hero viewBox
  const content = isHero
    ? `<g transform="translate(12, 2) scale(2)">${body}</g>`
    : body;

  return `<svg viewBox="${viewBox}" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>${sunGrad}${moonGrad}${cloudGrad}${darkCloudGrad}</defs>
    ${content}
  </svg>`;
}

// ---------------------------------------------------------------------------
// 5. Formatting & Helper Functions
// ---------------------------------------------------------------------------

// Convert wind direction degrees (0-360) to 8-point compass direction
function getWindCompass(degrees) {
  if (typeof degrees !== "number" || Number.isNaN(degrees)) {
    return "Variable";
  }
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(((degrees % 360) + 360) % 360 / 45) % 8;
  return `${directions[index]} Direction`;
}

// Friendly descriptions for metric cards
function getHumidityNote(humidity) {
  if (humidity < 30) return "Dry air conditions";
  if (humidity <= 65) return "Comfortable air moisture";
  if (humidity <= 80) return "Slightly humid air";
  return "Very humid conditions";
}

function getWindNote(speedKmh) {
  if (speedKmh < 5) return "Calm air";
  if (speedKmh < 20) return "Light, steady breeze";
  if (speedKmh < 38) return "Moderate breeze";
  if (speedKmh < 60) return "Strong gusty wind";
  return "Very strong wind advisory";
}

function getPressureNote(pressureHpa) {
  if (pressureHpa < 1005) return "Low pressure · Unsettled";
  if (pressureHpa <= 1022) return "Normal · Steady trend";
  return "High pressure · Stable air";
}

function getVisibilityNote(visibilityKm) {
  if (visibilityKm >= 10) return "Clear view across city";
  if (visibilityKm >= 5) return "Good visibility";
  if (visibilityKm >= 2) return "Moderate haze or mist";
  return "Low visibility outdoors";
}

function clampPercent(value, min = 0, max = 100) {
  const pct = ((value - min) / (max - min)) * 100;
  return Math.max(4, Math.min(100, Math.round(pct)));
}

function isValidNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

// Format Open-Meteo local timestamp "YYYY-MM-DDTHH:MM" safely (no UTC shift)
function formatLocalDateTime(isoDateTime) {
  if (!isoDateTime || typeof isoDateTime !== "string" || !isoDateTime.includes("T")) {
    return "Updated just now";
  }

  const [datePart, timePart] = isoDateTime.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);

  const localDate = new Date(year, month - 1, day, hour, minute);
  if (Number.isNaN(localDate.getTime())) {
    return "Updated just now";
  }
  const dateText = localDate.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const timeText = localDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${dateText} · ${timeText}`;
}

// Format YYYY-MM-DD forecast date safely without timezone shift
function formatForecastDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") {
    return { dayName: "--", shortDate: "--" };
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) {
    return { dayName: "--", shortDate: "--" };
  }
  return {
    dayName: date.toLocaleDateString("en-US", { weekday: "short" }),
    shortDate: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
  };
}

// Escape HTML text before inserting dynamic strings into template literals
function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

// ---------------------------------------------------------------------------
// 6. UI Status & Loading Feedback
// ---------------------------------------------------------------------------
function showStatus(message, type = "info") {
  statusBanner.className = `status-banner is-${type}`;
  statusBanner.hidden = false;

  if (type === "loading") {
    statusBanner.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${escapeHtml(message)}</span>`;
  } else {
    statusBanner.textContent = message;
  }
}

function clearStatus() {
  statusBanner.hidden = true;
  statusBanner.textContent = "";
  statusBanner.className = "status-banner";
}

function setLoadingState(isLoading, cityName = "") {
  searchBtn.disabled = isLoading;
  cityInput.disabled = isLoading;
  dashboardMain.classList.toggle("is-loading", isLoading);
  dashboardMain.setAttribute("aria-busy", String(isLoading));

  if (isLoading) {
    searchBtn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span class="btn-label">Loading...</span>`;
    showStatus(`Fetching live weather for "${cityName}"...`, "loading");
  } else {
    searchBtn.innerHTML = DEFAULT_BTN_HTML;
  }
}

// ---------------------------------------------------------------------------
// 7. API Fetch Functions (Open-Meteo Geocoding & Forecast)
// ---------------------------------------------------------------------------

/**
 * Fetch latitude, longitude, name, and country for a city name.
 */
async function fetchCityCoordinates(cityName) {
  const params = new URLSearchParams({
    name: cityName,
    count: "1",
    language: "en",
    format: "json",
  });

  const response = await fetch(`${GEOCODING_API_URL}?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`Geocoding request failed (HTTP ${response.status}).`);
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    const notFoundError = new Error(
      `No city found matching "${cityName}". Please check the spelling and try again.`
    );
    notFoundError.name = "CityNotFoundError";
    throw notFoundError;
  }

  const place = data.results[0];
  return {
    name: place.name,
    country: place.country || "",
    admin1: place.admin1 || "",
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

/**
 * Fetch current weather and 5-day daily forecast from Open-Meteo.
 */
async function fetchWeatherData(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "wind_speed_10m",
      "wind_direction_10m",
      "pressure_msl",
      "weather_code",
      "visibility",
      "is_day",
    ].join(","),
    daily: [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
    ].join(","),
    forecast_days: "6", // Index 0 = today, indices 1..5 = next 5 days
    wind_speed_unit: "kmh",
    timezone: "auto",
  });

  const response = await fetch(`${FORECAST_API_URL}?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`Weather forecast request failed (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!data || !data.current || !isValidNumber(data.current.temperature_2m)) {
    throw new Error("Unexpected weather data received from Open-Meteo.");
  }

  return data;
}

// ---------------------------------------------------------------------------
// 8. DOM Rendering Functions
// ---------------------------------------------------------------------------
function updateCurrentWeather(location, weatherData) {
  const { current, daily } = weatherData;

  const temp = Math.round(current.temperature_2m);
  const hasFeelsLike = isValidNumber(current.apparent_temperature);
  const hasHumidity = isValidNumber(current.relative_humidity_2m);
  const hasWindSpeed = isValidNumber(current.wind_speed_10m);
  const hasPressure = isValidNumber(current.pressure_msl);
  const hasVisibility = isValidNumber(current.visibility);

  const feelsLike = hasFeelsLike ? Math.round(current.apparent_temperature) : null;
  const humidity = hasHumidity ? Math.round(current.relative_humidity_2m) : null;
  const windSpeed = hasWindSpeed ? Math.round(current.wind_speed_10m) : null;
  const pressure = hasPressure ? Math.round(current.pressure_msl) : null;
  const visibilityKm = hasVisibility ? current.visibility / 1000 : null;
  const formattedVisibility = hasVisibility
    ? Number.isInteger(visibilityKm)
      ? String(visibilityKm)
      : visibilityKm.toFixed(1)
    : "--";
  const isDay = current.is_day === 1 ? 1 : 0;

  const weatherInfo = getWeatherInfo(current.weather_code, isDay);
  const locationLabel = location.country
    ? `${location.name}, ${location.country}`
    : location.name;

  // Update header & status indicators
  brandSubtitle.textContent = "Weather Dashboard · Live Data";
  statusPill.textContent = isDay ? "Live · Day" : "Live · Night";
  statusPill.classList.add("is-live");
  footerNote.textContent = `Live weather data powered by Open-Meteo for ${locationLabel}.`;

  // Subtle twilight styling on hero card during nighttime
  currentCard.classList.toggle("is-night", !isDay);

  // Update hero current weather section
  currentCityEl.textContent = locationLabel;
  currentDateEl.textContent = formatLocalDateTime(current.time);
  currentTempEl.innerHTML = `${temp}<span class="temp-unit">&deg;C</span>`;
  currentTempEl.setAttribute("aria-label", `${temp} degrees Celsius`);
  weatherConditionEl.textContent = weatherInfo.label;
  conditionSummaryEl.textContent = weatherInfo.summary;
  feelsLikeEl.innerHTML = hasFeelsLike ? `${feelsLike}&deg;C` : "--";

  // Use today's daily high/low (index 0)
  if (
    daily &&
    Array.isArray(daily.temperature_2m_max) &&
    Array.isArray(daily.temperature_2m_min) &&
    isValidNumber(daily.temperature_2m_max[0]) &&
    isValidNumber(daily.temperature_2m_min[0])
  ) {
    tempHighEl.innerHTML = `${Math.round(daily.temperature_2m_max[0])}&deg;`;
    tempLowEl.innerHTML = `${Math.round(daily.temperature_2m_min[0])}&deg;`;
  }

  // Hero weather SVG icon
  weatherIconHeroEl.innerHTML = createWeatherSvg(weatherInfo.icon, isDay, true);
  weatherIconHeroEl.setAttribute("aria-label", `${weatherInfo.label} weather icon`);

  // Update 4 highlight metric cards
  humidityValueEl.innerHTML = hasHumidity
    ? `${humidity}<span class="metric-unit">%</span>`
    : `--<span class="metric-unit">%</span>`;
  humidityBarEl.style.width = hasHumidity
    ? `${clampPercent(humidity, 0, 100)}%`
    : "0%";
  humidityNoteEl.textContent = hasHumidity
    ? getHumidityNote(humidity)
    : "Data unavailable";

  windValueEl.innerHTML = hasWindSpeed
    ? `${windSpeed}<span class="metric-unit">km/h</span>`
    : `--<span class="metric-unit">km/h</span>`;
  windBadgeEl.textContent = getWindCompass(current.wind_direction_10m);
  windNoteEl.textContent = hasWindSpeed
    ? getWindNote(windSpeed)
    : "Data unavailable";

  pressureValueEl.innerHTML = hasPressure
    ? `${pressure}<span class="metric-unit">hPa</span>`
    : `--<span class="metric-unit">hPa</span>`;
  pressureBarEl.style.width = hasPressure
    ? `${clampPercent(pressure, 975, 1045)}%`
    : "0%";
  pressureNoteEl.textContent = hasPressure
    ? getPressureNote(pressure)
    : "Data unavailable";

  visibilityValueEl.innerHTML = `${formattedVisibility}<span class="metric-unit">km</span>`;
  visibilityBarEl.style.width = hasVisibility
    ? `${clampPercent(visibilityKm, 0, 12)}%`
    : "0%";
  visibilityNoteEl.textContent = hasVisibility
    ? getVisibilityNote(visibilityKm)
    : "Data unavailable";
}

function updateForecast(daily) {
  if (!daily || !Array.isArray(daily.time) || daily.time.length < 2) {
    return;
  }

  // Use the next 5 days (indices 1..5); fall back to 0..4 if fewer days returned
  const startIndex = daily.time.length >= 6 ? 1 : 0;
  const endIndex = Math.min(startIndex + 5, daily.time.length);

  const days = [];
  for (let i = startIndex; i < endIndex; i++) {
    if (
      !isValidNumber(daily.temperature_2m_max[i]) ||
      !isValidNumber(daily.temperature_2m_min[i])
    ) {
      continue;
    }

    days.push({
      date: daily.time[i],
      code: daily.weather_code[i],
      max: Math.round(daily.temperature_2m_max[i]),
      min: Math.round(daily.temperature_2m_min[i]),
      rainChance:
        daily.precipitation_probability_max &&
        isValidNumber(daily.precipitation_probability_max[i])
          ? Math.round(daily.precipitation_probability_max[i])
          : null,
    });
  }

  if (days.length === 0) {
    return;
  }

  // Overall min/max across the 5 days to scale temperature bars accurately
  const overallMin = Math.min(...days.map((d) => d.min));
  const overallMax = Math.max(...days.map((d) => d.max));
  const totalSpan = Math.max(1, overallMax - overallMin);

  forecastMetaEl.textContent = "Daily outlook · Live Open-Meteo data";

  const cardsHtml = days
    .map((day) => {
      const { dayName, shortDate } = formatForecastDate(day.date);
      const weatherInfo = getWeatherInfo(day.code, 1);
      const leftPct = Math.round(((day.min - overallMin) / totalSpan) * 100);
      const rawWidth = Math.max(
        18,
        Math.round(((day.max - day.min) / totalSpan) * 100)
      );
      const safeWidth = Math.min(100, rawWidth);
      const safeLeft = Math.max(0, Math.min(leftPct, 100 - safeWidth));
      const isCool =
        weatherInfo.icon === "rain" ||
        weatherInfo.icon === "heavy-rain" ||
        weatherInfo.icon === "drizzle" ||
        weatherInfo.icon === "thunder" ||
        weatherInfo.icon === "snow" ||
        weatherInfo.icon === "overcast" ||
        weatherInfo.icon === "fog";

      const rainText =
        day.rainChance !== null ? `${day.rainChance}% rain` : "&nbsp;";
      const rainClass =
        day.rainChance !== null && day.rainChance >= 40
          ? "forecast-rain is-rainy"
          : "forecast-rain";

      return `
        <article class="card forecast-card">
          <div class="forecast-day-info">
            <h3 class="forecast-day">${escapeHtml(dayName)}</h3>
            <p class="forecast-date">${escapeHtml(shortDate)}</p>
          </div>
          <div class="forecast-icon" role="img" aria-label="${escapeHtml(weatherInfo.label)}">
            ${createWeatherSvg(weatherInfo.icon, 1, false)}
          </div>
          <div class="forecast-condition-wrap">
            <p class="forecast-condition">${escapeHtml(weatherInfo.label)}</p>
            <p class="${rainClass}">${rainText}</p>
          </div>
          <div class="forecast-temps">
            <span class="temp-low">${day.min}&deg;</span>
            <span class="temp-bar" aria-hidden="true">
              <span class="temp-bar-fill${isCool ? " fill-cool" : ""}" style="left: ${safeLeft}%; width: ${safeWidth}%;"></span>
            </span>
            <span class="temp-high">${day.max}&deg;</span>
          </div>
        </article>
      `;
    })
    .join("");

  forecastGridEl.innerHTML = cardsHtml;
}

// ---------------------------------------------------------------------------
// 9. LocalStorage Persistence Helpers
// ---------------------------------------------------------------------------
function getSavedCity() {
  try {
    const savedCity = localStorage.getItem(LAST_SEARCHED_CITY_KEY);
    return savedCity && savedCity.trim() ? savedCity.trim() : null;
  } catch (error) {
    console.warn("Unable to read from localStorage:", error);
    return null;
  }
}

function saveLastSearchedCity(cityName) {
  const cleanedName = typeof cityName === "string" ? cityName.trim() : "";
  if (!cleanedName) {
    return;
  }

  try {
    localStorage.setItem(LAST_SEARCHED_CITY_KEY, cleanedName);
  } catch (error) {
    console.warn("Unable to save last searched city to localStorage:", error);
  }
}

// ---------------------------------------------------------------------------
// 10. Main Search Controller
// ---------------------------------------------------------------------------
let isFetching = false;
let hasInitialized = false;

async function handleCitySearch(rawCityName) {
  const cityName = rawCityName.trim();

  // Validate empty input
  if (!cityName) {
    showStatus("Please enter a city name before searching.", "error");
    cityInput.focus();
    return;
  }

  // Prevent duplicate simultaneous requests
  if (isFetching) {
    return;
  }

  isFetching = true;
  setLoadingState(true, cityName);

  try {
    // Step 1: Resolve city name -> coordinates
    const location = await fetchCityCoordinates(cityName);

    // Step 2: Fetch live current weather + 5-day forecast
    const weatherData = await fetchWeatherData(
      location.latitude,
      location.longitude
    );

    // Step 3: Update UI with live data
    updateCurrentWeather(location, weatherData);
    updateForecast(weatherData.daily);

    // Step 4: Save only verified, successful city searches
    saveLastSearchedCity(location.name);

    const displayName = location.country
      ? `${location.name}, ${location.country}`
      : location.name;
    showStatus(`Showing live weather for ${displayName}.`, "success");
  } catch (error) {
    console.error("Weather Dashboard Error:", error);

    if (error.name === "CityNotFoundError") {
      showStatus(error.message, "error");
    } else if (error instanceof TypeError) {
      // fetch() throws a TypeError for network/offline failures
      showStatus(
        "Network error: unable to reach Open-Meteo. Please check your internet connection and try again.",
        "error"
      );
    } else {
      showStatus(
        "Something went wrong while fetching weather data. Please try again in a moment.",
        "error"
      );
    }
  } finally {
    isFetching = false;
    setLoadingState(false);
  }
}

// Load the last searched city once on page initialization, if present
function initializeDashboard() {
  if (hasInitialized) {
    return;
  }
  hasInitialized = true;

  const savedCity = getSavedCity();
  if (!savedCity) {
    return;
  }

  cityInput.value = savedCity;
  handleCitySearch(savedCity);
}

// ---------------------------------------------------------------------------
// 11. Event Listeners (Supports Search Button Click & Enter Key)
// ---------------------------------------------------------------------------
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  handleCitySearch(cityInput.value);
});

// Clear inline error banner as soon as the user starts typing a new query
cityInput.addEventListener("input", () => {
  if (statusBanner.classList.contains("is-error")) {
    clearStatus();
  }
});

// Run initialization once when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeDashboard, {
    once: true,
  });
} else {
  initializeDashboard();
}
