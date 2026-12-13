// env.ts imports the Babel-inlined "@env" module, so mock it to keep the test independent of .env.
jest.mock("../../src/config/env.ts", () => ({
  __esModule: true,
  default: { apiHost: "example.test", apiPort: "", appEnv: "development" },
}));

import { buildApiUrl } from "../../src/config/api.ts";

describe("buildApiUrl", () => {
  it("uses https with no port when the port is empty", () => {
    expect(buildApiUrl("ensemble-play-backend.onrender.com", "")).toBe(
      "https://ensemble-play-backend.onrender.com",
    );
  });

  it("uses https with no port when the port is undefined or whitespace", () => {
    expect(buildApiUrl("example.test", undefined)).toBe("https://example.test");
    expect(buildApiUrl("example.test", "   ")).toBe("https://example.test");
  });

  it("uses http with the port when a port is set", () => {
    expect(buildApiUrl("10.0.2.2", "5070")).toBe("http://10.0.2.2:5070");
    expect(buildApiUrl("localhost", "8000")).toBe("http://localhost:8000");
  });

  it("trims whitespace around the host and port", () => {
    expect(buildApiUrl("  localhost ", " 5070 ")).toBe("http://localhost:5070");
    expect(buildApiUrl(" example.test ", "")).toBe("https://example.test");
  });

  it("passes a port embedded in the host through untouched when the port is empty", () => {
    expect(buildApiUrl("example.test:8080", "")).toBe("https://example.test:8080");
  });

  it("does not try to fix a host that already has a port when a port is also set", () => {
    expect(buildApiUrl("example.test:8080", "5070")).toBe("http://example.test:8080:5070");
  });
});

describe("API_URL", () => {
  it("is buildApiUrl applied to the env host and port", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { API_URL } = require("../../src/config/api.ts");
    expect(API_URL).toBe("https://example.test");
  });
});
