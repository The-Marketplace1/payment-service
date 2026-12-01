import { timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { sendForbidden } from "../utils/response.js";

export function serviceAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
  const expected = env.SERVICE_API_KEY;
  if (!expected || expected.length < 32) {
    res.status(503).json({ success: false, error: "Service authentication is not configured" });
    return;
  }

  const provided = req.headers["x-service-api-key"];
  if (typeof provided !== "string") {
    sendForbidden(res, "Invalid service API key");
    return;
  }

  const expectedBytes = Buffer.from(expected);
  const providedBytes = Buffer.from(provided);
  if (expectedBytes.length !== providedBytes.length || !timingSafeEqual(expectedBytes, providedBytes)) {
    sendForbidden(res, "Invalid service API key");
    return;
  }
  next();
}
