// ===========================
// DOM ELEMENTS
// ===========================
const cityInput = document.getElementById("city");
const citySuggestions = document.getElementById("citySuggestions");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const themeToggle = document.getElementById("themeToggle");
const historyList = document.getElementById("historyList");
const statusText = document.getElementById("status");
const loader = document.getElementById("loader");

const resultCard = document.getElementById("weatherResult");
const locationName = document.getElementById("locationName");
const weatherIcon = document.getElementById("weatherIcon");
const tempText = document.getElementById("temp");
const descText = document.getElementById("desc");
const feelsLikeText = document.getElementById("feelsLike");
const humidityText = document.getElementById("humidity");
const windText = document.getElementById("wind");

const forecastSection = document.getElementById("forecastSection");
const forecastCards = document.getElementById("forecastCards");

// Add your OpenWeatherMap API key here.
const apiKey = "f674863b90564159da88c47b6701c77e";

const WEATHER_CLASSES = [
  "theme-default",
  "theme-clear",
  "theme-clouds",
  "theme-rain",
  "theme-drizzle",
  "theme-thunderstorm",
  "theme-snow",
  "theme-mist",
  "theme-haze",
  "theme-fog"
];

const HISTORY_KEY = "weather_recent_searches";
const MODE_KEY = "weather_mode";
const MAX_HISTORY = 8;

// Default city list used for autocomplete suggestions.
const defaultCities = [
  "Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad",
  "Jaipur", "Lucknow", "Surat", "Kanpur", "Nagpur", "Indore", "Bhopal", "Patna",
  "New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "San Francisco", "Seattle", "Boston",
  "London", "Paris", "Berlin", "Madrid", "Rome", "Dubai", "Singapore", "Tokyo",
  "Sydney", "Toronto", "Vancouver", "Cape Town", "Moscow", "Bangkok", "Istanbul", "Seoul"
];

// ===========================
// UI HELPERS
// ===========================
function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);
}

function setLoading(isLoading) {
  loader.classList.toggle("hidden", !isLoading);
  searchBtn.disabled = isLoading;
  locationBtn.disabled = isLoading;
}

function hideWeatherSections() {
  resultCard.classList.add("hidden");
  forecastSection.classList.add("hidden");
}

function updateTheme(condition = "default") {
  // Keep mode class intact and only swap weather classes.
  document.body.classList.remove(...WEATHER_CLASSES);
  document.body.classList.add(`theme-${condition.toLowerCase() || "default"}`);
}

function setMode(mode) {
  const resolvedMode = mode === "light" ? "light" : "dark";
  document.body.classList.remove("mode-light", "mode-dark");
  document.body.classList.add(`mode-${resolvedMode}`);
  themeToggle.textContent = resolvedMode === "dark" ? "Light Mode" : "Dark Mode";
  localStorage.setItem(MODE_KEY, resolvedMode);
}

function toggleMode() {
  const isDark = document.body.classList.contains("mode-dark");
  setMode(isDark ? "light" : "dark");
}

// ===========================
// HISTORY + AUTOCOMPLETE
// ===========================
function getRecentSearches() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(city) {
  if (!city) {
    return;
  }

  const normalized = city.trim();
  if (!normalized) {
    return;
  }

  const history = getRecentSearches();
  const filtered = history.filter((item) => item.toLowerCase() !== normalized.toLowerCase());
  filtered.unshift(normalized);

  localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered.slice(0, MAX_HISTORY)));
  renderHistory();
  updateAutocomplete(cityInput.value.trim());
}

function renderHistory() {
  const history = getRecentSearches();

  historyList.innerHTML = "";

  if (history.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-history";
    empty.textContent = "No recent searches yet.";
    historyList.appendChild(empty);
    return;
  }

  for (const city of history) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "history-item";
    button.textContent = city;

    button.addEventListener("click", () => {
      cityInput.value = city;
      loadWeatherByCity();
    });

    historyList.appendChild(button);
  }
}

function updateAutocomplete(query = "") {
  const typed = query.toLowerCase();
  const history = getRecentSearches();
  const merged = [...history, ...defaultCities];
  const uniqueCities = [...new Set(merged.map((city) => city.trim()))];

  const suggestions = uniqueCities
    .filter((city) => city.toLowerCase().includes(typed))
    .slice(0, 8);

  citySuggestions.innerHTML = "";

  for (const city of suggestions) {
    const option = document.createElement("option");
    option.value = city;
    citySuggestions.appendChild(option);
  }
}

// ===========================
// API HELPERS
// ===========================
async function fetchJSON(url) {
  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    // Custom message for invalid city names.
    if (String(data.cod) === "404") {
      alert("City not found. Try nearest big city.");
    }
    throw new Error(data.message || "Unable to fetch weather data right now.");
  }

  return data;
}

function getWeatherByCityUrl(city) {
  return `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;
}

function getWeatherByCoordsUrl(lat, lon) {
  return `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
}

