import { API_HOST, API_PORT, APP_ENV } from "@env";

const ENV = {
  apiHost: API_HOST || "localhost",
  apiPort: API_PORT || "",
  appEnv: (APP_ENV || "development") as "development" | "staging" | "production",
};

export default ENV;
