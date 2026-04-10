import axios from "axios";

const API = axios.create({
  // baseURL: "https://meuniare-dawn-perfidious.ngrok-free.dev"
  baseURL:"http://localhost:5000",
  headers: {
    "ngrok-skip-browser-warning": "true"
  }
});

// 🔥 FORCE ALL REQUIRED HEADERS
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");



  // Optional but helps
  config.headers["Accept"] = "application/json";

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default API;
