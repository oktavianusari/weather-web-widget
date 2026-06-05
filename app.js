// Predefined locations in Indonesia with their ADM4 codes (Kelurahan/Desa)
const locations = [
  { name: "Bekasi (Bekasi Jaya)", code: "32.75.01.1001", city: "Bekasi" },
  { name: "Jakarta Pusat (Gambir)", code: "31.71.01.1001", city: "Jakarta Pusat" },
  { name: "Jakarta Selatan (Kebayoran Baru)", code: "31.74.07.1001", city: "Jakarta Selatan" },
  { name: "Jakarta Barat (Kembangan)", code: "31.73.08.1001", city: "Jakarta Barat" },
  { name: "Jakarta Timur (Jatinegara)", code: "31.75.03.1001", city: "Jakarta Timur" },
  { name: "Jakarta Utara (Tanjung Priok)", code: "31.72.02.1001", city: "Jakarta Utara" },
  { name: "Bandung (Sumur Bandung)", code: "32.73.01.1001", city: "Bandung" },
  { name: "Surabaya (Genteng)", code: "35.78.18.1001", city: "Surabaya" },
  { name: "Medan (Medan Petisah)", code: "12.71.13.1001", city: "Medan" },
  { name: "Semarang (Semarang Tengah)", code: "33.74.10.1001", city: "Semarang" },
  { name: "Yogyakarta (Danurejan)", code: "34.71.04.1001", city: "Yogyakarta" },
  { name: "Makassar (Ujung Pandang)", code: "73.71.04.1001", city: "Makassar" },
  { name: "Depok (Pancoran Mas)", code: "32.76.01.1001", city: "Depok" },
  { name: "Bogor (Bogor Tengah)", code: "32.71.01.1001", city: "Bogor" },
  { name: "Tangerang (Sukasari)", code: "36.71.01.1001", city: "Tangerang" },
  { name: "Tangerang Selatan (Serpong)", code: "36.74.03.1001", city: "Tangerang Selatan" },
  { name: "Denpasar (Denpasar Barat)", code: "51.71.01.1001", city: "Denpasar" },
  { name: "Malang (Klojen)", code: "35.73.01.1001", city: "Malang" },
  { name: "Solo / Surakarta (Banjarsari)", code: "33.72.05.1001", city: "Surakarta" },
  { name: "Balikpapan (Balikpapan Kota)", code: "64.71.06.1001", city: "Balikpapan" }
];

