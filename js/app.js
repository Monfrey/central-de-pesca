const $ = (id) => document.getElementById(id);
const state = { lat: -20.3155, lon: -40.3128, place: "Vitória, Espírito Santo", hourly: null, charts: {}, selectedHour: 12 };
const OPEN_METEO = "https://api.open-meteo.com/v1";
const GEOCODING = "https://geocoding-api.open-meteo.com/v1/search";

function setStatus(message, mode = "loading") {
  $("connectionStatus").textContent = message;
  $("connectionStatus").previousElementSibling.style.background = mode === "ok" ? "#28b77a" : mode === "error" ? "#dc6b6b" : "#f0ad45";
}
function safeNumber(value, digits = 0) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : "—";
}
function direction(degrees) {
  if (!Number.isFinite(degrees)) return "—";
  return ["N","NE","L","SE","S","SO","O","NO"][Math.round(degrees / 45) % 8];
}
async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Falha na consulta (HTTP " + response.status + ").");
  return response.json();
}
function drawChart(id, labels, datasets) {
  if (!window.Chart) return;
  if (state.charts[id]) state.charts[id].destroy();
  state.charts[id] = new Chart($(id).getContext("2d"), {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 8, color: "#8a98ad", font: { size: 10 } } },
        y: { beginAtZero: true, grid: { color: "#edf1f6" }, ticks: { color: "#8a98ad", font: { size: 10 } } }
      }
    }
  });
}
function updateSelectedHour(hour) {
  state.selectedHour = Number(hour);
  $("selectedTime").textContent = String(state.selectedHour).padStart(2, "0") + ":00";
  if (!state.hourly) return;
  const localDate = new Date().toISOString().slice(0, 10);
  const index = state.hourly.time.findIndex(t => t.startsWith(localDate) && Number(t.slice(11, 13)) === state.selectedHour);
  if (index < 0) return;
  const speed = state.hourly.wind_speed_10m?.[index];
  const gust = state.hourly.wind_gusts_10m?.[index];
  const dir = state.hourly.wind_direction_10m?.[index];
  $("windSelected").textContent = Number.isFinite(speed) ? safeNumber(speed) + " km/h · " + direction(dir) : "—";
  $("gustSelected").textContent = "Rajadas: " + (Number.isFinite(gust) ? safeNumber(gust) + " km/h" : "—");
}
function calculateActivity(wind, rain, temperature) {
  if (![wind, rain, temperature].every(Number.isFinite)) return;
  // Indicador heurístico experimental; não é previsão biológica de atividade dos peixes.
  const windScore = Math.max(0, 1 - Math.abs(wind - 10) / 20);
  const rainScore = 1 - rain / 140;
  const tempScore = Math.max(0, 1 - Math.abs(temperature - 25) / 20);
  const score = Math.round(100 * (windScore * .45 + rainScore * .25 + tempScore * .30));
  const label = score >= 70 ? "Condições favoráveis" : score >= 45 ? "Condições moderadas" : "Condições pouco favoráveis";
  $("activityNow").textContent = score + "/100";
  $("activityNote").textContent = label;
  $("activityMeter").style.width = score + "%";
  $("activityExplanation").textContent = "Estimativa experimental baseada em vento, chuva e temperatura. Não considera espécie, pressão atmosférica local, correnteza ou características do ponto.";
}
function renderWeather(data) {
  state.hourly = data.hourly;
  const today = new Date().toISOString().slice(0, 10);
  const indices = data.hourly.time.map((time, i) => time.startsWith(today) ? i : -1).filter(i => i >= 0);
  const now = new Date().toISOString();
  let currentIndex = data.hourly.time.findIndex(time => time >= now);
  if (currentIndex < 0) currentIndex = indices[indices.length - 1] ?? 0;

  const speed = data.hourly.wind_speed_10m?.[currentIndex];
  const temp = data.hourly.temperature_2m?.[currentIndex];
  const rain = data.hourly.precipitation_probability?.[currentIndex];
  $("windNow").textContent = Number.isFinite(speed) ? safeNumber(speed) + " km/h" : "—";
  $("temperatureNow").textContent = Number.isFinite(temp) ? safeNumber(temp, 1) + " °C" : "—";
  $("rainNow").textContent = Number.isFinite(rain) ? safeNumber(rain) + "%" : "—";
  $("windDirection").textContent = "Vento " + direction(data.hourly.wind_direction_10m?.[currentIndex]);
  $("updatedAt").textContent = "Atualizado em " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  drawChart("windChart", indices.map(i => data.hourly.time[i].slice(11, 16)), [{
    data: indices.map(i => data.hourly.wind_speed_10m?.[i]),
    borderColor: "#037FF7", backgroundColor: "rgba(3,127,247,.10)",
    fill: true, tension: .35, pointRadius: 0, borderWidth: 2
  }]);

  $("dailyForecast").innerHTML = data.daily.time.slice(0, 7).map((day, i) =>
    '<div class="day-row"><span>' +
    new Date(day + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" }) +
    '</span><span>Vento ' + safeNumber(data.daily.wind_speed_10m_max[i]) +
    ' km/h</span><strong>' + safeNumber(data.daily.temperature_2m_max[i]) +
    '° / ' + safeNumber(data.daily.temperature_2m_min[i]) + '°</strong></div>'
  ).join("");

  updateSelectedHour(new Date().getHours());
  calculateActivity(speed, rain, temp);
}
function julianDay(date) { return date.getTime() / 86400000 + 2440587.5; }
function moonAge(date) {
  const synodicMonth = 29.530588853;
  return ((julianDay(date) - 2451550.1) % synodicMonth + synodicMonth) % synodicMonth;
}
function renderMoon() {
  const date = new Date();
  const age = moonAge(date);
  const phase = age / 29.530588853;
  const phases = [
    { p: 0, n: "Lua nova", icon: "●" },
    { p: .25, n: "Quarto crescente", icon: "◐" },
    { p: .5, n: "Lua cheia", icon: "○" },
    { p: .75, n: "Quarto minguante", icon: "◑" },
    { p: 1, n: "Lua nova", icon: "●" }
  ];
  let current = phases[0], next = phases[1];
  for (let i = 0; i < phases.length - 1; i++) {
    if (phase >= phases[i].p && phase < phases[i + 1].p) {
      current = phases[i]; next = phases[i + 1]; break;
    }
  }
  const nextDate = new Date(date.getTime() + (next.p - phase) * 29.530588853 * 86400000);
  $("currentMoonIcon").textContent = current.icon;
  $("currentMoon").textContent = current.n;
  $("currentMoonDate").textContent = "Idade lunar aproximada: " + safeNumber(age, 1) + " dias";
  $("nextMoonIcon").textContent = next.icon;
  $("nextMoon").textContent = next.n;
  $("nextMoonDate").textContent = nextDate.toLocaleDateString("pt-BR");
}
async function searchLocation(query) {
  const result = await fetchJson("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(query) + "&count=8&language=pt&format=json");
  if (!result.results?.length) throw new Error("Local não encontrado. Tente informar cidade e estado.");
  const place = result.results.find(item => item.country_code === "BR") || result.results[0];
  state.lat = place.latitude;
  state.lon = place.longitude;
  state.place = [place.name, place.admin1].filter(Boolean).join(", ");
  $("selectedLocation").textContent = state.place;
  $("locationMessage").textContent = "Local selecionado: " + state.place;
}
async function loadWeather() {
  const params = new URLSearchParams({
    latitude: state.lat, longitude: state.lon, timezone: "auto", forecast_days: "7",
    hourly: "temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    daily: "temperature_2m_max,temperature_2m_min,wind_speed_10m_max,sunrise,sunset"
  });
  const data = await fetchJson(OPEN_METEO + "/forecast?" + params);
  if (!data.hourly?.time?.length || !data.daily?.time?.length) throw new Error("Resposta meteorológica incompleta.");
  renderWeather(data);
}
function renderTideUnavailable() {
  $("tideStatus").innerHTML = '<span class="wave-icon">≈</span><strong>Integração de marés em validação</strong><small>Não exibimos valores fictícios. O módulo será ativado após validar o contrato e os parâmetros atuais do provedor.</small>';
  $("tideEvents").innerHTML = "";
  drawChart("tideChart", [], [{ data: [], borderColor: "#037FF7" }]);
}
async function consult(query) {
  setStatus("Consultando dados");
  try {
    if (query) await searchLocation(query);
    await loadWeather();
    renderTideUnavailable();
    setStatus("Previsão meteorológica carregada", "ok");
  } catch (error) {
    console.error(error);
    setStatus("Falha na consulta", "error");
    $("locationMessage").textContent = error.message || "Não foi possível consultar os dados.";
    renderTideUnavailable();
  }
}
$("locationForm").addEventListener("submit", event => {
  event.preventDefault();
  consult($("locationInput").value.trim());
});
$("useLocation").addEventListener("click", () => {
  if (!navigator.geolocation) {
    $("locationMessage").textContent = "Geolocalização não suportada neste navegador.";
    return;
  }
  $("locationMessage").textContent = "Obtendo localização…";
  navigator.geolocation.getCurrentPosition(async position => {
    state.lat = position.coords.latitude;
    state.lon = position.coords.longitude;
    state.place = "Minha localização";
    $("selectedLocation").textContent = state.place;
    await consult("");
  }, () => {
    $("locationMessage").textContent = "Não foi possível obter a localização. Verifique a permissão do navegador.";
  });
});
$("timeSlider").addEventListener("input", event => updateSelectedHour(event.target.value));
renderMoon();
consult("");
