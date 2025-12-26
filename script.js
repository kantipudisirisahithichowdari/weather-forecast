const apiKey = "99c2785f97064713aa045515252412";
let useFahrenheit = false;
let tempChart = null;
let defaultState = true;

document.getElementById("unitSwitch").addEventListener("change", e => {
  useFahrenheit = e.target.checked;
  const last = localStorage.getItem("lastCity");
  if (last) fetchWeather(last);
});

document.getElementById("searchBtn").addEventListener("click", () => {
  const city = document.getElementById("searchInput").value.trim();
  if (city) {
    defaultState = false;
    fetchWeather(city);
  }
});

document.getElementById("refreshLocation").addEventListener("click", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      defaultState = false;
      fetchWeather(`${pos.coords.latitude},${pos.coords.longitude}`);
    });
  }
});

document.getElementById("clearBtn").addEventListener("click", clearDashboard);

async function fetchWeather(query) {
  try {
    const res = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${query}&days=1`);
    if (!res.ok) throw new Error("Network error");
    const data = await res.json();
    if (data.error) return showToast("City not found");

    document.getElementById("weatherCards").innerHTML = "";
    renderCard(data);
    localStorage.setItem("lastCity", data.location.name);

    const chartSection = document.getElementById("chartSection");
    chartSection.classList.remove("hidden");
    renderForecastChart(data.forecast.forecastday[0].hour);

    updateBackgroundBasedOnCondition(data.current.condition.text, data.current.temp_c);
  } catch (e) {
    console.error(e);
    showToast("Error fetching data");
  }
}

function renderCard(data) {
  const container = document.getElementById("weatherCards");
  container.innerHTML = "";

  const temp = useFahrenheit ? Math.round(data.current.temp_f) : Math.round(data.current.temp_c);
  const feels = useFahrenheit ? Math.round(data.current.feelslike_f) : Math.round(data.current.feelslike_c);
  const unit = useFahrenheit ? "°F" : "°C";

  const card = document.createElement("div");
  card.className = "weather-card";
  card.innerHTML = `
    <button class="delete-btn" onclick="clearDashboard()">×</button>
    <img src="https:${data.current.condition.icon}" class="weather-icon" />
    <h3>${data.location.name}</h3>
    <p class="location-sub">${data.location.region}, ${data.location.country}</p>
    <h2>${temp}${unit}</h2>
    <p style="font-weight:600;">${data.current.condition.text}</p>
    <div class="details-grid">
      <div><span class="detail-label">Humidity</span> ${data.current.humidity}%</div>
      <div><span class="detail-label">Wind</span> ${data.current.wind_kph} km/h</div>
      <div><span class="detail-label">UV</span> ${data.current.uv}</div>
      <div><span class="detail-label">Feels Like</span> ${feels}${unit}</div>
    </div>
  `;
  container.appendChild(card);
}

function renderForecastChart(hours) {
  const canvas = document.getElementById("tempChart");
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);

  const labels = hours.filter((_, i) => i % 3 === 0).map(h => h.time.split(" ")[1]);
  const temps = hours.filter((_, i) => i % 3 === 0).map(h => useFahrenheit ? h.temp_f : h.temp_c);

  if (tempChart) tempChart.destroy();

  const gradient = ctx.createLinearGradient(0, 0, 0, 200);
  gradient.addColorStop(0, "rgba(255,200,0,0.8)");
  gradient.addColorStop(1, "rgba(0,150,255,0.4)");

  tempChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        data: temps,
        borderColor: "rgba(255,255,255,0.9)",
        borderWidth: 3,
        backgroundColor: gradient,
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: "#fff"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { ticks: { color: "#fff" }, grid: { color: "rgba(255,255,255,0.1)" } },
        x: { ticks: { color: "#fff" }, grid: { display: false } }
      }
    }
  });
}

function updateBackgroundBasedOnCondition(conditionText, tempC = 25) {
  let bg = "linear-gradient(135deg, #1e3a8a, #3b82f6)";
  const c = conditionText.toLowerCase();

  if (c.includes("rain")) {
    bg = "linear-gradient(135deg, #373b44, #4286f4)";
  } else if (c.includes("cloud")) {
    if (tempC > 25 && tempC <= 35) {
      bg = "linear-gradient(135deg, #fbc2eb, #a6c1ee)";
    } else {
      bg = "linear-gradient(135deg, #606c88, #3f5c91)";
    }
  } else if (c.includes("mist") || c.includes("fog")) {
    bg = "linear-gradient(135deg, #757f9a, #d7dde8)";
  } else if (c.includes("sunny") || c.includes("clear")) {
    if (tempC > 35) {
      bg = "linear-gradient(135deg, #ff7e5f, #feb47b)";
    } else if (tempC > 25) {
      bg = "linear-gradient(135deg, #fce38a, #f38181)";
    } else {
      bg = "linear-gradient(135deg, #56ccf2, #2f80ed)";
    }
  }

  document.body.style.background = bg;
  document.body.style.transition = "background 0.8s ease";
}

function clearDashboard() {
  document.getElementById("weatherCards").innerHTML = "";
  document.getElementById("chartSection").classList.add("hidden");
  localStorage.removeItem("lastCity");
  document.body.style.background = "linear-gradient(135deg,#1e3a8a,#3b82f6)";
  defaultState = true;
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.style.opacity = "1";
  setTimeout(() => (toast.style.opacity = "0"), 2500);
}

window.onload = () => {
  const last = localStorage.getItem("lastCity");
  if (last) {
    defaultState = false;
    fetchWeather(last);
  } else {
    document.body.style.background = "linear-gradient(135deg,#1e3a8a,#3b82f6)";
  }
};
