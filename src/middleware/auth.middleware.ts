import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { sendUnauthorized } from "../utils/response.js";

const claimsSchema = z.object({
  sub: z.string().min(1).max(128),
  email: z.string().email().max(320),
  role: z.enum(["customer", "professional", "admin"]),
  sessionId: z.string().uuid(),
  iat: z.number().int().nonnegative(),
  exp: z.number().int().positive(),
}).passthrough().superRefine((claims, ctx) => {
  if (claims.exp <= claims.iat) {
    ctx.addIssue({ code: "custom", path: ["exp"], message: "Expiration must follow issuance" });
  }
  if (claims.iat > Math.floor(Date.now() / 1000) + 30) {
    ctx.addIssue({ code: "custom", path: ["iat"], message: "Issued-at time is in the future" });
  }
});

export type VerifiedUserClaims = z.infer<typeof claimsSchema>;

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userRole?: "customer" | "professional" | "admin";
  userEmail?: string;
  sessionId?: string;
}

export function verifyBearerToken(token: string): VerifiedUserClaims {
  if (!env.JWT_ACCESS_SECRET || env.JWT_ACCESS_SECRET.length < 32) {
    throw new Error("JWT access verification is not configured");
  }
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
  return claimsSchema.parse(decoded);
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authorization = req.headers.authorization;
  if (typeof authorization !== "string" || !authorization.startsWith("Bearer ")) {
    sendUnauthorized(res, "Missing or invalid authorization header");
    return;
  }

  const token = authorization.slice(7).trim();
  if (!token) {
    sendUnauthorized(res, "Invalid token");
    return;
  }

  try {
    const claims = verifyBearerToken(token);
    // Never use X-User-* or request-body identity: identity is exclusively the signed `sub` claim.
    req.userId = claims.sub;
    req.userRole = claims.role;
    req.userEmail = claims.email;
    req.sessionId = claims.sessionId;
    next();
  } catch {
    sendUnauthorized(res, "Invalid or expired token");
  }
}

export function optionalAuthMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.headers.authorization) {
    next();
    return;
  }
  authMiddleware(req, res, next);
}
