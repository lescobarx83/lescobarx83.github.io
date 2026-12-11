import { installStandaloneHttpInterceptor } from "../services/mockHttpInterceptor";

// Ensure the standalone HTTP interceptor is active whenever API helpers are imported
installStandaloneHttpInterceptor();

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export const getApiUrl = (endpoint: string) => {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  if (!API_BASE_URL || API_BASE_URL === "/") {
    return cleanEndpoint;
  }
  const baseUrl = API_BASE_URL.endsWith("/")
    ? API_BASE_URL.slice(0, -1)
    : API_BASE_URL;
  return `${baseUrl}${cleanEndpoint}`;
};
