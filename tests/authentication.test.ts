import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import { verifyBearerToken } from "../src/middleware/auth.middleware.js";

const key = "unit-test-signing-secret-that-is-long-enough-123";
const claims = { sub: "user-123", email: "user@example.test", role: "customer", sessionId: "123e4567-e89b-42d3-a456-426614174000" };

describe("payment bearer authentication", () => {
  it("rejects malformed tokens", () => expect(() => verifyBearerToken("not-a-jwt")).toThrow());
  it("rejects a token signed with an unexpected algorithm", () => {
    const token = jwt.sign(claims, key, { algorithm: "HS384", expiresIn: "5m" });
    expect(() => verifyBearerToken(token)).toThrow();
  });
  it("rejects expired tokens", () => {
    const token = jwt.sign(claims, key, { algorithm: "HS256", expiresIn: -1 });
    expect(() => verifyBearerToken(token)).toThrow();
  });
  it("rejects tokens signed with a different key", () => {
    const token = jwt.sign(claims, "different-signing-key-that-is-long-enough", { algorithm: "HS256", expiresIn: "5m" });
    expect(() => verifyBearerToken(token)).toThrow();
  });
});
