import request from "supertest";
import app from "../src/app.js";

describe("GET /", () => {
  it("returns HTTP 200", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
  });

  it("returns a JSON body with success: true", async () => {
    const res = await request(app).get("/");
    const body = res.body as { success: boolean };
    expect(body.success).toBe(true);
  });

  it("includes the expected message", async () => {
    const res = await request(app).get("/");
    const body = res.body as { message: string };
    expect(body.message).toBe("server is up and running");
  });

  it("responds with a JSON content-type", async () => {
    const res = await request(app).get("/");
    expect(res.headers["content-type"]).toMatch(/json/);
  });
});
