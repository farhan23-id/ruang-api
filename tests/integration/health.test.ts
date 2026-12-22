import request from "supertest";
import { app } from "../../src/app.js";

describe("GET /health", () => {
  it("mengembalikan status ok", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, data: { status: "ok" } });
  });
});
