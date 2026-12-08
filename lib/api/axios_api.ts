import axios from "axios"
import { getCurrentLocale } from "@/i18n/config"

const api = axios.create({
    // baseURL: "http://localhost:8000/api"
    baseURL: "https://api.trymystyle.co.in/api"
    // baseURL: "http://168.231.121.244:8000/api"
})



api.interceptors.request.use((config) => {
    // API messages come back in the UI language. Catalog data is NOT translated here
    // (no X-Translate-Content): admins edit it and must see what they saved.
    config.headers["Accept-Language"] = getCurrentLocale()
    const token = localStorage.getItem("access-tmsadmin")
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})


api.interceptors.response.use((response) => {
    return response
}, (error) => {
    if (error.response?.status === 401) {
        localStorage.removeItem("access-tmsadmin")
        localStorage.removeItem("refresh-tmsadmin")
        // Session expired: send the user back to the login screen instead of
        // leaving them on an empty dashboard.
        if (window.location.pathname !== "/login") {
            window.location.href = "/login"
        }
    }
    return Promise.reject(error)
})

export default api