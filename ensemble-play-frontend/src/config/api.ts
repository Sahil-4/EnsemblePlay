import ENV from "./env.ts";

const API_URL = `http://${ENV.apiHost}:${ENV.apiPort}`;

export { API_URL };
