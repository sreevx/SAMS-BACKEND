import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Attach JWT to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("sams_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-logout on 401
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("sams_token");
      localStorage.removeItem("sams_user");
      window.location.href = "/";
    }
    return Promise.reject(err);
  }
);

export default API;