// Helper to calculate Feels Like Temperature (Heat Index)
function calculateFeelsLike(tempC, humidity) {
  if (tempC < 26.7) {
    return Math.round(tempC);
  }
  const T = (tempC * 9/5) + 32;
  const RH = humidity;
  let hi = 0.5 * (T + 61.0 + ((T - 68.0) * 1.2) + (RH * 0.094));
  
  if (hi >= 80) {
    const hiFull = -42.379 + 2.04901523 * T + 10.14333127 * RH - 0.22475541 * T * RH - 
                   .00683783 * T * T - .05481717 * RH * RH + .00122874 * T * T * RH + 
                   .00085282 * T * RH * RH - .00000199 * T * T * RH * RH;
    hi = hiFull;
    if (RH < 13 && T >= 80 && T <= 112) {
      const adj = ((13 - RH) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
      hi -= adj;
    } else if (RH > 85 && T >= 80 && T <= 87) {
      const adj = ((RH - 85) / 10) * ((87 - T) / 5);
      hi += adj;
    }
  }
  const hiC = (hi - 32) * 5/9;
  return Math.round(hiC);
}

// Format date matching: "Thursday, June 4"
function formatLocalDateString(date) {
  const options = { weekday: 'long', month: 'long', day: 'numeric' };
  return date.toLocaleDateString('en-US', options);
}

// Convert wind direction degrees to rotated arrow
function getWindArrow(deg) {
  const rotation = (deg + 180) % 360;
  return `<span class="wind-arrow" style="transform: rotate(${rotation}deg)">▲</span>`;
}

class WeatherApp {
  constructor() {
    this.currentCode = localStorage.getItem("selected_adm4") || "32.75.01.1001";
    this.activeThemeMode = localStorage.getItem("selected_theme_mode") || "auto-mode";
    this.lightTheme = localStorage.getItem("selected_light_theme") || "light2"; // Default Light Mode scheme to Terang 2
    this.darkTheme = localStorage.getItem("selected_dark_theme") || "vivaldi-sunset"; // Default Dark Mode scheme to Vivaldi Sunset Forest
    this.updateInterval = parseInt(localStorage.getItem("selected_update_interval")) || 60;
    this.weatherData = null;
    this.autoUpdateTimer = null;
    
    // Temporary variables for settings session editing
    this.tempCode = this.currentCode;
    this.tempThemeMode = this.activeThemeMode;
    this.tempLightTheme = this.lightTheme;
    this.tempDarkTheme = this.darkTheme;
    this.tempUpdateInterval = this.updateInterval;
    
    this.initDOMElements();
    this.populateLocationSelectors();
    this.applyThemeState();
    this.registerEvents();
    
    // Load initial weather
    this.fetchWeather();
    
    // Start auto update sequence
    this.startAutoUpdate();
  }
  
  initDOMElements() {
    // Navigation Views
    this.viewMain = document.getElementById("view-main");
    this.viewSettings = document.getElementById("view-settings");
    this.btnSettings = document.getElementById("btn-settings");
    this.btnSettingsBack = document.getElementById("btn-settings-back");
    
    // Main Panel Controls
    this.btnRefresh = document.getElementById("btn-refresh");
    this.cityName = document.getElementById("city-name");
    this.currentDate = document.getElementById("current-date");
    this.mainWeatherIcon = document.getElementById("main-weather-icon");
    this.mainTemp = document.getElementById("main-temp");
    
    this.feelsLike = document.getElementById("metric-feels-like");
    this.rainMetric = document.getElementById("metric-rain");
    this.windMetric = document.getElementById("metric-wind");
    
    this.tabToday = document.getElementById("tab-today");
    this.tabWeek = document.getElementById("tab-week");
    
    this.viewToday = document.getElementById("forecast-today-view");
    this.viewWeek = document.getElementById("forecast-week-view");
    
    this.hourlyGrid = document.getElementById("hourly-forecast-grid");
    this.btnScrollLeft = document.getElementById("btn-scroll-left");
    this.btnScrollRight = document.getElementById("btn-scroll-right");
    
    this.dailyList = document.getElementById("daily-forecast-list");
    
    this.updateTime = document.getElementById("update-time");
    
    // Settings Panel Controls
    this.btnThemeLight = document.getElementById("btn-theme-light");
    this.btnThemeDark = document.getElementById("btn-theme-dark");
    this.btnThemeAuto = document.getElementById("btn-theme-auto");
    this.lightThemeButtons = document.querySelectorAll(".theme-btn-light-spec");
    this.darkThemeButtons = document.querySelectorAll(".theme-btn-dark-spec");
    this.btnSettingsSave = document.getElementById("btn-settings-save");
    
    this.settingsLocationSelect = document.getElementById("settings-location-select");
    this.settingsCustomAdm4 = document.getElementById("settings-custom-adm4");
    this.settingsCustomAdm4Btn = document.getElementById("settings-custom-adm4-btn");
    this.settingsUpdateInterval = document.getElementById("settings-update-interval");
  }
  
  populateLocationSelectors() {
    this.settingsLocationSelect.innerHTML = "";
    locations.forEach(loc => {
      const option = document.createElement("option");
      option.value = loc.code;
      option.textContent = loc.name;
      if (loc.code === this.tempCode) {
        option.selected = true;
      }
      this.settingsLocationSelect.appendChild(option);
    });
    
    if (!locations.find(l => l.code === this.tempCode)) {
      const option = document.createElement("option");
      option.value = this.tempCode;
      option.textContent = `Custom (${this.tempCode})`;
      option.selected = true;
      this.settingsLocationSelect.appendChild(option);
    }
    
    this.settingsUpdateInterval.value = this.tempUpdateInterval;
  }
  
  determineAutoThemeMode() {
    // Detect prefers-color-scheme (dark or light) from browser/Vivaldi preference
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return "dark-mode";
    } else {
      return "light-mode";
    }
  }
  
  applyThemeState() {
    let resolvedMode = this.tempThemeMode;
    if (this.tempThemeMode === "auto-mode") {
      resolvedMode = this.determineAutoThemeMode();
    }
    
    this.btnThemeLight.classList.remove("active");
    this.btnThemeDark.classList.remove("active");
    this.btnThemeAuto.classList.remove("active");
    
    if (this.tempThemeMode === "light-mode") {
      this.btnThemeLight.classList.add("active");
    } else if (this.tempThemeMode === "dark-mode") {
      this.btnThemeDark.classList.add("active");
    } else if (this.tempThemeMode === "auto-mode") {
      this.btnThemeAuto.classList.add("active");
    }
    
    let targetTheme = this.tempLightTheme;
    if (resolvedMode === "dark-mode") {
      targetTheme = this.tempDarkTheme;
    }
    
    document.documentElement.setAttribute("data-theme", targetTheme);
    
    this.lightThemeButtons.forEach(btn => {
      if (btn.getAttribute("data-light-theme") === this.tempLightTheme) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
    
    this.darkThemeButtons.forEach(btn => {
      if (btn.getAttribute("data-dark-theme") === this.tempDarkTheme) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }
  
  startAutoUpdate() {
    if (this.autoUpdateTimer) {
      clearInterval(this.autoUpdateTimer);
    }
    this.autoUpdateTimer = setInterval(() => {
      this.fetchWeather();
      this.applyThemeState();
    }, this.updateInterval * 60 * 1000);
  }
  
  registerEvents() {
    // Listen to changes in Vivaldi prefers-color-scheme media query dynamically
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (this.activeThemeMode === "auto-mode") {
          this.tempThemeMode = "auto-mode";
          this.applyThemeState();
        }
      });
    }

    // Open settings view - load saved preferences into temps
    this.btnSettings.addEventListener("click", () => {
      this.tempCode = this.currentCode;
      this.tempThemeMode = this.activeThemeMode;
      this.tempLightTheme = this.lightTheme;
      this.tempDarkTheme = this.darkTheme;
      this.tempUpdateInterval = this.updateInterval;
      
      this.populateLocationSelectors();
      this.applyThemeState();
      
      this.viewMain.classList.add("hidden");
      this.viewSettings.classList.remove("hidden");
    });
    
    // Cancel settings - restore saved active theme state
    this.btnSettingsBack.addEventListener("click", () => {
      this.tempCode = this.currentCode;
      this.tempThemeMode = this.activeThemeMode;
      this.tempLightTheme = this.lightTheme;
      this.tempDarkTheme = this.darkTheme;
      this.tempUpdateInterval = this.updateInterval;
      
      this.applyThemeState();
      this.viewSettings.classList.add("hidden");
      this.viewMain.classList.remove("hidden");
    });
    
    // Save Settings
    this.btnSettingsSave.addEventListener("click", () => {
      const locationChanged = this.currentCode !== this.tempCode;
      const intervalChanged = this.updateInterval !== this.tempUpdateInterval;
      
      this.currentCode = this.tempCode;
      this.activeThemeMode = this.tempThemeMode;
      this.lightTheme = this.tempLightTheme;
      this.darkTheme = this.tempDarkTheme;
      this.updateInterval = this.tempUpdateInterval;
      
      localStorage.setItem("selected_adm4", this.currentCode);
      localStorage.setItem("selected_theme_mode", this.activeThemeMode);
      localStorage.setItem("selected_light_theme", this.lightTheme);
      localStorage.setItem("selected_dark_theme", this.darkTheme);
      localStorage.setItem("selected_update_interval", this.updateInterval);
      
      this.applyThemeState();
      
      this.viewSettings.classList.add("hidden");
      this.viewMain.classList.remove("hidden");
      
      if (intervalChanged) {
        this.startAutoUpdate();
      }
      
      if (locationChanged || !this.weatherData) {
        this.fetchWeather();
      }
    });
    
    this.btnRefresh.addEventListener("click", () => {
      this.fetchWeather();
      this.applyThemeState();
    });
    
    this.tabToday.addEventListener("click", () => this.switchTab("today"));
    this.tabWeek.addEventListener("click", () => this.switchTab("week"));
    
    // Scroll Listeners
    this.btnScrollLeft.addEventListener("click", () => {
      this.hourlyGrid.scrollBy({ left: -160, behavior: 'smooth' });
    });
    
    this.btnScrollRight.addEventListener("click", () => {
      this.hourlyGrid.scrollBy({ left: 160, behavior: 'smooth' });
    });
    
    // Temp Theme Switch Mode changes
    this.btnThemeLight.addEventListener("click", () => {
      this.tempThemeMode = "light-mode";
      this.applyThemeState();
    });
    
    this.btnThemeDark.addEventListener("click", () => {
      this.tempThemeMode = "dark-mode";
      this.applyThemeState();
    });
    
    this.btnThemeAuto.addEventListener("click", () => {
      this.tempThemeMode = "auto-mode";
      this.applyThemeState();
    });
    
    // Temp Light Theme Option changes
    this.lightThemeButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        this.tempLightTheme = btn.getAttribute("data-light-theme");
        this.applyThemeState();
      });
    });
    
    // Temp Dark Theme Option changes
    this.darkThemeButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        this.tempDarkTheme = btn.getAttribute("data-dark-theme");
        this.applyThemeState();
      });
    });
    
    // Location & Interval temp changes
    this.settingsLocationSelect.addEventListener("change", (e) => {
      this.tempCode = e.target.value;
    });
    
    this.settingsUpdateInterval.addEventListener("change", (e) => {
      this.tempUpdateInterval = parseInt(e.target.value);
    });
    
    this.settingsCustomAdm4Btn.addEventListener("click", () => {
      const val = this.settingsCustomAdm4.value.trim();
      if (/^\d{2}\.\d{2}\.\d{2}\.\d{4}$/.test(val)) {
        this.tempCode = val;
        this.populateLocationSelectors();
        this.settingsCustomAdm4.value = "";
      } else {
        alert("Please enter a valid adm4 code, e.g. 31.71.01.1001");
      }
    });
  }
  
  switchTab(tab) {
    if (tab === "today") {
      this.tabToday.classList.add("active");
      this.tabWeek.classList.remove("active");
      this.viewToday.classList.add("active");
      this.viewWeek.classList.remove("active");
    } else {
      this.tabToday.classList.remove("active");
      this.tabWeek.classList.add("active");
      this.viewToday.classList.remove("active");
      this.viewWeek.classList.add("active");
    }
  }
  
  async fetchWeather() {
    this.btnRefresh.classList.add("spinning");
    try {
      const url = `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${this.currentCode}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Response failed");
      
      const payload = await res.json();
      this.weatherData = payload;
      this.renderWeather();
    } catch (err) {
      console.error(err);
      this.cityName.textContent = "Error";
      this.currentDate.textContent = "Fetch failed";
    } finally {
      setTimeout(() => {
        this.btnRefresh.classList.remove("spinning");
      }, 300);
    }
  }
  
  renderWeather() {
    if (!this.weatherData || !this.weatherData.data || this.weatherData.data.length === 0) return;
    
    const locationInfo = this.weatherData.lokasi;
    const weatherDataPoints = this.weatherData.data[0].cuaca;
    
    this.cityName.textContent = locationInfo.desa || locationInfo.kotkab;
    
    const now = new Date();
    this.currentDate.textContent = formatLocalDateString(now);
    
    const allHourly = [];
    weatherDataPoints.forEach(day => {
      day.forEach(hour => {
        allHourly.push(hour);
      });
    });
    
    let currentForecast = allHourly[0];
    const nowMs = now.getTime();
    let minDiff = Infinity;
    allHourly.forEach(hour => {
      const hourDate = new Date(hour.datetime);
      const diff = Math.abs(hourDate.getTime() - nowMs);
      if (diff < minDiff) {
        minDiff = diff;
        currentForecast = hour;
      }
    });
    
    this.mainWeatherIcon.src = currentForecast.image;
    this.mainWeatherIcon.alt = currentForecast.weather_desc;
    this.mainTemp.textContent = `${Math.round(currentForecast.t)}°C`;
    
    const feelsLikeC = calculateFeelsLike(currentForecast.t, currentForecast.hu);
    this.feelsLike.textContent = `${feelsLikeC}°C`;
    
    const rainMm = currentForecast.tp || 0.0;
    this.rainMetric.textContent = `${rainMm.toFixed(1)} mm`;
    
    const windMs = currentForecast.ws / 3.6;
    this.windMetric.textContent = `${windMs.toFixed(1)} m/s`;
    
    const updatedTimeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    this.updateTime.textContent = `Updated at ${updatedTimeStr}`;
    
    this.renderHourlyGrid(allHourly);
    this.renderDailyList(weatherDataPoints);
  }
  
  renderHourlyGrid(allHourly) {
    this.hourlyGrid.innerHTML = "";
    const nowMs = new Date().getTime();
    
    const futureForecasts = allHourly.filter(item => {
      const dt = new Date(item.datetime).getTime();
      return dt > (nowMs - 60 * 60 * 1000);
    });
    
    const listToRender = futureForecasts.length > 0 ? futureForecasts : allHourly;
    
    listToRender.forEach(hour => {
      const dt = new Date(hour.datetime);
      const timeStr = dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      const rainVal = hour.tp || 0.0;
      const windVal = hour.ws / 3.6;
      
      const col = document.createElement("div");
      col.className = "hourly-col";
      col.innerHTML = `
        <div class="hourly-time">${timeStr}</div>
        <img src="${hour.image}" alt="${hour.weather_desc}" class="hourly-icon">
        <div class="hourly-temp">${Math.round(hour.t)}°</div>
        <div class="hourly-rain">${rainVal.toFixed(1)}m</div>
        <div class="hourly-wind-row">${windVal.toFixed(1)}s ${getWindArrow(hour.wd_deg)}</div>
      `;
      this.hourlyGrid.appendChild(col);
    });
  }
  
  renderDailyList(weatherDataPoints) {
    this.dailyList.innerHTML = "";
    
    weatherDataPoints.forEach((day, index) => {
      if (day.length === 0) return;
      
      let minTemp = Infinity;
      let maxTemp = -Infinity;
      let totalRain = 0;
      let maxWind = 0;
      let avgDeg = 0;
      
      let repForecast = day[Math.floor(day.length / 2)] || day[0];
      
      day.forEach(hour => {
        if (hour.t < minTemp) minTemp = hour.t;
        if (hour.t > maxTemp) maxTemp = hour.t;
        totalRain += (hour.tp || 0);
        if (hour.ws > maxWind) maxWind = hour.ws;
        avgDeg += hour.wd_deg;
      });
      
      avgDeg = avgDeg / day.length;
      
      const dayDate = new Date(day[0].datetime);
      let dayName = index === 0 ? "Today" : dayDate.toLocaleDateString('en-US', { weekday: 'long' });
      const windVal = maxWind / 3.6;
      
      const row = document.createElement("div");
      row.className = "daily-row";
      row.innerHTML = `
        <div class="daily-name">${dayName}</div>
        <img src="${repForecast.image}" alt="${repForecast.weather_desc}" class="daily-icon">
        <div class="daily-temp">${Math.round(minTemp)}° / ${Math.round(maxTemp)}°</div>
        <div class="daily-rain">${totalRain.toFixed(1)} mm</div>
        <div class="daily-wind">${windVal.toFixed(1)} m/s ${getWindArrow(Math.round(avgDeg))}</div>
      `;
      this.dailyList.appendChild(row);
    });
  }
}

// Add CSS keyframes for rotation of refresh button
document.head.insertAdjacentHTML('beforeend', `
  <style>
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .spinning svg {
      animation: spin 1s linear infinite;
    }
  </style>
`);

document.addEventListener("DOMContentLoaded", () => {
  new WeatherApp();
});