function getForecastByCoordsUrl(lat, lon) {
  return `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
}

// ===========================
// RENDER HELPERS
// ===========================
function renderCurrentWeather(data) {
  locationName.textContent = `${data.name}, ${data.sys.country}`;
  tempText.textContent = `${Math.round(data.main.temp)}°C`;
  descText.textContent = data.weather[0].description;
  feelsLikeText.textContent = `${Math.round(data.main.feels_like)}°C`;
  humidityText.textContent = `${data.main.humidity}%`;
  windText.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;

  weatherIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
  weatherIcon.alt = data.weather[0].main;

  resultCard.classList.remove("hidden");
  updateTheme(data.weather[0].main);
}

function formatDayName(dateText) {
  const date = new Date(dateText);
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

function pickDailyForecastItems(list) {
  // OpenWeatherMap gives data in 3-hour intervals.
  // We pick one representative entry per day (around midday when possible).
  const groupedByDay = {};

  for (const item of list) {
    const dayKey = item.dt_txt.split(" ")[0];

    if (!groupedByDay[dayKey]) {
      groupedByDay[dayKey] = item;
      continue;
    }

    const existingHour = Number(groupedByDay[dayKey].dt_txt.split(" ")[1].slice(0, 2));
    const currentHour = Number(item.dt_txt.split(" ")[1].slice(0, 2));

    const existingDistance = Math.abs(12 - existingHour);
    const currentDistance = Math.abs(12 - currentHour);

    if (currentDistance < existingDistance) {
      groupedByDay[dayKey] = item;
    }
  }

  return Object.values(groupedByDay).slice(0, 5);
}

function renderForecast(forecastData) {
  const dailyItems = pickDailyForecastItems(forecastData.list);

  forecastCards.innerHTML = "";

  for (const item of dailyItems) {
    const card = document.createElement("article");
    card.className = "forecast-card";

    card.innerHTML = `
      <p class="forecast-day">${formatDayName(item.dt_txt)}</p>
      <img class="forecast-icon" src="https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png" alt="${item.weather[0].main}">
      <p class="forecast-temp">${Math.round(item.main.temp)}°C</p>
      <p class="forecast-desc">${item.weather[0].description}</p>
    `;

    forecastCards.appendChild(card);
  }

  forecastSection.classList.remove("hidden");
}

// ===========================
// MAIN FLOWS
// ===========================
async function loadWeatherByCity() {
  const city = cityInput.value.trim();

  if (!city) {
    setStatus("Please enter a city name.", true);
    hideWeatherSections();
    return;
  }

  if (!apiKey) {
    setStatus("Please add your OpenWeatherMap API key in script.js.", true);
    hideWeatherSections();
    return;
  }

  setLoading(true);
  setStatus("Fetching weather...");

  try {
    const currentData = await fetchJSON(getWeatherByCityUrl(city));
    const forecastData = await fetchJSON(getForecastByCoordsUrl(currentData.coord.lat, currentData.coord.lon));

    renderCurrentWeather(currentData);
    renderForecast(forecastData);
    saveRecentSearch(currentData.name);
    cityInput.value = `${currentData.name}`;
    setStatus("Weather updated successfully.");
  } catch (error) {
    setStatus(error.message, true);
    hideWeatherSections();
  } finally {
    setLoading(false);
  }
}

async function loadWeatherByCoords(lat, lon, statusMessage = "Fetching weather for your location...") {
  if (!apiKey) {
    setStatus("Please add your OpenWeatherMap API key in script.js.", true);
    hideWeatherSections();
    return;
  }

  setLoading(true);
  setStatus(statusMessage);

  try {
    const currentData = await fetchJSON(getWeatherByCoordsUrl(lat, lon));
    const forecastData = await fetchJSON(getForecastByCoordsUrl(lat, lon));

    renderCurrentWeather(currentData);
    renderForecast(forecastData);
    saveRecentSearch(currentData.name);
    setStatus("Location weather updated successfully.");
  } catch (error) {
    setStatus(error.message, true);
    hideWeatherSections();
  } finally {
    setLoading(false);
  }
}

function loadWeatherFromGeolocation(auto = false) {
  if (!navigator.geolocation) {
    setStatus("Geolocation is not supported by your browser.", true);
    return;
  }

  const loadingText = auto
    ? "Detecting your location..."
    : "Getting your location...";

  setStatus(loadingText);

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      loadWeatherByCoords(latitude, longitude, "Fetching weather for your location...");
    },
    (error) => {
      const message =
        error.code === 1
          ? "Location permission denied. You can still search by city."
          : "Unable to detect your location. Please search by city.";
      setStatus(message, true);
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 600000
    }
  );
}

// ===========================
// EVENT LISTENERS
// ===========================
searchBtn.addEventListener("click", loadWeatherByCity);

themeToggle.addEventListener("click", toggleMode);

cityInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    loadWeatherByCity();
  }
});

cityInput.addEventListener("input", () => {
  updateAutocomplete(cityInput.value.trim());
});

locationBtn.addEventListener("click", () => {
  loadWeatherFromGeolocation(false);
});

// ===========================
// INIT
// ===========================
setMode(localStorage.getItem(MODE_KEY) || "dark");
renderHistory();
updateAutocomplete("");

// Auto-load weather using user's current location when page opens.
loadWeatherFromGeolocation(true);
