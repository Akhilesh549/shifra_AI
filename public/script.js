console.log("SCRIPT MODE: VOICE ASSISTANT (NO AI)")

/* ========== DOM ========== */
const logo = document.getElementById("logo")
const voice = document.getElementById("voice")
const btn = document.getElementById("btn")
const content = document.getElementById("content")

const weatherCard = document.getElementById("weatherCard")
const weatherCity = document.getElementById("weatherCity")
const weatherTemp = document.getElementById("weatherTemp")
const weatherDesc = document.getElementById("weatherDesc")
const forecastList = document.getElementById("forecastGrid")

/* ========== HISTORY DOM ========== */
const historyBtn = document.getElementById("historyBtn")
const historyPanel = document.getElementById("historyPanel")
const historyList = document.getElementById("historyList")
const closeHistory = document.getElementById("closeHistory")
const resetHistoryBtn = document.getElementById("resetHistory")

/* ========== STATE ========== */
let femaleVoice = null
let isSpeaking = false
let weatherHideTimer = null

/* ========== CONTACTS ========== */
const contacts = {
  ak: "919900356020",
  amma: "918050534773",
  ashish: "917259825674",
  daredevil: "918971883773"
}

/* ========== VOICE SETUP ========== */
speechSynthesis.onvoiceschanged = () => {
  const voices = speechSynthesis.getVoices()
  femaleVoice =
    voices.find(v => v.lang === "en-IN") ||
    voices.find(v => v.lang.startsWith("en"))
}

function speak(text) {
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  if (femaleVoice) u.voice = femaleVoice
  u.lang = "en-IN"
  u.rate = 0.95
  isSpeaking = true
  u.onend = () => (isSpeaking = false)
  speechSynthesis.speak(u)
}

/* ========== HISTORY LOGIC ========== */
function saveHistory(command) {
  const history = JSON.parse(localStorage.getItem("shifraHistory")) || []
  history.unshift({
    text: command,
    time: new Date().toLocaleString()
  })
  localStorage.setItem("shifraHistory", JSON.stringify(history))
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem("shifraHistory")) || []
  historyList.innerHTML = ""

  if (!history.length) {
    historyList.innerHTML = "<li>No history yet</li>"
    return
  }

  history.forEach(h => {
    const li = document.createElement("li")
    li.innerHTML = `
      <strong>${h.text}</strong><br>
      <small>${h.time}</small>
    `
    historyList.appendChild(li)
  })
}

/* ========== HISTORY BUTTON EVENTS ========== */
historyBtn.onclick = () => {
  renderHistory()
  historyPanel.classList.add("show")
}

closeHistory.onclick = () => {
  historyPanel.classList.remove("show")
}

resetHistoryBtn.onclick = () => {
  if (!confirm("Clear history?")) return
  localStorage.removeItem("shifraHistory")
  historyList.innerHTML = "<li>No history yet</li>"
}

/* ========== SPEECH RECOGNITION ========== */
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition
const recognition = new SpeechRecognition()
recognition.lang = "en-IN"

btn.onclick = () => {
  if (isSpeaking) return
  content.innerText = "Listening..."
  recognition.start()
}

recognition.onresult = e => {
  const text = e.results[0][0].transcript
  content.innerText = text
  saveHistory(text)          // ✅ HISTORY SAVED
  handleIntent(text)
}

/* ========== INTENT HANDLER ========== */
async function handleIntent(text) {
  text = text.toLowerCase()

  /* 📞 CALL */
  if (text.includes("call")) {
    for (let name in contacts) {
      if (text.includes(name)) {
        speak(`Calling ${name}`)
        window.open(`https://wa.me/${contacts[name]}`)
        return
      }
    }
    speak("Contact not found")
    return
  }

  /* 💬 WHATSAPP MESSAGE */
  if (text.includes("whatsapp") || text.includes("send message")) {
    let name = null
    let message = "Hello"

    for (let c in contacts) {
      if (text.includes(c)) name = c
    }

    if (text.includes("say")) {
      message = text.split("say")[1]?.trim()
    }

    if (!name) {
      speak("Contact not found")
      return
    }

    speak(`Opening WhatsApp chat with ${name}`)
    window.open(
      `https://wa.me/${contacts[name]}?text=${encodeURIComponent(message)}`,
      "_blank"
    )
    return
  }

  /* 🌦 WEATHER + FORECAST */
  if (text.match(/weather|temperature|forecast|update/)) {
    const city = text
      .replace(/weather|temperature|forecast|update|from|in|at/g, "")
      .trim()

    if (!city) {
      speak("Please tell the city name")
      return
    }

    speak(`Fetching weather for ${city}`)

    const res = await fetch(`/weather?city=${encodeURIComponent(city)}`)
    const data = await res.json()

    if (!data.city) {
      speak("Weather not available")
      return
    }

    weatherCity.innerText = data.city
    weatherTemp.innerText = `${data.temp}°C`
    weatherDesc.innerText = data.description
    weatherCard.style.display = "block"

    const fRes = await fetch(`/forecast?city=${encodeURIComponent(city)}`)
    const forecast = await fRes.json()

    forecastList.innerHTML = ""

    if (Array.isArray(forecast)) {
      forecast.forEach(d => {
        const div = document.createElement("div")
        div.className = "forecast-day"
        div.innerHTML = `
          <strong>${d.day}</strong>
          <span>${d.temp}°C</span>
          <span>${d.desc}</span>
        `
        forecastList.appendChild(div)
      })
    }

    clearTimeout(weatherHideTimer)
    weatherHideTimer = setTimeout(() => {
      weatherCard.style.opacity = "0"
      setTimeout(() => {
        weatherCard.style.display = "none"
        weatherCard.style.opacity = "1"
      }, 400)
    }, 4000)

    return
  }

  /* 🔧 SYSTEM CONTROLS */
  const actions = {
    "shutdown": "/shutdown",
    "restart": "/restart",
    "sleep": "/sleep",
    "volume up": "/volume/up",
    "volume down": "/volume/down",
    "brightness up": "/brightness/up",
    "brightness down": "/brightness/down",
    "mute": "/volume/mute"
  }

  for (let key in actions) {
    if (text.includes(key)) {
      speak(key)
      fetch(actions[key], { method: "POST" })
      return
    }
  }

  /* 🌐 OPEN APPS */
  if (text.includes("open")) {
    const apps = {
      youtube: "https://youtube.com",
      whatsapp: "https://web.whatsapp.com",
      gmail: "https://mail.google.com",
      spotify: "https://spotify.com",
      flipkart: "https://flipkart.com"
    }

    for (let app in apps) {
      if (text.includes(app)) {
        speak(`Opening ${app}`)
        window.open(apps[app], "_blank")
        return
      }
    }
  }

  speak("Sorry, I cannot do that yet")
}
