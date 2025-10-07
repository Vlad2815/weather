document.addEventListener("DOMContentLoaded", APP);
   
async function APP() {    
    if(localStorage.getItem("city")) {             
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${localStorage.getItem("latitude")}&longitude=${localStorage.getItem("longitude")}&daily=precipitation_sum,temperature_2m_min,temperature_2m_max&current=rain,is_day,snowfall,cloud_cover,temperature_2m,relative_humidity_2m,wind_direction_10m,wind_speed_10m&timezone=Europe%2FMoscow&wind_speed_unit=ms`;
        const response = await fetch(url);
        const data = await response.json();        
        render(data);        
    } else {        
        document.getElementById("search").value = "Москва";
        SearchCity();
    }
}

function render(data){        
// cart-1
    document.querySelector(".c-name").textContent = localStorage.getItem("city");
// cart-2
    document.querySelector(".c-city").textContent = localStorage.getItem("city");
    document.querySelector(".c-temp").textContent = Math.trunc(data.current.temperature_2m);  
    document.getElementById("weather").src = getWeatherIcon(data.current);
    function getWeatherIcon({ is_day, rain, snowfall, cloud_cover }) {
        const mode = is_day === 1 ? "day" : "night";

        if (rain !== 1 && snowfall !== 1 && cloud_cover < 30)
            return `assets/img/weather/${mode === "day" ? "sun256" : "moon256"}.png`;

        if (rain !== 1 && snowfall !== 1 && cloud_cover >= 30 && cloud_cover <= 70)
            return `assets/img/weather/${mode === "day" ? "sunCloud256" : "moonCloud256"}.png`;

        if (rain !== 1 && snowfall !== 1 && cloud_cover > 70)
            return "assets/img/weather/cloud256.png";

        if (rain !== 0 && snowfall !== 1)
            return "assets/img/weather/rain256.png";

        if (rain !== 1 && snowfall !== 0)
            return "assets/img/weather/snowfall256.png";

        return "assets/img/3875148.png"; 
    }

// cart-3
 // week
    // days   
    const dayNames = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
    document.querySelectorAll(".day").forEach((el, i) => {
        const date = new Date(data.daily.time[i]);
        const day = date.getDay();
        el.textContent = dayNames[day];
    });
    // min-temp
    document.querySelectorAll(".min-temp").forEach((el, i) => {
        el.textContent = Math.trunc(data.daily.temperature_2m_min[i]);
    });
    // max-temp
    document.querySelectorAll(".max-temp").forEach((el, i) => {
        el.textContent = Math.trunc(data.daily.temperature_2m_max[i]);
    });
    // line-temp  
    const weekMin = Math.min(...data.daily.temperature_2m_min);
    const weekMax = Math.max(...data.daily.temperature_2m_max);
    document.querySelectorAll(".line-temp").forEach((el, i) => {        
        const start = ((Math.trunc(data.daily.temperature_2m_min[i]) - weekMin) / (weekMax - weekMin)) * 100;
        const end   = ((Math.trunc(data.daily.temperature_2m_max[i]) - weekMin) / (weekMax - weekMin)) * 100;
        if (start < 0) {
            el.style.marginLeft = "0%";  
            el.style.width = `100%`;         
        } else {
            el.style.marginLeft = `${start}%`;
            el.style.width = `${end - start}%`;
        }
        el.style.background = `linear-gradient(90deg, green ${start}%, orange ${end}%)`;
    });
    const col_line = document.querySelector(".column-line");
    col_line.style.width = `100%`;
 // wind 
    // arrow   
    const idx = Math.round(data.current.wind_direction_10m/45) % 8;    
    const arrow = document.querySelector(".arrow-compas");
    arrow.style.transform = `rotate(${idx * 45}deg)`;
    // wind-speed
    document.querySelector(".w-speed").textContent = Math.trunc(data.current.wind_speed_10m) + " " + "м/с";
 // rainfall
    document.querySelector(".r-text").innerHTML = "Сегодня: <br>" +  Math.trunc(data.daily.precipitation_sum[0]) + "mm";
 // humidity
    document.querySelector(".h-value").textContent = Math.trunc(data.current.relative_humidity_2m) + "%";  
 // modal
    loadCities();
}      



let data_city = [];
// опции datalist
async function loadCities() {
    const json_city = `assets/json/russian-cities.json`;
    const response_city = await fetch(json_city);
          data_city = await response_city.json();    
    const datalist = document.getElementById("country_options");

    data_city.forEach(city => {
        const option = document.createElement("option");
        option.value = city.name;
        datalist.appendChild(option);
    });
}

// поиск по инпуту
async function SearchCity(e) {
    e.preventDefault();    
    const city = document.getElementById("search").value.trim();

    const cityExists = data_city.some(cityN => 
        cityN.name.toLowerCase() === city.toLowerCase()
    );
    
    if (cityExists) {        
        const url_geo = `https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=1&language=ru&format=json`;
        const response = await fetch(url_geo);
        if (response.ok) {        
            const data = await response.json();           
                localStorage.setItem("city", data.results[0].name);
                localStorage.setItem("latitude", data.results[0].latitude);
                localStorage.setItem("longitude", data.results[0].longitude);
                APP();
        }   
    } else {        
        alert('Город не найден(((')       
    }
}
// автогео
function getLocationConstant()
    {
        if(navigator.geolocation)
        {
            navigator.geolocation.getCurrentPosition(onGeoSuccess,onGeoError);
        } else {
            alert("Ваш браузер или устройство не поддерживают геолокацию");
        }
    }    
    function onGeoSuccess(event)
    {
        localStorage.setItem("latitude", event.coords.latitude);
        localStorage.setItem("longitude", event.coords.longitude);
        getCityFromCoords();
    }    
    function onGeoError()
    {
        alert("Не удалось определить местоположение");
    }   
    async function getCityFromCoords() {
        const url_name = `https://geocode-maps.yandex.ru/v1/?apikey=48e58e4b-1d52-45da-9c45-a164a6c0bf80&geocode=${localStorage.getItem("longitude")},${localStorage.getItem("latitude")}&format=json`;
        try {
            const response = await fetch(url_name);
            const data = await response.json();

            // Проверяем, что нужные поля есть
            const collection = data?.response?.GeoObjectCollection?.featureMember;

            if (!collection || collection.length === 0) {
            throw new Error("Нет данных для указанных координат");
            }

            const comps = collection[0]
            ?.GeoObject?.metaDataProperty?.GeocoderMetaData?.Address?.Components;

            if (!comps) throw new Error("Не удалось извлечь Components");

            const city =
            comps.find(c => c.kind === "locality") ||
            comps.find(c => c.kind === "province");

            const cityName = city?.name || "Неизвестно";

            localStorage.setItem("city", cityName);

            console.log("Город:", cityName);
            APP();
        } catch (error) {
            console.error("Не удалось определить местоположение:", error);
            alert("Не удалось определить местоположение");
        }
    }

document.getElementById("weatherForm").addEventListener("submit", SearchCity);


