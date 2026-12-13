import ENV from "./env.ts";

/**
 * Builds the backend base URL. An empty or whitespace-only port means https with no
 * port (the deployed backend); any other port means plain http on that port (local
 * dev, LAN IPs, 10.0.2.2). A port already embedded in `host` is passed through as-is.
 */
function buildApiUrl(host: string, port?: string): string {
  const trimmedHost = host.trim();
  const trimmedPort = port?.trim();
  return trimmedPort ? `http://${trimmedHost}:${trimmedPort}` : `https://${trimmedHost}`;
}

const API_URL = buildApiUrl(ENV.apiHost, ENV.apiPort);

export { API_URL, buildApiUrl };
