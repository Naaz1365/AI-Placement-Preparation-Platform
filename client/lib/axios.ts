
import axios, { type InternalAxiosRequestConfig } from "axios";

const baseURL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const axiosInstance = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 60000,
  withCredentials: true,
});

let csrfToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

const fetchCsrfToken = async (): Promise<string> => {
  if (csrfToken) return csrfToken;
  if (csrfRequest) return csrfRequest;

  csrfRequest = axios
    .get(`${baseURL}/api/auth/csrf-token`, {
      withCredentials: true,
    })
    .then((response) => {
      csrfToken = response.data.csrfToken;
      return csrfToken as string;
    })
    .finally(() => {
      csrfRequest = null;
    });

  return csrfRequest;
};

axiosInstance.interceptors.request.use(
  async (config) => {
    const method = (config.method || "get").toLowerCase();
    const protectedMethods = ["post", "put", "patch", "delete"];

    if (protectedMethods.includes(method)) {
      const token = await fetchCsrfToken();

      config.headers["X-CSRF-Token"] = token;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const requestConfig = error.config as
      | (InternalAxiosRequestConfig & { _csrfRetry?: boolean })
      | undefined;

    const message = error.response?.data?.message;

    const isCsrfError =
      message === "CSRF validation failed" ||
      message === "Invalid CSRF token";

    // Refresh expired or invalid CSRF token and retry once.
    if (
      error.response?.status === 403 &&
      isCsrfError &&
      requestConfig &&
      !requestConfig._csrfRetry
    ) {
      requestConfig._csrfRetry = true;
      csrfToken = null;

      return axiosInstance.request(requestConfig);
    }

    if (error.response?.status === 401 && typeof window !== "undefined") {
      const requestUrl = requestConfig?.url || "";

      const isLoginOrRegisterOrMe =
        requestUrl.includes("/api/auth/login") ||
        requestUrl.includes("/api/auth/register") ||
        requestUrl.includes("/api/auth/me");

      if (!isLoginOrRegisterOrMe) {
        localStorage.removeItem("user");

        if (window.location.pathname !== "/login") {
          window.location.href = "/login";
        }
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
