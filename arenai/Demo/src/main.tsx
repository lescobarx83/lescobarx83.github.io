import React from "react";
import { createRoot } from "react-dom/client";
import { installStandaloneHttpInterceptor } from "./services/mockHttpInterceptor";
import App from "./App";
import "./i18n";

// Activate standalone self-contained backend engine before rendering
installStandaloneHttpInterceptor();

const container = document.getElementById("root");
const root = createRoot(container!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
