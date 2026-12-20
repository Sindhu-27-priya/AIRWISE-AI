import axios from "axios";

const api = axios.create({
  baseURL: "https://airwise-ai-backend.onrender.com",
  timeout: 30000,
});

export default api;