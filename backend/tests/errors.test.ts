import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { z } from "zod";
import { once } from "node:events";

// Isolated middleware tests use no database and no real credentials.
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET = "test-only-signing-secret-not-for-production";
const { errorHandler } = await import("../src/middleware/error-handler.js");
const { HttpError } = await import("../src/lib/errors.js");
const app = express();
app.use(express.json());
app.post("/validate", (req, res) => {
  z.object({ name: z.string().min(1) }).parse(req.body);
  res.sendStatus(204);
});
app.get("/unavailable", () => {
  throw new HttpError(503, "Temporarily unavailable");
});
app.use(errorHandler);

test("API errors distinguish validation, malformed JSON, and unavailable services", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  try {
    await t.test("invalid fields return 400 with field errors", async () => {
      const response = await fetch(`${base}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "" }),
      });
      assert.equal(response.status, 400);
      const body = (await response.json()) as { errors: { name: string[] } };
      assert.ok(body.errors.name.length);
    });
    await t.test("malformed JSON returns 400", async () => {
      const response = await fetch(`${base}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{invalid",
      });
      assert.equal(response.status, 400);
    });
    await t.test(
      "service outages retain their retryable 503 status",
      async () => {
        assert.equal((await fetch(`${base}/unavailable`)).status, 503);
      },
    );
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
