document.addEventListener("DOMContentLoaded", () => {
  const countrySelect = document.getElementById("global-country");
  const exploreBtn = document.getElementById("global-search-btn");
  const selectedFlag = document.getElementById("selected-country-flag");
  const selectedCountryName = document.getElementById("selected-country-name");
  const selectedCityName = document.getElementById("selected-city-name");
  const weatherContent = document.getElementById("weather-content");

  let savedCountryCode = null;
  let savedCountryName = null;

  fetchCountries();

  async function fetchCountries() {
    try {
      const res = await fetch("https://date.nager.at/api/v3/AvailableCountries");
      const countries = await res.json();
      countrySelect.innerHTML = '<option value="">Select Country</option>';
      countries.forEach(c => {
        const option = document.createElement("option");
        option.value = c.countryCode;
        option.textContent = c.name;
        countrySelect.appendChild(option);
      });
    } catch (err) {
      console.error("Failed to load countries:", err);
    }
  }

  exploreBtn.addEventListener("click", () => {
    const countryCode = countrySelect.value;
    const countryName = countrySelect.options[countrySelect.selectedIndex]?.text;

    if (!countryCode) {
      alert("Please select a country first!");
      return;
    }

    savedCountryCode = countryCode;
    savedCountryName = countryName;

    selectedFlag.src = `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`;
    document.getElementById("countryflag").src = `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`;
    document.getElementById("countryName").innerHTML = countryName;
    selectedFlag.alt = countryName;
    selectedCountryName.textContent = countryName;
    selectedCityName.textContent = "";

    weatherContent.innerHTML = "";
  });

  const navItems = document.querySelectorAll(".nav-item");
  navItems.forEach(item => {
    item.addEventListener("click", async e => {
      e.preventDefault();
      const viewName = item.getAttribute("data-view");

      navItems.forEach(i => i.classList.remove("active"));
      item.classList.add("active");

      document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
      const targetView = document.getElementById(`${viewName}-view`);
      if (targetView) targetView.classList.add("active");

      if (viewName === "weather") {
        if (!savedCountryCode) {
          weatherContent.innerHTML = "<p>Please select a country and click Explore first.</p>";
          return;
        }
        await loadWeather(savedCountryName);
      }

      if (viewName === "holidays") {
        await loadHolidays(savedCountryCode, savedCountryName);
      }

      if (viewName === "long-weekends") {
        await loadLongWeekends(savedCountryCode, savedCountryName);
      }

      if (viewName === "sun-times") {
        const sunContent = document.getElementById("sun-times-content");

        if (!savedCountryCode) {
          sunContent.innerHTML = "<p>Please select a country and click Explore first.</p>";
          return;
        }

        try {
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?country=${savedCountryName}&format=json&limit=1`);
          const geoData = await geoRes.json();
          if (!geoData.length) throw "no geo";

          const { lat, lon } = geoData[0];
          setTimeout(() => {
            loadSunTimes(lat, lon, savedCountryName, savedCountryName);
          }, 100);

        } catch (err) {
          console.error("Sun time error:", err);
          sunContent.innerHTML = "<p>Error loading sun time data.</p>";
        }
      }
    });
  });

  function getWeatherIcon(code) {
    if ([0, 1].includes(code)) return "fa-sun";
    if ([2, 3].includes(code)) return "fa-cloud-sun";
    if ([45, 48, 51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "fa-cloud-rain";
    if ([71, 73, 75, 77, 85, 86].includes(code)) return "fa-snowflake";
    if ([95, 96, 99].includes(code)) return "fa-cloud-bolt";
    return "fa-cloud";
  }

  async function loadWeather(countryName) {
    weatherContent.innerHTML = "<p>Loading weather...</p>";
    try {
      const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?country=${countryName}&format=json&limit=1`);
      const geoData = await geoRes.json();
      if (!geoData.length) {
        weatherContent.innerHTML = "<p>Coordinates not found for this country.</p>";
        return;
      }
      const { lat, lon } = geoData[0];
      loadSunTimes(lat, lon, countryName, countryName);

      const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,weathercode,precipitation_probability,wind_speed_10m,relative_humidity_2m&daily=weathercode,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,wind_speed_10m_max&timezone=auto`);
      const weatherData = await weatherRes.json();

      const current = weatherData.current_weather;
      const hourly = weatherData.hourly;
      const daily = weatherData.daily;
      const currentDate = new Date(current.time);

      weatherContent.innerHTML = `
      <div class="weather-hero-card weather-sunny">
        <div class="weather-location">
          <i class="fa-solid fa-location-dot"></i>
          <span>${countryName}</span>
          <span class="weather-time">${currentDate.toLocaleDateString()}</span>
        </div>
        <div class="weather-hero-main">
          <div class="weather-hero-left">
            <div class="weather-hero-icon"><i class="fa-solid ${getWeatherIcon(current.weathercode)}"></i></div>
            <div class="weather-hero-temp">
              <span class="temp-value">${current.temperature}</span>
              <span class="temp-unit">°C</span>
            </div>
          </div>
          <div class="weather-hero-right">
            <div class="weather-condition">Condition: ${current.weathercode}</div>
            <div class="weather-feels">Feels like ${current.temperature}°C</div>
            <div class="weather-high-low">
              <span class="high"><i class="fa-solid fa-arrow-up"></i> ${daily.temperature_2m_max[0]}°</span>
              <span class="low"><i class="fa-solid fa-arrow-down"></i> ${daily.temperature_2m_min[0]}°</span>
            </div>
            <div class="weather-wind">Wind: ${hourly.wind_speed_10m[0]} km/h</div>
            <div class="weather-humidity">Humidity: ${hourly.relative_humidity_2m[0]}%</div>
            <div class="weather-uv">UV Index: ${daily.uv_index_max[0]}</div>
            <div class="weather-precip">Precipitation: ${daily.precipitation_sum[0]} mm</div>
          </div>
        </div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-clock"></i> Hourly Forecast</h3>
        <div class="hourly-scroll">
          ${hourly.time.slice(0, 8).map((t, i) => `
            <div class="hourly-item${i === 0 ? " now" : ""}">
              <span class="hourly-time">${i === 0 ? "Now" : new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              <div class="hourly-icon"><i class="fa-solid ${getWeatherIcon(hourly.weathercode[i])}"></i></div>
              <span class="hourly-temp">${hourly.temperature_2m[i]}°</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3>
        <div class="forecast-list">
          ${daily.time.slice(0, 7).map((d, i) => `
            <div class="forecast-day${i === 0 ? " today" : ""}">
              <div class="forecast-day-name">
                <span class="day-label">${i === 0 ? "Today" : new Date(d).toLocaleDateString("en-US", { weekday: "short" })}</span>
                <span class="day-date">${new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short" })}</span>
              </div>
              <div class="forecast-icon"><i class="fa-solid ${getWeatherIcon(daily.weathercode[i])}"></i></div>
              <div class="forecast-temps">
                <span class="temp-max">${daily.temperature_2m_max[i]}°</span>
                <span class="temp-min">${daily.temperature_2m_min[i]}°</span>
              </div>
              <div class="forecast-precip"><i class="fa-solid fa-droplet"></i><span>${daily.precipitation_sum[i]} mm</span></div>
            </div>
          `).join("")}
        </div>
      </div>`;
    } catch (err) {
      console.error(err);
      weatherContent.innerHTML = "<p>Error loading weather data.</p>";
    }
  }

  async function loadHolidays(countryCode, countryName) {
    const holidaysContent = document.getElementById("holidays-content");
    const holidaysSelection = document.getElementById("holidays-selection");
    const year = new Date().getFullYear();

    if (!countryCode) {
      holidaysContent.innerHTML = "<p>Please select a country and click Explore first.</p>";
      return;
    }

    holidaysSelection.innerHTML = `
      <div class="current-selection-badge">
        <img src="https://flagcdn.com/w40/${countryCode.toLowerCase()}.png" class="selection-flag">
        <span>${countryName}</span>
        <span class="selection-year">${year}</span>
      </div>
    `;

    try {
      const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`);
      const holidays = await res.json();
      holidaysContent.innerHTML = "";

      if (!holidays.length) {
        holidaysContent.innerHTML = `<p>No public holidays found for ${countryName} in ${year}.</p>`;
        return;
      }

      holidays.forEach(h => {
        const date = new Date(h.date);
        const day = date.getDate();
        const month = date.toLocaleString("en-US", { month: "short" });
        const weekday = date.toLocaleString("en-US", { weekday: "long" });

        const card = document.createElement("div");
        card.className = "holiday-card";
        card.innerHTML = `
          <div class="holiday-card-header">
            <div class="holiday-date-box"><span class="day">${day}</span><span class="month">${month}</span></div>
          </div>
          <h3>${h.localName}</h3>
          <p class="holiday-name">${h.name}</p>
          <div class="holiday-card-footer">
            <span class="holiday-day-badge">${weekday}</span>
            <span class="holiday-type-badge">Public</span>
          </div>
        `;
        holidaysContent.appendChild(card);
      });
    } catch (err) {
      console.error(err);
      holidaysContent.innerHTML = "<p>Error loading holidays.</p>";
    }
  }

  async function loadLongWeekends(countryCode, countryName) {
    const lwContent = document.getElementById("lw-content");
    const year = new Date().getFullYear();

    lwContent.innerHTML = "<p>Loading long weekends...</p>";

    try {
      const url = `https://date.nager.at/api/v3/LongWeekend/${year}/${countryCode}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      const weekends = await res.json();

      if (!weekends.length) {
        lwContent.innerHTML = `<p>No long weekends found for ${countryName}.</p>`;
        return;
      }

      lwContent.innerHTML = "";
      weekends.forEach((w, index) => {
        lwContent.innerHTML += `
        <div class="lw-card">
          <div class="lw-card-header">
            <span class="lw-badge">
              <i class="fa-solid fa-calendar-days"></i>
              ${w.dayCount} Days
            </span>
          </div>
          <h3>Long Weekend #${index + 1}</h3>
          <div class="lw-dates">
            <i class="fa-regular fa-calendar"></i>
            ${w.startDate} → ${w.endDate}
          </div>
          <div class="lw-info-box success">
            <i class="fa-solid fa-check-circle"></i>
            Enjoy your break!
          </div>
        </div>`;
      });
    } catch (err) {
      console.error("Long weekend error:", err);
      lwContent.innerHTML = "<p>Error loading long weekends. Check console for details.</p>";
    }
  }

  async function loadSunTimes(lat, lon, countryName, cityName) {
    try {
      const today = new Date();
      const dateStr = today.toISOString().split("T")[0];
      const res = await fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lon}&date=${dateStr}&formatted=0`);
      const data = await res.json();
      if (data.status !== "OK") return;

      const s = data.results;
      const formatTime = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      const cards = document.querySelectorAll("#sun-times-view .sun-time-card .time");
      cards[0].textContent = formatTime(s.civil_twilight_begin);
      cards[1].textContent = formatTime(s.sunrise);
      cards[2].textContent = formatTime(s.solar_noon);
      cards[3].textContent = formatTime(s.sunset);
      cards[4].textContent = formatTime(s.civil_twilight_end);

      const totalSeconds = s.day_length;
      const h = Math.floor(totalSeconds / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      const dayLengthText = `${h}h ${m}m`;
      cards[5].textContent = dayLengthText;

      document.querySelector("#sun-times-view .sun-location h2").innerHTML =
        `<i class="fa-solid fa-location-dot"></i> ${cityName || countryName}`;

      document.querySelector("#sun-times-view .date").textContent =
        today.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

      document.querySelector("#sun-times-view .day").textContent =
        today.toLocaleDateString("en-US", { weekday: "long" });

      const percent = ((totalSeconds / 86400) * 100).toFixed(1);
      document.querySelector(".day-progress-fill").style.width = `${percent}%`;

      const stats = document.querySelectorAll(".day-length-stats .value");
      stats[0].textContent = dayLengthText;
      stats[1].textContent = `${percent}%`;

      const darkSeconds = 86400 - totalSeconds;
      const dh = Math.floor(darkSeconds / 3600);
      const dm = Math.floor((darkSeconds % 3600) / 60);
      stats[2].textContent = `${dh}h ${dm}m`;
    } catch (err) {
      console.error("SunTimes error:", err);
    }
  }
  
});
