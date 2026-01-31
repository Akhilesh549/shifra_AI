console.log("🔥 SERVER.JS RUNNING (NO AI VERSION) 🔥")

require("dotenv").config()

const express = require("express")
const cors = require("cors")
const { exec } = require("child_process")
const path = require("path")

const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args))

const app = express()
app.use(cors())
app.use(express.json())
app.use(express.static(path.join(__dirname, "../public")))

/* ========== SYSTEM CONTROLS ========== */

app.post("/shutdown", (req, res) => {
  res.send("Shutdown initiated")
  exec("shutdown /s /t 0")
})

app.post("/restart", (req, res) => {
  res.send("Restart initiated")
  exec("shutdown /r /t 0")
})

app.post("/sleep", (req, res) => {
  res.send("Sleep initiated")
  exec("rundll32.exe powrprof.dll,SetSuspendState 0,0,0")
})

app.post("/volume/up", (req, res) => {
  exec('powershell "(new-object -com wscript.shell).SendKeys([char]175)"')
  res.send("Volume up")
})

app.post("/volume/down", (req, res) => {
  exec('powershell "(new-object -com wscript.shell).SendKeys([char]174)"')
  res.send("Volume down")
})

app.post("/volume/mute", (req, res) => {
  exec('powershell "(new-object -com wscript.shell).SendKeys([char]173)"')
  res.send("Muted")
})
// 🌞 BRIGHTNESS UP
// 🌞 BRIGHTNESS UP
app.post("/brightness/up", (req, res) => {
  exec(
    'powershell -Command "(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(0, 90)"',
    (err) => {
      if (err) {
        console.error(err)
        return res.status(500).send("Brightness failed")
      }
      res.send("Brightness increased")
    }
  )
})

// 🌑 BRIGHTNESS DOWN
app.post("/brightness/down", (req, res) => {
  exec(
    'powershell -Command "(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(0, 30)"',
    (err) => {
      if (err) {
        console.error(err)
        return res.status(500).send("Brightness failed")
      }
      res.send("Brightness decreased")
    }
  )
})



/* ========== WEATHER ========== */

app.get("/weather", async (req, res) => {
  const city = req.query.city
  const API_KEY = process.env.WEATHER_API_KEY

  if (!city) {
    return res.json({ error: "City not provided" })
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`
    const response = await fetch(url)
    const data = await response.json()

    if (data.cod !== 200) {
      return res.json({ error: "City not found" })
    }

    res.json({
      city: data.name,
      temp: Math.round(data.main.temp),
      description: data.weather[0].description
    })
  } catch (err) {
    res.json({ error: "Weather service failed" })
  }
})


app.get("/forecast", async (req, res) => {
  const city = req.query.city
  const API_KEY = process.env.WEATHER_API_KEY

  if (!city) return res.json([])

  try {
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${API_KEY}&units=metric`
    const response = await fetch(url)
    const data = await response.json()

    if (data.cod !== "200") return res.json([])

    const days = data.list.filter((_, i) => i % 8 === 0).slice(0, 5)

    res.json(
      days.map(d => ({
        day: new Date(d.dt_txt).toLocaleDateString("en-IN", { weekday: "short" }),
        temp: Math.round(d.main.temp),
        desc: d.weather[0].main
      }))
    )
  } catch {
    res.json([])
  }
})


app.listen(3000, () => {
  console.log("✅ Server running at http://localhost:3000")
})
