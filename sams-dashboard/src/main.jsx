import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";   // ← CSS variables must load before any component

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);